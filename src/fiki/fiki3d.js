// Renderer 3D do Fiki: cena da ilha + Fiki com movimentos próprios (NPC).
// Implementa o mesmo contrato do 2D (contract.js), então actions.js não muda.
import * as THREE from 'three';
import { createIsland, groundHeight, ISLAND_RADIUS } from '../world/island.js';
import { createProps } from '../world/props.js';
import { FOODS } from '../world/pixel.js';
import { tx } from '../i18n.js';
import { TOYS, SKY_FACTS } from '../world/toys.js';
import { buildFiki, applyGLB, HIPS_Y } from './fikiRig.js';
import { GLTFLoader } from '../../vendor/three/addons/GLTFLoader.js';
import { createFace } from './face3d.js';
import { EXPRESSIONS } from './expressions.js';

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const ease = (u) => u * u * (3 - 2 * u);
const bump = (u) => Math.sin(Math.PI * clamp(u, 0, 1));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- clipes de gesto (procedurais; no GLB viram clipes do Blender) ----------
// Cada clipe: duração (s) e função que soma deslocamentos na pose (u = 0..1).
const CLIPS = {
  pet: [1.1, (u, P) => { const b = bump(u); P.headRoll += 0.28 * b; P.headPitch += 0.08 * b; P.squash += 0.05 * b; P.hug += 0.6 * b; }],
  jump: [1.0, (u, P) => {
    if (u < 0.18) P.squash += 0.1 * bump(u / 0.18);
    else if (u < 0.72) { const a = (u - 0.18) / 0.54; P.lift += 0.42 * bump(a); P.legTuck += 0.5 * bump(a); P.armsUp += 1.6 * bump(a); }
    else P.squash += 0.09 * bump((u - 0.72) / 0.28);
  }],
  spin: [1.1, (u, P) => { P.yawOffset += Math.PI * 2 * ease(u); P.lift += 0.1 * bump(u); P.armsOut += 0.6 * bump(u); }],
  dance: [1.8, (u, P) => {
    const w = Math.sin(u * Math.PI * 6);
    P.sway += 0.12 * w; P.headRoll += 0.15 * w; P.lift += 0.04 * Math.abs(w);
    P.armLUp += (w > 0 ? 1.8 : 0.4) * bump(u); P.armRUp += (w < 0 ? 1.8 : 0.4) * bump(u);
    P.step += w * 0.35;
  }],
  chew: [1.1, (u, P) => { P.handToMouth += bump(u); P.headPitch += 0.08 * Math.sin(u * Math.PI * 6); P.squash += 0.02 * Math.sin(u * Math.PI * 6); }],
  // ideia (v05/v02): endireita, antebraço sobe com o dedo ao lado da cabeça, olhar para cima
  straighten: [1.4, (u, P) => { const b = ease(Math.min(1, u * 3)) * (1 - ease(Math.max(0, (u - 0.75) / 0.25))); P.stretch += 0.05 * b; P.ideaR += b; P.headPitch -= 0.16 * b; P.headRoll -= 0.06 * b; }],
  hop: [0.5, (u, P) => { P.lift += 0.16 * bump(u); P.squash += u < 0.2 ? 0.06 * bump(u / 0.2) : 0; }],
  // vitória: pulinhos com os punhos para cima (cotovelos dobrados, em V)
  victory: [1.1, (u, P) => { const h = (u * 2) % 1; P.lift += 0.16 * bump(h); P.cheer += bump(u); }],
  yawn: [1.6, (u, P) => { const b = bump(u); P.stretchUp += b; P.headPitch -= 0.3 * b; P.stretch += 0.04 * b; }],
  wobble: [0.8, (u, P) => { P.sway += 0.08 * Math.sin(u * Math.PI * 4); P.handBelly += bump(u); }],
  tilt: [1.2, (u, P) => { const b = bump(u); P.headRoll += 0.3 * b; P.headYaw += 0.25 * b; }],
  wake: [1.3, (u, P) => { const b = bump(u); P.stretchUp += b; P.stretch += 0.05 * b; }],
  // aceno (v03/v06): braço abre de lado, antebraço em pé, a mão balança no cotovelo
  wave: [1.8, (u, P) => { const b = ease(Math.min(1, u * 4)) * (1 - ease(Math.max(0, (u - 0.8) / 0.2))); P.waveR += b; P.waveWiggle += b; P.headRoll += 0.1 * b; }],
  watch: [1.4, (u, P) => { const b = bump(u); P.watchUp += b; P.headPitch += 0.28 * b; P.headYaw += 0.25 * b; }],
  kick: [0.7, (u, P) => { const k = u < 0.4 ? -0.6 * bump(u / 0.4 * 0.5) : -0.3 + 1.6 * bump((u - 0.4) / 0.6); P.kick += k; P.lift += 0.05 * bump(u); P.armsOut += 0.4 * bump(u); }],
  pickup: [0.8, (u, P) => { const b = bump(u); P.bend += b; P.armRDown += b; }],
  drop: [0.7, (u, P) => { const b = bump(u); P.bend += 0.7 * b; P.armRDown += b; }],
  absorb: [1.4, (u, P) => { const b = bump(u); P.handToMouth += 0.8 * b; P.headPitch -= 0.12 * b; P.squash += 0.02 * Math.sin(u * Math.PI * 8); }],
  // brinquedos (v5.3)
  blow: [1.6, (u, P) => { const b = bump(u); P.handToMouth += 0.85 * b; P.headPitch -= 0.12 * b; P.squash += 0.03 * Math.sin(u * Math.PI * 6); }],
  peek: [2.4, (u, P) => { const b = ease(Math.min(1, u * 3)) * (1 - ease(Math.max(0, (u - 0.8) / 0.2))); P.bend += 0.35 * b; P.headPitch -= 0.45 * b; P.armRDown += 0.4 * b; }],
  pour: [1.8, (u, P) => { const b = ease(Math.min(1, u * 3)) * (1 - ease(Math.max(0, (u - 0.8) / 0.2))); P.pointR += 0.55 * b; P.bend += 0.25 * b; P.headPitch += 0.15 * b; }],
  strum: [2.2, (u, P) => { const w = Math.sin(u * Math.PI * 8); P.sway += 0.07 * w; P.headRoll += 0.12 * w; P.lift += 0.025 * Math.abs(w); P.hug += 0.55 * bump(u); P.step += w * 0.2; }],
  look: [2.2, (u, P) => { P.headYaw += Math.sin(u * Math.PI * 2) * 0.7; P.headPitch -= 0.05 * bump(u); }],
  // apontar (v02/v03): braço à frente e de lado, antebraço quase reto
  point: [1.6, (u, P) => { const b = ease(Math.min(1, u * 4)) * (1 - ease(Math.max(0, (u - 0.8) / 0.2))); P.pointR += b; P.headYaw -= 0.25 * b; }],
  // apresentar (v05, fim): abre o braço com a palma para cima
  present: [1.5, (u, P) => { const b = bump(u); P.presentL += b; P.headRoll += 0.08 * b; }],
  hug: [1.2, (u, P) => { const b = bump(u); P.hug += b; P.squash += 0.04 * b; P.headRoll += 0.2 * b; }],
};

