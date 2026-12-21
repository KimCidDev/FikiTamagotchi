import { t, tx, applyPage } from './i18n.js';
import * as S from './state.js';
import { startCoverVideo } from './ui/coverVideo.js';
import { unlock, setEnabled } from './audio.js';
import { ICONS, paintIcons } from './icons.js';
import { paintRoom } from './room.js';
import { createFx } from './fx.js';
import { create2D, try3D } from './fiki/selector.js';
import { createGame } from './actions.js';
import { sfx } from './audio.js';
import { FOODS, spriteCanvas } from './world/pixel.js';
import { TOYS } from './world/toys.js';

const $ = (s) => document.querySelector(s);
applyPage(); // idioma do aparelho (EN padrão; PT/ES pelo aparelho), como no site femik.ca
let started = false;   // depois do Jogar
let offline = false;   // v5.2: bateria zerada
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
const sheets = ['tray', 'toys', 'talk', 'about'].map((id) => $(`#${id}`));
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
  // v5.3: quiz dentro da conversa
  quiz: {
    show({ head, q, opts, onPick }) {
      $('#quizHead').hidden = false; $('#quizHead').textContent = head;
      $('#talkLine').textContent = q;
      $('#quizExplain').hidden = true; $('#quizNext').hidden = true;
      const box = $('#choices'); box.innerHTML = '';
      opts.forEach((label, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'choice quiz-opt';
        b.textContent = label;
        b.addEventListener('click', () => onPick(i));
        box.appendChild(b);
      });
      ui.openSheet('talk');
    },
    mark(i, state) {
      const b = $('#choices').children[i]; if (!b) return;
      b.classList.add(state); b.disabled = true;
      if (state === 'right') [...$('#choices').children].forEach((x) => (x.disabled = true));
    },
    explain(text) { $('#quizExplain').hidden = false; $('#quizExplain').textContent = text; },
    next(label, fn) { const n = $('#quizNext'); n.hidden = false; n.textContent = label; n.onclick = fn; },
    reset() { $('#quizHead').hidden = true; $('#quizExplain').hidden = true; $('#quizNext').hidden = true; },
  },
  showTalk(line, choices) {
    ui.quiz.reset();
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

// Menu de brinquedos do baú (v5.3): bola + 5 objetos, cada um com sua brincadeira
const toyList = $('#toyList');
const toyBtns = {};
Object.entries(TOYS).forEach(([id, ty]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'food-btn toy-btn';
  b.appendChild(spriteCanvas(ty.sprite, 64));
  const name = document.createElement('span'); name.textContent = ty.label; b.appendChild(name);
  const hint = document.createElement('small'); hint.textContent = ty.hint; b.appendChild(hint);
  const tag = document.createElement('em'); tag.className = 'toy-out'; tag.textContent = t('toy.out'); tag.hidden = true; b.appendChild(tag);
  b.addEventListener('click', () => game.playToy(id));
  toyList.appendChild(b); toyBtns[id] = { b, tag };
});
$('#storeAll').addEventListener('click', () => game.storeToys());
ui.refreshToys = () => {
  const out = current.toysOut?.() || [];
  for (const [id, x] of Object.entries(toyBtns)) x.tag.hidden = !out.includes(id);
  $('#storeAll').hidden = !out.length;
};

// Botões de ação
document.querySelectorAll('.act').forEach((b) => {
  b.addEventListener('click', () => { if (!offline) game.actions[b.dataset.action]?.(); });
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
  muteBtn.setAttribute('aria-label', t(on ? 'top.soundOn' : 'top.soundOff'));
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
  themeBtn.setAttribute('aria-label', t(dark ? 'top.themeDark' : 'top.themeLight'));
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

// Link para o site da Femik (para o adulto): segurar 1,5 s destrava o botão que abre o site.
// O navegador só abre aba nova com um toque direto, por isso o segundo toque é no link de verdade.
const siteHold = $('#siteHold'), siteGo = $('#siteGo');
let siteAnim = null;
siteHold.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  siteAnim = siteHold.querySelector('.hold-fill').animate([{ width: '0%' }, { width: '100%' }], { duration: 1500, fill: 'forwards' });
  siteAnim.finished.then(() => { siteAnim = null; siteHold.hidden = true; siteGo.hidden = false; sfx.ding(); }, () => {});
});
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => siteHold.addEventListener(ev, () => { siteAnim?.cancel(); siteAnim = null; }));
siteGo.addEventListener('click', () => setTimeout(() => { siteGo.hidden = true; siteHold.hidden = false; ui.closeSheets(); }, 300));
$('#brand').addEventListener('click', () => { siteGo.hidden = true; siteHold.hidden = false; });

