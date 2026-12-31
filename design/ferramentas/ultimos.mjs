// Painel de vídeos: lê o feed público do canal no YouTube e grava _data/ultimos.yml e as miniaturas.
// Node 20 ou mais novo, sem pacote do npm. Uso, na raiz do repositório:
//
//   node design/ferramentas/ultimos.mjs            grava o que mudou
//   node design/ferramentas/ultimos.mjs --confere  só diz se mudaria (sai com 1 quando mudaria)
//   node design/ferramentas/ultimos.mjs --forca    grava mesmo que a lista tenha encolhido para menos da metade
//
// O que ele faz, na ordem:
//   1. Baixa o feed do canal (15 vídeos mais recentes, sem chave).
//   2. Descobre o tipo de cada um pedindo youtube.com/shorts/<id>: 200 é short, redirecionamento é vídeo longo.
//      Se o pedido falhar, vale o link do próprio feed e, na falta dele, o tipo já gravado.
//   3. Baixa a capa em WebP e guarda duas larguras em assets/img/videos/ (v-<id>-<largura>.webp).
//      O prefixo "v-" existe porque o Jekyll não publica arquivo que começa com "_", e há id que começa assim.
//      Para cortar e reduzir ele usa o que achar na máquina: cwebp, ImageMagick ou Python com Pillow.
//      Sem nenhum dos três, guarda os tamanhos que o YouTube já entrega (320 e 1280 no longo, 1080 no short).
//   4. Liga cada vídeo ao artigo do diário e à ferramenta que o embutem, e à série de _data/videos.yml.
//   5. Grava _data/ultimos.yml. Só entram dados que não mudam sozinhos: nada de visualizações nem de hora
//      da execução. Rodar duas vezes seguidas não muda nenhum byte.
//   6. Apaga as capas v-<id>-<largura>.webp de vídeo que saiu da lista, para a pasta não crescer sem fim.
//
// Travas contra estrago calado: feed vazio ou lista que encolheu para menos da metade param o robô com erro
// e deixam o arquivo anterior como está; vídeo que ficou sem capa ou sem duração vira aviso na saída.
//
// O arquivo de dados é do robô (.github/workflows/painel.yml). Não editar à mão.

import { readFile, writeFile, mkdir, readdir, access, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CANAL = 'UCc9zVa8ay5imlzhSiA7_ZsA';
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CANAL}`;
const SAIDA = '_data/ultimos.yml';
const PASTA_IMG = 'assets/img/videos';
const QTD = { longo: 6, short: 6 };
// Larguras de destino quando há ferramenta de imagem. Longo em 16:9, short em 9:16.
const ALVO = { longo: [[480, 270], [960, 540]], short: [[360, 640], [720, 1280]] };
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; painel-estatico/1.0)', 'accept-language': 'pt-BR,pt;q=0.9' };
const CONFERE = process.argv.includes('--confere');
const FORCA = process.argv.includes('--forca');
const avisa = (m) => console.warn(process.env.GITHUB_ACTIONS ? `::warning::${m}` : `aviso: ${m}`);

// Siglas que ficam em caixa alta quando o título do YouTube vem gritado, e as que têm grafia própria.
const SIGLAS = new Set(['STF', 'STJ', 'TRF', 'TJ', 'CARF', 'PGFN', 'RFB', 'CBS', 'IBS', 'PIS', 'IR', 'IRPF', 'IRPJ', 'CSLL', 'ICMS', 'ISS',
  'IPI', 'IOF', 'IPTU', 'IPVA', 'ITBI', 'ITCMD', 'ITR', 'INSS', 'FGTS', 'MEI', 'PERSE', 'CNPJ', 'CPF', 'DARF', 'IPCA', 'CPC', 'CTN',
  'CF', 'OAB', 'LC', 'PL', 'ROC', 'RE', 'JCP', 'ST', 'PJ', 'PF']);
const GRAFIA = { PIX: 'Pix', SELIC: 'Selic', COFINS: 'Cofins', REFIS: 'Refis', RESP: 'REsp' };

const sem = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const pega = (t, re) => (t.match(re) || [, ''])[1];
const q = (v) => JSON.stringify(v);                       // toda string JSON é um escalar YAML válido entre aspas
const existe = (p) => access(p).then(() => true, () => false);
const caminho = (rel) => join(RAIZ, ...rel.replace(/^\//, '').split('/'));

async function busca(url, { tentativas = 3, manual = false } = {}) {
  let ultimo;
  for (let i = 1; i <= tentativas; i++) {
    try {
      const r = await fetch(url, { headers: UA, redirect: manual ? 'manual' : 'follow', signal: AbortSignal.timeout(20000) });
      if (r.ok || manual || r.status === 404) return r;
      ultimo = new Error(`HTTP ${r.status}`);
    } catch (e) { ultimo = e; }
    await new Promise((ok) => setTimeout(ok, 1500 * i));
  }
  throw new Error(`Falhou depois de ${tentativas} tentativas: ${url} (${ultimo?.message})`);
}

// ── Feed ──────────────────────────────────────────────────────────────────────────────────────────
async function lerFeed() {
  const xml = await (await busca(FEED)).text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: pega(e, /<yt:videoId>([^<]+)/),
    original: sem(pega(e, /<title>([^<]*)/)).trim(),
    data: pega(e, /<published>([^<]+)/),
    linkFeed: pega(e, /<link rel="alternate" href="([^"]+)"/),
    descricao: sem(pega(e, /<media:description>([\s\S]*?)<\/media:description>/)).trim(),
  })).filter((v) => /^[\w-]{11}$/.test(v.id) && /^\d{4}-\d\d-\d\dT/.test(v.data));
}

// 200 em /shorts/<id> é short. Vídeo comum responde com redirecionamento para /watch.
async function tipoDe(v, antes) {
  try {
    const r = await busca(`https://www.youtube.com/shorts/${v.id}`, { manual: true, tentativas: 2 });
    if (r.status === 200) return 'short';
    // Só vale como vídeo longo o redirecionamento para /watch. Tela de consentimento não diz nada.
    if (r.status >= 300 && r.status < 400 && (r.headers.get('location') || '').includes('/watch')) return 'longo';
  } catch { /* cai para as outras fontes */ }
  if (v.linkFeed.includes('/shorts/')) return 'short';
  return antes?.tipo || 'longo';
}

