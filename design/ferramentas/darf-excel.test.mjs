// node --test design/ferramentas/darf-excel.test.mjs
// Gera a planilha do Darf em atraso (ferramentas/darf-em-atraso/exportar.js + a write-excel-file de assets/js/vendor), reabre o .xlsx
// pelo XML e confere com a conta.js, centavo a centavo: o valor gravado em cada célula e o que a fórmula dá quando é recalculada.
// O leitor de planilha e o avaliador de fórmulas são os da Selic (selic-excel-lib.mjs), que imitam o ARRED do Excel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { S, taxas, gravado, escritor, lerPlanilha, recalcular } from './selic-excel-lib.mjs';
const require = createRequire(import.meta.url);
const D = require('../../ferramentas/darf-em-atraso/conta.js'), X = require('../../ferramentas/darf-em-atraso/exportar.js');
const { casos } = JSON.parse(readFileSync(new URL('./darf-casos.json', import.meta.url)));
const cent = v => Math.round(v * 100), pontos = v => Math.round(v * 10000), { L, J } = X;
const serial = iso => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000) + 25569;   // o número de série do Excel

function dados(e, extra = {}) {
  return { centavos: e.centavos, vencimento: e.vencimento, pagamento: e.pagamento, resultado: D.calcular(e, taxas), caso: {}, ultimaTaxa: S.ultimo(taxas), gravado,
    consulta: null, geradaEm: new Date(2026, 11, 31, 10, 30), versaoConta: D.VERSAO, conferida: D.CONFERIDA, ...extra };
}
const gerar = async d => lerPlanilha(Buffer.from(await X.gerar(escritor, d).toArrayBuffer()));

function conferir(p, d, o) {
  const f = p.folhas.Darf, r = d.resultado, v = recalcular(p.folhas);
  const duas = (ref, esperado, medida = cent) => {
    assert.ok(f[ref] && f[ref].f, `${o}: ${ref} sem fórmula`);
    assert.equal(medida(f[ref].v), esperado, `${o}: ${ref} gravado`);
    assert.equal(medida(v('Darf', ref)), esperado, `${o}: ${ref} recalculado por ${f[ref].f}`);
  };
  assert.equal(cent(f['B' + L.valor].v), d.centavos, o); assert.equal(f['B' + L.valor].f, undefined, 'o principal é número digitável');
  assert.equal(f['B' + L.vencimento].v, serial(d.vencimento), o + ': data do vencimento sem fuso');
  assert.equal(f['B' + L.inicio].v, serial(r.inicio), o); assert.equal(f['B' + L.pagamento].v, serial(d.pagamento), o);
  duas('B' + L.dias, r.dias, x => x); duas('B' + L.pct, r.pct, pontos); duas('B' + L.multa, r.multa);
  if (r.meses.length) duas('B' + L.taxa, r.taxa, pontos); else assert.equal(f['B' + L.taxa].v, 0);
  duas('B' + L.juros, r.juros); duas('B' + L.total, r.total);
  assert.equal(cent(f['B' + L.pagina].v), r.total); assert.equal(f['B' + L.pagina].f, undefined, 'o total da página é fixo');
  assert.equal(v('Darf', 'C' + L.pagina), 'confere com a fórmula', o);
  duas('B' + L.leiDias, r.lei.dias, x => x); duas('B' + L.leiPct, r.lei.pct, pontos); duas('B' + L.leiMulta, r.lei.multa); duas('B' + L.leiTotal, r.lei.total);
  assert.equal(f['A' + L.cabeca].v, 'Dia de atraso');
  r.linhas.forEach((l, i) => { assert.equal(f['A' + (L.primeira + i)].v, l.n); assert.equal(f['B' + (L.primeira + i)].v, serial(l.dia)); });
  const j = p.folhas.Juros;
  r.meses.forEach((l, i) => {
    const k = J.primeira + i;
    assert.equal(pontos(j['B' + k].v), l.taxa, o); assert.equal(pontos(v('Juros', 'C' + k)), l.acumulada, o);
    assert.equal(cent(v('Juros', 'D' + k)), Math.round(d.centavos * l.acumulada / 10000), o + ' juros de ' + l.mes);
    assert.equal(cent(j['D' + k].v), Math.round(d.centavos * l.acumulada / 10000), o);
  });
  if (r.meses.length) assert.equal(j['A' + (J.primeira + r.meses.length)].v, 'Total');
}

