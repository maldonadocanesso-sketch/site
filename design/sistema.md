# Sistema de desenho de rafaelcanesso.com

Escrito em 31/12/2026, na repaginação. Vale para `assets/css/main.css`, `assets/css/home.css`, os layouts e os includes.
O dono viu três protótipos e escolheu dois: a **Forja** é a base e a página inicial, e o **Ático** entra como segunda voz.

## 1. Os dois registros

| | FORJA | ÁTICO |
|---|---|---|
| Imagem | Escultura de mármore no escuro, luz de brasa | Cerâmica de figuras negras, uma cor só por figura |
| Cores | Noite `#0B0A09`, osso `#EDE8DF`, brasa `#E2581E` | Verniz `#14110F`, argila `#CF5F38`, engobe `#ECE2CE` |
| Onde | Página inicial, cabeçalho e rodapé do site, o fecho de cada artigo (a escultura com o próximo passo), a página de vídeos | Cabeçalho das páginas internas (`.cabeca`), seção de atuação com a ânfora, divisores (`friso.html`), friso de progresso sob o menu, página 404, estado vazio (`.vazio`) |
| Movimento | Luz que anda com a rolagem, linha que sobe por trás de máscara, faísca de brasa no clique | Meandro que se enche, procissão que corre de lado, vaso que gira, lasca de verniz no clique |

**Leitura longa** (artigo, texto das calculadoras, página Sobre) fica sempre em osso, com a coluna em `--coluna` (68 caracteres).

O que faz os dois parecerem um site só:

- **As mesmas três famílias de letra** em tudo: Instrument Serif nos títulos, Spectral na leitura, Sofia Sans Extra Condensed (no CSS, "Sofia Estreita") nos rótulos em caixa alta. O Ático não trouxe fonte própria.
- **A mesma margem** (`--margem`), sem coluna central estreita: o conteúdo encosta na mesma linha do menu.
- **As mesmas curvas de movimento** (`--sai` para o que chega, `--vai` para o que cobre).
- **O itálico colorido** dentro do título (`<em>`): brasa na Forja, argila funda no Ático.
- **A transição entre páginas** junta os dois: a página nova sobe como folha (Forja) e a costura entre as duas é uma linha de meandro em argila (Ático).

Regra de uso: escultura de mármore só aparece em parede escura; figura de cerâmica só aparece sobre argila, engobe ou verniz. Não misturar as duas na mesma faixa.

## 2. Tokens (`:root` em `main.css`)

| Grupo | Variáveis |
|---|---|
| Forja | `--noite`, `--noite-2`, `--noite-3`, `--osso`, `--osso-2`, `--osso-3`, `--brasa`, `--brasa-funda` (texto e link sobre claro), `--brasa-clara`, `--tinta`, `--tinta-2`, `--tinta-3`, `--cinza` |
| Ático | `--verniz`, `--verniz-3`, `--argila`, `--argila-clara`, `--argila-funda` (texto sobre engobe), `--engobe`, `--engobe-2`, `--terra` |
| Letra | `--serifa`, `--texto`, `--rotulo`, `--mono` (fonte do sistema, sem arquivo), `--sistema` |
| Medida | `--margem`, `--topo` (altura do menu), `--coluna` (68ch) |
| Movimento | `--sai`, `--vai` |
| Ornamento | `--m-meandro`, `--m-linguas`, `--m-raios`, `--m-seta` (máscaras em SVG embutido), `--grao`, `--grao-escuro` |
| Tom corrente | `--fundo`, `--frente`, `--frente-2`, `--frente-3`, `--fio`, `--acento` |

**Tom.** Qualquer bloco com `data-tom="escuro|claro|engobe|argila"` troca as variáveis de tom corrente, e as peças (`.botao`, `.rotulo`, `.capitulo`, `.seta`, foco) se ajustam sozinhas. Na página inicial o menu lê o `data-tom` da seção que está sob ele.

