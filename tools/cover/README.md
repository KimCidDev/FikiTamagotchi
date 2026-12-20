# Capa da tela inicial (fiki-cover.webp)

Recorte da ilustração do Fiki acenando (fundo roxo liso), feito com:

1. `matte1.py`: GrabCut com um retângulo em volta do Fiki.
2. `matte2.py`, nesta ordem:
   - limpa o reflexo do chão e guarda só o maior pedaço;
   - estima o fundo por convolução normalizada;
   - calcula o alfa da borda por projeção (I−B)/(F−B) e suaviza com filtro guiado;
   - remove o roxo do fundo que vaza na borda;
   - amplia 1,45× com alfa pré-multiplicado.

Para refazer: troque o caminho da imagem de entrada e rode os dois scripts em sequência.
