# Busca orgânica: o plano e o que está montado

Escrito em 31/12/2026. Este arquivo é público, como o repositório: descreve o que o site faz para ser achado e lido,
e não traz número de lei. Alíquota, prazo e data só entram em página depois de lidos na fonte oficial por quem a escreve.

## 1. A ideia em seis linhas

1. Quem tem um problema tributário digita o problema, e não a profissão: "sócio responde por dívida da empresa", "bloqueio Sisbajud como resolver", "holding familiar a partir de quanto vale a pena". Cada página responde a uma dessas buscas.
2. A resposta vem em três ou quatro frases logo abaixo do título, com o artigo da lei. O resto da página mostra a conta.
3. Toda página tem autor com nome e OAB, data da última conferência e base legal com link para a fonte oficial.
4. As páginas se ligam por assunto: a conta leva ao guia, o guia leva à página de atuação, e só essa leva ao contato.
5. Uma página por pergunta. Variação da mesma pergunta vira subtítulo, e nunca página nova. Não existe página por cidade ou por bairro.
6. Ninguém garante posição no Google, e este site não promete. O que dá para fazer é responder bem, medir e rever.

## 2. O que cada página precisa ter

1. Título com a busca no começo, em até 60 letras. O layout põe " | Rafael Canesso" no fim quando cabe.
2. Um H1 só, que repete a busca, e a resposta direta logo abaixo (campo `resposta`, de 40 a 60 palavras).
3. Descrição de até 155 letras, diferente em cada página.
4. Subtítulos em forma de pergunta, do jeito que a pessoa pergunta.
5. Tabela sempre que houver prazo, faixa ou comparação.
6. Conta aberta, sem cadastro, com o cálculo feito no aparelho de quem usa.
7. Linha de autor com OAB e a data em `revisado_em`, que só muda quando alguém conferiu o conteúdo de verdade.
8. Base legal com link (Planalto, Receita Federal, PGFN, STF, STJ, legislação do Estado).
9. De 15 a 40 links internos no corpo das páginas grandes, com texto que diz para onde o link leva.
10. Um botão de contato por bloco, com verbo de quem visita.
11. HTML leve. Efeito pesado fica na página inicial.

Fica de fora, sem exceção: página por cidade, texto em massa, compra de link, rede de blogs, nota ou avaliação nos
dados estruturados, `FAQPage`, `HowTo`, `LegalService`, `priority` e `changefreq` no sitemap, promessa de resultado,
"consulta" oferecida como brinde, caso de cliente e valor de honorário (Provimento 205/2021 da OAB).

## 3. Os endereços

Nenhum endereço que existe muda.

```
/                         página inicial
├── sobre/                quem escreve (ProfilePage)
├── comece/               o link dos perfis de rede, com as portas #empresa, #contador e #aula
├── contadores/           a porta do contador
├── atuacao/              as áreas, uma página por área (_data/atuacao.yml), e uma única página local
├── guias/                texto perene, sem data no endereço (coleção _guias/)
├── reforma-tributaria/   o guia pilar da reforma e as páginas dele
├── ferramentas/          as calculadoras
├── videos/               o canal
├── diario/               análise datada, tese e opinião (_posts/)
├── doutorado/ pratica/ ideias/   índices do diário por frente
└── publicacoes/          livro, artigos e colunas
```

## 4. As páginas, por grupo de assunto

O estado de cada uma está no próprio arquivo: `published: false` é rascunho à espera de leitura do autor.
Os títulos abaixo são proposta e cabem em 60 letras. O título final é de quem escreve a página.

