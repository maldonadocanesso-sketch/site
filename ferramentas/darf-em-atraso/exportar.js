/* A memória do Darf em atraso em .xlsx. Sem página: roda no navegador e no node (design/ferramentas/darf-excel.test.mjs).
   Segue o desenho da planilha da Selic (../selic/exportar.js): três abas (Darf, Juros, Regra) para a write-excel-file 4.1.24, que fica
   em assets/js/vendor/write-excel-file/ e só é carregada no clique do botão. Cada célula de conta leva a fórmula e o valor já calculado
   pela conta.js: quem abre no Excel refaz a conta, quem abre em leitor que não calcula ainda vê o número.
   Arredondamento: a página calcula em centavos inteiros, Math.round(centavos * percentual / 10000). A planilha usa ROUND(valor * percentual; 2).
   Os dois dão o mesmo centavo enquanto o produto cabe nos 15 algarismos que o ARRED do Excel enxerga. montar() refaz cada célula como
   o Excel faria e, se alguma não der o centavo da página, troca as fórmulas pela forma em centavos inteiros, com INT.
   As fórmulas só usam IF, ROUND, SUM e INT, para abrir igual no Excel, no LibreOffice e no Google Planilhas. */
(function (raiz) {
  var VERSAO = '1.0.0';
  var PAGINA = 'https://rafaelcanesso.com/ferramentas/darf-em-atraso/';
  var AVISO = 'Estimativa informativa, feita com os dados digitados. Não é parecer nem substitui a conferência do caso por profissional habilitado.';
  var SICALC = 'O valor oficial do Darf sai do Sicalc, da Receita Federal: https://sicalc.receita.fazenda.gov.br/sicalc/principal';
  var COR = { bronze: '#A6370B', papel: '#E2DCD0', claro: '#F6F3EC', linha: '#B8AE9C', tinta: '#14110E', cinza: '#55504A' };
  var REAIS = '"R$" #,##0.00', PCT = '0.00%', DATA = 'dd/mm/yyyy', MES = 'mm/yyyy';
  var SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  /* onde cada coisa mora na aba Darf; as fórmulas apontam para cá */
  var L = { contribuinte: 4, codigo: 5, periodo: 6, observacao: 7, valor: 9, vencimento: 10, inicio: 11, pagamento: 12, dias: 13, porDia: 14, limite: 15,
    pct: 16, multa: 17, taxa: 18, juros: 19, total: 20, pagina: 21, leiDias: 23, leiPct: 24, leiMulta: 25, leiTotal: 26, cabeca: 28, primeira: 29 };
  /* e na aba Juros */
  var J = { cabeca: 4, primeira: 5 };

  function br(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }
  function curto(m) { return m.slice(5) + '/' + m.slice(0, 4); }
  function dia(d) { return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function hora(d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function data(isoOuMes) { return new Date(Date.UTC(+isoOuMes.slice(0, 4), +isoOuMes.slice(5, 7) - 1, +(isoOuMes.slice(8, 10) || 1))); }
  function semana(iso) { return SEMANA[data(iso).getUTCDay()]; }
  function limpar(t, max) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
  function arredExcel(x) { return Math.round(Number((x * 100).toPrecision(15))); }
  function exata(valor, pct) {
    var n = 'ROUND(' + valor + '*100,0)*ROUND(' + pct + '*10000,0)';
    return '(INT(' + n + '/10000)+IF(' + n + '-INT(' + n + '/10000)*10000>=5000,1,0))/100';
  }
  function nomeArquivo(v, p) { return 'darf-em-atraso-' + v + '-' + p + '.xlsx'; }
  function comprimento(centavos) { var i = String(Math.floor(Math.abs(centavos) / 100)); return 3 + i.length + Math.floor((i.length - 1) / 3) + 3; }

  function mais(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  function num(v, formato, formula, e) { var c = { value: v, type: Number, format: formato }; if (formula) c.formula = formula; return mais(c, e); }
  function quando(iso, e) { return mais({ value: data(iso), type: Date, format: DATA, align: 'right' }, e); }
  function linha(celulas, n) { while (celulas.length < n) celulas.push(null); return celulas; }

  var rotulo = { fontWeight: 'bold', textColor: COR.cinza, alignVertical: 'top' };
  var cabeca = { fontWeight: 'bold', backgroundColor: COR.papel, textColor: COR.tinta, align: 'right', alignVertical: 'center', wrap: true, bottomBorderStyle: 'thin', bottomBorderColor: COR.bronze, topBorderStyle: 'thin', topBorderColor: COR.bronze };
  var fio = { bottomBorderStyle: 'hair', bottomBorderColor: COR.linha };
  var soma = { fontWeight: 'bold', topBorderStyle: 'double', topBorderColor: COR.tinta };
  var corrido = { wrap: true, alignVertical: 'top' };
  var nota = { textColor: COR.cinza, wrap: true, alignVertical: 'top', indent: 1 };
  var titulo = { fontWeight: 'bold', fontSize: 15, textColor: COR.bronze, height: 26, alignVertical: 'center' };

  /* d: { centavos, vencimento, pagamento, resultado (o retorno de Darf.calcular), caso: { contribuinte, codigo, periodo, observacao },
          ultimaTaxa: 'AAAA-MM', gravado: 'AAAA-MM-DD', consulta: Date ou null, geradaEm: Date, versaoConta, conferida: 'AAAA-MM-DD', pagina } */
  function montar(d) {
    var r = d.resultado, c = d.centavos, caso = d.caso || {}, pagina = d.pagina || PAGINA, agora = d.geradaEm || new Date();
    var nd = r.linhas.length, nm = r.meses.length, B = function (l) { return '$B$' + l; };
    var jurosDe = function (acum) { return Math.round(c * acum / 10000); };
    var exato = [r.pct, r.lei.pct].concat(r.linhas.map(function (l) { return l.pct; }), r.meses.map(function (l) { return l.acumulada; }))
      .some(function (p) { return arredExcel((c / 100) * (p / 10000)) !== Math.round(c * p / 10000); });
    var vezes = function (valor, pct) { return exato ? exata(valor, pct) : 'ROUND(' + valor + '*' + pct + ',2)'; };
    var pctDe = function (dias) { return 'IF(ROUND(' + dias + '*' + B(L.porDia) + ',4)>=' + B(L.limite) + ',' + B(L.limite) + ',ROUND(' + dias + '*' + B(L.porDia) + ',4))'; };
    var dinheiro = Math.max(18, comprimento(r.total) + 2);
    var fimJuros = J.primeira + nm - 1, totJuros = J.primeira + nm;

    /* ---------- aba Darf ---------- */
    var m = [];
    m.push(linha([mais({ value: 'Memória de cálculo: Darf em atraso, multa de mora e juros Selic', type: String, columnSpan: 3 }, titulo)], 3));
    m.push(linha([mais({ value: 'Regra aplicada: tributo federal pago depois do vencimento. Multa de mora de 0,33% por dia de atraso, limitada a 20%, e juros pela Selic somada mês a mês, do mês seguinte ao do vencimento até o mês anterior ao do pagamento, mais 1% no mês do pagamento (Lei 9.430/1996, art. 61). Multa e juros são calculados sobre o principal.', type: String, columnSpan: 3, height: 48 }, corrido)], 3));
    m.push(linha([], 3));
    var par = function (a, b, n) { m.push([mais({ value: a, type: String }, rotulo), b, n ? mais({ value: n, type: String }, nota) : null]); };
    var texto = function (t, max) { t = limpar(t, max); return t ? mais({ value: t, type: String, columnSpan: 2 }, corrido) : null; };
    par('Contribuinte', texto(caso.contribuinte, 100));
    par('Código de receita', texto(caso.codigo, 40));
    par('Período de apuração', texto(caso.periodo, 40));
    par('Observação', texto(caso.observacao, 240));
    m.push(linha([], 3));
    par('Principal (R$)', num(c / 100, REAIS, null, { fontWeight: 'bold', backgroundColor: COR.claro, borderStyle: 'thin', borderColor: COR.bronze }), 'Só o tributo, sem multa nem juros. Troque este valor e a planilha refaz a conta.');
    par('Vencimento', quando(d.vencimento), semana(d.vencimento));
    par('Primeiro dia contado na multa', quando(r.inicio), semana(r.inicio) + (r.ajustado ? ', informado por quem fez a conta (a página sugeria ' + br(r.sugerido) + ')' : ', primeiro dia útil depois do vencimento, como a Receita Federal conta'));
    par('Pagamento', quando(d.pagamento), semana(d.pagamento));
    par('Dias de atraso', num(r.dias, '0', 'IF(B' + L.pagamento + '>=B' + L.inicio + ',B' + L.pagamento + '-B' + L.inicio + '+1,0)'), 'Dias corridos, do primeiro dia contado até o dia do pagamento, com os dois.');
    par('Multa por dia', num(0.0033, PCT), 'Lei 9.430/1996, art. 61, caput.');
    par('Limite da multa', num(0.2, PCT), 'Lei 9.430/1996, art. 61, § 2º. É atingido no 61º dia.');
    par('Percentual da multa', num(r.pct / 10000, PCT, pctDe('B' + L.dias)));
    par('Multa de mora (R$)', num(r.multa / 100, REAIS, vezes('B' + L.valor, 'B' + L.pct)));
    par('Selic acumulada', nm ? num(r.taxa / 10000, PCT, 'Juros!C' + totJuros) : num(0, PCT), nm ? 'Soma simples, mês a mês, na aba Juros.' : 'Pagamento no mês do vencimento: não há juros.');
    par('Juros de mora (R$)', num(r.juros / 100, REAIS, vezes('B' + L.valor, 'B' + L.taxa)));
    par('Total a pagar (R$)', num(r.total / 100, REAIS, 'ROUND(B' + L.valor + '+B' + L.multa + '+B' + L.juros + ',2)', { fontWeight: 'bold', topBorderStyle: 'thin', topBorderColor: COR.tinta }));
    m.push([mais({ value: 'Total calculado na página (R$)', type: String }, rotulo), num(r.total / 100, REAIS, null, { textColor: COR.cinza }),
      { value: 'confere com a fórmula', type: String, formula: 'IF(B' + L.total + '=B' + L.pagina + ',"confere com a fórmula","planilha alterada depois de gerada")', textColor: COR.cinza, fontStyle: 'italic', indent: 1 }]);
    m.push(linha([mais({ value: 'A outra leitura: o art. 61, § 1º, ao pé da letra, conta do primeiro dia subsequente ao vencimento, útil ou não. A Receita conta do primeiro dia útil. As linhas abaixo mostram quanto daria pela letra da lei.', type: String, columnSpan: 3, height: 34, textColor: COR.cinza }, corrido)], 3));
    par('Dias pela letra da lei', num(r.lei.dias, '0', 'IF(B' + L.pagamento + '>=B' + L.vencimento + ',B' + L.pagamento + '-B' + L.vencimento + ',0)'), 'Do dia seguinte ao vencimento até o dia do pagamento.');
    par('Percentual pela letra da lei', num(r.lei.pct / 10000, PCT, pctDe('B' + L.leiDias)));
    par('Multa pela letra da lei (R$)', num(r.lei.multa / 100, REAIS, vezes('B' + L.valor, 'B' + L.leiPct)));
    par('Total pela letra da lei (R$)', num(r.lei.total / 100, REAIS, 'ROUND(B' + L.valor + '+B' + L.leiMulta + '+B' + L.juros + ',2)'), r.difere ? 'Diferente do total de cima, porque há dia não útil logo depois do vencimento.' : 'Igual ao total de cima.');
    m.push(linha([], 3));
    m.push(['Dia de atraso', 'Data', 'Percentual e multa acumulada'].map(function (t, i) { return mais({ value: t, type: String, height: 24 }, mais(cabeca, i ? {} : { align: 'left' })); }));
    /* a tabela dia a dia ocupa A (número do dia), B (data) e C (percentual e valor, em texto, porque a coluna C é a das notas) */
    r.linhas.forEach(function (l) {
      m.push([mais({ value: l.n, type: Number, format: '0', align: 'left' }, fio), quando(l.dia, fio),
        mais({ value: (l.pct / 100).toFixed(2).replace('.', ',') + '%, R$ ' + (l.multa / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (l.pct >= 2000 ? ' (limite de 20%)' : ''), type: String, align: 'right' }, fio)]);
    });
    if (!nd) m.push(linha([{ value: r.atraso ? 'Nenhum dia contado: o pagamento veio antes do primeiro dia útil depois do vencimento.' : 'Pagamento no dia do vencimento: não há multa.', type: String, columnSpan: 3 }], 3));
    else if (r.dias > nd) m.push(linha([{ value: 'Do 61º dia em diante a multa fica nos 20%. Atraso total: ' + r.dias + ' dias.', type: String, columnSpan: 3, textColor: COR.cinza }], 3));
    m.push(linha([], 3));
    var pe = function (t, alto) { m.push(linha([mais({ value: t, type: String, columnSpan: 3, height: alto || 30, textColor: COR.cinza }, corrido)], 3)); };
    pe('Como ler: as células de conta são fórmulas ligadas ao principal (B' + L.valor + '), às três datas e à aba Juros. A linha "Total calculado na página" guarda o valor do dia da geração, fixo, para conferência. A tabela dia a dia é a fotografia da conta feita na página e não muda com as fórmulas.', 46);
    pe(AVISO + ' Regra conferida em ' + br(d.conferida) + '. ' + SICALC, 46);
    pe('Gerada em ' + dia(agora) + ', às ' + hora(agora) + ', em ' + pagina + ' (conta ' + d.versaoConta + ', planilha ' + VERSAO + ').');
    var fimDarf = m.length;

    /* ---------- aba Juros ---------- */
    var j = [];
    j.push(linha([mais({ value: 'Juros de mora: Selic mês a mês', type: String, columnSpan: 5 }, titulo)], 5));
    j.push(linha([mais({ value: 'A Selic entra em soma simples, sem juros sobre juros. O mês do vencimento fica de fora, entram os meses seguintes até o anterior ao do pagamento, e o mês do pagamento entra com 1% fixo (Lei 9.430/1996, art. 61, § 3º). Taxas do Banco Central do Brasil, SGS, série 4390, gravadas na página em ' + br(d.gravado) + (d.consulta ? ' e completadas na API do Banco Central em ' + dia(d.consulta) : '') + '. Último mês fechado: ' + curto(d.ultimaTaxa) + '.', type: String, columnSpan: 5, height: 62 }, corrido)], 5));
    j.push(linha([], 5));
    j.push(['Competência', 'Taxa do mês', 'Taxa acumulada', 'Juros acumulados (R$)', 'De onde vem a taxa'].map(function (t, i) { return mais({ value: t, type: String, height: 30 }, mais(cabeca, i === 0 ? { align: 'left' } : i === 4 ? { align: 'left', indent: 1 } : {})); }));
    r.meses.forEach(function (l, i) {
      var k = J.primeira + i;
      j.push([mais({ value: data(l.mes), type: Date, format: MES, align: 'left' }, fio), num(l.taxa / 10000, PCT, null, fio),
        num(l.acumulada / 10000, PCT, 'ROUND(SUM($B$' + J.primeira + ':B' + k + '),4)', fio),
        num(jurosDe(l.acumulada) / 100, REAIS, vezes('Darf!' + B(L.valor), 'C' + k), fio),
        mais({ value: l.final ? '1% do mês do pagamento, fixo' : 'Banco Central, SGS 4390', type: String, textColor: COR.cinza, indent: 1 }, fio)]);
    });
    if (nm) j.push([mais({ value: 'Total', type: String }, soma), num(r.taxa / 10000, PCT, 'ROUND(SUM(B' + J.primeira + ':B' + fimJuros + '),4)', soma),
      num(r.taxa / 10000, PCT, 'C' + fimJuros, soma), num(r.juros / 100, REAIS, 'D' + fimJuros, soma),
      mais({ value: nm + (nm === 1 ? ' mês' : ' meses') + ' de juros', type: String, textColor: COR.cinza, indent: 1 }, soma)]);
    else j.push(linha([{ value: 'Pagamento no mesmo mês do vencimento: não há juros de mora. Fica só a multa.', type: String, columnSpan: 5 }], 5));
    var fimAbaJuros = j.length;

    /* ---------- aba Regra ---------- */
    var g = [];
    var reg = function (a, b, alto) { g.push([mais({ value: a, type: String, fontWeight: 'bold', textColor: COR.cinza, height: alto || 18 }, mais(corrido, fio)), mais({ value: b, type: String }, mais(corrido, fio))]); };
    g.push(linha([mais({ value: 'A regra desta conta', type: String, columnSpan: 2 }, titulo)], 2));
    g.push(linha([], 2));
    reg('O que a conta faz', 'Calcula a multa de mora e os juros de um tributo federal pago por Darf depois do vencimento, em pagamento espontâneo.', 34);
    reg('Multa de mora', '0,33% por dia de atraso, limitada a 20% (Lei 9.430/1996, art. 61, caput e § 2º). O limite é atingido no 61º dia, porque 60 dias dão 19,80% e 61 dariam 20,13%.', 34);
    reg('Como os dias são contados', 'A lei manda contar do primeiro dia subsequente ao do vencimento até o dia do pagamento (art. 61, § 1º). A Receita Federal, na página "Como calcular multa de mora" e no glossário do Sicalc, começa a contagem no primeiro dia útil depois do vencimento e depois soma os dias corridos. As duas contagens só dão número diferente quando há sábado, domingo ou feriado logo depois do vencimento. Esta planilha usa a contagem da Receita no total e mostra a outra ao lado.', 90);
    reg('Dia útil', 'A página pula sábado, domingo e os feriados nacionais de data fixa (Lei 662/1949, art. 1º; Lei 6.802/1980; Lei 14.759/2023). Feriado estadual ou municipal e dia sem expediente bancário, como o carnaval e a Sexta-Feira da Paixão, não são reconhecidos: quem faz a conta informa o primeiro dia contado.', 62);
    reg('Juros de mora', 'Selic somada mês a mês, do mês seguinte ao do vencimento até o mês anterior ao do pagamento, mais 1% no mês do pagamento (Lei 9.430/1996, art. 61, § 3º). Pagamento no mês do vencimento não tem juros.', 48);
    reg('Base de cálculo', 'Multa e juros incidem sobre o principal. Os juros não incidem sobre a multa de mora.', 20);
    reg('O que a conta não cobre', 'Multa de ofício e tributo lançado em auto de infração. Multa por atraso na entrega de declaração. Débito inscrito em dívida ativa da União. Quotas do IRPF, do IRPJ e do ITR, que têm juros próprios. Simples Nacional, cuja guia sai do sistema do Simples. Tributo estadual e municipal. IBS e CBS. Débito com exigibilidade suspensa por decisão judicial. Vencimento anterior a janeiro de 1998.', 76);
    reg('Arredondamento', 'Dinheiro com duas casas, metade para cima. A página faz a mesma conta em centavos inteiros. O arredondamento do sistema oficial pode variar em centavos.' + (exato ? ' Nesta planilha os valores passam de 15 algarismos, o limite do arredondamento do Excel, e por isso as fórmulas foram escritas em centavos inteiros, com INT.' : ''), exato ? 62 : 34);
    reg('Taxas', 'Banco Central do Brasil, SGS, série 4390 (Selic acumulada no mês). De janeiro de 1998 a novembro de 2026 a série foi comparada com a tabela de Selic acumulada da Receita Federal (Sicalc) e coincidiu em todos os meses.', 48);
    reg('Regra conferida em', br(d.conferida));
    reg('Versão', 'Conta ' + d.versaoConta + ', planilha ' + VERSAO + '. Arquivo gerado em ' + dia(agora) + ', às ' + hora(agora) + '.');
    reg('Endereço da página', pagina);
    reg('Valor oficial', SICALC, 34);
    reg('Fontes', 'https://www.planalto.gov.br/ccivil_03/leis/l9430.htm | https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/pagamentos-e-parcelamentos/pagamento-em-atraso | https://sicalc.receita.fazenda.gov.br/sicalc/glossario | https://dadosabertos.bcb.gov.br/dataset/4390-taxa-de-juros---selic-acumulada-no-mes', 62);
    reg('Aviso', AVISO, 34);
    var fimRegra = g.length;

    var rodape = function (centro) { return '&L&8' + pagina.replace(/^https?:\/\//, '') + '&C&8' + centro + '&R&8Página &P de &N'; };
    return {
      nome: nomeArquivo(d.vencimento, d.pagamento),
      titulo: 'Darf em atraso, vencimento em ' + br(d.vencimento) + ' e pagamento em ' + br(d.pagamento),
      criada: agora, exato: exato,
      folhas: [
        { sheet: 'Darf', data: m, orientation: 'portrait', showGridLines: false, columns: [{ width: 32 }, { width: dinheiro }, { width: 62 }],
          sx: { area: 'A1:C' + fimDarf, rodape: rodape('Darf em atraso, estimativa informativa') } },
        { sheet: 'Juros', data: j, orientation: 'portrait', stickyRowsCount: J.cabeca, showGridLines: false, columns: [{ width: 14 }, { width: 14 }, { width: 16 }, { width: Math.max(22, dinheiro) }, { width: 34 }],
          sx: { area: 'A1:E' + fimAbaJuros, titulos: J.cabeca, rodape: rodape('Juros Selic, Banco Central, SGS 4390') } },
        { sheet: 'Regra', data: g, orientation: 'landscape', showGridLines: false, columns: [{ width: 26 }, { width: 110 }],
          sx: { area: 'A1:B' + fimRegra, rodape: rodape('Regra da conta, conferida em ' + br(d.conferida)) } }
      ]
    };
  }

  /* O que a biblioteca não faz sozinha, escrito direto no XML do arquivo: área de impressão, cabeçalho repetido, A4 ajustado à largura,
     rodapé com a página, e título do arquivo (autor fica em branco). Mesmo recurso da planilha da Selic. */
  function xml(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function recurso(planilha) {
    return { files: {
      transform: {
        'xl/worksheets/sheet{id}.xml': { transform: function (s, o) {
          var sx = o && o.sx; if (!sx) return s;
          s = s.replace(/<sheetPr[^>]*\/>|<sheetPr[^>]*>[\s\S]*?<\/sheetPr>/, '');
          s = s.replace(/(<worksheet[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
          s = s.replace(/<pageMargins[^>]*\/>/, '<printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.75" header="0.3" footer="0.35"/>');
          s = s.replace(/<pageSetup[^>]*\/>/, '<pageSetup paperSize="9" orientation="' + (o.orientation || 'portrait') + '" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>' + xml(sx.rodape) + '</oddFooter></headerFooter>');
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
        '_rels/.rels': { insert: function () { return '<Relationship Id="rId-dx-core" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'; } }
      },
      write: { files: function () {
        var z = planilha.criada.toISOString().replace(/\.\d+Z$/, 'Z');
        return { 'docProps/core.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
          '<dc:title>' + xml(planilha.titulo) + '</dc:title><dc:subject>Multa de mora e juros Selic de tributo federal em atraso</dc:subject><dc:creator></dc:creator>' +
          '<dcterms:created xsi:type="dcterms:W3CDTF">' + z + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + z + '</dcterms:modified></cp:coreProperties>' };
      } }
    } };
  }

  /* escritor: a função writeXlsxFile da biblioteca. Devolve { toBlob(), toArrayBuffer(), toFile(nome) } e o nome do arquivo. */
  function gerar(escritor, d) {
    var planilha = montar(d);
    var saida = escritor(planilha.folhas, { worker: false, fontFamily: 'Calibri', fontSize: 11, features: [recurso(planilha)] });
    saida.nome = planilha.nome;
    return saida;
  }

  var api = { VERSAO: VERSAO, AVISO: AVISO, L: L, J: J, montar: montar, gerar: gerar, nomeArquivo: nomeArquivo, limpar: limpar };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.DarfExcel = api;
})(this);
