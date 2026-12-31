# Figuras do Ático

A segunda voz do site: ilustrações no traço da cerâmica ática de figuras negras, frisos e a ânfora das áreas de atuação. A base do site é a direção Forja; isto aqui entra nas páginas internas e nas seções que pedem figura.

Todas as ilustrações foram criadas por IA (Codex, na assinatura, sem custo por imagem). O rodapé do site precisa dizer isso das ilustrações, como já diz das esculturas.

## O que está publicado

| Arquivo | Para quê |
| --- | --- |
| `_data/figuras.yml` | Chave, arquivo, largura, altura, texto alternativo e legenda de cada figura |
| `_includes/figura.html` | Uma figura: `{% include figura.html chave="atena" tinta="verniz" %}` |
| `_includes/anfora.html` | A ânfora: `{% include anfora.html cenas=site.data.atuacao titulo="Áreas de atuação" %}` |
| `assets/css/anfora.css` | Figura, frisos e ânfora. A página que usa qualquer um dos três carrega esta folha no `<head>` |
| `assets/js/anfora.js` | O vaso em WebGL e a rolagem. Quem carrega é o próprio `anfora.html`, e só em tela larga |
| `assets/img/atico/` | As máscaras (`<chave>-<largura>.webp`, duas larguras) e os frisos (`friso-*.svg`) |

Esta pasta (`design/atico/`) não é publicada: `design` está no `exclude` do `_config.yml`.

## A figura

Cada figura é um WebP preto com transparência, usado como máscara (`mask-image`). Quem pinta é o CSS, com a cor do texto:

- `tinta="verniz"`: preto sobre terracota ou sobre papel (figuras negras);
- `tinta="argila"`: terracota sobre preto (figuras vermelhas);
- sem `tinta`: a cor de quem está em volta.

Outros parâmetros: `legenda=true` (moldura com a legenda curta), `decorativa=true` (some do leitor de tela), `classe="..."`.

Uma figura por seção: `hefesto` (Ferramentas), `escriba` (Diário), `ator` (Vídeos), `atena` (Sobre), `hermes` (Contato), `assembleia` (Atuação), `leitor` (Publicações), `filosofo` (Doutorado), `temis` (Prática), `prometeu` (Ideias), `sisifo` (404). A `coruja` é avulsa. As seis cenas da ânfora: `cena-execucao`, `cena-acordo`, `cena-autuacao`, `cena-lucros`, `cena-sucessao`, `cena-reforma`.

## Os frisos

`<span class="friso"></span>` é o meandro. Variações: `friso--linguas`, `friso--raios`, `friso--ondas`, `friso--procissao`. A altura vem de `--friso-h`. Para o friso com fundo, envolver em `<span class="faixa faixa--negra">` (verniz sobre argila) ou `faixa--vermelha` (argila sobre verniz). `friso--corre` faz a procissão andar de lado com a rolagem, onde o navegador tem `animation-timeline`.

Os SVG saem de `python design/atico/frisos.py`. Meandro, línguas, raios e ondas são geometria pura; a procissão é o contorno do friso do protótipo, traçado pelo OpenCV (88 kB, 28 kB comprimido).

## A ânfora

`cenas` é uma lista em que cada item tem `titulo`, `url`, `texto` e `figura` (chave do `figuras.yml`). A primeira metade vai para o lado A do vaso, em figuras negras; o resto vai para o lado B, em figuras vermelhas. Aceita de 1 a 12 cenas.

- **Sem JavaScript, com movimento reduzido ou em tela média:** a lista das áreas em duas colunas, cada uma com a sua cena em um quadro.
- **Celular (menos de 720 px):** carrossel de arrastar, uma cena por vez, só com CSS.
- **Tela larga (900 px ou mais, 600 px de altura), com WebGL:** o quadro fica preso (`position: sticky`), o vaso gira conforme a rolagem e a área da frente abre o texto. Clicar em uma área leva a rolagem até ela.
- **Fica na lista simples** quem pede economia de dados, quem tem menos de 4 núcleos e quem perde o contexto WebGL no meio.

O `anfora.html` liga a classe `.em-cena` na hora, antes da primeira pintura, para a página não mudar de altura depois; se o vaso não montar, o módulo a tira. Na rolagem o script só lê `scrollY` (as medidas ficam guardadas e são refeitas quando a página muda de tamanho), desenha uma vez por quadro e não faz nada enquanto a seção está longe da tela. O texto das áreas fechadas continua no leitor de tela e no Tab.

