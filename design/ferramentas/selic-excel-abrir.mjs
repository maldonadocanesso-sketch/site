// Abre a planilha da Selic no Excel de verdade, sem janela, manda recalcular tudo e compara com a conta.js, centavo a centavo.
// Uso, na raiz: node design/ferramentas/selic-excel-abrir.mjs [pasta-para-guardar-xlsx-e-pdf]
// Precisa do Excel instalado (Windows). Sem Excel, avisa e sai com código 0: o teste de node (selic-excel.test.mjs) continua valendo.
// O que confere: 1) os casos de sempre, recalculados pelo Excel; 2) o arredondamento, trocando o valor original (G4) por centenas de
// valores, a maioria escolhida para cair exatamente em meio centavo, onde ARRED do Excel e Math.round da página poderiam divergir.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { S, X, taxas, dados, gerar } from './selic-excel-lib.mjs';

const EXCEL = ['C:/Program Files/Microsoft Office/root/Office16/EXCEL.EXE', 'C:/Program Files (x86)/Microsoft Office/root/Office16/EXCEL.EXE'].find(existsSync);
if (!EXCEL) { console.log('Excel não encontrado nesta máquina. Nada foi conferido aqui.'); process.exit(0); }
const pasta = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(), 'selic-xlsx-'));
mkdirSync(pasta, { recursive: true });

const casos = [[1000000, '2021-03', '2026-12'], [123456, '2024-06', '2026-12'], [1000000, '2026-10', '2026-12'], [1000000, '2026-11', '2026-12'], [1000000, '2026-12', '2026-12'], [98765432199, '1998-01', '2026-12'], [98765432199, '2007-10', '2026-12'], [1, '2010-05', '2026-12'],
  // os extremos: o maior valor que a página aceita, a série inteira (347 linhas), o primeiro mês da série e valores de centenas de bilhões
  [999999999999, '1998-01', '2026-12'], [654321098765, '2001-07', '2026-12'], [333333333333, '2015-02', '2019-08'], [500000000000, '2026-11', '2026-12'], [123457, '1998-01', '1998-01'], [123457, '1998-01', '1998-02'], [123457, '1998-01', '1998-03']];
