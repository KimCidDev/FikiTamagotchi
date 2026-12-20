import * as S from './state.js';
import { unlock, setEnabled } from './audio.js';
import { ICONS, paintIcons } from './icons.js';
import { paintRoom } from './room.js';
import { createFx } from './fx.js';
import { create2D, try3D } from './fiki/selector.js';
import { createGame } from './actions.js';
import { sfx } from './audio.js';
import { FOODS, spriteCanvas } from './world/pixel.js';

const $ = (s) => document.querySelector(s);
const bootStart = performance.now();
const loadbar = document.getElementById('loadbar');
const progress = (k) => { if (loadbar) loadbar.style.width = `${Math.round(k * 100)}%`; };
progress(0.35);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

paintIcons();
const room2d = paintRoom($('#room'));
const fx = createFx($('#fx'), { reducedMotion });

// ---------- Fiki: 2D na hora, 3D quando estiver pronto ----------
// O jogo fala com um "procurador" que repassa para o renderer atual (2D ou 3D).
let current = create2D({ mount: $('#fikiSlot'), reducedMotion });
let tapFn = () => {};
const fiki = new Proxy({}, {
  get(_, key) {
    if (key === 'onTap') return (fn) => { tapFn = fn; current.onTap(fn); };
    const v = current[key];
    return typeof v === 'function' ? v.bind(current) : v;
  },
});
const is3D = () => current.kind === '3d';
const room = { setNight: (on) => { if (!is3D()) room2d.setNight(on); } };

// ---------- UI ----------
const sheets = ['tray', 'talk', 'about'].map((id) => $(`#${id}`));
const ui = {
  stage: $('#stage'),
  bubble: $('#bubble'),
  openSheet(id) { sheets.forEach((s) => (s.hidden = s.id !== id)); },
  closeSheets() { sheets.forEach((s) => (s.hidden = true)); },
  sheetOpen: () => sheets.some((s) => !s.hidden),
  night(on) { if (!is3D()) $('#night').classList.toggle('on', on); },
  charging(on) { document.querySelector('.meter[data-stat="battery"]').classList.toggle('charging', on); },
  suggest(action, on = true) {
    if (action === 'trash') { $('#trash').classList.toggle('has-mess', on); return; }
    document.querySelector(`.act[data-action="${action}"]`)?.classList.toggle('suggest', on);
  },
  showTalk(line, choices) {
    $('#talkLine').textContent = line;
    const box = $('#choices');
    box.innerHTML = '';
    choices.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice';
      b.innerHTML = `${c.swatch ? `<span class="swatch" style="background:${c.swatch}"></span>` : ''}<span></span>`;
      b.lastChild.textContent = c.label;
      b.addEventListener('click', c.onPick, { once: true });
      box.appendChild(b);
    });
    this.openSheet('talk');
  },
};

const game = createGame({ fiki, fx, room, ui });

// Comidinhas
const foods = $('#foods');
Object.entries(FOODS).forEach(([id, f]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'food-btn';
  b.appendChild(spriteCanvas(f.full, 64));
  const span = document.createElement('span'); span.textContent = f.label; b.appendChild(span);
  b.addEventListener('click', () => game.eatFood(id, b));
  foods.appendChild(b);
});

// Botões de ação
document.querySelectorAll('.act').forEach((b) => {
  b.addEventListener('click', () => game.actions[b.dataset.action]?.());
});
fiki.onTap(() => game.pet());

// Fechar cartões
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => ui.closeSheets()));
sheets.forEach((s) => s.addEventListener('click', (e) => { if (e.target === s) ui.closeSheets(); }));

// Olhar segue o mouse (desktop). No toque, segue o arrasto (fiki2d).
$('#stage').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') fiki.lookAt(e.clientX, e.clientY); });
$('#stage').addEventListener('pointerleave', () => fiki.lookReset());

// Som: só depois do primeiro toque. Mudo sempre visível e salvo.
const muteBtn = $('#mute');
function paintMute(on) {
  muteBtn.innerHTML = on ? ICONS.soundOn : ICONS.soundOff;
  muteBtn.setAttribute('aria-label', on ? 'Som ligado' : 'Som desligado');
  muteBtn.setAttribute('aria-pressed', String(!on));
}
setEnabled(S.get().soundOn);
paintMute(S.get().soundOn);
muteBtn.addEventListener('click', () => {
  const on = !S.get().soundOn;
  S.set({ soundOn: on });
  setEnabled(on);
  paintMute(on);
});
addEventListener('pointerdown', unlock, { passive: true });

