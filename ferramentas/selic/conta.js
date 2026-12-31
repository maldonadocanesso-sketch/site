/* A conta da Selic de tributo federal. Sem página: roda no navegador e no node (design/ferramentas/selic.test.mjs).
   Taxas em centésimos de ponto (1,07% = 107) e dinheiro em centavos, para somar só números inteiros. */
(function (raiz) {
  var SERIE = 4390;   /* SGS do Banco Central: Selic acumulada no mês, em % */
  var PRIMEIRO = '1998-01';   /* antes disso o começo da contagem do crédito era outro (IN RFB 2.055/2021, art. 149, § 1º) */
  var VERSAO = '1.0.0';       /* sobe quando a função calcular mudar; vai gravada na planilha (exportar.js) */
  var CONFERIDA = '2026-12-31';   /* dia em que a regra foi relida na lei e na tabela da Receita */

  function soma(mes, n) {
    var p = mes.split('-'), t = +p[0] * 12 + +p[1] - 1 + n;
    return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2);
  }
  /* de {1998: [267, ...]} para {'1998-01': 267, ...} */
  function abrir(anos) {
    var t = {};
    Object.keys(anos).forEach(function (a) { anos[a].forEach(function (v, i) { t[a + '-' + ('0' + (i + 1)).slice(-2)] = v; }); });
    return t;
  }
  function ultimo(taxas) { return Object.keys(taxas).sort().pop(); }

  /* inicio: mês do vencimento ou do pagamento a maior. fim: mês em que se paga, restitui ou compensa.
     Entra a Selic de cada mês entre os dois, sem os extremos, e 1% no mês final. Soma simples. */
  function calcular(centavos, inicio, fim, taxas) {
    if (inicio < PRIMEIRO) return { erro: 'antigo' };
    if (fim < inicio) return { erro: 'ordem' };
    var linhas = [], total = 0;
    for (var m = soma(inicio, 1); m < fim; m = soma(m, 1)) {
      if (taxas[m] === undefined) return { erro: 'falta', mes: m };
      total += taxas[m];
      linhas.push({ mes: m, taxa: taxas[m], acumulada: total });
    }
    if (fim > inicio) { total += 100; linhas.push({ mes: fim, taxa: 100, acumulada: total, final: true }); }
    var juros = Math.round(centavos * total / 10000);
    return { linhas: linhas, taxa: total, juros: juros, total: centavos + juros };
  }

  /* Junta às taxas gravadas as que vieram da API. O Banco Central publica o mês corrente ainda aberto, com o valor
     parcial dos dias já corridos, e ele sempre é o último da série. Por isso o último é descartado.
     Só entra mês novo em sequência. Se algum mês já gravado vier diferente, nada entra e a conta avisa. */
  function juntar(taxas, serie) {
    if (!Array.isArray(serie) || serie.length < 2) throw new Error('série vazia');
    var novas = {}, k;
    for (k in taxas) novas[k] = taxas[k];
    serie.slice(0, -1).forEach(function (x) {
      var d = /^\d{2}\/(\d{2})\/(\d{4})$/.exec(x.data), v = Math.round(parseFloat(x.valor) * 100);
      if (!d || !(v >= 0 && v < 1000)) throw new Error('série em formato inesperado');
      var m = d[2] + '-' + d[1];
      if (novas[m] !== undefined) { if (novas[m] !== v) throw new Error('taxa diferente em ' + m); }
      else if (soma(ultimo(novas), 1) === m) novas[m] = v;
      else throw new Error('mês fora de sequência: ' + m);
    });
    return novas;
  }

  var api = { SERIE: SERIE, PRIMEIRO: PRIMEIRO, VERSAO: VERSAO, CONFERIDA: CONFERIDA, soma: soma, abrir: abrir, ultimo: ultimo, calcular: calcular, juntar: juntar };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.Selic = api;
})(this);
