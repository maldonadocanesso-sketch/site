// node --test design/ferramentas/dividendos.test.mjs
// Origem dos casos: contas feitas à mão com a Lei 9.250/1995, arts. 6º-A, 16-A e 16-B (Lei 15.270/2025), lida no Planalto em 31/12/2026.
// Cada caso está escrito por extenso na seção 5 de design/ferramentas/dividendos-regra.md, com o mesmo número.
// Não há calculadora oficial para comparar: a Receita ainda não publicou o programa da declaração de 2027.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../../ferramentas/dividendos/conta.js');
const r$ = v => Math.round(v * 100), c = (mensal, x = {}) => D.calcular({ mensal: r$(mensal), meses: 12, ...x });
const confere = (r, esperado) => { for (const [k, v] of Object.entries(esperado)) assert.equal(r[k], r$(v), k); };

test('1. R$ 50.000,00 exatos por mês: sem retenção e sem imposto mínimo', () => {
  const r = c(50000); confere(r, { retidoMes: 0, retidoAno: 0, base: 600000, bruto: 0, minimo: 0, saldo: 0 }); assert.equal(r.aliquota, 0);
});
test('2. um centavo acima: retém sobre o total, e o mínimo é de um centavo', () => {
  confere(c(50000.01), { retidoMes: 5000, retidoAno: 60000, base: 600000.12, bruto: 0.01, minimo: 0.01, saldo: -59999.99 });
});
test('3. R$ 900 mil no ano: alíquota de 5%', () => {
  const r = c(75000); assert.equal(r.aliquota, 5); confere(r, { retidoMes: 7500, retidoAno: 90000, bruto: 45000, minimo: 45000, saldo: -45000 });
});
test('4. R$ 1,2 milhão no ano: 10%, e a retenção cobre o mínimo', () => {
  const r = c(100000); assert.equal(r.aliquota, 10); confere(r, { retidoAno: 120000, bruto: 120000, minimo: 120000, saldo: 0 });
});
test('5. acima de R$ 1,2 milhão continua em 10%', () => {
  const r = c(150000); assert.equal(r.aliquota, 10); confere(r, { retidoAno: 180000, minimo: 180000, saldo: 0 });
});
test('6. R$ 600 mil em um mês só: retém 60 mil e tudo volta', () => {
  confere(c(600000, { meses: 1 }), { retidoMes: 60000, retidoAno: 60000, base: 600000, minimo: 0, saldo: -60000 });
});
test('7. só outras rendas, R$ 700 mil: 1,6667% dá R$ 11.666,67', () => {
  const r = D.calcular({ outras: r$(700000) }); assert.ok(Math.abs(r.aliquota - 5 / 3) < 1e-12); confere(r, { bruto: 11666.67, minimo: 11666.67, retidoAno: 0, saldo: 11666.67 });
});
test('os degraus da fórmula (REND / 60.000) - 10', () => {
  assert.equal(D.bruto(r$(600000)), 0); assert.equal(D.bruto(r$(600000.01)), 0);
  assert.equal(D.bruto(r$(900000)), r$(45000)); assert.equal(D.bruto(r$(1199999.99)), r$(120000)); // 1.199.999,99 x 9,9999998% = 119.999,997
  assert.equal(D.bruto(r$(1200000)), r$(120000)); assert.equal(D.bruto(r$(1200000.01)), r$(120000));
  assert.equal(D.aliquota(r$(600000)), 0); assert.equal(D.aliquota(r$(900000)), 5); assert.equal(D.aliquota(r$(1200000)), 10); assert.equal(D.aliquota(r$(5000000)), 10);
  assert.equal(D.bruto(r$(750000)), r$(18750)); // 2,5% de 750.000
});
test('8. redutor: empresa a 30% e mínimo a 10% passam de 34% em 6 pontos', () => {
  const r = c(100000, { tipo: 'geral', aePJ: 3000 }); assert.equal(r.aePF, 10); assert.equal(r.noTeto, false);
  confere(r, { acrescimo: 120000, redutor: 72000, minimo: 48000, saldo: -72000 });
});
test('9. soma igual ao limite não tem redutor', () => {
  const r = c(100000, { aePJ: 2400 }); confere(r, { redutor: 0, minimo: 120000 }); assert.equal(r.redutorCalculado, true);
});
test('10. um centésimo de ponto acima do limite', () => confere(c(100000, { aePJ: 2401 }), { redutor: 120, minimo: 119880 }));
test('11. empresa no limite ou acima: o redutor para no acréscimo (D6)', () => {
  const a = c(100000, { aePJ: 3400 }); confere(a, { redutorFormula: 120000, redutor: 120000, minimo: 0, saldo: -120000 }); assert.equal(a.noTeto, false);
  const b = c(100000, { aePJ: 4000 }); confere(b, { redutorFormula: 192000, redutor: 120000, minimo: 0 }); assert.equal(b.noTeto, true);
});
test('12. banco: limite de 45%', () => {
  confere(c(100000, { tipo: 'banco', aePJ: 3800 }), { redutor: 36000, minimo: 84000 });
  confere(c(100000, { tipo: 'financeira', aePJ: 3800 }), { redutor: 96000, minimo: 24000 }); // 10 + 38 - 40 = 8 pontos
  assert.equal(c(100000, { tipo: 'geral' }).limite, 3400); assert.equal(c(100000, { tipo: 'financeira' }).limite, 4000);
});
test('13. imposto já pago maior que o mínimo: zero', () => {
  const r = c(50000, { outras: r$(400000), pago: r$(90000) }); confere(r, { base: 1000000, bruto: 66666.67, minimo: 0, retidoAno: 0, saldo: 0 });
});
test('14. outras rendas abaixo de R$ 600 mil, com imposto pago e redutor', () => {
  const r = c(75000, { outras: r$(300000), pago: r$(20000), aePJ: 2800 });
  confere(r, { base: 1200000, bruto: 120000, devidoCom: 100000, devidoSem: 0, acrescimo: 100000, redutor: 46000, minimo: 54000, retidoAno: 90000, saldo: -36000 });
});
test('15. outras rendas já acima de R$ 600 mil: o acréscimo é só o que os dividendos causam', () => {
  const r = c(25000, { outras: r$(900000), aePJ: 2000 }); assert.equal(r.aePF, 25);
  confere(r, { brutoSem: 45000, acrescimo: 75000, redutor: 33000, minimo: 87000, retidoAno: 0, saldo: 87000 });
});
test('16. lucro apurado até 2025: fora da retenção e fora da base', () => {
  const r = c(200000, { outras: r$(100000), antigos: true, aePJ: 3000 });
  confere(r, { recebido: 2400000, retidoAno: 0, dividendos: 0, base: 100000, minimo: 0, redutor: 0, saldo: 0 }); assert.equal(r.redutorCalculado, false);
});
test('17. o limite do mês é "superior a", e a retenção arredonda ao centavo', () => {
  assert.equal(D.retencao(r$(49999.99)), 0); assert.equal(D.retencao(r$(50000)), 0); assert.equal(D.retencao(r$(50000.01)), r$(5000));
  assert.equal(D.retencao(r$(50000.05)), r$(5000.01)); assert.equal(D.retencao(r$(123456.78)), r$(12345.68));
});
test('sem a carga da empresa não há redutor, e a conta diz', () => {
  const r = c(100000); assert.equal(r.redutorCalculado, false); assert.equal(r.redutor, 0); assert.equal(r.aePJ, null);
  assert.equal(c(100000, { aePJ: 0 }).redutorCalculado, true); assert.equal(c(100000, { aePJ: 0 }).redutor, 0);
});
test('entrada vazia, meses fora da faixa e valores grandes', () => {
  assert.deepEqual(D.calcular({}), { erro: 'vazio' });
  assert.equal(c(10000, { meses: 0 }).meses, 12); assert.equal(c(10000, { meses: 40 }).meses, 12); assert.equal(c(10000, { meses: 3 }).recebido, r$(30000));
  const r = D.calcular({ mensal: 99999999999999, meses: 12, aePJ: 1000 }); // R$ 999 bilhões por mês: os centavos continuam exatos
  assert.equal(r.retidoMes, 10000000000000); assert.equal(r.minimo, r.bruto - r.redutor); assert.ok(Number.isSafeInteger(r.bruto));
});