test('os casos de darf-casos.json: valor gravado e fórmula dão o centavo da conta', async () => {
  for (const c of casos) { const d = dados(c); conferir(await gerar(d), d, c.nome); }
});
test('três abas, nome do arquivo e nada de autor', async () => {
  const d = dados(casos[0]), saida = X.gerar(escritor, d), p = lerPlanilha(Buffer.from(await saida.toArrayBuffer()));
  assert.deepEqual(p.nomes, ['Darf', 'Juros', 'Regra']);
  assert.equal(saida.nome, 'darf-em-atraso-2026-09-30-2026-10-20.xlsx');
  assert.match(p.arquivos['docProps/core.xml'], /<dc:creator><\/dc:creator>/);
  assert.match(p.arquivos['xl/workbook.xml'], /_xlnm\.Print_Area/);
  assert.match(p.arquivos['xl/worksheets/sheet1.xml'], /fitToWidth="1"/);
  assert.ok(p.textos.some(t => t.includes('sicalc.receita.fazenda.gov.br')), 'o aviso do Sicalc vai na planilha');
  assert.ok(p.textos.some(t => t.includes('Regra conferida em 31/12/2026')));
  assert.ok(p.textos.every(t => !/[–—]/.test(t)), 'sem travessão');
});
test('trocar o principal ou a data do pagamento refaz a conta', async () => {
  const d = dados(casos[0]), p = await gerar(d);
  const outro = D.calcular({ centavos: 2500000, vencimento: d.vencimento, pagamento: d.pagamento }, taxas);
  let v = recalcular(p.folhas, { ['Darf!B' + L.valor]: 25000 });
  assert.equal(cent(v('Darf', 'B' + L.multa)), outro.multa); assert.equal(cent(v('Darf', 'B' + L.juros)), outro.juros); assert.equal(cent(v('Darf', 'B' + L.total)), outro.total);
  assert.equal(v('Darf', 'C' + L.pagina), 'planilha alterada depois de gerada');
  // pagamento cinco dias depois, ainda no mesmo mês: só a multa muda
  const depois = D.calcular({ centavos: d.centavos, vencimento: d.vencimento, pagamento: D.mais(d.pagamento, 5) }, taxas);
  v = recalcular(p.folhas, { ['Darf!B' + L.pagamento]: serial(D.mais(d.pagamento, 5)) });
  assert.equal(v('Darf', 'B' + L.dias), depois.dias); assert.equal(cent(v('Darf', 'B' + L.multa)), depois.multa);
  // pagamento antes do primeiro dia contado: zero dia
  v = recalcular(p.folhas, { ['Darf!B' + L.pagamento]: serial(d.vencimento) });
  assert.equal(v('Darf', 'B' + L.dias), 0); assert.equal(cent(v('Darf', 'B' + L.multa)), 0);
});
test('identificação do caso: vai limpa para a planilha e some quando vazia', async () => {
  const d = dados(casos[0], { caso: { contribuinte: '  Padaria\tda Dona Marta\n Ltda. ', codigo: '2089', periodo: '3º trimestre de 2026', observacao: 'x'.repeat(400) } });
  const f = (await gerar(d)).folhas.Darf;
  assert.equal(f['B' + L.contribuinte].v, 'Padaria da Dona Marta Ltda.'); assert.equal(f['B' + L.codigo].v, '2089'); assert.equal(f['B' + L.observacao].v.length, 240);
  assert.equal((await gerar(dados(casos[0]))).folhas.Darf['B' + L.contribuinte], undefined);
});
test('valores que passam dos 15 algarismos do Excel usam a fórmula em centavos inteiros', async () => {
  for (const c of [98765432199, 12345678905, 99999999999, 31415926535, 27182818285]) {
    const d = dados({ centavos: c, vencimento: '2021-03-31', pagamento: '2026-12-30' });
    conferir(await gerar(d), d, 'R$ ' + c / 100);
  }
});