| Grupo | Endereço | Título proposto |
|---|---|---|
| Dívida fiscal | `/guias/execucao-fiscal-o-que-fazer/` (pilar) | Recebi uma execução fiscal: o que fazer e em que prazo |
| | `/guias/socio-responde-por-divida-da-empresa/` | Sócio responde por dívida fiscal da empresa? Quando e como |
| | `/guias/bloqueio-sisbajud/` | Bloqueio Sisbajud na conta da empresa: como resolver |
| | `/guias/divida-ativa/` | Dívida ativa: o que acontece se não pagar e como parcelar |
| | `/guias/excecao-de-pre-executividade/` | Exceção de pré-executividade na execução fiscal |
| | `/ferramentas/prescricao-intercorrente/` | Prescrição intercorrente na execução fiscal: calculadora |
| | `/atuacao/execucao-fiscal/` | Defesa em execução fiscal: advogado tributarista |
| Acordo com o Fisco | `/guias/acordo-pgfn/` (pilar) | Acordo com a PGFN: editais, descontos e prazos |
| | `/guias/distribuicao-de-lucros-com-debito-fiscal/` | Empresa com débito fiscal pode distribuir lucros? |
| | `/ferramentas/divida-ativa/` | Dívida ativa da União: simulador de desconto e parcelas |
| | `/atuacao/acordo-pgfn/` | página da área |
| Patrimônio e sucessão | `/guias/holding-familiar-vale-a-pena/` (pilar) | Holding familiar: a partir de quanto vale a pena e custos |
| | `/guias/itcmd-sao-paulo/` | ITCMD em São Paulo: o que é e quanto se paga |
| | `/guias/doacao-em-vida-ou-inventario/` | Doação em vida ou inventário: a comparação dos custos |
| | `/guias/ganho-de-capital-venda-de-empresa/` | Venda de empresa: imposto sobre o ganho de capital |
| | `/ferramentas/itcmd-sp/` | Calculadora do ITCMD em São Paulo |
| | `/ferramentas/ganho-de-capital-imovel/` | Calculadora de ganho de capital na venda de imóvel |
| | `/atuacao/holding-e-sucessao/` | Holding familiar e sucessão: advogado ou contador? |
| Lucros e dividendos | `/guias/tributacao-de-dividendos/` (pilar) | Tributação de dividendos: regras, conta e limites |
| | `/guias/lucros-acumulados-ate-2025/` | Lucros acumulados até 2025: regra de transição e prazos |
| | `/guias/planejamento-tributario-abusivo/` | O que é planejamento tributário abusivo: limites da lei |
| | `/ferramentas/dividendos/` | Calculadora de dividendos e do imposto mínimo |
| | `/atuacao/lucros-dividendos/` | página da área |
| Autuação e regime | `/guias/auto-de-infracao-receita-federal/` (pilar) | Auto de infração da Receita Federal: prazo e defesa |
| | `/guias/auto-de-infracao-icms-sp/` | Auto de infração de ICMS em SP (AIIM): prazo e defesa |
| | `/guias/exclusao-do-simples-nacional-por-debitos/` | Exclusão do Simples Nacional por débitos: como resolver |
| | `/guias/lucro-presumido-ou-lucro-real/` | Lucro presumido ou lucro real: quando migrar |
| | `/guias/simples-nacional-2027-puro-ou-hibrido/` | Simples Nacional em 2027: puro ou híbrido, como decidir |
| | `/ferramentas/regime-tributario/` | Simples, presumido ou real: simulador de regime |
| | `/ferramentas/lucro-presumido-2027/` | Calculadora do lucro presumido em 2027 |
| | `/ferramentas/darf-em-atraso/` | Calcular Darf em atraso: multa e juros, com memória |
| | `/ferramentas/selic/` | Calculadora Selic para tributos federais, com Excel |
| | `/atuacao/autuacao-processo-administrativo/` | página da área |
| Reforma tributária | `/reforma-tributaria/` (pilar) | Reforma tributária: o que muda para a sua empresa |
| | `/reforma-tributaria/cronograma/` | Reforma tributária: quando entra em vigor, ano a ano |
| | `/reforma-tributaria/nota-fiscal/` | IBS e CBS na nota fiscal: o que preencher |
| | `/reforma-tributaria/aluguel/` | Aluguel na reforma tributária: quando a pessoa física paga |
| | `/guias/icms-na-base-do-ibs-e-da-cbs/` | ICMS e ISS na base do IBS e da CBS |
| | `/diario/pix-taxado-2027-split-payment/` | já publicado |
| | `/ferramentas/aluguel/` | Calculadora do aluguel na reforma tributária |
| | `/ferramentas/estoque/` | já publicada |
| | `/atuacao/reforma-tributaria/` e `/contadores/` | página da área e porta do contador |