// ── Texto ─────────────────────────────────────────────────────────────────────────────────────────
// Título de vídeo costuma vir em caixa alta e com "!!!". No site ele entra em caixa de frase.
// O título original fica guardado em "titulo_youtube".
function tituloDoSite(t) {
  const letras = t.replace(/[^\p{L}]/gu, '');
  const altas = letras.replace(/[^\p{Lu}]/gu, '').length;
  const gritado = letras.length > 0 && altas / letras.length > 0.7;
  let s = t.replace(/\s+/g, ' ').trim();
  s = s.replace(/[!?]*\?[!?]*/g, '?').replace(/!+/g, '').replace(/\s+([?.,;:])/g, '$1').replace(/\.$/, '').trim();
  s = s.replace(/[\p{L}\d]+/gu, (p) => {
    const alta = p.toUpperCase();
    if (GRAFIA[alta] && p === alta) return GRAFIA[alta];
    if (SIGLAS.has(alta) && p === alta) return p;
    if (gritado) return p.toLowerCase();
    return (p === alta && /^\p{Lu}{4,}$/u.test(p)) ? p.toLowerCase() : p;   // palavra solta em caixa alta no meio do título
  });
  s = s.replace(/\br\$/g, 'R$');
  s = s.replace(/^(\P{L}*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());
  return s.replace(/([.?]\s+)(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
}

const resumo = (d) => {
  // Primeiro parágrafo da descrição do YouTube, sem a frase que só aponta um endereço.
  const p = d.split(/\n\s*\n/)[0].replace(/\s+/g, ' ').replace(/[^.!?]*https?:\/\/\S+/g, '').trim();
  if (p.length <= 300) return p;
  const corte = p.slice(0, 300);
  return corte.slice(0, Math.max(corte.lastIndexOf(' '), 200)).replace(/[,;:]$/, '') + '...';
};

// O Liquid do Jekyll escreve mês em inglês. A data pronta para o leitor sai daqui, no fuso de São Paulo.
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function diaEmSaoPaulo(data) {
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(data));
  const [a, m, d] = iso.split('-');
  return { iso, curta: `${Number(d)} ${MESES[Number(m) - 1]} ${a}` };
}

const relogio = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : `${Math.floor(s / 60)}`) + `:${String(s % 60).padStart(2, '0')}`;
const iso8601 = (s) => `PT${s >= 3600 ? Math.floor(s / 3600) + 'H' : ''}${Math.floor((s % 3600) / 60)}M${s % 60}S`;

// A duração não vem no feed. Sai da página pública do vídeo. De dentro do GitHub Actions o YouTube às vezes
// devolve tela de consentimento: nesse caso fica a duração já gravada, ou vazio.
async function duracao(id) {
  try {
    const r = await busca(`https://www.youtube.com/watch?v=${id}`, { tentativas: 2 });
    const s = Number(pega(await r.text(), /"lengthSeconds":"(\d+)"/));
    return s > 0 ? s : 0;
  } catch { return 0; }
}

// ── Imagens ───────────────────────────────────────────────────────────────────────────────────────
// Largura e altura de um WebP lidas direto do cabeçalho (VP8, VP8L e VP8X).
function medidaWebp(b) {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const tipo = b.toString('latin1', 12, 16);
  if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (tipo === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  return null;
}

const roda = (cmd, args) => { try { return spawnSync(cmd, args, { encoding: 'utf8', timeout: 60000, windowsHide: true }); } catch { return { status: 1 }; } };
const PY = `import sys
from PIL import Image
o, d, x, y, w, h, lw, lh = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:9])
Image.open(o).convert("RGB").crop((x, y, x + w, y + h)).resize((lw, lh), Image.LANCZOS).save(d, "WEBP", quality=80, method=6)
`;

let ferramentaAchada;
function ferramenta() {
  if (ferramentaAchada !== undefined) return ferramentaAchada;
  ferramentaAchada = null;
  if (process.env.PAINEL_SEM_REDUZIR) return null;
  if (roda('cwebp', ['-version']).status === 0) ferramentaAchada = { nome: 'cwebp' };
  else if (roda('magick', ['-version']).status === 0) ferramentaAchada = { nome: 'magick', cmd: 'magick' };
  else if (process.platform !== 'win32' && roda('convert', ['-version']).status === 0) ferramentaAchada = { nome: 'magick', cmd: 'convert' };   // no Windows, convert.exe é outra coisa
  else for (const py of ['python3', 'python']) {
    if (roda(py, ['-c', 'import PIL']).status === 0) { ferramentaAchada = { nome: 'pillow', cmd: py }; break; }
  }
  return ferramentaAchada;
}

// Corta o miolo na proporção pedida (as capas 4:3 do YouTube vêm com tarja preta) e reduz.
function reduz(origem, destino, [w0, h0], [lw, lh]) {
  const f = ferramenta();
  if (!f) return false;
  const prop = lw / lh;
  let w = w0, h = Math.round(w0 / prop);
  if (h > h0) { h = h0; w = Math.round(h0 * prop); }
  const x = Math.floor((w0 - w) / 2), y = Math.floor((h0 - h) / 2);
  const n = [x, y, w, h, lw, lh].map(String);
  let r;
  if (f.nome === 'cwebp') r = roda('cwebp', ['-quiet', '-q', '80', '-m', '6', '-crop', n[0], n[1], n[2], n[3], '-resize', n[4], n[5], origem, '-o', destino]);
  else if (f.nome === 'magick') r = roda(f.cmd, [origem, '-crop', `${w}x${h}+${x}+${y}`, '+repage', '-resize', `${lw}x${lh}!`, '-quality', '80', destino]);
  else r = roda(f.cmd, ['-c', PY, origem, destino, ...n]);
  return r.status === 0;
}

async function baixa(id, nomes) {
  for (const n of nomes) {
    const r = await busca(`https://i.ytimg.com/vi_webp/${id}/${n}.webp`, { tentativas: 2 }).catch(() => null);
    if (!r || !r.ok) continue;
    const b = Buffer.from(await r.arrayBuffer());
    const m = medidaWebp(b);
    if (m && m[0] > 120) return { b, m };                    // 120x90 é a imagem de "capa não existe"
  }
  return null;
}

// Devolve { maior: [arquivo, largura, altura], menor: [...] } ou null. Capa já baixada não é baixada de novo.
async function miniaturas(v, antes) {
  if (antes?.miniatura && antes.tipo === v.tipo && await existe(caminho(antes.miniatura)) && await existe(caminho(antes.miniatura_menor))) {
    return { maior: [antes.miniatura, antes.largura, antes.altura], menor: [antes.miniatura_menor, antes.largura_menor, antes.altura_menor] };
  }
  if (CONFERE) return null;
  const grande = await baixa(v.id, v.tipo === 'short' ? ['oardefault', 'oar2', 'hq720'] : ['maxresdefault', 'hq720', 'sddefault', 'hqdefault']);
  if (!grande) return null;
  await mkdir(caminho(PASTA_IMG), { recursive: true });
  const grava = async (b, [w, h]) => { const rel = `/${PASTA_IMG}/v-${v.id}-${w}.webp`; await writeFile(caminho(rel), b); return [rel, w, h]; };

  if (ferramenta()) {
    const tmp = join(tmpdir(), `painel-${v.id}.webp`);
    await writeFile(tmp, grande.b);
    const feitas = [];
    for (const alvo of ALVO[v.tipo]) {
      const rel = `/${PASTA_IMG}/v-${v.id}-${alvo[0]}.webp`;
      if (reduz(tmp, caminho(rel), grande.m, alvo)) feitas.push([rel, ...alvo]);
    }
    await rm(tmp, { force: true });
    if (feitas.length === 2) return { menor: feitas[0], maior: feitas[1] };
  }
  // Sem ferramenta: os tamanhos prontos do YouTube. No short só existe a capa vertical de 1080.
  const maior = await grava(grande.b, grande.m);
  const pequena = v.tipo === 'longo' ? await baixa(v.id, ['mqdefault']) : null;
  return { maior, menor: pequena ? await grava(pequena.b, pequena.m) : maior };
}

// ── Ligações com o resto do site ──────────────────────────────────────────────────────────────────
const ID_EM_TEXTO = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|shorts\/)|youtu\.be\/|data-yt=["'])([\w-]{11})/g;
const campo = (fm, nome) => { const m = fm.match(new RegExp(`^${nome}:\\s*(.+)$`, 'm')); return m ? m[1].trim().replace(/^(["'])(.*)\1$/, '$2') : ''; };

async function ligacoes() {
  const paginas = {}, ferramentas = {}, series = {};
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

  // Artigos do diário que embutem o vídeo. Artigo com data futura ainda não existe no site.
  for (const arq of (await readdir(caminho('_posts')).catch(() => [])).filter((a) => a.endsWith('.md')).sort()) {
    const t = await readFile(caminho(`_posts/${arq}`), 'utf8');
    const fm = pega(t, /^---\r?\n([\s\S]*?)\r?\n---/);
    if ((campo(fm, 'date') || arq.slice(0, 10)).slice(0, 10) > hoje) continue;
    for (const [, id] of t.matchAll(ID_EM_TEXTO)) paginas[id] ??= { url: `/diario/${arq.slice(11, -3)}/`, titulo: campo(fm, 'title') };
  }

  // Ferramentas que embutem o vídeo. O nome vem de _data/ferramentas.yml.
  const lista = await readFile(caminho('_data/ferramentas.yml'), 'utf8').catch(() => '');
  const nomes = Object.fromEntries([...lista.matchAll(/- nome:\s*"([^"]+)"[\s\S]*?url:\s*"([^"]+)"/g)].map(([, n, u]) => [u, n]));
  for (const pasta of (await readdir(caminho('ferramentas'), { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    const t = await readFile(caminho(`ferramentas/${pasta}/index.html`), 'utf8').catch(() => '');
    const url = `/ferramentas/${pasta}/`;
    for (const [, id] of t.matchAll(ID_EM_TEXTO)) ferramentas[id] ??= { url, titulo: nomes[url] || campo(pega(t, /^---\r?\n([\s\S]*?)\r?\n---/), 'title') };
  }

  // Série e duração do catálogo feito à mão.
  let serie = '';
  for (const l of (await readFile(caminho('_data/videos.yml'), 'utf8').catch(() => '')).split(/\r?\n/)) {
    const n = l.match(/^\s*- nome:\s*"([^"]+)"/);
    if (n) { serie = n[1]; continue; }
    const m = l.match(/^\s*- \{\s*id:\s*([\w-]{11}),.*?dur:\s*"([^"]+)"/);
    if (m && serie) series[m[1]] = { serie, dur: m[2] };
  }
  return { paginas, ferramentas, series };
}

// ── O que já estava gravado ───────────────────────────────────────────────────────────────────────
async function anterior() {
  const t = await readFile(caminho(SAIDA), 'utf8').catch(() => '');
  const m = {};
  for (const bloco of t.split(/\n  - /).slice(1)) {
    const v = {};
    for (const [, k, valor] of bloco.matchAll(/^\s*(\w+): (.+)$/gm)) { try { v[k] = JSON.parse(valor); } catch { /* linha estranha */ } }
    if (v.id) m[v.id] = v;
  }
  return { texto: t, porId: m };
}

// ── Principal ─────────────────────────────────────────────────────────────────────────────────────
const antes = await anterior();
const feed = await lerFeed();
if (feed.length === 0) { console.error('Nenhum vídeo lido do feed. O arquivo anterior fica como está.'); process.exit(1); }

for (const v of feed) v.tipo = await tipoDe(v, antes.porId[v.id]);
feed.sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));
const conta = { longo: 0, short: 0 };
const escolhidos = feed.filter((v) => ++conta[v.tipo] <= QTD[v.tipo]);
// O feed do YouTube às vezes responde pela metade. Lista que cai para menos da metade não é gravada sozinha.
const tinha = Object.keys(antes.porId).length;
if (tinha >= 4 && escolhidos.length * 2 < tinha && !FORCA) {
  console.error(`O feed trouxe ${escolhidos.length} vídeos e o arquivo tinha ${tinha}. Parece resposta incompleta do YouTube: nada foi gravado. Se o canal encolheu mesmo, rode com --forca.`);
  process.exit(1);
}
const lig = await ligacoes();
const semCapa = [], semDuracao = [];

let yaml = `# Gerado por design/ferramentas/ultimos.mjs (robô em .github/workflows/painel.yml). Não editar à mão.
# Os vídeos mais recentes do canal, do mais novo para o mais antigo. tipo: "longo" ou "short".
videos:
`;
for (const v of escolhidos) {
  const a = antes.porId[v.id];
  const img = await miniaturas(v, a);
  const seg = a?.segundos || (CONFERE ? 0 : await duracao(v.id));
  const cat = lig.series[v.id];
  if (!img) semCapa.push(v.id);
  if (!seg) semDuracao.push(v.id);
  const linhas = [
    ['id', v.id], ['tipo', v.tipo], ['titulo', tituloDoSite(v.original)], ['titulo_youtube', v.original], ['data', v.data],
    ['dia', diaEmSaoPaulo(v.data).iso], ['data_curta', diaEmSaoPaulo(v.data).curta],
    ['resumo', resumo(v.descricao)],
    ['link', v.tipo === 'short' ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`],
    ['embed', `https://www.youtube-nocookie.com/embed/${v.id}`],
  ];
  if (img) linhas.push(['miniatura', img.maior[0]], ['largura', img.maior[1]], ['altura', img.maior[2]],
    ['miniatura_menor', img.menor[0]], ['largura_menor', img.menor[1]], ['altura_menor', img.menor[2]]);
  if (seg) linhas.push(['segundos', seg], ['duracao', relogio(seg)], ['iso', iso8601(seg)]);
  else if (cat) linhas.push(['duracao', cat.dur]);
  if (cat) linhas.push(['serie', cat.serie]);
  if (lig.paginas[v.id]) linhas.push(['pagina', lig.paginas[v.id].url], ['pagina_titulo', lig.paginas[v.id].titulo]);
  if (lig.ferramentas[v.id]) linhas.push(['ferramenta', lig.ferramentas[v.id].url], ['ferramenta_titulo', lig.ferramentas[v.id].titulo]);
  yaml += linhas.map(([k, valor], i) => `${i ? '    ' : '  - '}${k}: ${q(valor)}`).join('\n') + '\n';
}

const mudou = yaml !== antes.texto.replace(/\r\n/g, '\n');
if (CONFERE) { console.log(mudou ? 'mudaria' : 'igual'); process.exit(mudou ? 1 : 0); }
if (mudou) { await mkdir(caminho('_data'), { recursive: true }); await writeFile(caminho(SAIDA), yaml); }
// Capa do robô (v-<id>-<largura>.webp) que nenhum vídeo da lista usa mais sai da pasta. Outros arquivos ficam.
let apagadas = 0;
for (const arq of await readdir(caminho(PASTA_IMG)).catch(() => [])) {
  if (/^v-[\w-]{11}-\d+\.webp$/.test(arq) && !yaml.includes(`"/${PASTA_IMG}/${arq}"`)) { await rm(caminho(`${PASTA_IMG}/${arq}`), { force: true }); apagadas++; }
}
if (apagadas) console.log(`${apagadas} capas de vídeos que saíram da lista foram apagadas`);
if (semCapa.length) avisa(`sem capa (o cartão sai sem imagem; a próxima execução tenta de novo): ${semCapa.join(', ')}`);
if (semDuracao.length) avisa(`sem duração (a próxima execução tenta de novo): ${semDuracao.join(', ')}`);
const f = ferramenta();
console.log(`${mudou ? 'gravado' : 'sem novidade'}: ${escolhidos.length} vídeos (${escolhidos.filter((v) => v.tipo === 'longo').length} longos, ${escolhidos.filter((v) => v.tipo === 'short').length} shorts) em ${SAIDA}; imagens por ${f ? f.nome : 'tamanhos prontos do YouTube'}`);