Não há biblioteca: o vaso é WebGL puro (20 kB, perto de 8 kB comprimido) e a rolagem é lida direto do navegador. Se o cabeçalho do site for fixo, definir `--anfora-topo` com a altura dele. Cores e fontes trocam pelas variáveis `--atico-*` do começo do `anfora.css`; por padrão a folha usa `--serifa`, `--rotulo` e `--margem` da Forja, se existirem.

## Criar ou refazer uma figura

1. Acrescentar o pedido em `pedidos.json` (o texto-padrão abaixo e o assunto no fim) e gerar, no máximo três por vez:
   `python C:/Users/RafaelCanesso/.claude/skills/video-acido/scripts/imagem.py design/atico/pedidos.json`
   O `pedidos.json` guarda os dez pedidos já usados; para gerar só um, deixar só ele em um arquivo à parte, na mesma pasta.
2. Abrir o PNG de `mestres/` e olhar: perfil estrito, duas cores, nada de texto, margem em volta, pés inteiros. Refazer o que sair fraco.
3. Registrar a figura na tabela `FIGURAS` do `recorta.py` e rodar `python design/atico/recorta.py <chave>`. Ele tira o fundo, apara, grava as duas larguras e imprime largura e altura.
4. Copiar os números para `_data/figuras.yml`, com texto alternativo e legenda.
5. `python design/atico/demo.py` e conferir em `demo.html` nas duas tintas.

### O pedido padrão

> Attic black-figure vase painting, in exactly the same drawing style as the attached reference sheet: solid matte black silhouette figures in strict profile, with fine incised detail lines (hair, beard, drapery folds, muscles) showing in the terracotta background colour, archaic Greek style of the 6th century BC. Flat, perfectly uniform terracotta orange background (#CF5F38): no texture, no gradient, no vignette, no border, no frame, no ground line, no decorative band, no meander. Only two colours in the whole image: black and that terracotta. No text, no letters, no inscriptions, no signature, no watermark. No living person's likeness, no logo. The whole subject fully visible, feet included, with a generous empty terracotta margin on every side. Do not copy the figures of the reference, only its line and proportions. Subject: ...

Referência anexada em todo pedido: `mestres/_referencia-traco.png` (as figuras do protótipo em uma folha só). Formato conforme a figura: `quadrado 1:1`, `vertical 2:3`, `horizontal 3:2` ou `horizontal 16:9`.

Regras do assunto: cena sóbria e alusiva. Nada que sugira ganho ou vitória, nada de cornucópia nem de moeda caindo, nenhuma pessoa viva, nenhuma marca, nenhuma letra.

### De onde veio cada figura

- Geradas nesta frente, com mestre em `mestres/`: `ator` (mascara.png), `temis`, `prometeu`, `sisifo` (sisifo-2.png; a primeira, sisifo.png, tinha pedra em disco e rampa de régua e foi refeita na revisão), `filosofo`, `assembleia`, `hermes`, `escriba`, `leitor`, `cena-reforma` (oleiro.png).
- Reaproveitadas do protótipo Ático (`design/prototipos/atico/img`, já recortadas): `hefesto`, `atena` (com a corujinha colada ao lado), `coruja` e as cenas de execução, acordo, autuação, lucros e sucessão.
- Ficaram de fora o tesoureiro (moedas caindo) e a pesagem de sacos.

## Demonstração e capturas

```
python design/atico/demo.py
python -m http.server 8793 --bind 127.0.0.1          (na raiz do repositório)
http://127.0.0.1:8793/design/atico/demo.html
GPU=1 BASE=http://127.0.0.1:8793/design/atico/ SAIDA=design/atico/capturas node design/prototipos/pentelico/capturas/captura.mjs design/atico/capturas/plano.json
```

A captura 20 (teclado) sai de outro script, porque o Chrome sem janela só dispara o foco com a emulação ligada: `node design/atico/teclado.mjs http://127.0.0.1:8793/design/atico/demo.html design/atico/capturas/20-anfora-teclado-foco-na-terceira.png`. Ele aperta Tab cinco vezes e imprime, a cada vez, onde está o foco, qual área abriu e a rolagem.

`demo.html` é montada com os includes de verdade, pelo Liquid mínimo de `design/ferramentas/previa.py`. Os textos das áreas em `demo-cenas.yml` vieram do protótipo e são provisórios.
