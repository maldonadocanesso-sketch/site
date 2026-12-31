/* A memória de cálculo da Selic em .xlsx. Sem página: roda no navegador e no node (design/ferramentas/selic-excel.test.mjs).
   Monta três abas (Memória, Taxas, Regra) para a write-excel-file 4.1.24, que fica em assets/js/vendor/write-excel-file/ e só é
   carregada no clique do botão. Cada célula de conta leva a fórmula e o valor já calculado pela conta.js, na mesma célula: quem abre
   no Excel refaz a conta, quem abre em leitor que não calcula ainda vê o número.
   Arredondamento: a página calcula em centavos inteiros, Math.round(centavos * taxa / 10000). A planilha usa ROUND(valor * taxa; 2).
   Os dois arredondam a metade para cima e dão o mesmo centavo enquanto o produto cabe em 15 algarismos, que é até onde o ARRED do
   Excel enxerga: na prática, juros abaixo de R$ 1 bilhão. Acima disso o Excel pode subir um centavo que a página não sobe (visto no
   Excel com R$ 987.654.321,99 e 138,04%: 1.363.358.026,074996 virou ,08). Por isso montar() refaz cada linha como o Excel faria e,
   se alguma não der o centavo da página, troca a fórmula dos juros pela forma em centavos inteiros, com INT, que não depende do ARRED.
   Conferido no Excel de verdade por design/ferramentas/selic-excel-abrir.mjs.
   Largura e altura: o Excel não ajusta sozinho a altura de célula mesclada nem a largura de coluna, e mostra ##### quando o número não
   cabe. Por isso as colunas de dinheiro alargam conforme o maior valor da conta e as linhas da identificação do caso crescem conforme
   o tamanho do texto digitado (processo, contribuinte, tributo e observação ocupam B:D, com quebra de linha). */
