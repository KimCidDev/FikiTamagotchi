// Fiki 3D montado por código a partir das proporções medidas nas vistas dos vídeos
// (frente g2 t=3,1s, costas g2 t=2,0s, perfil g5 t=0,2s).
// É o "blockout vivo": vai ser trocado pelo GLB do Blender, mantendo os mesmos nomes de junta.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../vendor/three/addons/RoundedBoxGeometry.js';

export const PALETTE = {
  shell: '#f7f4fc',      // branco-perolado com leve lilás (luz neutra dos vídeos)
  visor: '#07040f',
  hoodie: '#5b2fb8',
  hoodieDark: '#4a2597',
  phones: '#6a43cf',
  phonesRing: '#b49cff',
  skin: '#f4f1f8',       // pernas e mãos brancas
  shoeUpper: '#5a33b0',
  sole: '#f3f0f8',
  cyan: '#35e6f5',
  string: '#efeaf6',
};

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });

// Logo F da Femik desenhado em canvas (fallback fiel até chegar o vetor oficial).
function femikLogoTexture(size = 256) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const x = cv.getContext('2d');
  const s = size / 100;
  const g1 = x.createLinearGradient(20 * s, 0, 80 * s, 0); g1.addColorStop(0, '#ff6fd0'); g1.addColorStop(1, '#a78bfa');
  const g2 = x.createLinearGradient(20 * s, 40 * s, 75 * s, 85 * s); g2.addColorStop(0, '#9b7bff'); g2.addColorStop(1, '#3ee6f2');
  const rr = (px, py, w, h, r) => { x.beginPath(); x.roundRect(px * s, py * s, w * s, h * s, r * s); x.fill(); };
  x.fillStyle = g1; rr(20, 16, 60, 18, 6);          // barra de cima
  x.fillStyle = g2; rr(20, 40, 52, 18, 6);          // barra do meio
  rr(20, 40, 20, 46, 7);                            // haste
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Aleta: gota achatada, arqueada, degradê roxo → ciano (cores por vértice).
function finGeometry() {
  const g = new THREE.SphereGeometry(1, 40, 20);
  const p = g.attributes.position;
  const col = [];
  const cTip = new THREE.Color('#c25cf0'), cMid = new THREE.Color('#8e7cff'), cBase = new THREE.Color('#45dcf2');
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const u = (x + 1) / 2;                 // 0 = ponta (esquerda), 1 = haste (direita)
    const taper = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.7;
    x = x * 0.32;
    y = y * 0.075 * taper + Math.sin(u * Math.PI) * 0.1 - (1 - u) * 0.05; // arco
    z = z * 0.16 * taper;
    p.setXYZ(i, x, y, z);
    const c = u < 0.5 ? cTip.clone().lerp(cMid, u * 2) : cMid.clone().lerp(cBase, (u - 0.5) * 2);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Casco da cabeça: superelipsoide (mais "tela de TV" que esfera).
function shellGeometry() {
  const g = new THREE.SphereGeometry(1, 48, 32);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    p.setXYZ(i, f(x, 0.78) * 0.41, f(y, 0.85) * 0.31, f(z, 0.8) * 0.37);
  }
  g.computeVertexNormals();
  return g;
}

// Moletom: perfil de revolução (sino arredondado), achatado na profundidade.
function hoodieGeometry() {
  const pts = [
    [0.0, 0.0], [0.25, 0.0], [0.31, 0.03], [0.32, 0.1], [0.315, 0.25], [0.3, 0.38], [0.26, 0.47], [0.17, 0.53], [0.09, 0.555], [0.0, 0.56],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 40);
  g.scale(1, 1, 0.78);
  g.computeVertexNormals();
  return g;
}

function capsule(r, len, mat) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16), mat);
  return m;
}

export const HIPS_Y = 0.36;      // quadril (v5.2: pernas mais curtas que no Blender, ver adjustProportions)
export const HEAD_OFF = 0.30;   // centro visual da cabeça acima do pivô

