// Conversa por roteiro fechado. Sem campo de texto, sem LLM.
// Cada nó: fala do Fiki + 2–3 respostas. Cada resposta: reação (expressão/gesto/fala) e próximo nó ou fim.
// Textos em PT/EN/ES: tx('português', 'english', 'español'), escolhido pelo idioma do aparelho.
import { tx } from './i18n.js';

export const DIALOGUE = {
  oi: {
    line: tx('Oi! Eu sou o Fiki. E você?', "Hi! I'm Fiki. And you?", '¡Hola! Soy Fiki. ¿Y tú?'),
    choices: [
      { label: tx('Oi, Fiki!', 'Hi, Fiki!', '¡Hola, Fiki!'), react: { expr: 'victory', move: 'hop', say: tx('Que bom te ver!', 'So good to see you!', '¡Qué alegría verte!'), sfx: 'giggle', happiness: 6 }, next: 'cor' },
      { label: tx('Tchau!', 'Bye!', '¡Adiós!'), react: { expr: 'happy', move: 'tilt', say: tx('Tchau! Volta logo.', 'Bye! Come back soon.', '¡Adiós! Vuelve pronto.'), sfx: 'blip', happiness: 3 } },
    ],
  },
  cor: {
    line: tx('Qual sua cor favorita?', "What's your favourite colour?", '¿Cuál es tu color favorito?'),
    choices: [
      { label: tx('Roxo', 'Purple', 'Morado'), swatch: '#7a4ae0', react: { expr: 'playing', move: 'hop', say: tx('Roxo! Igual meu moletom!', 'Purple! Just like my hoodie!', '¡Morado! ¡Como mi sudadera!'), sfx: 'giggle', happiness: 6 } },
      { label: tx('Azul', 'Blue', 'Azul'), swatch: '#33d9ec', react: { expr: 'idea', move: 'straighten', say: tx('Azul! Igual meus olhos!', 'Blue! Just like my eyes!', '¡Azul! ¡Como mis ojos!'), sfx: 'ding', happiness: 6 } },
      { label: tx('Rosa', 'Pink', 'Rosa'), swatch: '#ff5fb8', react: { expr: 'pet', move: 'pet', say: tx('Rosa! Igual minhas bochechas!', 'Pink! Just like my cheeks!', '¡Rosa! ¡Como mis mejillas!'), sfx: 'pop', happiness: 6, hearts: true } },
    ],
  },
  brincar: {
    line: tx('Vamos brincar de quê?', 'What shall we play?', '¿A qué jugamos?'),
    choices: [
      { label: tx('Pular', 'Jumping', 'Saltar'), react: { expr: 'playing', move: 'jump', say: 'Boing!', sfx: 'giggle', happiness: 8, battery: -3 } },
      { label: tx('Dançar', 'Dancing', 'Bailar'), react: { expr: 'playing', move: 'dance', say: tx('Música!', 'Music!', '¡Música!'), sfx: 'giggle', happiness: 8, battery: -3, notes: true } },
      { label: tx('Esconde-esconde', 'Hide-and-seek', 'Escondite'), react: { expr: 'sleep', move: 'tilt', say: tx('1, 2, 3… achei!', '1, 2, 3… found you!', '1, 2, 3… ¡te encontré!'), sfx: 'hm', happiness: 8, then: 'victory' } },
    ],
  },
  gosto: {
    line: tx('Sabe do que eu mais gosto?', 'Do you know what I like best?', '¿Sabes qué es lo que más me gusta?'),
    choices: [
      { label: tx('Do quê?', 'What?', '¿Qué?'), react: { expr: 'idea', move: 'straighten', say: tx('De ajudar! Me mostra onde travou.', 'Helping! Show me where you got stuck.', '¡Ayudar! Enséñame dónde te atascaste.'), sfx: 'ding', happiness: 5 } },
      { label: tx('De comer!', 'Eating!', '¡Comer!'), react: { expr: 'eating', move: 'chew', say: tx('Hmm… lanchinho!', 'Mmm… snack time!', 'Mmm… ¡meriendita!'), sfx: 'chew', happiness: 5 } },
    ],
  },
  fome: {
    line: tx('Tá com fome também?', 'Are you hungry too?', '¿Tú también tienes hambre?'),
    choices: [
      { label: tx('Sim!', 'Yes!', '¡Sí!'), react: { expr: 'eating', move: 'hop', say: tx('Vamos comer juntos!', "Let's eat together!", '¡Vamos a comer juntos!'), sfx: 'giggle', openFood: true } },
      { label: tx('Não', 'No', 'No'), react: { expr: 'happy', move: 'tilt', say: tx('Ok! Tô de olho no lanche.', "Okay! I'm keeping an eye on the snacks.", '¡Vale! Yo vigilo la merienda.'), sfx: 'blip', happiness: 3 } },
    ],
  },
  bug: {
    line: tx('Quer saber um segredo?', 'Want to know a secret?', '¿Quieres saber un secreto?'),
    choices: [
      { label: tx('Quero!', 'Yes!', '¡Sí!'), react: { expr: 'curious', move: 'tilt', say: tx('Eu converso com computadores. Psiu!', 'I talk to computers. Shh!', 'Hablo con los ordenadores. ¡Shh!'), sfx: 'hm', happiness: 5 } },
      { label: tx('Agora não', 'Not now', 'Ahora no'), react: { expr: 'happy', move: 'pet', say: tx('Tudo bem! Fica pra depois.', 'Okay! Maybe later.', '¡Vale! Para luego.'), sfx: 'blip', happiness: 2 } },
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
export const LINES = tx({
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
}, {
  hello: ["Hi! I'm Fiki.", 'Hi! So good to see you!', "I'm back! I missed you."],
  pet: ['Cuddle received. Thank you!', 'Hehe, that tickles!', 'That feels nice!'],
  eat: ['Mmm, yummy!', 'Nom nom!', 'Delicious!'],
  full: ["I'm full! Play with me?", 'Happy tummy!'],
  play: ['Again!', 'Wheee!', 'Look at me!'],
  sleepy: ['Battery low. Nap time?', "I'm sleepy…"],
  hungry: ['My tummy is calling.', 'Mmm… snack?'],
  rest: ['Recharging…'],
  wake: ["I'm back!", 'Battery full!'],
  idea: ['I had an idea!'],
  idle: ['Hmm… curious.', 'What is that?', "I'm here!"],
}, {
  hello: ['¡Hola! Soy Fiki.', '¡Hola! ¡Qué alegría verte!', '¡Volví! Te eché de menos.'],
  pet: ['Mimo recibido. ¡Gracias!', 'Jiji, ¡cosquillas!', '¡Qué gustito!'],
  eat: ['Mmm, ¡rico!', '¡Ñam ñam!', '¡Delicioso!'],
  full: ['¡Estoy llenito! ¿Juegas conmigo?', '¡Barriga feliz!'],
  play: ['¡Otra vez!', '¡Yupi!', '¡Mírame!'],
  sleepy: ['Batería bajita. ¿Descansamos?', 'Tengo sueñito…'],
  hungry: ['Mi barriguita me llama.', 'Mmm… ¿meriendita?'],
  rest: ['Recargando…'],
  wake: ['¡Volví!', '¡Batería llena!'],
  idea: ['¡Tuve una idea!'],
  idle: ['Mmm… curioso.', '¿Qué es eso?', '¡Aquí estoy!'],
});
export const pick = (key) => {
  const arr = LINES[key] || LINES.idle;
  return arr[Math.floor(Math.random() * arr.length)];
};
