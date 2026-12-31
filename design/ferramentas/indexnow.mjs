// Avisa o IndexNow (Bing, Yandex, Seznam, Naver e quem mais aderiu) dos endereços do sitemap.
// Protocolo lido em https://www.indexnow.org/documentation em 31/12/2026: POST em JSON com host, key, keyLocation e
// urlList (até 10.000 endereços, todos do mesmo domínio). Resposta 200 ou 202 quer dizer recebido, e não indexado.
// A chave é o arquivo .txt da raiz cujo conteúdo é o próprio nome (hoje 29477483e0cb945c5c4e8065b8f2dc67.txt).
//
//   node design/ferramentas/indexnow.mjs                      ensaio com o sitemap do site no ar: mostra o que mandaria e não manda
//   node design/ferramentas/indexnow.mjs <pasta-montada>      ensaio com o sitemap.xml de uma pasta montada pelo Jekyll
//   ... --desde 2027-01-10        só os endereços com lastmod nessa data ou depois (os sem lastmod ficam de fora)
//   ... --so /guias/a/ /guias/b/  só esses caminhos (precisam estar no sitemap)
//   ... --enviar                  manda de verdade. Sem isso, nada sai desta máquina além da leitura do próprio site
//
// Mandar só depois de publicar, e só o que mudou: aviso repetido do site inteiro pode render 429 (excesso de pedidos).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SERVICO = 'https://api.indexnow.org/indexnow';
const arg = process.argv.slice(2);
const enviar = arg.includes('--enviar');
const depois = (nome) => { const i = arg.indexOf(nome); if (i < 0) return []; const f = arg.slice(i + 1).findIndex((x) => x.startsWith('--')); return arg.slice(i + 1, f < 0 ? undefined : i + 1 + f); };
const desde = depois('--desde')[0], so = depois('--so');
const pasta = arg[0] && !arg[0].startsWith('--') ? arg[0] : null;

function config(chave) {
  const m = readFileSync(join(RAIZ, '_config.yml'), 'utf8').match(new RegExp(`^${chave}:\\s*"?([^"\\n#]*)"?`, 'm'));
  return m ? m[1].trim() : '';
}
function chaveDaRaiz() {
  const achadas = readdirSync(RAIZ).filter((f) => /^[A-Za-z0-9-]{8,128}\.txt$/.test(f) && readFileSync(join(RAIZ, f), 'utf8').trim() === f.slice(0, -4));
  if (achadas.length !== 1) throw new Error(`esperava um arquivo de chave na raiz (nome igual ao conteúdo) e achei ${achadas.length}`);
  return achadas[0].slice(0, -4);
}
export function lerSitemap(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: (m[1].match(/<loc>([^<]+)<\/loc>/) || [])[1]?.replace(/&amp;/g, '&'),
    lastmod: (m[1].match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || null,
  })).filter((u) => u.loc);
}
export function escolher(urls, { site, desde, so = [] }) {
  let lista = urls.filter((u) => u.loc.startsWith(site + '/'));
  const fora = urls.length - lista.length;
  if (desde) lista = lista.filter((u) => u.lastmod && u.lastmod.slice(0, 10) >= desde);
  if (so.length) { const quer = new Set(so.map((c) => site + (c.startsWith('/') ? c : '/' + c))); const falta = [...quer].filter((q) => !lista.some((u) => u.loc === q)); if (falta.length) throw new Error('fora do sitemap (ou do filtro de data): ' + falta.join(', ')); lista = lista.filter((u) => quer.has(u.loc)); }
  return { lista: [...new Set(lista.map((u) => u.loc))], fora };
}
export function corpo(site, chave, lista) {
  return { host: new URL(site).host, key: chave, keyLocation: `${site}/${chave}.txt`, urlList: lista };
}

async function principal() {
  const site = (config('url') + config('baseurl')).replace(/\/$/, ''), chave = chaveDaRaiz();
  let xml, fonte;
  if (pasta) { fonte = join(resolve(pasta), 'sitemap.xml'); if (!existsSync(fonte)) throw new Error('não achei ' + fonte); xml = readFileSync(fonte, 'utf8'); }
  else { fonte = site + '/sitemap.xml'; const r = await fetch(fonte, { headers: { 'User-Agent': 'indexnow.mjs' } }); if (!r.ok) throw new Error(`${fonte} respondeu ${r.status}`); xml = await r.text(); }
  const { lista, fora } = escolher(lerSitemap(xml), { site, desde, so });
  const dados = corpo(site, chave, lista);
  console.log(`Sitemap: ${fonte}`);
  console.log(`Domínio: ${dados.host} | chave: ${chave.slice(0, 6)}… (${chave.length} caracteres) | arquivo da chave: ${dados.keyLocation}`);
  if (fora) console.log(`Aviso: ${fora} endereço(s) do sitemap são de outro domínio e ficaram de fora.`);
  console.log(`${lista.length} endereço(s)${desde ? ' com lastmod desde ' + desde : ''}:`);
  for (const u of lista) console.log('  ' + u);
  if (!lista.length) { console.log('Nada a mandar.'); return; }
  if (lista.length > 10000) throw new Error('mais de 10.000 endereços em um pedido só');
  // a chave precisa estar no ar antes do aviso, senão a resposta é 403
  let noAr = null;
  try { const r = await fetch(dados.keyLocation, { headers: { 'User-Agent': 'indexnow.mjs' } }); noAr = r.ok && (await r.text()).trim() === chave; } catch { noAr = null; }
  console.log('Arquivo da chave no ar: ' + (noAr === null ? 'não consegui conferir (sem rede)' : noAr ? 'sim' : 'NÃO, o aviso seria recusado com 403'));
  if (!enviar) {
    console.log(`\nENSAIO: nada foi enviado. O pedido seria um POST para ${SERVICO} com Content-Type: application/json; charset=utf-8 e este corpo:`);
    console.log(JSON.stringify({ ...dados, urlList: dados.urlList.length > 3 ? [...dados.urlList.slice(0, 3), `... e mais ${dados.urlList.length - 3}`] : dados.urlList }, null, 2));
    console.log('Para mandar de verdade, repita com --enviar.');
    return;
  }
  if (noAr === false) throw new Error('a chave não está no ar: publique o site antes de avisar');
  const r = await fetch(SERVICO, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(dados) });
  const leitura = { 200: 'recebido', 202: 'recebido, com a chave ainda em conferência', 400: 'pedido em formato inválido', 403: 'chave recusada (arquivo fora do ar ou diferente)', 422: 'endereço de outro domínio ou chave que não confere', 429: 'pedidos demais: esperar antes de repetir' };
  console.log(`\nResposta ${r.status}: ${leitura[r.status] || 'resposta fora da documentação'}`);
  if (![200, 202].includes(r.status)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal().catch((e) => { console.error('Erro: ' + e.message); process.exit(1); });
