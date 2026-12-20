# Fiki no Blender

`fiki_build.py` monta o Fiki inteiro por código no Blender 5.x: malhas, materiais com os nomes do briefing e um esqueleto com os mesmos nomes de junta do Fiki web.
Pasta de trabalho no PC do Kim: `Documents\Fiki3D` (refs, renders, export, fiki.blend).

## Rodar
Abra o Blender → aba Scripting → abra `fiki_build.py` → Run Script.

Ou, pelo MCP: `exec(open(caminho).read(), {"__name__": "fiki_build"})`.

Depois, para exportar o GLB: `export_glb(caminho)`.

## Estado (19/12/2026)
- v1 do blockout: 42 peças, cerca de 46k triângulos, GLB de 890 KB sem compressão (`assets/models/fiki-blockout.glb`).
- Turnaround: `references/blender/turnaround-v1.jpg`.
- Próximo:
  - visor menos saliente no perfil;
  - mangas e mãos refinadas;
  - clipes de animação no NLA;
  - compressão meshopt;
  - trocar as primitivas do Fiki web pelas malhas do GLB (mantendo o NPC procedural).
