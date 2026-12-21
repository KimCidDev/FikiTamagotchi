// Quiz do Fiki (v5.3): 50 perguntas, 3 opções. A primeira opção é sempre a certa (embaralhadas na tela).
// Regras: errou → "tenta de novo"; errou duas vezes → o Fiki explica a certa em uma frase; acertou → festa.
// Roteiro fechado: nada de texto livre e nada coletado.
// Inglês e espanhol em quiz-i18n.js, na mesma ordem; vale o idioma do aparelho (i18n.js).
import { LANG } from './i18n.js';
import { CATS_EN, CATS_ES, QUIZ_EN, QUIZ_ES, RIGHT_EN, WRONG_EN, RIGHT_ES, WRONG_ES } from './quiz-i18n.js';
const CATS_PT = {
  animais: 'Animais', espaco: 'Espaço', terra: 'Natureza da Terra', brasil: 'Comidas do Brasil',
  espanha: 'Comidas da Espanha', canada: 'Comidas do Canadá', tec: 'Tecnologia', hist: 'História da tecnologia',
};

const QUIZ_PT = [
  // ---------- animais ----------
  { cat: 'animais', q: 'Qual é o maior animal do mundo?', opts: ['Baleia-azul', 'Elefante', 'Girafa'], why: 'A baleia-azul é o maior animal que já existiu: é mais comprida que dois ônibus!' },
  { cat: 'animais', q: 'Que bicho dorme de cabeça para baixo?', opts: ['Morcego', 'Coruja', 'Papagaio'], why: 'O morcego dorme pendurado pelos pezinhos, de ponta-cabeça.' },
  { cat: 'animais', q: 'Quantas pernas tem uma aranha?', opts: ['8', '6', '10'], why: 'A aranha tem 8 pernas. Os insetos, como a formiga, têm 6.' },
  { cat: 'animais', q: 'Quantos braços tem um polvo?', opts: ['8', '4', '2'], why: 'O polvo tem 8 braços… e 3 corações!' },
  { cat: 'animais', q: 'Qual destes vive no mar e respira ar, como a gente?', opts: ['Golfinho', 'Tubarão', 'Peixe-palhaço'], why: 'O golfinho é mamífero: sobe até a superfície para respirar.' },
  { cat: 'animais', q: 'O que o camelo guarda na corcova?', opts: ['Gordura', 'Água', 'Lanchinho de viagem'], why: 'A corcova guarda gordura, que vira energia nos dias sem comida.' },
  { cat: 'animais', q: 'Qual é o bicho mais rápido correndo em terra?', opts: ['Guepardo', 'Cavalo', 'Tartaruga de patins'], why: 'O guepardo passa de 100 km/h numa corrida curtinha!' },
  { cat: 'animais', q: 'Que animal muda de cor?', opts: ['Camaleão', 'Coelho', 'Pato'], why: 'O camaleão muda de cor conforme a luz, o calor e até o humor.' },
  { cat: 'animais', q: 'A preguiça é famosa por ser…', opts: ['Muito lenta', 'Muito barulhenta', 'Campeã de corrida'], why: 'A preguiça é tão lentinha que crescem algas no pelo dela!' },
  // ---------- espaço ----------
  { cat: 'espaco', q: 'Em que planeta a gente mora?', opts: ['Terra', 'Marte', 'Júpiter'], why: 'A gente mora na Terra, o planeta azul.' },
  { cat: 'espaco', q: 'Qual é o maior planeta do Sistema Solar?', opts: ['Júpiter', 'Terra', 'Mercúrio'], why: 'Júpiter é tão grande que caberiam mais de mil Terras dentro dele.' },
  { cat: 'espaco', q: 'O Sol é…', opts: ['Uma estrela', 'Um planeta', 'Uma lâmpada gigante'], why: 'O Sol é uma estrela: a mais pertinho da gente.' },
  { cat: 'espaco', q: 'Qual planeta tem anéis bem famosos?', opts: ['Saturno', 'Vênus', 'Marte'], why: 'Os anéis de Saturno são feitos de gelo e pedrinhas.' },
  { cat: 'espaco', q: 'Quem foi a primeira pessoa a pisar na Lua?', opts: ['Neil Armstrong', 'Santos Dumont', 'Papai Noel'], why: 'Neil Armstrong pisou na Lua em 1969.' },
  { cat: 'espaco', q: 'Qual é o planeta vermelho?', opts: ['Marte', 'Netuno', 'Saturno'], why: 'Marte é vermelho por causa de uma poeira cor de ferrugem.' },
  { cat: 'espaco', q: 'Quantos planetas tem o Sistema Solar?', opts: ['8', '3', '20'], why: 'São 8: Mercúrio, Vênus, Terra, Marte, Júpiter, Saturno, Urano e Netuno.' },
  { cat: 'espaco', q: 'Fora da nave, como o astronauta respira?', opts: ['Com o ar do traje espacial', 'Com um canudinho', 'Prendendo a respiração'], why: 'O traje espacial leva ar para o astronauta respirar no espaço.' },
  // ---------- natureza da Terra ----------
  { cat: 'terra', q: 'Qual é o maior oceano do mundo?', opts: ['Pacífico', 'Atlântico', 'Índico'], why: 'O Pacífico é o maior oceano: maior que todos os continentes juntos!' },
  { cat: 'terra', q: 'De onde vem a água da chuva?', opts: ['Das nuvens', 'Das árvores', 'De uma torneira no céu'], why: 'A água sobe como vapor, vira nuvem e cai de volta como chuva.' },
  { cat: 'terra', q: 'O que sai de um vulcão em erupção?', opts: ['Lava', 'Chocolate quente', 'Suco de laranja'], why: 'Sai lava: pedra derretida, muito quente!' },
  { cat: 'terra', q: 'Qual é a maior floresta tropical do mundo?', opts: ['Amazônia', 'Floresta de Algodão-doce', 'Bosque do Lobo Mau'], why: 'A Amazônia é a maior floresta tropical do mundo, e boa parte fica no Brasil.' },
  { cat: 'terra', q: 'Qual é a montanha mais alta do mundo?', opts: ['Everest', 'Pão de Açúcar', 'Morro do Brigadeiro'], why: 'O Everest tem quase 9 mil metros de altura!' },
  { cat: 'terra', q: 'Do que uma planta precisa para crescer?', opts: ['Água, luz e ar', 'Só refrigerante', 'Só televisão'], why: 'A planta precisa de água, luz do sol e ar para fazer o próprio alimento.' },
  { cat: 'terra', q: 'Qual rio tem mais água no mundo?', opts: ['Amazonas', 'Rio da Pia', 'Rio Sena'], why: 'O Rio Amazonas leva mais água do que qualquer outro rio.' },
  { cat: 'terra', q: 'Quando aparece o arco-íris?', opts: ['Quando o sol brilha nas gotas de chuva', 'Quando a Lua espirra', 'Quando alguém pinta o céu'], why: 'A luz do sol passa pelas gotinhas de chuva e se separa em cores.' },
  // ---------- comidas do Brasil ----------
  { cat: 'brasil', q: 'O brigadeiro é feito principalmente de…', opts: ['Leite condensado e chocolate', 'Feijão e arroz', 'Peixe e alface'], why: 'Brigadeiro leva leite condensado, chocolate e manteiga. Hmm!' },
  { cat: 'brasil', q: 'O pão de queijo é uma delícia famosa de qual estado?', opts: ['Minas Gerais', 'Amazonas', 'Rio Grande do Sul'], why: 'O pão de queijo é o orgulho de Minas Gerais.' },
  { cat: 'brasil', q: 'A feijoada é feita com…', opts: ['Feijão preto e carnes', 'Morango e chantili', 'Macarrão e ketchup'], why: 'Feijoada leva feijão preto e vários tipos de carne.' },
  { cat: 'brasil', q: 'A tapioca é feita com…', opts: ['Mandioca', 'Arroz', 'Areia da praia'], why: 'A tapioca é feita com a goma da mandioca.' },
  { cat: 'brasil', q: 'O açaí nasce em…', opts: ['Uma palmeira', 'Um pé de alface', 'Uma árvore de Natal'], why: 'O açaí é o fruto de uma palmeira da Amazônia.' },
  // ---------- comidas da Espanha ----------
  { cat: 'espanha', q: 'A paella é um prato famoso de qual país?', opts: ['Espanha', 'Japão', 'Canadá'], why: 'A paella é da Espanha, da região de Valência: arroz numa panela bem larga.' },
  { cat: 'espanha', q: 'Na Espanha, os churros são famosos com…', opts: ['Chocolate quente para mergulhar', 'Ketchup', 'Sopa de legumes'], why: 'Lá se come churro mergulhado num chocolate quente bem grosso.' },
  { cat: 'espanha', q: 'O gazpacho é uma sopa espanhola que se toma…', opts: ['Gelada', 'Fervendo', 'Em forma de picolé'], why: 'O gazpacho é uma sopa fria de tomate, ótima no verão.' },
  { cat: 'espanha', q: 'A tortilla espanhola é feita com…', opts: ['Ovo e batata', 'Milho e feijão', 'Banana e chocolate'], why: 'A tortilla espanhola é uma omelete gordinha de ovo com batata.' },
  // ---------- comidas do Canadá ----------
  { cat: 'canada', q: 'O xarope de bordo (maple) do Canadá vem de…', opts: ['Uma árvore', 'Uma abelha', 'Uma vaca'], why: 'Vem da seiva da árvore de bordo, a mesma folha da bandeira do Canadá.' },
  { cat: 'canada', q: 'A poutine, do Canadá, é batata frita com…', opts: ['Queijo e molho', 'Sorvete e banana', 'Gelatina'], why: 'Poutine é batata frita com pedacinhos de queijo e um molho quentinho.' },
  { cat: 'canada', q: 'Qual folha aparece na bandeira do Canadá?', opts: ['Folha de bordo', 'Folha de bananeira', 'Folha de alface'], why: 'É a folha de bordo, a árvore que dá o xarope maple.' },
  { cat: 'canada', q: 'No Canadá, xarope quente jogado na neve vira…', opts: ['Um docinho puxa-puxa', 'Um boneco de neve', 'Uma pedra de gelo salgada'], why: 'O xarope esfria na neve e vira um pirulito puxa-puxa!' },
  // ---------- tecnologia ----------
  { cat: 'tec', q: 'Qual peça é o "cérebro" do computador?', opts: ['Processador', 'Cadeira', 'Abajur'], why: 'O processador faz as contas e decide o que o computador faz.' },
  { cat: 'tec', q: 'Para que serve o mouse do computador?', opts: ['Mover a setinha na tela', 'Comer queijo', 'Fazer "squeak"'], why: 'O mouse mexe a setinha na tela. Ele só se chama mouse (rato) pelo formato!' },
  { cat: 'tec', q: 'O que é Wi-Fi?', opts: ['Internet sem fio', 'Um tipo de peixe', 'Um sabor de sorvete'], why: 'Wi-Fi leva a internet pelo ar, sem precisar de fio.' },
  { cat: 'tec', q: 'Um robô funciona com…', opts: ['Energia e programação', 'Só abraço', 'Suco de uva'], why: 'O robô precisa de energia e de um programa que diz o que fazer. Igual a mim!' },
  { cat: 'tec', q: 'Um aplicativo (app) é…', opts: ['Um programa no celular', 'Uma fruta', 'Um tipo de tênis'], why: 'App é um programa: jogo, mapa, música… tudo no celular.' },
  { cat: 'tec', q: 'O que é recarregar a bateria?', opts: ['Colocar energia de volta', 'Jogar a bateria fora', 'Pintar de outra cor'], why: 'Recarregar é encher a bateria de energia de novo. Eu adoro!' },
  // ---------- história da tecnologia ----------
  { cat: 'hist', q: 'Quem é chamado de "pai da aviação" no Brasil?', opts: ['Santos Dumont', 'Pelé', 'Monteiro Lobato'], why: 'Santos Dumont voou com o 14-Bis em 1906, em Paris.' },
  { cat: 'hist', q: 'Antes do celular, como as pessoas se ligavam?', opts: ['Telefone com fio', 'Telepatia', 'Pombo com celular'], why: 'Usavam o telefone com fio, inventado há uns 150 anos.' },
  { cat: 'hist', q: 'Antes da lâmpada elétrica, como se iluminava a casa?', opts: ['Velas e lampiões', 'Vaga-lumes treinados', 'Lanterna do celular'], why: 'Usavam velas e lampiões, com fogo de verdade.' },
  { cat: 'hist', q: 'Os primeiros computadores eram do tamanho de…', opts: ['Uma sala inteira', 'Uma caixa de fósforos', 'Um botão'], why: 'Os primeiros computadores enchiam uma sala inteira!' },
  { cat: 'hist', q: 'A internet chegou nas casas há mais ou menos…', opts: ['30 anos', '300 anos', '3 dias'], why: 'A internet começou a chegar nas casas uns 30 anos atrás.' },
  { cat: 'hist', q: 'A roda é uma invenção bem antiga. Ela tem uns…', opts: ['5 mil anos', '50 anos', '5 dias'], why: 'A roda foi inventada há mais de 5 mil anos!' },
];

