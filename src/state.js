import { load, save, wipe, DEFAULTS } from './storage.js';

// Drenagem por HORA. Lenta de propósito.
export const DRAIN_PER_HOUR = { battery: 4, hunger: 5, happiness: 3 };
// Ausência longa nunca derruba abaixo disso: ele fica com soninho/fome, nunca "mal".
export const ABSENCE_FLOOR = 22;
// Dentro da sessão o piso é um pouco mais baixo, mas nunca zero.
export const SESSION_FLOOR = 15;
export const LOW = 30;

const listeners = new Set();
let state = load();
let saveTimer = null;

applyAbsence();

function applyAbsence() {
  if (!state.lastSeenAt) return;
  const hours = (Date.now() - Date.parse(state.lastSeenAt)) / 3.6e6;
  if (!Number.isFinite(hours) || hours <= 0) return;
  for (const k of Object.keys(DRAIN_PER_HOUR)) {
    const drained = state[k] - DRAIN_PER_HOUR[k] * hours;
    // Se já estava abaixo do piso, não piora; se estava acima, para no piso.
    state[k] = Math.max(Math.min(state[k], ABSENCE_FLOOR), drained);
  }
}

export const get = () => state;

export function subscribe(fn) {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

function emit() {
  listeners.forEach((fn) => fn(state));
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => save(state), 400);
}

export function change(delta, { floor = 5 } = {}) {
  for (const [k, v] of Object.entries(delta)) {
    if (k in DRAIN_PER_HOUR) state[k] = Math.max(floor, Math.min(100, state[k] + v));
  }
  emit();
}

export function set(patch) {
  Object.assign(state, patch);
  emit();
}

export function care() {
  state.careCount += 1;
  emit();
}

// Chamado a cada minuto com o app aberto.
export function tick(minutes = 1) {
  const f = minutes / 60;
  for (const k of Object.keys(DRAIN_PER_HOUR)) {
    if (state[k] > SESSION_FLOOR) state[k] = Math.max(SESSION_FLOOR, state[k] - DRAIN_PER_HOUR[k] * f);
  }
  emit();
}

export function reset() {
  wipe();
  state = { ...DEFAULTS, soundOn: state.soundOn };
  emit();
}

export const flush = () => save(state);

export function mood(s = state) {
  if (s.battery < 25) return 'sleepy';
  if (s.hunger < LOW) return 'hungry';
  return 'happy';
}