// Tema: claro = amanhecer, escuro = anoitecer. Começa pelo tema do aparelho.
const themeBtn = $('#theme');
const mqDark = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => S.get().theme === 'dark' || (S.get().theme === 'auto' && mqDark.matches);
function applyTheme() {
  const dark = isDark();
  $('#app').classList.toggle('dark', dark);
  themeBtn.innerHTML = dark ? ICONS.moonDark : ICONS.sun;
  themeBtn.setAttribute('aria-label', dark ? 'Anoitecer (tocar para amanhecer)' : 'Amanhecer (tocar para anoitecer)');
  current.setMode?.(dark ? 'dusk' : 'dawn');
  if (!is3D() && !game.isResting()) { $('#night').classList.toggle('on', dark); room2d.setNight(dark); }
}
themeBtn.addEventListener('click', () => { S.set({ theme: isDark() ? 'light' : 'dark' }); applyTheme(); sfx.sparkle(); });
mqDark.addEventListener?.('change', applyTheme);

// Sobre (adulto) + reiniciar segurando 2 s.
$('#brand').addEventListener('click', () => ui.openSheet('about'));
const hold = $('#resetHold');
let holdAnim = null;
const startHold = (e) => {
  e.preventDefault();
  holdAnim = hold.querySelector('.hold-fill').animate([{ width: '0%' }, { width: '100%' }], { duration: 2000, fill: 'forwards' });
  holdAnim.finished.then(() => { holdAnim = null; ui.closeSheets(); game.reset(); }, () => {});
};
const stopHold = () => { holdAnim?.cancel(); holdAnim = null; };
hold.addEventListener('pointerdown', startHold);
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => hold.addEventListener(ev, stopHold));

// Status
const meters = {};
document.querySelectorAll('.meter').forEach((m) => (meters[m.dataset.stat] = m));
S.subscribe((s) => {
  for (const k of ['battery', 'hunger', 'happiness', 'tidy']) {
    const m = meters[k];
    m.querySelector('.meter-fill').style.width = `${Math.max(6, s[k])}%`;
    m.setAttribute('aria-valuenow', String(Math.round(s[k])));
    m.classList.toggle('low', s[k] < S.LOW);
  }
  game.refreshSuggestions();
});

// Tempo passa devagar com o app aberto. Salva ao sair.
// a cada 20 s (com bagunça, o Ambiente cai mais rápido)
setInterval(() => S.tick(1 / 3, current.getMess?.() || 0), 20_000);
addEventListener('visibilitychange', () => { if (document.hidden) S.flush(); });
addEventListener('pagehide', () => S.flush());

applyTheme();
progress(0.55);

// ---------- loading → página inicial → Jogar ----------
const home = $('#home');
let started = false;
let homeShown = false;
function showHome() {
  if (homeShown) return;
  homeShown = true;
  progress(1);
  const wait = Math.max(0, 1200 - (performance.now() - bootStart)); // o logo precisa chegar a aparecer
  setTimeout(() => {
    home.hidden = false;
    $('#loader').classList.add('hide');
    window.__stopLogo?.();
  }, wait + 250);
}
setTimeout(showHome, 6000); // segurança: nunca prende a criança no loading
$('#playBtn').addEventListener('click', () => {
  if (started) return;
  started = true;
  unlock();
  sfx.sparkle();
  home.classList.add('hide');
  setTimeout(() => { home.hidden = true; }, 650);
  game.hello();
  if (is3D()) { current.setPaused(false); setTimeout(() => current.setMonitoring?.(true), 4000); }
});

