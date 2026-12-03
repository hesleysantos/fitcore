import test from 'node:test';
import assert from 'node:assert/strict';
import { deveManterAudioNoFundo } from '../www/js/logic/energia.js';

test('áudio de manutenção fica desligado em primeiro plano', () => {
  assert.equal(deveManterAudioNoFundo({ visivel: true, ios: false, ativo: true, notificacoesAtivas: true }), false);
});

test('áudio de manutenção exige segundo plano, Android, atividade e notificações autorizadas', () => {
  const base = { visivel: false, ios: false, ativo: true, notificacoesAtivas: true };
  assert.equal(deveManterAudioNoFundo(base), true);
  assert.equal(deveManterAudioNoFundo({ ...base, ios: true }), false);
  assert.equal(deveManterAudioNoFundo({ ...base, ativo: false }), false);
  assert.equal(deveManterAudioNoFundo({ ...base, notificacoesAtivas: false }), false);
  assert.equal(deveManterAudioNoFundo({ ...base, visivel: true }), false);
});