export function buildFiki({ faceTexture }) {
  const M = {
    shell: new THREE.MeshPhysicalMaterial({ color: PALETTE.shell, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    visor: new THREE.MeshPhysicalMaterial({ color: PALETTE.visor, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
    face: new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false, toneMapped: false }),
    hoodie: std(PALETTE.hoodie, { roughness: 0.92 }),
    hoodieDark: std(PALETTE.hoodieDark, { roughness: 0.95 }),
    phones: std(PALETTE.phones, { roughness: 0.4 }),
    ring: std(PALETTE.phonesRing, { roughness: 0.35, emissive: '#5b3bd0', emissiveIntensity: 0.25 }),
    skin: new THREE.MeshPhysicalMaterial({ color: PALETTE.skin, roughness: 0.45, clearcoat: 0.3 }),
    upper: std(PALETTE.shoeUpper, { roughness: 0.6 }),
    sole: std(PALETTE.sole, { roughness: 0.6 }),
    glow: new THREE.MeshBasicMaterial({ color: PALETTE.cyan, toneMapped: false }),
    string: std(PALETTE.string, { roughness: 0.5 }),
    fin: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1, emissive: '#3a1a7a', emissiveIntensity: 0.25 }),
    logo: new THREE.MeshBasicMaterial({ map: femikLogoTexture(), transparent: true, toneMapped: false, depthWrite: false }),
  };

  const J = {}; // juntas
  const root = new THREE.Group(); root.name = 'fiki_root';
  const body = new THREE.Group(); body.name = 'hips'; body.position.y = 0.43;  // igual ao Blender no carregamento; a pose baixa para HIPS_Y
  root.add(body);
  J.root = root; J.hips = body;

  // --- moletom / tronco ---
  const chest = new THREE.Group(); chest.name = 'chest';
  body.add(chest); J.chest = chest;
  const hoodie = new THREE.Mesh(hoodieGeometry(), M.hoodie);
  hoodie.position.y = -0.03;
  chest.add(hoodie);
  // barra canelada
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 8, 40), M.hoodieDark);
  hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.78, 1); hem.position.y = 0.0;
  chest.add(hem);
  // bolso canguru
  const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.14, 0.04, 3, 0.02), M.hoodieDark);
  pocket.position.set(0, 0.13, 0.235); pocket.rotation.x = -0.12;
  chest.add(pocket);
  // logo no peito
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), M.logo);
  logo.position.set(0, 0.27, 0.262); logo.rotation.x = -0.12;
  chest.add(logo);
  // cordões do capuz
  for (const sx of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 6), M.string);
    s.position.set(sx * 0.07, 0.44, 0.215); s.rotation.x = -0.4;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8), std('#b9b4c6', { metalness: 0.6, roughness: 0.3 }));
    tip.position.set(sx * 0.07, 0.385, 0.24);
    chest.add(s, tip);
  }
  // capuz (atrás do pescoço)
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.06, 10, 24, Math.PI * 1.3), M.hoodie);
  hood.position.set(0, 0.52, -0.04); hood.rotation.set(Math.PI / 2 + 0.2, 0, Math.PI * 1.15);
  chest.add(hood);
  // mochila
  const pack = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.4, 0.17, 4, 0.07), M.hoodieDark);
  pack.position.set(0, 0.27, -0.27);
  chest.add(pack);
  const packStrip = new THREE.Mesh(new RoundedBoxGeometry(0.025, 0.2, 0.03, 2, 0.01), M.glow);
  packStrip.position.set(-0.23, 0.25, -0.24);
  chest.add(packStrip);
  const packLogo = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), M.logo);
  packLogo.position.set(0, 0.3, -0.358); packLogo.rotation.y = Math.PI;
  chest.add(packLogo);
  for (const sx of [-1, 1]) { // alças
    const st = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.36, 0.03, 2, 0.012), M.phones);
    st.position.set(sx * 0.19, 0.3, 0.17); st.rotation.x = -0.25;
    chest.add(st);
  }

  // --- cabeça ---
  // v5: pivô da cabeça no pescoço (como no Blender); o centro visual da cabeça fica HEAD_OFF acima
  const neck = new THREE.Group(); neck.name = 'neck'; neck.position.y = 0.62;
  chest.add(neck); J.neck = neck;
  const headPivot = new THREE.Group(); headPivot.name = 'head'; headPivot.position.y = 0.05;
  neck.add(headPivot); J.head = headPivot;
  const head = new THREE.Group(); head.position.y = HEAD_OFF;   // primitivas (até o GLB chegar)
  headPivot.add(head);
  head.add(new THREE.Mesh(shellGeometry(), M.shell));
  // visor: hemisfério frontal achatado, projetado para fora do casco
  const front = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI, 0, Math.PI);
  const visor = new THREE.Mesh(front, M.visor);
  visor.scale.set(0.31, 0.205, 0.1); visor.position.set(0, 0.0, 0.295);
  head.add(visor);
  const face = new THREE.Mesh(front, M.face);
  face.name = 'keep_face';
  face.scale.set(0.314, 0.208, 0.103); face.position.copy(visor.position);
  face.renderOrder = 3;
  head.add(face);
  J.face = face;
  // fones
  for (const sx of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(sx * 0.395, -0.01, -0.01);
    cup.rotation.z = sx * Math.PI / 2;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.1, 32), M.phones);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 10, 32), M.ring);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.051;
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), M.logo);
    lg.rotation.x = -Math.PI / 2; lg.rotation.z = sx > 0 ? Math.PI / 2 : -Math.PI / 2; lg.position.y = 0.052;
    cup.add(c, ring, lg);
    head.add(cup);
  }
  // aleta com pivô na haste (balança com o movimento da cabeça)
  const finPivot = new THREE.Group(); finPivot.name = 'fin';
  finPivot.position.set(0.07, 0.605, -0.09);
  const fin = new THREE.Mesh(finGeometry(), M.fin);
  fin.position.set(-0.17, 0.03, 0.02); fin.rotation.z = 0.12;
  fin.position.y -= 0.315;
  finPivot.add(fin);
  headPivot.add(finPivot);
  J.fin = finPivot;

  // --- braços ---
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const sh = new THREE.Group(); sh.name = `upperArm.${side}`;
    // v5: ombro e cotovelo nas posições do esqueleto do Blender (a malha já vem com o braço aberto)
    sh.position.set(sx * 0.27, 0.43, 0.0);
    chest.add(sh);
    const sleeve = capsule(0.075, 0.1, M.hoodie);
    sleeve.position.set(sx * 0.022, -0.08, 0);
    sh.add(sleeve);
    const fa = new THREE.Group(); fa.name = `forearm.${side}`;
    fa.position.set(sx * 0.044, -0.164, 0);
    sh.add(fa);
    const sleeve2 = capsule(0.068, 0.1, M.hoodie);
    sleeve2.position.set(sx * 0.022, -0.08, 0.012);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.045, 16), M.hoodieDark);
    cuff.position.set(sx * 0.038, -0.14, 0.02);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), M.skin);
    hand.scale.set(1, 1.1, 0.85); hand.position.set(sx * 0.048, -0.2, 0.026);
    fa.add(sleeve2, cuff, hand);
    J[`arm${side}`] = sh;
    J[`forearm${side}`] = fa;
    J[`hand${side}`] = hand;
    const socket = new THREE.Object3D(); socket.name = `socket${side}`;
    socket.position.set(sx * 0.055, -0.235, 0.06);
    fa.add(socket);
    J[`socket${side}`] = socket;
    if (side === 'L') {
      // relógio de pulso no antebraço: onde o Fiki "pede" a comida
      const tilt = Math.atan2(0.044, 0.162);
      const wrist = new THREE.Group(); wrist.position.set(0.03, -0.11, 0.016); wrist.rotation.z = tilt;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.071, 0.012, 8, 28), M.phones);
      band.name = 'keep_watch_band'; band.rotation.x = Math.PI / 2;
      const wface = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.012, 0.042, 2, 0.006), new THREE.MeshBasicMaterial({ color: '#35e6f5', toneMapped: false }));
      wface.name = 'keep_watch_face'; wface.position.set(0, 0, 0.078); wface.rotation.x = Math.PI / 2;
      wrist.add(band, wface);
      fa.add(wrist);
      J.watch = wface;
    }
  }

  // --- pernas e tênis ---
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const th = new THREE.Group(); th.name = `thigh.${side}`;
    th.position.set(sx * 0.15, 0.0, 0.0);
    body.add(th);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.2, 16), M.skin);
    leg.position.y = -0.1;
    th.add(leg);
    const shoe = new THREE.Group(); shoe.position.set(0, -0.25, 0.03);
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.07, 0.3, 3, 0.03), M.sole);
    sole.position.y = -0.045;
    const upper = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.1, 0.25, 3, 0.045), M.upper);
    upper.position.set(0, 0.03, -0.01);
    const band = new THREE.Mesh(new RoundedBoxGeometry(0.175, 0.03, 0.12, 2, 0.012), M.sole);
    band.position.set(0, 0.045, 0.05);
    const strip = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.025, 0.11, 2, 0.008), M.glow);
    strip.position.set(sx * 0.088, -0.005, 0.03);
    shoe.add(sole, upper, band, strip);
    th.add(shoe);
    J[`leg${side}`] = th;
  }

  // sombra de contato (blob)
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(30,40,20,.45)'); gr.addColorStop(1, 'rgba(30,40,20,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.name = 'keep_shadow';
  root.add(shadow);
  J.shadow = shadow;

  // colisor invisível para o toque (carinho)
  const hit = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 4, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.95; hit.name = 'fiki_hit';
  root.add(hit);
  J.hit = hit;

  // pose de descanso dos braços
  J.armL.userData.rest = J.armL.rotation.clone();
  J.armR.userData.rest = J.armR.rotation.clone();

  return { root, J, materials: M };
}

