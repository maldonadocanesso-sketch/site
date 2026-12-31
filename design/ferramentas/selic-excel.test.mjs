// node --test design/ferramentas/selic-excel.test.mjs
// Gera a planilha da memória (ferramentas/selic/exportar.js + a write-excel-file de assets/js/vendor), reabre o .xlsx pelo XML
// e confere com a conta.js, centavo a centavo: o valor gravado em cada célula e o valor que a fórmula dá quando é recalculada.
// O recálculo daqui imita o ARRED do Excel (15 dígitos, metade para cima). O Excel de verdade é conferido por selic-excel-abrir.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { S, X, taxas, dados, gerar, lerPlanilha, recalcular } from './selic-excel-lib.mjs';
const casos = JSON.parse(readFileSync(new URL('./selic-casos.json', import.meta.url)));
const cent = v => Math.round(v * 100), pontos = v => Math.round(v * 10000);
const { M, T } = X;

// confere uma planilha inteira contra o resultado da conta.js
function conferir(p, d) {
  const m = p.folhas['Memória'], r = d.resultado, c = d.centavos, v = recalcular(p.folhas), n = r.linhas.length, tot = M.primeira + n;
  const duas = (ref, esperado, o) => {   // valor gravado e valor recalculado pela fórmula
    assert.ok(m[ref] && m[ref].f, `${o}: ${ref} sem fórmula`);
    assert.equal(cent(m[ref].v), esperado, `${o}: ${ref} gravado`);
    assert.equal(cent(v('Memória', ref)), esperado, `${o}: ${ref} recalculado por ${m[ref].f}`);
  };
  const o = `${c} de ${d.inicio} a ${d.fim}`;
  assert.equal(cent(m['G' + M.valor].v), c, o); assert.equal(m['G' + M.valor].f, undefined, 'o valor original é número digitável');
  assert.equal(cent(m['G' + M.pagina].v), r.total, o); assert.equal(m['G' + M.pagina].f, undefined, 'o valor da página é fixo');
  duas('G' + M.juros, r.juros, o); duas('G' + M.total, r.total, o);
  assert.equal(v('Memória', 'H' + M.pagina), 'confere com a fórmula', o);
  if (!n) { assert.equal(m['G' + M.taxa].v, 0); return; }
  assert.equal(pontos(m['G' + M.taxa].v), r.taxa, o); assert.equal(pontos(v('Memória', 'G' + M.taxa)), r.taxa, o);
  let antes = 0;
  r.linhas.forEach((l, i) => {
    const k = M.primeira + i, ja = Math.round(c * l.acumulada / 10000), em = `${o}, linha ${l.mes}`;
    assert.equal(m['B' + k].f, l.final ? `$G$${M.um}` : 'Taxas!' + X.celulaTaxa(l.mes), em);
    assert.equal(pontos(v('Memória', 'B' + k)), l.taxa, em); assert.equal(pontos(m['B' + k].v), l.taxa, em);
    assert.ok(m['C' + k].f, em); assert.equal(pontos(v('Memória', 'C' + k)), l.acumulada, em); assert.equal(pontos(m['C' + k].v), l.acumulada, em);
    duas('D' + k, ja - antes, em); duas('E' + k, ja, em); duas('F' + k, c + ja, em);
    assert.equal(cent(m['G' + k].v), c + ja, em); assert.equal(m['G' + k].f, undefined, em);
    antes = ja;
  });
  assert.equal(m['A' + tot].v, 'Total');
  assert.equal(pontos(v('Memória', 'B' + tot)), r.taxa, o); assert.equal(pontos(v('Memória', 'C' + tot)), r.taxa, o);
  duas('D' + tot, r.juros, o); duas('E' + tot, r.juros, o); duas('F' + tot, r.total, o);
  assert.equal(cent(m['G' + tot].v), r.total, o);
}

