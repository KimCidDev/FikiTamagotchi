# Tamagotchi do Fiki

Fiki (FÍ-ki), o robozinho da Femik, num bichinho virtual mobile-first para crianças de 3 a 8 anos.
Brinde de marca: sem anúncios, sem compras, sem login, sem coleta de dados, sem rastreamento e sem nenhuma requisição a terceiros.

## Rodar
Não tem build: são ES modules puros.
```
python3 -m http.server 8000   # ou qualquer servidor estático
# abrir http://localhost:8000
```
Para o GitHub Pages, publique a raiz do branch `main`.

## v5.6 — três idiomas (atual)

- O jogo fala inglês, português e espanhol, com a mesma regra do site femik.ca: **inglês é o padrão**, e português ou espanhol só quando o aparelho (celular, tablet, computador) está nesse idioma. Não há escolha por link nem botão.
- Tudo traduzido: página inicial, menus, avisos, falas do Fiki, conversa, brinquedos, comidas, curiosidades do telescópio e as 50 perguntas do quiz.
- Inglês do Canadá (colour, favourite) e espanhol da Espanha (ordenador, móvil, zumo), como os mercados de cada idioma da Femik.
- Onde fica:
  - `src/i18n.js`: detecção do idioma, `tx('pt', 'en', 'es')` para textos no código, `t('chave')` e `data-i18n*` para o HTML;
  - `src/quiz-i18n.js`: quiz em EN e ES, na mesma ordem do português.
- O HTML vem em inglês (padrão) e o JavaScript troca para PT/ES antes de a página inicial aparecer.

## v5.5 — capa animada, ícone de app e domínio

- Endereço: https://fiki.femik.ca (GitHub Pages com domínio próprio, arquivo `CNAME`).
- Ícone de app: ao "Adicionar à Tela de Início" (iPhone/Android) aparece o rosto do Fiki com o nome "The Fiki", no lugar do F genérico (`assets/icons/`, `manifest.webmanifest`; gerados por `tools/icon/make_icons.py`).
- Capa animada: o Fiki acena na página inicial. Vídeo gerado no Canva sobre fundo verde (referências em `references/canva/`), recortado por `tools/cover/key_video.py` num MP4/WebM "alfa empilhado" (cor em cima, alfa embaixo) e desenhado num canvas WebGL (`src/ui/coverVideo.js`).
  - A imagem parada vira o 1º quadro do vídeo (`assets/video/fiki-wave-poster.webp`) e o canvas entra por cima no mesmo quadro: sem corte. O loop funde os últimos 0,4 s com o começo.
  - Sem animação para quem pede menos movimento no sistema, em economia de dados, sem WebGL ou se o vídeo falhar: fica a capa original. O vídeo pausa com a aba em segundo plano e é descarregado ao tocar em Jogar.
  - ~640 KB (MP4) / ~760 KB (WebM), carregados durante o logo, sem atrasar o jogo.
- Botão "Conheça a Femik" na página inicial e no "Sobre" (link discreto para adultos, sem parâmetros de rastreamento). Página inicial adaptável a qualquer altura de tela.

## v5.4 — comida e brinquedos independentes

- Escolher uma comida: a geladeira prepara sozinha e a comida aparece no chão, mesmo que o Fiki esteja fazendo outra coisa. Se a criança não fizer mais nada até ficar pronta, o Fiki busca e SEGURA, sem comer sozinho.
- O mesmo vale para os brinquedos: o baú solta o brinquedo e, se ninguém fizer mais nada, o Fiki pega e segura. Tocar num brinquedo ou numa comida no chão também faz ele pegar.
- Com algo na mão, um balão com o ícone do item acompanha o Fiki. Tocar no balão mostra as opções:
  - comida: Comer / Soltar;
  - resto: Jogar fora / Soltar;
  - brinquedo: Brincar / Soltar.
- Vassoura em cima da lixeira: a vassoura guarda os brinquedos no baú; a lixeira só joga fora as comidas do chão.

## v5.3 — revisão final da versão

- **Corpo:**
  - alças da mochila nas laterais do tronco;
  - ombro dentro do corpo, sob a alça, sem a manga aberta aparecendo;
  - cotovelo com articulação visível.
- **Movimentos revistos nos vídeos:** os gestos vêm do cotovelo.
  - aceno: antebraço em pé, a mão balança;
  - ideia: dedo ao lado da cabeça;
  - apontar, apresentar, vitória com punhos para cima, abraço;
  - relógio na frente do visor;
  - braços colados ao andar.
