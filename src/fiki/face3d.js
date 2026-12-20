// Rosto do Fiki 3D: canvas desenhado e aplicado como textura no visor.
// Mesmas expressões do 2D (expressions.js), redesenhadas com Path2D.
import * as THREE from 'three';
import { EXPRESSIONS } from './expressions.js';

const W = 512, H = 320;
// centro do visor no canvas (hemisfério: u = esquerda→direita, v = cima→baixo)
const CX = W / 2, CY = H * 0.5;   // v5: a textura cobre só a janela do visor (feijão)
const EYE_DX = 122, EYE_Y = -10, MOUTH_Y = 32, CHEEK_DX = 170, CHEEK_Y = 58;
const EYE_S = 0.88; // v5.2: olhos um pouco menores (ainda maiores que na v5)   // v5.1: olhos maiores e mais baixos (pontas na altura da boca)
const S = 0.98; // escala das formas (mesmas coordenadas do 2D)

const EYE_PATHS = {
  // v5.1: meia-lua larga e mais horizontal, grossa no meio, pontas arredondadas
  happy: [['fillr', 'M-80 30 Q0 -114 80 30 Q0 -50 -80 30Z']],
  small: [['fill', 'M-40 14 Q0 -36 40 14 Q0 -10 -40 14Z']],
  round: [['ellipse', 0, 0, 31, 37]],
  excited: [['ellipse', 0, -2, 36, 42], ['white', -11, -15, 9]],
  sleepy: [['fill', 'M-46 -2 L46 -2 A46 30 0 0 1 -46 -2Z']],
  closed: [['stroke', 'M-44 0 Q0 26 44 0', 11]],
  sparkle: [['fillr', 'M-80 30 Q0 -114 80 30 Q0 -50 -80 30Z'], ['star', 'M0 -70 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z']],
};
const MOUTH_PATHS = {
  smile: [['stroke', 'M-22 -2 Q0 18 22 -2', 8]],
  open: [['pink', 'M-22 -6 Q0 32 22 -6Z']],
  o: [['ellipseStroke', 0, 4, 9, 11, 6]],
  tiny: [['stroke', 'M-12 2 Q0 10 12 2', 6]],
  none: [],
};

export function createFace() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const state = { expr: 'happy', mouth: null, blink: 0, lookX: 0, lookY: 0, dirty: true };

  function drawOps(ops, glow = true) {
    for (const op of ops) {
      const [kind] = op;
      x.save();
      x.shadowColor = glow ? 'rgba(120,245,255,.95)' : 'transparent';
      x.shadowBlur = glow ? 14 : 0;
      x.fillStyle = '#a6f8ff'; x.strokeStyle = '#a6f8ff'; x.lineCap = 'round'; x.lineJoin = 'round';
      if (kind === 'fill') x.fill(new Path2D(op[1]));
      else if (kind === 'fillr') { const pth = new Path2D(op[1]); x.fill(pth); x.lineWidth = 7; x.stroke(pth); }
      else if (kind === 'stroke') { x.lineWidth = op[2]; x.stroke(new Path2D(op[1])); }
      else if (kind === 'ellipse') { x.beginPath(); x.ellipse(op[1], op[2], op[3], op[4], 0, 0, Math.PI * 2); x.fill(); }
      else if (kind === 'ellipseStroke') { x.lineWidth = op[5]; x.beginPath(); x.ellipse(op[1], op[2], op[3], op[4], 0, 0, Math.PI * 2); x.stroke(); }
      else if (kind === 'white') { x.shadowBlur = 0; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(op[1], op[2], op[3], 0, Math.PI * 2); x.fill(); }
      else if (kind === 'star') { x.fillStyle = '#fff6a8'; x.shadowColor = 'rgba(255,240,160,.9)'; x.fill(new Path2D(op[1])); }
      else if (kind === 'pink') { x.fillStyle = '#ff74b9'; x.fill(new Path2D(op[1])); x.lineWidth = 6; x.stroke(new Path2D(op[1])); }
      x.restore();
    }
  }

  function draw() {
    x.clearRect(0, 0, W, H);
    if (state.expr === 'off') { tex.needsUpdate = true; state.dirty = false; return; }   // visor desligado
    const e = EXPRESSIONS[state.expr] || EXPRESSIONS.happy;
    const lx = state.lookX * 22, ly = state.lookY * 12;
    // bochechas
    x.save();
    // v5.1: rosado mais proeminente (traços maiores, mais claros e com brilho)
    x.globalAlpha = Math.min(1, e.blush * 1.2);
    x.shadowColor = 'rgba(255,110,210,.95)'; x.shadowBlur = e.blush > 1 ? 22 : 16;
    x.fillStyle = e.blush > 1 ? '#ff5fcf' : '#ff7ad8';
    for (const sx of [-1, 1]) {
      x.save();
      x.translate(CX + sx * CHEEK_DX + lx * 0.6, CY + CHEEK_Y + ly * 0.6);
      x.rotate(0.4);
      x.beginPath(); x.roundRect(-20, -17, 15, 34, 7.5); x.roundRect(5, -17, 15, 34, 7.5); x.fill();
      x.restore();
    }
    x.restore();
    // olhos
    const blinkScale = 1 - state.blink * 0.92;
    for (const sx of [-1, 1]) {
      x.save();
      x.translate(CX + sx * EYE_DX + lx, CY + EYE_Y + ly);
      x.scale(S * EYE_S, S * EYE_S * blinkScale);
      drawOps(EYE_PATHS[e.eyes] || EYE_PATHS.happy);
      x.restore();
    }
    // boca
    x.save();
    x.translate(CX + lx * 0.8, CY + MOUTH_Y + ly * 0.8);
    x.scale(S * 1.25, S * 1.25);   // v5.1: boca um pouco maior, como na referência
    drawOps(MOUTH_PATHS[state.mouth || e.mouth] || MOUTH_PATHS.smile);
    x.restore();
    tex.needsUpdate = true;
    state.dirty = false;
  }

  return {
    texture: tex,
    state,
    set(patch) { Object.assign(state, patch); state.dirty = true; },
    update() { if (state.dirty) draw(); },
  };
}
