import * as S from './state.js';
import { t as T, tx } from './i18n.js';
import { sfx } from './audio.js';
import { ICONS } from './icons.js';
import { DIALOGUE, pickStart, pick } from './dialogue.js';
import { QUIZ, QUIZ_CATS, QUIZ_RIGHT, QUIZ_WRONG, nextRound } from './quiz.js';
import { FOODS, spriteCanvas } from './world/pixel.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const STAR_SPOTS = [
  { x: 0.2, y: 0.22 }, { x: 0.84, y: 0.27 }, { x: 0.13, y: 0.83 }, { x: 0.86, y: 0.6 }, { x: 0.78, y: 0.88 },
];

export function createGame({ fiki, fx, room, ui }) {
  let token = 0;           // cada ação nova "ganha" do retorno ao repouso da anterior
  let resting = false;
  let restTimer = null;
  let mission = null;
  let lastInteraction = Date.now();
  let offline = false;     // v5.2: bateria zerada → Fiki desligado até recarregar

  // ---------- fala ----------
  let bubbleTimer = null;
  function say(text, ms = 2600) {
    if (offline) return;
    ui.bubble.textContent = text;
    ui.bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => ui.bubble.classList.remove('show'), ms);
    // boquinha mexendo + blips curtos
    const words = Math.min(6, text.split(/\s+/).length);
    for (let i = 0; i < words; i++) {
      setTimeout(() => {
        if (resting) return;
        sfx.blip();
        fiki.setMouth(i % 2 ? 'smile' : 'o');
      }, i * 170);
    }
    setTimeout(() => { if (!resting) fiki.setMouth(null); }, words * 170 + 60);
  }

  // ---------- estado de repouso ----------
  const baseExpression = () => {
    if (resting) return 'sleep';
    const m = S.mood();
    return m === 'sleepy' ? 'sleepy' : m === 'hungry' ? 'hungry' : 'happy';
  };
  function settle(t, delay = 0) {
    setTimeout(() => { if (t === token) fiki.setExpression(baseExpression()); }, delay);
  }
  const begin = () => { lastInteraction = Date.now(); return ++token; };

  async function ensureAwake() {
    if (!resting) return;
    await wake();
  }

  // ---------- ações ----------
  async function pet(e) {
    if (offline) return;
    const t = begin();
    S.care();
    if (resting) {
      fx.hearts(fiki.point('head'), 2);
      sfx.pop();
      return;
    }
    fiki.setExpression('pet');
    sfx.pop();
    fx.hearts(fiki.point('head'), 5);
    S.change({ happiness: 8 });
    if (mission?.type === 'pet3') {
      mission.count += 1;
      say(mission.count < 3 ? `${mission.count}…` : tx('Três!', 'Three!', '¡Tres!'), 1200);
      if (mission.count >= 3) { mission = null; await fiki.play('pet'); return victory(t, tx('Resolvido! Obrigado!', 'Done! Thank you!', '¡Resuelto! ¡Gracias!')); }
    } else {
      say(pick('pet'));
    }
    await fiki.play('pet');
    settle(t, 200);
  }

  function openFood() {
    if (resting) { ensureAwake().then(openFood); return; }
    ui.openSheet('tray');
    fiki.setExpression('curious');
    sfx.hm();
  }

  async function eat(foodId, fromEl) {
    ui.closeSheets();
    const t = begin();
    const st = S.get();
    if (st.hunger >= 95) {
      fiki.setExpression('happy');
      say(pick('full'));
      fx.hearts(fiki.point('belly'), 2);
      await fiki.play('wobble');
      return settle(t);
    }
    S.care();
    if (fiki.orderFood) {
      // 3D (v5.4): a geladeira prepara sozinha. Se a criança não fizer mais nada até ficar pronto,
      // o Fiki busca e segura; comer só quando a criança escolher no balão do item.
      fiki.orderFood(foodId, () => token === t);
      return;
    }
    const r = fromEl.getBoundingClientRect();
    const from = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    fiki.setExpression('curious');
    fiki.setMouth('open');
    const img = `<img src="${spriteCanvas(FOODS[foodId].full, 64).toDataURL()}" style="width:100%;height:100%;image-rendering:pixelated" alt="">`;
    await fx.fly(img, from, fiki.point('mouth'));
    if (t !== token) return;
    fiki.setExpression('eating');
    const chew = fiki.play('chew');
    for (let i = 0; i < 3; i++) {
      setTimeout(() => { sfx.chew(); fiki.setMouth(i % 2 ? 'open' : 'smile'); fx.crumbs(fiki.point('mouth'), 3); }, i * 340);
    }
    S.change({ hunger: 18, battery: 3 });
    await chew;
    fiki.setMouth(null);
    fiki.setExpression('happy');
    say(pick('eat'));
    settle(t, 1200);
  }

  async function play() {
    await ensureAwake();
    const t = begin();
    const st = S.get();
    if (st.battery < 25) {
      fiki.setExpression('sleepy');
      sfx.yawn();
      say(pick('sleepy'));
      ui.suggest('rest');
      await fiki.play('yawn');
      if (t !== token) return;
      fiki.setExpression('playing');
      await fiki.play('hop');
      S.change({ happiness: 8, battery: -2 });
      return settle(t, 300);
    }
    // 3D (v5.3): brincar abre o baú com os brinquedos; a criança escolhe
    if (fiki.useToy) {
      ui.refreshToys?.();
      ui.openSheet('toys');
      fiki.setExpression('curious'); sfx.hm();
      return;
    }
    const moves = ['jump', 'spin', 'dance'];
    const move = moves[Math.floor(Math.random() * moves.length)];
    fiki.setExpression('playing');
    sfx.giggle();
    say(pick('play'), 1800);
    if (move === 'dance') fx.notes(fiki.point('head'));
    else setTimeout(() => fx.stars(fiki.point('head'), 4), 400);
    S.change({ happiness: 15, battery: -6 });
    S.care();
    await fiki.play(move);
    settle(t, 150);
  }

  async function rest() {
    if (resting) return wake();
    const t = begin();
    ui.closeSheets();
    resting = true;
    fiki.setExpression('sleepy');
    sfx.yawn();
    say(pick('rest'), 2200);
    await fiki.play('yawn');
    if (t !== token || !resting) return;
    fiki.setSleeping(true);
    fiki.setExpression('sleep');
    ui.night(true);
    room.setNight(true);
    ui.charging(true);
    const start = S.get().battery;
    const target = Math.min(100, start + 40);
    let ticks = 0;
    clearInterval(restTimer);
    restTimer = setInterval(() => {
      ticks += 1;
      S.change({ battery: 2 });
      if (ticks % 3 === 0) fx.zzz(fiki.point('top'));
      if (ticks % 6 === 0) sfx.zzz();
      if ((S.get().battery >= target && ticks >= 15) || ticks >= 30) wake(); // dorme pelo menos 6 s
    }, 400);
  }

  async function wake() {
    if (!resting) return;
    clearInterval(restTimer);
    resting = false;
    const t = begin();
    ui.night(false);
    room.setNight(false);
    ui.charging(false);
    fiki.setSleeping(false);
    fiki.setExpression('wake');
    sfx.wake();
    fx.bolt(fiki.point('head'));
    await fiki.play('wake');
    say(pick('wake'));
    fiki.setExpression('happy');
    settle(t, 900);
  }

  function talk() {
    if (resting) { ensureAwake().then(talk); return; }
    begin();
    fiki.setExpression('curious');
    say(tx('Bora conversar?', 'Shall we chat?', '¿Charlamos?'), 1600);
    ui.showTalk(tx('Vamos jogar o Quiz do Fiki ou bater um papo?', "Shall we play Fiki's Quiz or just chat?", '¿Jugamos al Quiz de Fiki o charlamos un rato?'), [
      { label: tx('Quiz do Fiki!', "Fiki's Quiz!", '¡Quiz de Fiki!'), onPick: () => startQuiz() },
      { label: tx('Bater papo', 'Just chat', 'Charlar'), onPick: () => showNode(pickStart({ hungry: S.get().hunger < 30 })) },
    ]);
    ui.openSheet('talk');
  }

  // ---------- Quiz do Fiki (v5.3) ----------
  // 5 perguntas por rodada. Errou: marca e pede para tentar de novo. Errou 2 vezes: mostra a certa e explica.
  let quiz = null;
  const rnd3 = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  function startQuiz() {
    quiz = { round: nextRound(5), i: 0, score: 0 };
    fiki.setExpression('curious');
    sfx.sparkle();
    askQuiz();
  }
  function askQuiz() {
    if (!quiz) return;
    const item = QUIZ[quiz.round[quiz.i]];
    const order = rnd3([0, 1, 2]);
    const st = { wrong: 0, done: false, order };
    fiki.setExpression('curious');
    say(item.q, 2600);
    ui.quiz.show({
      head: `${tx('Pergunta', 'Question', 'Pregunta')} ${quiz.i + 1} ${tx('de', 'of', 'de')} ${quiz.round.length} · ${QUIZ_CATS[item.cat]}`,
      q: item.q,
      opts: order.map((k) => item.opts[k]),
      onPick: async (pos) => {
        if (st.done || offline) return;
        const t = begin();
        if (order[pos] === 0) {
          st.done = true;
          ui.quiz.mark(pos, 'right');
          if (st.wrong === 0) quiz.score++;
          sfx.right();
          fiki.setExpression('victory');
          say(QUIZ_RIGHT[Math.floor(Math.random() * QUIZ_RIGHT.length)], 2200);
          fx.stars(fiki.point('head'), 5);
          S.change({ happiness: 3 });
          ui.quiz.next(quiz.i + 1 < quiz.round.length ? tx('Próxima pergunta', 'Next question', 'Siguiente pregunta') : tx('Ver resultado', 'See my score', 'Ver resultado'), nextQuiz);
          await fiki.play('victory');
          return settle(t, 300);
        }
        st.wrong++;
        ui.quiz.mark(pos, 'wrong');
        sfx.wrong();
        if (st.wrong < 2) {
          fiki.setExpression('curious');
          say(QUIZ_WRONG[Math.floor(Math.random() * QUIZ_WRONG.length)], 2000);
          await fiki.play('tilt');
          return settle(t, 200);
        }
        // errou duas vezes: o Fiki mostra a certa e explica curtinho
        st.done = true;
        ui.quiz.mark(order.indexOf(0), 'right');
        ui.quiz.explain(item.why);
        fiki.setExpression('idea');
        say(tx('A resposta é: ', 'The answer is: ', 'La respuesta es: ') + item.opts[0] + '!', 2400);
        ui.quiz.next(quiz.i + 1 < quiz.round.length ? tx('Próxima pergunta', 'Next question', 'Siguiente pregunta') : tx('Ver resultado', 'See my score', 'Ver resultado'), nextQuiz);
        await fiki.play('straighten');
        settle(t, 300);
      },
    });
  }
  function nextQuiz() {
    if (!quiz) return;
    quiz.i++;
    if (quiz.i < quiz.round.length) return askQuiz();
    const { score, round } = quiz;
    quiz = null;
    const n = round.length;
    const msg = score === n ? tx(`Uau! ${score} de ${n} de primeira! Gênio!`, `Wow! ${score} out of ${n} on the first try! Genius!`, `¡Guau! ¡${score} de ${n} a la primera! ¡Genio!`)
      : score >= 3 ? tx(`Você acertou ${score} de ${n} de primeira. Muito bem!`, `You got ${score} out of ${n} on the first try. Well done!`, `Acertaste ${score} de ${n} a la primera. ¡Muy bien!`)
      : tx(`Você acertou ${score} de ${n} de primeira. E aprendeu um montão!`, `You got ${score} out of ${n} on the first try. And you learned loads!`, `Acertaste ${score} de ${n} a la primera. ¡Y aprendiste un montón!`);
    sfx.fanfare();
    fiki.setExpression('victory');
    fx.stars(fiki.point('head'), 8);
    say(msg, 3000);
    S.change({ happiness: 8 }); S.care();
    fiki.play('victory');
    ui.showTalk(msg, [
      { label: tx('Mais 5 perguntas!', '5 more questions!', '¡5 preguntas más!'), onPick: () => startQuiz() },
      { label: tx('Parar por aqui', 'Stop here', 'Parar aquí'), onPick: () => { ui.closeSheets(); settle(begin(), 200); } },
    ]);
  }

  function showNode(id) {
    const node = DIALOGUE[id];
    if (!node) return ui.closeSheets();
    fiki.setExpression('curious');
    say(node.line, 2200);
    ui.showTalk(node.line, node.choices.map((c) => ({
      label: c.label,
      swatch: c.swatch,
      onPick: () => react(c),
    })));
  }

  async function react(choice) {
    const r = choice.react || {};
    const t = begin();
    if (!choice.next || r.openFood) ui.closeSheets();
    if (r.sfx) sfx[r.sfx]?.();
    fiki.setExpression(r.expr || 'happy');
    if (r.say) say(r.say);
    if (r.hearts) fx.hearts(fiki.point('head'), 4);
    if (r.notes) fx.notes(fiki.point('head'));
    const delta = {};
    if (r.happiness) delta.happiness = r.happiness;
    if (r.battery) delta.battery = r.battery;
    if (Object.keys(delta).length) S.change(delta);
    await fiki.play(r.move || 'pet');
    if (t !== token) return;
    if (r.then === 'victory') return victory(t, tx('Achei!', 'Found you!', '¡Te encontré!'));
    if (r.openFood) return openFood();
    if (choice.next) { await wait(500); return showNode(choice.next); }
    settle(t, 300);
  }

  async function victory(t, text = tx('Resolvido!', 'Done!', '¡Resuelto!')) {
    fiki.setExpression('victory');
    sfx.fanfare();
    fx.stars(fiki.point('head'), 7);
    say(text);
    S.change({ happiness: 10 });
    await fiki.play('victory');
    settle(t, 300);
  }

  // ---------- ideia / missões ----------
  async function idea() {
    await ensureAwake();
    clearMission();
    const t = begin();
    fiki.setExpression('idea');
    sfx.ding();
    fx.bulb(fiki.point('top'));
    say(pick('idea'), 1600);
    await fiki.play('straighten');
    if (t !== token) return;
    const kinds = ['star', 'dance', 'pet3'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    if (kind === 'star') missionStar(t);
    else if (kind === 'dance') missionDance();
    else { mission = { type: 'pet3', count: 0 }; fiki.setExpression('happy'); say(tx('Faz 3 carinhos em mim!', 'Give me 3 cuddles!', '¡Hazme 3 mimos!'), 3000); }
  }

  function missionStar(t) {
    mission = { type: 'star' };
    fiki.setExpression('curious');
    say(tx('Ache a estrela escondida!', 'Find the hidden star!', '¡Encuentra la estrella escondida!'), 3000);
    const spot = STAR_SPOTS[Math.floor(Math.random() * STAR_SPOTS.length)];
    const star = document.createElement('button');
    star.type = 'button';
    star.className = 'hidden-star';
    star.setAttribute('aria-label', T('star.aria'));
    star.innerHTML = ICONS.star;
    star.style.left = `${spot.x * 100}%`;
    star.style.top = `${spot.y * 100}%`;
    ui.stage.appendChild(star);
    mission.el = star;
    // Dica: depois de um tempo o Fiki olha para a estrela.
    mission.hint = setTimeout(() => {
      const r = star.getBoundingClientRect();
      fiki.lookAt(r.left + r.width / 2, r.top + r.height / 2);
      say(tx('Psiu… olha ali!', 'Psst… look over there!', 'Psst… ¡mira allí!'), 2000);
      sfx.hm();
    }, 6000);
    star.addEventListener('click', async (e) => {
      e.stopPropagation();
      const r = star.getBoundingClientRect();
      clearMission();
      const tt = begin();
      await fx.fly('star', { x: r.left + r.width / 2, y: r.top + r.height / 2 }, fiki.point('head'), 600);
      fiki.lookReset();
      victory(tt, tx('Achou! Resolvido!', 'You found it! Done!', '¡La encontraste! ¡Resuelto!'));
    });
  }

  function missionDance() {
    mission = { type: 'dance' };
    fiki.setExpression('playing');
    ui.showTalk(tx('Vamos dançar juntos?', 'Shall we dance together?', '¿Bailamos juntos?'), [{
      label: tx('Dançar!', 'Dance!', '¡Bailar!'),
      onPick: async () => {
        ui.closeSheets();
        clearMission();
        const t = begin();
        sfx.giggle();
        fx.notes(fiki.point('head'), 7);
        say(tx('Música!', 'Music!', '¡Música!'), 1500);
        S.change({ happiness: 6, battery: -3 });
        await fiki.play('dance');
        if (t === token) victory(t, tx('Que dança!', 'What a dance!', '¡Qué baile!'));
      },
    }]);
  }

  function clearMission() {
    if (mission?.el) mission.el.remove();
    if (mission?.hint) clearTimeout(mission.hint);
    mission = null;
  }

  // ---------- vida em repouso ----------
  function idleLoop() {
    setTimeout(async () => {
      const quiet = Date.now() - lastInteraction > 7000;
      if (quiet && !resting && !offline && !ui.sheetOpen() && !fiki.isBusy?.()) {
        const m = S.mood();
        const t = token;
        const messy = (fiki.getMess?.() || 0) > 0 && S.get().tidy < 45;
        if (messy && Math.random() < 0.5) {
          sfx.hm(); say(tx(['Tá meio bagunçado…', 'Me ajuda a limpar?', 'Tem resto no chão!'], ['It’s a bit messy…', 'Help me tidy up?', 'There are leftovers on the ground!'], ['Está un poco desordenado…', '¿Me ayudas a limpiar?', '¡Hay restos en el suelo!'])[Math.floor(Math.random() * 3)]);
          if (fiki.trashCandidates?.().length) ui.suggest('trash');
          await fiki.play('tilt');
        } else if (m === 'sleepy' && Math.random() < 0.5) {
          sfx.yawn(); say(pick('sleepy')); await fiki.play('yawn');
        } else if (m === 'hungry' && Math.random() < 0.5) {
          sfx.tummy(); say(pick('hungry')); await fiki.play('wobble');
        } else if (Math.random() < 0.5) {
          const r = ui.stage.getBoundingClientRect();
          fiki.lookAt(r.left + Math.random() * r.width, r.top + Math.random() * r.height * 0.6);
          setTimeout(() => fiki.lookReset(), 1400);
        } else {
          fiki.setExpression('curious'); sfx.hm(); await fiki.play('tilt');
          if (Math.random() < 0.4) say(pick('idle'), 1800);
        }
        if (t === token) fiki.setExpression(baseExpression());
      }
      idleLoop();
    }, 9000 + Math.random() * 6000);
  }

  function refreshSuggestions() {
    const s = S.get();
    ui.suggest('rest', !resting && s.battery < 25);
    ui.suggest('eat', s.hunger < 30);
    ui.suggest('pet', s.happiness < 30);
    ui.suggest('trash', s.tidy < 45 && (fiki.trashCandidates?.() || []).length > 0);   // vassoura acende sozinha com brinquedos soltos
    if (!resting && !offline && ['happy', 'sleepy', 'hungry'].includes(fiki.getExpression())) {
      fiki.setExpression(baseExpression());
    }
  }

  function hello() {
    startIdle();
    fiki.setExpression(baseExpression());
    setTimeout(async () => {
      const m = S.mood();
      if (m === 'sleepy') { say(pick('sleepy')); sfx.yawn(); return fiki.play('yawn'); }
      if (m === 'hungry') { say(pick('hungry')); return fiki.play('wobble'); }
      fiki.setExpression('victory');
      say(pick('hello'));
      await fiki.play('hop');
      settle(token, 200);
    }, 700);
  }

  function reset() {
    clearMission();
    if (resting) { clearInterval(restTimer); resting = false; fiki.setSleeping(false); ui.night(false); room.setNight(false); ui.charging(false); }
    S.reset();
    hello();
  }

  let idleStarted = false;
  const startIdle = () => { if (!idleStarted) { idleStarted = true; idleLoop(); } };

  // v5.3: brinquedos do baú
  const TOY_LINES = tx(
    { ball: 'Bola!', uke: 'Vou tocar uma música!', bubbles: 'Bolhas de sabão!', top: 'Olha o pião!', scope: 'Vamos olhar o céu!', can: 'Hora de regar!' },
    { ball: 'Ball!', uke: "I'll play a song!", bubbles: 'Soap bubbles!', top: 'Look at the top!', scope: "Let's look at the sky!", can: 'Watering time!' },
    { ball: '¡Pelota!', uke: '¡Voy a tocar una canción!', bubbles: '¡Pompas de jabón!', top: '¡Mira la peonza!', scope: '¡Vamos a mirar el cielo!', can: '¡Hora de regar!' },
  );
  async function playToy(kind) {
    ui.closeSheets();
    if (offline) return;
    await ensureAwake();
    const t = begin();
    if (S.get().battery < 25) {
      fiki.setExpression('sleepy'); sfx.yawn(); say(pick('sleepy')); ui.suggest('rest');
      await fiki.play('yawn'); return settle(t, 300);
    }
    fiki.setExpression('playing'); sfx.giggle();
    say(TOY_LINES[kind] || pick('play'), 1600);
    S.care();
    // 3D (v5.4): o baú solta o brinquedo; se a criança não fizer mais nada, o Fiki busca e segura
    if (fiki.bringToy) fiki.bringToy(kind, () => token === t);
    else { await fiki.play(['jump', 'spin', 'dance'][Math.floor(Math.random() * 3)]); S.change({ happiness: 10, battery: -4 }); settle(t, 150); }
  }
  // v5.4: o que fazer com o item que o Fiki está segurando (balão com o ícone)
  async function heldAction(what) {
    const info = fiki.heldInfo?.();
    if (!info || offline) return;
    const t = begin();
    if (what === 'eat') {
      if (S.get().hunger >= 95) { fiki.setExpression('happy'); say(pick('full')); return settle(t, 800); }
      S.care();
      await fiki.eatHeld();
      settle(t, 600);
    } else if (what === 'play') {
      S.change({ happiness: 4 }); S.care();
      fiki.setExpression('playing'); sfx.giggle();
      say(TOY_LINES[info.id] || pick('play'), 1600);
      await fiki.playHeld();
    } else if (what === 'drop') {
      say(tx('Deixei aqui!', 'Left it here!', '¡Lo dejo aquí!'), 1200);
      await fiki.dropHeld();
      settle(t, 300);
    }
  }

  function storeToys() {
    ui.closeSheets();
    if (offline) return;
    begin();
    say(tx('Vou guardar tudo!', "I'll put it all away!", '¡Voy a guardarlo todo!'), 1500);
    fiki.storeAll?.();
  }

  // v5.2: sem bateria o Fiki desliga; volta só depois da recarga completa
  function setOffline(on) {
    offline = on;
    begin();
    if (on) {
      clearMission();
      clearTimeout(bubbleTimer); ui.bubble.classList.remove('show');
      ui.closeSheets();
    }
  }
  async function revive() {
    const t = begin();
    sfx.wake();
    fiki.setExpression('victory');
    say(tx('Voltei! Bateria cheia!', "I'm back! Battery full!", '¡Volví! ¡Batería llena!'), 2200);
    await fiki.play('wake');
    if (t === token) await fiki.play('hop');
    settle(t, 300);
  }

  return {
    playToy,
    heldAction,
    storeToys,
    setOffline,
    revive,
    isOffline: () => offline,
    actions: { eat: openFood, play, pet: () => pet(), rest, talk, idea },
    eatFood: eat,
    pet,
    hello,
    reset,
    refreshSuggestions,
    isResting: () => resting,
    say,
  };
}