- **Cenário:**
  - grama nova, com lâminas em tons variados e vento;
  - a grama amassa sob os pés, e cada passo deixa uma marca que volta em ~1 s;
  - mar com ondulações e brilho;
  - maré que sobe e desce sobre uma faixa de areia, com espuma;
  - +5 árvores e 4 arbustos com flores.
- **Câmera:** pinça ou rolagem do mouse afasta (o mais perto é a escala normal). Arrastar no mar gira em volta da ilha; na ilha, o toque continua sendo para interagir.
- **Baú (Brincar ou tocar no baú):**
  - bola;
  - ukulele: música e dança;
  - bolhas de sabão;
  - pião: gira, e o Fiki torce;
  - telescópio: curiosidades do espaço;
  - regador: nasce uma flor.

  Brinquedos parados fora do baú contam como bagunça. "Guardar tudo" e a lixeira mandam o Fiki guardar.
- **Quiz do Fiki (Conversar):** 50 perguntas de 3 opções sobre animais, espaço, Terra, comidas do Brasil, Espanha e Canadá, tecnologia e história da tecnologia, em rodadas de 5.
  - Errou: marca e pede para tentar de novo.
  - Errou duas vezes: mostra a certa com uma explicação curta.
  - Acertou: festa.

## v5.2 — proporções, bateria e status

- Fiki mais baixo e encorpado: cabeça encostada na gola, pernas mais curtas, tronco mais largo, ombros sob as alças largas da mochila (ajuste em `adjustProportions`, em `src/fiki/fikiRig.js`; falta levar ao script do Blender).
- Olhos felizes um pouco menores.
- Ambiente como no The Sims: cada objeto parado no chão sem uso (restos, comida esquecida há mais de 45 s, bola fora do baú sem brincar há 1 min) tira 4 pontos por minuto.
- Celular: os status viram insígnias com a cor do estado (muito bom 75–100, ok 50–74, cuidado 25–49, crítico 0–24). Tocar mostra a barra em destaque.
- Bateria em zero: o visor apaga, o Fiki para com a cabeça pendendo e o menu vira o aviso "Recarregar bateria". A recarga vai a 100% em 4 s e ele volta.

## v5 — Fiki do Blender

- Modelo novo do Blender (`assets/models/fiki.glb`, 1,2 MB, ~57 mil triângulos), gerado por `tools/blender/fiki_build.py`.
- Visor em feijão (topo convexo, base com leve curva para dentro), menor e com casco claro em volta; aparece de perfil.
- Cabelo em meia-lua: raiz fina à direita, engrossa ~2,5x, ponta arredondada caindo à esquerda; degradê azul-claro → lavanda → violeta-rosado.
- Fones em casca convexa que acompanha a cabeça, prato preto maior e logo maior.
- Esqueleto do jogo com as proporções do Blender: pescoço mais alto, cotovelos (antebraços) e relógio no antebraço.
- Rosto animado desenhado direto na malha do visor.

## v4 — identidade Femik
- **Loading igual ao do site femik.ca:** logo F em 3D girando, com a barra em degradê (portado de `femik-site/js/logo3d.js`) → **página inicial "The Fiki"** → **Jogar** → jogo. O 3D carrega por trás enquanto a criança vê a página inicial.
- **Interface no estilo do site:** vidro escuro, botões em pílula com degradê violeta→ciano, Sora + Manrope (incluídas no repositório, sem Google Fonts), logos oficiais da Femik.
- **Ações:** dock compacta (uma linha no desktop); bandeja de comida em modal compacto e centralizado.
- **Barras 1,5× mais rápidas** que na v3: bateria 12/h, fome 15/h, carinho 9/h, ambiente 6/h + 60/h por item fora do lugar.

