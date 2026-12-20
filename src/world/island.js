// Cenário 1: ilha de grama no mar calmo, céu turquesa com neblina de profundidade.
// Referência visual: ilha plana com palmeiras finas, reflexo espelhado na água.
import * as THREE from 'three';

// Paleta Femik (rosa #ff6fd0 → violeta #9b7bff → ciano #3ee6f2, roxo profundo #3d1f86).
// Modo claro = amanhecer; modo escuro = anoitecer; descanso = noite.
const C = (h) => new THREE.Color(h);
const PALETTES = {
  dawn: {
    top: C('#7fd4f4'), mid: C('#c3b2ff'), hor: C('#ffc6e6'), sea: C('#8ec3ec'), sun: C('#fff0f8'), sunGlow: C('#ff9fd8'),
    sunI: 2.1, sunCol: C('#ffe1ef'), hemiSky: C('#fff0fb'), hemiGround: C('#6f9a45'), hemiI: 1.9, stars: 0, lamp: 0, exposure: 1.15, sunY: 4,
  },
  dusk: {
    top: C('#160c3a'), mid: C('#43209a'), hor: C('#d257c8'), sea: C('#2c1f66'), sun: C('#ffb3e6'), sunGlow: C('#ff6fd0'),
    sunI: 0.55, sunCol: C('#ff9ad8'), hemiSky: C('#7a64e0'), hemiGround: C('#26402a'), hemiI: 0.8, stars: 0.55, lamp: 1, exposure: 1.05, sunY: 0.6,
  },
  night: {
    top: C('#0a0620'), mid: C('#26145e'), hor: C('#6d3fb0'), sea: C('#1b1446'), sun: C('#d9ccff'), sunGlow: C('#7a5ae0'),
    sunI: 0.2, sunCol: C('#9d8cff'), hemiSky: C('#4a3a9a'), hemiGround: C('#1a2a1e'), hemiI: 0.5, stars: 1, lamp: 1, exposure: 1.0, sunY: -2,
  },
};
const SKY_DAY = { top: PALETTES.dawn.top, mid: PALETTES.dawn.mid, hor: PALETTES.dawn.hor };

// ruído suave barato (soma de senos), determinístico
const n2 = (x, z) => Math.sin(x * 1.7 + z * 0.6) * 0.5 + Math.sin(x * 0.7 - z * 1.9) * 0.35 + Math.sin(x * 3.1 + z * 2.3) * 0.15;

export const ISLAND_RADIUS = 6.2;
// Altura do chão da ilha em (x,z). Fora da ilha: abaixo d'água.
export function groundHeight(x, z) {
  const r = Math.hypot(x, z * 1.25);
  const edge = THREE.MathUtils.smoothstep(r, ISLAND_RADIUS * 0.55, ISLAND_RADIUS);
  return (0.26 + n2(x * 0.5, z * 0.5) * 0.05) * (1 - edge) - edge * 0.18;
}

