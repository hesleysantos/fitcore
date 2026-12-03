import test from 'node:test';
import assert from 'node:assert/strict';
import { distanciaMetros, criarRastroGPS, adicionarPosicaoGPS, distanciaKmGPS, OPCOES_GPS } from '../www/js/logic/gps.js';

const pos = (lat, lon, timestamp, accuracy = 5) => ({ coords: { latitude: lat, longitude: lon, accuracy }, timestamp });

test('calcula distância local entre coordenadas sem serviço de mapas', () => {
  const m = distanciaMetros({ latitude: 0, longitude: 0 }, { latitude: 0.001, longitude: 0 });
  assert.ok(m > 110 && m < 112, String(m));
});

test('GPS pede nova posição e a maior precisão disponível', () => {
  assert.deepEqual(OPCOES_GPS, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
});

test('rastro soma posições boas e ignora baixa precisão e saltos improváveis', () => {
  const r = criarRastroGPS();
  assert.equal(adicionarPosicaoGPS(r, pos(-23, -46, 1000)), true);
  assert.equal(adicionarPosicaoGPS(r, pos(-22.999, -46, 31000)), true);
  assert.equal(adicionarPosicaoGPS(r, pos(-22.998, -46, 32000)), false, 'salto rápido é rejeitado');
  assert.equal(adicionarPosicaoGPS(r, pos(-22.998, -46, 61000, 80)), false, 'posição muito imprecisa é rejeitada');
  assert.equal(distanciaKmGPS(r), 0.11);
  assert.equal(r.descartados, 2);
});
