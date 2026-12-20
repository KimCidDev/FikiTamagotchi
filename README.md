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

## v2 — ilha 3D (atual)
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
