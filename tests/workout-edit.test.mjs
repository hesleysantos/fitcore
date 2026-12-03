import test from 'node:test';
import assert from 'node:assert/strict';

class FakeNode {
  constructor(tag = '#node') { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.dataset = {}; this.classList = { add() {}, remove() {}, toggle() {} }; this.style = {}; this.value = ''; }
  appendChild(x) { this.children.push(x); return x; }
  append(...xs) { xs.forEach((x) => this.appendChild(x)); }
  replaceChildren(...xs) { this.children = []; this.append(...xs); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  remove() { const parent = globalThis.document.body; parent.children = parent.children.filter((x) => x !== this); }
  addEventListener(k, fn) { this.listeners[k] = fn; }
  get textContent() { return (this._text || '') + this.children.map((x) => x.textContent || '').join(''); }
  set textContent(v) { this._text = String(v); }
}

globalThis.Node = FakeNode;
globalThis.document = { visibilityState: 'visible', body: new FakeNode('body'), addEventListener() {}, createElement: (t) => new FakeNode(t), createElementNS: (_n, t) => new FakeNode(t), createTextNode: (t) => Object.assign(new FakeNode('#text'), { textContent: String(t) }) };
globalThis.location = { hash: '#/historico/s1' };
globalThis.window = { addEventListener() {}, location: globalThis.location };
globalThis.history = { back() {} };
globalThis.localStorage = { getItem() { return null; }, setItem() {} };

const { sessionDetailView } = await import('../www/js/views/history.js');
const { state } = await import('../www/js/store.js');
const { EX_POR_ID } = await import('../www/js/data/exercises.js');
const { volumeSessao } = await import('../www/js/logic/progress.js');

const walk = (root) => [root, ...(root.children || []).flatMap(walk)];
const button = (tree, label) => walk(tree).find((x) => x.tagName === 'button' && x.textContent.trim() === label);
const input = (tree, label) => walk(tree).find((x) => x.tagName === 'input' && x.getAttribute('aria-label') === label);

test('editar treino concluído atualiza séries e permite acrescentar exercício esquecido', () => {
  state.sessions = [{ id: 's1', planId: 'p1', diaId: 'd1', nome: 'Treino A', inicio: '2026-11-30T10:00:00.000Z', fim: '2026-11-30T11:00:00.000Z', nota: '', itens: [{ ex: 'supino-reto-barra', alvo: '8', descanso: 90, sets: [{ ok: true, kg: 30, reps: 8 }] }] }];
  const detail = sessionDetailView('s1');
  button({ children: detail.body }, 'Editar treino registrado').listeners.click();
  let editor = sessionDetailView('s1');
  assert.ok(button({ children: editor.body }, 'Salvar correções'));
  const carga = input({ children: editor.body }, 'Série 1, carga em kg, Supino reto com barra');
  const reps = input({ children: editor.body }, 'Série 1, repetições, Supino reto com barra');
  assert.ok(carga && reps, 'carga e repetições podem ser corrigidas');
  carga.value = '40'; reps.value = '10';

  const buscar = input({ children: editor.body }, 'Buscar exercício para adicionar');
  buscar.value = 'remada curvada'; buscar.listeners.input();
  const add = walk({ children: editor.body }).find((x) => x.tagName === 'button' && x.textContent.startsWith('Adicionar Remada curvada'));
  assert.ok(add, 'é possível encontrar um exercício esquecido');
  add.listeners.click();

  editor = sessionDetailView('s1');
  const cargaNova = input({ children: editor.body }, 'Série 1, carga em kg, Remada curvada com barra (pegada pronada)');
  const repsNova = input({ children: editor.body }, 'Série 1, repetições, Remada curvada com barra (pegada pronada)');
  assert.ok(cargaNova && repsNova);
  cargaNova.value = '25'; repsNova.value = '9';
  button({ children: editor.body }, 'Salvar correções').listeners.click();

  assert.equal(state.sessions[0].itens.length, 2);
  assert.deepEqual(state.sessions[0].itens.map((it) => [it.ex, it.sets[0].kg, it.sets[0].reps]), [
    ['supino-reto-barra', 40, 10], ['remada-curvada-barra-pronada', 25, 9],
  ]);
  assert.equal(volumeSessao(state.sessions[0]), 625, 'volume e avaliações futuras passam a usar os valores corrigidos');
  assert.ok(EX_POR_ID.has(state.sessions[0].itens[1].ex));
});

test('atalho do dia do plano abre treino concluído já no editor', () => {
  state.sessions = [{ id: 's-plano', planId: 'p1', diaId: 'd1', nome: 'Treino A', inicio: '2026-11-30T10:00:00.000Z', fim: '2026-11-30T11:00:00.000Z', nota: '', itens: [{ ex: 'supino-reto-barra', alvo: '8', descanso: 90, sets: [{ ok: true, kg: 30, reps: 8 }] }] }];
  const detalhe = sessionDetailView('s-plano', true);
  assert.ok(button({ children: detalhe.body }, 'Salvar correções'));
  assert.ok(input({ children: detalhe.body }, 'Série 1, carga em kg, Supino reto com barra'));
  assert.ok(input({ children: detalhe.body }, 'Série 1, repetições, Supino reto com barra'));
});
