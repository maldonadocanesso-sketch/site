# Diário Tributário — guia de manutenção

Blog pessoal do Rafael Maldonado Canesso (Jekyll + GitHub Pages).

- **URL pública:** https://veigalaw.github.io/diario-tributario/
- **Repo:** https://github.com/VEIGALAW/diario-tributario (branch `main`)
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
marca: "90 dias"   # 1 a 3 palavras curtas em itálico dourado no canto superior direito do quadro do post (um artigo de lei, um número, um prazo)
arte: jano   # a escultura do post, uma das chaves de _data/arte.yml (sem ela vale a da categoria)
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
- `_layouts/`, `_includes/`, `assets/css/main.css` — o design (v7 "Museu", pedido pelo Rafael em 25/12/2026: a mesma identidade do Museu dos Detalhes Malditos. Galeria à noite, sempre escura: fundo `#0D0B09`, superfícies `#1A1612` e `#221D18`, linhas `#3B3229`, tinta marfim `#EFE7D7`, ouro velho `#C9A55A` e `#E6CB8C`; títulos em Cormorant Garamond com um trecho em itálico dourado, leitura em Source Serif 4, sistema em Inter). Um só botão dourado e um só cartão de borda dourada por tela
- `_data/arte.yml` — as esculturas (nome, legenda, texto alternativo); `assets/img/arte/` — os três recortes de cada uma; `_includes/obra.html` e `_includes/ficha.html` — a escultura do topo e a etiqueta de museu; `design/museu/` — como criar obra e cartão novos. As esculturas são imagens geradas por IA, e o rodapé diz isso
- `_includes/row.html` — a linha de post usada em todas as listas; `_includes/tile.html` — o quadro do post, em "Entradas recentes" na home e em "Continue por aqui" no fim de cada post
- `_includes/schema.html` — dados estruturados do autor (Person) e trilha do post; `_includes/author-box.html` — caixa "Quem escreve" no fim de cada post; `_includes/nav.html` — o menu (um lugar só)
- `assets/img/og-padrao.jpg` — imagem padrão de compartilhamento (home e seções); `assets/img/og/` — cartões por post

## SEO (o que já está montado)

- Título da home vem de `title` + `tagline` do `_config.yml`; cada seção tem `title` e `description` próprios no front matter.
- O `robots.txt` só vale na raiz do domínio, que pertence ao repositório `VEIGALAW/veigalaw.github.io`, e não a este.
- O sitemap fica em `/diario-tributario/sitemap.xml`; enviado no Search Console em 22/11/2026 pela conta pessoal do Rafael (verificação: `googled03c1e71b6cf69a9.html`, não apagar). O `google2573b1e52d4b4e53.html` é de outra conta; também fica.
- Páginas de seção: `diario/`, `doutorado/`, `pratica/`, `ideias/`, `videos/`, `publicacoes/`, `sobre/` — filtram posts por `categoria`

## Fatos fixos (não alterar sem pedido do Rafael)

- Doutorando PUC-SP, Núcleo III, orientadora Profa. Dra. Luiza Nagib
- Mestre IBDT (orientadora Profa. Dra. Martha Toribio Leão); dissertação publicada IBDT 2025: "Tributação sobre lucros e dividendos: uma análise comparada entre os métodos de integração no Chile e no Brasil"
- Artigo: Leão & Canesso, Revista de Direito Tributário da APET n. 53, 2026
- Head of Tax, Veiga Partners; canal @rafaelmaldonadocanesso (52 vídeos); 14 colunas no Migalhas