const RIGHT_PT = ['Acertou! Você é fera!', 'Isso aí! Meu processador aplaudiu!', 'Uhul! Resposta certinha!', 'Bip bip! Correto!', 'Mandou bem demais!'];
const WRONG_PT = ['Quase! Tenta de novo.', 'Ops, essa não. Mais uma chance!', 'Hmm… meu sensor diz que não. Tenta outra!'];

const fromRows = (rows) => QUIZ_PT.map((it, i) => ({ cat: it.cat, q: rows[i][0], opts: rows[i][1], why: rows[i][2] }));
export const QUIZ = LANG === 'pt' ? QUIZ_PT : fromRows(LANG === 'es' ? QUIZ_ES : QUIZ_EN);
export const QUIZ_CATS = LANG === 'pt' ? CATS_PT : LANG === 'es' ? CATS_ES : CATS_EN;
export const QUIZ_RIGHT = LANG === 'pt' ? RIGHT_PT : LANG === 'es' ? RIGHT_ES : RIGHT_EN;
export const QUIZ_WRONG = LANG === 'pt' ? WRONG_PT : LANG === 'es' ? WRONG_ES : WRONG_EN;

// Rodadas de 5 perguntas, sem repetir até passar pelas 50 (só guarda os números, nada pessoal).
const KEY = 'fiki.quiz';
export function nextRound(n = 5) {
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { seen = []; }
  let pool = QUIZ.map((_, i) => i).filter((i) => !seen.includes(i));
  if (pool.length < n) { seen = []; pool = QUIZ.map((_, i) => i); }
  const pick = [];
  while (pick.length < n && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  try { localStorage.setItem(KEY, JSON.stringify(seen.concat(pick))); } catch { /* sem storage: tudo bem */ }
  return pick;
}
