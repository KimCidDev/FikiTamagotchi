// Só o estado do brinquedo. Nada de dado pessoal.
const KEY = 'fiki.save';
export const VERSION = 2;

export const DEFAULTS = Object.freeze({
  version: VERSION,
  battery: 80,
  hunger: 75,
  happiness: 85,
  tidy: 90,                 // barra "Ambiente"
  lastSeenAt: null,
  theme: 'auto',            // 'auto' | 'light' (amanhecer) | 'dark' (anoitecer)
  world: { items: [], ballOut: false, ball: null },
  soundOn: true,
  language: 'pt-BR',
  unlockedAccessories: [],
  careCount: 0,
});

const clamp = (n, d) => (Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : d);

const cleanWorld = (w) => {
  const items = Array.isArray(w?.items) ? w.items.filter((i) => i && typeof i.food === 'string' && Number.isFinite(i.x) && Number.isFinite(i.z)).slice(0, 12)
    .map((i) => ({ kind: 'leftover', food: i.food, x: i.x, z: i.z })) : [];
  const ball = w?.ball && Number.isFinite(w.ball.x) && Number.isFinite(w.ball.z) ? { x: w.ball.x, z: w.ball.z } : null;
  return { items, ballOut: !!w?.ballOut && !!ball, ball };
};

function migrate(raw) {
  if (!raw || typeof raw !== 'object') return null;
  // v1 → v2: ganha a barra Ambiente, o tema e o estado do mundo (restos, bola).
  if (raw.version === 1) raw = { ...raw, version: 2, tidy: 90, theme: 'auto', world: { items: [], ballOut: false, ball: null } };
  if (raw.version !== VERSION) return null;
  return {
    version: VERSION,
    battery: clamp(raw.battery, DEFAULTS.battery),
    hunger: clamp(raw.hunger, DEFAULTS.hunger),
    happiness: clamp(raw.happiness, DEFAULTS.happiness),
    tidy: clamp(raw.tidy, DEFAULTS.tidy),
    theme: ['auto', 'light', 'dark'].includes(raw.theme) ? raw.theme : 'auto',
    world: cleanWorld(raw.world),
    lastSeenAt: typeof raw.lastSeenAt === 'string' ? raw.lastSeenAt : null,
    soundOn: raw.soundOn !== false,
    language: 'pt-BR',
    unlockedAccessories: Array.isArray(raw.unlockedAccessories) ? raw.unlockedAccessories.filter((x) => typeof x === 'string').slice(0, 20) : [],
    careCount: Number.isFinite(raw.careCount) ? Math.max(0, Math.floor(raw.careCount)) : 0,
  };
}

export function load() {
  try {
    const txt = localStorage.getItem(KEY);
    if (!txt) return { ...DEFAULTS };
    return migrate(JSON.parse(txt)) || { ...DEFAULTS };
  } catch {
    // JSON corrompido ou storage bloqueado: recomeça em silêncio.
    return { ...DEFAULTS };
  }
}

export function save(state) {
  try {
    const out = {
      version: VERSION,
      battery: Math.round(state.battery),
      hunger: Math.round(state.hunger),
      happiness: Math.round(state.happiness),
      tidy: Math.round(state.tidy),
      theme: state.theme,
      world: state.world,
      lastSeenAt: new Date().toISOString(),
      soundOn: state.soundOn,
      language: state.language,
      unlockedAccessories: state.unlockedAccessories,
      careCount: state.careCount,
    };
    localStorage.setItem(KEY, JSON.stringify(out));
  } catch { /* modo privado / sem espaço: o jogo segue sem salvar */ }
}

export function wipe() {
  try { localStorage.removeItem(KEY); } catch { /* ok */ }
}
