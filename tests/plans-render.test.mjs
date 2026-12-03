import test from 'node:test';
import assert from 'node:assert/strict';

// DOM mínimo para executar a montagem da tela de Treinos sem abrir uma janela.
class FakeNode {
  constructor(tag = '#node') {
    this.tagName = tag;
    this.children = [];
    this.dataset = {};
    this.classList = { add() {}, remove() {}, toggle() {} };
    this.style = {};
  }
  appendChild(child) { this.children.push(child); return child; }
  setAttribute() {}
  addEventListener() {}
}

globalThis.Node = FakeNode;
globalThis.document = {
  visibilityState: 'visible',
  addEventListener() {},
  createElement: (tag) => new FakeNode(tag),
  createElementNS: (_ns, tag) => new FakeNode(tag),
  createTextNode: (text) => Object.assign(new FakeNode('#text'), { textContent: String(text) }),
};
globalThis.location = { hash: '#/treinos' };
globalThis.window = { addEventListener() {}, location: globalThis.location };
globalThis.history = { back() {} };

const { plansView, mostrarSemana } = await import('../www/js/views/plans.js');
const { state } = await import('../www/js/store.js');

function prepararPlanoAtivo() {
  const hoje = new Date();
  const criadoEm = new Date(hoje.getTime() - 21 * 86400000).toISOString();
  state.plans = [{
    id: 'plano-teste', nome: 'Plano de teste', origem: 'manual', criadoEm,
    dias: [{ id: 'dia-teste', nome: 'Treino A', foco: '', itens: [] }],
    agenda: { [hoje.getDay()]: 'dia-teste' }, info: '',
  }];
  state.activePlan = 'plano-teste';
  state.sessions = [];
  state.perdidos = [];
  state.current = null;
}

test('a aba Treinos renderiza com plano ativo na semana atual e na anterior', () => {
  prepararPlanoAtivo();
  for (const semana of [0, -1]) {
    mostrarSemana(semana);
    const page = plansView();
    assert.equal(page.title, 'Treinos');
    assert.ok(page.body.length > 0, `a semana ${semana} deve ter conteúdo`);
  }
});
