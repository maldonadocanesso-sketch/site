# As artes do blog (visual "Museu")

Cada obra tem três recortes em `assets/img/arte/`: `nome.webp` (deitada, abertura da home e cartão de compartilhamento), `nome-ret.webp` (em pé, prancha do cabeçalho, última entrada da home e abertura da home no celular) e `nome-min.webp` (quadrada, temário da home). O nome, a legenda e o texto alternativo ficam em `_data/arte.yml`.

## Para criar uma obra nova

1. Gerar uma imagem 3:2 deitada com o pedido abaixo, usando `referencia-luz.jpg` só como referência de luz. Uma escultura por imagem, sem texto, sem marca e sem pessoa viva. Nada de copiar foto ou logotipo de terceiros.
2. Salvar como `nome.png` numa pasta e acrescentar o nome em `FOCO`, no começo de `design/museu/recortes.py`: centro x, centro y e lado da miniatura (sem isso o script para antes de gerar a miniatura). Depois rodar, na raiz do repositório: `python design/museu/recortes.py <pasta-dos-png> assets/img/arte nome` (precisa de Pillow e NumPy).
3. Incluir a obra em `_data/arte.yml` e usar `arte: nome` no post.
4. Gerar o cartão de compartilhamento: `node design/museu/cartoes.mjs slug-do-post`.

## O pedido da imagem

> Fine art photograph of an ancient Greek marble sculpture: **[a escultura, em uma frase]**. Warm ivory and honey stone, chisel marks, small cracks, patina. Dramatic chiaroscuro with a single warm golden raking light from the upper left, thin antique gold rim light on the silhouette, deep soft shadows. Absolutely plain near-black background, very subtly warm (#0d0b09), falling to the same near-black on all four edges. Horizontal 3:2 landscape composition, subject centered with dark empty space around it, whole subject visible, nothing cropped. No text, no letters, no logo, no frame, no living people, no other props. The attached picture is only a reference for light, material and background, never for the subject.