// Origem: tabela oficial da Receita (Sicalc), em selic-casos.json. Uma planilha por vencimento, com valores que não são redondos.
for (const t of casos.tabelas) {
  const meses = Object.entries(t.total);
  test(`planilha para cada vencimento da tabela da Receita, pagamento em ${t.pagamento}: ${meses.length} arquivos`, async () => {
    let k = 0;
    for (const [mes, total] of meses) {
      const c = [1000000, 123457, 98765432199, 1, 33333][k++ % 5], d = dados(c, mes, t.pagamento);
      const p = lerPlanilha(await gerar(d));
      assert.equal(pontos(p.folhas['Memória']['G' + M.taxa].v), Math.round(parseFloat(total) * 100), `vencimento ${mes}: Selic acumulada da Receita`);
      conferir(p, d);
    }
  });
}

test('o exemplo da página: R$ 10.000 de 03/2021 a 12/2026 dá 64,84% e R$ 16.484,00', async () => {
  const d = dados(1000000, '2021-03', '2026-12'), saida = X.gerar((await import('./selic-excel-lib.mjs')).escritor, d);
  assert.equal(saida.nome, 'selic-2021-03-2026-12.xlsx');
  const p = lerPlanilha(await gerar(d)), m = p.folhas['Memória'];
  assert.deepEqual(p.nomes, ['Memória', 'Taxas', 'Regra']);
  assert.equal(m.G8.v, 0.6484); assert.equal(m.G9.v, 6484); assert.equal(m.G10.v, 16484);
  assert.equal(m.G8.f, 'ROUND(SUM(B14:B82),4)'); assert.equal(m.G9.f, 'ROUND(G4*G8,2)'); assert.equal(m.G10.f, 'ROUND(G4+G9,2)');
  assert.equal(m.B14.f, 'Taxas!E30'); assert.equal(p.folhas.Taxas.E30.v, 0.0021);   // abril de 2021: 0,21%
  assert.equal(m.B82.f, '$G$7'); assert.equal(m.G7.v, 0.01);                          // dezembro de 2026: o 1% fixo
  assert.equal(Object.values(m).filter(c => c.f).length, 69 * 5 + 5 + 4, 'cinco fórmulas por mês, cinco no total, quatro no resumo');
  conferir(p, d);
});

test('mesmo mês sai sem juros e sem tabela; mês seguinte sai só com o 1%', async () => {
  let d = dados(1000000, '2026-12', '2026-12'), p = lerPlanilha(await gerar(d));
  conferir(p, d); assert.match(p.folhas['Memória'].A14.v, /mesmo mês/);
  d = dados(1000000, '2026-11', '2026-12'); p = lerPlanilha(await gerar(d));
  conferir(p, d); assert.equal(p.folhas['Memória'].B14.f, '$G$7'); assert.equal(p.folhas['Memória'].A15.v, 'Total');
});

// A página faz Math.round(centavos * taxa / 10000). A planilha faz ROUND(valor * taxa; 2). O risco é o meio centavo exato.
test('trocar o valor original refaz a conta com o mesmo arredondamento da página, inclusive no meio centavo', async () => {
  const d = dados(1000000, '2021-03', '2026-12'), p = lerPlanilha(await gerar(d)), n = d.resultado.linhas.length, tot = M.primeira + n;
  const valores = []; for (let x = 1; valores.length < 300; x++) if (x * d.resultado.taxa % 10000 === 5000) valores.push(x);
  for (let k = 0; k < 300; k++) valores.push(1 + (k * 7919 * 104729) % 987654321);
  for (const c of valores) {
    const r = S.calcular(c, d.inicio, d.fim, taxas), v = recalcular(p.folhas, { ['Memória!G' + M.valor]: c / 100 });
    assert.equal(cent(v('Memória', 'G' + M.juros)), r.juros, `juros de ${c} centavos`);
    assert.equal(cent(v('Memória', 'G' + M.total)), r.total, `total de ${c} centavos`);
    assert.equal(cent(v('Memória', 'D' + tot)), r.juros, `soma dos juros do mês de ${c} centavos`);
    assert.equal(cent(v('Memória', 'F' + tot)), r.total, `última linha de ${c} centavos`);
    if (c !== d.centavos) assert.equal(v('Memória', 'H' + M.pagina), 'planilha alterada depois de gerada');
  }
});

