# Trilha B — pipeline 3D do Fiki

Situação em 19/12/2026: as vistas dos vídeos (frente, costas 3/4, perfil, luz neutra) **sustentam a modelagem**. A reconstrução automática direto dos vídeos não funciona, porque a geometria varia de frame para frame.

## Rota escolhida
1. **Blockout** em cima das vistas (`references/sheets/construcao.jpg`), a partir de primitivas: cabeça em superelipsoide, visor, aleta em gota, fones em disco, moletom em cápsula, mochila, pernas e tênis.
2. **Image-to-3D** em paralelo, com teste de 1 dia: entrada = frente g2_t3.1, costas g2_t2.0, 3/4 g2_t2.5 e perfil g5_t0.2. Serve só de referência de volume, se não descaracterizar o Fiki.
3. Refino no Blender: bevels generosos, peças separadas, decals para o F e as bochechas, olhos emissivos trocáveis.
4. UV em atlas único 1024, materiais `shell_lilac`, `visor_black`, `eyes_cyan_emissive`, `hoodie_purple`, `headphones_purple`, `sneakers`, `backpack`, `femik_symbol`.
5. Rig de cerca de 22 ossos (com osso na aleta) e 12 clipes, conforme o briefing.
6. GLB com Meshopt e KTX2. Integração em `src/fiki/fiki3d.js` seguindo `contract.js`.

## Orçamento
| Item | Meta | Teto |
|---|---|---|
| Triângulos | 20–35k | 60k |
| Materiais | 6–8 | 12 |
| Textura | atlas 1024 | 2048 |
| GLB | ≤1,5 MB | 3 MB |
| FPS em idle | 60 | 30 estável |

## Aprovação
Silhueta preta lado a lado com g2_t3.0; proporção cabeça/corpo a até ±5%; teste em luz neutra e fundo claro. Eric e Theo reconhecem sem explicação.

## Troca no app
`?3d=1` liga a tentativa. O seletor só troca se o GLB carregar e a média passar de 45 fps; senão fica no 2D, em silêncio.
