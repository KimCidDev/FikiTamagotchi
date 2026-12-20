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
    },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float t, night; uniform vec3 deep, far, camPos; varying vec3 vW;
      void main(){
        float d = length(vW.xz - camPos.xz);
        float rip = sin(vW.x*1.3 + t*0.9) * sin(vW.z*2.1 - t*0.7) + sin(vW.x*0.45 - vW.z*0.8 + t*0.5);
        float lines = smoothstep(.75, 1., sin(vW.z*3.2 + rip*1.4 + t*.6)) * .06;
        float fade = smoothstep(4., 55., d);
        vec3 c = mix(deep, far, fade) + lines;
        float a = mix(.58, 1., smoothstep(2., 26., d));   // perto: transparente (mostra o reflexo)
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
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) * 0.8;
    pos.setZ(i, z);
    const y = groundHeight(x, z);
    pos.setY(i, y);
    const k = (n2(x * 2.2, z * 2.2) + 1) / 2;
    const c = cA.clone().lerp(cB, k * 0.8).lerp(cC, Math.max(0, -y * 3));
    col.push(c.r, c.g, c.b);
  }
  ring.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  ring.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const island = new THREE.Mesh(ring, mat);
  island.name = 'ground';
  return island;
}

function makeGrass() {
  // tufos de grama instanciados: dão a textura "felpuda" da referência
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.016, 0, 0, 0.016, 0, 0, 0, 0.065, 0.01], 3));
  blade.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: '#7cc43e', roughness: 1, side: THREE.DoubleSide });
  const N = 9000;
  const inst = new THREE.InstancedMesh(blade, mat, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  const c = new THREE.Color();
  let i = 0;
  while (i < N) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * ISLAND_RADIUS * 0.92;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8;
    const y = groundHeight(x, z);
    if (y < 0.02) continue;
    p.set(x, y - 0.01, z);
    e.set((Math.random() - 0.5) * 0.5, Math.random() * Math.PI, (Math.random() - 0.5) * 0.5);
    q.setFromEuler(e);
    const sc = 0.6 + Math.random() * 0.8;
    s.set(sc, sc * (0.7 + Math.random() * 0.6), sc);
    m.compose(p, q, s);
    inst.setMatrixAt(i, m);
    c.setHSL(0.25 + Math.random() * 0.04, 0.5, 0.42 + Math.random() * 0.12);
    inst.setColorAt(i, c);
    i++;
  }
  return inst;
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

  const water = makeWater(SKY_DAY.hor);
  scene.add(water);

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
    update(t, dt, camera, renderer) {
      for (const c of crowns) {
        c.crown.rotation.z = Math.sin(t * 0.8 + c.phase) * 0.04;
        c.crown.rotation.x = Math.sin(t * 0.6 + c.phase * 2) * 0.03;
      }
      water.material.uniforms.t.value = t;
      water.material.uniforms.camPos.value.copy(camera.position);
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
