// Comportamento pelo Chrome sem janela: as quatro contas, ?de= atravessando a transição de página, foco visível,
// página sem JavaScript e movimento reduzido.  Uso: BASE=http://127.0.0.1:8763/ node design/capturas-base/comportamento.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:8763/', PORTA = 9400 + Math.floor(Math.random() * 400);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), 'comp-'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
let alvo; for (let i = 0; i < 50 && !alvo; i++) { await dorme(200); try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const espera = new Map(), eventos = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && espera.has(d.id)) { espera.get(d.id)(d); espera.delete(d.id); } else if (d.method) eventos.push(d); };
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; espera.set(n, (d) => r(d.result || d)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); return r.result?.value ?? (r.exceptionDetails ? 'EXC ' + JSON.stringify(r.exceptionDetails).slice(0, 400) : undefined); };
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable');
const tela = async (l, a, movel = false) => { await cdp('Emulation.setDeviceMetricsOverride', { width: l, height: a, deviceScaleFactor: 1, mobile: movel }); };
const vai = async (u, ms = 900) => { eventos.length = 0; await cdp('Page.navigate', { url: BASE + u }); for (let i = 0; i < 100; i++) { await dorme(100); if (await js('document.readyState') === 'complete') break; } await dorme(ms); };
const erros = () => eventos.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')).map((e) => JSON.stringify(e.params).slice(0, 200));
const poe = (sel, v) => `(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`;
const tecla = async (key, mods = 0) => { const code = key === 'Tab' ? 9 : 13; await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, modifiers: mods }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code, modifiers: mods }); };
const clica = async (sel) => { const r = await js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});const b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()`); if (!r) return false; await dorme(150);
  for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: 'left', clickCount: 1 }); return true; };

for (const [l, a, m] of [[1440, 900, false], [390, 844, true]]) {
  await tela(l, a, m); console.log(`\n===== ${l}x${a}`);
  // 1. Selic
  await vai('ferramentas/selic/');
  await js(poe('#valor', '10.000,00') + ';' + poe('#mes-i', '03') + ';' + poe('#ano-i', '2021') + ';' + poe('#mes-f', '12') + ';' + poe('#ano-f', '2026')); await dorme(500);
  console.log('selic  ', await js(`[document.querySelector('#mes-i').value,document.querySelector('#r-total').innerText,document.querySelector('#r-juros').innerText,document.querySelector('#r-taxa').innerText].join(' | ')`), erros());
  // 2. Aluguel: cinco apartamentos, R$ 30.000 por mês
  await vai('ferramentas/aluguel/');
  await js(poe('#n-residencial', '5') + ';' + poe('#v-residencial', '30000')); await dorme(500);
  console.log('aluguel', await js(`[document.querySelector('#v-residencial').value,document.querySelector('#r-mes').innerText,document.querySelector('#r-mes-nota').innerText.slice(0,90)].join(' | ')`), erros());
  // 3. Estoque: R$ 100 mil
  await vai('ferramentas/estoque/');
  await js(poe('#cbs-estoque', '100000')); await dorme(500);
  console.log('estoque', await js(`[document.querySelector('#cbs-estoque').value,document.querySelector('#cbs-total').innerText,document.querySelector('#cbs-mes').innerText].join(' | ')`), erros());
  // 4. Dívida ativa: R$ 100 mil, regra geral, classificação não sabida
  await vai('ferramentas/divida-ativa/');
  await js(poe('#total', '100.000,00')); await dorme(500);
  console.log('divida ', await js(`[document.querySelector('#total').value,document.querySelector('#r-rotulo').innerText,document.querySelector('#r-abate').innerText,document.querySelector('#r-fica').innerText,document.querySelector('#r-entrada').innerText,document.querySelector('#r-saldo').innerText].join(' | ')`), erros());
  // a conta cabe na tela?
  console.log('  largura', await js(`[document.documentElement.scrollWidth,innerWidth]+''`));
}

// 5. ?de= atravessa a navegação com transição de página e a conta roda na página de chegada
await tela(1440, 900);
await vai('comece/?de=yt');
console.log('\n?de= em /comece/', await js(`[...document.querySelectorAll('a[data-contato]')].map(a=>decodeURIComponent(a.href).slice(-42))[0]`));
await js(`document.querySelector('a[href$="/ferramentas/selic/"]').click()`); await dorme(2500);
console.log('chegou em', await js('location.pathname'), '| suporta transição:', await js(`CSS.supports('view-transition-name: a')+' '+!!document.startViewTransition`));
await js(poe('#valor', '10.000,00') + ';' + poe('#mes-i', '03') + ';' + poe('#ano-i', '2021') + ';' + poe('#mes-f', '12') + ';' + poe('#ano-f', '2026')); await dorme(500);
console.log('  selic depois da transição', await js(`document.querySelector('#r-total').innerText`), '| contato:', await js(`[...document.querySelectorAll('a[data-contato]')].map(a=>decodeURIComponent(a.href).slice(-40))[0]`), erros());
await js(`document.querySelector('.menu a[href$="/diario/"]').click()`); await dorme(2200);
await js(`document.querySelector('.rows a').click()`); await dorme(2200);
console.log('  post', await js('location.pathname'), '| contato:', await js(`[...document.querySelectorAll('a[data-contato]')].map(a=>decodeURIComponent(a.href).slice(-40))[0]`), '| sumário:', await js(`document.querySelectorAll('.post-toc li').length`), erros());
await js('history.back()'); await dorme(2000); console.log('  voltar', await js('location.pathname'), 'overflow', await js('document.documentElement.style.overflow||"livre"'));

// 6. Foco visível: percorre com Tab e mede o contorno
for (const [u, l, a, m] of [['', 1440, 900, false], ['diario/pix-taxado-2027-split-payment/', 1440, 900, false], ['ferramentas/selic/', 1440, 900, false], ['videos/', 1440, 900, false], ['404.html', 1440, 900, false], ['comece/', 390, 844, true]]) {
  await tela(l, a, m); await vai(u, u === '' ? 3800 : 900); const ruins = []; let n = 0, ant = null;
  for (let i = 0; i < 140; i++) { await tecla('Tab'); await dorme(+process.env.PASSO || 450);
    const r = await js(`(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const s=getComputedStyle(e),b=e.getBoundingClientRect();const pai=e.closest('label');const sp=pai?getComputedStyle(pai):null;
      const tem=(s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=1.5)||(sp&&sp.outlineStyle!=='none'&&parseFloat(sp.outlineWidth)>=1.5)||(s.boxShadow!=='none'&&e.matches('input,select'));
      const cor=s.outlineColor;const vis=b.width>0&&b.height>0&&b.bottom>0&&b.top<innerHeight&&b.right>0&&b.left<innerWidth;
      return {k:e.tagName+'.'+String(e.className).slice(0,30)+'#'+e.id+' "'+(e.innerText||e.getAttribute('aria-label')||'').slice(0,24).replace(/\\n/g,' ')+'"',tem,cor,vis,tipo:e.type||''}})()`);
    if (!r) break; if (r.k === ant) continue; ant = r.k; n++;
    if (!r.tem || !r.vis) ruins.push(`${r.k}${r.tem ? '' : ' SEM-CONTORNO'}${r.vis ? '' : ' FORA-DA-TELA'} ${r.tipo}`); }
  console.log(`\nfoco /${u} @${l}: ${n} paradas, ${ruins.length} com problema`); for (const x of ruins.slice(0, 25)) console.log('   ', x);
}

// 7. Sem JavaScript: o que fica invisível
await tela(1440, 900); await cdp('Emulation.setScriptExecutionDisabled', { value: true });
for (const u of ['', 'diario/pix-taxado-2027-split-payment/', 'ferramentas/selic/', 'videos/', 'comece/']) { await cdp('Page.navigate', { url: BASE + u }); await dorme(2500);
  await cdp('Emulation.setScriptExecutionDisabled', { value: false });
  const r = await js(`(async()=>{document.documentElement.style.scrollBehavior='auto';const h=document.documentElement.scrollHeight;const ocultos=new Set();
    for(let y=0;y<h;y+=innerHeight){scrollTo(0,y);await new Promise(r=>setTimeout(r,60));
      const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.textContent.trim().length<3)continue;const el=n.parentElement;if(el.closest('script,style,noscript,template,[hidden],[aria-hidden=true]'))continue;const b=el.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight||!b.width)continue;
        let op=1,e=el,cl='';while(e&&e.nodeType===1){const s=getComputedStyle(e);op*=+s.opacity;if(s.visibility==='hidden')op=0;if(s.clipPath&&s.clipPath!=='none'&&/inset\\((100%|0px 100%)/.test(s.clipPath))op=0;e=e.parentElement}
        if(op<.5)ocultos.add((el.className||el.tagName)+': '+n.textContent.trim().slice(0,30))}}
    return {classe:document.documentElement.className,altura:h,ocultos:[...ocultos].slice(0,12),n:ocultos.size,h1:document.querySelector('h1').innerText.replace(/\\n/g,' ')}})()`);
  console.log('\nsem JS /' + u, JSON.stringify(r)); await cdp('Emulation.setScriptExecutionDisabled', { value: true }); }
await cdp('Emulation.setScriptExecutionDisabled', { value: false });

// 8. Movimento reduzido: nenhuma animação viva, nada escondido
await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
for (const u of ['', 'diario/pix-taxado-2027-split-payment/', 'videos/', '404.html']) { await vai(u, 2500);
  const r = await js(`(async()=>{const h=document.documentElement.scrollHeight;let anim=0,escond=new Set();for(let y=0;y<h;y+=innerHeight){scrollTo(0,y);await new Promise(r=>setTimeout(r,120));anim=Math.max(anim,document.getAnimations().filter(a=>a.playState==='running').length);
    document.querySelectorAll('main h1,main h2,main h3,main p,main li,main a').forEach(el=>{const b=el.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight||!b.width||el.closest('[hidden],[aria-hidden=true]'))return;let op=1,e=el;while(e&&e.nodeType===1){op*=+getComputedStyle(e).opacity;e=e.parentElement}if(op<.5)escond.add((el.className||el.tagName)+':'+el.innerText.slice(0,24))})}
    return {anim,canvas:[...document.querySelectorAll('canvas')].filter(c=>getComputedStyle(c).display!=='none').length,gsap:!!window.gsap,escondidos:[...escond].slice(0,10),sw:document.documentElement.scrollWidth}})()`);
  console.log('\ncalmo /' + u, JSON.stringify(r), erros()); }
ws.close(); proc.kill(); await dorme(400); try { rmSync(perfil, { recursive: true, force: true }); } catch {}
