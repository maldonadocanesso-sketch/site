# Calculadora de dividendos e imposto mínimo: a regra, artigo por artigo

Escrita em 31/12/2026, antes do código. Vale para `ferramentas/dividendos/conta.js`, `ferramentas/dividendos/exportar.js`,
`ferramentas/dividendos/index.html` e os testes `design/ferramentas/dividendos.test.mjs` e `dividendos-excel.test.mjs`.

## 1. Fontes lidas em 31/12/2026

| Fonte | Endereço | O que foi lido |
|---|---|---|
| Lei 15.270, de 26/11/2025 (DOU de 27/11/2025) | https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15270.htm | Texto inteiro |
| Lei 9.250/1995, texto compilado | https://www.planalto.gov.br/ccivil_03/leis/l9250.htm | Arts. 3º-A, 6º-A, 11-A, 12, 13, 16-A e 16-B. Todos aparecem como "Incluído pela Lei nº 15.270, de 2025", sem alteração posterior |
| Lei 9.249/1995, texto compilado | https://www.planalto.gov.br/ccivil_03/leis/l9249.htm | Art. 10, §§ 4º e 5º, e art. 10-A, sem alteração posterior à Lei 15.270 |
| LC 105/2001 | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp105.htm | Art. 1º, § 1º, incisos I a X (quem cai no limite de 40% e de 45%) |
| Receita Federal, "Perguntas e Respostas, Tributação de Altas Rendas, Considerações sobre Lucros e Dividendos", versão de 19/12/2025 | https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/dirf/manual_padrao_rfb_per_tributacao_cotin_v-19-12-2025.pdf | As 30 perguntas |
| Receita Federal, notícia de 18/12/2025 sobre a IN RFB 2.299/2025 | https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2025/dezembro/receita-federal-atualiza-normas-relativas-ao-imposto-sobre-a-renda-das-pessoas-fisicas | A notícia. Diz que "a tributação anual de altas rendas será disciplinada oportunamente" |
| Ministério da Fazenda, notícia de 06/08/2026 (atualizada em 26/10/2026) sobre o recolhimento | https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/agosto/receita-federal-orienta-sobre-recolhimento-do-imposto-retido-na-fonte-sobre-lucros-e-dividendos | EFD-Reinf (R-4010), código 1841, vencimento |
| Receita Federal, consulta pública da minuta de instrução normativa, aberta em 27/11/2026 | https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/receita-federal-abre-consulta-publica-sobre-regulamentacao-da-tributacao-minima-das-altas-rendas-e-da-tributacao-dos-lucros-e-dividendos-distribuidos | A notícia e a página do formulário |
| Supremo Tribunal Federal, ADIs 7912 e 7914 (rel. min. Nunes Marques) | https://portal.stf.jus.br/processos/detalhe.asp?incidente=7466925 e https://noticias.stf.jus.br/postsnoticias/stf-prorroga-prazo-para-aprovacao-de-lucros-e-dividendos-ate-janeiro-de-2026/ | Íntegra da decisão de 26/12/2025 e o andamento em 31/12/2026. A liminar, ad referendum, prorrogou até 31/01/2026 o prazo do art. 6º-A, § 3º, II, e do art. 16-A, § 1º, XII, "b", da Lei 9.250/1995, e do art. 10, § 5º, I, "a", da Lei 9.249/1995. O referendo, em sessão virtual de 13 a 24/02/2026, teve dois votos pela confirmação e foi destacado pelo ministro Edson Fachin; desde então não há decisão do Plenário (autos conclusos ao relator em 21/10/2026). Acrescentado pela revisão |
| Diário Oficial da União, busca em in.gov.br | https://www.in.gov.br/consulta | Busca por "tributação mínima" e "altas rendas" de 01 a 31/12/2026: nenhuma instrução normativa sobre os arts. 16-A e 16-B. Acrescentado pela revisão |
| Receita Federal, prorrogação da consulta até 13/12/2026 | https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/receita-federal-prorroga-prazo-da-consulta-publica-sobre-a-regulamentacao-da-tributacao-das-altas-rendas-e-dos-lucros-e-dividendos | A notícia |

**O que não foi possível ler.** O texto da minuta de instrução normativa e os anexos com exemplos estão só no portal Brasil
Participativo (`brasilparticipativo.presidencia.gov.br/processes/rfb-2026-11-consulta-publica-altas-rendas`), que em 31/12/2026
respondia "Manutenção Temporária", com volta prevista para 02/01/2027. Há cópia do PDF em site de terceiro, que não é fonte
oficial e por isso não foi usada. Não achei, na lista de notícias de dezembro de 2026 da Receita, a instrução normativa
definitiva. Consequência: **esta conta segue só o texto da lei**. Onde a lei remete a regulamento, a página avisa.

