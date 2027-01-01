// Grava em ferramentas/selic/taxas.js a série 4390 do Banco Central, só com meses fechados.
// Uso, na raiz do repositório: node design/ferramentas/atualizar-selic.mjs && node --test design/ferramentas/selic.test.mjs
import { writeFileSync } from 'node:fs';
const hoje = new Date(), br = d => d.toLocaleDateString('pt-BR');
const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.4390/dados?formato=json&dataInicial=01/01/1998&dataFinal=${br(hoje)}`;
const serie = await (await fetch(url)).json();
const aberto = serie.pop();   // o último mês da série ainda está aberto (valor parcial)
const anos = {};
for (const { data, valor } of serie) (anos[data.slice(6)] ??= []).push(Math.round(parseFloat(valor) * 100));
Object.entries(anos).forEach(([a, v], i, t) => { if (v.length !== 12 && i < t.length - 1) throw new Error('ano incompleto: ' + a); });
writeFileSync('ferramentas/selic/taxas.js', `/* Selic acumulada no mês, série 4390 do SGS do Banco Central, em centésimos de ponto percentual (107 = 1,07%), de janeiro a dezembro.
   Gravado em ${br(hoje)} por design/ferramentas/atualizar-selic.mjs. Só meses fechados. Não editar à mão. */
var SELIC_GRAVADO = '${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}';   /* dia da extração, gravado na planilha da memória (exportar.js) */
var SELIC_TAXAS = {
${Object.entries(anos).map(([a, v]) => `  ${a}: [${v.join(', ')}]`).join(',\n')}
};
if (typeof module === 'object' && module.exports) module.exports = SELIC_TAXAS;
`);
console.log('último mês gravado:', serie.at(-1), '| descartado, em aberto:', aberto);
await import('./selic-tabela.mjs');   // a tabela estática de /ferramentas/selic/tabela/ sai dos mesmos dados