## v3 — ilha viva
- **Fiki do Blender** (`assets/models/fiki-blockout.glb`) encaixado nas juntas do rig procedural: os passeios e gestos de NPC continuam iguais.
- **Céu com o degradê Femik:** modo claro = **amanhecer** (rosa → lilás → ciano); modo escuro = **anoitecer** (roxo profundo com brilho magenta). O app começa pelo tema do aparelho, e o botão sol/lua alterna. No escuro, o Fiki acende um **holofote no visor** que ilumina o chão.
- **Barras caem 2× mais rápido.** Nova barra **Ambiente**: cada coisa fora do lugar (restos, bola fora do baú) faz ela cair bem mais rápido.
- **Comida digital-analógica:** Comer → bandeja com ícones 16 bits → o Fiki pede no **relógio de pulso** → **feixe Tron** até a **geladeira com visor touch**, que mostra a comida em pixel com barra de carregamento → a comida **materializa em voxels** → o Fiki busca, volta e **absorve como dados pelo visor** → sobram os **restos** no chão.
- **Baú com bola de futebol** e física simples (gravidade, quique, atrito, paredes). Tocar no baú solta a bola; tocar de novo faz o Fiki buscar e guardar. Tocar na bola, ou Brincar com a bola fora, faz ele chutar.
- **Pegar e soltar:** tocar num resto faz o Fiki pegar; tocar no chão com algo na mão faz ele levar e soltar ali.
- **Lixeira 2D:** manda os restos (ou o que ele segura) para a lixeira com um **rastro estilo Tron** em ângulos retos.
- Restos e bola são salvos no aparelho (save v2, com migração do v1).

## v2 — ilha 3D
- **Cenário 1: ilha de grama** no mar calmo, céu turquesa, neblina de profundidade, palmeiras balançando e reflexo espelhado na água. À noite (quando o Fiki descansa), o céu vai para o crepúsculo lilás e aparecem estrelas.
- **Fiki 3D montado por código** (`src/fiki/fikiRig.js`) nas proporções das vistas dos vídeos. É um blockout vivo, que vai ser trocado pelo GLB do Blender mantendo os nomes das juntas.
- **Comportamento de NPC:** passeia pela ilha, olha em volta, acena, encara a câmera, senta embaixo da palmeira quando está com sono. O olhar chega antes do corpo, e a aleta balança com mola.
- **Tocar no chão** faz o Fiki ir até lá; **tocar no Fiki** é carinho.
- **Os botões interrompem o passeio:** o Fiki vira para a criança e faz o gesto (comer com a mão na boca, pular, girar, dançar, ideia com o braço para cima, bocejar, dormir sentado).
- **three.js r187 incluído no repositório** (`vendor/three`, minificado, ~190 KB gzip). Nenhuma requisição a terceiros.
- **Fallback:** o 2D aparece na hora e o 3D assume quando carrega. Sem WebGL2, com movimento reduzido ou com FPS baixo, fica no 2D. `?2d=1` força o 2D; `?3d=1` força o 3D (teste).

## O que tem na v1
- Três status (bateria, barriguinha, carinho) com drenagem lenta por hora e piso gentil para ausência longa (22). O Fiki nunca "morre".
- Seis ações: Comer (4 comidinhas), Brincar (pulo, giro, dança), Carinho (botão ou toque no Fiki), Descansar (quarto escurece e a bateria recarrega), Conversar (roteiro fechado) e Ideia (missões: achar a estrela, dançar, 3 carinhos).
- Rosto vetorial animável por cima do recorte: 11 expressões, piscar, olhar que segue o toque, boca que mexe ao falar.
- Sons sintetizados no navegador, só depois do primeiro toque. O mudo fica sempre visível e é salvo.
- `localStorage` versionado. Se o save estiver corrompido, o jogo recomeça sem erro. "Sobre" → segurar 2 s para recomeçar (para adultos).
- Respeita `prefers-reduced-motion`.
- Contrato de renderer 2D/3D (`src/fiki/contract.js`) e seletor com fallback automático.

## Estrutura
```
index.html
assets/images/fiki-base.webp   recorte provisório (frame g2 t=3,1 s)
src/main.js        liga a interface
src/actions.js     loop de cuidado, missões, conversa
src/state.js       status, drenagem, humor
src/storage.js     save versionado
src/audio.js       sons Web Audio
src/dialogue.js    roteiro e falas
src/fx.js          partículas
src/room.js        cenário SVG
src/icons.js       ícones SVG próprios
src/fiki/          contract, fiki2d, fiki3d (stub), expressions, selector
references/        frames e folhas de contato dos vídeos
docs/              auditoria de referências, pipeline 3D, testes com Eric e Theo
```

## Limites conhecidos da v1
- O recorte do Fiki é provisório: a borda da aleta é irregular e o fone esquerdo tem a borda reta (tocava o limite do frame). Trocar quando houver um recorte limpo ou o GLB.
- Os braços não se mexem no 2D: a ideia usa uma lâmpada em vez do dedo para cima.
- A resolução do recorte (528×971) fica um pouco macia em telas de 3×.