Sem grupo, para depois: `/guias/teses-tributarias-2027/`, `/guias/credito-acumulado-icms-sp/` e `/guias/inss-patronal-como-calcular/`.

Ordem de escrita: primeiro o molde nas calculadoras que já existem, depois os pilares de dívida fiscal, acordo,
patrimônio e lucros com as contas deles, depois a reforma e a porta do contador. Página parada na segunda folha
da busca por seis meses é reescrita ou fundida com outra.

## 5. Malha de links

A lista completa, link por link, com o texto sugerido, está em `_data/malha.yml`. As regras:

1. Toda ferramenta aponta para o guia do mesmo assunto, para o pilar do grupo e para a página de atuação.
2. Todo guia aponta para a ferramenta, para os guias irmãos do grupo e para a página de atuação.
3. Toda página de atuação aponta para `/atuacao/`, para `/sobre/` e para o contato.
4. Toda entrada do diário com tema aponta para o pilar e, quando existe, para a conta do assunto.
5. Toda página nova fica a um clique da página inicial ou do índice da seção.
6. O texto do link é a pergunta ou o nome da página de destino, e varia de uma página para outra.
7. Cada página de atuação recebe pelo menos três links vindos de texto corrido, além do menu.
8. `/contadores/` recebe link de toda ferramenta.

Link para página em rascunho só entra quando o destino for publicado. A auditoria lista o que falta.

## 6. O que está montado

**Cabeçalho da página** (`_layouts/default.html`). Título com a marca quando cabe, descrição, canonical absoluto sem
parâmetro, Open Graph, um `twitter:card`, `robots` com `max-image-preview:large`, `max-snippet:-1` e
`max-video-preview:-1`. `sitemap: false` ou `noindex: true` no front matter tiram a página da busca.

**Dados estruturados** (`_includes/schema.html`), um bloco por página, com os mesmos `@id` no site inteiro:

| Onde | Tipo | De onde vem |
|---|---|---|
| Todas | `WebSite` (`/#site`), com o nome "Rafael Maldonado Canesso" | fixo |
| Todas | `Person` (`/sobre/#rafael`): OAB em `identifier`, formação, temas e perfis | perfis em `_config.yml`, chave `perfis` |
| `/sobre/` | `ProfilePage`, e o `Person` com as credenciais | `revisado_em` vira `dateModified` |
| Texto do diário | `BlogPosting`, com autor pelo `@id` | `date`, `revisado_em`, `image` |
| Calculadora | `WebApplication` | `ferramenta: "Nome"`, e opcionais `recursos` e `base_legal_url` |
| Guia e pilar | `Article` | coleção `guias`, ou `schema: artigo` |
| Área de atuação | `WebPage` e `Service` | `schema: servico` |
| Índices | `CollectionPage`, com a lista de textos ou de contas | endereço, ou `schema: colecao` |
| Internas | `BreadcrumbList` | `trilha_pai`, `trilha_pai_url` e `trilha_nome` quando o padrão não serve |

