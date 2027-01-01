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
marca: "90 dias"   # 1 a 3 palavras curtas (um artigo de lei, um número, um prazo); vira o número grande no cabeçalho do artigo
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
- `_layouts/`, `_includes/`, `assets/css/main.css` — o desenho (v9, repaginação de 31/12/2026). Está descrito na seção "Desenho", no fim deste arquivo, e em `design/sistema.md`
- `_data/arte.yml` — as esculturas (nome, legenda, texto alternativo); `assets/img/arte/` — os três recortes de cada uma; `_includes/prancha.html` — a imagem do cabeçalho de cada página (a figura de cerâmica da seção e, sem ela, a escultura); `_includes/obra.html` — uma escultura em tela cheia; `design/museu/` — como criar obra e cartão novos. As esculturas são imagens geradas por IA, e o rodapé diz isso
- `_includes/row.html` — a linha do índice, com o número da entrada (a primeira do diário é a 01 e o número não muda); `_includes/lista.html` — o índice de uma frente; `_includes/temario.html` — a barra Todas, Doutorado, Da prática, Ideias, com a contagem. `/diario/` agrupa as entradas por mês
- `_includes/schema.html` — dados estruturados (WebSite, Person, BlogPosting e trilhas); `_includes/author-box.html` — caixa "Quem escreve" no fim de cada post; `_includes/nav.html` — o menu (um lugar só)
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

O plano e o detalhe estão em `design/seo.md` (público, sem número de lei); a mudança para o domínio próprio, em `design/migracao.md`; o método mensal, na skill `diretor-seo`.