## 2. O que a lei diz (com o artigo) e como a conta lê

Todos os artigos abaixo são da Lei 9.250/1995, na redação da Lei 15.270/2025, salvo indicação.

### 2.1 Retenção mensal (art. 6º-A)

| Dispositivo | Texto, em resumo | Na conta |
|---|---|---|
| Caput | A partir de janeiro de 2026, lucros e dividendos pagos, creditados, empregados ou entregues por uma mesma pessoa jurídica a uma mesma pessoa física residente no Brasil, "em montante superior a R$ 50.000,00" em um mesmo mês, sofrem retenção de 10% "sobre o total do valor" | `mensal > 5.000.000 centavos` retém `10% x mensal`. R$ 50.000,00 exatos não retêm. R$ 50.000,01 retêm sobre os R$ 50.000,01 inteiros |
| § 1º | Vedada qualquer dedução da base | Não há campo de dedução |
| § 2º | Mais de um pagamento no mês, da mesma empresa à mesma pessoa: a retenção é recalculada sobre o total do mês | O campo é o total do mês, por empresa e por sócio |
| § 3º, I, II e III | Não há retenção sobre lucros relativos a resultados apurados até 2025, com distribuição aprovada até 31/12/2025 e exigíveis nos termos da legislação civil ou empresarial, pagos nos termos originais do ato de aprovação | Caixa "lucro apurado até 2025". Marcada, a retenção é zero. Os três incisos são ligados por "e"; a Receita trata como requisitos somados (Perguntas 7 e 8) |

Arredondamento: a lei não trata. A conta arredonda a retenção do mês ao centavo, com a metade para cima.

A Receita afirma que a regra vale para empresa do Simples Nacional (Pergunta 10) e que a capitalização de lucros é "emprego"
e sofre a mesma retenção (Pergunta 12). O prazo de recolhimento pela empresa é o último dia útil do segundo decêndio do mês
seguinte (Pergunta 6, que cita a Lei 11.196/2005, art. 70, I, "e"), com o código 1841.

### 2.2 Imposto mínimo anual (art. 16-A)

| Dispositivo | Texto, em resumo | Na conta |
|---|---|---|
| Caput | A partir do exercício de 2027, ano-calendário de 2026: pessoa física cuja "soma de todos os rendimentos recebidos no ano-calendário seja superior a R$ 600.000,00" | Ver decisão D3 |
| § 1º | Base: resultado da atividade rural e todos os rendimentos do ano, "inclusive os tributados de forma exclusiva ou definitiva e os isentos ou sujeitos à alíquota zero ou reduzida", deduzindo-se exclusivamente os incisos I a XII | `base = outras rendas + dividendos do ano`. A pessoa informa as outras rendas já sem as exclusões; a página lista as exclusões |
| § 1º, XII | Fora da base os lucros e dividendos (a) de resultados apurados até 2025, (b) com distribuição aprovada até 31/12/2025 pelo órgão societário competente, (c) desde que o pagamento ocorra em 2026, 2027 e 2028 e siga os termos do ato de aprovação | Caixa "lucro apurado até 2025" tira os dividendos da base |
| § 2º, I | Base igual ou superior a R$ 1.200.000,00: alíquota de 10% | `base >= 120.000.000` centavos |
| § 2º, II | Base acima de R$ 600.000,00 e abaixo de R$ 1.200.000,00: "Alíquota % = (REND/60.000) - 10" | Em centavos: `bruto = base x (base - 60.000.000) / 600.000.000` |
| § 3º, I a IV | Do produto da alíquota pela base deduzem-se: o IRPF devido na declaração (art. 12); o IRPF retido exclusivamente na fonte sobre rendimentos da base; o IRPF apurado pela Lei 14.754/2023, arts. 1º a 13; o IRPF pago definitivamente sobre rendimentos da base | Um campo só: "imposto de renda já pago no ano sobre essas rendas" |
| § 3º, V | Deduz-se também o redutor do art. 16-B | Ver 2.3 |
| § 4º | Resultado negativo vira zero | `minimo = max(0, bruto - pago - redutor)` |
| § 5º | Do valor dos §§ 3º e 4º deduz-se o imposto retido na fonte pelo art. 6º-A | `saldo = minimo - retido no ano` |
| § 6º | O resultado do § 5º é somado ao saldo de imposto a pagar ou a restituir da declaração | O saldo pode ser negativo: é a retenção que volta. A Receita confirma a restituição para quem fica abaixo de R$ 600 mil (Pergunta 4) |
| § 7º | Titular de cartório: saem da base os repasses obrigatórios | Fora da conta; a página avisa |

