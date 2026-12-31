# Busca orgânica: auditoria e páginas a criar

Conferido em 31/12/2026, em 27 páginas montadas pela prévia local. Repetir com `python ~/.claude/skills/diretor-seo/scripts/seo.py auditar <pasta da prévia>`.

## Auditoria

Nenhum erro de link interno, canonical, texto alternativo ou dado estruturado inválido. O que apareceu:

| Ponto | O que o Google diz | Situação |
|---|---|---|
| Ícone do site embutido no HTML | O ícone precisa ser um [arquivo que o robô consiga abrir](https://developers.google.com/search/docs/appearance/favicon-in-search), quadrado, de preferência acima de 48 px, e há um só por domínio | **Corrigido:** `assets/img/favicon.png`, 192 px. Só vai aparecer na busca com o domínio próprio |
| Nome do site no resultado | Não existe [nome de site em subpasta](https://developers.google.com/search/docs/appearance/site-names) | Resolve com o domínio próprio. Decidir então qual nome a home declara: "Diário Tributário" ou "Rafael Maldonado Canesso" |
| Ferramentas sem trilha estruturada | Trilha ajuda a mostrar onde a página fica | **Corrigido** em `_includes/schema.html`, pelo campo `ferramenta` do front matter |
| Títulos longos, de até 106 letras | [Não há limite](https://developers.google.com/search/docs/appearance/title-link); o Google corta conforme a largura da tela | Mantidos. O termo buscado já vem no começo. Nos próximos, até 60 letras antes do nome do site |
| Resumos acima de 165 letras | Podem ser cortados | **Corrigido** na home, em `/comece/` e em três textos técnicos. Os cinco textos pessoais ficaram como estavam |
| Data no sitemap | O Google usa `lastmod` [quando é confiável](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) e ignora `priority` e `changefreq` | Ao rever um texto a fundo, pôr `last_modified_at` no front matter. Nunca trocar data sem mudança real |
| Autoria | Em assunto de dinheiro, a [confiança pesa mais](https://developers.google.com/search/docs/fundamentals/creating-helpful-content): quem escreveu, como e por quê | Caixa de autor e página `/sobre/` já existem. Manter fonte e data de conferência em cada conta |
| Vídeo mais visto sem ligação com o site | | **Corrigido:** `/videos/` aponta para a calculadora. Falta o link na descrição do vídeo no YouTube, que é dele |

Não testado: velocidade real, celular real e Search Console, que pedem a página no ar ou o acesso dele.

## Páginas a criar, em ordem

As buscas são sugestões do completar do Google e do YouTube em português do Brasil, colhidas em 31/12/2026. Sugestão mostra que a busca existe e **não mostra o volume**. "Quem ocupa" saiu de uma ferramenta de pesquisa que não reproduz a página de resultados brasileira: antes de escrever, abrir a busca numa janela anônima.

| # | Página | Busca real | Quem procura quer | Quem ocupa | Base que já existe |
|---|---|---|---|---|---|
| 1 | Aluguel da pessoa física em 2027: quem paga | "imposto sobre aluguel 2027 pessoa fisica", "aluguel pessoa fisica vai pagar ibs e cbs" | Saber se está dentro | Cartilha da Receita, Zap, InfoMoney, Contabilizei | Vídeo do aluguel e a conta |
| 2 | Darf em atraso: multa e juros, com conta | "calcular darf em atraso", "calcular multa darf em atraso" | O valor com multa | Sicalc, Jettax, iDinheiro | Conta da Selic; falta a multa por dia |
| 3 | Aluguel por temporada e Airbnb na reforma | "tributação airbnb reforma tributária" | Saber se vira hotel | Migalhas, Omie, InfoMoney | Bloco 8 do vídeo e a conta |
| 4 | CNPJ e nota fiscal para quem aluga | "cnpj para pessoa fisica aluguel", "nota fiscal aluguel 2027" | Saber se é obrigado | Migalhas, Money Times, Contábeis | Bloco 12 do vídeo |
| 5 | Contrato de aluguel antigo e a opção de 3,65% | "registro de contrato de aluguel reforma tributária" | Decidir a opção | Demarest, Monitor Mercantil, Fenacon | Bloco 10 do vídeo e a conta |
| 6 | Negar seguimento ou inadmitir: qual recurso cabe | "diferença entre negar seguimento e inadmitir recurso especial" | Acertar o agravo | Migalhas, Projuris, TCCs | Vídeo `h-igF1P6ql0` |
| 7 | Honorários contra a Fazenda, com conta das faixas | "cálculo honorários de sucumbência", "cumprimento de sentença fazenda pública honorários" | O percentual por faixa | Migalhas, Machado Meyer, artigos em PDF | Vídeo `jRK1mL_T9j8` |
| 8 | Lucro presumido em 2027 | "imposto lucro presumido 2027", "tabela lucro presumido 2027" | O que muda na conta | Migalhas, Tax Group, Contabilizei | Texto do lucro presumido |
| 9 | Simples: IBS e CBS por dentro ou por fora | "simples nacional ibs e cbs por dentro ou por fora" | Escolher o regime | Manual da Receita, ConJur, IstoÉ Dinheiro | Nada. Conferir a data da próxima opção |
| 10 | Mandado de segurança tributário, passo a passo | "mandado de segurança tributário peça oab" | Estrutura da peça | Estratégia, Trilhante, Gran | Vídeo `OvhOdmZ6Cm8` |
| 11 | Embargos à execução fiscal: prazo | "embargos à execução fiscal prazo dias úteis" | A contagem | Migalhas, Jus.com.br | Vídeo `j7sKQMcfpqM` |
| 12 | Prescrição intercorrente na execução fiscal | "execução fiscal prescrição intercorrente prazo" | A contagem do art. 40 | ConJur, Migalhas, Jus.com.br | Nada. Boa candidata a linha do tempo |
| 13 | Repetição de indébito tributário: prazo | "repetição de indébito tributário prazo prescricional" | O prazo e o começo dele | STJ, ConJur, Jus.com.br | Vídeo `GaHo7L2VTls` e a conta da Selic |
| 14 | ITBI na integralização de capital | "itbi integralização de capital holding stf" | Saber se há imposto | Migalhas, ConJur, Capital Aberto | Nada. Conferir no STF os Temas 796 e 1.348 antes de escrever |
| 15 | CTN comentado em vídeo, por artigo | "ctn comentado artigo por artigo" | Estudar | Projuris, Aurum, GEN, Estratégia | Série do canal |

As páginas 1 a 5 dividem o mesmo público e se ligam pela conta do aluguel: publicar em sequência, entre janeiro e fevereiro, antes de a cobrança começar em 1º de março.

As 2 e 7 pedem conta nova. São as que têm menos concorrência de texto e mais motivo para alguém voltar.
