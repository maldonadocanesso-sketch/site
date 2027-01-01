// Gera _data/selic_tabela.yml, a tabela estática de /ferramentas/selic/tabela/, com os mesmos dados e a mesma
// conta da calculadora (ferramentas/selic/taxas.js e conta.js). Roda sozinho no fim de atualizar-selic.mjs.
// Uso, na raiz do repositório: node design/ferramentas/selic-tabela.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const anosBrutos = req('../../ferramentas/selic/taxas.js'), Selic = req('../../ferramentas/selic/conta.js');
const gravado = (readFileSync('ferramentas/selic/taxas.js', 'utf8').match(/SELIC_GRAVADO = '([\d-]+)'/) || [])[1];
const taxas = Selic.abrir(anosBrutos), ultimo = Selic.ultimo(taxas), pagamento = Selic.soma(ultimo, 1);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const pct = c => (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
const nome = m => MESES[+m.slice(5) - 1] + ' de ' + m.slice(0, 4);
const PRIMEIRO_ANO = 2012, anos = [];
for (let a = +ultimo.slice(0, 4); a >= PRIMEIRO_ANO; a--) {
  const meses = [];
  for (let k = 1; k <= 12; k++) {
    const m = a + '-' + String(k).padStart(2, '0');
    if (m > ultimo) continue;
    const conta = Selic.calcular(100000, m, pagamento, taxas);
    if (conta.erro) throw new Error(m + ': ' + conta.erro);
    meses.push(`      - { mes: "${MESES[k - 1]}", taxa: "${pct(taxas[m])}", acumulada: "${pct(conta.taxa)}" }`);
  }
  anos.push(`  - ano: ${a}\n    meses:\n${meses.join('\n')}`);
}
writeFileSync('_data/selic_tabela.yml', `# Gerado por design/ferramentas/selic-tabela.mjs a partir de ferramentas/selic/taxas.js. Não editar à mão.
# taxa = Selic do mês (série 4390 do Banco Central). acumulada = juros de um tributo federal vencido naquele mês e pago
# no mês de referência: soma das taxas do mês seguinte ao vencimento até o mês anterior ao pagamento, mais 1% no mês do pagamento.
gravado: "${gravado}"
ultimo_mes: "${nome(ultimo)}"
referencia: "${nome(pagamento)}"
primeiro_ano: ${PRIMEIRO_ANO}
anos:
${anos.join('\n')}
`);
console.log('tabela gravada: pagamento em', nome(pagamento), '| anos', PRIMEIRO_ANO, 'a', ultimo.slice(0, 4));
