// Apoio dos testes da planilha da Selic: gera o .xlsx no node com os mesmos arquivos da página, abre o zip e lê o XML.
import { createRequire } from 'node:module';
import { inflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
export const S = require('../../ferramentas/selic/conta.js');
export const X = require('../../ferramentas/selic/exportar.js');
export const escritor = require('../../assets/js/vendor/write-excel-file/write-excel-file.min.js');
export const taxas = S.abrir(require('../../ferramentas/selic/taxas.js'));
export const gravado = /SELIC_GRAVADO = '(\d{4}-\d{2}-\d{2})'/.exec(readFileSync(new URL('../../ferramentas/selic/taxas.js', import.meta.url), 'utf8'))[1];

export function dados(centavos, inicio, fim, extra = {}) {
  return { tipo: 'debito', centavos, inicio, fim, resultado: S.calcular(centavos, inicio, fim, taxas), taxas, caso: {}, gravado, ultimoGravado: S.ultimo(taxas),
    consulta: null, geradaEm: new Date(2026, 11, 31, 10, 30), versaoConta: S.VERSAO, conferida: S.CONFERIDA, ...extra };
}
export async function gerar(d) { return Buffer.from(await X.gerar(escritor, d).toArrayBuffer()); }

// zip: lê o diretório central e devolve { 'xl/workbook.xml': 'texto', ... }
export function abrirZip(buf) {
  let fim = buf.length - 22; while (buf.readUInt32LE(fim) !== 0x06054b50) fim--;
  let p = buf.readUInt32LE(fim + 16); const n = buf.readUInt16LE(fim + 10), arquivos = {};
  for (let i = 0; i < n; i++) {
    const metodo = buf.readUInt16LE(p + 10), tam = buf.readUInt32LE(p + 20), nome = buf.readUInt16LE(p + 28), extra = buf.readUInt16LE(p + 30), coment = buf.readUInt16LE(p + 32), local = buf.readUInt32LE(p + 42);
    const caminho = buf.toString('utf8', p + 46, p + 46 + nome);
    const ini = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28), bruto = buf.subarray(ini, ini + tam);
    arquivos[caminho] = (metodo === 8 ? inflateRawSync(bruto) : bruto).toString('utf8');
    p += 46 + nome + extra + coment;
  }
  return arquivos;
}
const solta = t => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
// devolve { nomes: ['Memória', ...], folhas: { Memória: { A1: { v, f, t } } }, textos, arquivos }
export function lerPlanilha(buf) {
  const arquivos = abrirZip(buf);
  const textos = [...(arquivos['xl/sharedStrings.xml'] || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => solta([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
  const nomes = [...arquivos['xl/workbook.xml'].matchAll(/<sheet [^>]*name="([^"]*)"/g)].map(m => solta(m[1])), folhas = {};
  nomes.forEach((nome, i) => {
    const xml = arquivos[`xl/worksheets/sheet${i + 1}.xml`], cel = folhas[nome] = {};
    for (const m of xml.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const dentro = m[3] || '', f = /<f>([\s\S]*?)<\/f>/.exec(dentro), v = /<v>([\s\S]*?)<\/v>/.exec(dentro), is = /<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/.exec(dentro), t = /\bt="(\w+)"/.exec(m[2]);
      if (!f && !v && !is) continue;
      let valor = v ? solta(v[1]) : is ? solta(is[1]) : undefined;
      if (t && t[1] === 's') valor = textos[+valor]; else if (v && (!t || t[1] === 'n')) valor = Number(valor);
      cel[m[1]] = { v: valor, f: f ? solta(f[1]) : undefined };
    }
  });
  return { nomes, folhas, textos, arquivos };
}

// ARRED do Excel: trabalha sobre os 15 dígitos significativos do número, e a metade sobe
export const arred = (x, n) => { const k = 10 ** n; return Math.round(Number((x * k).toPrecision(15))) / k; };

// Um avaliador pequeno, só com o que a planilha usa: + - * /, = e >=, células, intervalos, ROUND, SUM, INT, IF e texto entre aspas.
export function recalcular(folhas, mudar = {}) {
  const memo = new Map();
  const valor = (folha, ref) => {
    ref = ref.replace(/\$/g, ''); const chave = folha + '!' + ref;
    if (chave in mudar) return mudar[chave];
    if (memo.has(chave)) return memo.get(chave);
    const c = folhas[folha][ref]; const v = !c ? 0 : c.f ? avaliar(c.f, folha) : c.v;
    memo.set(chave, v); return v;
  };
  const col = s => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0), letra = n => { let s = ''; for (; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  function avaliar(fonte, folha) {
    const tk = fonte.match(/"[^"]*"|[A-Za-z_]+!\$?[A-Z]+\$?\d+|\$?[A-Z]+\$?\d+|[A-Z]+(?=\()|\d+(?:\.\d+)?|>=|[-+*/(),:=]/g); let i = 0;
    const celula = t => t.includes('!') ? [t.split('!')[0], t.split('!')[1]] : [folha, t];
    function fator() {
      const t = tk[i++];
      if (t === '(') { const v = expr(); i++; return v; }
      if (t === '-') return -fator();
      if (t[0] === '"') return t.slice(1, -1);
      if (/^\d/.test(t)) return Number(t);
      if (tk[i] === '(') {
        i++; const args = [];
        while (tk[i] !== ')') { args.push(arg()); if (tk[i] === ',') i++; } i++;
        if (t === 'ROUND') return arred(args[0], args[1]);
        if (t === 'SUM') return args.flat().reduce((s, x) => s + x, 0);
        if (t === 'IF') return args[0] ? args[1] : args[2];
        if (t === 'INT') return Math.floor(args[0]);
        throw new Error('função fora do avaliador: ' + t);
      }
      return valor(...celula(t));
    }
    function arg() {
      if (tk[i + 1] === ':') {
        const [f, a] = celula(tk[i]), b = tk[i + 2].replace(/\$/g, ''); i += 3;
        const [, c1, l1] = /([A-Z]+)(\d+)/.exec(a.replace(/\$/g, '')), [, c2, l2] = /([A-Z]+)(\d+)/.exec(b), lista = [];
        for (let c = col(c1); c <= col(c2); c++) for (let l = +l1; l <= +l2; l++) lista.push(valor(f, letra(c) + l));
        return lista;
      }
      return expr();
    }
    function termo() { let v = fator(); while (tk[i] === '*' || tk[i] === '/') v = tk[i++] === '*' ? v * fator() : v / fator(); return v; }
    function soma() { let v = termo(); while (tk[i] === '+' || tk[i] === '-') v = tk[i++] === '+' ? v + termo() : v - termo(); return v; }
    function expr() { const v = soma(); if (tk[i] === '=') { i++; return v === soma(); } if (tk[i] === '>=') { i++; return v >= soma(); } return v; }
    const v = expr(); if (i !== tk.length) throw new Error('fórmula não lida até o fim: ' + fonte); return v;
  }
  return valor;
}
