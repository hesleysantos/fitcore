import test from 'node:test';
import assert from 'node:assert/strict';
import { modeloMes, registrosConcluidosPorDia } from '../www/js/logic/calendario.js';

const inicioLocal = (ano, mes, dia) => new Date(ano, mes, dia, 12).toISOString();

test('calendário marca somente musculação concluída, corrida/caminhada registrada e atividade feita', () => {
  const state = {
    sessions: [
      { id: 's1', inicio: inicioLocal(2026, 10, 10), fim: inicioLocal(2026, 10, 10) },
      { id: 's-aberta', inicio: inicioLocal(2026, 10, 10), fim: '' },
    ],
    runs: [{ id: 'r1', data: '2026-11-10', tipo: 'caminhada' }],
    atividades: [{ id: 'a1', data: '2026-11-10', esporte: 'futebol', min: 45 }],
    current: { inicio: inicioLocal(2026, 10, 11) },
    planejados: [{ data: '2026-11-11', esporte: 'futebol' }],
    plans: [{ agenda: { 3: 'd1' } }],
  };
  const mapa = registrosConcluidosPorDia(state);
  assert.deepEqual(mapa.get('2026-11-10').musculacao.map((s) => s.id), ['s1']);
  assert.equal(mapa.get('2026-11-10').corridas[0].tipo, 'caminhada');
  assert.equal(mapa.get('2026-11-10').atividades[0].nome, 'Futebol (pelada)');
  assert.equal(mapa.has('2026-11-11'), false, 'plano, treino em andamento e atividade futura não geram marca');
});

test('grade mensal começa na segunda e mantém os dias sem registro sem ícones', () => {
  const model = modeloMes({ sessions: [], runs: [], atividades: [], plans: [{ agenda: { 1: 'd1' } }] }, 2026, 10);
  assert.equal(model.diasMes, 30);
  assert.equal(model.celulas[0].dia, 0, 'novembro de 2026 começa no domingo, depois de seis espaços de segunda a sábado');
  assert.equal(model.celulas[6].dia, 1);
  assert.ok(model.celulas.every((c) => !c.registros), 'dias planejados não são marcados como feitos');
});
