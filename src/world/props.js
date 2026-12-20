// Objetos da ilha: geladeira com visor touch (16 bits), baú com bola de futebol (física simples),
// itens soltos no chão (comida digital e restos). Paleta Femik.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../vendor/three/addons/RoundedBoxGeometry.js';
import { groundHeight, ISLAND_RADIUS } from './island.js';
import { FOODS, drawSprite, voxelize } from './pixel.js';
import { TOYS, TOY_KINDS } from './toys.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o });

// ---------------- geladeira ----------------
function makeFridge() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.8, 1.55, 0.62, 5, 0.12), new THREE.MeshPhysicalMaterial({ color: '#f4f0fb', roughness: 0.3, clearcoat: 0.7 }));
  body.position.y = 0.78;
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.012, 0.01), std('#cfc4ea'));
  seam.position.set(0, 0.55, 0.312);
  const handle = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.5, 0.05, 2, 0.02), std('#6a43cf'));
  handle.position.set(0.31, 0.95, 0.33);
  const handle2 = handle.clone(); handle2.scale.y = 0.45; handle2.position.y = 0.33;
  // visor touch (canvas em pixel)
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 80;
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.56, 0.03, 3, 0.03), std('#1a1236', { roughness: 0.2 }));
  bezel.position.set(-0.05, 1.08, 0.315);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.set(-0.05, 1.08, 0.332);
  const rim = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.58, 0.01, 3, 0.03), new THREE.MeshBasicMaterial({ color: '#3ee6f2', toneMapped: false, transparent: true, opacity: 0.6 }));
  rim.position.set(-0.05, 1.08, 0.31);
  g.add(body, seam, handle, handle2, bezel, rim, screen);
  g.userData.hit = body;

  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let state = { mode: 'idle', food: null, t: 0 };
  function draw(t) {
    ctx.fillStyle = '#120a2a'; ctx.fillRect(0, 0, 64, 80);
    // linhas de varredura
    ctx.fillStyle = 'rgba(255,255,255,.04)';
    for (let y = 0; y < 80; y += 2) ctx.fillRect(0, y, 64, 1);
    // barra de topo com "F" pixelado
    ctx.fillStyle = '#ff6fd0'; ctx.fillRect(4, 4, 8, 2);
    ctx.fillStyle = '#3ee6f2'; ctx.fillRect(4, 7, 6, 2); ctx.fillRect(4, 7, 2, 6);
    ctx.fillStyle = '#9b7bff'; ctx.fillRect(16, 6, 44, 2);
    if (state.mode === 'idle') {
      // ícones das 4 comidas, pequenos, piscando um de cada vez
      const ids = Object.keys(FOODS);
      ids.forEach((id, i) => {
        const on = Math.floor(t * 1.2) % ids.length === i;
        ctx.globalAlpha = on ? 1 : 0.45;
        drawSprite(ctx, FOODS[id].full, 6 + (i % 2) * 28, 20 + Math.floor(i / 2) * 28, 1.5);
      });
      ctx.globalAlpha = 1;
    } else {
      const f = FOODS[state.food];
      const bounce = state.mode === 'ready' ? Math.round(Math.sin(t * 6) * 1) : 0;
      drawSprite(ctx, f.full, 8, 16 + bounce, 3);
      // barra de carregamento ou "pronto"
      ctx.fillStyle = '#2a1a52'; ctx.fillRect(6, 68, 52, 6);
      if (state.mode === 'loading') {
        const k = Math.min(1, state.t / state.dur);
        const steps = Math.floor(k * 13);
        ctx.fillStyle = '#3ee6f2';
        for (let i = 0; i < steps; i++) ctx.fillRect(7 + i * 4, 69, 3, 4);
      } else {
        ctx.fillStyle = '#56e07a'; ctx.fillRect(6, 68, 52, 6);
        ctx.fillStyle = '#ffffff'; // ✓ pixelado
        [[27, 71], [28, 72], [29, 73], [30, 72], [31, 71], [32, 70], [33, 69]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1));
      }
    }
    tex.needsUpdate = true;
  }
  draw(0);
  return {
    group: g,
    hit: body,
    screen,
    order(food, dur = 1.8) { state = { mode: 'loading', food, t: 0, dur }; },
    ready() { state.mode = 'ready'; },
    idle() { state = { mode: 'idle', food: null, t: 0 }; },
    update(t, dt) {
      state.t += dt;
      if (Math.floor(t * 8) !== Math.floor((t - dt) * 8)) draw(t); // ~8 quadros por segundo, bem "retrô"
      rim.material.opacity = 0.45 + Math.sin(t * 2) * 0.15 + (state.mode === 'ready' ? 0.3 : 0);
    },
  };
}

