/* Dividendos e imposto mínimo (Lei 9.250/1995, arts. 6º-A, 16-A e 16-B, incluídos pela Lei 15.270/2025).
   A regra, artigo por artigo, e as leituras adotadas (D1 a D11) estão em design/ferramentas/dividendos-regra.md.
   Dinheiro em centavos inteiros; alíquotas em centésimos de ponto percentual (3400 = 34%). Sem acesso à página: serve também
   ao teste em node (design/ferramentas/dividendos.test.mjs). */
(function (raiz, fazer) { if (typeof module === 'object' && module.exports) module.exports = fazer(); else raiz.Dividendos = fazer(); })(this, function () {
  'use strict';
  var VERSAO = '1.0.0', CONFERIDA = '2026-12-31';
  var P = {
    limiteMes: 5000000,        /* art. 6º-A, caput: retém quando passa de R$ 50.000,00 no mês */
    retencao: 10,              /* art. 6º-A, caput: 10% sobre o total */
    piso: 60000000,            /* art. 16-A, caput e § 2º, II: acima de R$ 600.000,00 */
    teto: 120000000,           /* art. 16-A, § 2º, I: 10% a partir de R$ 1.200.000,00 */
    limites: { geral: 3400, financeira: 4000, banco: 4500 }   /* art. 16-B, § 1º, I, II e III */
  };
  var B = function (n) { return BigInt(n); };
  /* a x b / d, arredondado ao inteiro mais próximo, metade para longe do zero; d positivo */
  function fracao(a, b, d) {
    var n = B(a) * B(b), neg = n < B(0); if (neg) n = -n;
    var q = Number((n * B(2) + B(d)) / (B(d) * B(2)));
    return neg ? -q : q;
  }
  /* art. 16-A, §§ 2º e 3º: alíquota vezes base, antes de qualquer dedução */
  function bruto(base) {
    if (base <= P.piso) return 0;
    if (base >= P.teto) return fracao(base, 1, 10);
    return fracao(base, base - P.piso, 600000000);
  }
  /* a alíquota em porcento, só para mostrar: (REND / 60.000) - 10 */
  function aliquota(base) { return base <= P.piso ? 0 : base >= P.teto ? 10 : (base - P.piso) / 6000000; }
  /* art. 6º-A: o total pago no mês por uma empresa a um sócio */
  function retencao(mensal) { return mensal > P.limiteMes ? fracao(mensal, P.retencao, 100) : 0; }

  /* e = { mensal, meses, outras, pago, antigos, tipo: 'geral' | 'financeira' | 'banco', aePJ: centésimos de ponto ou null } */
  function calcular(e) {
    var mensal = e.mensal || 0, outras = e.outras || 0, pago = e.pago || 0;
    var meses = Math.min(12, Math.max(1, Math.floor(e.meses || 12)));
    if (!mensal && !outras) return { erro: 'vazio' };
    var antigos = !!e.antigos, limite = P.limites[e.tipo] || P.limites.geral;
    var temCarga = e.aePJ !== null && e.aePJ !== undefined && e.aePJ !== '' && e.aePJ >= 0;
    var r = { mensal: mensal, meses: meses, outras: outras, pago: pago, antigos: antigos, limite: limite, aePJ: temCarga ? e.aePJ : null };
    r.recebido = mensal * meses;
    r.retidoMes = antigos ? 0 : retencao(mensal);
    r.retidoAno = r.retidoMes * meses;
    r.dividendos = antigos ? 0 : r.recebido;
    r.base = outras + r.dividendos;
    r.aliquota = aliquota(r.base);
    r.bruto = bruto(r.base);
    r.brutoSem = bruto(outras);
    r.devidoCom = Math.max(0, r.bruto - pago);
    r.devidoSem = Math.max(0, r.brutoSem - pago);
    r.acrescimo = r.devidoCom - r.devidoSem;
    r.aePF = r.dividendos ? r.acrescimo / r.dividendos * 100 : 0;   /* em porcento, só para mostrar */
    r.redutorCalculado = temCarga && r.dividendos > 0;
    r.redutorFormula = r.redutorCalculado ? Math.max(0, r.acrescimo + fracao(r.dividendos, r.aePJ - limite, 10000)) : 0;
    r.redutor = Math.min(r.acrescimo, r.redutorFormula);
    r.noTeto = r.redutorFormula > r.acrescimo;
    r.minimo = Math.max(0, r.bruto - pago - r.redutor);
    r.saldo = r.minimo - r.retidoAno;
    return r;
  }
  return { VERSAO: VERSAO, CONFERIDA: CONFERIDA, P: P, bruto: bruto, aliquota: aliquota, retencao: retencao, calcular: calcular };
});