- **Nome do site:** "Rafael Maldonado Canesso" (`title` do `_config.yml`, `og:site_name` e `WebSite`). "Diário Tributário" é o nome da seção `/diario/` e do feed.
- **Cabeçalho:** o `<head>` sai do `_layouts/default.html`, sem plugin (`plugins: []`). Cada página tem `title` (até 60 letras) e `description` (até 155, sem repetir); o layout põe " | Rafael Canesso" quando cabe e `seo_title` troca só o `<title>`. `sitemap: false` ou `noindex: true` tiram a página da busca.
- **Dados estruturados:** `_includes/schema.html`, um bloco por página. `WebSite` e `Person` em todas; `ProfilePage` em `/sobre/`; `BlogPosting` nos posts; `WebApplication` com `ferramenta: "Nome"`; `Article` na coleção `guias` ou com `schema: artigo`; `WebPage` e `Service` com `schema: servico`; `CollectionPage` nos índices; trilha em todas as internas (`trilha_pai`, `trilha_pai_url`, `trilha_nome`). A página não escreve outro bloco do mesmo tipo. Sem `LegalService`, `FAQPage`, nota ou avaliação, sem rua (só a cidade, São Caetano do Sul, em `workLocation`: o endereço é a casa dele e fica oculto também no Perfil da Empresa no Google; o `image` do `Person` é a foto de `assets/img/rafael-canesso-640x800.jpg`). Os perfis do `sameAs` ficam em `perfis`, no `_config.yml`.
- **Datas:** `revisado_em: AAAA-MM-DD` é a última conferência de verdade; vira a linha "Conferido em", o `dateModified` e o `lastmod`. Nunca trocar sem reler o conteúdo.
- **Sitemap e feed:** `sitemap.xml` e `feed.xml` da raiz são escritos à mão em Liquid (cada endereço sai de `_includes/sitemap-url.html`). Rascunho (`published: false`) não entra. Imagem extra: `imagens: [...]` no front matter. O `robots.txt` da raiz vale para o domínio inteiro. `CNAME` guarda o domínio: não apagar.
- **Search Console:** propriedade na conta pessoal do Rafael desde 22/11/2026 (verificação: `googled03c1e71b6cf69a9.html`, não apagar). O `google2573b1e52d4b4e53.html` é de outra conta; também fica.
- **Bing Webmaster Tools:** site verificado em 01/01/2027 na conta Google pessoal do Rafael, pela marca `msvalidate.01` no `_layouts/default.html` (não apagar). Sitemap enviado; página nova vai pelo IndexNow ou por "URL Submission" (100 por dia).
- **Fila de indexação do Google:** `design/pesquisa-2027/indexacao-fila.md` (local). A rotina agendada `indexacao-google` pede cerca de 10 por dia no Search Console e marca a fila; página nova entra no fim.
- **IndexNow:** a chave é o `.txt` da raiz. Depois de publicar: `node design/ferramentas/indexnow.mjs --desde AAAA-MM-DD` mostra o que mandaria, e com `--enviar` manda. Sem `--enviar`, nada sai.
- **Malha de links:** `_data/malha.yml` diz, página por página, para onde apontar e com que texto. O link é escrito à mão no corpo; a auditoria lista o que falta.
- **Medição:** ligada em 01/01/2027, na conta `rafaelcanesso` do GoatCounter (painel em https://rafaelcanesso.goatcounter.com/, login do Rafael). O rodapé avisa o visitante pelo `{% include privacidade-medicao.html %}`. O contador (`assets/js/medicao.js`) usa o endereço fixo da página, nunca o que vem depois de `?` ou `#`, e marca o clique do botão de contato.
- **Velocidade:** prefetch em todo link interno e pré-renderização só em página de leitura (regras no `default.html`); calculadora e página inicial nunca são pré-renderizadas. O GitHub Pages serve tudo com `max-age=600`, e o `?v=` de cada montagem cobre CSS e JS.
- **Calendário.** O plano (local, em `design/pesquisa-2027/16-plano-seo.md`) manda publicar duas páginas por semana a partir de 11/01/2027, nunca em lote, e cada página jurídica só sai depois de o Rafael ler. A ordem e o caderno de leitura dos rascunhos ficam na mesma pasta. O Perfil da Empresa no Google foi criado em 01/01/2027 a pedido do Rafael, como área de atendimento e com a rua oculta (ele atende presencialmente); aguarda a verificação por vídeo.
- **Lighthouse (celular, 01/01/2027):** artigo 100 de desempenho, CLS 0; home 87, LCP 1,3 s; SEO e acessibilidade 100. O Chrome sem janela desta máquina desenha por software e inventa uma tarefa longa sem dono na home: não perseguir.
- **Regras editoriais de busca (01/01/2027).** Estão no `AGENTS.md`, que o Codex lê sozinho: resposta antes da história, subtítulo com a pergunta real, uma página por intenção, não mexer em título nem endereço ao reescrever a voz. Os relacionados do fim do artigo saem de `_data/grupos.yml` (assunto pelo `passo`). A mensagem do WhatsApp leva o título do artigo, e a posição do botão (`posicao`) vai só para o evento de medição. `/contato/` é a página de contato do menu; `/ferramentas/selic/tabela/` é a tabela estática, gerada por `design/ferramentas/selic-tabela.mjs` junto com a atualização mensal da Selic.
- **Fila de vencimentos.** Conteúdo com prazo legal é revisto em conjunto (artigo, calculadora e página de atuação do assunto): edital da PGFN em 29/01/2027, cobrança sobre aluguel e CBS em 1º/03/2027 (depende do Plenário do STF), opção do Simples em março.
- **Auditoria antes de publicar:** `bash design/ferramentas/montar.sh design/_previa-seo/jekyll` (Jekyll de verdade, com o Ruby de `C:\Ruby33-x64`) e `python design/ferramentas/seo.py auditar design/_previa-seo/jekyll`. Falha com título ou descrição repetidos ou longos, mais de um H1, imagem sem `alt` ou sem dimensão, link interno quebrado, canonical errado, JSON-LD inválido, página fora do sitemap, travessão no texto visível e palavra vetada pela OAB ("grátis", "gratuito", "especialista", "agende", "garantido"). Com a pasta servida, `node design/ferramentas/seo-navegador.mjs <pasta> <porta>` confere no Chrome o que só o navegador mostra.
- Páginas de seção: `diario/`, `doutorado/`, `pratica/`, `ideias/`, `videos/`, `publicacoes/`, `sobre/` — filtram posts por `categoria`

## Fatos fixos (não alterar sem pedido do Rafael)

- Doutorando PUC-SP, Núcleo III, orientadora Profa. Dra. Luiza Nagib
- Mestre IBDT (orientadora Profa. Dra. Martha Toribio Leão); dissertação publicada IBDT 2025: "Tributação sobre lucros e dividendos: uma análise comparada entre os métodos de integração no Chile e no Brasil"
- Artigo: Leão & Canesso, Revista de Direito Tributário da APET n. 53, 2026
- Head of Tax, Veiga Partners; canal @rafaelmaldonadocanesso (52 vídeos); 14 colunas no Migalhas

## Desenho (v9, pedido pelo Rafael em 31/12/2026)

Ele viu três protótipos (`design/prototipos/`) e escolheu dois. A **Forja** é a base e a página inicial, mais séria: noite `#0B0A09`, osso `#EDE8DF` e uma cor de brasa, `#E2581E`, com escultura de mármore no escuro. O **Ático** é a segunda voz: cerâmica de figuras negras, terracota `#CF5F38`, verniz `#14110F`, engobe `#ECE2CE` e friso de meandro. O manual completo é `design/sistema.md`.

- **Onde entra cada um.** Forja: página inicial, menu, rodapé, página de vídeos e o fecho de cada artigo (a escultura do post com o próximo passo). Ático: cabeçalho das páginas internas, seção de atuação com a ânfora, divisores, friso de progresso sob o menu, página 404 e estado vazio. Texto longo sempre em fundo de osso, com coluna de 68 caracteres.
- **Letra.** Três famílias, hospedadas em `assets/fonts/` (licença na mesma pasta): Instrument Serif nos títulos, Spectral na leitura e Sofia Sans Extra Condensed nos rótulos em caixa alta. Nada de Google Fonts nem de outro recurso de terceiro na carga da página.
- **Arquivos.** `assets/css/main.css` (todas as páginas, em `@layer`), `assets/css/home.css` (só a inicial, pedido por `css: home` no front matter), `assets/css/anfora.css` (figuras, frisos e ânfora, importado pelo `main.css`), `assets/css/painel.css` (vídeos e redes). `assets/js/site.js` em todas as páginas; `assets/js/home.js`, `cena.js` e o GSAP de `assets/js/vendor/` só na inicial.
- **Voz (01/01/2027, pedido do Rafael).** As páginas de serviço falam em "nós", para dar noção de equipe: página inicial (menos "Quem sou"), atuação, contato, contadores, comece, botões ("Fale conosco") e o bloco do próximo passo. Artigo assinado e `/sobre/` continuam em "eu"; a linha do autor no topo do artigo vai em terceira pessoa (`_data/assina.yml`). Nada de "nossa equipe" ou número de advogados.
- **Recepção de cliente (01/01/2027, parecer do Astra).** A ordem da home é: abertura (quem é, em que atua, botão de contato, e-mail e credenciais), atuação, quem sou (retrato e publicações), empresa ou contador, artigos, calculadoras, vídeos e contato. Todo artigo abre com a assinatura do autor e a área em que ele atua naquele assunto (`_data/assina.yml`, pela chave `passo`) e fecha com nome, OAB e e-mail no bloco do próximo passo. O e-mail sai de `_includes/contato-email.html`. Ao criar `passo` novo, criar a linha correspondente em `assina.yml`.
- **Página inicial.** `index.html` não tem lista escrita à mão: lê `_data/ferramentas.yml`, `_data/atuacao.yml` (as seis áreas, com o endereço `/atuacao/<slug>/`), `_data/ultimos.yml` (vídeos, com queda para `_data/videos.yml`), `_data/redes.yml`, `_data/publicacoes.yml` e os posts. A Selic gigante usa `ferramentas/selic/taxas.js` e `conta.js`, os mesmos da calculadora.
- **Menu.** Atuação, Sobre, Artigos, Calculadoras, Contadores, Vídeos e Contato, em `_includes/nav.html`. O rodapé (`_includes/rodape.html`) é o mapa direto: as seis áreas, cada calculadora, os artigos por frente e as redes, com WhatsApp e e-mail. A seção de artigos chama-se **Artigos** em todo texto visível desde 01/01/2027; o endereço continua `/diario/` para não quebrar link.
- **Imagem.** Escultura de mármore só em parede escura; figura de cerâmica (`_data/figuras.yml`, `_includes/figura.html`) só sobre argila, engobe ou verniz. O cabeçalho de cada seção mostra a figura cuja `secao` é o `nav` da página. No artigo, o `marca` do front matter vira número grande no cabeçalho e o `arte` aparece no fecho. As esculturas e as figuras são imagens feitas por IA, e o rodapé diz isso.
- **Páginas novas.** Use `layout: pagina` (texto) ou `layout: ferramenta` (conta), ou escreva `header.cabeca` à mão como as páginas antigas. As classes das contas (`conta`, `campos`, `campo`, `em-reais`, `opcoes`, `resultado`, `inteira`, `numero`, `menor`, `nota`) e os nomes antigos de variável (`--papel`, `--linha`, `--tinta`, `--bronze`, `--titulo`, `--leitura`, `--sistema`, `--arquivo`) continuam valendo.
- **Movimento.** CSS para todos (transição entre páginas, friso de progresso, revelação por rolagem), GSAP só na inicial e só em tela larga com ponteiro fino (o `home.js` pede os três arquivos de `vendor/`; no celular eles travavam 1,6 s, medido em 01/01/2027), WebGL só em tela larga e depois do `load`. As duas faces de título são `font-display: optional` com preload, para o H1 não saltar. Tudo respeita `prefers-reduced-motion`, e a página fica inteira sem JavaScript.
- **Cache.** O GitHub Pages manda o navegador guardar tudo por 10 minutos. CSS e JS das páginas levam `?v=` de cada montagem, mas imagem, vídeo e a folha importada não: ao trocar um arquivo mantendo o nome, mude o `?v=` no endereço (como nos laços da home) e, ao mexer no `anfora.css`, suba o número do `@import` no topo do `main.css`.
- **Conferir.** `python design/ferramentas/previa.py design/_previa-base`, servir a pasta na porta 8763 e rodar, de `design/capturas-base/`: `auditoria.mjs` (todas as páginas em dois tamanhos: largura, console, contraste, JSON-LD, links), `comportamento.mjs` (as quatro contas, `?de=`, foco, sem JavaScript), `peso.mjs` (peso contra o orçamento), `confere_html.py` e `refaz.sh` (refaz as capturas de referência, que ficam na mesma pasta). Os comandos completos estão na seção 7 do `design/sistema.md`.
