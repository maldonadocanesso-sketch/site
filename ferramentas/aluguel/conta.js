/* IBS e CBS sobre aluguel (LC 214/2025, arts. 251 a 261 e 487; Decreto 12.955/2026).
   Valores em centavos, alíquotas em centésimos de ponto percentual. Sem acesso à página: serve também ao teste em node.
   Os três valores corrigidos pelo IPCA são os de referência, de outubro de 2026: trocar aqui quando saírem os oficiais. */
(function (raiz, fazer) { if (typeof module === 'object' && module.exports) module.exports = fazer(); else raiz.Aluguel = fazer(); })(this, function () {
  'use strict';
  var P = {
    limiteAnterior: 26050000,  /* art. 251, § 1º, I, a: R$ 240 mil corrigidos */
    limiteNoAno: 31260000,     /* art. 251, § 2º, II: o limite mais 20% */
    redutor: 65100,            /* art. 260: R$ 600 por mês e por imóvel residencial, corrigidos */
    cheia2027: 1050,           /* CBS 10,4% e IBS 0,1% */
    cheia2033: 2650,           /* hipótese: o teto do art. 475, § 11 */
    reducaoComum: 70,          /* art. 261, parágrafo único */
    reducaoTemporada: 40,      /* arts. 253 e 281 */
    opcaoAntiga: 365           /* art. 487 */
  };
  var aliquota = function (cheia, reducao) { return cheia * (100 - reducao) / 100; };
  var imposto = function (base, taxa) { return Math.round(base * taxa / 10000); };

  /* cada tipo é { n: imóveis, valor: aluguel mensal somado, em centavos } */
  function calcular(e) {
    var tipos = ['residencial', 'comercial', 'temporada'], n = 0, mes = 0, falta = null;
    tipos.forEach(function (t) { var x = e[t] || {}; if (!x.n !== !x.valor) falta = falta || t; n += x.n || 0; mes += x.valor || 0; });
    if (falta) return { erro: 'incompleto', tipo: falta };
    if (!mes) return { erro: 'vazio' };
    var ano = mes * 12, anterior = e.anterior || ano, r = { imoveis: n, mes: mes, ano: ano, anterior: anterior };
    if (e.dono === 'empresa') { r.dentro = true; r.motivo = 'empresa'; }
    else if (n <= 3) { r.dentro = false; r.motivo = 'imoveis'; }
    else if (anterior > P.limiteAnterior) { r.dentro = true; r.motivo = 'anterior'; }
    else if (ano > P.limiteNoAno) { r.dentro = true; r.motivo = 'no-ano'; }
    else { r.dentro = false; r.motivo = 'receita'; }
    r.perto = e.dono !== 'empresa' && n > 3 && Math.abs(anterior - P.limiteAnterior) <= P.limiteAnterior * 0.05;
    r.linhas = tipos.filter(function (t) { return (e[t] || {}).valor; }).map(function (t) {
      var x = e[t], redutor = t === 'residencial' ? Math.min(P.redutor * x.n, x.valor) : 0;
      var red = t === 'temporada' ? P.reducaoTemporada : P.reducaoComum, a = aliquota(P.cheia2027, red), b = aliquota(P.cheia2033, red), base = x.valor - redutor;
      return { tipo: t, n: x.n, valor: x.valor, redutor: redutor, base: base, aliquota: a, imposto: imposto(base, a), aliquota2033: b, imposto2033: imposto(base, b) };
    });
    var soma = function (c) { return r.linhas.reduce(function (s, l) { return s + l[c]; }, 0); };
    r.imposto = soma('imposto'); r.imposto2033 = soma('imposto2033');
    var comuns = r.linhas.filter(function (l) { return l.tipo !== 'temporada'; });
    r.antiga = comuns.length ? {
      regra: comuns.reduce(function (s, l) { return s + l.imposto; }, 0),
      opcao: imposto(comuns.reduce(function (s, l) { return s + l.valor; }, 0), P.opcaoAntiga)
    } : null;
    return r;
  }
  return { P: P, aliquota: aliquota, calcular: calcular };
});
