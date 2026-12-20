import { load, save, wipe, DEFAULTS } from './storage.js';

// Drenagem por HORA. 19/12: dobrada; depois mais 1,5× (pedido do Kim) para pedir mais cuidado.
export const DRAIN_PER_HOUR = { battery: 12, hunger: 15, happiness: 9, tidy: 6 };
// v5.2 (como no The Sims): cada objeto parado no chão sem uso (restos, comida esquecida,
// bola fora do baú) tira 4 pontos por minuto do Ambiente. 3 objetos = 12 pontos/min.
export const MESS_PER_ITEM_PER_HOUR = 240;
// Ausência longa nunca derruba abaixo disso: ele fica com soninho/fome, nunca "mal".
export const ABSENCE_FLOOR = 22;
// Dentro da sessão o piso é um pouco mais baixo. v5.2: a bateria pode chegar a zero
// (o Fiki desliga e pede recarga) e o Ambiente também (é só limpar).
export const SESSION_FLOOR = 15;
const FLOOR = { battery: 0, tidy: 0 };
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
    if (k in DRAIN_PER_HOUR) state[k] = Math.max(Math.min(floor, FLOOR[k] ?? floor), Math.min(100, state[k] + v));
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

// Chamado periodicamente com o app aberto. mess = objetos fora do lugar.
export function tick(minutes = 1, mess = 0) {
  const f = minutes / 60;
  for (const k of Object.keys(DRAIN_PER_HOUR)) {
    const rate = DRAIN_PER_HOUR[k] + (k === 'tidy' ? mess * MESS_PER_ITEM_PER_HOUR : 0);
    const fl = FLOOR[k] ?? SESSION_FLOOR;
    if (state[k] > fl) state[k] = Math.max(fl, state[k] - rate * f);
  }
  emit();
}

export function setWorld(world) {
  state.world = world;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => save(state), 400);
}

export function reset() {
  wipe();
  state = { ...DEFAULTS, soundOn: state.soundOn, theme: state.theme, world: { items: [], ballOut: false, ball: null } };
  emit();
}

export const flush = () => save(state);

export function mood(s = state) {
  if (s.battery < 25) return 'sleepy';
  if (s.hunger < LOW) return 'hungry';
  return 'happy';
}
