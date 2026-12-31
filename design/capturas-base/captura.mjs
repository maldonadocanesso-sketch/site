// Capturas do site (frente base) pelo Chrome sem janela, via protocolo de depuração (sem instalar nada).
// Antes: python -m http.server 8741 --bind 127.0.0.1   (na pasta pentelico)
// Uso:   node capturas/captura.mjs <plano.json>   ou   node capturas/captura.mjs nome largura altura url [y] [espera-ms]
// plano.json: [{"nome":"01-abertura","l":1440,"a":900,"url":"index.html","y":0,"espera":1500,"inteira":false,"movel":false,"mouse":[x,y]}]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = process.env.SAIDA || dirname(fileURLToPath(import.meta.url)), BASE = process.env.BASE || 'http://127.0.0.1:8741/', PORTA = 9333 + Math.floor(Math.random() * 500);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const plano = process.argv[2].endsWith('.json') ? JSON.parse(readFileSync(process.argv[2], 'utf8'))
  : [{ nome: process.argv[2], l: +process.argv[3], a: +process.argv[4], url: process.argv[5], y: +(process.argv[6] || 0), espera: +(process.argv[7] || 1500) }];
const perfil = mkdtempSync(join(tmpdir(), 'pent-'));
const gpu = process.env.GPU ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : ['--disable-gpu'];
const proc = spawn(CHROME, ['--headless=new', ...gpu, '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
let alvo; for (let i = 0; i < 50 && !alvo; i++) { await dorme(200); try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const espera = new Map(), eventos = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && espera.has(d.id)) { espera.get(d.id)(d); espera.delete(d.id); } else if (d.method) eventos.push(d); };
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; espera.set(n, (d) => r(d.result || d)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable');
for (const p of plano) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: p.l, height: p.a, deviceScaleFactor: p.dpr || 1, mobile: !!p.movel });
  if (p.movel) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (p.calmo) await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await cdp('Emulation.setScriptExecutionDisabled', { value: !!p.semjs });
  await cdp('Network.enable'); await cdp('Network.setBlockedURLs', { urls: p.bloqueia || [] });   // "bloqueia": ["*.woff2"] mostra a página com as fontes de reserva
  eventos.length = 0;
  await cdp('Page.navigate', { url: BASE + p.url });
  if (p.semjs) await dorme(2500); else { for (let i = 0; i < 100; i++) { await dorme(100); if (await js('document.readyState') === 'complete') break; }
  await js('document.fonts.ready.then(()=>1)'); }
  await dorme(p.intro ?? 2600);
  if (p.inteira) {
    // página inteira: uma tela por vez, costurada depois (a cena presa precisa da rolagem de verdade)
    const h = await js('document.documentElement.scrollHeight'); const partes = [];
    for (let y = 0; y < h; y += p.a) { const yy = Math.min(y, h - p.a);
      await js(`document.documentElement.style.scrollBehavior='auto';document.documentElement.classList.toggle('sem-topo', ${yy} > 0);scrollTo(0,${yy})`); await dorme(p.espera || 700);
      partes.push({ y: yy, dados: (await cdp('Page.captureScreenshot', { format: 'png' })).data }); }
    writeFileSync(join(AQUI, `_${p.nome}.json`), JSON.stringify({ l: p.l, h, a: p.a, partes }));
    console.log(p.nome, 'partes', partes.length, 'altura', h);
  } else {
    if (p.y) { await js(`document.documentElement.style.scrollBehavior='auto';scrollTo(0,${p.y})`); await dorme(300); }
    if (p.mouse) { for (let k = 0; k < 6; k++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.mouse[0] - 5 + k, y: p.mouse[1] }); await dorme(40); } }
    if (p.clique) { await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.mouse[0], y: p.mouse[1], button: 'left', clickCount: 1 }); await dorme(120); }
    if (p.js) await js(p.js);
    if (p.impressao) { await cdp('Emulation.setEmulatedMedia', { media: 'print' }); await dorme(400); }
    if (p.diz) console.log("  ", p.nome, JSON.stringify(await js(p.diz)));
    await dorme(p.espera || 1500);
    writeFileSync(join(AQUI, p.nome + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    console.log(p.nome, 'ok');
  }
  const erros = eventos.filter((e) => (e.method === 'Runtime.exceptionThrown') || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
  for (const e of erros) console.log('  ERRO:', JSON.stringify(e.params).slice(0, 400));
  if (p.calmo) await cdp('Emulation.setEmulatedMedia', { features: [] });
  if (p.impressao) await cdp('Emulation.setEmulatedMedia', { media: '' });
}
ws.close(); proc.kill(); await dorme(400); try { rmSync(perfil, { recursive: true, force: true }); } catch {}