// ---------- Lixeira 2D com rastro Tron ----------
const trashBtn = $('#trash');
trashBtn.innerHTML = ICONS.trash;
const tron = $('#tron');
function tronTo(from, onDone) {
  const st = $('#stage').getBoundingClientRect();
  const tr = trashBtn.getBoundingClientRect();
  const a = { x: from.x - st.left, y: from.y - st.top };
  const b = { x: tr.left + tr.width / 2 - st.left, y: tr.top + tr.height * 0.35 - st.top };
  // caminho em ângulos retos, como as motos de luz
  const midY = a.y + (b.y - a.y) * 0.45;
  const d = `M${a.x} ${a.y} V${midY} H${b.x} V${b.y}`;
  const NS = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(NS, 'g');
  const glowP = document.createElementNS(NS, 'path');
  const line = document.createElementNS(NS, 'path');
  for (const [el, w, c, o] of [[glowP, 9, '#3ee6f2', 0.25], [line, 3, '#bff9ff', 1]]) {
    el.setAttribute('d', d); el.setAttribute('fill', 'none'); el.setAttribute('stroke', c);
    el.setAttribute('stroke-width', w); el.setAttribute('stroke-linecap', 'square'); el.setAttribute('opacity', o);
    g.appendChild(el);
  }
  const packet = document.createElementNS(NS, 'rect');
  packet.setAttribute('width', 12); packet.setAttribute('height', 12); packet.setAttribute('fill', '#ffffff');
  packet.setAttribute('x', -6); packet.setAttribute('y', -6);
  g.appendChild(packet);
  tron.appendChild(g);
  const len = line.getTotalLength();
  [glowP, line].forEach((el) => { el.style.strokeDasharray = `${len}`; el.style.strokeDashoffset = `${len}`; });
  const t0 = performance.now(), dur = 900;
  const step = () => {
    const u = Math.min(1, (performance.now() - t0) / dur);
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    [glowP, line].forEach((el) => (el.style.strokeDashoffset = `${len * (1 - e)}`));
    const p = line.getPointAtLength(len * e);
    packet.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${u * 360})`);
    if (u < 1) requestAnimationFrame(step);
    else {
      onDone();
      trashBtn.classList.remove('gulp'); void trashBtn.offsetWidth; trashBtn.classList.add('gulp');
      g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 }).finished.then(() => g.remove());
    }
  };
  requestAnimationFrame(step);
}
trashBtn.addEventListener('click', async () => {
  const list = current.trashCandidates?.() || [];
  if (!list.length) { game.say('Tudo limpinho!', 1500); return; }
  for (const it of list) {
    sfx.charge();
    await new Promise((res) => tronTo(current.itemScreen(it), () => { current.trashItem(it); sfx.pop(); S.change({ tidy: 12 }); res(); }));
  }
  game.say(list.length > 1 ? 'Limpinho! Obrigado!' : 'Pro lixo!', 1600);
  game.refreshSuggestions();
});

// Troca para o 3D (ilha) quando carregar. Se ficar lento, volta para o 2D.
const app = $('#app');
const bubble = $('#bubble');
progress(0.7);
try3D({ mount: $('#scene3d'), reducedMotion, worldState: S.get().world }).then((r3d) => {
  showHome();
  if (!r3d) return;
  const expr = current.getExpression();
  const sleeping = game.isResting();
  current.destroy();
  current = r3d;
  app.classList.add('is3d');
  if (!started) current.setPaused(true); else setTimeout(() => current.setMonitoring?.(true), 4000);
  trashBtn.hidden = false;
  current.setHooks({
    say: (t, ms) => game.say(t, ms),
    sfx: (n) => sfx[n]?.(),
    change: (d) => S.change(d),
    onWorld: () => { S.setWorld(current.worldSnapshot()); game.refreshSuggestions(); },
    openFood: () => game.actions.eat(),
  });
  applyTheme();
  if (new URLSearchParams(location.search).get('debug') === '1') window.__fiki = current;
  current.onTap(tapFn);
  current.setExpression(expr);
  if (sleeping) current.setSleeping(true);
  // balão de fala acompanha a cabeça
  current.onFrame(() => {
    const p = current.point('top');
    const r = $('#stage').getBoundingClientRect();
    bubble.style.left = `${p.x - r.left}px`;
    const minTop = $('.status').getBoundingClientRect().bottom - r.top + bubble.offsetHeight + 10;
    bubble.style.top = `${Math.max(minTop, p.y - r.top - 8)}px`;
  });
  current.on('called', () => game.say('Tô indo!', 1400));
  current.on('arrive', () => { if (Math.random() < 0.6) game.say(['Cheguei!', 'Aqui?', 'Oba!'][Math.floor(Math.random() * 3)], 1400); });
  current.on('tooSlow', () => {
    current.destroy();
    app.classList.remove('is3d');
    trashBtn.hidden = true;
    bubble.style.left = ''; bubble.style.top = '';
    current = create2D({ mount: $('#fikiSlot'), reducedMotion });
    current.onTap(tapFn);
    current.setExpression(game.isResting() ? 'sleep' : 'happy');
    if (game.isResting()) current.setSleeping(true);
  });
});