Conferência da fórmula nos degraus: R$ 600.000 dá 0%; R$ 900.000 dá 5%; R$ 1.200.000 dá 10%.

### 2.3 Redutor (art. 16-B)

| Dispositivo | Texto, em resumo | Na conta |
|---|---|---|
| Caput | Se a alíquota efetiva dos lucros da pessoa jurídica somada à alíquota efetiva do imposto mínimo da pessoa física passar da soma das alíquotas nominais de IRPJ e CSLL, há redutor do imposto mínimo "calculado sobre os referidos lucros e dividendos" pagos por cada pessoa jurídica | Uma empresa pagadora por conta |
| § 1º | Limite: 34% (regra geral); 40% (seguros privados, capitalização e instituições dos incisos II, III, IV, V, VI, VII, IX e X do § 1º do art. 1º da LC 105/2001); 45% (inciso I: bancos de qualquer espécie) | Campo "tipo de empresa": 3400, 4000 ou 4500 centésimos de ponto |
| § 2º | Redutor = lucros e dividendos pagos pela empresa à pessoa x [(alíquota efetiva da empresa + alíquota efetiva do imposto mínimo) - limite] | `redutor = dividendos x (aePJ + aePF - limite)` |
| § 3º, I e III | Alíquota efetiva da empresa = IRPJ e CSLL devidos / lucro contábil (resultado do exercício antes dos tributos sobre a renda e das provisões), "no exercício a que se referem os lucros e dividendos distribuídos" | A pessoa informa a porcentagem, ou os dois valores e a página divide |
| § 3º, II | Alíquota efetiva do imposto mínimo = acréscimo do imposto mínimo devido, antes do redutor, resultante da inclusão dos lucros e dividendos na base / lucros e dividendos recebidos no ano | Ver decisão D5 |
| § 4º | O redutor depende da apresentação de demonstrações financeiras, "na forma de regulamento" | A página avisa que o regulamento não saiu |
| § 5º | Pode usar demonstrações consolidadas, "na forma de regulamento" | Fora da conta |
| § 6º | Empresa fora do lucro real pode optar por lucro contábil simplificado: faturamento menos folha e encargos, custo da mercadoria, matéria-prima e embalagem, aluguel, juros de financiamento bancário e depreciação de equipamento (indústria) | A página explica; quem usa o atalho informa o lucro assim calculado |
| § 7º | A Receita poderá calcular o redutor na declaração pré-preenchida | A página avisa |
| § 8º | Bolsas do Prouni contam como imposto pago | Fora da conta |

Como `aePF x dividendos = acréscimo`, a fórmula do § 2º fica, sem divisão:

`redutor = acréscimo + dividendos x (aePJ - limite)`, que é zero quando o resultado é negativo.

## 3. Decisões de quem programou, para o dono conferir

A lei não resolve estes pontos. Em cada um escolhi a leitura que não diminui o imposto mostrado, e a página diz qual foi.

- **D1. Arredondamento.** Dinheiro em centavos inteiros. Retenção, imposto bruto e redutor arredondam ao centavo, metade para cima. A alíquota do imposto mínimo não é arredondada no meio da conta; a tela mostra com quatro casas.
- **D2. Meses iguais.** A pessoa informa um valor por mês e em quantos meses do ano recebe (1 a 12). Meses com valores diferentes pedem uma conta por mês, só para a retenção.
- **D3. O gatilho de R$ 600 mil.** O caput fala na soma de todos os rendimentos; o § 2º fixa a alíquota pela base do § 1º. A conta testa a base do § 1º. O resultado é o mesmo: quem passa de R$ 600 mil no total mas tem base até R$ 600 mil cai em alíquota zero.
- **D4. Deduções do § 3º, I a IV.** A conta não calcula a tabela progressiva. A pessoa informa quanto imposto de renda já pagou no ano sobre as outras rendas. Em branco vale zero, e o imposto mínimo mostrado é o teto.
- **D5. Acréscimo (art. 16-B, § 3º, II, "a").** Li como: imposto mínimo devido com os dividendos na base menos o imposto mínimo devido sem eles, os dois depois das deduções dos incisos I a IV e do piso zero do § 4º, e antes do redutor. Leitura alternativa: a diferença dos valores brutos (alíquota x base), sem as deduções. A alternativa dá acréscimo maior e redutor maior.
- **D6. Teto do redutor.** A conta limita o redutor ao acréscimo, isto é, ao imposto mínimo que os dividendos causaram. Sem o teto, com a empresa acima do limite nominal, o redutor comeria o imposto mínimo das outras rendas. O caput fala em redutor "calculado sobre os referidos lucros e dividendos", e por isso fiquei com o teto. Leitura alternativa: fórmula do § 2º sem teto, só com o piso zero do § 4º do art. 16-A.
- **D7. Uma empresa só.** O denominador do § 3º, II, "b" são todos os lucros e dividendos recebidos no ano. A conta supõe que os dividendos informados são os únicos. Quem recebe de duas empresas precisa de conta feita à mão.
- **D8. Um exercício só.** A alíquota efetiva é a "do exercício a que se referem os lucros". A conta usa uma alíquota para o ano inteiro. A minuta da Receita, segundo a notícia oficial, traz critérios para "identificar os exercícios sociais em que os lucros foram gerados"; não li o texto.
- **D9. Lucro apurado até 2025.** A caixa tira o valor inteiro da retenção e da base. Para a base, a lei pede ainda pagamento em 2026, 2027 ou 2028. Não há campo para dividir o valor entre lucro antigo e lucro novo.
  O prazo de aprovação é 31/12/2025 na lei e 31/01/2026 pela liminar do STF nas ADIs 7912 e 7914, ainda sem referendo. A conta não muda com a data: a caixa só pergunta se a aprovação foi "no prazo", e a página explica as duas datas. Rever quando o Plenário decidir.
