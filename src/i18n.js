// Idioma do jogo: mesma regra do site femik.ca.
// Inglês é o padrão; português ou espanhol só quando o aparelho (celular, tablet, computador)
// estiver nesse idioma. Não há escolha por link nem botão: vale o idioma do aparelho.

function detect() {
  const l = String(navigator.language || 'en').toLowerCase();
  if (l.startsWith('pt')) return 'pt';
  if (l.startsWith('es')) return 'es';
  return 'en';
}

export const LANG = detect();
const HTML_LANG = { en: 'en', pt: 'pt-BR', es: 'es' };

// Texto inline: tx('português', 'english', 'español'). Serve para string, array ou objeto.
export const tx = (pt, en, es) => (LANG === 'pt' ? pt : LANG === 'es' ? es : en);

// Textos da página (data-i18n="chave" no HTML) e da interface.
const STR = {
  'meta.description': ['Fiki, o robozinho da Femik. Um bichinho virtual para cuidar.', "Fiki, Femik's little robot. A virtual pet to look after.", 'Fiki, el robotito de Femik. Una mascota virtual para cuidar.'],
  'home.logoAria': ['Femik (abre o site)', 'Femik (opens the website)', 'Femik (abre el sitio web)'],
  'home.eyebrow': ['Brinquedo digital da Femik', 'A digital toy by Femik', 'Juguete digital de Femik'],
  'home.lead': [
    'Cuide do robozinho da Femik: dê comida, brinque, faça carinho e deixe a ilha arrumadinha.',
    "Look after Femik's little robot: feed him, play, give him cuddles and keep the island tidy.",
    'Cuida del robotito de Femik: dale de comer, juega, hazle mimos y deja la isla ordenadita.',
  ],
  'home.play': ['Jogar', 'Play', 'Jugar'],
  'home.meet': ['Conheça a Femik', 'Meet Femik', 'Conoce Femik'],
  'home.chip1': ['Sem anúncios', 'No ads', 'Sin anuncios'],
  'home.chip2': ['Sem cadastro', 'No sign-up', 'Sin registro'],
  'home.chip3': ['De 3 a 8 anos', 'Ages 3 to 8', 'De 3 a 8 años'],
  'home.coverAlt': ['Fiki, o robozinho da Femik, acenando', "Fiki, Femik's little robot, waving", 'Fiki, el robotito de Femik, saludando'],
  'top.about': ['Sobre o Fiki', 'About Fiki', 'Sobre Fiki'],
  'top.themeDark': ['Anoitecer (tocar para amanhecer)', 'Dusk (tap for dawn)', 'Anochecer (toca para amanecer)'],
  'top.themeLight': ['Amanhecer (tocar para anoitecer)', 'Dawn (tap for dusk)', 'Amanecer (toca para anochecer)'],
  'top.soundOn': ['Som ligado', 'Sound on', 'Sonido activado'],
  'top.soundOff': ['Som desligado', 'Sound off', 'Sonido desactivado'],
  'status.aria': ['Como o Fiki está', 'How Fiki is doing', 'Cómo está Fiki'],
  'stat.battery': ['Bateria', 'Battery', 'Batería'],
  'stat.hunger': ['Barriguinha', 'Tummy', 'Barriguita'],
  'stat.happiness': ['Carinho', 'Cuddles', 'Cariño'],
  'stat.tidy': ['Ambiente', 'Tidy island', 'Orden'],
  'state.good': ['Muito bom', 'Great', 'Muy bien'],
  'state.ok': ['Ok', 'Okay', 'Bien'],
  'state.warn': ['Cuidado', 'Needs care', 'Cuidado'],
  'state.crit': ['Crítico', 'Critical', 'Crítico'],
  'stage.broom': ['Vassoura: guardar os brinquedos no baú', 'Broom: put the toys back in the chest', 'Escoba: guardar los juguetes en el baúl'],
  'stage.trash': ['Lixeira: jogar fora as comidas do chão', 'Bin: throw away the food on the ground', 'Papelera: tirar la comida del suelo'],
  'stage.held': ['O que fazer com o que o Fiki está segurando', 'What to do with what Fiki is holding', 'Qué hacer con lo que Fiki tiene en la mano'],
  'actions.aria': ['Cuidar do Fiki', 'Look after Fiki', 'Cuidar de Fiki'],
  'act.eat': ['Comer', 'Eat', 'Comer'],
  'act.play': ['Brincar', 'Play', 'Jugar'],
  'act.pet': ['Carinho', 'Cuddle', 'Mimos'],
  'act.rest': ['Descansar', 'Rest', 'Descansar'],
  'act.talk': ['Conversar', 'Talk', 'Hablar'],
  'act.idea': ['Ideia', 'Idea', 'Idea'],
  'power.title': ['O Fiki ficou sem energia', 'Fiki ran out of power', 'Fiki se quedó sin energía'],
  'power.text': ['A bateria dele chegou a zero e ele desligou.', 'His battery hit zero and he switched off.', 'Su batería llegó a cero y se apagó.'],
  'power.recharge': ['Recarregar bateria', 'Recharge battery', 'Recargar batería'],
  'power.charging': ['Recarregando…', 'Recharging…', 'Recargando…'],
  'sheet.food': ['O que o Fiki vai comer?', 'What will Fiki eat?', '¿Qué va a comer Fiki?'],
  'sheet.toys': ['Do que o Fiki vai brincar?', 'What will Fiki play with?', '¿Con qué va a jugar Fiki?'],
  'sheet.storeAll': ['Guardar tudo no baú', 'Put everything in the chest', 'Guardar todo en el baúl'],
  'sheet.close': ['Fechar', 'Close', 'Cerrar'],
  'toy.out': ['Na ilha', 'On the island', 'En la isla'],
  'about.title': ['Fiki, o robozinho da Femik', "Fiki, Femik's little robot", 'Fiki, el robotito de Femik'],
  'about.text': [
    'Um bichinho virtual para cuidar. Sem anúncios, sem compras, sem cadastro. Nada sai deste aparelho: o Fiki só guarda como ele está.',
    'A virtual pet to look after. No ads, no purchases, no sign-up. Nothing leaves this device: Fiki only remembers how he is doing.',
    'Una mascota virtual para cuidar. Sin anuncios, sin compras, sin registro. Nada sale de este dispositivo: Fiki solo guarda cómo está.',
  ],
  'about.maker': [
    'Quem criou o Fiki foi a Femik: a gente faz sites, sistemas e automações para empresas em crescimento.',
    'Fiki was made by Femik: we build websites, web systems and automations for growing businesses.',
    'A Fiki lo creó Femik: hacemos sitios web, sistemas y automatizaciones para empresas en crecimiento.',
  ],
  'about.siteHold': ['Adulto: segure para visitar o site', 'Grown-ups: press and hold to visit the website', 'Adultos: mantén pulsado para visitar el sitio'],
  'about.siteGo': ['Abrir femik.ca', 'Open femik.ca', 'Abrir femik.ca'],
  'about.reset': ['Segure para recomeçar o Fiki', 'Press and hold to start Fiki over', 'Mantén pulsado para empezar de nuevo'],
  'fiki.aria': ['Fiki, o robozinho. Toque para fazer carinho.', 'Fiki, the little robot. Tap to give him a cuddle.', 'Fiki, el robotito. Toca para hacerle mimos.'],
  'held.eat': ['Comer', 'Eat', 'Comer'],
  'held.drop': ['Soltar', 'Put down', 'Soltar'],
  'held.trash': ['Jogar fora', 'Throw away', 'Tirar'],
  'held.play': ['Brincar', 'Play', 'Jugar'],
  'star.aria': ['Estrela escondida', 'Hidden star', 'Estrella escondida'],
};

const IDX = { pt: 0, en: 1, es: 2 };
export function t(key) {
  const row = STR[key];
  if (!row) return key;
  return row[IDX[LANG]] ?? row[1];
}

// Aplica a língua à página: <html lang>, descrição e todos os data-i18n*.
export function applyPage(root = document) {
  document.documentElement.lang = HTML_LANG[LANG];
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  root.querySelectorAll('[data-i18n-alt]').forEach((el) => el.setAttribute('alt', t(el.dataset.i18nAlt)));
  root.querySelectorAll('[data-i18n-label]').forEach((el) => { el.dataset.label = t(el.dataset.i18nLabel); });
}
