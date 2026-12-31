// Confere a ânfora pelo teclado: foco no primeiro título, cinco vezes Tab, e a cada passo imprime o foco, a área aberta e a rolagem.
// Uso: node design/atico/teclado.mjs <url da demo> <captura.png>   (servidor local ligado; ver LEIA-ME.md)
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const PORTA = 9800 + Math.floor(Math.random() * 90), URL0 = process.argv[2], SAI = process.argv[3];
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = mkdtempSync(join(tmpdir(), 'tab-'));
const proc = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
let alvo; for (let i = 0; i < 50 && !alvo; i++) { await dorme(200); try { alvo = (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const espera = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && espera.has(d.id)) { espera.get(d.id)(d); espera.delete(d.id); } };
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; espera.set(n, (d) => r(d.result || d)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
await cdp('Page.enable'); await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
await cdp('Page.navigate', { url: URL0 }); await dorme(4000);
await js(`(function(){var t=document.querySelector('.anfora-trilho');document.documentElement.style.scrollBehavior='auto';scrollTo(0,t.getBoundingClientRect().top+scrollY)})()`); await dorme(1200);
await js(`document.querySelector('.anfora-nome a').focus()`);
const diz = () => js(`JSON.stringify([document.activeElement.textContent.slice(0,60),document.querySelector('.anfora-cena.ativa h3').textContent,Math.round(scrollY)])`);
console.log(await diz());
for (let i = 0; i < 5; i++) {
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await dorme(1500); console.log(await diz());
}
writeFileSync(SAI, Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
ws.close(); proc.kill(); await dorme(400); try { rmSync(perfil, { recursive: true, force: true }); } catch {}