// texto que tenta virar fórmula: tem de chegar ao Excel como texto, igual ao que foi digitado (sem os espaços das pontas)
const CASO = { processo: '=HYPERLINK("http://exemplo.invalid","clique")', contribuinte: '+SOMA(1;2) "aspas" \'apóstrofo\' <b>&amp; Ação Ñ 日本', tributo: '@cmd|\' /C calc\'!A0', observacao: '-1+1 _x000D_ =2*3' };
const exato = (c, taxa) => Number((BigInt(c) * BigInt(taxa) + 5000n) / 10000n);   // os juros sem depender de ponto flutuante
const plano = [], cent = v => Math.round(v * 100);
for (const [c, i, f] of casos) {
  const d = dados(c, i, f, plano.length === 1 ? { caso: CASO } : {}), arquivo = join(pasta, X.nomeArquivo(i, f).replace('.xlsx', `-${c}.xlsx`));
  writeFileSync(arquivo, await gerar(d));
  const r = d.resultado, n = r.linhas.length, tot = X.M.primeira + n;
  // valores para pôr em G4: os que dão meio centavo exato nos juros (centavos * taxa termina em 5000) e alguns quaisquer
  const trocas = [];
  if (n) { for (let x = 1; x < 4000000 && trocas.length < 150; x++) if (x * r.taxa % 10000 === 5000) trocas.push(x); for (let k = 0; k < 50; k++) trocas.push(1 + (k * 7919 * 104729) % 987654321); }
  // nos arquivos com a fórmula em centavos inteiros, a troca também vai a valores de bilhões
  if (n && X.montar(d).exato) for (let k = 0; k < 60; k++) trocas.push(k < 30 ? 999999999999 - k * 1234567891 : 100000000000 + k * 9876543211);
  // cada linha da tabela: os juros acumulados (coluna E) que a página calculou
  const linhas = r.linhas.map(l => Math.round(c * l.acumulada / 10000));
  plano.push({ arquivo, linhas, primeira: X.M.primeira, pdf: c === 1000000 && i === '2021-03' ? arquivo.replace('.xlsx', '.pdf') : '', total: n ? tot : 0, caso: plano.length === 1 ? CASO : null, meses: [i.slice(5) + '/' + i.slice(0, 4), f.slice(5) + '/' + f.slice(0, 4)],
    espera: { taxa: r.taxa, juros: r.juros, total: r.total }, trocas: trocas.map(x => ({ c: x, juros: exato(x, r.taxa) })) });
  if (r.juros !== exato(c, r.taxa)) throw new Error('a conta.js saiu do centavo exato em ' + c);
}
const entrada = join(pasta, '_plano.json'), saida = join(pasta, '_saida.json'), ps = join(pasta, '_abrir.ps1');
writeFileSync(entrada, JSON.stringify(plano));
writeFileSync(ps, `$ErrorActionPreference = 'Stop'
$plano = Get-Content -Raw -Encoding UTF8 '${entrada}' | ConvertFrom-Json
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
$res = @()
try {
  foreach ($p in $plano) {
    $wb = $xl.Workbooks.Open($p.arquivo)
    $xl.CalculateFull()
    $ws = $wb.Worksheets.Item(1)
    $o = [ordered]@{ arquivo = $p.arquivo; abas = $wb.Worksheets.Count; taxa = [double]$ws.Range('G${X.M.taxa}').Value2; juros = [double]$ws.Range('G${X.M.juros}').Value2; total = [double]$ws.Range('G${X.M.total}').Value2; confere = [string]$ws.Range('H${X.M.pagina}').Value2
      texto = [string]$ws.Range('G${X.M.total}').Text; area = [string]$ws.PageSetup.PrintArea; titulos = [string]$ws.PageSetup.PrintTitleRows; paisagem = ($ws.PageSetup.Orientation -eq 2); papel = [int]$ws.PageSetup.PaperSize; rodape = [string]$ws.PageSetup.RightFooter
      congelado = [int]$xl.ActiveWindow.SplitRow; titulo = [string]$wb.Title; autor = [string]$wb.Author; erros = 0; trocas = @()
      meses = @([string]$ws.Range('G${X.M.inicio}').Text, [string]$ws.Range('G${X.M.fim}').Text); caso = @('B4', 'B5', 'B6', 'B8' | ForEach-Object { [string]$ws.Range($_).Value2 }); casoFormula = @('B4', 'B5', 'B6', 'B8' | Where-Object { $ws.Range($_).HasFormula }).Count }
    $usado = $ws.UsedRange
    foreach ($c in $usado.Cells) { if ($c.HasFormula -and $xl.WorksheetFunction.IsError($c)) { $o.erros++ } }
    if ($p.total -gt 0) { $o.colE = @($ws.Range("E$($p.primeira):E$($p.total - 1)").Value2 | ForEach-Object { [double]$_ }) }
    if ($p.total -gt 0) { $o.somaMes = [double]$ws.Range("D$($p.total)").Value2; $o.totalTabela = [double]$ws.Range("F$($p.total)").Value2 }
    if ($p.pdf) { $wb.ExportAsFixedFormat(0, $p.pdf) }
    foreach ($t in $p.trocas) {
      $ws.Range('G${X.M.valor}').Value2 = [double]($t.c / 100)
      $xl.Calculate()
      $o.trocas += ,@([double]$ws.Range('G${X.M.juros}').Value2, [double]$ws.Range("D$($p.total)").Value2, [double]$ws.Range("F$($p.total)").Value2)
    }
    $wb.Close($false)
    $res += $o
  }
} finally { $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl) }
$res | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 '${saida}'
`, 'utf8');
const exec = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', ps], { encoding: 'utf8' });
if (exec.status !== 0) { console.error(exec.stdout, exec.stderr); process.exit(1); }
const lido = JSON.parse(readFileSync(saida, 'utf8').replace(/^\uFEFF/, '')), res = Array.isArray(lido) ? lido : [lido];
let falhas = 0, trocadas = 0;
res.forEach((o, k) => {
  const p = plano[k], e = p.espera, erros = [];
  if (Math.round(o.taxa * 10000) !== e.taxa) erros.push(`taxa ${o.taxa}`);
  if (cent(o.juros) !== e.juros) erros.push(`juros ${o.juros}`);
  if (cent(o.total) !== e.total) erros.push(`total ${o.total}`);
  if (p.total && (cent(o.somaMes) !== e.juros || cent(o.totalTabela) !== e.total)) erros.push('linha de total');
  if (p.total) { const colE = [].concat(o.colE); p.linhas.forEach((j, n) => { if (cent(colE[n]) !== j) erros.push(`linha ${n + 1}: Excel ${colE[n]}, página ${j / 100}`); }); }
  if (o.confere !== 'confere com a fórmula') erros.push('conferência: ' + o.confere);
  if (o.erros) erros.push(o.erros + ' fórmulas com erro');
  if (!o.paisagem || o.papel !== 9 || !o.area || !/P.gina/.test(o.rodape) || o.congelado !== X.M.cabeca || o.autor) erros.push('impressão ou metadados: ' + JSON.stringify(o, ['area', 'titulos', 'paisagem', 'papel', 'rodape', 'congelado', 'autor']));
  if ([].concat(o.meses).join() !== p.meses.join()) erros.push('meses: ' + o.meses);
  if (p.caso && ([].concat(o.caso).join('|') !== [p.caso.processo, p.caso.contribuinte, p.caso.tributo, p.caso.observacao].join('|') || o.casoFormula)) erros.push('identificação do caso: ' + JSON.stringify(o.caso) + ', fórmulas: ' + o.casoFormula);
  o.trocas.forEach((t, j) => { trocadas++; const x = p.trocas[j]; if (cent(t[0]) !== x.juros || cent(t[1]) !== x.juros || cent(t[2]) !== x.c + x.juros) erros.push(`valor original ${x.c / 100}: Excel ${t[0]}, página ${x.juros / 100}`); });
  falhas += erros.length;
  console.log(erros.length ? 'FALHOU' : 'ok', p.arquivo.split(/[\\/]/).pop(), '| Excel:', o.texto, '| área', o.area, '| títulos', o.titulos, '| título:', o.titulo, erros.length ? '\n   ' + erros.slice(0, 8).join('\n   ') : '');
});
console.log(`${res.length} arquivos abertos no Excel, ${trocadas} trocas de valor original conferidas, ${falhas} falhas. Pasta: ${pasta}`);
process.exit(falhas ? 1 : 0);
