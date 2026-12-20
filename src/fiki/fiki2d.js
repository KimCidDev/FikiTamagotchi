// Renderer 2D/2.5D do Fiki: recorte do personagem + rosto vetorial animável.
// Implementa o mesmo contrato que o renderer 3D (ver contract.js).
import { FACE, POINTS, EXPRESSIONS, eyeSvg, mouthSvg, visorPath } from './expressions.js';

const VB = { w: 528, h: 971 };
const BASE_SRC = 'assets/images/fiki-base.webp';

export function createFiki2D({ mount, reducedMotion = false }) {
  const k = reducedMotion ? 0.25 : 1;
  const el = document.createElement('div');
  el.className = 'fiki';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'Fiki, o robozinho. Toque para fazer carinho.');
  const f = FACE;
  el.innerHTML = `
    <div class="fiki-shadow"></div>
    <div class="fiki-pos"><div class="fiki-act"><div class="fiki-breath">
      <img src="${BASE_SRC}" alt="" draggable="false" />
      <svg class="face" viewBox="0 0 ${VB.w} ${VB.h}" aria-hidden="true">
        <defs>
          <radialGradient id="visorGrad" cx="45%" cy="38%" r="70%">
            <stop offset="0" stop-color="#1c1236"/><stop offset=".65" stop-color="#0d0820"/><stop offset="1" stop-color="#05030c"/>
          </radialGradient>
          <linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
          </linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <style>
            .glow-fill{fill:#9ef7ff}
            .glow-stroke{fill:none;stroke:#9ef7ff;stroke-linecap:round;stroke-linejoin:round}
          </style>
        </defs>
        <g transform="translate(${f.center.x} ${f.center.y})">
          <g transform="rotate(${f.visor.tilt})">
            <path d="${visorPath(f.visor)}" fill="url(#visorGrad)" stroke="#05030c" stroke-width="4"/>
            <path d="${visorPath({ rx: f.visor.rx * 0.78, ry: f.visor.ry * 0.36, n: 2.2 })}" transform="translate(-10 -62)" fill="url(#gloss)"/>
            <ellipse cx="128" cy="-58" rx="16" ry="8" fill="#fff" opacity=".22" transform="rotate(-30 128 -58)"/>
          </g>
          <g transform="rotate(${f.tilt})">
            <g class="look">
              <g class="cheeks" filter="url(#glow)">
                <g transform="translate(${f.cheekL.x} ${f.cheekL.y}) rotate(18)"><rect x="-14" y="-9" width="10" height="18" rx="5" fill="#ff5fb8"/><rect x="4" y="-9" width="10" height="18" rx="5" fill="#ff5fb8"/></g>
                <g transform="translate(${f.cheekR.x} ${f.cheekR.y}) rotate(18)"><rect x="-14" y="-9" width="10" height="18" rx="5" fill="#ff5fb8"/><rect x="4" y="-9" width="10" height="18" rx="5" fill="#ff5fb8"/></g>
              </g>
              <g class="eyes" filter="url(#glow)">
                <g class="eye L" transform="translate(${f.eyeL.x} ${f.eyeL.y})"><g class="lid"></g></g>
                <g class="eye R" transform="translate(${f.eyeR.x} ${f.eyeR.y})"><g class="lid"></g></g>
              </g>
              <g class="mouth" filter="url(#glow)" transform="translate(${f.mouth.x} ${f.mouth.y})"><g class="m"></g></g>
            </g>
          </g>
        </g>
      </svg>
    </div></div></div>`;
  mount.appendChild(el);

  const q = (s) => el.querySelector(s);
  const posL = q('.fiki-pos'), actL = q('.fiki-act'), breathL = q('.fiki-breath'), shadow = q('.fiki-shadow');
  const lids = [...el.querySelectorAll('.lid')];
  const eyesG = q('.eyes'), lookG = q('.look'), mouthG = q('.mouth .m'), cheeks = q('.cheeks');

  let expr = 'happy';
  let mouthOverride = null;
  let sleeping = false;
  let current = [];
  let breath = null;

  function render() {
    const e = EXPRESSIONS[expr] || EXPRESSIONS.happy;
    const eyeHtml = eyeSvg(e.eyes);
    lids.forEach((l) => (l.innerHTML = eyeHtml));
    mouthG.innerHTML = mouthSvg(mouthOverride || e.mouth);
    cheeks.style.opacity = String(Math.min(1, e.blush));
    cheeks.style.transform = e.blush > 1 ? 'scale(1)' : '';
    cheeks.querySelectorAll('rect').forEach((r) => r.setAttribute('fill', e.blush > 1 ? '#ff3fa8' : '#ff5fb8'));
  }

  function setExpression(name) { expr = name in EXPRESSIONS ? name : 'happy'; mouthOverride = null; render(); }
  function setMouth(name) { mouthOverride = name; render(); }

  // Respiração contínua (camada própria, para somar com as ações).
  function startBreath() {
    breath?.cancel();
    const amp = sleeping ? 0.022 : 0.012;
    breath = breathL.animate(
      [{ transform: 'scale(1,1)' }, { transform: `scale(${1 + amp * 0.4},${1 + amp})` }],
      { duration: sleeping ? 3600 : 2400, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' },
    );
  }
  startBreath();

  // Piscar aleatório a cada 2,5–5 s.
  const blinkable = () => !sleeping && ['happy', 'curious', 'hungry', 'playing', 'wake', 'idea', 'pet'].includes(expr)
    && !['closed'].includes(EXPRESSIONS[expr]?.eyes);
  (function scheduleBlink() {
    setTimeout(() => {
      if (blinkable()) {
        eyesG.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }],
          { duration: 160, easing: 'ease-in-out' });
      }
      scheduleBlink();
    }, 2500 + Math.random() * 2500);
  })();
  // Pivô do piscar no centro dos olhos.
  eyesG.style.transformOrigin = `${f.center.x}px ${f.center.y + 6}px`;
  eyesG.style.transformBox = 'view-box';

  function cancelActs() { current.forEach((a) => a.cancel()); current = []; }

  const A = (layer, frames, opts) => {
    const a = layer.animate(frames, { easing: 'ease-in-out', ...opts });
    current.push(a);
    return a.finished.catch(() => {});
  };

  const MOVES = {
    pet: () => A(actL, [
      { transform: 'rotate(0) scale(1,1)' },
      { transform: `rotate(${-6 * k}deg) scale(${1 + 0.04 * k},${1 - 0.04 * k})`, offset: 0.35 },
      { transform: `rotate(${-4 * k}deg) scale(1,1)`, offset: 0.7 },
      { transform: 'rotate(0) scale(1,1)' },
    ], { duration: 1000 }),
    jump: () => Promise.all([
      A(actL, reducedMotion ? [
        { transform: 'translateY(0)' }, { transform: 'translateY(-3%)' }, { transform: 'translateY(0)' },
      ] : [
        { transform: 'translateY(0) scale(1,1)' },
        { transform: 'translateY(0) scale(1.08,.9)', offset: 0.16 },
        { transform: 'translateY(-13%) scale(.95,1.06)', offset: 0.42, easing: 'ease-in' },
        { transform: 'translateY(0) scale(1.09,.91)', offset: 0.7 },
        { transform: 'translateY(0) scale(.97,1.03)', offset: 0.85 },
        { transform: 'translateY(0) scale(1,1)' },
      ], { duration: 1050 }),
      A(shadow, [
        { transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1)', offset: 0.16 },
        { transform: `scale(${reducedMotion ? 0.95 : 0.55})`, opacity: 0.5, offset: 0.42 },
        { transform: 'scale(1)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 },
      ], { duration: 1050 }),
    ]),
    spin: () => A(actL, reducedMotion ? [
      { transform: 'rotate(0)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(0)' },
    ] : [
      { transform: 'scaleX(1) translateY(0)' },
      { transform: 'scaleX(.12) translateY(-4%)', offset: 0.25 },
      { transform: 'scaleX(1) translateY(-6%)', offset: 0.5 },
      { transform: 'scaleX(.12) translateY(-4%)', offset: 0.75 },
      { transform: 'scaleX(1) translateY(0)' },
    ], { duration: 1100 }),
    dance: () => A(actL, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
      transform: i === 8 ? 'rotate(0) translateY(0)'
        : `rotate(${(i % 2 ? 8 : -8) * k}deg) translateY(${(i % 2 ? -3 : 0) * k}%)`,
    })), { duration: 1700 }),
    chew: () => A(actL, [
      { transform: 'scale(1,1)' }, { transform: `scale(${1 + 0.03 * k},${1 - 0.03 * k})` },
      { transform: 'scale(1,1)' }, { transform: `scale(${1 + 0.03 * k},${1 - 0.03 * k})` },
      { transform: 'scale(1,1)' }, { transform: `scale(${1 + 0.03 * k},${1 - 0.03 * k})` }, { transform: 'scale(1,1)' },
    ], { duration: 1100 }),
    straighten: () => A(actL, [
      { transform: 'translateY(0) scale(1,1)' },
      { transform: `translateY(${-3 * k}%) scale(${1 - 0.02 * k},${1 + 0.04 * k})`, offset: 0.35 },
      { transform: `translateY(${-3 * k}%) scale(${1 - 0.02 * k},${1 + 0.04 * k})`, offset: 0.75 },
      { transform: 'translateY(0) scale(1,1)' },
    ], { duration: 1100 }),
    victory: async () => {
      await MOVES.hop(); await MOVES.hop();
    },
    hop: () => A(actL, reducedMotion ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-2%)' }, { transform: 'translateY(0)' }] : [
      { transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(0) scale(1.05,.94)', offset: 0.2 },
      { transform: 'translateY(-6%) scale(.97,1.04)', offset: 0.5 }, { transform: 'translateY(0) scale(1.04,.96)', offset: 0.8 },
      { transform: 'translateY(0) scale(1,1)' },
    ], { duration: 480 }),
    yawn: () => A(actL, [
      { transform: 'rotate(0) scale(1,1)' },
      { transform: `rotate(${3 * k}deg) scale(${1 + 0.02 * k},${1 - 0.035 * k})`, offset: 0.5 },
      { transform: 'rotate(0) scale(1,1)' },
    ], { duration: 1400 }),
    wobble: () => A(actL, [
      { transform: 'rotate(0)' }, { transform: `rotate(${-3 * k}deg)` }, { transform: `rotate(${3 * k}deg)` }, { transform: 'rotate(0)' },
    ], { duration: 700 }),
    tilt: () => A(actL, [
      { transform: 'rotate(0)' }, { transform: `rotate(${6 * k}deg)`, offset: 0.4 },
      { transform: `rotate(${6 * k}deg)`, offset: 0.7 }, { transform: 'rotate(0)' },
    ], { duration: 1200 }),
    wake: () => A(actL, [
      { transform: 'translateY(3%) scale(1.03,.96)' },
      { transform: `translateY(-2%) scale(${1 - 0.04 * k},${1 + 0.06 * k})`, offset: 0.55 },
      { transform: 'translateY(0) scale(1,1)' },
    ], { duration: 1100 }),
  };

  function play(name) {
    cancelActs();
    const fn = MOVES[name];
    return fn ? fn() : Promise.resolve();
  }

  function setSleeping(on) {
    if (sleeping === on) return;
    sleeping = on;
    cancelActs();
    if (on) {
      const a = actL.animate([{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(3%) scale(1.03,.96)' }],
        { duration: 900, fill: 'forwards', easing: 'ease-out' });
      current.push(a);
    }
    startBreath();
  }

  // Olhar segue o toque, com limite (nada de "perseguição maluca").
  function lookAt(clientX, clientY) {
    const p = point('face');
    const dx = clientX - p.x, dy = clientY - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const m = Math.min(1, d / 220);
    lookG.style.transform = `translate(${(dx / d) * 12 * m}px, ${(dy / d) * 8 * m}px)`;
  }
  function lookReset() { lookG.style.transform = ''; }
  lookG.style.transition = 'transform .25s ease-out';

  function point(name) {
    const r = el.getBoundingClientRect();
    const p = POINTS[name] || POINTS.face;
    return { x: r.left + (p.x / VB.w) * r.width, y: r.top + (p.y / VB.h) * r.height };
  }

  // Toque = carinho; arrastar de leve = inclina e volta com elasticidade.
  let tapHandler = () => {};
  let drag = null;
  el.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 8 || Math.abs(e.clientY - drag.y) > 8) drag.moved = true;
    if (drag.moved && !sleeping) {
      const ang = Math.max(-7, Math.min(7, dx / 9)) * k;
      posL.style.transform = `rotate(${ang}deg)`;
      lookAt(e.clientX, e.clientY);
    }
  });
  const end = (e) => {
    if (!drag) return;
    const wasTap = !drag.moved;
    drag = null;
    if (posL.style.transform) {
      const from = posL.style.transform;
      posL.style.transform = '';
      posL.animate([{ transform: from }, { transform: 'rotate(0)' }], { duration: 520, easing: 'cubic-bezier(.3,1.8,.5,1)' });
    }
    setTimeout(lookReset, 900);
    if (wasTap) tapHandler(e);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  setExpression('happy');

  return {
    kind: '2d',
    el,
    setPowered(on) { el.classList.toggle('off', !on); },
    setExpression,
    getExpression: () => expr,
    setMouth,
    play,
    setSleeping,
    lookAt,
    lookReset,
    point,
    onTap: (fn) => { tapHandler = fn; },
    destroy: () => { cancelActs(); breath?.cancel(); el.remove(); },
  };
}
