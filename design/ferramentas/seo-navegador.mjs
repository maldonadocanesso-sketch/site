// Conferência de busca e medição pelo Chrome sem janela (protocolo de depuração, sem instalar nada).
// Olha o que só o navegador mostra: JSON.parse de cada JSON-LD, pedido a terceiro na carga, preload sem uso,
// regras de especulação (o que é pré-renderizado e o que não é), ?de= e a frase de contato, voltar pelo navegador,
// e a contagem do GoatCounter (caminho fixo, sem ? nem #, e o evento do botão de contato).
// Antes: servir o site montado pelo Jekyll.   python -m http.server 8771 --bind 127.0.0.1 --directory <pasta>
// Uso:   node design/ferramentas/seo-navegador.mjs <pasta-montada> [porta] [porta-da-pasta-com-a-medição-ligada]
// O site é aberto como http://previa.exemplo:<porta>/ (apontado para 127.0.0.1), porque o contador não conta em localhost.
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
const PASTA = process.argv[2], PORTA = process.argv[3] || '8771', PORTA_MEDIDA = process.argv[4];
const SITE = `http://previa.exemplo:${PORTA}/`, DEP = 9800 + Math.floor(Math.random() * 150);
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const paginas = []; (function anda(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (!['assets', 'capturas'].includes(f)) anda(p); } else if (f.endsWith('.html') && !f.startsWith('google')) paginas.push(relative(PASTA, p).replace(/\\/g, '/').replace(/index\.html$/, '')); } })(PASTA);
const perfil = mkdtempSync(join(tmpdir(), 'seo-'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--host-resolver-rules=MAP previa.exemplo 127.0.0.1', `--remote-debugging-port=${DEP}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
let alvo; for (let i = 0; i < 50 && !alvo; i++) { await dorme(200); try { alvo = (await (await fetch(`http://127.0.0.1:${DEP}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const espera = new Map(); let eventos = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && espera.has(d.id)) { espera.get(d.id)(d); espera.delete(d.id); } else if (d.method) eventos.push(d); };
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; espera.set(n, (d) => r(d.result || d)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); return r.result?.value ?? (r.exceptionDetails ? 'EXC ' + JSON.stringify(r.exceptionDetails).slice(0, 300) : undefined); };
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Network.enable'); await cdp('Preload.enable'); await cdp('Page.setPrerenderingAllowed', { isAllowed: true });   // com o depurador ligado o Chrome desliga a pré-renderização, a não ser que se peça
await cdp('Network.setBlockedURLs', { urls: ['*goatcounter.com*'] });   // o pedido de contagem é visto e barrado: nada sai desta máquina
await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
const vai = async (u, ms = 900) => { eventos = []; await cdp('Page.navigate', { url: u.startsWith('http') ? u : SITE + u }); for (let i = 0; i < 100; i++) { await dorme(100); if (await js('document.readyState') === 'complete') break; } await dorme(ms); };
const pedidos = () => eventos.filter((e) => e.method === 'Network.requestWillBeSent').map((e) => e.params.request.url);
const passa = async (sel) => { const tem = await js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;document.documentElement.style.scrollBehavior='auto';e.scrollIntoView({block:'center',behavior:'instant'});return true})()`); if (!tem) return false; await dorme(350); const r = await js(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [b.left+Math.min(b.width/2,60),b.top+b.height/2]})()`); for (let k = 0; k < 8; k++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r[0] - 4 + k, y: r[1] }); await dorme(60); } return r; };
let falhas = 0; const diz = (ok, ...t) => { if (!ok) falhas++; console.log(ok ? '  ok  ' : '  FALHA', ...t); };

// 1. Todas as páginas: JSON.parse dos blocos, nada de terceiro na carga, preload sem uso, erro de console
console.log(`1. ${paginas.length} páginas: JSON-LD, terceiros, preload, console`);
for (const p of paginas) {
  await vai(p, p === '' ? 4200 : 3300);   // o aviso de preload sem uso sai uns três segundos depois do load
  const ld = await js(`[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>{try{const j=JSON.parse(s.textContent);return (j['@graph']||[j]).map(x=>x['@type']).join('+')}catch(e){return 'INVALIDO '+e.message}})`);
  const fora = pedidos().filter((u) => /^https?:/.test(u) && !u.startsWith(SITE));
  const avisos = eventos.filter((e) => (e.method === 'Log.entryAdded' && /preload|error/i.test(e.params.entry.level + ' ' + e.params.entry.text)) || e.method === 'Runtime.exceptionThrown').map((e) => e.params.entry ? e.params.entry.text.slice(0, 160) : JSON.stringify(e.params).slice(0, 200)).filter((t) => !/favicon/.test(t));
  const regras = eventos.filter((e) => e.method === 'Preload.ruleSetUpdated').map((e) => e.params.ruleSet.errorType || 'válidas');
  const tipos = ld.join('+').split('+'), dobrado = ['WebSite', 'Person', 'WebApplication', 'BlogPosting', 'BreadcrumbList', 'ProfilePage', 'CollectionPage'].filter((x) => tipos.filter((y) => y === x).length > 1);
  const ruim = ld.length < 1 || dobrado.length || /INVALIDO/.test(ld.join()) || fora.length || avisos.length || regras.some((r) => r !== 'válidas');
  if (ruim) diz(false, '/' + p, JSON.stringify({ ld, dobrado, fora, avisos, regras })); else console.log('  ok   /' + p, ld.join(' | '), '| especulação', regras.join() || 'sem evento');
}

// 2. Especulação: link de leitura é pré-renderizado, calculadora e página inicial só têm prefetch
console.log('2. Regras de especulação');
await vai('diario/', 1200); eventos = [];
await passa('main a[href^="/diario/"]:not([href="/diario/"])'); await dorme(1500);
let pre = eventos.filter((e) => e.method === 'Preload.prerenderStatusUpdated').map((e) => e.params.key.url.replace(SITE, '/') + ' ' + e.params.status + (e.params.prerenderStatus ? ' (' + e.params.prerenderStatus + ')' : ''));
diz(pre.length > 0, 'passar o mouse em um texto do diário pré-renderiza:', pre.join(', ') || 'nada');
await vai('comece/', 1200); eventos = [];
const tinha = await passa('a[href$="/ferramentas/selic/"]'); await dorme(1500);
pre = eventos.filter((e) => e.method === 'Preload.prerenderStatusUpdated').map((e) => e.params.key.url);
const pref = eventos.filter((e) => e.method === 'Preload.prefetchStatusUpdated').map((e) => e.params.key.url.replace(SITE, '/') + ' ' + e.params.status);
diz(!!tinha && pre.length === 0, 'calculadora nunca é pré-renderizada:', pre.join() || 'nenhuma pré-renderização', '| prefetch:', pref.join(', ') || 'nenhum');
eventos = []; await passa('a.marca'); await dorme(1200);
pre = eventos.filter((e) => e.method === 'Preload.prerenderStatusUpdated').map((e) => e.params.key.url);
diz(pre.length === 0, 'página inicial nunca é pré-renderizada:', pre.join() || 'nenhuma pré-renderização');

// 3. ?de= e a frase de contato atravessam a pré-renderização e a transição de página; voltar não trava a página
console.log('3. Contato, ?de= e voltar');
await vai('comece/?de=yt', 1200);
let fim = await js(`decodeURIComponent(document.querySelector('a[data-contato]').href).split('\\n').pop()`);
diz(/^Cheguei pelo seu site: .+ \(YouTube\)$/.test(fim), 'última linha do texto pronto em /comece/?de=yt:', fim);
diz(await js(`document.querySelector('link[rel=canonical]').href`) === 'https://rafaelcanesso.com/comece/', 'canonical de /comece/?de=yt não leva o parâmetro');
await passa('footer a[href$="/sobre/"], a[href$="/sobre/"]'); await dorme(1500);
await js(`(document.querySelector('footer a[href$="/sobre/"]')||document.querySelector('a[href$="/sobre/"]')).click()`); await dorme(2500);
fim = await js(`decodeURIComponent((document.querySelector('a[data-contato]')||{href:''}).href).split('\\n').pop()`);
const ativada = await js(`(performance.getEntriesByType('navigation')[0]||{}).activationStart>0`);
diz(await js('location.pathname') === '/sobre/' && /\(YouTube\)$/.test(fim), 'em /sobre/ (pré-renderizada: ' + ativada + '), contato termina em:', fim);
await js(`window.__show=0;addEventListener('pageshow',e=>{window.__show=e.persisted?2:1})`);
await js('history.back()'); await dorme(2500);
diz(await js('location.pathname') === '/comece/' && (await js('document.documentElement.style.overflow')) === '', 'voltar chega em', await js('location.pathname'), '| rolagem livre | transição de página:', await js(`String(!!document.startViewTransition)`));
await js(`window.__show=0;addEventListener('pageshow',e=>{window.__show=e.persisted?2:1})`);
await js(`document.querySelector('a[href$="/ferramentas/selic/"]').click()`); await dorme(2500); await js('history.back()'); await dorme(2500);
diz(await js('location.pathname') === '/comece/', 'ida à calculadora e volta; pageshow na volta:', ['não disparou (página recarregada)', 'disparou', 'disparou, vinda do cache de voltar'][await js('window.__show') || 0]);

// 4. Medição ligada: caminho fixo, sem o que a pessoa digitou, e o evento do botão de contato
if (PORTA_MEDIDA) {
  console.log('4. Medição (GoatCounter) na pasta com a chave ligada');
  const M = `http://previa.exemplo:${PORTA_MEDIDA}/`;
  await vai(M + 'ferramentas/selic/?de=ig#t=debito&v=123456&i=2021-03&f=2026-12', 1500);
  let gc = pedidos().filter((u) => /goatcounter\.com/.test(u));
  const q = gc[0] ? Object.fromEntries(new URL(gc[0]).searchParams) : {};
  diz(gc.length === 1 && q.p === '/ferramentas/selic/' && !/123456|debito|de=ig/.test(gc[0]), 'uma contagem, com o caminho fixo:', gc[0] || 'nenhum pedido');
  diz(!/[?&]e=/.test(gc[0] || 'e=') && (q.r || '') === '', 'visita sem marca de evento e sem origem interna:', JSON.stringify(q));
  diz((await js('document.cookie')) === '' && (await js('localStorage.length')) === 0, 'nenhum cookie e nada no localStorage; sessionStorage:', await js('JSON.stringify(Object.keys(sessionStorage))'));
  const outros = pedidos().filter((u) => /^https?:/.test(u) && !u.startsWith(M) && !/goatcounter\.com/.test(u) && !/bcb\.gov\.br/.test(u));
  diz(outros.length === 0, 'nenhum outro terceiro na página:', outros.join() || 'nenhum');
  eventos = [];
  await js(`(()=>{const a=document.querySelector('a[data-contato]');a.addEventListener('click',e=>e.preventDefault());a.click()})()`); await dorme(600);
  gc = pedidos().filter((u) => /goatcounter\.com/.test(u)); const ev = gc[0] ? Object.fromEntries(new URL(gc[0]).searchParams) : {};
  diz(gc.length === 1 && ev.e === 'true' && ev.p === 'contato-whatsapp/ferramentas/selic/', 'clique no contato vira o evento:', ev.p, '| título:', ev.t);
  await vai(M + 'diario/', 1200); eventos = [];
  await passa('main a[href^="/diario/"]:not([href="/diario/"])'); await dorme(1800);
  gc = pedidos().filter((u) => /goatcounter\.com/.test(u));
  const quantas = eventos.filter((e) => e.method === 'Preload.prerenderStatusUpdated').length;
  diz(quantas > 0 && gc.length === 0, 'página pré-renderizada e ainda não vista não conta visita:', quantas, 'eventos de pré-renderização,', gc.length, 'contagens');
}
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo');
ws.close(); proc.kill(); await dorme(400); try { rmSync(perfil, { recursive: true, force: true }); } catch {}
process.exit(falhas ? 1 : 0);
