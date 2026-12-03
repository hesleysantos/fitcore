import test from 'node:test';
import assert from 'node:assert/strict';
import { avaliarHiit } from '../www/js/logic/trainer.js';

const base = {
  objetivo: 'resistencia', idade: 34, experiencia: 'intermediario', pausa: 'treinando',
  condicoes: ['nenhuma'], triagem: ['nenhum'], limitacoes: ['nenhuma'], liberado: 'sim',
};

test('HIIT é sugerido para condicionamento em adulto já treinando e sem alertas', () => {
  assert.equal(avaliarHiit(base).elegivel, true);
});

test('HIIT não ganha sugestão para emagrecimento ou força', () => {
  for (const objetivo of ['emagrecimento', 'forca', 'hipertrofia', 'saude']) {
    assert.equal(avaliarHiit({ ...base, objetivo }).motivo, 'objetivo');
  }
});

test('HIIT genérico não é sugerido a menores, pessoas 60+, iniciantes ou quem está voltando', () => {
  assert.equal(avaliarHiit({ ...base, idade: 17 }).motivo, 'idade_jovem');
  assert.equal(avaliarHiit({ ...base, idade: 60 }).motivo, 'idade_60');
  assert.equal(avaliarHiit({ ...base, experiencia: 'iniciante' }).motivo, 'nivel');
  assert.equal(avaliarHiit({ ...base, pausa: '2a4s' }).motivo, 'nivel');
  assert.equal(avaliarHiit({ ...base, idade: undefined }).motivo, 'idade_jovem');
});

test('HIIT não é sugerido diante de condição, alerta ou limitação informada', () => {
  assert.equal(avaliarHiit({ ...base, condicoes: ['hipertensao'] }).motivo, 'saude');
  assert.equal(avaliarHiit({ ...base, triagem: ['dor_peito'] }).motivo, 'saude');
  assert.equal(avaliarHiit({ ...base, limitacoes: ['joelho'] }).motivo, 'saude');
});
