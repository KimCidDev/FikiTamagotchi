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
  const body = new THREE.Group(); body.name = 'hips'; body.position.y = 0.33;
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
  const neck = new THREE.Group(); neck.name = 'neck'; neck.position.y = 0.52;
  chest.add(neck); J.neck = neck;
  const head = new THREE.Group(); head.name = 'head'; head.position.y = 0.3;
  neck.add(head); J.head = head;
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
  finPivot.position.set(0.08, 0.29, -0.02);
  const fin = new THREE.Mesh(finGeometry(), M.fin);
  fin.position.set(-0.17, 0.03, 0.02); fin.rotation.z = 0.12;
  finPivot.add(fin);
  head.add(finPivot);
  J.fin = finPivot;

  // --- braços ---
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const sh = new THREE.Group(); sh.name = `upperArm.${side}`;
    sh.position.set(sx * 0.27, 0.43, 0.0);
    sh.rotation.z = sx * 0.32;
    chest.add(sh);
    const sleeve = capsule(0.075, 0.2, M.hoodie);
    sleeve.position.y = -0.14;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16), M.hoodieDark);
    cuff.position.y = -0.27;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), M.skin);
    hand.scale.set(1, 1.1, 0.85); hand.position.y = -0.33;
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), M.skin);
    thumb.position.set(-sx * 0.05, -0.31, 0.04);
    sh.add(sleeve, cuff, hand, thumb);
    J[`arm${side}`] = sh;
    J[`hand${side}`] = hand;
    const socket = new THREE.Object3D(); socket.name = `socket${side}`;
    socket.position.set(0, -0.36, 0.05);
    sh.add(socket);
    J[`socket${side}`] = socket;
    if (side === 'L') {
      // relógio de pulso: onde o Fiki "pede" a comida
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.014, 8, 24), M.phones);
      band.name = 'keep_watch_band'; band.rotation.x = Math.PI / 2; band.position.y = -0.235;
      const wface = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.012, 0.045, 2, 0.006), new THREE.MeshBasicMaterial({ color: '#35e6f5', toneMapped: false }));
      wface.name = 'keep_watch_face'; wface.position.set(0, -0.235, 0.082);
      sh.add(band, wface);
      J.watch = wface;
    }
  }

  // --- pernas e tênis ---
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const th = new THREE.Group(); th.name = `thigh.${side}`;
    th.position.set(sx * 0.12, 0.0, 0.0);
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
  hit.position.y = 0.85; hit.name = 'fiki_hit';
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
      clone.material = clone.material.clone();
      clone.material.emissive = new THREE.Color('#8a5cff'); clone.material.emissiveIntensity = 0.35;
    }
    joint.add(clone);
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