function makeSky() {
  const geo = new THREE.SphereGeometry(120, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: SKY_DAY.top.clone() }, mid: { value: SKY_DAY.mid.clone() }, hor: { value: SKY_DAY.hor.clone() } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top, mid, hor; varying vec3 vP;
      void main(){ float h = clamp(vP.y, -1., 1.);
        vec3 c = h > 0. ? mix(mix(hor, mid, smoothstep(0., .18, h)), top, smoothstep(.15, .7, h)) : hor;
        gl_FragColor = vec4(c, 1.); }`,
  });
  return new THREE.Mesh(geo, mat);
}

function makeSun() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.95)');
  g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: '#fff0f8', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const sp = new THREE.Sprite(m);
  sp.scale.set(26, 26, 1);
  sp.position.set(-18, 4, -95);
  return sp;
}

function makeStars() {
  const pts = [];
  for (let i = 0; i < 260; i++) {
    const th = Math.random() * Math.PI * 2, ph = 0.12 + Math.random() * 1.2;
    pts.push(Math.cos(th) * Math.cos(ph) * 100, Math.sin(ph) * 100, Math.sin(th) * Math.cos(ph) * 100);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const m = new THREE.PointsMaterial({ color: '#fffbe6', size: 0.9, sizeAttenuation: true, transparent: true, opacity: 0, fog: false, depthWrite: false });
  return new THREE.Points(g, m);
}

// v5.3: mar sempre em movimento (ondulações com brilho) e maré: o nível sobe e desce em ciclos,
// cobrindo e descobrindo a faixa de areia; espuma onde a água encontra a praia.
export const TIDE = { period: 9, amp: 0.045, base: -0.005 };
export const tideLevel = (t) => TIDE.base + Math.sin((t / TIDE.period) * Math.PI * 2) * TIDE.amp;
function makeWater(horizon) {
  const geo = new THREE.PlaneGeometry(260, 260, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      t: { value: 0 },
      deep: { value: PALETTES.dawn.sea.clone() },
      far: { value: horizon.clone() },
      camPos: { value: new THREE.Vector3() },
      night: { value: 0 },
      level: { value: 0 },
      R: { value: ISLAND_RADIUS },
    },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float t, night, level, R; uniform vec3 deep, far, camPos; varying vec3 vW;
      float n2(float x, float z){ return sin(x*1.7+z*.6)*.5 + sin(x*.7-z*1.9)*.35 + sin(x*3.1+z*2.3)*.15; }
      float ground(vec2 p){ float r = length(vec2(p.x, p.y*1.25)); float e = smoothstep(R*.55, R, r);
        return (.26 + n2(p.x*.5, p.y*.5)*.05)*(1.-e) - e*.18; }
      float waves(vec2 p){ return sin(p.x*2.3 + t*1.4)*.5 + sin(p.y*3.1 - t*1.1)*.35 + sin((p.x+p.y)*4.7 + t*2.1)*.2 + sin((p.x-p.y)*6.3 - t*2.6)*.12; }
      void main(){
        float d = length(vW.xz - camPos.xz);
        vec2 e = vec2(.06, 0.);
        float h = waves(vW.xz);
        vec3 n = normalize(vec3(waves(vW.xz+e.xy)-h, .55, waves(vW.xz+e.yx)-h));
        vec3 v = normalize(camPos - vW);
        float fres = pow(1. - max(dot(n, v), 0.), 3.);
        float glint = pow(max(dot(reflect(-v, n), normalize(vec3(-.3,.5,-.8))), 0.), 60.);
        float fade = smoothstep(4., 55., d);
        vec3 c = mix(deep, far, fade);
        c += (n.x*.5 + n.z*.35) * .07 * (1. - fade*.7);           // ondulações visíveis perto
        c += fres * .18 * mix(vec3(1.), far, .5) + glint * .45;
        // espuma na beira da praia (acompanha a maré)
        float dep = level - ground(vW.xz);
        float foam = smoothstep(-.005, .012, dep) * (1. - smoothstep(.012, .06 + .02*sin(t*1.7 + vW.x*3.), dep));
        foam *= .65 + .35*sin(vW.x*9. + vW.z*7. + t*2.3);
        c = mix(c, vec3(1.), clamp(foam, 0., 1.) * .8);
        float a = mix(.58, 1., smoothstep(2., 26., d));
        a = max(a, foam * .9);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 2;
  return m;
}

function makeIsland() {
  // disco com bordas que mergulham na água
  const geo = new THREE.CircleGeometry(ISLAND_RADIUS + 0.6, 96, 0, Math.PI * 2);
  geo.rotateX(-Math.PI / 2);
  // adiciona anéis internos para dar relevo
  const ring = new THREE.RingGeometry(0.01, ISLAND_RADIUS + 0.6, 96, 24);
  ring.rotateX(-Math.PI / 2);
  const pos = ring.attributes.position;
  const col = [];
  const cA = new THREE.Color('#5fae2e'), cB = new THREE.Color('#8fd14a'), cC = new THREE.Color('#47902a');
  const sand = new THREE.Color('#f1dcb4'), wet = new THREE.Color('#c9b28c');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) * 0.8;
    pos.setZ(i, z);
    const y = groundHeight(x, z);
    pos.setY(i, y);
    const k = (n2(x * 2.2, z * 2.2) + 1) / 2;
    let c = cA.clone().lerp(cB, k * 0.8);
    // faixa de areia onde a maré vai e volta (mais escura/molhada embaixo)
    c.lerp(sand, THREE.MathUtils.smoothstep(0.14, 0.06, y));
    c.lerp(wet, THREE.MathUtils.smoothstep(0.03, -0.05, y));
    col.push(c.r, c.g, c.b);
  }
  ring.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  ring.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, map: groundTexture() });
  const island = new THREE.Mesh(ring, mat);
  island.name = 'ground';
  return island;
}

// v5.3: grama com lâminas afinadas (base escura → ponta clara), vento e pegadas.
// As pegadas são pontos (x, z, força) que achatam as lâminas no shader; voltam em ~1 s.
const TRAMPLE_N = 8;
const grassUniforms = { gT: { value: 0 }, gTr: { value: Array.from({ length: TRAMPLE_N }, () => new THREE.Vector4(0, 0, 0, 0)) } };
function makeGrass() {
  // lâmina com 3 triângulos, afinando até a ponta e levemente curvada
  const v = [-0.018, 0, 0, 0.018, 0, 0, -0.012, 0.036, 0.004, 0.012, 0.036, 0.004, 0, 0.075, 0.016];
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const vc = [0.55, 0.62, 0.5, 0.55, 0.62, 0.5, 0.85, 0.9, 0.78, 0.85, 0.9, 0.78, 1.15, 1.18, 1.0];
  blade.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3));
  blade.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: '#86cc45', roughness: 0.92, side: THREE.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.gT = grassUniforms.gT; sh.uniforms.gTr = grassUniforms.gTr;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float gT; uniform vec4 gTr[${TRAMPLE_N}];`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float hk = position.y / 0.075;
        // vento: balanço suave que varia pela ilha
        transformed.x += sin(gT * 1.6 + ip.x * 1.7 + ip.z * 0.9) * 0.010 * hk;
        transformed.z += cos(gT * 1.3 + ip.z * 1.5) * 0.006 * hk;
        // pisada: achata a lâmina perto dos pés
        float squash = 0.0;
        for (int i = 0; i < ${TRAMPLE_N}; i++) {
          float d = distance(ip.xz, gTr[i].xy);
          squash = max(squash, gTr[i].z * (1.0 - smoothstep(0.06, 0.2, d)));
        }
        transformed.y *= 1.0 - 0.82 * squash;
        transformed.xz *= 1.0 + 0.6 * squash;`);
  };
  const N = 12000;
  const inst = new THREE.InstancedMesh(blade, mat, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  const c = new THREE.Color();
  let i = 0;
  while (i < N) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * ISLAND_RADIUS * 0.9;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8;
    const y = groundHeight(x, z);
    if (y < 0.1) continue;                       // a faixa de areia perto da água fica sem grama
    p.set(x, y - 0.008, z);
    e.set((Math.random() - 0.5) * 0.6, Math.random() * Math.PI, (Math.random() - 0.5) * 0.6);
    q.setFromEuler(e);
    const sc = 0.55 + Math.random() * 0.8;
    s.set(sc, sc * (0.7 + Math.random() * 0.7), sc);
    m.compose(p, q, s);
    inst.setMatrixAt(i, m);
    const patch = (n2(x * 1.3, z * 1.3) + 1) / 2;      // manchas de tom, como grama de verdade
    c.setHSL(0.24 + patch * 0.05 + Math.random() * 0.02, 0.48 + patch * 0.12, 0.36 + Math.random() * 0.1 + patch * 0.06);
    inst.setColorAt(i, c);
    i++;
  }
  inst.frustumCulled = false;
  return inst;
}

// textura do chão: pontinhos e risquinhos de grama em tons variados (canvas, sem arquivo)
function groundTexture() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const x = cv.getContext('2d');
  x.fillStyle = '#7d8f60'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    const px = Math.random() * S, py = Math.random() * S, l = 2 + Math.random() * 5;
    x.strokeStyle = `hsl(${85 + Math.random() * 25}, ${40 + Math.random() * 25}%, ${30 + Math.random() * 28}%)`;
    x.lineWidth = 0.8 + Math.random() * 0.9;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 2, py - l); x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// árvore redonda (copa em bolhas) e arbusto, para variar a vegetação
function makeRoundTree(height, seed) {
  const g = new THREE.Group();
  let rnd = seed; const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, height * 0.55, 8), new THREE.MeshStandardMaterial({ color: '#8b6f4e', roughness: 0.9 }));
  trunk.position.y = height * 0.275; g.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#5aa83a', roughness: 0.8, flatShading: true });
  const crown = new THREE.Group(); crown.position.y = height * 0.62; g.add(crown);
  for (let i = 0; i < 5; i++) {
    const r = height * (0.2 + R() * 0.1);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat.clone());
    b.material.color.setHSL(0.27 + R() * 0.05, 0.5, 0.36 + R() * 0.1);
    const a = i * 1.26 + R();
    b.position.set(Math.cos(a) * r * 0.7, (R() - 0.3) * r * 0.9 + (i === 4 ? r * 0.7 : 0), Math.sin(a) * r * 0.6);
    crown.add(b);
  }
  g.userData.crown = crown;
  return g;
}
function makeBush(size, seed) {
  const g = new THREE.Group();
  let rnd = seed; const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 4; i++) {
    const r = size * (0.45 + R() * 0.25);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }));
    b.material.color.setHSL(0.28 + R() * 0.06, 0.5, 0.33 + R() * 0.1);
    b.position.set((R() - 0.5) * size, r * 0.6, (R() - 0.5) * size * 0.7);
    g.add(b);
  }
  // florzinhas em tons Femik
  const fl = ['#ff6fd0', '#9b7bff', '#3ee6f2', '#ffd36f'];
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(size * 0.07, 8, 6), new THREE.MeshStandardMaterial({ color: fl[i % 4], roughness: 0.5, emissive: fl[i % 4], emissiveIntensity: 0.15 }));
    const a = R() * Math.PI * 2;
    f.position.set(Math.cos(a) * size * 0.55, size * (0.55 + R() * 0.35), Math.sin(a) * size * 0.45);
    g.add(f);
  }
  return g;
}

function leafGeometry() {
  // folha alongada, levemente dobrada no meio e caída na ponta
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.09, 0.12, 0.11, 0.55, 0, 0.9);
  shape.bezierCurveTo(-0.11, 0.55, -0.09, 0.12, 0, 0);
  const g = new THREE.ShapeGeometry(shape, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, Math.abs(x) * 0.6 - y * y * 0.45); // vinco + caimento
  }
  g.computeVertexNormals();
  return g;
}

function makePalm(height, lean, leafCount, seed) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean * 0.3, height * 0.35, 0),
    new THREE.Vector3(lean * 0.8, height * 0.7, lean * 0.1),
    new THREE.Vector3(lean, height, 0),
  ]);
  const trunk = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.045, 6, false),
    new THREE.MeshStandardMaterial({ color: '#8b7a5a', roughness: 0.9 }),
  );
  g.add(trunk);
  const crown = new THREE.Group();
  crown.position.copy(curve.getPoint(1));
  const leaves = new THREE.InstancedMesh(leafGeometry(), new THREE.MeshStandardMaterial({ color: '#4ea32c', roughness: 0.65, side: THREE.DoubleSide }), leafCount);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), c = new THREE.Color();
  let rnd = seed;
  const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < leafCount; i++) {
    const tier = i / leafCount;
    const yaw = i * 2.39996 + R() * 0.3;             // ângulo áureo
    const pitch = -0.25 + tier * 1.9 + R() * 0.25;    // de cima (em pé) para baixo (caídas)
    e.set(0, yaw, 0, 'YXZ');
    q.setFromEuler(e);
    const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, 0));
    q.multiply(q2);
    const sc = 1.1 + R() * 0.5 - tier * 0.2;
    s.set(sc * 1.2, sc, sc);
    m.compose(new THREE.Vector3(0, -tier * 0.35, 0), q, s);
    leaves.setMatrixAt(i, m);
    c.setHSL(0.27 + R() * 0.05, 0.6, 0.32 + R() * 0.14);
    leaves.setColorAt(i, c);
  }
  crown.add(leaves);
  g.add(crown);
  g.userData.crown = crown;
  return g;
}

function blobShadow(radius, opacity = 0.35) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(20,50,10,${opacity})`); gr.addColorStop(1, 'rgba(20,50,10,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

export function createIsland(scene) {
  const sky = makeSky();
  scene.add(sky);
  const stars = makeStars();
  scene.add(stars);
  const sunSprite = makeSun();
  scene.add(sunSprite);
  scene.fog = new THREE.Fog(SKY_DAY.hor.clone(), 14, 70);

  const hemi = new THREE.HemisphereLight('#e6fdff', '#6f9a45', 2.0);
  const sun = new THREE.DirectionalLight('#fff3df', 2.2);
  sun.position.set(-5, 9, 6);
  scene.add(hemi, sun);

  // Mundo "de cima" e o reflexo espelhado embaixo da água (truque barato para celular).
  const world = new THREE.Group();
  const mirror = new THREE.Group();
  mirror.scale.y = -1;
  scene.add(world, mirror);

  const island = makeIsland();
  const grass = makeGrass();
  world.add(island, grass);
  mirror.add(island.clone(), grass.clone());

  const palms = [
    { x: -0.6, z: -3.6, h: 5.2, lean: 0.25, n: 46, seed: 7 },
    { x: 0.5, z: -4.1, h: 4.2, lean: -0.3, n: 40, seed: 21 },
    { x: -1.7, z: -3.2, h: 3.0, lean: -0.35, n: 32, seed: 99 },
    { x: 3.4, z: -2.6, h: 2.4, lean: 0.2, n: 26, seed: 5 },
  ];
  const crowns = [];
  const obstacles = [];
  for (const p of palms) {
    const y = groundHeight(p.x, p.z);
    for (const parent of [world, mirror]) {
      const t = makePalm(p.h, p.lean, p.n, p.seed);
      t.position.set(p.x, y - 0.02, p.z);
      parent.add(t);
      crowns.push({ crown: t.userData.crown, phase: p.seed });
    }
    const sh = blobShadow(0.7, 0.3);
    sh.position.set(p.x + 0.2, y + 0.015, p.z + 0.15);
    world.add(sh);
    obstacles.push({ x: p.x, z: p.z, r: 0.55 });
  }

  // v5.3: +5 árvores e arbustos com flores, fora da área de brincar e longe dos móveis
  const extra = [
    { kind: 'palm', x: 2.6, z: -3.6, h: 4.6, lean: -0.25, n: 40, seed: 33, r: 0.55 },
    { kind: 'palm', x: -3.3, z: -1.7, h: 3.7, lean: 0.3, n: 34, seed: 71, r: 0.5 },
    { kind: 'round', x: -2.5, z: 0.9, h: 2.1, seed: 13, r: 0.55 },
    { kind: 'round', x: 2.7, z: 0.5, h: 1.8, seed: 57, r: 0.5 },
    { kind: 'palm', x: 1.6, z: -4.6, h: 3.3, lean: 0.35, n: 30, seed: 91, r: 0.5 },
    { kind: 'bush', x: -1.9, z: 2.0, s: 0.42, seed: 17, r: 0.35 },
    { kind: 'bush', x: 2.05, z: 1.75, s: 0.38, seed: 29, r: 0.32 },
    { kind: 'bush', x: -2.1, z: -2.7, s: 0.36, seed: 41, r: 0.3 },
    { kind: 'bush', x: 3.3, z: -1.4, s: 0.4, seed: 53, r: 0.32 },
  ];
  for (const p of extra) {
    const y = groundHeight(p.x, p.z);
    for (const parent of [world, mirror]) {
      const t = p.kind === 'palm' ? makePalm(p.h, p.lean, p.n, p.seed) : p.kind === 'round' ? makeRoundTree(p.h, p.seed) : makeBush(p.s, p.seed);
      t.position.set(p.x, y - 0.02, p.z);
      t.rotation.y = p.seed;
      parent.add(t);
      if (t.userData.crown) crowns.push({ crown: t.userData.crown, phase: p.seed });
    }
    if (p.kind !== 'bush') { const sh = blobShadow(p.kind === 'round' ? 0.8 : 0.7, 0.3); sh.position.set(p.x + 0.15, y + 0.015, p.z + 0.1); world.add(sh); }
    obstacles.push({ x: p.x, z: p.z, r: p.r });
  }

  const water = makeWater(SKY_DAY.hor);
  scene.add(water);

  // pegadas: os 2 primeiros slots são os pés (sempre), o resto é um anel de marcas que somem em ~1 s
  const prints = [];
  const feet = [new THREE.Vector4(), new THREE.Vector4()];

  // estado da paleta atual (interpola suavemente para a paleta-alvo)
  const cur = {};
  for (const [k, v] of Object.entries(PALETTES.dawn)) cur[k] = v instanceof THREE.Color ? v.clone() : v;
  let mode = 'dawn', sleeping = false;
  const target = () => PALETTES[sleeping ? 'night' : mode];
  let settled = false;
  function applyPalette(renderer) {
    sky.material.uniforms.top.value.copy(cur.top);
    sky.material.uniforms.mid.value.copy(cur.mid);
    sky.material.uniforms.hor.value.copy(cur.hor);
    scene.fog.color.copy(cur.hor);
    water.material.uniforms.far.value.copy(cur.hor);
    water.material.uniforms.deep.value.copy(cur.sea);
    stars.material.opacity = cur.stars;
    sun.intensity = cur.sunI; sun.color.copy(cur.sunCol);
    hemi.intensity = cur.hemiI; hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround);
    sunSprite.material.color.copy(cur.sun).lerp(cur.sunGlow, 0.4);
    sunSprite.position.y = cur.sunY;
    if (renderer) renderer.toneMappingExposure = cur.exposure;
  }
  return {
    world,
    mirror,
    ground: island,
    obstacles,
    // ponto de descanso: embaixo da palmeira maior
    restSpot: { x: 0.1, z: -2.6 },
    setNight(on) { sleeping = on; settled = false; },
    setMode(m) { mode = m === 'dusk' ? 'dusk' : 'dawn'; settled = false; },
    getMode: () => mode,
    darkness: () => cur.lamp,          // 0 no amanhecer, 1 no anoitecer/noite: liga a luz do Fiki
    water,
    // pés no chão amassam a grama; cada passo deixa uma marca que volta em ~1 s
    setFeet(lx, lz, lOn, rx, rz, rOn) { feet[0].set(lx, lz, lOn, 0); feet[1].set(rx, rz, rOn, 0); },
    footprint(x, z, t) { prints.unshift({ x, z, t0: t }); if (prints.length > TRAMPLE_N - 2) prints.length = TRAMPLE_N - 2; },
    update(t, dt, camera, renderer) {
      for (const c of crowns) {
        c.crown.rotation.z = Math.sin(t * 0.8 + c.phase) * 0.04;
        c.crown.rotation.x = Math.sin(t * 0.6 + c.phase * 2) * 0.03;
      }
      water.material.uniforms.t.value = t;
      water.material.uniforms.camPos.value.copy(camera.position);
      // maré: o mar avança e recua na praia em ciclos
      const lv = tideLevel(t);
      water.position.y = lv;
      water.material.uniforms.level.value = lv;
      // grama: vento + pegadas
      grassUniforms.gT.value = t;
      const tr = grassUniforms.gTr.value;
      tr[0].copy(feet[0]); tr[1].copy(feet[1]);
      for (let i = 0; i < TRAMPLE_N - 2; i++) {
        const pr = prints[i];
        if (!pr) { tr[i + 2].set(0, 0, 0, 0); continue; }
        const age = t - pr.t0;
        tr[i + 2].set(pr.x, pr.z, age < 0.25 ? 1 : Math.max(0, 1 - (age - 0.25) / 0.85), 0);   // marcada ~1 s e volta
      }
      if (!settled) {
        const tg = target();
        const k = Math.min(1, dt * 1.4);
        let diff = 0;
        for (const key of Object.keys(cur)) {
          if (cur[key] instanceof THREE.Color) { cur[key].lerp(tg[key], k); diff += Math.abs(cur[key].r - tg[key].r) + Math.abs(cur[key].b - tg[key].b); }
          else { cur[key] += (tg[key] - cur[key]) * k; diff += Math.abs(cur[key] - tg[key]); }
        }
        applyPalette(renderer);
        if (diff < 0.002) settled = true;
      }
    },
  };
}
