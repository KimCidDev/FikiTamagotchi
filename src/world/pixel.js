import { tx } from '../i18n.js';
// Comidinhas "digital-analógicas": sprites 16×16 estilo 16 bits.
// Cada comida tem dois estados: inteira e restos. Viram voxels no 3D e ícones na geladeira/bandeja.
import * as THREE from 'three';

export const PAL = {
  k: '#2a1a52', g: '#3fbf4a', G: '#2a8a34', l: '#9be86f', w: '#ffffff', c: '#f5ecd0', p: '#ff6fd0',
  r: '#ff4d6d', R: '#c2264a', b: '#7a4a28', y: '#ffd54a', o: '#f2a93b', O: '#c07a20', t: '#efc074',
  v: '#9b7bff', a: '#3ee6f2', n: '#a0522d',
};

const S = (rows) => rows.map((r) => (r + '................').slice(0, 16));

export const FOODS = {
  coco: {
    label: tx('Água de coco', 'Coconut water', 'Agua de coco'),
    full: S([
      '........pp......',
      '........p.......',
      '.......pp.......',
      '.....kkpkkk.....',
      '....kcccccck....',
      '...kgcwwwwcgk...',
      '..kgggcccccggk..',
      '..kgglgggggggk..',
      '.kgglgggggggGGk.',
      '.kgglggggggggGk.',
      '.kgggggggggggGk.',
      '.kgggggggggggGk.',
      '..kgggggggggGk..',
      '..kGgggggggGGk..',
      '...kGGGGGGGGk...',
      '....kkkkkkkk....',
    ]),
    rest: S([
      '................', '................', '................', '................', '................',
      '................', '................', '................',
      '..kkkk....kkkk..',
      '.kccck...kccck..',
      'kgcwck...kcwcgk.',
      'kgcck.....kccgk.',
      'kggk.......kggk.',
      '.kgk.......kgk..',
      '..kk.......kk...',
      '................',
    ]),
  },
  maca: {
    label: tx('Maçã', 'Apple', 'Manzana'),
    full: S([
      '.......kk.......',
      '.......kb.kk....',
      '......kbkkllk...',
      '.....kkbkllk....',
      '...kkrrkkkk.....',
      '..krrrrrrrrk....',
      '.krrwrrrrrrRk...',
      '.krwrrrrrrrRk...',
      '.krrrrrrrrrRk...',
      '.krrrrrrrrrRk...',
      '.krrrrrrrrRRk...',
      '..krrrrrrrRk....',
      '..kRrrrrrRRk....',
      '...kRRkkRRk.....',
      '....kk..kk......',
      '................',
    ]),
    rest: S([
      '................', '................',
      '.......kk.......',
      '.......kb.......',
      '......krrk......',
      '.....krRrk......',
      '......kcck......',
      '......kcck......',
      '.....kcccck.....',
      '......kcck......',
      '......kcck......',
      '.....krrrrk.....',
      '.....kRrrRk.....',
      '......kkkk......',
      '................', '................',
    ]),
  },
  paoqueijo: {
    label: tx('Pão de queijo', 'Cheese bread', 'Pan de queso'),
    full: S([
      '................', '................', '................',
      '.....kkkkkk.....',
      '...kkttttttkk...',
      '..ktywtttttttk..',
      '.ktywtttottttok.',
      '.kttttottttottk.',
      '.ktottttttotttk.',
      '.kottttttottttk.',
      '.kOottttottttOk.',
      '..kOOoooooooOk..',
      '...kkOOOOOOkk...',
      '.....kkkkkk.....',
      '................', '................',
    ]),
    rest: S([
      '................', '................', '................', '................', '................',
      '................', '................', '................', '................',
      '...kk.......kk..',
      '..ktok.....ktk..',
      '...kk...kk..kk..',
      '.......kotk.....',
      '........kk......',
      '................', '................',
    ]),
  },
  burger: {
    label: tx('Hambúrguer', 'Burger', 'Hamburguesa'),
    full: S([
      '................', '................',
      '....kkkkkkkk....',
      '...koooowoook...',
      '..kowoooowoowk..',
      '..koooooooooook.',
      '..kllllllllllk..',
      '..kbbbbbbbbbbk..',
      '..knnnnnnnnnnk..',
      '..kyyyyyyyyyyk..',
      '..koooooooooook.',
      '...kOOOOOOOOOk..',
      '....kkkkkkkkk...',
      '................', '................', '................',
    ]),
    rest: S([
      '................', '................', '................', '................', '................',
      '................', '................', '................',
      '.....kkkk.......',
      '....kooowk......',
      '...kooook.......',
      '...kllk.........',
      '...kOOOk........',
      '....kkk.........',
      '................', '................',
    ]),
  },
};

// Desenha um sprite num canvas (nítido, sem suavização).
export function drawSprite(ctx, sprite, x, y, px) {
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 16; c++) {
      const ch = sprite[r][c];
      if (ch === '.') continue;
      ctx.fillStyle = PAL[ch] || '#ff00ff';
      ctx.fillRect(x + c * px, y + r * px, px, px);
    }
  }
}

export function spriteCanvas(sprite, size = 64) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  drawSprite(x, sprite, 0, 0, size / 16);
  return cv;
}

// Sprite → voxels (uma caixinha por pixel, com leve brilho "digital").
const voxGeo = new THREE.BoxGeometry(1, 1, 1);
export function voxelize(sprite, px = 0.03, depth = 2) {
  const cells = [];
  for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) if (sprite[r][c] !== '.') cells.push([r, c, sprite[r][c]]);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05, emissive: '#ffffff', emissiveIntensity: 0.12, vertexColors: false });
  const mesh = new THREE.InstancedMesh(voxGeo, mat, cells.length * depth);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  let i = 0;
  for (const [r, c, ch] of cells) {
    for (let d = 0; d < depth; d++) {
      m.makeScale(px * 0.96, px * 0.96, px * 0.96);
      m.setPosition((c - 7.5) * px, (15 - r) * px + px / 2, (d - (depth - 1) / 2) * px);
      mesh.setMatrixAt(i, m);
      col.set(PAL[ch]);
      mesh.setColorAt(i, col);
      i++;
    }
  }
  mesh.userData.cells = i;
  mesh.userData.px = px;
  return mesh;
}
