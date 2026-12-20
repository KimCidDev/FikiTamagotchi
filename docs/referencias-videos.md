# Referências em vídeo — auditoria de frames

12 vídeos recebidos em 19/12/2026 (6 gerados no Gemini, 720×1280, 10 s, e 6 "share", 8 s). Todos têm 24 fps e nenhum tem áudio.
Vídeo é referência de **movimento, timing, silhueta e expressão**, não fotogrametria: cada frame gerado por IA muda um pouco a geometria.

Os vídeos originais não estão no repositório. Ficam aqui só os frames selecionados (`references/frames/`) e as folhas de contato (`references/sheets/`).

| Código | Arquivo original | Conteúdo | Uso |
|---|---|---|---|
| v01 | gemini_…83235b11 | praia, óculos escuros, coco | pose sentada; **fora do cânone** (óculos, olhos de cifrão) |
| v02 | gemini_…3add9b6e | loja de ferragens: anda, costas, frente, triste, ideia | **principal para o mesh** |
| v03 | gemini_…3b24386c | loja à noite, aponta, termina acenando em fundo lilás | gesto de apontar; luz clara no fim |
| v04 | gemini_…a5d19dc1 | balcão, Fiki entra voando e acena | aceno sentado, timing |
| v05 | gemini_…ce4d2b96 | escritório: frustrado → ideia (dedo + lâmpada) → luz neutra | **timing do clipe `idea`** |
| v06 | gemini_…23fa3b72 | Fiki sai do celular e acena | entrada/saída; marca no fim |
| v07 | share_…817231 | cereal com leite, olhos redondos | olhos redondos; **mãos metálicas fora do cânone** |
| v08 | share_…297450 | restaurante: cansado → feliz ao receber prato | **progressão de expressão** |
| v09 | share_…311090 | banco do parque: olhos redondos → bravo → triste | olhos redondos; bravo e triste **fora do v0** |
| v10 | share_…304947 | café: cansado → risada com hambúrguer | risada (olhos grandes e boca aberta) |
| v11 | share_…255784 | foguete até a Europa | fora do escopo; frente ao pôr do sol no frame 0 |
| v12 | share_…285829 | capuz levantado, foguete | **fora do cânone** (capuz cobrindo a cabeça) |

## Vistas de construção (trilha B)

Folha: `references/sheets/construcao.jpg`

| Frame | Vista | Qualidade | Observação |
|---|---|---|---|
| g2_t3.0 (e t=3,1) | frente, corpo inteiro | ★★★ | luz neutra e simétrica. **Base do recorte 2D e vista frontal do mesh** |
| g2_t2.0 | costas 3/4 | ★★★ | nuca lisa, mochila com F e faixa ciano, capuz, encaixe da aleta |
| g2_t1.5 | 3/4 de trás andando | ★★ | volume da mochila, sola dos tênis |
| g2_t2.5 | 3/4 frente | ★★ | profundidade do visor e dos fones |
| g5_t0.2 | perfil quase lateral | ★★ | luz escura; serve para a silhueta do perfil |
| g5_t8.5 | 3/4 em luz neutra | ★★ | cor real do casco: branco-perolado com leve tom lilás |
| s11_t0.0 | frente ao pôr do sol | ★ | luz quente demais para cor; serve para proporção |

## Biblioteca de expressões

Folha: `references/sheets/expressoes.jpg`

| Frame | Expressão | No v0? |
|---|---|---|
| s08_t7.9, s07_t1.5 | arcos felizes ∩ e sorriso | sim (`happy`, `pet`, `victory`) |
| s09_t0.5, s07_t0.5 | olhos redondos | sim (`curious`, `wake`) |
| s10_t7.9 | risada: olhos grandes e boca aberta | sim, adaptada (`playing`) |
| s08_t0.2 | meia-pálpebra | sim (`sleepy`) |
| s09_t6.5 | fechados | sim, sem tristeza (`sleep`) |
| s08_t1.0, s10_t0.5 | cansado | não. Lê como tristeza; o v0 usa `sleepy` |
| s09_t3.0 | bravo | não. Não combina com a regra de não punir |
| g2_t3.7, g5_t2.7 | triste com lágrima | não. Mesma razão |

## Cânone confirmado pelos vídeos

- **Casco:** branco-perolado com leve tom lilás. Em luz neutra não é lilás-claro.
- **Aleta:** presente em todos os vídeos. Gota curvada com degradê roxo → ciano e haste do lado direito.
- **Mochila:** tem o símbolo F e uma faixa ciano.
- **Moletom:** tem capuz atrás.
- **Pernas e mãos:** brancas; mãos em luva de 4 dedos.
- **Tênis:** roxo e branco com faixa ciano luminosa.
- **Olhos:** além dos arcos, existem olhos redondos. Isso resolve a dúvida do "olho aberto".

## Pendências de cânone

- Formato exato do F nos fones (varia entre frames). Usar o vetor oficial.
- Mãos metálicas (v07) e capuz levantado (v12): tratar como fora do cânone.
