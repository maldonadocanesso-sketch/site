// node --test design/ferramentas/dividendos-excel.test.mjs
// Gera a planilha (ferramentas/dividendos/exportar.js + a write-excel-file de assets/js/vendor), reabre o .xlsx pelo XML e confere
// com a conta.js: o valor gravado em cada passo, o valor fixo da coluna "Página" e o valor que a fórmula dá quando é recalculada.
// O leitor de planilha e o avaliador de fórmulas são os da Selic (selic-excel-lib.mjs), que imitam o ARRED do Excel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { lerPlanilha, recalcular, escritor } from './selic-excel-lib.mjs';
const require = createRequire(import.meta.url);
const D = require('../../ferramentas/dividendos/conta.js'), X = require('../../ferramentas/dividendos/exportar.js');
const r$ = v => Math.round(v * 100), cent = v => Math.round(v * 100), L = X.L;
const DINHEIRO = ['retidoMes', 'retidoAno', 'dividendos', 'base', 'bruto', 'brutoSem', 'devidoCom', 'devidoSem', 'acrescimo', 'minimo', 'saldo'];
const NA_PLANILHA = { formula: 'redutorFormula', redutor: 'redutor' };

async function planilha(e) {
  const r = D.calcular(e), saida = X.gerar(escritor, { resultado: r, geradaEm: new Date(2026, 11, 31, 10, 30), versaoConta: D.VERSAO, conferida: D.CONFERIDA });
  return { r, p: lerPlanilha(Buffer.from(await saida.toArrayBuffer())), nome: saida.nome };
}
function conferir(p, r, o) {
  const m = p.folhas['Memória'], v = recalcular(p.folhas);
  const um = (linha, esperado) => {
    const ref = 'B' + L[linha];
    assert.ok(m[ref] && m[ref].f, `${o}: ${linha} sem fórmula`);
    assert.equal(cent(m[ref].v), esperado, `${o}: ${linha} gravado`);
    assert.equal(cent(v('Memória', ref)), esperado, `${o}: ${linha} recalculado por ${m[ref].f}`);
    assert.equal(cent(m['C' + L[linha]].v), esperado, `${o}: ${linha} na coluna Página`); assert.equal(m['C' + L[linha]].f, undefined);
  };
  DINHEIRO.forEach(k => um(k, r[k])); Object.entries(NA_PLANILHA).forEach(([linha, k]) => um(linha, r[k]));
  assert.ok(Math.abs(v('Memória', 'B' + L.aliquota) * 100 - r.aliquota) < 1e-9, o + ': alíquota');
  assert.ok(Math.abs(v('Memória', 'B' + L.aePF) * 100 - r.aePF) < 1e-9, o + ': alíquota efetiva do mínimo');
  assert.equal(m['B' + L.mensal].f, undefined, 'as entradas são números digitáveis');
}
const CASOS = [
  ['1', { mensal: r$(50000) }], ['2', { mensal: r$(50000.01) }], ['3', { mensal: r$(75000) }], ['4', { mensal: r$(100000) }], ['5', { mensal: r$(150000) }],
  ['6', { mensal: r$(600000), meses: 1 }], ['7', { outras: r$(700000) }], ['8', { mensal: r$(100000), aePJ: 3000 }], ['9', { mensal: r$(100000), aePJ: 2400 }],
  ['10', { mensal: r$(100000), aePJ: 2401 }], ['11a', { mensal: r$(100000), aePJ: 3400 }], ['11b', { mensal: r$(100000), aePJ: 4000 }],
  ['12', { mensal: r$(100000), tipo: 'banco', aePJ: 3800 }], ['13', { mensal: r$(50000), outras: r$(400000), pago: r$(90000) }],
  ['14', { mensal: r$(75000), outras: r$(300000), pago: r$(20000), aePJ: 2800 }], ['15', { mensal: r$(25000), outras: r$(900000), aePJ: 2000 }],
  ['16', { mensal: r$(200000), outras: r$(100000), antigos: true, aePJ: 3000 }], ['quebrado', { mensal: r$(83456.78), meses: 7, outras: r$(123456.78), pago: r$(9876.54), tipo: 'financeira', aePJ: 3127 }]
];
test('a planilha dá, em cada passo, o centavo da página (os casos da regra)', async () => {
  for (const [nome, e] of CASOS) { const { r, p } = await planilha({ meses: 12, ...e }); conferir(p, r, 'caso ' + nome); }
});
test('trocar uma entrada na planilha refaz a conta', async () => {
  const { p } = await planilha({ mensal: r$(100000), meses: 12, aePJ: 3000 });
  const muda = (x) => recalcular(p.folhas, Object.fromEntries(Object.entries(x).map(([k, v]) => ['Memória!B' + L[k], v])));
  const de = (e) => D.calcular({ meses: 12, ...e });
  let v = muda({ mensal: 75000 }); assert.equal(cent(v('Memória', 'B' + L.minimo)), de({ mensal: r$(75000), aePJ: 3000 }).minimo);
  v = muda({ carga: 0.24 }); assert.equal(cent(v('Memória', 'B' + L.redutor)), 0);
  v = muda({ antigos: 1 }); assert.equal(v('Memória', 'B' + L.retidoAno), 0); assert.equal(v('Memória', 'B' + L.minimo), 0);
  v = muda({ temCarga: 0 }); assert.equal(cent(v('Memória', 'B' + L.minimo)), r$(120000));
  v = muda({ mensal: 50000 }); assert.equal(v('Memória', 'B' + L.retidoMes), 0); assert.equal(v('Memória', 'B' + L.minimo), 0);
});
test('duas abas, nome do arquivo, aviso e nenhum travessão', async () => {
  const { p, nome } = await planilha({ mensal: r$(100000), meses: 12 });
  assert.deepEqual(p.nomes, ['Memória', 'Regra']); assert.equal(nome, 'dividendos-imposto-minimo.xlsx');
  const tudo = p.textos.join('\n'); assert.ok(tudo.includes('Estimativa informativa')); assert.ok(tudo.includes('art. 16-B')); assert.ok(!/[\u2013\u2014]/.test(tudo));
  assert.equal(p.folhas['Memória']['B' + L.temCarga].v, 0);
});