**Nomes antigos.** `--papel`, `--papel-2`, `--papel-3`, `--linha`, `--bronze`, `--ouro`, `--titulo`, `--leitura`, `--sistema`, `--arquivo`, `--tinta-3` e `--nav` continuam definidos, apontando para os tokens novos, porque as quatro páginas de conta usam esses nomes no `<style>` delas. Não apagar enquanto elas não forem reescritas.

## 3. Camadas do CSS

`@layer reset, base, pecas, paginas, home, voz, atico, ajustes, movimento, impressao`

- `voz` é o `assets/css/anfora.css` (figuras, frisos e ânfora, de outra frente), importado dentro de uma camada para valer em todas as páginas sem atropelar as classes do conteúdo. Ele usa `.friso` e `.faixa`: por isso o divisor daqui se chama `.divisor`, e a regra de `section.faixa` (o fundo mais escuro de `/comece/`) fica na camada `ajustes`.
- `home` só existe em `home.css`, carregado quando a página tem `css: home` no front matter.
- `assets/css/painel.css` (vídeos e redes, prefixo `.pn-`) é carregado pelos includes do painel e fica fora das camadas.
- O `<style>` de cada página de conta fica fora das camadas e por isso sempre vence.

## 4. Componentes

| Peça | Arquivo | Uso |
|---|---|---|
| Menu e friso de progresso | `_layouts/default.html`, `_includes/nav.html` | `.topo`, `.menu`, `.gaveta` (celular, `<details>`), `#progress` |
| Rodapé | `_includes/rodape.html` | OAB, os endereços que saíram do menu, aviso das imagens por IA |
| Cabeçalho de página | `_includes/cabecalho-pagina.html` ou a marcação `header.cabeca > .inner > .cabeca-texto + prancha` | Um H1 com `<em>` na parte em itálico |
| Figura do cabeçalho | `_includes/prancha.html` | Mostra a figura do Ático cuja `secao` (em `_data/figuras.yml`) é o `nav` da página; sem figura, a escultura de `arte` |
| Divisor | `_includes/friso.html` | `tom="negra|vermelha|engobe"`, `figuras="nao"` para só o meandro |
| Botão | `.botao`, `.botao.cheio`, `.botao--brasa`, `.botao--tinta`; `_includes/botao.html` e `_includes/contato-botao.html` | Contato sempre pelo include de contato |
| Rótulo, capítulo, seta | `.rotulo`, `.placa`, `.capitulo`, `.seta` | Caixa alta estreita; algarismo romano em itálico |
| Índice | `.rows`, `.row` (`_includes/row.html`), `.temario`, `.maco` | Listas de entradas e de contas |
| Leitura | `.prose`, `.post-content`, `.post-toc`, `.cred-grid` | Coluna de 68 caracteres, capitular e numeração romana nos `##` do artigo |
| Número do artigo | `.marca-texto` | O `marca` do front matter do post vira imagem no cabeçalho |
| Fecho do artigo | `.post-fecho` | A escultura do post (`arte`) com o próximo passo |
| Conta | `.conta`, `.campos`, `.campo`, `.em-reais`, `.opcoes`, `.resultado`, `.inteira`, `.numero`, `.menor`, `.nota`, `.passo` | Os `id` e as classes das quatro calculadoras não mudaram |
| Vazio e erro | `.vazio`, `.erro` | Com `{% include figura.html chave="coruja" %}` ou outra figura |

Layouts: `default` (tudo), `post` (artigo), `pagina` (texto, com `h1`, `rotulo`, `lede`, `trilha`, `arte`, `revisado_em`, `passo`) e `ferramenta` (cabeçalho com a trilha de Ferramentas e o corpo da conta).

## 5. Movimento, em três camadas

| Camada | O quê | Onde |
|---|---|---|
| 0, CSS | Transição entre páginas (`@view-transition`), friso de progresso, revelação por rolagem (`animation-timeline`, dentro de `@supports`), tudo dentro de `prefers-reduced-motion: no-preference` | todas as páginas |
| 1, GSAP 3.15.1 | Títulos linha a linha, entradas em cascata, a Selic que conta de zero | só a página inicial (`assets/js/home.js`) |
| 2, WebGL | O Hefesto reiluminado (`assets/js/cena.js`) e a ânfora (`assets/js/anfora.js`) | tela larga, depois do `load`, com queda para a imagem e para a lista |