- **D10. Sem a carga da empresa, sem redutor.** Com o campo em branco, o redutor é zero e a tela diz que ele não foi calculado.
- **D11. Residente no Brasil.** Remessa ao exterior (Lei 9.249/1995, art. 10, § 4º, e art. 10-A) fica fora.

## 4. A conta, passo a passo

Entradas (centavos e inteiros): `mensal`, `meses` (1 a 12, padrão 12), `outras`, `pago`, `antigos` (sim ou não), `limite` (3400, 4000 ou 4500), `aePJ` (centésimos de ponto percentual, ou nulo).

1. `retidoMes = antigos ? 0 : (mensal > 5.000.000 ? arred(mensal x 10 / 100) : 0)`
2. `retidoAno = retidoMes x meses`
3. `dividendos = antigos ? 0 : mensal x meses` (os que entram na base)
4. `base = outras + dividendos`
5. `bruto(b)`: se `b <= 60.000.000`, zero; se `b >= 120.000.000`, `arred(b / 10)`; senão `arred(b x (b - 60.000.000) / 600.000.000)`. O produto usa BigInt para não perder centavo.
6. `devidoCom = max(0, bruto(base) - pago)`; `devidoSem = max(0, bruto(outras) - pago)`; `acrescimo = devidoCom - devidoSem`
7. Se `aePJ` foi informado e `dividendos > 0`: `redutor = min(acrescimo, max(0, acrescimo + arred(dividendos x (aePJ - limite) / 10.000)))`. Senão, zero.
8. `minimo = max(0, bruto(base) - pago - redutor)`
9. `saldo = minimo - retidoAno` (positivo: a pagar na declaração; negativo: retenção que volta)

## 5. Casos feitos à mão (são os do teste)

