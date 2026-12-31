// node --test design/ferramentas/selic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const S = require('../../ferramentas/selic/conta.js');
const taxas = S.abrir(require('../../ferramentas/selic/taxas.js'));
const casos = JSON.parse(readFileSync(new URL('./selic-casos.json', import.meta.url)));
const cent = v => Math.round(parseFloat(v) * 100);

// Origem: tabela oficial da Receita (Sicalc), em selic-casos.json
for (const t of casos.tabelas) {
  const meses = Object.entries(t.total);
  test(`tabela da Receita, pagamento em ${t.pagamento}: ${meses.length} vencimentos`, () => {
    for (const [mes, total] of meses) assert.equal(S.calcular(1000000, mes, t.pagamento, taxas).taxa, cent(total), `vencimento ${mes}`);
  });
}

// Origem: percentuais conferidos à mão no PDF "Taxa de juros Selic acumulada", Sicalc, emitido em 31/12/2026
test('valores em reais sobre percentuais lidos no PDF da Receita', () => {
  const reais = (c, i, f) => { const r = S.calcular(c, i, f, taxas); return [r.taxa, r.juros, r.total]; };
  assert.deepEqual(reais(1000000, '2021-03', '2026-12'), [6484, 648400, 1648400]);   // março de 2021: 64,84
  assert.deepEqual(reais(123456, '2024-06', '2026-12'), [3182, 39284, 162740]);      // junho de 2024: 31,82
  assert.deepEqual(reais(1000000, '2026-10', '2026-12'), [197, 19700, 1019700]);     // outubro de 2026: 1,97 (0,97 + 1)
});

// Origem: Lei 9.430/1996, art. 61, § 3º; Lei 9.250/1995, art. 39, § 4º; IN RFB 2.055/2021, arts. 148, 149 e 151, I
test('mesmo mês não tem juros; mês seguinte tem só o 1%', () => {
  assert.equal(S.calcular(1000000, '2026-12', '2026-12', taxas).juros, 0);
  const r = S.calcular(1000000, '2026-11', '2026-12', taxas);
  assert.equal(r.taxa, 100); assert.equal(r.linhas.length, 1);
});
test('a memória tem uma linha por mês e fecha com o total', () => {
  const r = S.calcular(1000000, '2021-03', '2026-12', taxas);
  assert.equal(r.linhas.length, 69); assert.equal(r.linhas[0].mes, '2021-04');
  assert.equal(r.linhas.reduce((s, l) => s + l.taxa, 0), r.taxa); assert.equal(r.linhas.at(-1).acumulada, r.taxa);
});
test('período inválido e mês sem taxa são recusados', () => {
  assert.equal(S.calcular(1, '2026-12', '2026-11', taxas).erro, 'ordem');
  assert.equal(S.calcular(1, '1997-12', '2026-11', taxas).erro, 'antigo');
  const r = S.calcular(1, '2026-01', S.soma(S.ultimo(taxas), 2), taxas);
  assert.equal(r.erro, 'falta'); assert.equal(r.mes, S.soma(S.ultimo(taxas), 1));
});

// Resposta real da API em 31/12/2026, ao meio-dia: dezembro aparecia com 1,07, valor de 21 dos 22 dias úteis
test('o mês em aberto da API não entra; o fechado entra', () => {
  const ate = { '2026-10': 107, '2026-11': 97 };
  const x = (m, v) => ({ data: '01/' + m, valor: v });
  assert.deepEqual(S.juntar(ate, [x('11/2026', '0.97'), x('12/2026', '1.07')]), ate);
  assert.equal(S.juntar(ate, [x('11/2026', '0.97'), x('12/2026', '1.12'), x('01/2027', '0.05')])['2026-12'], 112);
  assert.throws(() => S.juntar(ate, [x('11/2026', '0.98'), x('12/2026', '1.07')]), /diferente/);
  assert.throws(() => S.juntar(ate, [x('01/2027', '1.00'), x('02/2027', '1.07')]), /sequência/);
  assert.throws(() => S.juntar(ate, []), /vazia/);
});