`assets/js/site.js` vai em todas as páginas: gaveta do menu, sumário do artigo, canal de origem `?de=`, copiar link, faísca no clique (`window.Faiscas`) e botão magnético (`data-magnetico`). A faísca e o ímã respondem só ao ponteiro; o teclado e o leitor de tela não percebem nenhum dos dois.

Regras que não se negociam: texto e H1 no HTML antes de qualquer script; o H1 e a imagem do topo não são animados na entrada fora da página inicial; o `<canvas>` entra por cima de uma `<img>` que continua lá; foco visível em tudo (`:focus-visible` com a cor do tom).

## 6. Busca

- O `<head>` é do layout: título com " | Rafael Canesso" quando cabe em 60 letras e o título ainda não traz o nome, descrição, canonical, Open Graph e um `twitter:card`. `seo_title` no front matter troca o `<title>` sem mexer no H1.
- `_includes/schema.html` emite um `@graph` por página: `WebSite` e `Person` sempre, `WebPage` na inicial, `ProfilePage` em `/sobre/`, `BlogPosting` nos posts e `BreadcrumbList` nas internas. Sem `LegalService` e sem `FAQPage`.
- Fontes com `preload` (a do título e a dos rótulos) e `font-display: swap`. Imagens com `width` e `height`, e `loading="lazy"` fora da primeira tela.
- Fontes de reserva com a mesma largura (`Serifa Reserva`, `Spectral Reserva` e `Rotulo Reserva`, no começo do `main.css`): são a Times, a Georgia e a Arial do aparelho, ajustadas por `size-adjust`, para o título não mudar de linha quando a fonte da casa chega. Trocou de fonte, meça de novo a proporção.
- Na página inicial, as figuras de cerâmica e a procissão são máscaras de CSS e só baixam quando o bloco chega perto da tela: o `<head>` põe `.longe` no `<html>` e o script do fim do `index.html` põe `.perto` em cada `.divisor` e `.anfora`.
- A coluna do número da Selic tem largura mínima de "88,88%", para a frase ao lado não andar enquanto a conta sobe.

## 7. Conferência antes de publicar

```
python design/ferramentas/previa.py design/_previa-base
python -m http.server 8763 --bind 127.0.0.1 --directory design/_previa-base
BASE=http://127.0.0.1:8763/ GPU=1 node design/capturas-base/captura.mjs design/capturas-base/plano.json
node --test design/ferramentas/selic.test.mjs design/ferramentas/aluguel.test.mjs
```

Para a conferência inteira, com a prévia servida na porta 8763:

```
node design/capturas-base/auditoria.mjs design/_previa-base      # todas as páginas em 1440 e 390: largura, H1, console, rede, JSON-LD, contraste, imagem sem dimensão, salto de layout, título e descrição repetidos, link interno quebrado
node design/capturas-base/comportamento.mjs                       # as quatro contas, ?de= atravessando a transição, foco, sem JavaScript, movimento reduzido
node design/capturas-base/peso.mjs design/_previa-base            # peso da primeira carga contra o orçamento do relatório 10
python design/capturas-base/confere_html.py design/_previa-base   # etiqueta mal fechada, bloco dentro de frase, id repetido, JSON-LD
sh design/capturas-base/refaz.sh                                  # refaz e costura todas as capturas
```

`captura.mjs` avisa erro de console e aceita, por página, `y`, `js`, `diz`, `movel`, `semjs`, `calmo`, `impressao`, `bloqueia` (por exemplo `["*.woff2"]`, para ver a página com as fontes de reserva) e `inteira` (depois `python design/capturas-base/costura.py <nome>`). Na página inicial, `?inteira=1` salta as animações de tempo e `?cena=0` desliga o WebGL. A prévia é aproximação: o Liquid de verdade só roda no GitHub Pages.