(function (raiz) {
  var VERSAO = '1.0.0';
  var PAGINA = 'https://rafaelcanesso.com/ferramentas/selic/';
  var AVISO = 'Estimativa informativa, feita com os dados digitados. Não é parecer nem substitui a conferência do caso por profissional habilitado.';
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var NOMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var COLUNAS = 'BCDEFGHIJKLM';
  var COR = { bronze: '#7A5819', papel: '#EDE6D7', claro: '#F6F2E9', linha: '#B8AE9C', tinta: '#221C16', cinza: '#6B6152' };
  var REAIS = '"R$" #,##0.00', TAXA = '0.00%', ACUMULADA = '0.0000%', MES = 'mm/yyyy';

  /* onde cada coisa mora na aba Memória; as fórmulas apontam para cá */
  var M = { valor: 4, inicio: 5, fim: 6, um: 7, taxa: 8, juros: 9, total: 10, pagina: 11, cabeca: 13, primeira: 14 };
  /* e na aba Taxas: um ano por linha, de janeiro a dezembro, como a tabela da Receita */
  var T = { cabeca: 6, primeira: 7, ano: 1998 };

  function br(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }
  function curto(m) { return m.slice(5) + '/' + m.slice(0, 4); }
  function dia(d) { return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function hora(d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function data(m) { return new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1, 1)); }
  /* a célula da aba Taxas que guarda a taxa do mês: 2021-04 é E30 */
  function celulaTaxa(m) { return COLUNAS.charAt(+m.slice(5) - 1) + (T.primeira + +m.slice(0, 4) - T.ano); }
  /* o que a pessoa digita vira texto de célula: sem caractere de controle, com tamanho limitado */
  function limpar(t, max) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
  /* o ARRED(x; 2) do Excel: arredonda o que sobra depois de olhar só 15 algarismos significativos */
  function arredExcel(x) { return Math.round(Number((x * 100).toPrecision(15))); }
  /* a mesma conta da página, em centavos inteiros, escrita em fórmula: parte inteira e mais um centavo se o resto passar da metade */
  function jurosExatos(valor, taxa) {
    var n = 'ROUND(' + valor + '*100,0)*ROUND(' + taxa + '*10000,0)';
    return '(INT(' + n + '/10000)+IF(' + n + '-INT(' + n + '/10000)*10000>=5000,1,0))/100';
  }
  function nomeArquivo(inicio, fim) { return 'selic-' + inicio + '-' + fim + '.xlsx'; }

  function mais(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  function txt(v, e) { return v ? mais({ value: v, type: String }, e) : (e && e.backgroundColor ? mais({ value: ' ', type: String }, e) : null); }
  function num(v, formato, formula, e) { var c = { value: v, type: Number, format: formato }; if (formula) c.formula = formula; return mais(c, e); }
  function linha(celulas, n) { while (celulas.length < n) celulas.push(null); return celulas; }

  var rotulo = { fontWeight: 'bold', textColor: COR.cinza, alignVertical: 'top' };
  var ALTURA = 15;   /* altura de uma linha de texto em Calibri 11 */
  /* quantas letras tem o valor escrito como R$ 1.234.567,89 */
  function comprimento(centavos) { var i = String(Math.floor(Math.abs(centavos) / 100)); return 3 + i.length + Math.floor((i.length - 1) / 3) + 3; }
  var cabeca = { fontWeight: 'bold', backgroundColor: COR.papel, textColor: COR.tinta, align: 'right', alignVertical: 'center', wrap: true, bottomBorderStyle: 'thin', bottomBorderColor: COR.bronze, topBorderStyle: 'thin', topBorderColor: COR.bronze };
  var fio = { bottomBorderStyle: 'hair', bottomBorderColor: COR.linha };
  var soma = { fontWeight: 'bold', topBorderStyle: 'double', topBorderColor: COR.tinta };
  var corrido = { wrap: true, alignVertical: 'top' };

  function regraAplicada(credito) {
    return credito
      ? 'Regra aplicada: restituição ou compensação de tributo federal. A Selic é somada mês a mês, sem juros sobre juros, do mês seguinte ao do pagamento a maior até o mês anterior ao da restituição ou da compensação, e o mês final entra com 1% (Lei 9.250/1995, art. 39, § 4º; Lei 9.532/1997, art. 73; IN RFB 2.055/2021, arts. 148 a 151).'
      : 'Regra aplicada: tributo federal pago em atraso. A Selic é somada mês a mês, sem juros sobre juros, do mês seguinte ao do vencimento até o mês anterior ao do pagamento, e o mês do pagamento entra com 1% (Lei 9.430/1996, art. 61, § 3º). A multa de mora não está nesta conta.';
  }
  function extracao(d) {
    var t = 'Taxas gravadas na página em ' + br(d.gravado) + '.';
    if (d.consulta && d.ultimoGravado && d.ultimo > d.ultimoGravado) t += ' Os meses depois de ' + curto(d.ultimoGravado) + ' foram consultados na API do Banco Central em ' + dia(d.consulta) + '.';
    return t + ' Último mês fechado: ' + curto(d.ultimo) + '.';
  }

  /* d: { tipo: 'debito' ou 'credito', centavos, inicio, fim, resultado (o retorno de Selic.calcular), taxas ({'1998-01': 267, ...}),
          caso: { processo, contribuinte, tributo, observacao }, gravado: 'AAAA-MM-DD', ultimoGravado: 'AAAA-MM', consulta: Date ou null,
          geradaEm: Date, versaoConta, conferida: 'AAAA-MM-DD', pagina } */
  function montar(d) {
    var r = d.resultado, c = d.centavos, cred = d.tipo === 'credito', caso = d.caso || {}, n = r.linhas.length;
    var pagina = d.pagina || PAGINA, quando = d.geradaEm || new Date(), meses = Object.keys(d.taxas).sort();
    var ultimo = meses[meses.length - 1], p = M.primeira, fimTab = p + n - 1, tot = p + n;
    var intervalo = 'B' + p + ':B' + fimTab;
    var G = function (l) { return '$G$' + l; };
    var exato = r.linhas.some(function (l) { return arredExcel((c / 100) * (l.acumulada / 10000)) !== Math.round(c * l.acumulada / 10000); });
    var fJuros = function (valor, taxa) { return exato ? jurosExatos(valor, taxa) : 'ROUND(' + valor + '*' + taxa + ',2)'; };

    /* ---------- aba Memória ---------- */
    var m = [];
    m.push(linha([{ value: 'Memória de cálculo: atualização de tributo federal pela Selic', type: String, columnSpan: 8, fontWeight: 'bold', fontSize: 15, textColor: COR.bronze, height: 26, alignVertical: 'center' }], 8));
    m.push(linha([mais({ value: regraAplicada(cred), type: String, columnSpan: 8, height: 46 }, corrido)], 8));
    m.push(linha([], 8));
    var esquerda = [
      ['Processo', limpar(caso.processo, 80)], ['Contribuinte', limpar(caso.contribuinte, 100)], ['Tributo', limpar(caso.tributo, 80)],
      ['Tipo de conta', cred ? 'Restituição ou compensação' : 'Tributo em atraso'], ['Observação', limpar(caso.observacao, 240)]
    ];
    var juros = function (acum) { return Math.round(c * acum / 10000); };
    var dinheiro = comprimento(r.total) + 2;   /* largura que o maior valor da conta pede, em negrito */
    var direita = [
      ['Valor original (R$)', num(c / 100, REAIS, null, { fontWeight: 'bold', backgroundColor: COR.claro, borderStyle: 'thin', borderColor: COR.bronze })],
      [cred ? 'Mês do pagamento a maior' : 'Mês do vencimento', { value: data(d.inicio), type: Date, format: MES, align: 'right' }],
      [cred ? 'Mês da restituição ou compensação' : 'Mês do pagamento', { value: data(d.fim), type: Date, format: MES, align: 'right' }],
      ['Taxa do mês final (fixa)', num(0.01, TAXA)],
      ['Selic acumulada', n ? num(r.taxa / 10000, ACUMULADA, 'ROUND(SUM(' + intervalo + '),4)') : num(0, ACUMULADA)],
      ['Juros (R$)', num(r.juros / 100, REAIS, fJuros('G' + M.valor, 'G' + M.taxa))],
      ['Valor atualizado (R$)', num(r.total / 100, REAIS, 'ROUND(G' + M.valor + '+G' + M.juros + ',2)', { fontWeight: 'bold', topBorderStyle: 'thin', topBorderColor: COR.tinta })],
      ['Valor calculado na página (R$)', num(r.total / 100, REAIS, null, { textColor: COR.cinza })]
    ];
    /* B:D tem 30 de largura mais a coluna D; cabem perto de 85% disso em letras por linha, com folga para nome em maiúsculas */
    var porLinha = Math.floor((30 + Math.max(17, dinheiro)) * 0.85), linhasDe = function (t) { return Math.max(1, Math.ceil(t.length / porLinha)); };
    var obs = linhasDe(esquerda[4][1]);
    direita.forEach(function (par, i) {
      var e = esquerda[i], l = [], alto = i >= 4 ? (obs > 4 ? Math.ceil(obs * ALTURA / 4) : 0) : (linhasDe(e[1]) > 1 ? linhasDe(e[1]) * ALTURA + 2 : 0);
      if (e) {
        l.push(mais({ value: e[0], type: String }, rotulo));
        l.push(i === 4 ? mais({ value: e[1] || ' ', type: String, columnSpan: 3, rowSpan: 4 }, corrido) : (e[1] ? mais({ value: e[1], type: String, columnSpan: 3 }, corrido) : null), null, null);
      } else l.push(null, null, null, null);
      l.push(mais(mais({ value: par[0], type: String, columnSpan: 2 }, rotulo), alto ? { height: alto } : {}), null, mais(par[1], { alignVertical: 'top' }));
      l.push(i === 7 ? { value: 'confere com a fórmula', type: String, formula: 'IF(G' + M.total + '=G' + M.pagina + ',"confere com a fórmula","planilha alterada depois de gerada")', textColor: COR.cinza, fontStyle: 'italic', alignVertical: 'top', indent: 1 } : null);
      m.push(l);
    });
    m.push(linha([], 8));
    m.push(['Competência', 'Taxa Selic do mês', 'Taxa acumulada', 'Juros do mês (R$)', 'Juros acumulados (R$)', 'Valor atualizado (R$)', 'Valor da página (R$)', 'De onde vem a taxa']
      .map(function (t, i) { return mais({ value: t, type: String, height: 32 }, mais(cabeca, i === 0 ? { align: 'left' } : i === 7 ? { align: 'left', indent: 1 } : {})); }));
    r.linhas.forEach(function (l, i) {
      var k = p + i, ja = juros(l.acumulada), antes = i ? juros(r.linhas[i - 1].acumulada) : 0;
      m.push([
        mais({ value: data(l.mes), type: Date, format: MES, align: 'left' }, fio),
        num(l.taxa / 10000, TAXA, l.final ? G(M.um) : 'Taxas!' + celulaTaxa(l.mes), fio),
        num(l.acumulada / 10000, ACUMULADA, 'ROUND(SUM($B$' + p + ':B' + k + '),4)', fio),
        num((ja - antes) / 100, REAIS, i ? 'ROUND(E' + k + '-E' + (k - 1) + ',2)' : 'E' + k, fio),
        num(ja / 100, REAIS, fJuros(G(M.valor), 'C' + k), fio),
        num((c + ja) / 100, REAIS, 'ROUND(' + G(M.valor) + '+E' + k + ',2)', fio),
        num((c + ja) / 100, REAIS, null, mais(fio, { textColor: COR.cinza })),
        mais({ value: l.final ? '1% do mês final, fixo (G' + M.um + ')' : 'Banco Central, SGS 4390 (aba Taxas, ' + celulaTaxa(l.mes) + ')', type: String, textColor: COR.cinza, indent: 1 }, fio)
      ]);
    });
    if (n) m.push([
      mais({ value: 'Total', type: String }, soma),
      num(r.taxa / 10000, ACUMULADA, 'ROUND(SUM(' + intervalo + '),4)', soma),
      num(r.taxa / 10000, ACUMULADA, 'C' + fimTab, soma),
      num(r.juros / 100, REAIS, 'ROUND(SUM(D' + p + ':D' + fimTab + '),2)', soma),
      num(r.juros / 100, REAIS, 'E' + fimTab, soma),
      num(r.total / 100, REAIS, 'F' + fimTab, soma),
      num(r.total / 100, REAIS, null, mais(soma, { textColor: COR.cinza })),
      mais({ value: n + (n === 1 ? ' mês' : ' meses') + ' de juros', type: String, textColor: COR.cinza, indent: 1 }, soma)
    ]);
    else m.push(linha([{ value: 'Pagamento no mesmo mês: não há juros de mora nem Selic a somar.', type: String, columnSpan: 8 }], 8));
    m.push(linha([], 8));
    var pe = function (t, e) { m.push(linha([mais(mais({ value: t, type: String, columnSpan: 8, height: 30, textColor: COR.cinza }, corrido), e || {})], 8)); };
    pe(n ? 'Como ler: as colunas B a F são fórmulas ligadas à aba Taxas e ao valor original (célula G' + M.valor + '). Troque o valor original e a planilha refaz a conta. A coluna G guarda o valor calculado na página no dia da geração, fixo, para conferência.'
         : 'Como ler: vencimento e pagamento caem no mesmo mês, e por isso não há tabela mês a mês. O valor atualizado (célula G' + M.total + ') é o valor original, e a célula G' + M.pagina + ' guarda o valor calculado na página, fixo, para conferência.');
    pe(AVISO + ' Regra conferida em ' + br(d.conferida) + '. O valor oficial do Darf, com a multa de mora, sai do Sicalc, da Receita Federal.');
    pe('Gerada em ' + dia(quando) + ', às ' + hora(quando) + ', em ' + pagina + ' (conta ' + d.versaoConta + ', planilha ' + VERSAO + '). Taxas do Banco Central do Brasil, SGS, série 4390. ' + extracao({ gravado: d.gravado, ultimoGravado: d.ultimoGravado, consulta: d.consulta, ultimo: ultimo }), { height: 30 });
    var fimMemoria = m.length;

    /* ---------- aba Taxas ---------- */
    var t = [];
    t.push(linha([{ value: 'Taxa Selic acumulada no mês, de janeiro de 1998 a ' + NOMES[+ultimo.slice(5) - 1] + ' de ' + ultimo.slice(0, 4), type: String, columnSpan: 13, fontWeight: 'bold', fontSize: 15, textColor: COR.bronze, height: 26, alignVertical: 'center' }], 13));
    t.push(linha([{ value: 'Fonte: Banco Central do Brasil, Sistema Gerenciador de Séries Temporais (SGS), série 4390, taxa de juros Selic acumulada no mês, em % ao mês.', type: String, columnSpan: 13 }], 13));
    t.push(linha([{ value: 'Extração: ' + extracao({ gravado: d.gravado, ultimoGravado: d.ultimoGravado, consulta: d.consulta, ultimo: ultimo }) + ' O mês corrente não entra, porque o Banco Central o publica com valor parcial.', type: String, columnSpan: 13, wrap: true, alignVertical: 'top', height: 32 }], 13));
    t.push(linha([{ value: 'Consulta pública: https://api.bcb.gov.br/dados/serie/bcdata.sgs.4390/dados?formato=json', type: String, columnSpan: 13 }], 13));
    t.push(linha([], 13));
    t.push(['Ano'].concat(MESES).map(function (x, i) { return mais({ value: x, type: String }, mais(cabeca, i ? {} : { align: 'left' })); }));
    for (var a = T.ano; a <= +ultimo.slice(0, 4); a++) {
      var l = [mais({ value: a, type: Number, format: '0', fontWeight: 'bold', align: 'left' }, fio)];
      for (var k = 1; k <= 12; k++) { var v = d.taxas[a + '-' + ('0' + k).slice(-2)]; l.push(v === undefined ? mais({ value: ' ', type: String }, fio) : num(v / 10000, TAXA, null, fio)); }
      t.push(l);
    }
    var fimTaxas = t.length;

    /* ---------- aba Regra ---------- */
    var g = [];
    var par = function (a, b, alto) { g.push([mais({ value: a, type: String, fontWeight: 'bold', textColor: COR.cinza, height: alto || 18 }, mais(corrido, fio)), mais({ value: b, type: String }, mais(corrido, fio))]); };
    g.push(linha([{ value: 'A regra desta conta', type: String, columnSpan: 2, fontWeight: 'bold', fontSize: 15, textColor: COR.bronze, height: 26, alignVertical: 'center' }], 2));
    g.push(linha([], 2));
    par('O que a conta faz', 'Atualiza pela Selic o principal de um tributo federal: o débito pago em atraso, ou o valor pago a mais que vai ser restituído ou compensado.', 34);
    par('Como a Selic entra', 'A Selic é somada mês a mês, sem juros sobre juros. O mês do vencimento, ou o do pagamento a maior, fica de fora. Entram as taxas do mês seguinte até o mês anterior ao do pagamento, e o mês do pagamento entra com 1% fixo, qualquer que seja o dia. Quem paga no mesmo mês do vencimento não deve juros. Quem paga no mês seguinte deve só o 1%.', 62);
    par('Base legal do débito', 'Lei 9.430/1996, art. 61, § 3º. A multa de mora, que esta conta não calcula, está nos §§ 1º e 2º do mesmo artigo. A LC 214/2025, art. 29, § 2º, repete o desenho dos juros para o IBS e a CBS.', 48);
    par('Base legal do crédito', 'Lei 9.250/1995, art. 39, § 4º, com o começo da contagem fixado pela Lei 9.532/1997, art. 73. IN RFB 2.055/2021, arts. 148 a 151. A Selic conta do mês seguinte ao mês informado como o do pagamento a maior. Em alguns créditos o mês a informar é outro (art. 149): no saldo negativo de IRPJ e de CSLL, o mês em que terminou o período de apuração; no imposto de renda a restituir da pessoa física, o último mês do prazo de entrega da declaração.', 76);
    par('O que a conta cobre', 'Principal e juros Selic de um pagamento, de janeiro de 1998 em diante. Pagamentos feitos em meses diferentes pedem uma conta para cada mês.', 34);
    par('O que a conta não cobre', 'Multa de mora, multa de ofício e encargo legal da dívida ativa. Tributo estadual e municipal, que segue a lei de cada lugar. Atualização de valores em processo cível, trabalhista ou previdenciário. Precatório e requisição de pequeno valor. Crédito com outra contagem, como o ressarcimento de IPI, PIS e Cofins e a retenção previdenciária na cessão de mão de obra. Vencimento ou pagamento anterior a janeiro de 1998.', 76);
    par('Arredondamento', 'Dinheiro com duas casas. Os juros acumulados de cada linha são o valor original vezes a taxa acumulada, arredondados no centavo. O juro do mês é a diferença entre o acumulado do mês e o do mês anterior, e por isso a coluna soma exatamente o total. A página faz a mesma conta em centavos inteiros. O arredondamento de um sistema oficial pode variar em centavos.' + (exato ? ' Nesta planilha os valores passam de 15 algarismos, que é o limite do arredondamento do Excel, e por isso a fórmula dos juros foi escrita em centavos inteiros, com INT, para dar o mesmo centavo da página.' : ''), exato ? 90 : 62);
    par('Taxas', 'Banco Central do Brasil, SGS, série 4390 (Selic acumulada no mês). De janeiro de 1998 a novembro de 2026, a série foi comparada mês a mês com a tabela de Selic acumulada da Receita Federal (Sicalc), em 31/12/2026, e coincidiu em todos os meses.', 48);
    par('Regra conferida em', br(d.conferida));
    par('Versão', 'Conta ' + d.versaoConta + ', planilha ' + VERSAO + '. Arquivo gerado em ' + dia(quando) + ', às ' + hora(quando) + '.');
    par('Endereço da página', pagina);
    par('Valor oficial', 'O valor do Darf, com a multa de mora, sai do Sicalc, da Receita Federal: https://sicalc.receita.fazenda.gov.br/sicalc/principal', 34);
    par('Fontes', 'https://www.planalto.gov.br/ccivil_03/leis/l9430.htm | https://www.planalto.gov.br/ccivil_03/leis/l9250.htm | https://www.planalto.gov.br/ccivil_03/leis/l9532.htm | https://sicalc.receita.fazenda.gov.br/sicalc/selic/consulta | https://dadosabertos.bcb.gov.br/dataset/4390-taxa-de-juros---selic-acumulada-no-mes', 62);
    par('Aviso', AVISO, 34);
    var fimRegra = g.length;

    var rodape = function (centro) { return '&L&8' + pagina.replace(/^https?:\/\//, '') + '&C&8' + centro + '&R&8Página &P de &N'; };
    return {
      nome: nomeArquivo(d.inicio, d.fim),
      titulo: 'Memória de cálculo Selic, ' + curto(d.inicio) + ' a ' + curto(d.fim),
      criada: quando,
      exato: exato,
      folhas: [
        { sheet: 'Memória', data: m, orientation: 'landscape', stickyRowsCount: M.cabeca, showGridLines: false,
          columns: [{ width: 14 }, { width: 15 }, { width: 15 }, { width: Math.max(17, dinheiro) }, { width: Math.max(21, dinheiro) }, { width: Math.max(20, dinheiro) }, { width: Math.max(20, dinheiro) }, { width: 43 }],
          sx: { area: 'A1:H' + fimMemoria, titulos: M.cabeca, rodape: rodape('Memória de cálculo Selic, estimativa informativa') } },
        { sheet: 'Taxas', data: t, orientation: 'landscape', stickyRowsCount: T.cabeca, showGridLines: false,
          columns: [{ width: 9 }].concat(MESES.map(function () { return { width: 9 }; })),
          sx: { area: 'A1:M' + fimTaxas, titulos: T.cabeca, umaFolha: true, rodape: rodape('Selic acumulada no mês, Banco Central, SGS 4390') } },
        { sheet: 'Regra', data: g, orientation: 'landscape', showGridLines: false,
          columns: [{ width: 26 }, { width: 110 }],
          sx: { area: 'A1:B' + fimRegra, rodape: rodape('Regra da conta, conferida em ' + br(d.conferida)) } }
      ]
    };
  }

  /* O que a biblioteca não faz sozinha, escrito direto no XML do arquivo: área de impressão, cabeçalho da tabela repetido em cada folha,
     A4 ajustado à largura, rodapé com a página, e título e assunto do arquivo (autor fica em branco). */
  function xml(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function recurso(planilha) {
    return { files: {
      transform: {
        'xl/worksheets/sheet{id}.xml': { transform: function (s, o) {
          var sx = o && o.sx; if (!sx) return s;
          s = s.replace(/<sheetPr[^>]*\/>|<sheetPr[^>]*>[\s\S]*?<\/sheetPr>/, '');
          s = s.replace(/(<worksheet[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
          s = s.replace(/<pageMargins[^>]*\/>/, '<printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.75" header="0.3" footer="0.35"/>');
          s = s.replace(/<pageSetup[^>]*\/>/, '<pageSetup paperSize="9" orientation="' + (o.orientation || 'portrait') + '" fitToWidth="1" fitToHeight="' + (sx.umaFolha ? 1 : 0) + '"/><headerFooter><oddFooter>' + xml(sx.rodape) + '</oddFooter></headerFooter>');
          return s;
        } },
        'xl/workbook.xml': { transform: function (s, folhas) {
          var nomes = '';
          folhas.forEach(function (f, i) {
            if (!f.sx) return;
            var q = "'" + String(f.sheet).replace(/'/g, "''") + "'!";
            nomes += '<definedName name="_xlnm.Print_Area" localSheetId="' + i + '">' + xml(q + f.sx.area.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')) + '</definedName>';
            if (f.sx.titulos) nomes += '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">' + xml(q + '$' + f.sx.titulos + ':$' + f.sx.titulos) + '</definedName>';
          });
          if (!nomes) return s;
          nomes = '<definedNames>' + nomes + '</definedNames>';
          if (/<definedNames\s*\/>/.test(s)) return s.replace(/<definedNames\s*\/>/, nomes);
          if (/<definedNames>/.test(s)) return s.replace(/<definedNames>[\s\S]*?<\/definedNames>/, nomes);
          return s.replace(/<calcPr/, nomes + '<calcPr');
        } },
        '[Content_Types].xml': { insert: function () { return '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'; } },
        '_rels/.rels': { insert: function () { return '<Relationship Id="rId-sx-core" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'; } }
      },
      write: { files: function () {
        var z = planilha.criada.toISOString().replace(/\.\d+Z$/, 'Z');
        return { 'docProps/core.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
          '<dc:title>' + xml(planilha.titulo) + '</dc:title><dc:subject>Atualização de tributo federal pela Selic</dc:subject><dc:creator></dc:creator>' +
          '<dcterms:created xsi:type="dcterms:W3CDTF">' + z + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + z + '</dcterms:modified></cp:coreProperties>' };
      } }
    } };
  }

  /* escritor: a função writeXlsxFile da biblioteca. Sem Web Worker: o arquivo é pequeno e assim nada depende de blob: nem de CSP.
     Devolve o que a biblioteca devolve: { toBlob(), toArrayBuffer(), toFile(nome) }. */
  function gerar(escritor, d) {
    var planilha = montar(d);
    var saida = escritor(planilha.folhas, { worker: false, fontFamily: 'Calibri', fontSize: 11, features: [recurso(planilha)] });
    saida.nome = planilha.nome;
    return saida;
  }

  var api = { VERSAO: VERSAO, AVISO: AVISO, M: M, T: T, montar: montar, gerar: gerar, nomeArquivo: nomeArquivo, celulaTaxa: celulaTaxa, limpar: limpar, iso: iso };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.SelicExcel = api;
})(this);