// Status
// v5.2: insígnias com a cor do estado (no celular só elas aparecem; o toque mostra a barra em destaque)
const STATES = { good: t('state.good'), ok: t('state.ok'), warn: t('state.warn'), crit: t('state.crit') };
const stateOf = (v) => (v >= 75 ? 'good' : v >= 50 ? 'ok' : v >= 25 ? 'warn' : 'crit');
const detail = $('#meterDetail');
let detailStat = null, detailTimer = null;
function paintDetail() {
  const v = S.get()[detailStat], st = stateOf(v), m = meters[detailStat];
  detail.className = `meter-detail s-${st}`;
  detail.innerHTML = `<span class="md-icon">${m.querySelector('.meter-icon').innerHTML}</span><strong>${m.dataset.label}</strong>`
    + `<span class="md-state">${STATES[st]} · ${Math.round(v)}%</span><span class="md-track"><span class="md-fill"></span></span>`;
  const fill = detail.querySelector('.md-fill');
  fill.style.width = `${Math.max(4, v)}%`;
  fill.style.background = getComputedStyle(m.querySelector('.meter-fill')).backgroundImage;
}
function toggleDetail(stat) {
  clearTimeout(detailTimer);
  Object.values(meters).forEach((m) => m.classList.toggle('open', m.dataset.stat === stat && detailStat !== stat));
  if (detailStat === stat) { detailStat = null; detail.hidden = true; return; }
  detailStat = stat; detail.hidden = false; paintDetail();
  detailTimer = setTimeout(() => { detailStat = null; detail.hidden = true; Object.values(meters).forEach((m) => m.classList.remove('open')); }, 4000);
}
const meters = {};
document.querySelectorAll('.meter').forEach((m) => {
  meters[m.dataset.stat] = m;
  m.addEventListener('click', () => toggleDetail(m.dataset.stat));
  m.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleDetail(m.dataset.stat); } });
});
S.subscribe((s) => {
  for (const k of ['battery', 'hunger', 'happiness', 'tidy']) {
    const m = meters[k];
    m.querySelector('.meter-fill').style.width = `${Math.max(6, s[k])}%`;
    m.setAttribute('aria-valuenow', String(Math.round(s[k])));
    m.classList.toggle('low', s[k] < S.LOW);
    const st = stateOf(s[k]);
    if (!m.classList.contains(`s-${st}`)) { m.classList.remove('s-good', 's-ok', 's-warn', 's-crit'); m.classList.add(`s-${st}`); }
  }
  if (detailStat) paintDetail();
  game.refreshSuggestions();
  if (started && !offline && s.battery <= 0.5) enterOffline();
});

// ---------- Bateria zerada: o Fiki desliga e o menu vira o aviso de recarga ----------
const powerCard = $('#powerOff'), rechargeBtn = $('#recharge');
function enterOffline() {
  if (offline) return;
  offline = true;
  game.setOffline(true);
  current.setPowered?.(false);
  sfx.yawn();
  $('#app').classList.add('offline');
  powerCard.hidden = false;
  rechargeBtn.disabled = false;
  rechargeBtn.querySelector('.recharge-label').textContent = t('power.recharge');
}
rechargeBtn.addEventListener('click', () => {
  if (!offline || rechargeBtn.disabled) return;
  rechargeBtn.disabled = true;
  rechargeBtn.querySelector('.recharge-label').textContent = t('power.charging');
  ui.charging(true);
  sfx.charge();
  const t0 = performance.now(), from = S.get().battery;
  const timer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / 4000);   // 0 → 100% em 4 s
    S.set({ battery: from + (100 - from) * k });
    if (k < 1) return;
    clearInterval(timer);
    ui.charging(false);
    offline = false;
    $('#app').classList.remove('offline');
    powerCard.hidden = true;
    current.setPowered?.(true);
    game.setOffline(false);
    game.revive();
  }, 50);
});

