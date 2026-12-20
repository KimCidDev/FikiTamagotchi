// Rosto do Fiki 3D: canvas desenhado e aplicado como textura no visor.
// Mesmas expressões do 2D (expressions.js), redesenhadas com Path2D.
import * as THREE from 'three';
import { EXPRESSIONS } from './expressions.js';

const W = 512, H = 320;
// centro do visor no canvas (hemisfério: u = esquerda→direita, v = cima→baixo)
const CX = W / 2, CY = H * 0.5;   // v5: a textura cobre só a janela do visor (feijão)
const EYE_DX = 118, EYE_Y = -20, MOUTH_Y = 30, CHEEK_DX = 170, CHEEK_Y = 46;
const S = 0.98; // escala das formas (mesmas coordenadas do 2D)

const EYE_PATHS = {
  happy: [['fill', 'M-58 20 Q0 -54 58 20 Q0 -16 -58 20Z']],
  small: [['fill', 'M-40 14 Q0 -36 40 14 Q0 -10 -40 14Z']],
  round: [['ellipse', 0, 0, 31, 37]],
  excited: [['ellipse', 0, -2, 36, 42], ['white', -11, -15, 9]],
  sleepy: [['fill', 'M-46 -2 L46 -2 A46 30 0 0 1 -46 -2Z']],
  closed: [['stroke', 'M-44 0 Q0 26 44 0', 11]],
  sparkle: [['fill', 'M-58 20 Q0 -54 58 20 Q0 -16 -58 20Z'], ['star', 'M0 -70 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z']],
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
    const e = EXPRESSIONS[state.expr] || EXPRESSIONS.happy;
    x.clearRect(0, 0, W, H);
    const lx = state.lookX * 22, ly = state.lookY * 12;
    // bochechas
    x.save();
    x.globalAlpha = Math.min(1, e.blush);
    x.shadowColor = 'rgba(255,90,180,.9)'; x.shadowBlur = e.blush > 1 ? 18 : 10;
    x.fillStyle = e.blush > 1 ? '#ff3fa8' : '#ff5fb8';
    for (const sx of [-1, 1]) {
      x.save();
      x.translate(CX + sx * CHEEK_DX + lx * 0.6, CY + CHEEK_Y + ly * 0.6);
      x.rotate(0.32);
      x.beginPath(); x.roundRect(-13, -11, 10, 22, 5); x.roundRect(4, -11, 10, 22, 5); x.fill();
      x.restore();
    }
    x.restore();
    // olhos
    const blinkScale = 1 - state.blink * 0.92;
    for (const sx of [-1, 1]) {
      x.save();
      x.translate(CX + sx * EYE_DX + lx, CY + EYE_Y + ly);
      x.scale(S, S * blinkScale);
      drawOps(EYE_PATHS[e.eyes] || EYE_PATHS.happy);
      x.restore();
    }
    // boca
    x.save();
    x.translate(CX + lx * 0.8, CY + MOUTH_Y + ly * 0.8);
    x.scale(S, S);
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
