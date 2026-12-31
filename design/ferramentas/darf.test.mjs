// node --test design/ferramentas/darf.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const D = require('../../ferramentas/darf-em-atraso/conta.js');
const S = require('../../ferramentas/selic/conta.js');
const taxas = S.abrir(require('../../ferramentas/selic/taxas.js'));
const { casos } = JSON.parse(readFileSync(new URL('./darf-casos.json', import.meta.url)));

// Origem: darf-casos.json, cada caso calculado à mão, com os passos escritos no próprio arquivo
for (const c of casos) {
  test(c.nome, () => {
    const r = D.calcular({ centavos: c.centavos, vencimento: c.vencimento, pagamento: c.pagamento, inicioMulta: c.inicioMulta }, taxas), e = c.espera;
    assert.equal(r.erro, undefined);
    for (const k of Object.keys(e)) {
      const veio = k === 'leiDias' ? r.lei.dias : k === 'leiMulta' ? r.lei.multa : r[k];
      assert.equal(veio, e[k], k);
    }
    assert.equal(r.total, c.centavos + r.multa + r.juros, 'o total é a soma das três parcelas');
    assert.equal(r.lei.total, c.centavos + r.lei.multa + r.juros);
  });
}

// Origem: Lei 9.430/1996, art. 61, caput e § 2º
test('o percentual sobe 0,33 por dia e para em 20% no 61º dia', () => {
  assert.equal(D.percentual(0), 0); assert.equal(D.percentual(1), 33); assert.equal(D.percentual(30), 990);
  assert.equal(D.percentual(60), 1980); assert.equal(D.percentual(61), 2000); assert.equal(D.percentual(5000), 2000);
  assert.equal(D.percentual(-3), 0);
});

// Origem: Lei 662/1949, art. 1º (redação da Lei 10.607/2002); Lei 6.802/1980; Lei 14.759/2023
test('feriados nacionais de data fixa', () => {
  for (const d of ['2026-01-01', '2026-04-21', '2026-05-01', '2026-09-07', '2026-10-12', '2026-11-02', '2026-11-15', '2026-11-20', '2026-12-25']) assert.equal(D.feriado(d), true, d);
  assert.equal(D.feriado('2023-11-20'), false, 'o 20/11 é feriado nacional de 2024 em diante');
  assert.equal(D.feriado('2024-11-20'), true);
  assert.equal(D.feriado('2002-11-02'), false, 'o 2/11 só entra na redação de 2002, que vale de 2003 em diante');
  assert.equal(D.feriado('2026-02-17'), false, 'carnaval não é feriado nacional: fica por conta de quem usa');
  assert.equal(D.feriado('2026-04-03'), false, 'Sexta-Feira da Paixão é feriado municipal (Lei 9.093/1995, art. 2º)');
});
test('primeiro dia útil depois do vencimento', () => {
  assert.equal(D.primeiroUtil('2026-09-30'), '2026-10-01');   // quarta
  assert.equal(D.primeiroUtil('2026-09-18'), '2026-09-21');   // sexta
  assert.equal(D.primeiroUtil('2026-11-19'), '2026-11-23');   // quinta, com feriado na sexta
  assert.equal(D.primeiroUtil('2026-12-24'), '2026-12-28');   // quinta, com o Natal na sexta
  assert.equal(D.primeiroUtil('2026-12-31'), '2027-01-04');   // quinta, com 1º de janeiro na sexta
  assert.equal(D.primeiroUtil('2024-02-28'), '2024-02-29');   // ano bissexto
});
test('datas sem fuso: a régua anda um dia por vez, em qualquer mês', () => {
  assert.equal(D.mais('2026-12-31', 1), '2027-01-01'); assert.equal(D.mais('2024-02-28', 2), '2024-03-01'); assert.equal(D.mais('2026-03-01', -1), '2026-02-28');
  assert.equal(D.entre('2026-01-01', '2026-12-31'), 364); assert.equal(D.entre('2024-01-01', '2024-12-31'), 365);
  assert.equal(D.semana('2026-12-31'), 4);   // quinta-feira
  assert.equal(D.valida('2026-02-30'), false); assert.equal(D.valida('2026-2-3'), false); assert.equal(D.valida('2024-02-29'), true);
});
test('paga no sábado seguinte à sexta do vencimento: zero dia pela Receita, um pela lei', () => {
  const r = D.calcular({ centavos: 1000000, vencimento: '2026-09-18', pagamento: '2026-09-19' }, taxas);
  assert.equal(r.dias, 0); assert.equal(r.multa, 0); assert.equal(r.lei.dias, 1); assert.equal(r.lei.multa, 3300);
  assert.equal(r.pagamentoUtil, false); assert.equal(r.atraso, true);
});
test('a memória da multa tem uma linha por dia e para no dia do limite', () => {
  const curta = D.calcular({ centavos: 1000000, vencimento: '2026-09-30', pagamento: '2026-10-20' }, taxas);
  assert.equal(curta.linhas.length, 20); assert.equal(curta.linhas[0].dia, '2026-10-01'); assert.equal(curta.linhas.at(-1).dia, '2026-10-20');
  assert.equal(curta.linhas.at(-1).multa, curta.multa); assert.equal(curta.linhas.at(-1).pct, curta.pct);
  const longa = D.calcular({ centavos: 1000000, vencimento: '2021-03-31', pagamento: '2026-12-30' }, taxas);
  assert.equal(longa.linhas.length, 61); assert.equal(longa.linhas.at(-1).pct, 2000); assert.equal(longa.linhas.at(-1).dia, longa.diaDoTeto);
  assert.equal(longa.meses.length, 69);   // abril de 2021 a dezembro de 2026, como na calculadora da Selic
});
test('entradas recusadas', () => {
  const c = (v, p, i) => D.calcular({ centavos: 100, vencimento: v, pagamento: p, inicioMulta: i }, taxas).erro;
  assert.equal(c('2026-10-20', '2026-09-30'), 'ordem');
  assert.equal(c('1997-12-31', '2026-09-30'), 'antigo');
  assert.equal(c('2026-02-30', '2026-09-30'), 'data'); assert.equal(c('', '2026-09-30'), 'data');
  assert.equal(c('2026-09-30', '2026-10-20', '2026-09-30'), 'inicio', 'o primeiro dia contado vem depois do vencimento');
  const falta = D.calcular({ centavos: 100, vencimento: '2026-01-30', pagamento: S.soma(S.ultimo(taxas), 2) + '-15' }, taxas);
  assert.equal(falta.erro, 'falta'); assert.equal(falta.mes, S.soma(S.ultimo(taxas), 1));
});
test('valor alto continua em número inteiro exato', () => {
  const r = D.calcular({ centavos: 99999999999, vencimento: '2021-03-31', pagamento: '2026-12-30' }, taxas);   // R$ 999.999.999,99
  assert.equal(r.multa, 20000000000); assert.equal(r.juros, Math.round(99999999999 * 6484 / 10000)); assert.ok(Number.isSafeInteger(r.total));
});