// Visto no Excel em 31/12/2026: =ROUND(987654321,99*1,3804;2) dá 1.363.358.026,08, e a conta certa (,074996) dá ,07.
test('acima de 15 algarismos a planilha troca o ARRED pela conta em centavos inteiros e continua igual à página', async () => {
  const d = dados(98765432199, '2007-10', '2026-12'), p = lerPlanilha(await gerar(d)), m = p.folhas['Memória'];
  assert.equal(X.montar(d).exato, true); assert.equal(X.montar(dados(1000000, '2021-03', '2026-12')).exato, false);
  assert.match(m.E14.f, /^\(INT\(ROUND\(\$G\$4\*100,0\)\*ROUND\(C14\*10000,0\)\/10000\)\+IF\(/);
  assert.equal(cent(m.E197.v), 136335802607);   // fevereiro de 2023: 987.654.321,99 x 138,04% = 1.363.358.026,074996
  assert.ok(p.textos.join('\n').includes('centavos inteiros, com INT'));
  conferir(p, d);
});

test('a aba Taxas traz a série inteira da taxas.js, e a aba Regra traz base legal, limites, versão, endereço e aviso', async () => {
  const p = lerPlanilha(await gerar(dados(1000000, '2021-03', '2026-12'))), t = p.folhas.Taxas, meses = Object.keys(taxas);
  for (const mes of meses) assert.equal(pontos(t[X.celulaTaxa(mes)].v), taxas[mes], mes);
  assert.equal(Object.values(t).filter(c => typeof c.v === 'number' && c.v < 1).length, meses.length, 'nenhuma taxa a mais');
  assert.equal(t['A' + T.primeira].v, 1998);
  const texto = p.textos.join('\n');
  for (const trecho of ['Banco Central do Brasil', 'série 4390', 'Taxas gravadas na página em 31/12/2026', 'Lei 9.430/1996, art. 61, § 3º', 'Lei 9.250/1995, art. 39, § 4º', 'Lei 9.532/1997, art. 73',
    'IN RFB 2.055/2021, arts. 148 a 151', 'LC 214/2025, art. 29, § 2º', 'Multa de mora, multa de ofício e encargo legal', 'Regra conferida em', '31/12/2026', `Conta ${S.VERSAO}, planilha ${X.VERSAO}`,
    'https://rafaelcanesso.com/ferramentas/selic/', 'Estimativa informativa', 'Sicalc'])
    assert.ok(texto.includes(trecho), 'falta na planilha: ' + trecho);
  assert.ok(!/[–—]/.test(texto), 'sem travessão na planilha');
});

test('restituição troca os rótulos e a regra; a consulta à API aparece na extração', async () => {
  const d = dados(250000, '2023-05', '2026-12', { tipo: 'credito', consulta: new Date(2027, 0, 5), ultimoGravado: '2026-10' }), p = lerPlanilha(await gerar(d)), texto = p.textos.join('\n');
  conferir(p, d);
  for (const trecho of ['Mês do pagamento a maior', 'Mês da restituição ou compensação', 'Restituição ou compensação', 'Lei 9.250/1995, art. 39, § 4º; Lei 9.532/1997, art. 73', 'Os meses depois de 10/2026 foram consultados na API do Banco Central em 05/01/2027'])
    assert.ok(texto.includes(trecho), 'falta: ' + trecho);
  assert.ok(!texto.includes('Mês do vencimento'));
});

test('a identificação do caso entra como texto, nunca como fórmula, e só quando foi digitada', async () => {
  const caso = { processo: '0000000-00.2026.4.03.6100', contribuinte: 'Empresa <de> "Teste" & Cia.', tributo: '=1+1', observacao: 'linha um\nlinha dois\u0007' + 'x'.repeat(400) };
  let p = lerPlanilha(await gerar(dados(1000000, '2021-03', '2026-12', { caso }))), m = p.folhas['Memória'];
  assert.equal(m.B4.v, caso.processo); assert.equal(m.B5.v, caso.contribuinte); assert.equal(m.B6.v, '=1+1'); assert.equal(m.B6.f, undefined);
  assert.equal(m.B8.v.length, 240); assert.ok(m.B8.v.startsWith('linha um linha dois x'));
  p = lerPlanilha(await gerar(dados(1000000, '2021-03', '2026-12')));
  assert.equal(p.folhas['Memória'].B4, undefined); assert.ok(!p.textos.join('\n').includes('0000000-00'));
});

test('impressão: A4 paisagem, área, cabeçalho repetido, rodapé com a página, cabeçalho congelado, arquivo sem autor', async () => {
  const p = lerPlanilha(await gerar(dados(1000000, '2021-03', '2026-12'))), a = p.arquivos, f1 = a['xl/worksheets/sheet1.xml'];
  for (const n of [1, 2, 3]) {
    const f = a[`xl/worksheets/sheet${n}.xml`];
    assert.match(f, /<pageSetup paperSize="9" orientation="landscape" fitToWidth="1"/); assert.match(f, /<sheetPr><pageSetUpPr fitToPage="1"\/><\/sheetPr><dimension/);
    assert.match(f, /<oddFooter>[^<]*rafaelcanesso\.com\/ferramentas\/selic\/[^<]*Página &amp;P de &amp;N<\/oddFooter>/); assert.match(f, /showGridLines="false"/);
    assert.ok(f.indexOf('<pageMargins') < f.indexOf('<pageSetup') && f.indexOf('<pageSetup') < f.indexOf('<headerFooter'), 'ordem dos elementos');
  }
  assert.match(f1, new RegExp(`<pane ySplit="${M.cabeca}"[^>]*state="frozen"`));
  assert.match(a['xl/workbook.xml'], /<definedName name="_xlnm\.Print_Area" localSheetId="0">'Memória'!\$A\$1:\$H\$87<\/definedName>/);
  assert.match(a['xl/workbook.xml'], /<definedName name="_xlnm\.Print_Titles" localSheetId="0">'Memória'!\$13:\$13<\/definedName>/);
  assert.match(a['docProps/core.xml'], /<dc:title>Memória de cálculo Selic, 03\/2021 a 12\/2026<\/dc:title>/); assert.match(a['docProps/core.xml'], /<dc:creator><\/dc:creator>/);
  assert.match(a['xl/styles.xml'], /R\$/); assert.match(a['xl/styles.xml'], /0\.0000%/); assert.match(a['xl/styles.xml'], /Calibri/);
});

// Os extremos que a página aceita: de 1 centavo a R$ 9.999.999.999,99, o primeiro mês da série, 347 linhas, o mesmo mês e o mês seguinte.
// O esperado sai de BigInt, sem ponto flutuante, para pegar também um erro da própria conta.js.
test('extremos: centavos, bilhões, série inteira desde 01/1998, mesmo mês e valor zero', async () => {
  for (const c of [1, 99, 101, 123457, 999999999999, 999999999998, 654321098765, 333333333333, 500000000000, 0])
    for (const [i, f] of [['1998-01', '2026-12'], ['1998-01', '1998-01'], ['1998-01', '1998-02'], ['1998-01', '1998-03'], ['2026-12', '2026-12'], ['2001-07', '2026-12']]) {
      const d = dados(c, i, f), p = lerPlanilha(await gerar(d));
      assert.equal(BigInt(d.resultado.juros), (BigInt(c) * BigInt(d.resultado.taxa) + 5000n) / 10000n, `conta.js exata em ${c}, ${i} a ${f}`);
      conferir(p, d);
    }
  const d = dados(999999999999, '1998-01', '2026-12'), p = lerPlanilha(await gerar(d));
  assert.equal(d.resultado.linhas.length, 347); assert.equal(p.folhas['Memória'].A361.v, 'Total');
  // a coluna de dinheiro alarga para o maior valor caber em negrito (R$ 45.865.999.999,95 tem 20 letras): sem isso o Excel mostra #####
  const larguras = [...p.arquivos['xl/worksheets/sheet1.xml'].matchAll(/<col min="(\d+)" max="\d+" width="([\d.]+)"/g)].map(x => +x[2]);
  for (const k of [3, 4, 5, 6]) assert.ok(larguras[k] >= 22, 'coluna ' + 'ABCDEFGH'[k] + ' estreita: ' + larguras[k]);
});

// Tipo de cada célula no XML: texto digitado é sempre texto (t="s"), nunca fórmula; data e dinheiro são número.
test('texto que tenta virar fórmula sai como texto, com acento, aspas e sinais, e o XML continua válido', async () => {
  const caso = { processo: '=HYPERLINK("http://exemplo.invalid","clique")', contribuinte: '+SOMA(1;2) "aspas" \'apóstrofo\' <b>&amp; Ação Ñ 日本 😀', tributo: '@cmd|\' /C calc\'!A0', observacao: '-1+1 \t _x000D_ \uFFFE\uFFFF]]> =2*3' };
  const p = lerPlanilha(await gerar(dados(123457, '1998-01', '2026-12', { caso }))), m = p.folhas['Memória'], x = p.arquivos['xl/worksheets/sheet1.xml'];
  assert.equal(m.B4.v, caso.processo); assert.equal(m.B5.v, caso.contribuinte); assert.equal(m.B6.v, caso.tributo);
  assert.equal(m.B8.v, '-1+1 _x005F_x000D_ ]]> =2*3');   // a biblioteca protege o _x000D_, que o Excel leria como quebra de linha
  for (const r of ['B4', 'B5', 'B6', 'B8']) { assert.equal(m[r].f, undefined, r); assert.match(x, new RegExp(`<c r="${r}" s="\\d+" t="s"><v>\\d+</v></c>`), r + ' é texto compartilhado'); }
  assert.match(x, /<c r="G4" s="\d+"><v>1234\.57<\/v><\/c>/, 'valor original é número');
  assert.match(x, /<c r="G5" s="\d+"><v>35796<\/v><\/c>/, 'mês do vencimento é data: 01/01/1998');
  assert.match(x, /<c r="A14" s="\d+"><v>35827<\/v><\/c>/, 'primeira competência é data: 01/02/1998');
  assert.equal([...x.matchAll(/<f>/g)].length, 347 * 5 + 5 + 4, 'nenhuma fórmula a mais');
  for (const [nome, t] of Object.entries(p.arquivos)) assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(t), 'caractere inválido em ' + nome);
});

test('identificação comprida não é cortada: a linha cresce com o texto', async () => {
  const caso = { processo: 'P'.repeat(80), contribuinte: 'C'.repeat(100), tributo: 'IRPJ', observacao: 'o'.repeat(240) };
  const p = lerPlanilha(await gerar(dados(1000000, '2021-03', '2026-12', { caso }))), x = p.arquivos['xl/worksheets/sheet1.xml'];
  const altura = n => +(new RegExp(`<row r="${n}"[^>]*? ht="([\\d.]+)"`).exec(x) || [0, 0])[1];
  assert.ok(altura(4) >= 30, 'processo de 80 letras pede duas linhas'); assert.ok(altura(5) >= 45, 'contribuinte de 100 letras pede três linhas'); assert.equal(altura(6), 0, 'texto curto fica na altura padrão');
  assert.ok(altura(8) + altura(9) + altura(10) + altura(11) >= 6 * 15, 'observação de 240 letras pede seis linhas');
  for (const r of ['B4:D4', 'B5:D5', 'B6:D6', 'B8:D11']) assert.ok(x.includes(`<mergeCell ref="${r}"/>`), 'mescla ' + r);
});

// A biblioteca é a write-excel-file 4.1.24 (MIT), copiada do npm. Se o arquivo mudar, este teste avisa.
test('a biblioteca guardada no repositório é a mesma que foi conferida', () => {
  const pasta = new URL('../../assets/js/vendor/write-excel-file/', import.meta.url);
  assert.equal(createHash('sha256').update(readFileSync(new URL('write-excel-file.min.js', pasta))).digest('hex'), 'f581796967a3be4ae7edf4a91656ef225e0239db5e6545aedac5ba6197b016e0');
  assert.match(readFileSync(new URL('LICENSE', pasta), 'utf8'), /MIT License/);
});