// Troca as malhas primitivas pelas do GLB do Blender, peça por peça, mantendo as juntas
// (e portanto toda a animação procedural). Os nomes dos ossos do Blender são os mesmos das juntas.
const BONE_TO_JOINT = {
  root: 'root', hips: 'hips', chest: 'chest', neck: 'neck', head: 'head', fin: 'fin',
  'upperArm.L': 'armL', upperArmL: 'armL', 'upperArm.R': 'armR', upperArmR: 'armR',
  'forearm.L': 'forearmL', forearmL: 'forearmL', 'forearm.R': 'forearmR', forearmR: 'forearmR',
  'thigh.L': 'legL', thighL: 'legL', 'thigh.R': 'legR', thighR: 'legR',
};
export function applyGLB(rig, gltfScene) {
  const { root, J } = rig;
  // remove as primitivas visuais (mantém rosto, sombra, colisor, relógio)
  const prim = [];
  root.traverse((o) => { if (o.isMesh && !o.name.startsWith('keep_') && o.name !== 'fiki_hit') prim.push(o); });
  prim.forEach((o) => o.parent.remove(o));
  root.updateWorldMatrix(true, true);
  gltfScene.updateWorldMatrix(true, true);
  const meshes = [];
  gltfScene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const inv = new THREE.Matrix4();
  let visorClone = null;
  for (const m of meshes) {
    let p = m.parent, joint = null;
    while (p && !joint) { joint = BONE_TO_JOINT[p.name] ? J[BONE_TO_JOINT[p.name]] : null; p = p.parent; }
    joint = joint || J.chest;
    const world = m.matrixWorld.clone();
    inv.copy(joint.matrixWorld).invert();
    const local = inv.multiply(world);
    const clone = m.clone();
    clone.matrixAutoUpdate = true;
    local.decompose(clone.position, clone.quaternion, clone.scale);
    if (m.name === 'visor' || m.name.startsWith('visor')) clone.renderOrder = 1;
    if (m.name === 'fin' && clone.material) { // aleta mais luminosa, como nas referências
      // degradê pastel com brilho próprio (a cor de cada vértice também emite), para não escurecer com a luz da cena
      clone.material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4 });
      clone.material.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * 0.1;');
      };
    }
    joint.add(clone);
    if (m.name === 'visor') visorClone = clone;
  }
  // rosto: mesma malha do visor (tem UV da janela inteira), com a textura do rosto por cima
  if (visorClone && J.face) {
    const geo = visorClone.geometry.clone();
    const uv = geo.attributes.uv;
    if (uv) { for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); uv.needsUpdate = true; } // glTF → convenção three (flipY)
    const mat = J.face.material;
    mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
    const faceMesh = new THREE.Mesh(geo, mat);
    faceMesh.name = 'keep_face'; faceMesh.renderOrder = 3;
    faceMesh.position.copy(visorClone.position); faceMesh.quaternion.copy(visorClone.quaternion); faceMesh.scale.copy(visorClone.scale);
    J.face.parent.remove(J.face);
    visorClone.parent.add(faceMesh);
    J.face = faceMesh;
  }
  adjustProportions(rig);
}

