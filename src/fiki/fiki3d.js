// Renderer 3D do Fiki: cena da ilha + Fiki com movimentos próprios (NPC).
// Implementa o mesmo contrato do 2D (contract.js), então actions.js não muda.
import * as THREE from 'three';
import { createIsland, groundHeight, ISLAND_RADIUS } from '../world/island.js';
import { buildFiki, syncPose } from './fikiRig.js';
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
  pet: [1.0, (u, P) => { const b = bump(u); P.headRoll += 0.28 * b; P.headPitch += 0.08 * b; P.squash += 0.05 * b; }],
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
  straighten: [1.2, (u, P) => { const b = bump(u); P.stretch += 0.05 * b; P.armRUp += 2.7 * b; P.headPitch -= 0.18 * b; }],
  hop: [0.5, (u, P) => { P.lift += 0.16 * bump(u); P.squash += u < 0.2 ? 0.06 * bump(u / 0.2) : 0; }],
  victory: [1.0, (u, P) => { const h = (u * 2) % 1; P.lift += 0.18 * bump(h); P.armsUp += 2.4 * bump(u); }],
  yawn: [1.5, (u, P) => { const b = bump(u); P.armsUp += 2.6 * b; P.headPitch -= 0.3 * b; P.stretch += 0.04 * b; }],
  wobble: [0.8, (u, P) => { P.sway += 0.08 * Math.sin(u * Math.PI * 4); P.handBelly += bump(u); }],
  tilt: [1.2, (u, P) => { const b = bump(u); P.headRoll += 0.3 * b; P.headYaw += 0.25 * b; }],
  wake: [1.1, (u, P) => { const b = bump(u); P.armsUp += 2.2 * b; P.stretch += 0.05 * b; }],
  wave: [1.6, (u, P) => { const b = bump(u); P.armRUp += 2.5 * b; P.waveWiggle += b; P.headRoll += 0.1 * b; }],
  look: [2.2, (u, P) => { P.headYaw += Math.sin(u * Math.PI * 2) * 0.7; P.headPitch -= 0.05 * bump(u); }],
};

