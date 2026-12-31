// node --test design/ferramentas/aluguel.test.mjs
// Origem dos casos: contas feitas à mão com a LC 214/2025 (arts. 251, 253, 260, 261, 281 e 487) e com as alíquotas de 2027
// (CBS 10,4% e IBS 0,1%). Não há calculadora oficial de aluguel para comparar. Os números da "Marta" são os do vídeo mumMeTfwNuE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const A = createRequire(import.meta.url)('../../ferramentas/aluguel/conta.js');
const r$ = v => Math.round(v * 100), t = (n, v) => ({ n, valor: r$(v) }), pf = x => A.calcular({ dono: 'pessoa', ...x });

test('Marta: cinco apartamentos de R$ 6 mil', () => {
  const r = pf({ residencial: t(5, 30000) });
  assert.equal(r.dentro, true); assert.equal(r.motivo, 'anterior');
  assert.equal(r.linhas[0].aliquota, 315); assert.equal(r.linhas[0].redutor, r$(3255));
  assert.equal(r.imposto, r$(842.47)); assert.equal(r.imposto2033, r$(2126.23));
  assert.deepEqual(r.antiga, { regra: r$(842.47), opcao: r$(1095) });
});
test('um apartamento de R$ 6 mil na empresa: R$ 168,49', () => assert.equal(A.calcular({ dono: 'empresa', residencial: t(1, 6000) }).imposto, r$(168.49)));
test('cinco salas pelo mesmo preço, sem redutor: R$ 945', () => assert.equal(pf({ comercial: t(5, 30000) }).imposto, r$(945)));
test('temporada paga o dobro da locação comum sem redutor', () => {
  const temp = A.calcular({ dono: 'empresa', temporada: t(1, 20000) }), com = A.calcular({ dono: 'empresa', comercial: t(1, 20000) });
  assert.equal(temp.imposto, r$(1260)); assert.equal(com.imposto, r$(630)); assert.equal(temp.antiga, null); assert.equal(temp.linhas[0].redutor, 0);
});
test('três imóveis ficam fora com qualquer receita', () => {
  const r = pf({ residencial: t(3, 90000) }); assert.equal(r.dentro, false); assert.equal(r.motivo, 'imoveis');
});
test('quatro imóveis abaixo do limite ficam fora', () => {
  const r = pf({ residencial: t(4, 20000) }); assert.equal(r.dentro, false); assert.equal(r.motivo, 'receita'); assert.equal(r.perto, false);
});
test('no limite exato está fora, um centavo acima está dentro', () => {
  const x = { residencial: t(4, 20000) };
  assert.equal(pf({ ...x, anterior: A.P.limiteAnterior }).dentro, false);
  const r = pf({ ...x, anterior: A.P.limiteAnterior + 1 }); assert.equal(r.dentro, true); assert.equal(r.perto, true);
});
test('receita que cresce em 2027 e passa dos 20% entra no mesmo ano', () => {
  assert.equal(pf({ comercial: t(4, 26050), anterior: r$(100000) }).dentro, false);
  const r = pf({ comercial: t(4, 26051), anterior: r$(100000) }); assert.equal(r.dentro, true); assert.equal(r.motivo, 'no-ano');
});
test('os três tipos somam para os dois testes', () => {
  const r = pf({ residencial: t(2, 8000), comercial: t(1, 10000), temporada: t(1, 5000) });
  assert.equal(r.imoveis, 4); assert.equal(r.dentro, true);
  assert.equal(r.imposto, r$(210.99) + r$(315) + r$(315)); // (8.000 - 1.302) x 3,15%; 10.000 x 3,15%; 5.000 x 6,3%
});
test('redutor para no valor do aluguel', () => {
  const r = A.calcular({ dono: 'empresa', residencial: t(2, 1000) }); assert.equal(r.linhas[0].base, 0); assert.equal(r.imposto, 0);
});
test('entrada incompleta', () => {
  assert.equal(pf({}).erro, 'vazio'); assert.deepEqual(pf({ comercial: { n: 2, valor: 0 } }), { erro: 'incompleto', tipo: 'comercial' });
  assert.equal(pf({ residencial: { n: 0, valor: 100 } }).erro, 'incompleto');
});