// ---------------- baú + bola ----------------
function soccerTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#2a1a52';
  const pent = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.fill(); };
  [[32, 30], [96, 30], [160, 30], [224, 30], [0, 92], [64, 92], [128, 92], [192, 92], [256, 92]].forEach(([cx, cy]) => pent(cx, cy, 14));
  x.strokeStyle = '#9b7bff'; x.lineWidth = 2;
  for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 16, 128); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeChest() {
  const g = new THREE.Group();
  const wood = std('#7a52d6', { roughness: 0.6 });
  const trim = std('#3ee6f2', { emissive: '#3ee6f2', emissiveIntensity: 0.4 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.4, 0.5, 4, 0.06), wood);
  base.position.y = 0.2;
  const band = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.04, 0.52, 2, 0.015), trim);
  band.position.y = 0.36;
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.4, -0.25);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.14, 0.52, 4, 0.06), std('#9b7bff', { roughness: 0.55 }));
  lid.position.set(0, 0.06, 0.25);
  const lock = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.1, 0.04, 2, 0.02), std('#ffd54a', { metalness: 0.4, roughness: 0.3 }));
  lock.position.set(0, 0.02, 0.52);
  lidPivot.add(lid, lock);
  g.add(base, band, lidPivot);
  let open = 0, openT = 0;
  return {
    group: g, hit: base, lidHit: lid,
    setOpen(o) { openT = o ? 1 : 0; },
    update(dt) { open += (openT - open) * Math.min(1, dt * 6); lidPivot.rotation.x = -open * 1.6; },
  };
}

function makeBall() {
  const R = 0.16;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), new THREE.MeshStandardMaterial({ map: soccerTexture(), roughness: 0.5 }));
  return { mesh, R, pos: new THREE.Vector3(), vel: new THREE.Vector3(), held: false, inChest: true, lastPlay: 0 };
}

