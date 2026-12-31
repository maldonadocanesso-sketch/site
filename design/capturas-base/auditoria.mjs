// Auditoria do site inteiro pelo Chrome sem janela: largura, H1, console, rede, JSON-LD, contraste, imagens sem dimensão,
// salto de layout, título e descrição repetidos e link interno quebrado.
// Uso: BASE=http://127.0.0.1:8763/ node design/capturas-base/auditoria.mjs <pasta-da-previa> [pasta-das-imagens]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readdirSync, statSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:8763/', PREVIA = process.argv[2], FOTOS = process.argv[3];
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORTA = 9400 + Math.floor(Math.random() * 400);
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const paginas = []; (function anda(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== 'assets') anda(p); } else if (f.endsWith('.html') && !f.startsWith('google')) paginas.push(relative(PREVIA, p).replace(/\\/g, '/').replace(/index\.html$/, '')); } })(PREVIA);
const so = process.env.SO ? process.env.SO.split(',') : null;
const perfil = mkdtempSync(join(tmpdir(), 'aud-'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
let alvo; for (let i = 0; i < 50 && !alvo; i++) { await dorme(200); try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const espera = new Map(), eventos = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && espera.has(d.id)) { espera.get(d.id)(d); espera.delete(d.id); } else if (d.method) eventos.push(d); };
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; espera.set(n, (d) => r(d.result || d)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); return r.result?.value ?? (r.exceptionDetails ? 'EXC ' + JSON.stringify(r.exceptionDetails).slice(0, 300) : undefined); };
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Network.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__cls=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch(e){}` });
const SONDA = `(()=>{
const lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
const cor=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).map(parseFloat);return [p[0],p[1],p[2],p[3]===undefined?1:p[3]]};
const mist=(f,b)=>[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3]));
const fundo=el=>{let pilha=[],e=el,img=false;while(e&&e.nodeType===1){const s=getComputedStyle(e);if(s.backgroundImage!=='none')img=true;const c=cor(s.backgroundColor);if(c&&c[3]>0){pilha.push(c);if(c[3]>=1)break}e=e.parentElement}
 let b=[255,255,255];for(let i=pilha.length-1;i>=0;i--)b=mist(pilha[i],b);return {b,img}};
const ruins=[],vistos=new Set();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
while(n=w.nextNode()){const t=n.textContent.trim();if(t.length<2)continue;const el=n.parentElement;if(!el||vistos.has(el))continue;vistos.add(el);
 if(el.closest('script,style,noscript,[aria-hidden="true"],svg'))continue;const s=getComputedStyle(el);if(s.visibility==='hidden'||s.display==='none'||+s.opacity===0)continue;
 const r=el.getBoundingClientRect();if(r.width<2||r.height<2)continue;let op=1,e=el;while(e&&e.nodeType===1){op*=+getComputedStyle(e).opacity;e=e.parentElement}
 const f=cor(s.color);if(!f)continue;const {b,img}=fundo(el);const fg=mist([f[0],f[1],f[2],f[3]],b);const l1=lum(fg),l2=lum(b);const cr=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
 const px=parseFloat(s.fontSize),gr=px>=24||(px>=18.66&&+s.fontWeight>=700);if(cr<(gr?3:4.5))ruins.push({t:t.slice(0,40),c:el.className||el.tagName,p:el.parentElement&&el.parentElement.className,cr:+cr.toFixed(2),px,img,cor:s.color,b:b.map(Math.round).join(','),op:+op.toFixed(2)})}