// Tempo passa devagar com o app aberto. Salva ao sair.
// a cada 5 s (cada objeto parado no chão tira do Ambiente, então a barra precisa reagir rápido)
setInterval(() => { if (started && !offline) S.tick(1 / 12, current.getMess?.() || 0); }, 5_000);
addEventListener('visibilitychange', () => { if (document.hidden) S.flush(); });
addEventListener('pagehide', () => S.flush());

applyTheme();
progress(0.55);

// ---------- loading → página inicial → Jogar ----------
const home = $('#home');
let homeShown = false;
let stopCover = () => {};
function showHome() {
  if (homeShown) return;
  homeShown = true;
  progress(1);
  stopCover = startCoverVideo(home.querySelector('.home-art')); // poster e vídeo já carregam durante o logo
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
  setTimeout(() => { home.hidden = true; stopCover(); }, 650);
  game.hello();
  if (S.get().battery <= 0.5) setTimeout(enterOffline, 600);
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
  // v5.4: a lixeira só cuida das comidas; brinquedos são com a vassoura
  const list = current.trashCandidates?.() || [];
  if (!list.length) { game.say(tx('Nenhuma comida no chão!', 'No food on the ground!', '¡No hay comida en el suelo!'), 1500); return; }
  for (const it of list) {
    sfx.charge();
    await new Promise((res) => tronTo(current.itemScreen(it), () => { current.trashItem(it); sfx.pop(); S.change({ tidy: 12 }); res(); }));
  }
  game.say(list.length > 1 ? tx('Limpinho! Obrigado!', 'All clean! Thank you!', '¡Limpito! ¡Gracias!') : tx('Pro lixo!', 'Into the bin!', '¡A la basura!'), 1600);
  game.refreshSuggestions();
});

// ---------- Vassoura (v5.4): guarda os brinquedos espalhados no baú ----------
const broomBtn = $('#broom');
broomBtn.innerHTML = ICONS.broom;
broomBtn.addEventListener('click', () => {
  if (offline) return;
  if (!(current.toysLoose?.() || []).length) { game.say(tx('Os brinquedos já estão no baú!', 'The toys are already in the chest!', '¡Los juguetes ya están en el baúl!'), 1500); return; }
  broomBtn.classList.remove('gulp'); void broomBtn.offsetWidth; broomBtn.classList.add('gulp');
  game.storeToys();
});

