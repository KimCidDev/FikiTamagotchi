import { ICONS } from './icons.js';

// Partículas leves: corações, estrelas, notas, migalhas, Zzz.
export function createFx(layer, { reducedMotion = false } = {}) {
  const box = () => layer.getBoundingClientRect();

  function spawn(html, cls, x, y, frames, duration) {
    const b = box();
    const p = document.createElement('div');
    p.className = `particle ${cls}`;
    p.innerHTML = html;
    p.style.left = `${x - b.left}px`;
    p.style.top = `${y - b.top}px`;
    layer.appendChild(p);
    const a = p.animate(frames, { duration, easing: 'ease-out', fill: 'forwards' });
    a.finished.then(() => p.remove(), () => p.remove());
    return a;
  }

  const rise = (dx, dy, s = 1) => [
    { transform: 'translate(0,0) scale(.3)', opacity: 0 },
    { transform: `translate(${dx * 0.3}px,${dy * 0.3}px) scale(${s})`, opacity: 1, offset: 0.2 },
    { transform: `translate(${dx}px,${dy}px) scale(${s * 0.9})`, opacity: 0 },
  ];

  const burst = (icon, cls, { x, y }, n, spread, lift, dur) => {
    const count = reducedMotion ? Math.min(2, n) : n;
    for (let i = 0; i < count; i++) {
      const dx = (Math.random() - 0.5) * spread;
      const dy = -lift * (0.6 + Math.random() * 0.6);
      setTimeout(() => spawn(ICONS[icon], cls, x + (Math.random() - 0.5) * 30, y, rise(dx, dy, 0.8 + Math.random() * 0.5), dur), i * 90);
    }
  };

  return {
    hearts: (p, n = 5) => burst('heart', '', p, n, 140, 160, 1400),
    stars: (p, n = 6) => burst('star', '', p, n, 220, 150, 1200),
    notes: (p, n = 5) => burst('note', '', p, n, 200, 170, 1500),
    crumbs(p, n = 6) {
      const count = reducedMotion ? 2 : n;
      for (let i = 0; i < count; i++) {
        const dx = (Math.random() - 0.5) * 80, dy = 40 + Math.random() * 40;
        spawn(`<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="${['#f2c15a', '#ffd7a1', '#fff3b0'][i % 3]}"/></svg>`, '', p.x, p.y,
          [{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.35)`, opacity: 0 }], 700);
      }
    },
    zzz(p) {
      return spawn('Z', 'zzz', p.x + 20, p.y, [
        { transform: 'translate(0,0) scale(.6)', opacity: 0 },
        { transform: 'translate(14px,-30px) scale(1)', opacity: 1, offset: 0.3 },
        { transform: 'translate(40px,-110px) scale(1.3)', opacity: 0 },
      ], 2400);
    },
    bulb(p) {
      return spawn(ICONS.bulb, '', p.x + 40, p.y, [
        { transform: 'translate(0,10px) scale(.2)', opacity: 0 },
        { transform: 'translate(0,-20px) scale(1.5)', opacity: 1, offset: 0.25 },
        { transform: 'translate(0,-24px) scale(1.4)', opacity: 1, offset: 0.8 },
        { transform: 'translate(0,-40px) scale(1.2)', opacity: 0 },
      ], 1800);
    },
    bolt(p) {
      return spawn(ICONS.bolt, '', p.x, p.y, rise(0, -60, 1), 900);
    },
    // Comida voa da bandeja até a boca.
    fly(icon, from, to, dur = 650) {
      const dx = to.x - from.x, dy = to.y - from.y;
      return spawn(ICONS[icon] || icon, 'food', from.x, from.y, [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 80}px) scale(.9)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px,${dy}px) scale(.25)`, opacity: 0.2 },
      ], dur).finished.catch(() => {});
    },
  };
}