// v5.2 (Kim): o Fiki estava "alto e magro", com a cabeça flutuando acima do corpo.
// Ajuste fino sobre a malha do Blender, peça por peça, sem mexer no rosto:
//  - pescoço mais baixo: a cabeça encosta na gola do moletom;
//  - pernas mais curtas (o quadril desce e os tênis sobem junto);
//  - tronco mais largo e encorpado;
//  - ombros mais baixos e para dentro, escondidos sob as alças da mochila;
//  - alças largas da mochila por cima dos ombros (as do Blender eram finas demais e sumiam).
const PROP = { neckDrop: 0.13, legCut: 0.07, wideX: 1.13, wideZ: 1.08 };
const HALF_W = [[0, 0.31], [0.12, 0.325], [0.4, 0.315], [0.66, 0.29], [0.8, 0.26], [0.9, 0.21], [0.96, 0.15], [1, 0.1]];
const HALF_D = [[0, 0.2], [0.15, 0.215], [0.45, 0.21], [0.7, 0.198], [0.85, 0.18], [0.95, 0.13], [1, 0.095]];
const lerpTab = (tab, v) => {
  for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const [a0, b0] = tab[i - 1], [a1, b1] = tab[i]; return b0 + (b1 - b0) * (v - a0) / (a1 - a0); }
  return tab[tab.length - 1][1];
};
// superfície do moletom em coordenadas locais do peito (já com o alargamento)
const BODY_Y0 = 0.40 - 0.43, BODY_Y1 = 0.97 - 0.43, BODY_N = 2.5;
function bodyZ(x, y, side) {
  const v = Math.min(1, Math.max(0, (y - BODY_Y0) / (BODY_Y1 - BODY_Y0)));
  const w = lerpTab(HALF_W, v) * PROP.wideX, d = lerpTab(HALF_D, v) * PROP.wideZ;
  const k = Math.min(0.999, Math.abs(x) / w);
  return side * d * (1 - k ** BODY_N) ** (1 / BODY_N);
}
function strapGeometry(sx) {
  const x = sx * 0.255, out = 0.016, pts = [];   // v5.3: alças nas laterais do tronco (marcação do Kim)
  for (const y of [0.22, 0.32, 0.4, 0.45]) pts.push(new THREE.Vector3(x, y, bodyZ(x, y, -1) - out));
  pts.push(new THREE.Vector3(x, 0.49, -0.07), new THREE.Vector3(x, 0.502, 0.0), new THREE.Vector3(x, 0.49, 0.07));
  for (const y of [0.45, 0.39, 0.31, 0.23, 0.16]) pts.push(new THREE.Vector3(x, y, bodyZ(x, y, 1) + out));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  // fita com largura sempre no eixo X (de lado) e espessura para fora do corpo
  const N = 64, hw = 0.037, ht = 0.012, X = new THREE.Vector3(1, 0, 0);
  const pos = [], idx = [];
  const T = new THREE.Vector3(), Nn = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    curve.getPointAt(u, c); curve.getTangentAt(u, T);
    Nn.crossVectors(X, T).normalize();
    if (Nn.dot(new THREE.Vector3(0, c.y - 0.25, c.z)) < 0) Nn.negate();   // aponta para fora do tronco
    const taper = Math.min(1, u * 14, (1 - u) * 14) * 0.25 + 0.75;
    for (const [sx_, sn] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = c.clone().addScaledVector(X, sx_ * hw * taper).addScaledVector(Nn, sn * ht);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 4; k++) {
      const a0 = i * 4 + k, a1 = i * 4 + ((k + 1) % 4), b0 = a0 + 4, b1 = a1 + 4;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  idx.push(0, 1, 2, 0, 2, 3); const L = N * 4; idx.push(L, L + 2, L + 1, L, L + 3, L + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function adjustProportions({ J }) {
  // cabeça encostada na gola
  J.neck.position.y -= PROP.neckDrop;
  // tronco: alarga as peças presas ao peito (moletom, bolso, capuz, mochila…) em volta do eixo do corpo
  const S = new THREE.Matrix4().makeScale(PROP.wideX, 1, PROP.wideZ), m = new THREE.Matrix4();
  for (const o of [...J.chest.children]) {
    if (!o.isMesh) continue;
    if (/^strap/i.test(o.name)) { o.visible = false; continue; }      // alças finas do Blender → trocadas abaixo
    m.compose(o.position, o.quaternion, o.scale).premultiply(S).decompose(o.position, o.quaternion, o.scale);
  }
  // v5.3 ombros DENTRO do tronco, sob a alça da mochila: o pivô entra no corpo e uma bola de tecido
  // (cor do moletom) fecha a boca da manga, então o braço gira sem mostrar o cilindro aberto.
  // Cotovelo: outra bola de tecido no pivô do antebraço, para a dobra ficar contínua.
  const hoodieMat = J.chest.children.find((o) => o.isMesh && /^hoodie/i.test(o.name) && !/hem|pocket/i.test(o.name))?.material
    || new THREE.MeshStandardMaterial({ color: '#5a3196', roughness: 0.9 });
  for (const [k, sx] of [['armL', 1], ['armR', -1]]) {
    J[k].position.x = sx * 0.235; J[k].position.y -= 0.075;
    // a manga de cima vem do Blender começando no ombro antigo: puxa para dentro junto com o pivô
    for (const o of J[k].children) if (o.isMesh && /sleeve_?upper|sleeveupper/i.test(o.name)) o.position.x += sx * 0.012;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 24, 16), hoodieMat);
    cap.name = 'shoulder_cap'; cap.scale.set(1, 1.05, 0.95);
    J[k].add(cap);
    const fk = k === 'armL' ? 'forearmL' : 'forearmR';
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.076, 20, 14), hoodieMat);
    elbow.name = 'elbow_cap';
    J[fk].add(elbow);
  }
  // pernas mais curtas: encolhe a perna a partir do quadril e sobe o tênis
  for (const k of ['legL', 'legR']) {
    const len = 0.33, kk = (len - PROP.legCut) / len;
    for (const o of J[k].children) {
      if (!o.isMesh) continue;
      if (/^leg/i.test(o.name)) { m.compose(o.position, o.quaternion, o.scale).premultiply(new THREE.Matrix4().makeScale(1, kk, 1)).decompose(o.position, o.quaternion, o.scale); }
      else o.position.y += PROP.legCut;
    }
  }
  // alças da mochila, largas, por cima dos ombros
  const strapMat = new THREE.MeshStandardMaterial({ color: '#3b2275', roughness: 0.62, side: THREE.DoubleSide });
  for (const sx of [1, -1]) {
    const st = new THREE.Mesh(strapGeometry(sx), strapMat);
    st.name = `pack_strap.${sx > 0 ? 'L' : 'R'}`;
    J.chest.add(st);
  }
}

// Copia a pose de um rig para outro idêntico (usado no reflexo da água).
export function syncPose(src, dst) {
  const a = [], b = [];
  src.traverse((o) => a.push(o));
  dst.traverse((o) => b.push(o));
  for (let i = 0; i < a.length && i < b.length; i++) {
    b[i].position.copy(a[i].position);
    b[i].quaternion.copy(a[i].quaternion);
    b[i].scale.copy(a[i].scale);
  }
}
