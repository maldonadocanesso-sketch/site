# Diário Tributário — guia de manutenção

Blog pessoal do Rafael Maldonado Canesso (Jekyll + GitHub Pages).

- **URL pública:** https://rafaelcanesso.com/ (o endereço antigo, `veigalaw.github.io/diario-tributario/`, só redireciona; gerado por `design/ferramentas/redireciona.py`)
- **Repo:** https://github.com/maldonadocanesso-sketch/site (branch `main`)
- **Deploy:** automático — todo push na `main` reconstrói o site em ~1–2 min (GitHub Pages/Jekyll). Não há build local; verificar o resultado na URL pública.

## Como adicionar um post (o fluxo do dia a dia)

1. Criar `_posts/AAAA-MM-DD-slug-curto.md` com este front matter:

```yaml
---
layout: post
title: "Título do post"
date: AAAA-MM-DD
categoria: doutorado   # doutorado | pratica | ideias
categoria_label: "Doutorado"   # "Doutorado" | "Da prática" | "Ideias"
resumo: "Uma frase-isca de até 200 caracteres, sem aspas internas."
description: "O mesmo texto do resumo (ou versão de até 155 caracteres com o termo que a pessoa digitaria no Google). É o que aparece no resultado da busca."
marca: "90 dias"   # 1 a 3 palavras curtas (um artigo de lei, um número, um prazo); guardado no post, o design v8 não mostra
arte: jano   # a escultura do post, uma das chaves de _data/arte.yml (sem ela vale a da categoria)
passo: precos   # o próximo passo no fim do texto, uma das chaves de _data/passos.yml (sem ela vale o da categoria)
image: "/assets/img/og/slug-do-post.jpg"   # cartão de compartilhamento 1200x630, gerado por: node design/museu/cartoes.mjs slug-do-post
---
```

Todo post tem uma escultura. Escolher em `_data/arte.yml` a que conversa com o tema (Jano para a virada de ano, Cronos para prazo, Midas para renda) e, de preferência, uma que os posts recentes não usem. Para criar uma obra nova, seguir `design/museu/LEIA-ME.md`. Não usar mais foto de banco de imagens (`imagem` e `imagem_alt` saíram do layout).

2. Corpo em Markdown, voz do Rafael em primeira pessoa (direta, honesta, elegante). **Regra anti-IA (pedido expresso do Rafael):** no máximo 1 travessão (—) por post; proibido contraste dicotômico ("não é X, é Y" e variantes), aforismo-parágrafo de uma linha, fecho com pergunta retórica ou "me conta", anáfora e tríades retóricas. Períodos encadeados, prosa que respira. Subtítulos com `##`. Para embutir vídeo do canal:

```html
<div class="video-embed"><iframe src="https://www.youtube-nocookie.com/embed/VIDEO_ID" title="..." allowfullscreen loading="lazy"></iframe></div>
```

3. `git add` + commit + push na `main`. Pronto.

**Título pensando na busca:** o título precisa conter o termo que alguém digitaria no Google (lei, tema do STF, nome do tributo), de preferência no começo. "IBS e CBS na base do lucro presumido: o que diz a lei" é encontrado; "O que aprendi esta semana" não. Subtítulos `##` em número de três ou mais geram o sumário lateral do post.

**Cuidados:** data futura = post não aparece (Jekyll ignora futuros). Nunca citar clientes, casos identificáveis ou estratégias internas da Veiga. Não publicar detalhes do plano editorial acadêmico (alvos de revista/cronograma) — tema e ideias da tese são públicos, a estratégia não.

## Estrutura

- `_posts/` — as entradas do diário (o que cresce no dia a dia)
- `_data/videos.yml` — catálogo dos 52 vídeos do canal em séries (a página /videos/ e a home leem daqui)
- `_data/publicacoes.yml` — livro, artigos acadêmicos e colunas do Migalhas (página /publicacoes/)
- `_layouts/`, `_includes/`, `assets/css/main.css` — o design (v8 "Catálogo", pedido pelo Rafael em 26/12/2026: a v7, toda escura e com escultura em todo bloco, ficou carregada; a v8 junta o índice sóbrio da v6 com a galeria da v7). Papel `#F6F2E9` e `#EDE6D7` para ler e procurar; noite `#0D0B09` só na abertura da home e no rodapé; bronze `#7A5819` em links e rótulos, ouro `#C9A55A` em fios. Títulos em Cormorant Garamond, leitura em Source Serif 4, sistema em Inter e JetBrains Mono para número, data e contagem. **Uma escultura por página**, em prancha no cabeçalho; a home tem o Hefesto, a da última entrada e as três miniaturas do temário. Não acrescentar escultura em lista nem em outra seção
- `_data/arte.yml` — as esculturas (nome, legenda, texto alternativo); `assets/img/arte/` — os três recortes de cada uma; `_includes/prancha.html` — a escultura com legenda no cabeçalho; `_includes/obra.html` — o Hefesto da home; `design/museu/` — como criar obra e cartão novos. As esculturas são imagens geradas por IA, e o rodapé diz isso
- `_includes/row.html` — a linha do índice, com o número da entrada (a primeira do diário é a 01 e o número não muda); `_includes/lista.html` — o índice de uma frente; `_includes/temario.html` — a barra Todas, Doutorado, Da prática, Ideias, com a contagem. `/diario/` agrupa as entradas por mês
- `_includes/schema.html` — dados estruturados do autor (Person) e trilha do post; `_includes/author-box.html` — caixa "Quem escreve" no fim de cada post; `_includes/nav.html` — o menu (um lugar só)
- `assets/img/og-padrao.jpg` — imagem padrão de compartilhamento (home e seções); `assets/img/og/` — cartões por post