export async function createFiki3D({ mount, reducedMotion = false }) {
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
  const fiki = buildFiki({ faceTexture: face.texture });
  const ghost = buildFiki({ faceTexture: face.texture }); // reflexo na água
  island.world.add(fiki.root);
  island.mirror.add(ghost.root);
  const J = fiki.J;
  const srcNodes = [], dstNodes = [];
  fiki.root.traverse((o) => srcNodes.push(o));
  ghost.root.traverse((o) => dstNodes.push(o));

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
  function updateCamera(dt, snap = false) {
    const portrait = camera.aspect < 0.8;
    const dist = portrait ? 5.2 + (0.8 - camera.aspect) * 2.0 : 4.8;
    const tx = pos.x * 0.7 + parallaxX * 0.25;
    const tz = pos.z + dist;
    const ty = (portrait ? 2.05 : 1.85) + parallaxY * 0.12;
    const k = snap ? 1 : 1 - Math.exp(-dt * 1.6);
    camPos.x += (tx - camPos.x) * k;
    camPos.y += (ty - camPos.y) * k;
    camPos.z += (tz - camPos.z) * k;
    camLook.x += (pos.x * 0.85 - camLook.x) * k;
    camLook.y += ((portrait ? 0.62 : 0.75) - camLook.y) * k;
    camLook.z += (pos.z - camLook.z) * k;
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  // ---------- NPC ----------
  const inIsland = (x, z) => Math.hypot(x, z * 1.25) < ISLAND_RADIUS * 0.6 && groundHeight(x, z) > 0.1;
  const blocked = (x, z) => island.obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 0.35);
  function randomSpot() {
    for (let i = 0; i < 40; i++) {
      const x = rnd(-3.2, 3.2), z = rnd(-2.2, 2.4);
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
    else { brain = { mode: 'busy' }; runClip(Math.random() < 0.5 ? 'hop' : 'tilt').then(() => (brain = { mode: 'idle', until: t + rnd(2, 4) })); }
  }

  function updateBrain(t, dt) {
    if (clip || sleeping || facingCamera) return;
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
      if (d < 0.15) {
        speed = 0;
        const then = brain.then;
        if (then === 'sit') { brain = { mode: 'sitting', until: t + rnd(7, 11) }; sitTarget = 1; }
        else { brain = { mode: 'gaze', until: t + rnd(2, 4) }; headingTarget = camYaw(); emit('arrive'); }
      }
    } else {
      speed += (0 - speed) * Math.min(1, dt * 5);
    }
    if (brain.mode === 'sitting' && t > brain.until) { sitTarget = 0; brain = { mode: 'idle', until: t + 1.2 }; }
  }

  // ---------- gestos ----------
  function runClip(name) {
    const def = CLIPS[name];
    if (!def) return Promise.resolve();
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
    const breath = Math.sin(t * 2.4) * 0.012 * (sleeping ? 1.6 : 1);
    J.hips.position.y = 0.33 + Math.abs(c) * 0.03 * w - sit * 0.2;
    J.hips.rotation.z = s * 0.04 * w + P.sway;
    J.chest.rotation.y = s * 0.08 * w;
    J.chest.rotation.x = sit * 0.08 + (sleeping ? 0.12 : 0);
    const sq = P.squash - P.stretch;
    J.chest.scale.set(1 + sq * 0.6, 1 - sq + breath, 1 + sq * 0.6);

    // pernas
    const step = P.step;
    J.legL.rotation.x = s * 0.55 * w - sit * 1.45 - P.legTuck + step;
    J.legR.rotation.x = -s * 0.55 * w - sit * 1.45 - P.legTuck - step;

    // braços (z = abrir/levantar de lado, x = para frente/trás)
    const restL = J.armL.userData.rest, restR = J.armR.userData.rest;
    const up = P.armsUp;
    J.armL.rotation.set(-s * 0.4 * w - sit * 0.5, 0, restL.z + (up + P.armLUp) * 1 + P.armsOut);
    J.armR.rotation.set(s * 0.4 * w - sit * 0.5, 0, restR.z - (up + P.armRUp) - P.armsOut);
    if (P.waveWiggle) J.armR.rotation.z += Math.sin(t * 14) * 0.3 * P.waveWiggle;
    if (P.handToMouth) { J.armR.rotation.x -= 2.1 * P.handToMouth; J.armR.rotation.z += 0.55 * P.handToMouth; }
    if (P.handBelly) { J.armR.rotation.x -= 0.9 * P.handBelly; J.armR.rotation.z += 0.45 * P.handBelly; }

    // cabeça: olhar com atraso (gaze first)
    headYaw += (headYawT - headYaw) * Math.min(1, dt * 6);
    headPitch += (headPitchT - headPitch) * Math.min(1, dt * 5);
    J.head.rotation.set(
      headPitch + P.headPitch + (sleeping ? 0.35 : 0) + sit * 0.05,
      headYaw + P.headYaw,
      P.headRoll + Math.sin(t * 0.7) * 0.02,
    );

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
    const canBlink = !sleeping && e && !['closed', 'sleepy'].includes(e.eyes);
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
    updateCamera(dt);
    island.update(t, dt, camera);
    for (let i = 0; i < srcNodes.length; i++) {
      dstNodes[i].position.copy(srcNodes[i].position);
      dstNodes[i].quaternion.copy(srcNodes[i].quaternion);
      dstNodes[i].scale.copy(srcNodes[i].scale);
    }
    renderer.render(scene, camera);
    frames++; fpsAcc += dt;
    if (fpsAcc > 1) { fps = frames / fpsAcc; frames = 0; fpsAcc = 0; adapt(); }
    onFrame.forEach((f) => f());
  }
  // qualidade adaptativa: baixa a resolução antes de desistir do 3D
  let lowStrikes = 0;
  function adapt() {
    if (fps < 40 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.35); renderer.setPixelRatio(pixelRatio); resize(); }
    lowStrikes = fps < 24 ? lowStrikes + 1 : 0;
    if (lowStrikes >= 3 && new URLSearchParams(location.search).get('3d') !== '1') emit('tooSlow', fps);
  }
  frame();

  // ---------- toque: carinho no Fiki, ou "vem cá" no chão ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    parallaxX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    parallaxY = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { down = null; return; }
    down = null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.intersectObject(J.hit, false).length) { tapHandler(e); return; }
    const g = ray.intersectObject(island.ground, false)[0];
    if (g && !sleeping && !clip && inIsland(g.point.x, g.point.z) && !blocked(g.point.x, g.point.z)) {
      sitTarget = 0;
      brain = { mode: 'walk', target: { x: g.point.x, z: g.point.z } };
      emit('called');
    }
  });

  // ---------- contrato ----------
  const v = new THREE.Vector3();
  const POINTS = {
    face: [J.head, 0, 0, 0.38], mouth: [J.head, 0, -0.08, 0.38], head: [J.head, 0, 0.36, 0.1],
    top: [J.head, 0, 0.55, 0], belly: [J.chest, 0, 0.15, 0.28],
  };
  function point(name) {
    const [obj, x, y, z] = POINTS[name] || POINTS.face;
    obj.updateWorldMatrix(true, false);
    v.set(x, y, z).applyMatrix4(obj.matrixWorld).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }

  const MOVE_MAP = { jump: 'jump', spin: 'spin', dance: 'dance', chew: 'chew', straighten: 'straighten', victory: 'victory', hop: 'hop', yawn: 'yawn', wobble: 'wobble', tilt: 'tilt', wake: 'wake', pet: 'pet', wave: 'wave' };

  return {
    kind: '3d',
    el: canvas,
    world: island,
    setExpression(name) { expr = name in EXPRESSIONS ? name : 'happy'; face.set({ expr, mouth: null }); },
    getExpression: () => expr,
    setMouth(m) { face.set({ mouth: m }); },
    async play(name) {
      // gesto pedido pela criança: para de passear, vira para a câmera e faz
      brain = { mode: 'busy' };
      speed = 0;
      if (!sleeping) sitTarget = 0;
      if (name !== 'wake') await turnToCamera();
      await runClip(MOVE_MAP[name] || 'pet');
      if (!sleeping) brain = { mode: 'idle', until: t + rnd(2.5, 4.5) };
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
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); canvas.remove(); },
  };
}
