/* A conta do Darf em atraso: multa de mora por dia e juros Selic. Sem página: roda no navegador e no node
   (design/ferramentas/darf.test.mjs). Os juros saem da conta da Selic (../selic/conta.js), a mesma da outra calculadora.
   Dinheiro em centavos e percentual em centésimos de ponto (0,33% = 33; 20% = 2000), para somar só números inteiros.
   Datas em texto, 'AAAA-MM-DD'. Os dias são contados pelo calendário, sem hora e sem fuso: o Date.UTC daqui só serve de régua.

   Regra lida na fonte em 31/12/2026:
   - Lei 9.430/1996, art. 61, caput: multa de mora de 0,33% por dia de atraso. § 1º: do primeiro dia subsequente ao do vencimento
     até o dia do pagamento. § 2º: limitada a 20%. § 3º: juros Selic do mês seguinte ao do vencimento até o mês anterior ao do
     pagamento, e 1% no mês do pagamento.
   - Receita Federal, "Como calcular multa de mora" e glossário do Sicalc: a contagem dos dias começa no primeiro dia ÚTIL depois
     do vencimento e vai, em dias corridos, até o dia do pagamento.
   As duas redações só dão número diferente quando há sábado, domingo ou feriado logo depois do vencimento. A conta faz as duas:
   o resultado principal segue a Receita, porque é ela que emite o Darf, e a leitura literal da lei vai ao lado (campo lei).
   Feriado: só os nacionais de data fixa, lidos na lei. Feriado estadual, municipal e dia sem expediente bancário (carnaval,
   Sexta-Feira da Paixão, que a Lei 9.093/1995, art. 2º, trata como feriado municipal) ficam por conta de quem usa, que pode
   informar outro dia de início (inicioMulta). */
(function (raiz) {
  var S = (typeof module === 'object' && module.exports) ? require('../selic/conta.js') : raiz.Selic;
  var VERSAO = '1.0.0';           /* sobe quando a função calcular mudar; vai gravada na planilha (exportar.js) */
  var CONFERIDA = '2026-12-31';   /* dia em que a regra foi relida na lei e nas páginas da Receita */
  var DIA = 33, TETO = 2000;      /* 0,33% ao dia e 20%, em centésimos de ponto */
  var PRIMEIRO = '1998-01-01';    /* a série da Selic desta página começa em janeiro de 1998 */

  /* Feriados nacionais de data fixa: Lei 662/1949, art. 1º, na redação da Lei 10.607/2002 (1º/1, 21/4, 1º/5, 7/9, 2/11, 15/11 e
     25/12); Lei 6.802/1980 (12/10); Lei 14.759/2023 (20/11, publicada em 22/12/2023, primeiro feriado em 2024).
     O 2/11 entra de 2003 em diante, porque só passou a constar da Lei 662 com a Lei 10.607, de 19/12/2002. O 21/4 já era feriado
     nacional antes disso (Lei 1.266/1950, art. 3º, revogada pela mesma Lei 10.607). Relido no Planalto em 31/12/2026. */
  var FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-15', '12-25'];

  function valida(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return false;
    var t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return t.getUTCFullYear() === +m[1] && t.getUTCMonth() === +m[2] - 1 && t.getUTCDate() === +m[3];
  }
  function numero(d) { return Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000); }
  function texto(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }
  function mais(d, n) { return texto(numero(d) + n); }
  function entre(a, b) { return numero(b) - numero(a); }
  function semana(d) { return new Date(numero(d) * 86400000).getUTCDay(); }   /* 0 = domingo, 6 = sábado */
  function feriado(d) {
    var ano = +d.slice(0, 4), md = d.slice(5);
    return FIXOS.indexOf(md) >= 0 || (md === '11-02' && ano >= 2003) || (md === '11-20' && ano >= 2024);
  }
  function util(d) { var s = semana(d); return s !== 0 && s !== 6 && !feriado(d); }
  function primeiroUtil(d) { var x = mais(d, 1); while (!util(x)) x = mais(x, 1); return x; }
  function percentual(dias) { return Math.min(Math.max(dias, 0) * DIA, TETO); }
  function parte(centavos, pct) { return Math.round(centavos * pct / 10000); }

  /* e: { centavos, vencimento, pagamento, inicioMulta (opcional: o primeiro dia contado, quando não é o que a página calcula) }
     taxas: {'1998-01': 267, ...}, as mesmas da calculadora da Selic.
     Devolve multa, juros e total pela contagem da Receita, e em lei a mesma conta pela leitura literal do art. 61, § 1º. */
  function calcular(e, taxas) {
    var c = e.centavos, v = e.vencimento, p = e.pagamento;
    if (!valida(v) || !valida(p)) return { erro: 'data' };
    if (v < PRIMEIRO) return { erro: 'antigo' };
    if (p < v) return { erro: 'ordem' };
    var sugerido = primeiroUtil(v), inicio = e.inicioMulta || sugerido;
    if (!valida(inicio) || inicio <= v) return { erro: 'inicio' };
    var j = S.calcular(c, v.slice(0, 7), p.slice(0, 7), taxas);
    if (j.erro) return { erro: j.erro, mes: j.mes };

    var dias = Math.max(0, entre(inicio, p) + 1), pct = percentual(dias), multa = parte(c, pct);
    var diasLei = entre(v, p), pctLei = percentual(diasLei), multaLei = parte(c, pctLei);
    /* a memória da multa, dia a dia, até o dia do pagamento ou até o dia em que o limite de 20% é atingido */
    var linhas = [], n, ate = Math.min(dias, Math.ceil(TETO / DIA));
    for (n = 1; n <= ate; n++) linhas.push({ n: n, dia: mais(inicio, n - 1), pct: percentual(n), multa: parte(c, percentual(n)) });

    return {
      atraso: p > v,
      vencimentoUtil: util(v), pagamentoUtil: util(p),
      inicio: inicio, sugerido: sugerido, ajustado: inicio !== sugerido,
      dias: dias, pct: pct, teto: dias * DIA >= TETO, multa: multa, linhas: linhas,
      diaDoTeto: mais(inicio, Math.ceil(TETO / DIA) - 1),
      juros: j.juros, taxa: j.taxa, meses: j.linhas,
      total: c + multa + j.juros,
      lei: { inicio: mais(v, 1), dias: diasLei, pct: pctLei, multa: multaLei, total: c + multaLei + j.juros },
      difere: multa !== multaLei
    };
  }

  var api = { VERSAO: VERSAO, CONFERIDA: CONFERIDA, DIA: DIA, TETO: TETO, PRIMEIRO: PRIMEIRO, valida: valida, mais: mais, entre: entre, semana: semana,
    feriado: feriado, util: util, primeiroUtil: primeiroUtil, percentual: percentual, calcular: calcular };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.Darf = api;
})(this);
