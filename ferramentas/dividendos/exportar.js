/* A memória da conta de dividendos e imposto mínimo em .xlsx. Sem página: roda no navegador e no node
   (design/ferramentas/dividendos-excel.test.mjs). Usa a write-excel-file 4.1.24 de assets/js/vendor/write-excel-file/, a mesma da
   Selic, pedida só no clique do botão. Duas abas: Memória (entradas e cada passo em fórmula, com o valor da página ao lado) e Regra.
   As fórmulas usam só IF, ROUND e as quatro operações. A página calcula em centavos inteiros; a planilha, em reais com ROUND(x; 2).
   Os dois dão o mesmo centavo nos valores comuns; em número com mais de 15 algarismos o Excel pode divergir em um centavo, e por
   isso a coluna "Página" guarda o valor de referência. A regra está em design/ferramentas/dividendos-regra.md. */
(function (raiz) {
  var VERSAO = '1.0.0';
  var PAGINA = 'https://rafaelcanesso.com/ferramentas/dividendos/';
  var AVISO = 'Estimativa informativa, feita com os dados digitados. Não é parecer nem substitui a conferência do caso por profissional habilitado.';
  var COR = { bronze: '#7A5819', papel: '#EDE6D7', linha: '#B8AE9C', tinta: '#221C16', cinza: '#6B6152' };
  var REAIS = '"R$" #,##0.00', PCT = '0.00%', PCT4 = '0.0000%', INTEIRO = '0';
  /* a linha de cada coisa na aba Memória; as fórmulas apontam para cá */
  var L = { mensal: 4, meses: 5, outras: 6, pago: 7, antigos: 8, limite: 9, carga: 10, temCarga: 11, cabeca: 13,
    retidoMes: 14, retidoAno: 15, dividendos: 16, base: 17, aliquota: 18, bruto: 19, brutoSem: 20, devidoCom: 21, devidoSem: 22,
    acrescimo: 23, aePF: 24, formula: 25, redutor: 26, minimo: 27, saldo: 28 };

  function mais(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  function dia(d) { return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function br(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }
  var corrido = { wrap: true, alignVertical: 'top' }, fio = { bottomBorderStyle: 'hair', bottomBorderColor: COR.linha };
  var cabeca = { fontWeight: 'bold', backgroundColor: COR.papel, textColor: COR.tinta, alignVertical: 'center', wrap: true, bottomBorderStyle: 'thin', bottomBorderColor: COR.bronze, topBorderStyle: 'thin', topBorderColor: COR.bronze };
  function txt(v, e) { return mais({ value: v, type: String }, mais(corrido, e || {})); }
  function num(v, formato, formula, e) { var c = { value: v, type: Number, format: formato, alignVertical: 'top' }; if (formula) c.formula = formula; return mais(c, e || {}); }
  var maior = function (a) { return 'IF(' + a + '>=0,' + a + ',0)'; };   /* max(a, 0) sem a função MAX */

  function montar(d) {
    var r = d.resultado, quando = d.geradaEm || new Date(), B = function (k) { return '$B$' + L[k]; };
    var m = [], vazio = [null, null, null, null];
    m.push([{ value: 'Memória de cálculo: dividendos e imposto mínimo (Lei 15.270/2025)', type: String, columnSpan: 4, fontWeight: 'bold', fontSize: 15, textColor: COR.bronze, height: 26, alignVertical: 'center' }, null, null, null]);
    m.push([txt('Retenção de 10% na fonte, imposto mínimo anual da pessoa física e redutor, pela Lei 9.250/1995, arts. 6º-A, 16-A e 16-B. Troque os valores das linhas 4 a 11 e a planilha refaz a conta. Gerada em ' + dia(quando) + ' em ' + PAGINA.replace('https://', '') + ', versão ' + (d.versaoConta || VERSAO) + '.', { columnSpan: 4, height: 34 }), null, null, null]);
    m.push(vazio);
    var entrada = function (rotulo, celula, nota) { m.push([txt(rotulo, mais({ fontWeight: 'bold', textColor: COR.cinza }, fio)), mais(celula, fio), mais({ value: ' ', type: String }, fio), txt(nota, fio)]); };
    entrada('Dividendos por mês', num(r.mensal / 100, REAIS), 'Total pago no mês pela mesma empresa ao mesmo sócio (art. 6º-A, caput e § 2º).');
    entrada('Meses no ano', num(r.meses, INTEIRO), 'De 1 a 12.');
    entrada('Outras rendas do ano', num(r.outras / 100, REAIS), 'Já sem as exclusões do art. 16-A, § 1º, I a XII.');
    entrada('Imposto de renda já pago', num(r.pago / 100, REAIS), 'Deduções do art. 16-A, § 3º, I a IV.');
    entrada('Lucro apurado até 2025', num(r.antigos ? 1 : 0, INTEIRO), '1 = sim, 0 = não. Art. 6º-A, § 3º, e art. 16-A, § 1º, XII.');
    entrada('Limite nominal', num(r.limite / 10000, PCT), '34%, 40% ou 45% (art. 16-B, § 1º).');
    entrada('Carga efetiva da empresa', num((r.aePJ || 0) / 10000, PCT), 'IRPJ e CSLL devidos divididos pelo lucro contábil (art. 16-B, § 3º, I e III).');
    entrada('Carga informada', num(r.redutorCalculado || r.aePJ !== null ? 1 : 0, INTEIRO), '1 = sim, 0 = não. Com 0, o redutor não é calculado.');
    m.push(vazio);
    m.push(['Passo', 'Planilha', 'Página', 'De onde vem'].map(function (t, i) { return mais({ value: t, type: String, height: 22 }, mais(cabeca, { align: i === 1 || i === 2 ? 'right' : 'left' })); }));
    var passo = function (rotulo, formato, formula, pagina, nota, e) { m.push([txt(rotulo, mais(fio, e || {})), num(pagina, formato, formula, mais(fio, e || {})), num(pagina, formato, null, mais(fio, mais({ textColor: COR.cinza }, e || {}))), txt(nota, fio)]); };
    var semAntigo = function (f) { return 'IF(' + B('antigos') + '=1,0,' + f + ')'; };
    var brutoDe = function (x) { return 'IF(600000>=' + x + ',0,IF(' + x + '>=1200000,ROUND(' + x + '*0.1,2),ROUND(' + x + '*(' + x + '-600000)/6000000,2)))'; };
    var f25 = B('acrescimo') + '+ROUND(' + B('dividendos') + '*(' + B('carga') + '-' + B('limite') + '),2)';
    passo('Retenção no mês', REAIS, semAntigo('IF(50000>=' + B('mensal') + ',0,ROUND(' + B('mensal') + '*0.1,2))'), r.retidoMes / 100, 'Art. 6º-A, caput: 10% sobre o total quando o mês passa de R$ 50.000,00.');
    passo('Retenção no ano', REAIS, B('retidoMes') + '*' + B('meses'), r.retidoAno / 100, 'A retenção do mês vezes os meses.');
    passo('Dividendos na base', REAIS, semAntigo(B('mensal') + '*' + B('meses')), r.dividendos / 100, 'Art. 16-A, § 1º: rendimento isento entra na base, salvo o do inciso XII.');
    passo('Base do imposto mínimo', REAIS, B('outras') + '+' + B('dividendos'), r.base / 100, 'Art. 16-A, § 1º.');
    passo('Alíquota', PCT4, 'IF(600000>=' + B('base') + ',0,IF(' + B('base') + '>=1200000,0.1,(' + B('base') + '/60000-10)/100))', r.aliquota / 100, 'Art. 16-A, § 2º: (REND / 60.000) - 10, até 10%.');
    passo('Alíquota vezes base', REAIS, brutoDe(B('base')), r.bruto / 100, 'Art. 16-A, § 3º, antes das deduções.');
    passo('O mesmo, sem os dividendos', REAIS, brutoDe(B('outras')), r.brutoSem / 100, 'Para medir o acréscimo do art. 16-B, § 3º, II.');
    passo('Devido com os dividendos', REAIS, maior(B('bruto') + '-' + B('pago')), r.devidoCom / 100, 'Art. 16-A, § 3º, I a IV, e § 4º.');
    passo('Devido sem os dividendos', REAIS, maior(B('brutoSem') + '-' + B('pago')), r.devidoSem / 100, 'Idem.');
    passo('Acréscimo causado pelos dividendos', REAIS, B('devidoCom') + '-' + B('devidoSem'), r.acrescimo / 100, 'Art. 16-B, § 3º, II, "a".');
    passo('Alíquota efetiva do imposto mínimo', PCT4, 'IF(' + B('dividendos') + '=0,0,' + B('acrescimo') + '/' + B('dividendos') + ')', r.aePF / 100, 'Art. 16-B, § 3º, II: acréscimo dividido pelos dividendos.');
    passo('Redutor pela fórmula', REAIS, 'IF(' + B('temCarga') + '=1,IF(' + B('dividendos') + '=0,0,' + maior(f25) + '),0)', r.redutorFormula / 100, 'Art. 16-B, § 2º: dividendos x (carga da empresa + alíquota efetiva do mínimo - limite).');
    passo('Redutor aplicado', REAIS, 'IF(' + B('formula') + '>=' + B('acrescimo') + ',' + B('acrescimo') + ',' + B('formula') + ')', r.redutor / 100, 'Leitura adotada: o redutor não passa do acréscimo.');
    passo('Imposto mínimo do ano', REAIS, maior(B('bruto') + '-' + B('pago') + '-' + B('redutor')), r.minimo / 100, 'Art. 16-A, § 3º, V, e § 4º.', { fontWeight: 'bold' });
    passo('Saldo na declaração', REAIS, B('minimo') + '-' + B('retidoAno'), r.saldo / 100, 'Art. 16-A, §§ 5º e 6º. Negativo: retenção que soma ao imposto a restituir.', { fontWeight: 'bold' });
    m.push(vazio);
    m.push([txt(AVISO + ' Regra conferida em ' + br(d.conferida) + '.', { columnSpan: 4, height: 32, textColor: COR.cinza }), null, null, null]);

    var g = [];
    var par = function (a, b, alto) { g.push([mais({ value: a, type: String, fontWeight: 'bold', textColor: COR.cinza, height: alto || 18 }, mais(corrido, fio)), mais({ value: b, type: String }, mais(corrido, fio))]); };
    g.push([{ value: 'A regra desta conta', type: String, columnSpan: 2, fontWeight: 'bold', fontSize: 15, textColor: COR.bronze, height: 26, alignVertical: 'center' }, null]);
    g.push([null, null]);
    par('Retenção no mês', 'Lucros e dividendos pagos por uma mesma pessoa jurídica a uma mesma pessoa física residente no Brasil, acima de R$ 50.000,00 no mesmo mês, sofrem retenção de 10% sobre o total, sem dedução. Vários pagamentos no mês são somados (Lei 9.250/1995, art. 6º-A, caput e §§ 1º e 2º).', 48);
    par('Lucro apurado até 2025', 'Fica fora da retenção o lucro de resultado apurado até 2025, com distribuição aprovada até 31/12/2025 e pago nos termos do ato de aprovação (art. 6º-A, § 3º). Liminar do STF de 26/12/2025, nas ADIs 7912 e 7914, levou esse prazo a 31/01/2026 e, em 31/12/2026, ainda aguardava decisão do Plenário. Para ficar fora da base do imposto mínimo, o pagamento precisa ocorrer em 2026, 2027 ou 2028 (art. 16-A, § 1º, XII).', 78);
    par('Imposto mínimo', 'Vale a partir do exercício de 2027, ano-calendário de 2026, para quem soma mais de R$ 600.000,00 no ano. A alíquota é (REND / 60.000) - 10, em porcento, até 10% a partir de R$ 1.200.000,00 (art. 16-A, caput e § 2º).', 48);
    par('Deduções', 'Do produto da alíquota pela base saem o imposto de renda devido na declaração, o retido exclusivamente na fonte, o da Lei 14.754/2023 e o pago em definitivo sobre rendas da base (art. 16-A, § 3º, I a IV), e depois o redutor (inciso V). Resultado negativo vira zero (§ 4º). A retenção do art. 6º-A é abatida no fim (§ 5º).', 62);
    par('Redutor', 'Quando a alíquota efetiva da empresa (IRPJ e CSLL devidos sobre o lucro contábil) somada à alíquota efetiva do imposto mínimo passa de 34%, 40% ou 45%, o excesso, multiplicado pelos dividendos, reduz o imposto mínimo (art. 16-B, §§ 1º a 3º). O redutor depende de demonstrações financeiras da empresa, na forma de regulamento (§ 4º).', 62);
    par('Leituras adotadas', 'A lei não define o arredondamento, nem se o redutor pode passar do imposto mínimo que os dividendos causaram. Esta conta arredonda ao centavo e limita o redutor a esse acréscimo. O acréscimo é medido depois das deduções do § 3º, I a IV. A conta supõe uma empresa pagadora e um exercício só.', 62);
    par('Regulamentação', 'Em 31/12/2026 a instrução normativa da Receita Federal sobre a tributação mínima e o redutor estava em minuta, com consulta pública encerrada em 13/12/2026. Confira se o texto definitivo já saiu antes de usar este resultado.', 48);
    par('Fora da conta', 'Mais de uma empresa pagadora, meses com valores diferentes, lucros de exercícios diferentes, sócio residente no exterior, o cálculo do imposto de renda da tabela progressiva e a composição detalhada das outras rendas.', 48);
    par('Fontes', 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15270.htm | https://www.planalto.gov.br/ccivil_03/leis/l9250.htm | https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/dirf/manual_padrao_rfb_per_tributacao_cotin_v-19-12-2025.pdf', 62);
    par('Aviso', AVISO, 34);

    return {
      nome: 'dividendos-imposto-minimo.xlsx',
      folhas: [
        { sheet: 'Memória', data: m, orientation: 'landscape', showGridLines: false, columns: [{ width: 36 }, { width: 20 }, { width: 20 }, { width: 78 }] },
        { sheet: 'Regra', data: g, orientation: 'landscape', showGridLines: false, columns: [{ width: 26 }, { width: 110 }] }
      ]
    };
  }

  /* escritor: a função writeXlsxFile da biblioteca. Devolve { toBlob(), toArrayBuffer() } e o nome do arquivo. */
  function gerar(escritor, d) {
    var planilha = montar(d);
    var saida = escritor(planilha.folhas, { worker: false, fontFamily: 'Calibri', fontSize: 11 });
    saida.nome = planilha.nome;
    return saida;
  }

  var api = { VERSAO: VERSAO, AVISO: AVISO, L: L, montar: montar, gerar: gerar };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.DividendosExcel = api;
})(this);
