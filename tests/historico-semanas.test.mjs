// Regressão: o histórico das semanas anteriores não pode referenciar a data do dia antes de calculá-la.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('a data do cartão é definida antes de ser usada na semana anterior', () => {
  const source = readFileSync(new URL('../www/js/views/plans.js', import.meta.url), 'utf8');
  const loop = source.indexOf('for (const wd of ORDEM_SEMANA)');
  const declaracao = source.indexOf('const dataDia = dateKey(dataDe(wd));', loop);
  const uso = source.indexOf('dataDia < hojeK', loop);
  assert.ok(loop >= 0, 'loop dos cartões semanais existe');
  assert.ok(declaracao > loop, 'data do dia é definida dentro do loop');
  assert.ok(uso > declaracao, 'data do dia é definida antes do filtro de histórico');
});
