// Cartões de compartilhamento 1200x630 (WhatsApp, LinkedIn), um por post, mais o padrão do site.
// Uso, na raiz do repositório: node design/museu/cartoes.mjs            (todos)
//                              node design/museu/cartoes.mjs slug-do-post  (só um; "padrao" para o do site)
// Precisa do Google Chrome instalado e de internet (as letras vêm do Google Fonts).
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const raiz = process.cwd(), so = process.argv.slice(2);
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const campo = (t, k) => { const m = t.match(new RegExp(`^${k}:[ \\t]*(?:"((?:[^"\\\\\\r\\n]|\\\\.)*)"|((?!#).*?))[ \\t]*(?:[ \\t]#.*)?$`, 'm')); return m ? (m[1]?.replace(/\\(["\\])/g, '$1') ?? m[2]) : undefined; };
const padrao = { doutorado: 'atena', pratica: 'temis', ideias: 'prometeu' };
const lista = [{ slug: 'padrao', sai: 'assets/img/og-padrao.jpg', arte: 'hefesto', placa: 'Diário Tributário', titulo: 'Direito tributário, <em>estudado em público.</em>', pe: 'Rafael Maldonado Canesso' }];
for (const f of fs.readdirSync('_posts').filter(f => f.endsWith('.md'))) {
  const t = fs.readFileSync(`_posts/${f}`, 'utf8').split(/^---\s*$/m)[1], slug = f.slice(11, -3), cat = campo(t, 'categoria');
  lista.push({ slug, sai: `assets/img/og/${slug}.jpg`, arte: campo(t, 'arte') || padrao[cat] || 'hefesto', placa: campo(t, 'categoria_label') || 'Diário', titulo: campo(t, 'title'), pe: 'Diário Tributário · Rafael Maldonado Canesso' });
}
const pagina = c => {
  const n = c.titulo.replace(/<[^>]+>/g, '').length, tam = c.slug === 'padrao' ? 84 : n < 32 ? 86 : n < 52 ? 68 : n < 68 ? 58 : 53;
  const arte = pathToFileURL(path.join(raiz, 'assets/img/arte', `${c.arte}.webp`)).href;
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@500;600&display=block">
<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:#0D0B09;color:#EFE7D7;position:relative}
img{position:absolute;right:${c.arte === 'hefesto' ? -70 : 16}px;top:${c.arte === 'hefesto' ? 0 : 20}px;height:${c.arte === 'hefesto' ? 630 : 590}px;width:${c.arte === 'hefesto' ? 880 : 600}px;object-fit:contain;object-position:100% 50%}
i.v{position:absolute;inset:0;background:linear-gradient(90deg,#0D0B09 34%,rgba(13,11,9,.78) 50%,rgba(13,11,9,0) 68%)}
div{position:absolute;left:64px;top:60px;bottom:56px;width:620px;display:flex;flex-direction:column}
p{font:600 20px/1.3 Inter;letter-spacing:.11em;text-transform:uppercase;color:#C9A55A}
h1{font:500 ${tam}px/1.04 "Cormorant Garamond";letter-spacing:-.015em;text-wrap:balance;margin:auto 0;max-width:${c.slug === 'padrao' ? 620 : 528}px;font-variant-numeric:lining-nums}h1 em{font-style:italic;color:#E6CB8C}
span{font:500 21px/1.3 Inter;color:#C9BFAE;border-left:2px solid #C9A55A;padding-left:14px}</style>
<img src="${arte}"><i class="v"></i><div><p>${c.placa}</p><h1>${c.titulo}</h1><span>${c.pe}</span></div>`;
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cartoes-')), porta = 9300 + Math.floor(Math.random() * 600), espera = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${tmp}/perfil`, '--allow-file-access-from-files', '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let aba; for (let i = 0; i < 60 && !aba; i++) { await espera(250); try { aba = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(aba.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) pend[d.id](d.result || d.error); };
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
await cmd('Page.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false }); fs.mkdirSync('assets/img/og', { recursive: true });
for (const c of lista) {
  if (so.length && !so.includes(c.slug)) continue;
  const h = path.join(tmp, `${c.slug}.html`); fs.writeFileSync(h, pagina(c)); await cmd('Page.navigate', { url: pathToFileURL(h).href }); await espera(500);
  const ok = (await cmd('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async()=>{await document.fonts.ready;const i=document.querySelector('img');await i.decode().catch(()=>0);const h=document.querySelector('h1').getBoundingClientRect();return [i.naturalWidth>0,document.fonts.check('500 60px "Cormorant Garamond"'),Math.round(h.height)]})()` })).result.value;
  const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 86 }); fs.writeFileSync(c.sai, Buffer.from(r.data, 'base64')); console.log(c.sai, c.arte, ok.join(' '), Math.round(fs.statSync(c.sai).size / 1024) + ' KB');
}
ws.close(); ch.kill(); await espera(400); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