## Porta de entrada: passo, contato e ferramentas

- **`/comece/`** é o link do perfil do YouTube e do Instagram, com as portas `#empresa`, `#contador` e `#aula`. Nos perfis, usar `/comece/?de=yt`, `?de=ig` ou `?de=li`: o `site.js` guarda o canal na sessão e o põe no fim do texto pronto do contato.
- **Passo:** todo artigo termina em `_includes/proximo-passo.html`. O `passo` do front matter escolhe o texto em `_data/passos.yml` (`estoque`, `divida`, `precos`, `contratos`, `dividendos`, `regime`, `creditos`, `turismo`, `empresa`, `contador`, `aula`); sem ele, vale `empresa` na prática e `aula` no doutorado e nas ideias. Uma frase útil e um botão, sem promessa de resultado.
- **Contato:** todo botão sai de `_includes/contato-botao.html` (`assunto` e `origem`). Com `contato.whatsapp_empresa` preenchido no `_config.yml`, abre o WhatsApp; vazio, abre o e-mail. O número que está lá foi informado pelo Rafael para isso em 31/12/2026; trocar só a pedido dele.
- **Ferramentas:** cada conta é um `ferramentas/<nome>/index.html`, listado em `_data/ferramentas.yml`, com as classes da seção Ferramentas do `main.css`. O cálculo roda no aparelho da pessoa e nada do que ela digita pode ser enviado, porque as páginas prometem isso. Conta com prazo vencido é atualizada ou sai da lista. Rever `estoque` quando o Plenário do STF decidir sobre o adiamento da CBS e `divida-ativa` depois de 29/01/2027.
- **Selic:** `ferramentas/selic/` lê `taxas.js` (série 4390 do Banco Central) e, quando falta mês, busca o resto na API pelo navegador. Uma vez por mês, depois do primeiro dia útil: `node design/ferramentas/atualizar-selic.mjs && node --test design/ferramentas/selic.test.mjs`. A série mostra o mês corrente com valor parcial, e por isso o último mês é sempre descartado.
- **Aluguel:** `ferramentas/aluguel/conta.js` guarda no bloco `P` o limite de receita, o redutor social e as alíquotas. Os valores do IPCA são os de referência de outubro de 2026; trocar quando a Receita e o Comitê Gestor publicarem os oficiais, junto com o texto da página, e rodar `node --test design/ferramentas/aluguel.test.mjs`. Rever quando o Plenário do STF decidir sobre 1º/03/2027.
- **Prévia sem Ruby:** `python design/ferramentas/previa.py <pasta>` monta o site inteiro com um Liquid mínimo; servir a pasta com `python -m http.server`. É aproximação: a conferência final continua sendo a página no ar.

## SEO (o que já está montado)

- Auditoria e fila de páginas em `design/seo.md`; mudança para domínio próprio em `design/migracao.md`; o método mensal está na skill `diretor-seo`.
- Página de ferramenta leva `ferramenta: "Nome"` no front matter, que gera a trilha estruturada.
- Título da home vem de `title` + `tagline` do `_config.yml`; cada seção tem `title` e `description` próprios no front matter.
- O `robots.txt` da raiz vale para o domínio inteiro. `CNAME` guarda o domínio: não apagar.
- O sitemap fica em `/sitemap.xml`; propriedade antiga no Search Console desde 22/11/2026, na conta pessoal do Rafael (verificação: `googled03c1e71b6cf69a9.html`, não apagar). O `google2573b1e52d4b4e53.html` é de outra conta; também fica.
- Páginas de seção: `diario/`, `doutorado/`, `pratica/`, `ideias/`, `videos/`, `publicacoes/`, `sobre/` — filtram posts por `categoria`

## Fatos fixos (não alterar sem pedido do Rafael)

- Doutorando PUC-SP, Núcleo III, orientadora Profa. Dra. Luiza Nagib
- Mestre IBDT (orientadora Profa. Dra. Martha Toribio Leão); dissertação publicada IBDT 2025: "Tributação sobre lucros e dividendos: uma análise comparada entre os métodos de integração no Chile e no Brasil"
- Artigo: Leão & Canesso, Revista de Direito Tributário da APET n. 53, 2026
- Head of Tax, Veiga Partners; canal @rafaelmaldonadocanesso (52 vídeos); 14 colunas no Migalhas