const lds=[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>{try{const j=JSON.parse(s.textContent);return (j['@graph']||[j]).map(x=>x['@type']).join('+')}catch(e){return 'INVALIDO '+e.message}});
return {sw:document.documentElement.scrollWidth,iw:innerWidth,h1:document.querySelectorAll('h1').length,h1t:(document.querySelector('h1')||{}).innerText,
 title:document.title,desc:(document.querySelector('meta[name=description]')||{}).content,canon:(document.querySelector('link[rel=canonical]')||{}).href,
 ndesc:document.querySelectorAll('meta[name=description]').length,ntw:document.querySelectorAll('meta[name="twitter:card"]').length,nog:document.querySelectorAll('meta[property="og:title"]').length,
 lds,semdim:[...document.images].filter(i=>!i.getAttribute('width')||!i.getAttribute('height')).map(i=>i.getAttribute('src')),
 quebradas:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.loading!=='lazy').map(i=>i.currentSrc||i.src),
 semalt:[...document.images].filter(i=>!i.hasAttribute('alt')).map(i=>i.getAttribute('src')),
 links:[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.href).filter(h=>h.startsWith(location.origin)))],
 ids:(()=>{const m={};document.querySelectorAll('[id]').forEach(e=>m[e.id]=(m[e.id]||0)+1);return Object.keys(m).filter(k=>m[k]>1)})(),
 fontes:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight+' '+f.style),
 largos:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1&&r.width>0&&getComputedStyle(e).position!=='fixed'}).slice(0,5).map(e=>e.tagName+'.'+e.className),
 cls:+window.__cls.toFixed(4),ruins:ruins.slice(0,40),nr:ruins.length}})()`;
const rel = {}, todosLinks = new Map();
for (const pg of paginas) { if (so && !so.includes(pg)) continue;
  for (const [l, a, movel] of [[1440, 900, false], [390, 844, true]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: l, height: a, deviceScaleFactor: 1, mobile: movel });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: movel });
    eventos.length = 0;
    await cdp('Page.navigate', { url: BASE + pg });
    for (let i = 0; i < 100; i++) { await dorme(100); if (await js('document.readyState') === 'complete') break; }
    await js('document.fonts.ready.then(()=>1)'); await dorme(pg === '' ? 3600 : 1200);
    // rola a página toda para acordar o que é preguiçoso e medir o salto
    await js(`(async()=>{document.documentElement.style.scrollBehavior='auto';const h=document.documentElement.scrollHeight;for(let y=0;y<h;y+=innerHeight){scrollTo(0,y);await new Promise(r=>setTimeout(r,90))}scrollTo(0,0);await new Promise(r=>setTimeout(r,300))})()`);
    const d = await js(SONDA);
    const erros = eventos.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')).map((e) => JSON.stringify(e.params).slice(0, 300));
    const rede = eventos.filter((e) => e.method === 'Network.responseReceived' && e.params.response.status >= 400).map((e) => e.params.response.status + ' ' + e.params.response.url);
    const fora = [...new Set(eventos.filter((e) => e.method === 'Network.requestWillBeSent' && !e.params.request.url.startsWith(BASE) && !e.params.request.url.startsWith('data:') && !e.params.request.url.startsWith('blob:')).map((e) => e.params.request.url))];
    if (typeof d !== 'object') { rel[pg + '@' + l] = { falha: d }; continue; }
    for (const h of d.links) { if (!todosLinks.has(h)) todosLinks.set(h, pg); } delete d.links;
    rel[pg + '@' + l] = { ...d, erros, rede, fora };
    if (FOTOS) { const nome = (pg.replace(/\/$/, '').replace(/[\/.]/g, '_') || 'home') + '-' + l;
      writeFileSync(join(FOTOS, nome + '.jpg'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 62 })).data, 'base64'));
      if (process.env.INTEIRA && pg !== '') { const { cssContentSize: cs } = await cdp('Page.getLayoutMetrics'); const H = Math.min(Math.ceil(cs.height), 9000);
        await cdp('Emulation.setDeviceMetricsOverride', { width: l, height: H, deviceScaleFactor: 1, mobile: movel }); await dorme(600);
        writeFileSync(join(FOTOS, nome + '-inteira.jpg'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 55 })).data, 'base64')); } }
  }
}
// links internos
const quebrados = [];
for (const [h, de] of todosLinks) { const u = new URL(h); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  if (!existsSync(join(PREVIA, p))) { if (/\/(feed|sitemap)\.xml$/.test(p)) continue; quebrados.push(h.replace(BASE, '/') + '  (em /' + de + ')'); } }
// resumo
const tit = {}, des = {}; let ruim = 0;
for (const [k, d] of Object.entries(rel)) { if (d.falha) { console.log('FALHA', k, d.falha); continue; }
  if (k.endsWith('@1440')) { (tit[d.title] ||= []).push(k); (des[d.desc] ||= []).push(k); }
  const q = [];
  if (d.sw > d.iw) q.push(`ROLAGEM ${d.sw}>${d.iw} ${d.largos.join(' ')}`);
  if (d.h1 !== 1) q.push('H1=' + d.h1);
  if (d.erros.length) q.push('CONSOLE ' + d.erros.join(' | '));
  if (d.rede.length) q.push('REDE ' + d.rede.join(' | '));
  if (d.fora.length) q.push('TERCEIRO ' + d.fora.join(' | '));
  if (d.lds.some((x) => x.startsWith('INVALIDO')) || !d.lds.length) q.push('JSONLD ' + d.lds.join(';'));
  if (d.semdim.length) q.push('SEM-DIMENSAO ' + d.semdim.join(' '));
  if (d.semalt.length) q.push('SEM-ALT ' + d.semalt.join(' '));
  if (d.quebradas.length) q.push('IMG-QUEBRADA ' + d.quebradas.join(' '));
  if (d.ids.length) q.push('ID-REPETIDO ' + d.ids.join(' '));
  if (d.cls > 0.05) q.push('CLS ' + d.cls);
  if (d.ndesc !== 1 || d.ntw !== 1 || d.nog !== 1 || !d.canon) q.push(`HEAD desc=${d.ndesc} tw=${d.ntw} og=${d.nog} canon=${d.canon}`);
  if (d.title.length > 65) q.push('TITULO-LONGO ' + d.title.length);
  if (!d.desc || d.desc.length < 50 || d.desc.length > 200) q.push('DESC-TAMANHO ' + (d.desc || '').length);
  if (d.nr) q.push('CONTRASTE ' + d.nr + ': ' + d.ruins.map((r) => `[${r.cr}${r.img ? '~img' : ''} ${r.px}px ${r.cor} em ${r.b} .${r.c} <${r.p}> "${r.t}"]`).join(' '));
  if (q.length) { ruim++; console.log('\n== /' + k + '  (jsonld ' + d.lds.join(';') + ', cls ' + d.cls + ')\n  ' + q.join('\n  ')); }
}
for (const [t, ks] of Object.entries(tit)) if (ks.length > 1) console.log('\nTITULO REPETIDO:', t, ks.join(' '));
for (const [t, ks] of Object.entries(des)) if (ks.length > 1) console.log('\nDESCRICAO REPETIDA:', t, ks.join(' '));
console.log('\nLINKS QUEBRADOS (' + quebrados.length + '):\n  ' + quebrados.join('\n  '));
console.log('\npáginas:', paginas.length, 'medições:', Object.keys(rel).length, 'com achado:', ruim);
writeFileSync(join(FOTOS || tmpdir(), '_auditoria.json'), JSON.stringify(rel, null, 1));
ws.close(); proc.kill(); await dorme(400); try { rmSync(perfil, { recursive: true, force: true }); } catch {}