// ---------- Balão do item na mão (v5.4) ----------
// Quando o Fiki segura algo, um balão com o ícone acompanha ele. Tocar mostra o que fazer:
// comida → Comer / Soltar; resto → Jogar fora / Soltar; brinquedo → Brincar / Soltar.
const heldBubble = $('#heldBubble'), heldMenu = $('#heldMenu');
let heldKey = '';
function heldOptions(info) {
  if (info.type === 'food') return info.state === 'full'
    ? [['eat', t('held.eat'), ICONS.food], ['drop', t('held.drop'), null]]
    : [['trash', t('held.trash'), ICONS.trash], ['drop', t('held.drop'), null]];
  return [['play', t('held.play'), ICONS.ball], ['drop', t('held.drop'), null]];
}
function closeHeldMenu() { heldMenu.hidden = true; heldBubble.classList.remove('open'); }
heldBubble.addEventListener('click', () => {
  const info = current.heldInfo?.();
  if (!info || offline) return;
  if (!heldMenu.hidden) { closeHeldMenu(); return; }
  heldMenu.innerHTML = '';
  for (const [act, label, icon] of heldOptions(info)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `held-opt held-${act}`;
    b.innerHTML = `${icon ? `<span class="ho-icon">${icon}</span>` : '<span class="ho-icon ho-drop">↓</span>'}<span>${label}</span>`;
    b.addEventListener('click', () => {
      closeHeldMenu();
      if (act === 'trash') {
        const it = current.heldItem?.(); if (!it) return;
        sfx.charge();
        tronTo(current.itemScreen(it), () => { current.trashItem(it); sfx.pop(); S.change({ tidy: 12 }); game.say(tx('Pro lixo!', 'Into the bin!', '¡A la basura!'), 1300); });
      } else game.heldAction(act);
    });
    heldMenu.appendChild(b);
  }
  heldMenu.hidden = false; heldBubble.classList.add('open');
  sfx.blip();
});
function updateHeldUI() {
  const info = is3D() && started && !offline ? current.heldInfo?.() : null;
  const key = info ? `${info.type}:${info.id}:${info.state || ''}` : '';
  if (key !== heldKey) {
    heldKey = key;
    closeHeldMenu();
    heldBubble.hidden = !info;
    if (info) {
      const sprite = info.type === 'food' ? FOODS[info.id][info.state === 'rest' ? 'rest' : 'full'] : TOYS[info.id].sprite;
      heldBubble.innerHTML = '';
      heldBubble.appendChild(spriteCanvas(sprite, 48));
      heldBubble.classList.remove('pop'); void heldBubble.offsetWidth; heldBubble.classList.add('pop');
    }
  }
  if (info) {
    const p = current.point('top'), r = $('#stage').getBoundingClientRect();
    const x = Math.min(r.width - 44, Math.max(44, p.x - r.left + 62));
    const minTop = $('.status').getBoundingClientRect().bottom - r.top + 40;
    const y = Math.max(minTop, p.y - r.top + 26);
    heldBubble.style.left = `${x}px`; heldBubble.style.top = `${y}px`;
    // menu abre para a direita do balão, sem cobrir o visor
    const mw = heldMenu.offsetWidth || 196;
    heldMenu.style.left = `${Math.min(r.width - mw - 8, Math.max(8, x - 31))}px`; heldMenu.style.top = `${y + 40}px`;
  }
  // vassoura aparece quando há brinquedo solto na ilha
  const loose = is3D() && started ? (current.toysLoose?.() || []).length : 0;
  broomBtn.hidden = !(is3D() && started) || offline;
  broomBtn.classList.toggle('has-mess', loose > 0);
}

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
    openToys: () => game.actions.play(),
    playToy: (k) => game.playToy(k),
  });
  applyTheme();
  if (new URLSearchParams(location.search).get('debug') === '1') window.__fiki = current;
  current.onTap(tapFn);
  current.setExpression(expr);
  if (sleeping) current.setSleeping(true);
  // balão de fala acompanha a cabeça
  current.onFrame(() => {
    updateHeldUI();
    const p = current.point('top');
    const r = $('#stage').getBoundingClientRect();
    bubble.style.left = `${p.x - r.left}px`;
    const minTop = $('.status').getBoundingClientRect().bottom - r.top + bubble.offsetHeight + 10;
    bubble.style.top = `${Math.max(minTop, p.y - r.top - 8)}px`;
  });
  current.on('called', () => game.say(tx('Tô indo!', 'Coming!', '¡Ya voy!'), 1400));
  current.on('arrive', () => { if (Math.random() < 0.6) game.say(tx(['Cheguei!', 'Aqui?', 'Oba!'], ['Here I am!', 'Here?', 'Yay!'], ['¡Llegué!', '¿Aquí?', '¡Bien!'])[Math.floor(Math.random() * 3)], 1400); });
  current.on('tooSlow', () => {
    current.destroy();
    app.classList.remove('is3d');
    trashBtn.hidden = true; broomBtn.hidden = true; heldBubble.hidden = true; closeHeldMenu();
    bubble.style.left = ''; bubble.style.top = '';
    current = create2D({ mount: $('#fikiSlot'), reducedMotion });
    current.onTap(tapFn);
    current.setExpression(game.isResting() ? 'sleep' : 'happy');
    if (game.isResting()) current.setSleeping(true);
  });
});