// ---------------- conjunto ----------------
export function createProps(world, mirror, obstacles) {
  const placeOn = (obj, x, z, rotY = 0) => { obj.position.set(x, groundHeight(x, z) - 0.01, z); obj.rotation.y = rotY; };

  const fridge = makeFridge();
  placeOn(fridge.group, -1.05, -1.45, 0.32);
  world.add(fridge.group);
  const fMirror = fridge.group.clone(); mirror.add(fMirror);
  obstacles.push({ x: -1.05, z: -1.45, r: 0.5 });

  const chest = makeChest();
  placeOn(chest.group, 1.1, -1.25, -0.38);
  world.add(chest.group);
  obstacles.push({ x: 1.1, z: -1.25, r: 0.45 });

  const ball = makeBall();
  world.add(ball.mesh);
  const chestMouth = () => chest.group.localToWorld(new THREE.Vector3(0, 0.3, 0));
  function ballToChest() {
    ball.inChest = true; ball.held = false;
    ball.pos.copy(chestMouth()); ball.vel.set(0, 0, 0);
    ball.mesh.visible = false;
  }
  ballToChest();

  // ---------------- brinquedos do baú (v5.3) ----------------
  const toys = {};
  for (const k of TOY_KINDS) {
    const mesh = voxelize(TOYS[k].sprite, 0.026, 2);
    mesh.visible = false; mesh.name = `toy_${k}`;
    world.add(mesh);
    toys[k] = { kind: k, inChest: true, mesh, pos: new THREE.Vector3(), held: false, lastPlay: 0, spin: 0 };
  }
  // flores que nascem com o regador (enfeite; não contam como bagunça)
  const flowers = [];
  const FLOWER_COLORS = ['#ff6fd0', '#9b7bff', '#3ee6f2', '#ffd54a', '#ff8a5b'];
  function makeFlower(color) {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.16, 6), std('#3f9a3a', { roughness: 0.8 }));
    stem.position.y = 0.08; g.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), std('#4fb544', { roughness: 0.8 }));
    leaf.scale.set(1.4, 0.4, 0.8); leaf.position.set(0.03, 0.06, 0); g.add(leaf);
    const petalMat = std(color, { roughness: 0.5, emissive: color, emissiveIntensity: 0.18 });
    for (let i = 0; i < 6; i++) {
      const pt = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), petalMat);
      const a = (i / 6) * Math.PI * 2;
      pt.scale.set(1, 0.5, 1); pt.position.set(Math.cos(a) * 0.035, 0.165, Math.sin(a) * 0.035); g.add(pt);
    }
    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), std('#ffe27a', { roughness: 0.4 }));
    mid.position.y = 0.17; g.add(mid);
    return g;
  }
  function addFlower(x, z, c = FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)], grown = false) {
    const g = makeFlower(c);
    g.position.set(x, groundHeight(x, z) - 0.005, z);
    g.scale.setScalar(grown ? 1 : 0.01);
    world.add(g);
    const m = g.clone(); mirror.add(m);
    flowers.push({ g, m, x, z, c, grow: grown ? 1 : 0 });
    if (flowers.length > 12) { const f = flowers.shift(); f.g.parent?.remove(f.g); f.m.parent?.remove(f.m); }
  }

  // Ponto em frente a cada objeto (onde o Fiki para para usar).
  const frontOf = (obj, d = 0.75) => {
    const p = obj.group.position.clone();
    const yaw = obj.group.rotation.y;
    return { x: p.x + Math.sin(yaw) * d, z: p.z + Math.cos(yaw) * d };
  };

  // ---------------- itens soltos ----------------
  const items = []; // { id, food, state:'full'|'rest', mesh, pos, held }
  let nextId = 1;
  function spawnItem(food, state, x, z) {
    const mesh = voxelize(FOODS[food][state], state === 'full' ? 0.03 : 0.026, 2);
    const it = { id: nextId++, food, state, mesh, pos: new THREE.Vector3(x, groundHeight(x, z), z), held: false, spin: Math.random() * 6, born: performance.now() };
    mesh.position.copy(it.pos);
    world.add(mesh);
    items.push(it);
    return it;
  }
  function removeItem(it) {
    const i = items.indexOf(it);
    if (i >= 0) items.splice(i, 1);
    it.mesh.parent?.remove(it.mesh);
    it.mesh.material?.dispose?.();
  }

  // ---------------- física da bola ----------------
  const tmp = new THREE.Vector3(), axis = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  function updateBall(dt) {
    if (ball.inChest || ball.held) return;
    const b = ball;
    b.vel.y -= 9.8 * dt;
    b.pos.addScaledVector(b.vel, dt);
    const gy = groundHeight(b.pos.x, b.pos.z) + b.R;
    if (b.pos.y < gy) {
      b.pos.y = gy;
      if (b.vel.y < -0.6) b.vel.y = -b.vel.y * 0.55; else b.vel.y = 0;
      b.vel.x *= Math.pow(0.35, dt); b.vel.z *= Math.pow(0.35, dt); // atrito na grama
    }
    // borda da ilha: devolve a bola (nada de perder a bola no mar)
    const r = Math.hypot(b.pos.x, b.pos.z * 1.25), lim = ISLAND_RADIUS * 0.66;
    if (r > lim) {
      const nx = b.pos.x / r, nz = (b.pos.z * 1.25) / r;
      const vn = b.vel.x * nx + b.vel.z * nz;
      if (vn > 0) { b.vel.x -= 1.7 * vn * nx; b.vel.z -= 1.7 * vn * nz; }
      b.pos.x = nx * lim; b.pos.z = (nz * lim) / 1.25;
    }
    // área de brincar (fica dentro do enquadramento)
    const box = { x0: -2.0, x1: 2.0, z0: -2.4, z1: 1.7 };
    if (b.pos.x < box.x0 && b.vel.x < 0) { b.pos.x = box.x0; b.vel.x *= -0.6; }
    if (b.pos.x > box.x1 && b.vel.x > 0) { b.pos.x = box.x1; b.vel.x *= -0.6; }
    if (b.pos.z < box.z0 && b.vel.z < 0) { b.pos.z = box.z0; b.vel.z *= -0.6; }
    if (b.pos.z > box.z1 && b.vel.z > 0) { b.pos.z = box.z1; b.vel.z *= -0.6; }
    // obstáculos (palmeiras, geladeira, baú)
    for (const o of obstacles) {
      const dx = b.pos.x - o.x, dz = b.pos.z - o.z, d = Math.hypot(dx, dz), min = o.r + b.R;
      if (d < min && d > 1e-4) {
        const nx = dx / d, nz = dz / d, vn = b.vel.x * nx + b.vel.z * nz;
        if (vn < 0) { b.vel.x -= 1.6 * vn * nx; b.vel.z -= 1.6 * vn * nz; }
        b.pos.x = o.x + nx * min; b.pos.z = o.z + nz * min;
      }
    }
    // rolar
    tmp.set(b.vel.x, 0, b.vel.z);
    const sp = tmp.length();
    if (sp > 0.01) {
      axis.crossVectors(up, tmp).normalize();
      q.setFromAxisAngle(axis, (sp * dt) / b.R);
      b.mesh.quaternion.premultiply(q);
    }
    b.mesh.position.copy(b.pos);
  }

  return {
    fridge, chest, ball, items,
    fridgeFront: () => frontOf(fridge, 0.8),
    chestFront: () => frontOf(chest, 0.7),
    spawnItem, removeItem,
    toys,
    toyMeshes: () => Object.values(toys).filter((t) => !t.inChest).map((t) => t.mesh),
    toysOut: () => Object.values(toys).filter((t) => !t.inChest).map((t) => t.kind),
    toyOut(k) { const t = toys[k]; t.inChest = false; t.mesh.visible = true; t.lastPlay = performance.now(); t.pos.copy(chestMouth()); },
    toyToChest(k) { const t = toys[k]; t.inChest = true; t.held = false; t.mesh.visible = false; t.spin = 0; t.mesh.rotation.set(0, 0, 0); },
    addFlower,
    popBall() {
      // a bola salta do baú
      ball.inChest = false; ball.mesh.visible = true; ball.lastPlay = performance.now();
      ball.pos.copy(chestMouth()); ball.pos.y += 0.25;
      const yaw = chest.group.rotation.y;
      // salta para o meio da ilha, onde a criança vê
      const dx = 0 - ball.pos.x, dz = 0.4 - ball.pos.z, d = Math.hypot(dx, dz) || 1;
      ball.vel.set((dx / d) * 1.3, 3.0, (dz / d) * 1.3);
    },
    ballToChest,
    kickBall(fromX, fromZ, power = 2.6) {
      ball.lastPlay = performance.now();
      const dx = ball.pos.x - fromX, dz = ball.pos.z - fromZ, d = Math.hypot(dx, dz) || 1;
      const jitter = (Math.random() - 0.5) * 0.6;
      ball.vel.set((dx / d) * power + jitter, 2.0 + Math.random() * 1.2, (dz / d) * power - jitter);
    },
    // Restos contam na hora. Brinquedo fora do baú só conta depois de 1 minuto sem brincar.
    mess() {
      // v5.2: conta todo objeto parado no chão sem uso: restos sempre; comida inteira esquecida
      // (mais de 45 s no chão sem ninguém pegar); bola fora do baú sem brincar há mais de 1 min.
      const now = performance.now();
      const toyIdle = !ball.inChest && !ball.held && now - ball.lastPlay > 60_000;
      const left = items.filter((i) => !i.held && (i.state === 'rest' || now - (i.born || now) > 45_000)).length;
      const toysIdle = Object.values(toys).filter((t) => !t.inChest && !t.held && now - t.lastPlay > 60_000).length;
      return left + (toyIdle ? 1 : 0) + toysIdle;
    },
    touchBall() { ball.lastPlay = performance.now(); },
    update(t, dt, camera) {
      fridge.update(t, dt);
      const faceCam = (o, p) => { if (camera) o.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); };
      for (const ty of Object.values(toys)) {
        if (ty.inChest || ty.held) continue;
        ty.mesh.position.copy(ty.pos);
        if (ty.spin > 0) { ty.spin = Math.max(0, ty.spin - dt); ty.mesh.rotation.y += dt * 14 * Math.min(1, ty.spin); ty.mesh.rotation.z = Math.sin(t * 9) * 0.06 * (1 - Math.min(1, ty.spin)); }
        else { faceCam(ty.mesh, ty.pos); ty.mesh.rotation.z = 0; }
      }
      for (const f of flowers) if (f.grow < 1) { f.grow = Math.min(1, f.grow + dt * 0.7); const k = f.grow < 1 ? 1 - (1 - f.grow) ** 3 : 1; f.g.scale.setScalar(Math.max(0.01, k)); f.m.scale.copy(f.g.scale); }
      chest.update(dt);
      updateBall(dt);
      for (const it of items) {
        if (it.held) continue;
        // comida inteira flutua e gira (é "digital"); restos ficam no chão
        if (it.state === 'full') {
          it.mesh.position.set(it.pos.x, it.pos.y + 0.12 + Math.sin(t * 2 + it.spin) * 0.04, it.pos.z);
          it.mesh.rotation.y += dt * 1.2;
        } else {
          it.mesh.position.copy(it.pos);
          if (camera) faceCam(it.mesh, it.pos); else it.mesh.rotation.y = (it.spin % 1 - 0.5) * 0.5; // de frente para a câmera: o pixel art aparece
        }
      }
    },
    // para salvar e restaurar
    snapshot() {
      return {
        items: items.filter((i) => i.state === 'rest').map((i) => ({ kind: 'leftover', food: i.food, x: +i.pos.x.toFixed(2), z: +i.pos.z.toFixed(2) })),
        ballOut: !ball.inChest,
        ball: ball.inChest ? null : { x: +ball.pos.x.toFixed(2), z: +ball.pos.z.toFixed(2) },
        toys: Object.values(toys).filter((t) => !t.inChest).map((t) => ({ kind: t.kind, x: +t.pos.x.toFixed(2), z: +t.pos.z.toFixed(2) })),
        flowers: flowers.map((f) => ({ x: +f.x.toFixed(2), z: +f.z.toFixed(2), c: f.c })),
      };
    },
    restore(w) {
      for (const i of w?.items || []) if (FOODS[i.food]) spawnItem(i.food, 'rest', i.x, i.z);
      for (const ty of w?.toys || []) {
        const it = toys[ty.kind]; if (!it) continue;
        it.inChest = false; it.mesh.visible = true; it.lastPlay = performance.now() - 60_000;
        it.pos.set(ty.x, groundHeight(ty.x, ty.z), ty.z);
      }
      for (const f of w?.flowers || []) addFlower(f.x, f.z, f.c, true);
      if (w?.ballOut && w.ball) {
        ball.inChest = false; ball.mesh.visible = true; ball.lastPlay = performance.now() - 60_000; // já estava largada
        ball.pos.set(w.ball.x, groundHeight(w.ball.x, w.ball.z) + ball.R, w.ball.z); ball.vel.set(0, 0, 0);
        ball.mesh.position.copy(ball.pos);
      }
    },
  };
}