Conferido com a documentação do Google em 31/12/2026:
[perfil](https://developers.google.com/search/docs/appearance/structured-data/profile-page) (só `mainEntity` é obrigatório, e não se põe imagem padrão no lugar de foto),
[artigo](https://developers.google.com/search/docs/appearance/structured-data/article) (nenhum campo obrigatório; autor com nome e endereço),
[trilha](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb) (pelo menos dois itens; o último dispensa endereço),
[aplicativo](https://developers.google.com/search/docs/appearance/structured-data/software-app) (o resultado rico exige nota ou avaliação, e por isso as calculadoras não o terão: não se inventa nota) e
[nome do site](https://developers.google.com/search/docs/appearance/site-names) (o `WebSite` da página inicial, igual ao `og:site_name`).
O `Person` fica sem `image` até existir foto real, e sem endereço.

**Sitemap** (`sitemap.xml`, escrito à mão em Liquid). Páginas, textos e coleções publicados. `lastmod` sai de
`revisado_em` ou `last_modified_at`; texto do diário usa a própria data, índice usa a do texto mais recente, e página
sem data fica sem `lastmod`. Imagens: o cartão da página, a escultura do texto e o que vier em `imagens:`.
Página de um vídeo só (`video: "ID"`) ganha a entrada de vídeo.

**Feed** (`feed.xml`, Atom): "Diário Tributário, de Rafael Maldonado Canesso", com os 20 textos mais recentes.

**Robots** (`robots.txt`): tudo liberado, e a linha do sitemap. Página fora da busca leva `noindex` na própria página.

**Especulação e transição.** Todo link interno é buscado antes do clique. Só página de leitura (diário, guias,
atuação, sobre) é pré-renderizada. Calculadora, página inicial, `/comece/` e `/videos/` nunca são. A transição entre
páginas é a nativa do navegador, e voltar pelo botão do navegador restaura a página como estava.

**Cache.** O GitHub Pages responde com `Cache-Control: max-age=600` para página e arquivo (lido nos cabeçalhos em
31/12/2026). CSS e JS levam `?v=` com a hora da montagem, para chegarem junto com o HTML novo. Fonte, imagem e o CSS
importado não levam, e são revalidados depois de dez minutos.

**IndexNow.** A chave é o arquivo `.txt` da raiz. `node design/ferramentas/indexnow.mjs` mostra o que mandaria
(ensaio) e só manda com `--enviar`. Usar depois de publicar, com `--desde AAAA-MM-DD` ou `--so /endereco/`.

**Medição.** Pronta e desligada (`medicao` no `_config.yml`). Ligada, conta a visita pelo endereço fixo da página,
sem cookie, sem ler o que vem depois de `?` ou `#`, e registra o clique no botão de contato como evento
`contato-whatsapp/<endereço>`. Página pré-renderizada só conta quando é vista. Quem pede para não ser rastreado
não é contado. A frase que avisa o visitante está em `_includes/privacidade-medicao.html`.

## 7. Auditoria

```
bash design/ferramentas/montar.sh design/_previa-seo/jekyll                 # o Jekyll do GitHub Pages, quando há Ruby
python design/ferramentas/seo.py auditar design/_previa-seo/jekyll --md design/_previa-seo/auditoria.md
python -m http.server 8771 --bind 127.0.0.1 --directory design/_previa-seo/jekyll
node design/ferramentas/seo-navegador.mjs design/_previa-seo/jekyll 8771    # JSON.parse, terceiros, preload, especulação, ?de=
node --test design/ferramentas/indexnow.test.mjs
```

A auditoria falha com: título repetido ou acima de 60 letras; descrição ausente, repetida ou acima de 155; nenhum H1
ou mais de um; imagem sem `alt` ou sem dimensão; link interno quebrado; canonical errado; JSON-LD inválido ou sem os
blocos da casa; página fora do sitemap; travessão no texto visível; e as palavras que a OAB veda. Link para rascunho
sai em lista à parte. Sem Ruby, a prévia (`previa.py`) serve para tudo menos o sitemap.

## 8. O que olhar uma vez por mês

| Número | Onde |
|---|---|
| Páginas indexadas, de quantas publicadas | Search Console |
| Impressões e cliques em buscas sem o nome do autor | Search Console |
| Posição para o nome | Search Console |
| Buscas em que alguma página está entre as dez primeiras | Search Console |
| Uso das calculadoras e cliques no contato, por página | contador de visitas, quando ligado |
| LCP, INP e CLS no celular | Search Console |
| Sites que apontam para as calculadoras | Search Console e Bing Webmaster Tools |

Página nova não é julgada antes de 60 dias. Página com impressão e sem clique ganha título novo.
`revisado_em` nunca muda sem conferência real do conteúdo.
