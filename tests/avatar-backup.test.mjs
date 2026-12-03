import test from 'node:test';
import assert from 'node:assert/strict';
import { state, sanitize, exportData, readBackup } from '../www/js/store.js';

test('foto compactada é sanitizada e acompanha o backup/restauração', () => {
  const foto = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==';
  state.settings.fotoPerfil = foto;
  const backup = exportData();
  const restaurado = readBackup(backup).dados;
  assert.equal(restaurado.settings.fotoPerfil, foto);
  assert.equal(sanitize({ settings: { fotoPerfil: 'data:image/svg+xml,<svg/>' } }).settings.fotoPerfil, '');
  assert.equal(sanitize({ settings: { fotoPerfil: 'data:image/jpeg;base64,' + 'A'.repeat(220_001) } }).settings.fotoPerfil, '');
});
