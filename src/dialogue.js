// Conversa por roteiro fechado. Sem campo de texto, sem LLM.
// Cada nó: fala do Fiki + 2–3 respostas. Cada resposta: reação (expressão/gesto/fala) e próximo nó ou fim.
export const DIALOGUE = {
  oi: {
    line: 'Oi! Eu sou o Fiki. E você?',
    choices: [
      { label: 'Oi, Fiki!', react: { expr: 'victory', move: 'hop', say: 'Que bom te ver!', sfx: 'giggle', happiness: 6 }, next: 'cor' },
      { label: 'Tchau!', react: { expr: 'happy', move: 'tilt', say: 'Tchau! Volta logo.', sfx: 'blip', happiness: 3 } },
    ],
  },
  cor: {
    line: 'Qual sua cor favorita?',
    choices: [
      { label: 'Roxo', swatch: '#7a4ae0', react: { expr: 'playing', move: 'hop', say: 'Roxo! Igual meu moletom!', sfx: 'giggle', happiness: 6 } },
      { label: 'Azul', swatch: '#33d9ec', react: { expr: 'idea', move: 'straighten', say: 'Azul! Igual meus olhos!', sfx: 'ding', happiness: 6 } },
      { label: 'Rosa', swatch: '#ff5fb8', react: { expr: 'pet', move: 'pet', say: 'Rosa! Igual minhas bochechas!', sfx: 'pop', happiness: 6, hearts: true } },
    ],
  },
  brincar: {
    line: 'Vamos brincar de quê?',
    choices: [
      { label: 'Pular', react: { expr: 'playing', move: 'jump', say: 'Boing!', sfx: 'giggle', happiness: 8, battery: -3 } },
      { label: 'Dançar', react: { expr: 'playing', move: 'dance', say: 'Música!', sfx: 'giggle', happiness: 8, battery: -3, notes: true } },
      { label: 'Esconde-esconde', react: { expr: 'sleep', move: 'tilt', say: '1, 2, 3… achei!', sfx: 'hm', happiness: 8, then: 'victory' } },
    ],
  },
  gosto: {
    line: 'Sabe do que eu mais gosto?',
    choices: [
      { label: 'Do quê?', react: { expr: 'idea', move: 'straighten', say: 'De ajudar! Me mostra onde travou.', sfx: 'ding', happiness: 5 } },
      { label: 'De comer!', react: { expr: 'eating', move: 'chew', say: 'Hmm… lanchinho!', sfx: 'chew', happiness: 5 } },
    ],
  },
  fome: {
    line: 'Tá com fome também?',
    choices: [
      { label: 'Sim!', react: { expr: 'eating', move: 'hop', say: 'Vamos comer juntos!', sfx: 'giggle', openFood: true } },
      { label: 'Não', react: { expr: 'happy', move: 'tilt', say: 'Ok! Tô de olho no lanche.', sfx: 'blip', happiness: 3 } },
    ],
  },
  bug: {
    line: 'Quer saber um segredo?',
    choices: [
      { label: 'Quero!', react: { expr: 'curious', move: 'tilt', say: 'Eu converso com computadores. Psiu!', sfx: 'hm', happiness: 5 } },
      { label: 'Agora não', react: { expr: 'happy', move: 'pet', say: 'Tudo bem! Fica pra depois.', sfx: 'blip', happiness: 2 } },
    ],
  },
};

const STARTS = ['oi', 'brincar', 'gosto', 'fome', 'bug', 'cor'];
let last = null;
export function pickStart({ hungry = false } = {}) {
  if (hungry) return 'fome';
  let id;
  do { id = STARTS[Math.floor(Math.random() * STARTS.length)]; } while (id === last && STARTS.length > 1);
  last = id;
  return id;
}

// Falas soltas por situação, com variações pequenas (criança gosta de repetição com graça).
export const LINES = {
  hello: ['Oi! Eu sou o Fiki.', 'Oi! Que bom te ver!', 'Voltei! Senti saudade.'],
  pet: ['Carinho recebido. Obrigado!', 'Hihi, cócegas!', 'Que gostoso!'],
  eat: ['Hmm, bom!', 'Nham nham!', 'Delícia!'],
  full: ['Tô cheinho! Brinca comigo?', 'Barriga feliz!'],
  play: ['De novo!', 'Iupi!', 'Olha eu!'],
  sleepy: ['Bateria fraquinha. Descanso?', 'Tô com soninho…'],
  hungry: ['Barriguinha chamando.', 'Hmm… lanchinho?'],
  rest: ['Recarregando…'],
  wake: ['Voltei!', 'Bateria cheia!'],
  idea: ['Tive uma ideia!'],
  idle: ['Hmm… curioso.', 'O que é isso?', 'Tô aqui!'],
};
export const pick = (key) => {
  const arr = LINES[key] || LINES.idle;
  return arr[Math.floor(Math.random() * arr.length)];
};