export async function createFiki3D({ mount, reducedMotion = false, worldState = null }) {
  if (reducedMotion) throw new Error('movimento reduzido: fica no 2D');
  const canvas = document.createElement('canvas');
  canvas.className = 'fiki3d-canvas';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('sem WebGL2');
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  mount.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  const island = createIsland(scene);

  const face = createFace();
  let fiki = buildFiki({ faceTexture: face.texture });
  let ghost = buildFiki({ faceTexture: face.texture }); // reflexo na água
  island.world.add(fiki.root);
  island.mirror.add(ghost.root);
  let J = fiki.J;
  let srcNodes = [], dstNodes = [];
  const indexNodes = () => {
    srcNodes = []; dstNodes = [];
    fiki.root.traverse((o) => srcNodes.push(o));
    ghost.root.traverse((o) => dstNodes.push(o));
  };
  indexNodes();

  // ---------- luz própria: holofote do visor + feixe visível (só no escuro) ----------
  const lamp = new THREE.SpotLight('#c8fbff', 0, 10, 0.5, 0.65, 1.2);
  const lampTarget = new THREE.Object3D();
  const glow = new THREE.PointLight('#7ff3ff', 0, 1.6, 2);
  const beamGeo = new THREE.ConeGeometry(1.15, 3.2, 32, 1, true);
  beamGeo.translate(0, -1.6, 0); beamGeo.rotateX(-Math.PI / 2 - 0.18);
  const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { k: { value: 0 } },
    vertexShader: `varying float vD; varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD = length(position); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float k; varying float vD; varying vec3 vN, vV;
      void main(){ float edge = pow(abs(dot(vN, vV)), 1.6); float fall = smoothstep(3.3, .1, vD);
        gl_FragColor = vec4(vec3(.55,.95,1.) * edge * fall * .22 * k, 1.); }`,
  }));
  beam.renderOrder = 4;
  function attachLamp() {
    lamp.position.set(0, 0.32, 0.42); lampTarget.position.set(0, -0.4, 3.2);
    J.head.add(lamp, lampTarget, beam); lamp.target = lampTarget;
    glow.position.set(0, 0.3, 0.52); J.head.add(glow);
    beam.position.set(0, 0.32, 0.44);
  }
  attachLamp();
  // Modelo do Blender: carrega por trás e substitui as primitivas quando chegar.
  new GLTFLoader().loadAsync('assets/models/fiki.glb').then((gltf) => {
    const a = buildFiki({ faceTexture: face.texture });
    const b = buildFiki({ faceTexture: face.texture });
    applyGLB(a, gltf.scene);
    applyGLB(b, gltf.scene);
    island.world.remove(fiki.root); island.mirror.remove(ghost.root);
    fiki = a; ghost = b; J = fiki.J;
    island.world.add(fiki.root); island.mirror.add(ghost.root);
    indexNodes();
    attachLamp();
    emit('model', 'glb');
  }).catch((err) => console.info('[Fiki] GLB não carregou, fica o modelo por código:', err.message));

  // ---------- objetos da ilha ----------
  const props = createProps(island.world, island.mirror, island.obstacles);
  props.restore(worldState);
  let hooks = { say() {}, sfx() {}, change() {}, onWorld() {}, openFood() {} };
  let held = null;               // { type: 'item'|'ball', ref }

  // ---------- estado ----------
  const pos = new THREE.Vector3(0.4, 0, 0.6);
  let heading = 0.25;              // rad, 0 = olhando para +z (câmera)
  let headingTarget = heading;
  let headYaw = 0, headYawT = 0, headPitch = 0, headPitchT = 0;
  let walkPhase = 0, speed = 0;
  let sit = 0, sitTarget = 0;
  let finV = 0, finA = 0, finVx = 0, finAx = 0, lastHeadYawWorld = 0;
  let expr = 'happy';
  let sleeping = false;
  let powered = true, offK = 0;    // v5.2: bateria zerada → desligado (visor apagado, cabeça pendendo)
  let clip = null;                 // { name, t, dur, fn, resolve }
  let facingCamera = null;         // promessa de virar para a câmera antes do gesto
  let brain = { mode: 'idle', until: 1.5, target: null };
  let tapHandler = () => {};
  const listeners = {};
  const emit = (ev, d) => (listeners[ev] || []).forEach((f) => f(d));

  // ---------- tamanho ----------
  function resize() {
    const r = mount.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();

  // ---------- câmera que acompanha o Fiki de leve (profundidade + parallax) ----------
  const camPos = new THREE.Vector3(0, 1.6, 6);
  const camLook = new THREE.Vector3(0, 0.9, 0);
  let parallaxX = 0, parallaxY = 0;
  let zoomK = 1, zoomT = 1, orbit = 0, orbitT = 0;
  const ZOOM_MAX = 2.4, UP = new THREE.Vector3(0, 1, 0), camOff = new THREE.Vector3();
  function updateCamera(dt, snap = false) {
    const portrait = camera.aspect < 0.8;
    const fov = portrait ? 52 : 40;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const dist = portrait ? 5.4 + (0.8 - camera.aspect) * 2.6 : 5.6;
    const tx = pos.x * 0.3 + parallaxX * 0.2;
    const tz = pos.z * 0.4 + 0.3 + dist;
    const ty = (portrait ? 2.35 : 2.0) + parallaxY * 0.12;
    const k = snap ? 1 : 1 - Math.exp(-dt * 1.6);
    camPos.x += (tx - camPos.x) * k;
    camPos.y += (ty - camPos.y) * k;
    camPos.z += (tz - camPos.z) * k;
    camLook.x += (pos.x * 0.45 - camLook.x) * k;
    camLook.y += ((portrait ? 0.55 : 0.7) - camLook.y) * k;
    camLook.z += (pos.z * 0.5 - 0.35 - camLook.z) * k;
    // v5.3: zoom do jogador (só para longe: o mais perto é a escala normal do jogo) e giro em volta da ilha
    zoomK += (zoomT - zoomK) * (snap ? 1 : Math.min(1, dt * 7));
    orbit += (orbitT - orbit) * (snap ? 1 : Math.min(1, dt * 7));
    camOff.copy(camPos).sub(camLook).multiplyScalar(zoomK).applyAxisAngle(UP, orbit);
    camOff.y += (zoomK - 1) * 0.6;
    camera.position.copy(camLook).add(camOff);
    camera.lookAt(camLook);
  }

  // ---------- NPC ----------
  const inIsland = (x, z) => Math.hypot(x, z * 1.25) < ISLAND_RADIUS * 0.6 && groundHeight(x, z) > 0.1;
  const blocked = (x, z) => island.obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 0.2);
  function randomSpot() {
    for (let i = 0; i < 40; i++) {
      const x = rnd(-1.1, 1.1), z = rnd(-0.4, 1.4);
      if (inIsland(x, z) && !blocked(x, z) && Math.hypot(x - pos.x, z - pos.z) > 1.2) return { x, z };
    }
    return { x: 0.3, z: 0.8 };
  }
  const camYaw = () => Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z);

  function chooseNext(t) {
    const sleepy = expr === 'sleepy';
    const r = Math.random();
    if (sleepy && r < 0.35) { brain = { mode: 'walk', target: { ...island.restSpot }, then: 'sit' }; return; }
    if (r < 0.4) brain = { mode: 'walk', target: randomSpot() };
    else if (r < 0.55) { brain = { mode: 'busy' }; runClip('look').then(() => (brain = { mode: 'idle', until: t + rnd(1, 3) })); }
    else if (r < 0.76) { brain = { mode: 'gaze', until: t + rnd(1.8, 3) }; headingTarget = camYaw(); }
    else if (r < 0.88) { brain = { mode: 'busy' }; turnToCamera().then(() => runClip('wave')).then(() => (brain = { mode: 'idle', until: t + rnd(2, 4) })); }
    else { brain = { mode: 'busy' }; runClip(['hop', 'tilt', 'point', 'present', 'straighten'][Math.floor(Math.random() * 5)]).then(() => (brain = { mode: 'idle', until: t + rnd(2, 4) })); }
  }

  function updateBrain(t, dt) {
    if (clip || sleeping || facingCamera || !powered) return;
    if (brain.mode === 'task') return;
    if (brain.mode === 'idle' && t > (brain.until ?? 0)) chooseNext(t);
    if (brain.mode === 'gaze') {
      headYawT = 0;
      headingTarget = camYaw();
      if (t > brain.until) brain = { mode: 'idle', until: t + rnd(1.5, 3.5) };
    }
    if (brain.mode === 'walk' && brain.target) {
      const dx = brain.target.x - pos.x, dz = brain.target.z - pos.z;
      const d = Math.hypot(dx, dz);
      headingTarget = Math.atan2(dx, dz);
      // o olhar chega primeiro: a cabeça vira antes do corpo
      headYawT = clamp(angDiff(heading, headingTarget), -0.8, 0.8);
      const aligned = Math.abs(angDiff(heading, headingTarget)) < 0.5;
      const target = d > 0.15 && aligned ? 0.65 : 0;
      speed += (target - speed) * Math.min(1, dt * 4);
      if (d < (brain.near || 0.15)) {
        speed = 0;
        if (brain.resolve) { const r = brain.resolve; brain = { mode: 'task' }; r(true); return; }
        const then = brain.then;
        if (then === 'sit') { brain = { mode: 'sitting', until: t + rnd(7, 11) }; sitTarget = 1; }
        else { brain = { mode: 'gaze', until: t + rnd(2, 4) }; headingTarget = camYaw(); emit('arrive'); }
      }
    } else {
      speed += (0 - speed) * Math.min(1, dt * 5);
    }
    if (brain.mode === 'sitting' && t > brain.until) { sitTarget = 0; brain = { mode: 'idle', until: t + 1.2 }; }
  }

  // ---------- diretor de tarefas (sequências com andar/pegar/soltar) ----------
  let taskToken = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function goTo(x, z, near = 0.15) {
    sitTarget = 0;
    return new Promise((resolve) => { brain = { mode: 'walk', target: { x, z }, resolve, near }; });
  }
  function faceTo(x, z) {
    headingTarget = Math.atan2(x - pos.x, z - pos.z);
    return wait(380);
  }
  const socketWorld = new THREE.Vector3();
  function updateHeld() {
    if (!held) return;
    J.socketR.getWorldPosition(socketWorld);
    // o mundo é o grupo "world" da ilha (sem transformação), então mundo = local
    if (held.type === 'ball') { props.ball.pos.copy(socketWorld); props.ball.pos.y += 0.06; props.ball.mesh.position.copy(props.ball.pos); }
    else if (held.type === 'toy') { held.ref.mesh.position.copy(socketWorld); held.ref.mesh.position.y -= 0.2; held.ref.mesh.rotation.set(0, heading, 0); }
    else { held.ref.mesh.position.copy(socketWorld); held.ref.mesh.position.y -= 0.18; held.ref.mesh.rotation.y = heading; }
  }
  function grab(type, ref) {
    held = { type, ref };
    if (type === 'ball') { props.ball.held = true; props.ball.vel.set(0, 0, 0); props.touchBall(); }
    else ref.held = true;
    hooks.onWorld();
  }
  function release(x, z) {
    if (!held) return;
    if (held.type === 'ball') { const b = props.ball; b.held = false; b.pos.set(x, groundHeight(x, z) + b.R + 0.05, z); b.vel.set(0, 0, 0); }
    else { const it = held.ref; it.held = false; it.pos.set(x, groundHeight(x, z), z); }
    held = null;
    hooks.onWorld();
  }
  const ahead = (d = 0.4) => ({ x: pos.x + Math.sin(heading) * d, z: pos.z + Math.cos(heading) * d });
  // ao lado (direita do Fiki), um pouco à frente: o brinquedo fica à vista sem tampar o Fiki
  const beside = (d = 0.48, f = 0.12) => ({ x: pos.x - Math.cos(heading) * d + Math.sin(heading) * f, z: pos.z + Math.sin(heading) * d + Math.cos(heading) * f });
  const endTask = (tok) => { if (tok === taskToken && !sleeping) brain = { mode: 'idle', until: t + rnd(2, 4) }; };

  // feixe Tron 3D (relógio → visor da geladeira)
  const beams = [];
  function tronBeam(from, to, dur = 0.8) {
    const mid = from.clone().lerp(to, 0.5); mid.y += 0.6;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    const geo = new THREE.TubeGeometry(curve, 40, 0.012, 6, false);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { p: { value: 0 } },
      vertexShader: `varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float p; varying float vU; void main(){ float head = smoothstep(p-.25, p, vU) * step(vU, p); float trail = smoothstep(p-.6, p, vU) * step(vU, p) * .35; gl_FragColor = vec4(vec3(.25,.95,1.) * (head + trail) * 1.6, 1.); }`,
    });
    const m = new THREE.Mesh(geo, mat);
    island.world.add(m);
    return new Promise((resolve) => beams.push({ m, t: 0, dur, resolve }));
  }
  function updateBeams(dt) {
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i]; b.t += dt;
      b.m.material.uniforms.p.value = Math.min(1.25, b.t / b.dur * 1.25);
      if (b.t > b.dur * 1.25) { island.world.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); beams.splice(i, 1); b.resolve(); }
    }
  }

  // ---------- v5.4: comida e brinquedos independentes do Fiki ----------
  // A geladeira prepara a comida sozinha e o baú solta o brinquedo sozinho. Se o Fiki ficar parado o ciclo
  // todo (isIdle: nenhuma outra ação da criança), ele mesmo busca e SEGURA — não come nem brinca sozinho.
  // Se estiver fazendo outra coisa, o item fica no chão esperando.
  const isFree = () => !held && brain.mode !== 'task' && !sleeping && powered;
  async function orderFood(food, isIdle = () => true) {
    const free = isFree() && !clip;
    const to = new THREE.Vector3(); props.fridge.screen.getWorldPosition(to);
    if (free) {
      // gesto do relógio só como enfeite (não prende o Fiki nem conta como ação)
      runClip('watch');
      await wait(500);
      J.watch.material.color.set('#ffffff');
      hooks.sfx('sparkle');
      const from = new THREE.Vector3(); J.watch.getWorldPosition(from);
      await tronBeam(from, to, 0.7);
      J.watch.material.color.set('#35e6f5');
    } else hooks.sfx('sparkle');
    props.fridge.order(food, 1.8);
    hooks.say(`${FOODS[food].label}… ${tx('carregando!', 'loading!', '¡cargando!')}`, 1800);
    await wait(1900);
    props.fridge.ready();
    hooks.sfx('ding');
    const f = props.fridgeFront();
    const n = props.items.filter((i) => i.state === 'full' && !i.held).length;
    const item = props.spawnItem(food, 'full', f.x + 0.15 + (n % 3) * 0.17, f.z + 0.1 + Math.floor(n / 3) * 0.17);
    hooks.onWorld();
    setTimeout(() => props.fridge.idle(), 1400);
    if (isIdle() && isFree()) await fetchHold('item', item);
    else hooks.say(`${FOODS[food].label} ${tx('pronto! Tá lá na geladeira.', 'ready! It’s by the fridge.', '¡listo! Está junto a la nevera.')}`, 1800);
  }
  async function bringToy(kind, isIdle = () => true) {
    let ref, type;
    const inChest = kind === 'ball' ? props.ball.inChest : props.toys[kind].inChest;
    if (inChest) {
      props.chest.setOpen(true); hooks.sfx('wake');
      await wait(350);
      if (kind === 'ball') props.popBall();
      else {
        props.toyOut(kind);
        const c = props.chestFront(), toy = props.toys[kind];
        const x = c.x + rnd(-0.28, 0.28), z = c.z + rnd(0.15, 0.35);
        toy.pos.set(x, groundHeight(x, z), z);
        hooks.sfx('pop');
      }
      hooks.onWorld();
      await wait(650); props.chest.setOpen(false);
      await wait(kind === 'ball' ? 700 : 250);
    }
    if (kind === 'ball') { ref = props.ball; type = 'ball'; } else { ref = props.toys[kind]; type = 'toy'; }
    if (ref.held || held?.ref === ref) return;
    if (isIdle() && isFree()) await fetchHold(type, ref);
  }
  // vai até o item, pega e fica segurando, de frente para a criança
  async function fetchHold(type, ref) {
    const tok = ++taskToken;
    brain = { mode: 'task' }; speed = 0; sitTarget = 0;
    if (held && held.ref !== ref) release(ahead().x, ahead().z);
    if (held?.ref !== ref) {
      await goTo(ref.pos.x, ref.pos.z, type === 'ball' ? 0.38 : 0.35); if (tok !== taskToken) return;
      await faceTo(ref.pos.x, ref.pos.z);
      await runClip('pickup'); if (tok !== taskToken) return;
      const gone = type === 'item' ? !props.items.includes(ref) : type === 'toy' ? ref.inChest : ref.inChest;
      if (gone || ref.held) return endTask(tok);
      grab(type, ref);
    }
    await turnToCamera();
    hooks.say(type === 'item' ? tx('Peguei! O que eu faço?', 'Got it! What should I do?', '¡Lo tengo! ¿Qué hago?') : tx('Peguei! Bora brincar?', "Got it! Let's play?", '¡Lo tengo! ¿Jugamos?'), 1600);
    endTask(tok);
  }
  async function eatHeld() {
    if (held?.type !== 'item' || held.ref.state !== 'full') return;
    const tok = ++taskToken;
    brain = { mode: 'task' }; speed = 0; sitTarget = 0;
    await turnToCamera(); if (tok !== taskToken) return;
    await absorb(held.ref, tok);
  }
  async function dropHeld() {
    if (!held) return;
    const tok = ++taskToken;
    brain = { mode: 'task' }; speed = 0;
    await runClip('drop');
    const a = ahead(0.35);
    release(a.x, a.z);
    hooks.sfx('pop');
    endTask(tok);
  }
  function playHeld() {
    if (held?.type === 'toy') return useToy(held.ref.kind);
    if (held?.type === 'ball') return playBall();
  }

  async function absorb(item, tok) {
    hooks.sfx('chew');
    expr = 'eating'; face.set({ expr, mouth: null });
    const clipP = runClip('absorb');
    // a comida se desfaz em dados que entram pelo visor
    const start = item.mesh.position.clone();
    const visor = new THREE.Vector3(); J.head.localToWorld(visor.set(0, 0.3, 0.42));
    held = null;
    const t0 = performance.now();
    await new Promise((resolve) => {
      const step = () => {
        const u = Math.min(1, (performance.now() - t0) / 1100);
        item.mesh.position.lerpVectors(start, visor, u * u);
        const s = 1 - u * 0.85; item.mesh.scale.setScalar(s);
        item.mesh.rotation.y += 0.25;
        item.mesh.material.emissiveIntensity = 0.12 + u * 1.5;
        if (u < 1) requestAnimationFrame(step); else resolve();
      };
      step();
    });
    hooks.sfx('chew');
    props.removeItem(item);
    hooks.change({ hunger: 18, battery: 3 });
    await clipP;
    if (tok !== taskToken) return;
    // sobram os "restos" digitais: ele solta no chão
    const a = ahead(0.45);
    const rest = props.spawnItem(item.food, 'rest', a.x, a.z);
    rest.mesh.position.set(a.x, groundHeight(a.x, a.z), a.z);
    hooks.say(tx('Hmm! Sobrou um pouquinho…', 'Mmm! A little bit is left…', '¡Mmm! Sobró un poquito…'), 2000);
    expr = 'happy'; face.set({ expr, mouth: null });
    hooks.onWorld();
    endTask(tok);
  }

  async function playBall() {
    const tok = ++taskToken;
    const b = props.ball;
    if (b.inChest) return openChest();
    if (held?.type === 'ball') release(ahead().x, ahead().z);
    for (let tries = 0; tries < 3; tries++) {
      // aproxima pelo lado oposto ao centro, para chutar a bola para dentro da ilha
      const toC = Math.atan2(-b.pos.x, -b.pos.z);
      await goTo(b.pos.x - Math.sin(toC) * 0.35, b.pos.z - Math.cos(toC) * 0.35, 0.22);
      if (tok !== taskToken) return;
      if (Math.hypot(b.pos.x - pos.x, b.pos.z - pos.z) < 0.6) break;
    }
    await faceTo(b.pos.x, b.pos.z);
    const kp = runClip('kick');
    await wait(280);
    if (Math.hypot(b.pos.x - pos.x, b.pos.z - pos.z) < 0.7) { props.kickBall(pos.x, pos.z, 3.4); hooks.sfx('pop'); hooks.change({ happiness: 6, battery: -2 }); }
    await kp;
    hooks.say(tx(['Gol!', 'Chutei!', 'Olha a bola!'], ['Goal!', 'Kick!', 'Watch the ball!'], ['¡Gol!', '¡Chuté!', '¡Mira la pelota!'])[Math.floor(Math.random() * 3)], 1400);
    hooks.onWorld();
    endTask(tok);
  }

  async function openChest() {
    const tok = ++taskToken;
    const cf = props.chestFront();
    if (props.ball.inChest) {
      await goTo(cf.x, cf.z, 0.2); if (tok !== taskToken) return;
      await faceTo(props.chest.group.position.x, props.chest.group.position.z);
      props.chest.setOpen(true); hooks.sfx('wake');
      await wait(350);
      props.popBall(); hooks.say(tx('A bola!', 'The ball!', '¡La pelota!'), 1300);
      await wait(700); props.chest.setOpen(false);
      hooks.onWorld();
      return endTask(tok);
    }
    // bola fora: buscar e guardar
    const b = props.ball;
    if (held?.type !== 'ball') {
      if (held) release(ahead().x, ahead().z);
      await goTo(b.pos.x, b.pos.z, 0.38); if (tok !== taskToken) return;
      await faceTo(b.pos.x, b.pos.z);
      await runClip('pickup'); grab('ball', b);
    }
    await goTo(cf.x, cf.z, 0.2); if (tok !== taskToken) return;
    await faceTo(props.chest.group.position.x, props.chest.group.position.z);
    props.chest.setOpen(true);
    await wait(300);
    await runClip('drop');
    held = null; props.ballToChest();
    hooks.sfx('ding'); hooks.change({ tidy: 8 }); hooks.say(tx('Guardadinha!', 'All put away!', '¡Guardadita!'), 1400);
    await wait(300); props.chest.setOpen(false);
    hooks.onWorld();
    endTask(tok);
  }

  // ---------- partículas 3D (notas, bolhas, gotas, estrelinhas) ----------
  const fxTex = {};
  function fxTexture(kind) {
    if (fxTex[kind]) return fxTex[kind];
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
    if (kind === 'note') { x.fillStyle = '#b48cff'; x.font = 'bold 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♪', 32, 34); }
    if (kind === 'bubble') {
      const g = x.createRadialGradient(26, 24, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,255,255,.1)'); g.addColorStop(0.8, 'rgba(160,220,255,.25)'); g.addColorStop(0.92, 'rgba(255,140,230,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill();
    }
    if (kind === 'drop') { x.fillStyle = '#5fe3ff'; x.beginPath(); x.moveTo(32, 6); x.quadraticCurveTo(54, 40, 32, 58); x.quadraticCurveTo(10, 40, 32, 6); x.fill(); }
    if (kind === 'star') { x.fillStyle = '#fff3a8'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 28, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    return (fxTex[kind] = t);
  }
  const parts = [];
  function puff(kind, from, n, opt = {}) {
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTexture(kind), transparent: true, depthWrite: false }));
      const size = (opt.size || 0.12) * (0.7 + Math.random() * 0.6);
      sp.scale.setScalar(size);
      sp.position.copy(from).add(new THREE.Vector3((Math.random() - 0.5) * (opt.spread || 0.2), Math.random() * 0.1, (Math.random() - 0.5) * (opt.spread || 0.2)));
      island.world.add(sp);
      parts.push({ sp, vel: new THREE.Vector3((Math.random() - 0.5) * (opt.vx || 0.3), opt.vy ?? 0.5, (Math.random() - 0.5) * (opt.vx || 0.3) + (opt.vz || 0)),
        g: opt.g || 0, life: (opt.life || 1.6) * (0.8 + Math.random() * 0.4), age: -i * (opt.stagger || 0.08), size, wob: Math.random() * 6, pop: opt.pop });
    }
  }
  function updateParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age < 0) { p.sp.visible = false; continue; }
      p.sp.visible = true;
      p.vel.y -= p.g * dt;
      p.sp.position.addScaledVector(p.vel, dt);
      p.sp.position.x += Math.sin(p.age * 3 + p.wob) * 0.003;
      const k = p.age / p.life;
      p.sp.material.opacity = k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2;
      if (k >= 1) { if (p.pop) hooks.sfx('pop'); island.world.remove(p.sp); p.sp.material.dispose(); parts.splice(i, 1); }
    }
  }
  const headFront = () => { const v = new THREE.Vector3(); J.head.localToWorld(v.set(0, 0.3, 0.45)); return v; };

  // ---------- brinquedos do baú ----------
  // Pega no baú (ou onde estiver na ilha), vai para um lugar à vista, brinca e deixa no chão do lado.
  function playSpot() {
    for (let i = 0; i < 30; i++) {
      const x = rnd(-0.9, 0.9), z = rnd(0.1, 1.0);
      if (!blocked(x, z) && inIsland(x, z)) return { x, z };
    }
    return { x: 0, z: 0.5 };
  }
  async function fetchToy(kind, tok) {
    const toy = props.toys[kind];
    if (held && held.ref !== toy) release(ahead().x, ahead().z);
    if (toy.inChest) {
      const cf = props.chestFront();
      await goTo(cf.x, cf.z, 0.2); if (tok !== taskToken) return false;
      await faceTo(props.chest.group.position.x, props.chest.group.position.z);
      props.chest.setOpen(true); hooks.sfx('wake');
      await wait(350); if (tok !== taskToken) return false;
      props.toyOut(kind);
      await runClip('pickup');
      grab('toy', toy);
      props.chest.setOpen(false);
    } else if (held?.ref !== toy) {
      await goTo(toy.pos.x, toy.pos.z, 0.35); if (tok !== taskToken) return false;
      await faceTo(toy.pos.x, toy.pos.z);
      await runClip('pickup'); if (tok !== taskToken) return false;
      grab('toy', toy);
    }
    return true;
  }
  async function useToy(kind) {
    if (kind === 'ball') return props.ball.inChest ? openChest() : playBall();
    const tok = ++taskToken;
    const toy = props.toys[kind];
    if (!(await fetchToy(kind, tok))) return;
    const sp = playSpot();
    await goTo(sp.x, sp.z, 0.12); if (tok !== taskToken) return;
    await turnToCamera(); if (tok !== taskToken) return;
    toy.lastPlay = performance.now();
    if (kind === 'uke') {
      expr = 'playing'; face.set({ expr, mouth: 'open' });
      hooks.sfx('melody');
      const notes = setInterval(() => puff('note', headFront().add(new THREE.Vector3(0.15, -0.2, 0)), 1, { vy: 0.45, vx: 0.4, life: 1.6, size: 0.16 }), 260);
      await runClip('strum'); await runClip('strum');
      clearInterval(notes);
      hooks.change({ happiness: 14, battery: -3 });
    } else if (kind === 'bubbles') {
      expr = 'happy'; face.set({ expr, mouth: 'o' });
      for (let k = 0; k < 3 && tok === taskToken; k++) {
        const c = runClip('blow');
        await wait(500);
        puff('bubble', headFront(), 5, { vy: 0.32, vx: 0.5, vz: 0.25, life: 3.2, size: 0.16, stagger: 0.15, pop: true });
        hooks.sfx('sparkle');
        await c;
      }
      hooks.change({ happiness: 12, battery: -2 });
    } else if (kind === 'top') {
      const a = beside(0.5);
      await runClip('drop');
      release(a.x, a.z);
      toy.spin = 5; hooks.sfx('whirl');
      expr = 'playing'; face.set({ expr, mouth: 'open' });
      await wait(900); if (tok !== taskToken) return;
      await runClip('victory'); await runClip('tilt');
      await wait(1500);
      hooks.change({ happiness: 10, battery: -2 });
    } else if (kind === 'scope') {
      const a = beside(0.42, 0.05);
      await runClip('drop');
      release(a.x, a.z);
      await faceTo(a.x, a.z);
      expr = 'curious'; face.set({ expr, mouth: null });
      const pk = runClip('peek');
      puff('star', new THREE.Vector3(a.x, groundHeight(a.x, a.z) + 1.1, a.z), 6, { vy: 0.15, vx: 0.6, life: 2.2, size: 0.12, stagger: 0.2 });
      hooks.sfx('sparkle');
      await pk;
      expr = 'happy'; face.set({ expr, mouth: null });
      await turnToCamera();
      hooks.say(SKY_FACTS[Math.floor(Math.random() * SKY_FACTS.length)], 4200);
      hooks.change({ happiness: 8, battery: -1 });
    } else if (kind === 'can') {
      expr = 'happy'; face.set({ expr, mouth: null });
      const spot = ahead(0.55);
      const c = runClip('pour');
      await wait(450);
      hooks.sfx('water');
      const drops = setInterval(() => { const sp2 = J.socketR.getWorldPosition(new THREE.Vector3()); sp2.y -= 0.1; puff('drop', sp2.add(new THREE.Vector3(Math.sin(heading) * 0.15, 0, Math.cos(heading) * 0.15)), 2, { vy: -0.2, vx: 0.15, g: 3, life: 0.5, size: 0.06 }); }, 90);
      await c;
      clearInterval(drops);
      props.addFlower(spot.x, spot.z);
      hooks.sfx('sparkle');
      await wait(900);
      await runClip('hop');
      hooks.say(tx('Nasceu uma flor!', 'A flower grew!', '¡Nació una flor!'), 1800);
      hooks.change({ happiness: 8, tidy: 6, battery: -2 });
    }
    if (tok !== taskToken) return;
    if (held?.ref === toy) { const sd = beside(0.45, 0.05); release(sd.x, sd.z); }
    toy.lastPlay = performance.now();
    expr = 'happy'; face.set({ expr, mouth: null });
    hooks.onWorld();
    endTask(tok);
  }
  // guarda um brinquedo (ou todos) de volta no baú
  async function storeToy(kind, tok) {
    const toy = props.toys[kind];
    if (toy.inChest) return true;
    if (held?.ref !== toy) {
      if (held) release(ahead().x, ahead().z);
      await goTo(toy.pos.x, toy.pos.z, 0.35); if (tok !== taskToken) return false;
      await faceTo(toy.pos.x, toy.pos.z);
      await runClip('pickup'); if (tok !== taskToken) return false;
      grab('toy', toy);
    }
    const cf = props.chestFront();
    await goTo(cf.x, cf.z, 0.2); if (tok !== taskToken) return false;
    await faceTo(props.chest.group.position.x, props.chest.group.position.z);
    props.chest.setOpen(true);
    await wait(300);
    await runClip('drop');
    held = null; props.toyToChest(kind);
    hooks.sfx('ding'); hooks.change({ tidy: 6 });
    await wait(250); props.chest.setOpen(false);
    hooks.onWorld();
    return true;
  }
  async function storeAll() {
    const tok = ++taskToken;
    for (const k of props.toysOut()) { if (!(await storeToy(k, tok))) return; }
    if (!props.ball.inChest) return openChest();   // a rotina da bola busca, guarda e encerra
    hooks.say(tx('Tudo guardadinho!', 'Everything put away!', '¡Todo guardadito!'), 1600);
    endTask(tok);
  }

  async function pickItem(item) {
    const tok = ++taskToken;
    if (held && held.ref !== item) release(ahead().x, ahead().z);
    await goTo(item.pos.x, item.pos.z, 0.35); if (tok !== taskToken) return;
    await faceTo(item.pos.x, item.pos.z);
    await runClip('pickup'); if (tok !== taskToken) return;
    grab('item', item);
    hooks.say(tx('Peguei!', 'Got it!', '¡Lo tengo!'), 1000);
    endTask(tok);
  }

  async function dropAt(x, z) {
    const tok = ++taskToken;
    await goTo(x, z, 0.3); if (tok !== taskToken) return;
    await runClip('drop');
    const a = ahead(0.35);
    release(a.x, a.z);
    endTask(tok);
  }

  // ---------- gestos ----------
  function runClip(name) {
    const def = CLIPS[name];
    if (!def || !powered) return Promise.resolve();
    if (clip) clip.resolve();
    return new Promise((resolve) => { clip = { name, t: 0, dur: def[0], fn: def[1], resolve }; });
  }
  function turnToCamera() {
    if (facingCamera) return facingCamera.p;
    let resolve;
    const p = new Promise((r) => (resolve = r));
    facingCamera = { p, resolve, t: 0 };
    return p;
  }

  // ---------- pose ----------
  const P = {};
  const resetP = () => Object.assign(P, {
    headYaw: 0, headPitch: 0, headRoll: 0, squash: 0, stretch: 0, lift: 0, legTuck: 0, armsUp: 0, armsOut: 0,
    armLUp: 0, armRUp: 0, sway: 0, yawOffset: 0, handToMouth: 0, handBelly: 0, waveWiggle: 0, step: 0,
    watchUp: 0, kick: 0, bend: 0, armRDown: 0, ideaR: 0, waveR: 0, pointR: 0, presentL: 0, cheer: 0, stretchUp: 0, hug: 0,
  });

  let blinkT = 0, nextBlink = 2.5, faceLook = { x: 0, y: 0 }, lookT = { x: 0, y: 0 };

  function pose(t, dt) {
    resetP();
    if (clip) {
      clip.t += dt;
      const u = Math.min(1, clip.t / clip.dur);
      clip.fn(u, P);
      if (u >= 1) { const c = clip; clip = null; c.resolve(); }
    }

    // virar o corpo
    if (facingCamera) {
      facingCamera.t += dt;
      headingTarget = camYaw();
      if (Math.abs(angDiff(heading, headingTarget)) < 0.15 || facingCamera.t > 0.7) {
        const f = facingCamera; facingCamera = null; f.resolve();
      }
    }
    const turnRate = facingCamera ? 7 : 3.2;
    heading += angDiff(heading, headingTarget) * Math.min(1, dt * turnRate);

    // andar
    if (speed > 0.01) {
      pos.x += Math.sin(heading) * speed * dt;
      pos.z += Math.cos(heading) * speed * dt;
      walkPhase += dt * speed * 11;
    }
    const gy = groundHeight(pos.x, pos.z);
    const w = clamp(speed / 0.65, 0, 1);
    const s = Math.sin(walkPhase), c = Math.cos(walkPhase);

    sit += (sitTarget - sit) * Math.min(1, dt * 3);

    // raiz
    fiki.root.position.set(pos.x, gy + P.lift, pos.z);
    fiki.root.rotation.y = heading + P.yawOffset;

    // quadril / respiração / sentar
    offK += ((powered ? 0 : 1) - offK) * Math.min(1, dt * 2.2);
    const breath = Math.sin(t * 2.4) * 0.012 * (sleeping ? 1.6 : 1) * (1 - offK);
    J.hips.position.y = HIPS_Y + Math.abs(c) * 0.03 * w - sit * 0.28;
    J.hips.rotation.z = s * 0.04 * w + P.sway;
    J.chest.rotation.y = s * 0.08 * w;
    J.chest.rotation.x = sit * 0.08 + (sleeping ? 0.12 : 0);
    const sq = P.squash - P.stretch;
    J.chest.scale.set(1 + sq * 0.6, 1 - sq + breath, 1 + sq * 0.6);

    // pernas
    const step = P.step;
    J.legL.rotation.x = s * 0.55 * w - sit * 1.45 - P.legTuck + step;
    J.legR.rotation.x = -s * 0.55 * w - sit * 1.45 - P.legTuck - step;

    // braços (v5.3, revistos nos vídeos): o ombro fica dentro do tronco, sob a alça da mochila;
    // os gestos vêm do cotovelo. Ângulos: ux = braço para frente(−)/trás(+), uz = abrir de lado,
    // fx = dobrar o cotovelo para a frente(−), fz = dobrar o cotovelo de lado.
    const arm = { L: { ux: 0, uz: 0.07, fx: -0.16, fz: 0 }, R: { ux: 0, uz: 0.07, fx: -0.16, fz: 0 } };
    const add = (a, ux, uz, fx, fz, k = 1) => { a.ux += ux * k; a.uz += uz * k; a.fx += fx * k; a.fz += fz * k; };
    // andar: braços colados ao corpo, balanço curto do ombro, cotovelo meio dobrado
    add(arm.L, -s * 0.38, 0.02, -0.18 - 0.12 * Math.max(0, s), 0, w);
    add(arm.R, s * 0.38, 0.02, -0.18 - 0.12 * Math.max(0, -s), 0, w);
    add(arm.L, -0.5, 0.05, -0.3, 0, sit); add(arm.R, -0.5, 0.05, -0.3, 0, sit);
    add(arm.L, 0, 0.5, -0.2, 0, P.armsOut); add(arm.R, 0, 0.5, -0.2, 0, P.armsOut);
    // pulo/dança antigos: braços sobem de lado com o cotovelo dobrado
    add(arm.L, 0, 1.0, 0, 0.7, P.armsUp / 2); add(arm.R, 0, 1.0, 0, 0.7, P.armsUp / 2);
    add(arm.L, -0.2, 0.9, -0.6, 0.5, Math.min(1, P.armLUp / 1.8)); add(arm.R, -0.2, 0.9, -0.6, 0.5, Math.min(1, P.armRUp / 1.8));
    // ideia: braço levemente à frente, antebraço em pé com o dedo ao lado da cabeça
    add(arm.R, -0.55, 0.28, -2.35, 0.15, P.ideaR);
    // aceno: abre de lado e o antebraço fica em pé; a mão balança no cotovelo
    add(arm.R, -0.15, 1.2, -0.15, 1.55 + Math.sin(t * 13) * 0.32 * P.waveWiggle, P.waveR);
    // apontar: braço à frente e de lado, antebraço quase reto
    add(arm.R, -1.15, 0.45, -0.15, 0, P.pointR);
    // apresentar: abre o braço com a palma para cima
    add(arm.L, -0.55, 0.75, -0.75, 0.2, P.presentL);
    // vitória: punhos para cima em V; espreguiçar: braços bem para cima
    add(arm.L, -0.15, 1.0, -0.25, 1.6, P.cheer); add(arm.R, -0.15, 1.0, -0.25, 1.6, P.cheer);
    add(arm.L, 0, 2.55, 0, 0.3, P.stretchUp); add(arm.R, 0, 2.55, 0, 0.3, P.stretchUp);
    // abraço/carinho: mãos se juntam no peito
    add(arm.L, -0.65, -0.12, -1.2, -0.35, P.hug); add(arm.R, -0.65, -0.12, -1.2, -0.35, P.hug);
    // comer: a mão vai até o visor; barriga: mão na barriga
    add(arm.R, -0.75, -0.15, -1.75, -0.2, P.handToMouth);
    add(arm.R, -0.3, -0.18, -1.35, -0.25, P.handBelly);
    // relógio (braço esquerdo): antebraço na frente do visor, mostrador virado para o rosto
    add(arm.L, -0.72, -0.1, -1.6, -0.35, P.watchUp);
    // segurando algo: antebraço para a frente, cotovelo junto ao corpo
    if (held) add(arm.R, -0.35, 0.05, -1.15, 0);
    // pegar do chão: braço desce à frente
    add(arm.R, -0.85, 0.08, -0.1, 0, P.armRDown);
    J.armL.rotation.set(arm.L.ux, 0, arm.L.uz);
    J.armR.rotation.set(arm.R.ux, 0, -arm.R.uz);
    J.forearmL.rotation.set(arm.L.fx, 0, arm.L.fz);
    J.forearmR.rotation.set(arm.R.fx, 0, -arm.R.fz);
    if (P.bend) { J.chest.rotation.x += 0.45 * P.bend; J.hips.position.y -= 0.06 * P.bend; J.head.rotation.x += 0.25 * P.bend; }
    if (P.kick) { J.legR.rotation.x -= P.kick; }

    // cabeça: olhar com atraso (gaze first)
    headYaw += (headYawT - headYaw) * Math.min(1, dt * 6);
    headPitch += (headPitchT - headPitch) * Math.min(1, dt * 5);
    J.head.rotation.set(
      headPitch + P.headPitch + (sleeping ? 0.35 : 0) + sit * 0.05,
      headYaw + P.headYaw,
      P.headRoll + Math.sin(t * 0.7) * 0.02,
    );

    // desligado: cabeça pende para a frente, tronco cai, braços soltos
    if (offK > 0.001) {
      J.head.rotation.x += 0.62 * offK; J.head.rotation.z += 0.08 * offK;
      J.chest.rotation.x += 0.16 * offK;
      J.armL.rotation.x *= 1 - offK; J.armR.rotation.x *= 1 - offK;
    }

    // aleta: mola que reage ao giro da cabeça e aos pulos
    const hw = heading + headYaw + P.yawOffset;
    const vel = angDiff(lastHeadYawWorld, hw) / Math.max(dt, 1e-3);
    lastHeadYawWorld = hw;
    finV += (-60 * finA - 7 * finV - vel * 2.2) * dt; finA += finV * dt;
    finVx += (-60 * finAx - 7 * finVx + (P.lift > 0.01 ? -3 : 0) + Math.abs(c) * w * -1.2) * dt; finAx += finVx * dt;
    J.fin.rotation.set(clamp(finAx, -0.4, 0.4), clamp(finA, -0.5, 0.5), 0);

    // sombra
    J.shadow.position.y = 0.012 - P.lift;
    J.shadow.scale.setScalar(1 - P.lift * 0.9);

    // rosto: piscar + olhar
    blinkT += dt;
    const e = EXPRESSIONS[expr];
    const canBlink = powered && !sleeping && e && !['closed', 'sleepy'].includes(e.eyes);
    let blink = 0;
    if (canBlink && blinkT > nextBlink) {
      const k = (blinkT - nextBlink) / 0.16;
      blink = k < 1 ? Math.sin(Math.PI * k) : 0;
      if (k >= 1) { blinkT = 0; nextBlink = rnd(2.5, 5); }
    }
    faceLook.x += (lookT.x - faceLook.x) * Math.min(1, dt * 8);
    faceLook.y += (lookT.y - faceLook.y) * Math.min(1, dt * 8);
    if (blink || Math.abs(faceLook.x - face.state.lookX) > 0.01 || Math.abs(faceLook.y - face.state.lookY) > 0.01 || face.state.blink !== blink) {
      face.set({ blink, lookX: faceLook.x, lookY: faceLook.y });
    }
    face.update();
  }

  // ---------- pés na grama: amassa embaixo dos pés; cada passo deixa uma marca que volta em ~1 s ----------
  const fL = new THREE.Vector3(), fR = new THREE.Vector3();
  let lastStep = 0;
  function feet(t) {
    J.legL.getWorldPosition(fL); J.legR.getWorldPosition(fR);
    const fwX = Math.sin(heading) * 0.04, fwZ = Math.cos(heading) * 0.04;
    const onGround = P.lift < 0.03 ? 1 : 0;
    island.setFeet(fL.x + fwX, fL.z + fwZ, onGround, fR.x + fwX, fR.z + fwZ, onGround);
    const step = Math.floor(walkPhase / Math.PI);
    if (step !== lastStep) {
      lastStep = step;
      if (speed > 0.05) { const f = step % 2 ? fL : fR; island.footprint(f.x + fwX, f.z + fwZ, t); }
    }
  }

  // ---------- loop ----------
  const clock = new THREE.Timer();
  let raf = 0, t = 0, frames = 0, fpsAcc = 0, fps = 60, onFrame = [];
  updateCamera(0, true);
  function frame() {
    raf = requestAnimationFrame(frame);
    clock.update(); const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    updateBrain(t, dt);
    pose(t, dt);
    feet(t);
    updateCamera(dt);
    island.update(t, dt, camera, renderer);
    props.update(t, dt, camera);
    updateHeld();
    updateBeams(dt);
    updateParts(dt);
    const dk = island.darkness();
    const lk = (sleeping ? 0.15 : 1) * (1 - offK); lamp.intensity = 14 * dk * lk; glow.intensity = 1.2 * dk * (1 - offK); beam.material.uniforms.k.value = dk * lk; beam.visible = dk * lk > 0.02;
    for (let i = 0; i < srcNodes.length; i++) {
      dstNodes[i].position.copy(srcNodes[i].position);
      dstNodes[i].quaternion.copy(srcNodes[i].quaternion);
      dstNodes[i].scale.copy(srcNodes[i].scale);
    }
    if (!paused) renderer.render(scene, camera);
    frames++; fpsAcc += dt;
    if (fpsAcc > 1) { fps = frames / fpsAcc; frames = 0; fpsAcc = 0; adapt(); }
    onFrame.forEach((f) => f());
  }
  // qualidade adaptativa: baixa a resolução antes de desistir do 3D
  // Só mede depois que o jogo está à vista (nada de medir com a página inicial por cima).
  // Primeiro baixa a resolução; só desiste do 3D com FPS muito baixo por bastante tempo, e nunca no meio de uma tarefa.
  let lowStrikes = 0, monitoring = false, paused = false;
  function adapt() {
    if (!monitoring || paused) { lowStrikes = 0; return; }
    if (fps < 40 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.35); renderer.setPixelRatio(pixelRatio); resize(); return; }
    lowStrikes = fps < 15 ? lowStrikes + 1 : 0;
    const busy = brain.mode === 'task' || !!held;
    if (lowStrikes >= 8 && !busy && new URLSearchParams(location.search).get('3d') !== '1') emit('tooSlow', fps);
  }
  frame();

  // ---------- toque: carinho no Fiki, ou "vem cá" no chão ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;
  // v5.3: dois dedos (pinça) ou rolagem do mouse = zoom; arrastar no MAR (fora da ilha) = girar a câmera.
  // Arrastar em cima da ilha, do Fiki ou de objetos não gira, para não atrapalhar as interações.
  const ptrs = new Map();
  let pinch0 = null, orbitDrag = null;
  const clampZ = (z) => Math.min(ZOOM_MAX, Math.max(1, z));
  function landHit(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const tg = [island.ground, J.hit, props.chest.hit, props.chest.lidHit, props.fridge.hit, props.ball.mesh, ...props.items.map((i) => i.mesh), ...(props.toyMeshes?.() || [])];
    return ray.intersectObjects(tg, false).length > 0;
  }
  canvas.addEventListener('pointerdown', (e) => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoomT };
      orbitDrag = null; down = null;
      return;
    }
    down = { x: e.clientX, y: e.clientY };
    orbitDrag = landHit(e) ? null : { x: e.clientX, o: orbitT };
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    parallaxX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    parallaxY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch0 && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      zoomT = clampZ(pinch0.z * pinch0.d / (Math.hypot(a.x - b.x, a.y - b.y) || 1));
    } else if (orbitDrag) {
      orbitT = orbitDrag.o - (e.clientX - orbitDrag.x) * 0.0065;
      if (down && Math.abs(e.clientX - down.x) > 12) down = null;
    }
  });
  const endPtr = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null; if (!ptrs.size) orbitDrag = null; };
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomT = clampZ(zoomT * Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  canvas.addEventListener('pointerup', (e) => {
    endPtr(e);
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { down = null; return; }
    down = null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.intersectObject(J.hit, false).length) { tapHandler(e); return; }
    if (sleeping || !powered) return;
    if (props.ball.mesh.visible && !props.ball.held && ray.intersectObject(props.ball.mesh, false).length) { playBall(); return; }
    for (const it of props.items) {
      if (!it.held && ray.intersectObject(it.mesh, false).length) { pickItem(it); return; }
    }
    for (const ty of Object.values(props.toys)) {
      if (!ty.inChest && !ty.held && ray.intersectObject(ty.mesh, false).length) { fetchHold('toy', ty); return; }
    }
    if (ray.intersectObjects([props.chest.hit, props.chest.lidHit], false).length) { if (hooks.openToys) hooks.openToys(); else openChest(); return; }
    if (ray.intersectObject(props.fridge.hit, false).length || ray.intersectObject(props.fridge.screen, false).length) { hooks.openFood(); return; }
    const g = ray.intersectObject(island.ground, false)[0];
    if (g && inIsland(g.point.x, g.point.z) && !blocked(g.point.x, g.point.z)) {
      if (held && held.type === 'item') { dropAt(g.point.x, g.point.z); return; }
      taskToken++;
      sitTarget = 0;
      brain = { mode: 'walk', target: { x: g.point.x, z: g.point.z } };
      emit('called');
    }
  });

  // ---------- contrato ----------
  const v = new THREE.Vector3();
  const POINTS = {
    face: ['head', 0, 0.3, 0.42], mouth: ['head', 0, 0.22, 0.42], head: ['head', 0, 0.66, 0.1],
    top: ['head', 0, 0.86, 0], belly: ['chest', 0, 0.15, 0.28],
  };
  function point(name) {
    const [jn, x, y, z] = POINTS[name] || POINTS.face;
    const obj = J[jn];
    obj.updateWorldMatrix(true, false);
    v.set(x, y, z).applyMatrix4(obj.matrixWorld).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }

  const MOVE_MAP = { jump: 'jump', spin: 'spin', dance: 'dance', chew: 'chew', straighten: 'straighten', victory: 'victory', hop: 'hop', yawn: 'yawn', wobble: 'wobble', tilt: 'tilt', wake: 'wake', pet: 'pet', wave: 'wave', point: 'point', present: 'present', hug: 'hug', idea: 'straighten' };

  return {
    kind: '3d',
    el: canvas,
    world: island,
    setExpression(name) { expr = name in EXPRESSIONS ? name : 'happy'; if (powered) face.set({ expr, mouth: null }); },
    getExpression: () => expr,
    setMouth(m) { if (powered) face.set({ mouth: m }); },
    setPowered(on) {
      powered = on;
      if (!on) {
        taskToken++; speed = 0; brain = { mode: 'busy' }; sitTarget = 0;
        if (clip) { const c = clip; clip = null; c.resolve(); }
        lookT = { x: 0, y: 0 }; headYawT = 0; headPitchT = 0;
        face.set({ expr: 'off', mouth: null, blink: 0 });
      } else {
        face.set({ expr, mouth: null });
        brain = { mode: 'idle', until: t + 2.5 };
      }
    },
    _dbg: () => ({ J, P, clip, powered, facingCamera, brain, sleeping }),
    _clip(name) { brain = { mode: 'busy' }; speed = 0; return runClip(name); },
    async play(name) {
      // gesto pedido pela criança: para de passear, vira para a câmera e faz
      taskToken++;
      brain = { mode: 'busy' };
      speed = 0;
      if (!sleeping) sitTarget = 0;
      if (name !== 'wake') await turnToCamera();
      await runClip(MOVE_MAP[name] || 'pet');
      if (!sleeping) brain = { mode: 'idle', until: t + rnd(2.5, 4.5) };
    },
    setMode(m) { island.setMode(m); },
    setHooks(h) { hooks = { ...hooks, ...h }; },
    orderFood,
    playBall,
    openChest,
    useToy,
    storeAll,
    toysOut: () => props.toysOut().concat(props.ball.inChest ? [] : ['ball']),
    ballOut: () => !props.ball.inChest,
    isBusy: () => brain.mode === 'task' || (brain.mode === 'walk' && !!brain.resolve),
    getMess: () => props.mess(),
    worldSnapshot: () => props.snapshot(),
    // itens para a lixeira: o que ele segura, ou todos os restos no chão
    trashCandidates() { return props.items.filter((i) => !i.held); },   // v5.4: a lixeira só cuida das comidas
    heldItem: () => (held?.type === 'item' ? held.ref : null),
    heldInfo() {
      if (!held) return null;
      if (held.type === 'item') return { type: 'food', id: held.ref.food, state: held.ref.state };
      if (held.type === 'toy') return { type: 'toy', id: held.ref.kind };
      if (held.type === 'ball') return { type: 'toy', id: 'ball' };
      return null;
    },
    bringToy, eatHeld, dropHeld, playHeld,
    toysLoose: () => props.toysOut().filter((k) => !props.toys[k].held).concat(props.ball.inChest || props.ball.held ? [] : ['ball']),
    itemScreen(it) {
      const v3 = it.mesh.position.clone(); v3.y += 0.15;
      v3.project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + (v3.x + 1) / 2 * r.width, y: r.top + (1 - v3.y) / 2 * r.height };
    },
    trashItem(it) {
      if (held?.ref === it) held = null;
      props.removeItem(it);
      hooks.onWorld();
    },
    setSleeping(on) {
      sleeping = on;
      sitTarget = on ? 1 : 0;
      headPitchT = 0;
      if (on) { brain = { mode: 'busy' }; speed = 0; } else brain = { mode: 'idle', until: t + 2 };
      island.setNight(on);
    },
    lookAt(cx, cy) {
      const p = point('face');
      const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 220);
      lookT = { x: (dx / d) * m, y: (dy / d) * m };
      headYawT = clamp((dx / d) * m * 0.5, -0.5, 0.5);
      headPitchT = clamp((dy / d) * m * 0.2, -0.2, 0.2);
    },
    lookReset() { lookT = { x: 0, y: 0 }; headYawT = 0; headPitchT = 0; },
    point,
    onTap(fn) { tapHandler = fn; },
    on(ev, fn) { (listeners[ev] ||= []).push(fn); },
    onFrame(fn) { onFrame.push(fn); },
    getFps: () => fps,
    setPaused(p) { paused = p; },
    setMonitoring(m) { monitoring = m; lowStrikes = 0; },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); canvas.remove(); },
  };
}
