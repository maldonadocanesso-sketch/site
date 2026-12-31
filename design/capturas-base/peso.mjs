// Peso da primeira carga de cada página (sem rolar): texto contado com gzip, imagem e fonte como estão no disco.
// Uso: BASE=http://127.0.0.1:8763/ node design/capturas-base/peso.mjs <pasta-da-previa>
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:8763/', PREVIA = process.argv[2], PORTA = 9400 + Math.floor(Math.random() * 400);
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), 'peso-'));
const proc = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
let alvo; for (let i = 0; i < 50 && !alvo; i++) { await dorme(200); try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const espera = new Map(), eventos = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && espera.has(d.id)) { espera.get(d.id)(d); espera.delete(d.id); } else if (d.method) eventos.push(d); };
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; espera.set(n, (d) => r(d.result || d)); ws.send(JSON.stringify({ id: n, method, params })); });
await cdp('Page.enable'); await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
const teto = { home: [35, 90, 65, 0, 0], artigo: [25, 90, 8, 60, 185], conta: [25, 90, 60, 30, 205], video: [25, 90, 8, 40, 165] };
for (const [nome, u, l, a, movel, tipo, total] of [['home 1440', '', 1440, 900, false, 'home', 280], ['home 390', '', 390, 844, true, 'home', 250], ['artigo 1440', 'diario/pix-taxado-2027-split-payment/', 1440, 900, false, 'artigo', 185], ['artigo 390', 'diario/pix-taxado-2027-split-payment/', 390, 844, true, 'artigo', 185], ['selic 1440', 'ferramentas/selic/', 1440, 900, false, 'conta', 205], ['aluguel 390', 'ferramentas/aluguel/', 390, 844, true, 'conta', 205], ['diario 1440', 'diario/', 1440, 900, false, 'artigo', 185], ['videos 1440', 'videos/', 1440, 900, false, 'video', 165], ['sobre 390', 'sobre/', 390, 844, true, 'artigo', 185]]) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: l, height: a, deviceScaleFactor: movel ? 2 : 1, mobile: movel });
  eventos.length = 0; await cdp('Page.navigate', { url: BASE + u }); await dorme(nome.startsWith('home') ? 7000 : 3500);
  const carregou = eventos.find((e) => e.method === 'Page.loadEventFired')?.params.timestamp;
  const g = { css: 0, fonte: 0, js: 0, img: 0, html: 0, depois: 0 }, lista = [];
  for (const e of eventos) { if (e.method !== 'Network.requestWillBeSent') continue; const url = e.params.request.url; if (!url.startsWith(BASE)) { lista.push('  FORA ' + url); continue; }
    let p = decodeURIComponent(new URL(url).pathname); if (p.endsWith('/')) p += 'index.html'; const f = join(PREVIA, p); if (!existsSync(f)) { lista.push('  404 ' + p); continue; }
    const b = readFileSync(f), texto = /\.(css|js|html|svg|json|txt)$/.test(p), kb = (texto ? gzipSync(b, { level: 9 }).length : b.length) / 1024;
    const depois = false;
    const k = depois ? 'depois' : /\.css$/.test(p) ? 'css' : /\.woff2$/.test(p) ? 'fonte' : /\.js$/.test(p) ? 'js' : /\.html$/.test(p) ? 'html' : 'img'; g[k] += kb; lista.push(`  ${k.padEnd(6)} ${kb.toFixed(1).padStart(6)}  ${p}`); }
  const t = g.css + g.fonte + g.js + g.img + g.html, T = teto[tipo];
  console.log(`\n${nome}: css ${g.css.toFixed(1)}/${T[0]}  fontes ${g.fonte.toFixed(1)}/${T[1]}  js ${g.js.toFixed(1)}/${T[2]}  imagens ${g.img.toFixed(1)}${T[3] ? '/' + T[3] : ''}  html ${g.html.toFixed(1)}  = ${t.toFixed(1)} kB (teto ${total})`);
  if (process.env.LISTA) console.log(lista.join('\n'));
}
ws.close(); proc.kill(); await dorme(400); try { rmSync(perfil, { recursive: true, force: true }); } catch {}
