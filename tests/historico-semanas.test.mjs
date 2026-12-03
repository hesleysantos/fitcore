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
  assert.match(source, /deveMostrarRegistroRetroativo\(state, semanaVista, d, dataDia, hojeK, perdido\)/);
  assert.doesNotMatch(source, /\bP\.podeMarcar\s*\(/, 'a tela não pode chamar um alias inexistente');
});

test('a aba Treinos mantém segunda a domingo, preserva o destaque de hoje e solicita rolagem ao abrir', () => {
  const plans = readFileSync(new URL('../www/js/views/plans.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../www/js/main.js', import.meta.url), 'utf8');
  assert.match(plans, /const ORDEM_SEMANA = \[1, 2, 3, 4, 5, 6, 0\]/, 'a semana é exibida em ordem cronológica');
  assert.match(plans, /class: 'card col dia' \+ \(wd === hojeWd \? ' hl' : ''\)/, 'o cartão atual continua destacado');
  assert.doesNotMatch(plans, /semana\.insertBefore\(cartaoHoje/, 'o cartão atual não é retirado da ordem da semana');
  assert.match(main, /const entrouTreinos = path === 'treinos' && \(path !== lastPath \|\| !keepScroll\)/);
  assert.match(main, /hoje\.scrollIntoView\(\{ block: 'center' \}\)/, 'ao abrir Treinos, o cartão atual fica centralizado na tela');
});