| # | Entrada | Conta | Resultado |
|---|---|---|---|
| 1 | R$ 50.000,00 por mês, 12 meses | Não passa de R$ 50 mil: sem retenção. Base R$ 600.000,00: não passa de R$ 600 mil | Retido 0; mínimo 0; saldo 0 |
| 2 | R$ 50.000,01 por mês, 12 meses | 10% de 50.000,01 = 5.000,001, arredonda para 5.000,00; x 12 = 60.000,00. Base 600.000,12; alíquota = 0,12 / 6.000.000 = 0,000002%; bruto = 600.000,12 x 0,00000002 = R$ 0,012, arredonda para 0,01 | Retido 60.000,00; mínimo 0,01; saldo -59.999,99 |
| 3 | R$ 75.000 por mês, 12 meses | Retenção 7.500 por mês, 90.000 no ano. Base 900.000; alíquota 900.000/60.000 - 10 = 5%; bruto 45.000 | Retido 90.000; mínimo 45.000; saldo -45.000 |
| 4 | R$ 100.000 por mês, 12 meses | Retenção 120.000. Base 1.200.000; alíquota 10%; bruto 120.000 | Mínimo 120.000; saldo 0 |
| 5 | R$ 150.000 por mês, 12 meses | Retenção 180.000. Base 1.800.000; 10%; bruto 180.000 | Mínimo 180.000; saldo 0 |
| 6 | R$ 600.000 em um mês só | Retenção 60.000. Base 600.000: alíquota zero | Retido 60.000; mínimo 0; saldo -60.000 |
| 7 | Sem dividendos, outras rendas de R$ 700.000 | Alíquota 700.000/60.000 - 10 = 1,6667%; bruto = 700.000 x 100.000 / 6.000.000 = 11.666,67 | Mínimo 11.666,67 |
| 8 | Caso 4 com empresa geral (34%) e carga de 30% | Acréscimo 120.000; alíquota efetiva do mínimo 10%; soma 40%; redutor = 1.200.000 x 6% = 72.000 | Mínimo 48.000; saldo -72.000. Prova: 48.000 / 1.200.000 = 4%, e 30% + 4% = 34% |
| 9 | Caso 4 com carga de 24% | Soma 34%, que não passa do limite | Redutor 0; mínimo 120.000 |
| 10 | Caso 4 com carga de 24,01% | 1.200.000 x 0,01% = 120 | Redutor 120; mínimo 119.880 |
| 11 | Caso 4 com carga de 34% e de 40% | Fórmula daria 120.000 e 192.000; o teto (D6) segura em 120.000 | Redutor 120.000; mínimo 0; saldo -120.000 |
| 12 | Caso 4 em banco (45%) com carga de 38% | Soma 48%; 1.200.000 x 3% = 36.000 | Redutor 36.000; mínimo 84.000 |
| 13 | Outras rendas 400.000, imposto pago 90.000, dividendos de 50.000 x 12 | Base 1.000.000; alíquota 6,6667%; bruto = 1.000.000 x 400.000 / 6.000.000 = 66.666,67; menos 90.000 é negativo | Mínimo 0; retido 0; saldo 0 |
| 14 | Outras rendas 300.000, imposto pago 20.000, dividendos de 75.000 x 12, carga 28% | Base 1.200.000; bruto 120.000; com dividendos 100.000; sem dividendos 0 (300.000 não passa de 600.000); acréscimo 100.000; redutor = 100.000 + 900.000 x (28% - 34%) = 100.000 - 54.000 = 46.000 | Mínimo 54.000; retido 90.000; saldo -36.000. Prova: 54.000 / 900.000 = 6%, e 28% + 6% = 34% |
| 15 | Outras rendas 900.000, sem imposto pago, dividendos de 25.000 x 12, carga 20% | Base 1.200.000; bruto 120.000; sem dividendos: 900.000 a 5% = 45.000; acréscimo 75.000 (25% dos 300.000); redutor = 75.000 + 300.000 x (20% - 34%) = 75.000 - 42.000 = 33.000 | Mínimo 87.000; retido 0; saldo 87.000 a pagar. Prova: dividendos pagam 75.000 - 33.000 = 42.000, que são 14%, e 20% + 14% = 34% |
| 16 | R$ 200.000 por mês de lucro apurado até 2025, outras rendas 100.000 | Sem retenção e fora da base | Tudo zero |
| 17 | R$ 49.999,99 por mês e R$ 50.000,01 em 1 mês | Abaixo: sem retenção. Acima: 5.000,00 | 0 e 5.000,00 |

## 6. Planilha

`exportar.js` monta um .xlsx com a mesma biblioteca da Selic (`assets/js/vendor/write-excel-file/`, carregada só no clique).
Duas abas: "Memória" (entradas e cada passo da seção 4 em fórmula, com o valor da página ao lado) e "Regra" (base legal, leituras
adotadas e o que fica de fora). As fórmulas usam só `IF`, `ROUND` e as quatro operações, para o teste recalcular no node com o
avaliador de `selic-excel-lib.mjs`. Acima de 15 algarismos o `ROUND` do Excel pode divergir em um centavo; a coluna "Página"
guarda o valor de referência.

## 7. Quando rever

- Quando o Plenário do STF julgar o referendo da liminar das ADIs 7912 e 7914 (prazo de 31/01/2026 para aprovar a distribuição dos lucros até 2025): acertar a nota da caixa, a seção "Lucros apurados até 2025" e a aba Regra da planilha.

- Quando sair a instrução normativa da tributação mínima (a consulta fechou em 13/12/2026): conferir D5, D6, D7 e D8, a forma de provar a alíquota efetiva da empresa e o tratamento do Simples Nacional.
- Quando sair o programa da declaração de 2027 (exercício de 2027, ano-calendário de 2026).
- Se lei nova mexer nos valores de R$ 50 mil, R$ 600 mil e R$ 1,2 milhão. O art. 6º da Lei 15.270 manda o Executivo enviar, em um ano, projeto de política de atualização dos valores do IRPF.
