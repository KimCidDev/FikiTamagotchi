// Só o estado do brinquedo. Nada de dado pessoal.
const KEY = 'fiki.save';
export const VERSION = 1;

export const DEFAULTS = Object.freeze({
  version: VERSION,
  battery: 80,
  hunger: 75,
  happiness: 85,
  lastSeenAt: null,
  soundOn: true,
  language: 'pt-BR',
  unlockedAccessories: [],
  careCount: 0,
});

const clamp = (n, d) => (Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : d);

function migrate(raw) {
  if (!raw || typeof raw !== 'object') return null;
  // v1 é a primeira versão. Versões futuras migram aqui, passo a passo.
  if (raw.version !== VERSION) return null;
  return {
    version: VERSION,
    battery: clamp(raw.battery, DEFAULTS.battery),
    hunger: clamp(raw.hunger, DEFAULTS.hunger),
    happiness: clamp(raw.happiness, DEFAULTS.happiness),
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
