// Testa a página da Selic no Chrome sem janela, pelo protocolo de depuração: faz a conta, clica em "Baixar memória em Excel",
// intercepta o download, reabre o arquivo e confere. Também confere o link com #, a impressão e que nada digitado sai do aparelho.
// Antes: python design/ferramentas/previa.py design/_previa-selic/site && python -m http.server 8765 --bind 127.0.0.1 -d design/_previa-selic/site
// Uso:   node design/ferramentas/selic-pagina.mjs [http://127.0.0.1:8765] [pasta-das-capturas]
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { lerPlanilha, recalcular } from './selic-excel-lib.mjs';

const BASE = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, ''), SAIDA = resolve(process.argv[3] || 'design/_previa-selic/capturas');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORTA = 9400 + Math.floor(Math.random() * 400);
const dorme = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(SAIDA, { recursive: true });
const perfil = mkdtempSync(join(tmpdir(), 'selic-chrome-')), baixados = mkdtempSync(join(tmpdir(), 'selic-baixa-'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
let alvo; for (let i = 0; i < 60 && !alvo; i++) { await dorme(200); try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r));
let id = 0; const espera = new Map(), pedidos = [], erros = [], downloads = [];
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id && espera.has(d.id)) { espera.get(d.id)(d); espera.delete(d.id); return; }
  if (d.method === 'Network.requestWillBeSent') pedidos.push({ url: d.params.request.url, corpo: d.params.request.postData || '' });
  if (d.method === 'Runtime.exceptionThrown') erros.push(JSON.stringify(d.params).slice(0, 400));
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') erros.push(d.params.entry.text + ' ' + (d.params.entry.url || ''));
  if (/download(WillBegin|Progress)$/.test(d.method || '')) downloads.push(d);
};
const cdp = (method, params = {}) => new Promise(r => { const n = ++id; espera.set(n, d => r(d.result || d)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async expression => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result?.value; };
const foto = async nome => writeFileSync(join(SAIDA, nome + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
const abrir = async (url, l = 1440, a = 900, movel = false) => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: l, height: a, deviceScaleFactor: 1, mobile: movel });
  await cdp('Page.navigate', { url: 'about:blank' }); await dorme(150);
  await cdp('Page.navigate', { url });
  for (let i = 0; i < 100; i++) { await dorme(100); if (await js('document.readyState') === 'complete' && await js('!!window.Selic')) break; }
  await js('document.fonts.ready.then(()=>1)'); await dorme(500);
};
const preencher = (v, mi, ai, mf, af, tipo = 'debito') => js(`(() => { const $ = i => document.getElementById(i);
  document.querySelector('[name=tipo][value=${tipo}]').checked = true; $('valor').value = '${v}'; $('mes-i').value = '${mi}'; $('ano-i').value = '${ai}'; $('mes-f').value = '${mf}'; $('ano-f').value = '${af}';
  $('valor').dispatchEvent(new Event('input', { bubbles: true })); return $('r-total').textContent; })()`);
const baixar = async () => {
  const antes = readdirSync(baixados).length; await js(`document.getElementById('excel').click()`);
  for (let i = 0; i < 100; i++) { await dorme(150); const l = readdirSync(baixados).filter(f => f.endsWith('.xlsx')); if (l.length > antes) { await dorme(300); return l; } }
  throw new Error('o download não chegou: ' + await js(`document.getElementById('copiar-aviso').textContent`));
};
const feito = [];
const ok = (nome) => { feito.push(nome); console.log('ok  ' + nome); };
let saiu = 0;
try {
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Network.enable');
  await cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: baixados, eventsEnabled: true });
  const pagina = BASE + '/ferramentas/selic/';

  // 1. a conta de R$ 10.000, de 03/2021 a 12/2026
  await abrir(pagina); await foto('01-abertura');
  assert.equal(await js('document.title.startsWith("Calculadora Selic para tributo federal, com memória em Excel")'), true);
  assert.equal((await preencher('10000', '03', '2021', '12', '2026')).replace(/\u00a0/g, ' '), 'R$ 16.484,00'); ok('R$ 10.000 de 03/2021 a 12/2026 dá R$ 16.484,00 na tela');
  assert.equal(await js(`document.getElementById('r-taxa').textContent`), '64,84%');
  assert.equal(await js(`document.getElementById('linhas').rows.length`), 69);
  assert.ok(!pedidos.some(p => /write-excel-file|exportar\.js/.test(p.url)), 'a biblioteca não pode vir antes do clique'); ok('a biblioteca de Excel não é pedida na carga da página');
  await js(`document.querySelector('.resultado').scrollIntoView()`); await dorme(300); await foto('02-resultado');
  await js(`document.querySelector('.sx-caso').scrollIntoView({ block: 'center' })`); await dorme(300); await foto('03-caso-e-botoes');

  // 2. o clique, o download e o arquivo
  const antesDoClique = pedidos.length;
  let lista = await baixar();
  assert.deepEqual(lista, ['selic-2021-03-2026-12.xlsx']); ok('o clique gerou ' + lista[0] + (downloads.length ? ' (evento de download recebido)' : ''));
  assert.ok(pedidos.some(p => p.url.includes('/assets/js/vendor/write-excel-file/write-excel-file.min.js')) && pedidos.some(p => p.url.includes('/ferramentas/selic/exportar.js')));
  let buf = readFileSync(join(baixados, lista[0])), p = lerPlanilha(buf), m = p.folhas['Memória'];
  writeFileSync(join(SAIDA, 'baixado-' + lista[0]), buf);
  assert.deepEqual(p.nomes, ['Memória', 'Taxas', 'Regra']); assert.equal(m.G10.v, 16484); assert.equal(m.G10.f, 'ROUND(G4+G9,2)'); assert.equal(m.G8.v, 0.6484); assert.equal(m.B14.f, 'Taxas!E30');
  assert.equal(recalcular(p.folhas)('Memória', 'G10'), 16484); assert.equal(m.B4, undefined);
  assert.match(await js(`document.getElementById('copiar-aviso').textContent`), /Planilha pronta: selic-2021-03-2026-12\.xlsx/); ok('o arquivo baixado tem as três abas, as fórmulas e R$ 16.484,00');
  const noClique = pedidos.slice(antesDoClique).map(q => q.url).filter(u => !/youtube|ytimg|google|gstatic|doubleclick|ggpht/.test(u));
  const semBlob = noClique.filter(u => !u.startsWith('blob:' + BASE));
  assert.equal(semBlob.length, 2, 'pedidos no clique: ' + noClique.join(' '));
  assert.ok(semBlob[0].startsWith(BASE + '/assets/js/vendor/write-excel-file/write-excel-file.min.js') && semBlob[1].startsWith(BASE + '/ferramentas/selic/exportar.js'), noClique.join(' '));
  ok('no clique saem só dois pedidos, os dois a este site (biblioteca e exportar.js), e o arquivo vem de um blob: local');

  // 3. identificação do caso: vai para a planilha, não vai para o endereço nem para pedido de rede
  rmSync(join(baixados, lista[0]));
  await js(`(() => { const $ = i => document.getElementById(i); $('c-processo').value = 'PROC-SEGREDO-123'; $('c-contribuinte').value = 'CONTRIBUINTE-SEGREDO'; $('c-tributo').value = 'IRPJ-SEGREDO'; $('c-observacao').value = 'OBS-SEGREDO';
    $('c-processo').dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await foto('04-caso-preenchido');
  lista = await baixar(); p = lerPlanilha(readFileSync(join(baixados, lista[0]))); m = p.folhas['Memória'];
  assert.equal(m.B4.v, 'PROC-SEGREDO-123'); assert.equal(m.B5.v, 'CONTRIBUINTE-SEGREDO'); assert.equal(m.B6.v, 'IRPJ-SEGREDO'); assert.equal(m.B8.v, 'OBS-SEGREDO'); ok('processo, contribuinte, tributo e observação entram na planilha');
  await js(`document.getElementById('link').click()`); await dorme(400);
  const url = await js('location.href');
  assert.equal(url, pagina + '#t=debito&v=1000000&i=2021-03&f=2026-12'); ok('o link da conta: ' + url.replace(BASE, ''));
  assert.ok(!/SEGREDO/.test(url)); assert.ok(!pedidos.some(q => /SEGREDO/.test(q.url + q.corpo)), 'dado do caso em pedido de rede');
  assert.ok(!pedidos.some(q => /10000|1000000|16484/.test(q.url.split('?')[0] + q.corpo)), 'valor digitado em pedido de rede');
  const fora = pedidos.map(q => q.url).filter(u => !u.startsWith(BASE) && !/^(about|data|blob):/.test(u));
  assert.deepEqual(fora.filter(u => !/youtube|ytimg|google|gstatic|doubleclick|api\.bcb\.gov\.br/.test(u)), [], 'pedido a terceiro inesperado');
  assert.ok(!fora.some(u => /SEGREDO|16484|1000000/.test(u))); ok('nada do que foi digitado apareceu em endereço ou pedido de rede (' + pedidos.length + ' pedidos vistos, ' + fora.length + ' a terceiros: vídeo do YouTube)');
  assert.equal(await js(`['localStorage','sessionStorage'].map(k => JSON.stringify(Object.assign({}, window[k]))).join('').includes('SEGREDO')`), false);

  // 3b. os extremos pela página: o maior valor aceito, com centavos, desde o primeiro mês da série, e texto que tenta virar fórmula
  rmSync(join(baixados, lista[0]));
  const ruim = { processo: '=HYPERLINK("http://exemplo.invalid","clique")', contribuinte: '+SOMA(1;2) "aspas" \'apóstrofo\' <b>&amp; Ação Ñ', tributo: '@cmd|\' /C calc\'!A0', observacao: '-1+1 =2*3' };
  await js(`(() => { const c = ${JSON.stringify(ruim)}; for (const k in c) document.getElementById('c-' + k).value = c[k]; })()`);
  const antesDoSegundo = pedidos.length;
  assert.equal((await preencher('9.999.999.999,99', '01', '1998', '12', '2026')).replace(/\u00a0/g, ' '), 'R$ 45.865.999.999,95'); assert.equal(await js(`document.getElementById('linhas').rows.length`), 347);
  lista = await baixar(); assert.deepEqual(lista, ['selic-1998-01-2026-12.xlsx']);
  buf = readFileSync(join(baixados, lista[0])); p = lerPlanilha(buf); m = p.folhas['Memória'];
  assert.equal(Math.round(m.G4.v * 100), 999999999999); assert.equal(Math.round(m.G10.v * 100), 4586599999995); assert.equal(Math.round(recalcular(p.folhas)('Memória', 'G10') * 100), 4586599999995); assert.equal(m.A361.v, 'Total');
  for (const [r, k] of [['B4', 'processo'], ['B5', 'contribuinte'], ['B6', 'tributo'], ['B8', 'observacao']]) { assert.equal(m[r].v, ruim[k]); assert.equal(m[r].f, undefined); assert.match(p.arquivos['xl/worksheets/sheet1.xml'], new RegExp(`<c r="${r}" s="\\d+" t="s">`)); }
  assert.deepEqual(pedidos.slice(antesDoSegundo).map(q => q.url).filter(u => !/^blob:/.test(u) && !/youtube|ytimg|google|gstatic|doubleclick|ggpht/.test(u)), [], 'o segundo clique não pede mais nada');
  writeFileSync(join(SAIDA, 'baixado-extremo-' + lista[0]), buf);
  ok('R$ 9.999.999.999,99 de 01/1998 a 12/2026: 347 linhas, R$ 45.865.999.999,95, e =, +, @ e - no começo saem como texto');
  await preencher('0', '03', '2021', '12', '2026'); assert.equal(await js(`document.getElementById('excel').closest('[data-conta]').hidden`), true); assert.match(await js(`document.getElementById('r-aviso').textContent`), /Preencha o valor/);
  assert.equal((await preencher('0,01', '12', '2026', '12', '2026')).replace(/\u00a0/g, ' '), 'R$ 0,01'); lista = await baixar(); assert.ok(lista.includes('selic-2026-12-2026-12.xlsx'));
  p = lerPlanilha(readFileSync(join(baixados, 'selic-2026-12-2026-12.xlsx'))); assert.equal(p.folhas['Memória'].G10.v, 0.01); assert.match(p.folhas['Memória'].A14.v, /mesmo mês/);
  assert.ok(!pedidos.some(q => /HYPERLINK|exemplo\.invalid|SOMA|calc|999999999999|9\.999\.999/.test(decodeURIComponent(q.url.split('?')[0]) + q.corpo)), 'texto ou valor digitado em pedido de rede');
  ok('valor zero não oferece planilha; um centavo no mesmo mês gera a planilha sem tabela');
  for (const f of readdirSync(baixados)) rmSync(join(baixados, f));
  await js(`(() => { for (const k of ['processo', 'contribuinte', 'tributo', 'observacao']) document.getElementById('c-' + k).value = k.toUpperCase() + '-SEGREDO'; })()`);
  await preencher('10000', '03', '2021', '12', '2026');

  // 4. a impressão (PDF pelo navegador), com o caso no cabeçalho
  const pdf = Buffer.from((await cdp('Page.printToPDF', { paperWidth: 8.27, paperHeight: 11.69, printBackground: false, preferCSSPageSize: true })).data, 'base64');
  writeFileSync(join(SAIDA, 'impressao.pdf'), pdf); assert.ok(pdf.length > 20000); ok('impressão em PDF gerada (' + Math.round(pdf.length / 1024) + ' KB)');

  // 5. o link reabre a conta pronta, em outro caso (restituição de R$ 1.234,56, de 06/2024 a 12/2026)
  await abrir(pagina + '#t=credito&v=123456&i=2024-06&f=2026-12');
  assert.equal((await js(`document.getElementById('r-total').textContent`)).replace(/\u00a0/g, ' '), 'R$ 1.627,40');
  assert.equal(await js(`document.querySelector('[name=tipo]:checked').value + ' ' + document.getElementById('valor').value + ' ' + document.getElementById('r-inicio').textContent`), 'credito 1.234,56 Mês do pagamento a maior');
  assert.equal(await js(`document.getElementById('c-processo').value`), ''); ok('o link com # reabre a conta pronta (R$ 1.234,56 de 06/2024 a 12/2026 = R$ 1.627,40) e sem dados do caso');
  lista = await baixar(); assert.ok(lista.includes('selic-2024-06-2026-12.xlsx'));
  p = lerPlanilha(readFileSync(join(baixados, 'selic-2024-06-2026-12.xlsx'))); assert.equal(p.folhas['Memória'].G10.v, 1627.4); assert.ok(p.textos.includes('Mês da restituição ou compensação')); ok('planilha da restituição confere');
  await abrir(pagina + '#t=debito&v=abc&i=2021-13&f=1990-01'); assert.match(await js(`document.getElementById('r-aviso').textContent`), /Preencha o valor/); ok('link com parâmetro inválido é ignorado');
  // o link do exemplo, dentro do texto, muda a conta sem recarregar
  await js(`document.querySelector('#exemplo ~ p a[href^="#t="]').click()`); await dorme(400);
  assert.equal((await js(`document.getElementById('r-total').textContent`)).replace(/\u00a0/g, ' '), 'R$ 16.484,00'); ok('o link do exemplo no texto abre a conta de R$ 16.484,00');

  // 6. capturas do texto e do celular
  await abrir(pagina + '#t=debito&v=1000000&i=2021-03&f=2026-12');
  for (const [alvo, nome] of [['#planilha', '05-texto-planilha'], ['#citar', '06-como-citar']]) { await js(`document.querySelector('${alvo}').scrollIntoView()`); await dorme(300); await foto(nome); }
  await abrir(pagina + '#t=debito&v=1000000&i=2021-03&f=2026-12', 390, 844, true); await foto('07-celular-abertura');
  await js(`document.querySelector('.sx-caso').scrollIntoView()`); await dorme(300); await foto('08-celular-caso-e-botoes');
  assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'), true); ok('sem rolagem lateral no celular');
  const graves = erros.filter(e => !/youtube|ytimg|google|doubleclick|favicon|ERR_BLOCKED|net::ERR/.test(e));
  assert.deepEqual(graves, [], 'erros no console'); ok('sem erro de script no console');
  console.log(`\n${feito.length} verificações passaram. Capturas em ${SAIDA}`);
} catch (e) { saiu = 1; console.error('FALHOU:', e.message, '\n', e.stack?.split('\n').slice(1, 4).join('\n')); if (erros.length) console.error('console:', erros.slice(0, 5)); }
finally { ws.close(); proc.kill(); await dorme(500); for (const d of [perfil, baixados]) try { rmSync(d, { recursive: true, force: true }); } catch {} }
process.exit(saiu);
