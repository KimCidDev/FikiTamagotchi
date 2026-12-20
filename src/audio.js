// Sons sintetizados no navegador: curtos, baixos, sem arquivos.
let ctx = null;
let master = null;
let enabled = true;

export function setEnabled(on) {
  enabled = on;
  if (master) master.gain.setTargetAtTime(on ? 0.16 : 0, ctx.currentTime, 0.03);
}

// Só cria o áudio depois de um toque (regra dos navegadores).
export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? 0.16 : 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
}

function tone({ f = 440, f2 = null, t = 0, d = 0.15, type = 'sine', v = 1, vib = 0 }) {
  if (!ctx || !enabled) return;
  const now = ctx.currentTime + t;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, now);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + d);
  if (vib) {
    const l = ctx.createOscillator(); const lg = ctx.createGain();
    l.frequency.value = 7; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(now); l.stop(now + d);
  }
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(v, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  o.connect(g).connect(master);
  o.start(now); o.stop(now + d + 0.02);
}

function noise({ t = 0, d = 0.08, v = 0.5, freq = 1200 }) {
  if (!ctx || !enabled) return;
  const now = ctx.currentTime + t;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * d), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.value = v;
  src.connect(bp).connect(g).connect(master); src.start(now);
}

export const sfx = {
  pop() { tone({ f: 520, f2: 980, d: 0.09, type: 'sine', v: 0.8 }); },
  blip() { tone({ f: 760 + Math.random() * 180, d: 0.06, type: 'triangle', v: 0.45 }); },
  hm() { tone({ f: 420, f2: 560, d: 0.18, type: 'sine', v: 0.5 }); },
  chew() { noise({ d: 0.07, v: 0.6, freq: 900 }); noise({ t: 0.14, d: 0.07, v: 0.5, freq: 1100 }); tone({ f: 300, f2: 260, t: 0.02, d: 0.08, type: 'triangle', v: 0.35 }); },
  giggle() { [660, 780, 880, 1040, 1170].forEach((f, i) => tone({ f, t: i * 0.07, d: 0.08, type: 'triangle', v: 0.45 })); },
  ding() { tone({ f: 1320, d: 0.6, v: 0.5 }); tone({ f: 1980, d: 0.45, v: 0.22 }); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone({ f, t: i * 0.1, d: i === 3 ? 0.32 : 0.12, type: 'square', v: 0.18 })); },
  yawn() { tone({ f: 520, f2: 240, d: 0.9, type: 'sine', v: 0.4, vib: 12 }); },
  zzz() { tone({ f: 200, f2: 160, d: 0.5, type: 'sine', v: 0.18 }); },
  wake() { tone({ f: 330, f2: 990, d: 0.35, type: 'triangle', v: 0.4 }); },
  tummy() { tone({ f: 120, f2: 90, d: 0.35, type: 'sine', v: 0.5, vib: 18 }); },
  sparkle() { [1568, 2093, 2637].forEach((f, i) => tone({ f, t: i * 0.05, d: 0.12, v: 0.18 })); },
  charge() { tone({ f: 600, f2: 900, d: 0.12, type: 'sine', v: 0.25 }); },
  // v5.3: brinquedos
  melody() { [523, 659, 784, 659, 698, 880, 784, 659, 587, 659, 523, 784, 1046].forEach((f, i) => tone({ f, t: i * 0.26, d: 0.32, type: 'triangle', v: 0.32 })); },
  whirl() { tone({ f: 300, f2: 900, d: 0.6, type: 'sine', v: 0.22, vib: 30 }); tone({ f: 900, f2: 500, t: 0.6, d: 1.2, type: 'sine', v: 0.14, vib: 40 }); },
  water() { for (let i = 0; i < 8; i++) noise({ t: i * 0.12, d: 0.1, v: 0.25, freq: 2400 + Math.random() * 1200 }); },
  right() { [784, 988, 1175, 1568].forEach((f, i) => tone({ f, t: i * 0.08, d: 0.16, type: 'triangle', v: 0.32 })); },
  wrong() { tone({ f: 330, f2: 260, d: 0.22, type: 'sine', v: 0.3 }); },
};
