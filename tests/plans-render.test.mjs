import test from 'node:test';
import assert from 'node:assert/strict';

// DOM mínimo para executar a montagem da tela de Treinos sem abrir uma janela.
class FakeNode {
  constructor(tag = '#node') {
    this.tagName = tag;
    this.children = [];
    this.attrs = {};
    this.dataset = {};
    this.classList = { add() {}, remove() {}, toggle() {} };
    this.style = {};
  }
  appendChild(child) { this.children.push(child); return child; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(k, fn) { this['on' + k] = fn; }
  get textContent() { return (this._text || '') + this.children.map((x) => x.textContent || '').join(''); }
  set textContent(v) { this._text = String(v); }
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

const { plansView, mostrarSemana, textoCorridaForaDoPlano } = await import('../www/js/views/plans.js');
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

test('semana anterior oferece adicionar atividade feita na janela retroativa de 14 dias', () => {
  prepararPlanoAtivo();
  mostrarSemana(-1);
  const page = plansView();
  const walk = (node) => [node, ...(node.children || []).flatMap(walk)];
  assert.ok(walk({ children: page.body }).some((x) => x.textContent === 'Adicionar atividade feita'));
  mostrarSemana(-3);
  const antiga = plansView();
  assert.equal(walk({ children: antiga.body }).some((x) => x.textContent === 'Adicionar atividade feita'), false, 'fora dos 14 dias não aparece ação retroativa');
});

test('o card distingue corrida de caminhada fora do plano', () => {
  assert.equal(textoCorridaForaDoPlano({ tipo: 'caminhada' }), 'Caminhada fora do plano');
  assert.equal(textoCorridaForaDoPlano({ tipo: 'leve' }), 'Corrida fora do plano');
  assert.equal(textoCorridaForaDoPlano({ tipo: 'caminhada', local: 'esteira' }), 'Caminhada na esteira');
});

test('treino concluído na aba Treinos oferece Ver treino, com edição dentro do registro', () => {
  prepararPlanoAtivo();
  mostrarSemana(0);
  const hoje = new Date();
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12).toISOString();
  state.sessions = [{ id: 'sessao-hoje', planId: 'plano-teste', diaId: 'dia-teste', nome: 'Treino A', inicio, fim: inicio, itens: [] }];
  const page = plansView();
  const walk = (node) => [node, ...(node.children || []).flatMap(walk)];
  const botoes = walk({ children: page.body }).filter((x) => x.tagName === 'button').map((x) => x.textContent.trim());
  const treino = walk({ children: page.body }).find((x) => x.attrs?.['data-treino'] === 'dia-teste');
  assert.ok(botoes.includes('Ver treino'));
  assert.equal(botoes.includes('Editar feito'), false, 'não há um botão de edição duplicado fora do card');
  assert.ok(treino && walk(treino).some((x) => x.textContent.trim() === 'Feito'), 'o treino de musculação concluído exibe seu próprio selo');
});
