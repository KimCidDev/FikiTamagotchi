import * as S from './state.js';
import { unlock, setEnabled } from './audio.js';
import { ICONS, paintIcons } from './icons.js';
import { paintRoom } from './room.js';
import { createFx } from './fx.js';
import { chooseRenderer } from './fiki/selector.js';
import { createGame } from './actions.js';

const $ = (s) => document.querySelector(s);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

paintIcons();
const room = paintRoom($('#room'));
const fx = createFx($('#fx'), { reducedMotion });

const { renderer: fiki, upgrade } = await chooseRenderer({ mount: $('#fikiSlot'), reducedMotion });
if (upgrade) upgrade.then((r3d) => { if (r3d) console.info('[Fiki] 3D pronto (troca ainda desativada no v1)'); });

// ---------- UI ----------
const sheets = ['tray', 'talk', 'about'].map((id) => $(`#${id}`));
const ui = {
  stage: $('#stage'),
  bubble: $('#bubble'),
  openSheet(id) { sheets.forEach((s) => (s.hidden = s.id !== id)); },
  closeSheets() { sheets.forEach((s) => (s.hidden = true)); },
  sheetOpen: () => sheets.some((s) => !s.hidden),
  night(on) { $('#night').classList.toggle('on', on); },
  charging(on) { document.querySelector('.meter[data-stat="battery"]').classList.toggle('charging', on); },
  suggest(action, on = true) { document.querySelector(`.act[data-action="${action}"]`)?.classList.toggle('suggest', on); },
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
[['apple', 'Maçã'], ['paoqueijo', 'Pão de queijo'], ['grapes', 'Uva'], ['pancake', 'Panqueca']].forEach(([id, label]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'food-btn';
  b.innerHTML = `${ICONS[id]}<span>${label}</span>`;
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
  for (const k of ['battery', 'hunger', 'happiness']) {
    const m = meters[k];
    m.querySelector('.meter-fill').style.width = `${Math.max(6, s[k])}%`;
    m.setAttribute('aria-valuenow', String(Math.round(s[k])));
    m.classList.toggle('low', s[k] < S.LOW);
  }
  game.refreshSuggestions();
});

// Tempo passa devagar com o app aberto. Salva ao sair.
setInterval(() => S.tick(1), 60_000);
addEventListener('visibilitychange', () => { if (document.hidden) S.flush(); });
addEventListener('pagehide', () => S.flush());

game.hello();
