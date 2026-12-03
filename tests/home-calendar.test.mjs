import test from 'node:test';
import assert from 'node:assert/strict';

class FakeNode {
  constructor(tag = '#node') { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.dataset = {}; this.classList = { add() {}, remove() {}, toggle() {} }; this.style = {}; this.value = ''; this.hidden = false; }
  appendChild(x) { this.children.push(x); return x; }
  append(...xs) { xs.forEach((x) => this.appendChild(x)); }
  replaceChildren(...xs) { this.children = []; this.append(...xs); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(k, fn) { this.listeners[k] = fn; }
  get textContent() { return (this._text || '') + this.children.map((x) => x.textContent || '').join(''); }
  set textContent(v) { this._text = String(v); }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  scrollIntoView() {}
}

globalThis.Node = FakeNode;
globalThis.document = { visibilityState: 'visible', body: new FakeNode('body'), addEventListener() {}, createElement: (t) => new FakeNode(t), createElementNS: (_n, t) => new FakeNode(t), createTextNode: (t) => Object.assign(new FakeNode('#text'), { textContent: String(t) }), querySelector: () => null, getElementById: () => null };
globalThis.location = { hash: '#/', replace() {} };
globalThis.window = { addEventListener() {}, location: globalThis.location, matchMedia: () => ({ matches: false }), requestAnimationFrame: (fn) => fn() };
globalThis.history = { back() {} };
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node' }, configurable: true });

const { homeView } = await import('../www/js/views/home.js');

test('início renderiza calendário mensal e atalhos saem da tela principal', () => {
  const page = homeView();
  const all = (n) => [n, ...(n.children || []).flatMap(all)];
  const nodes = all({ children: page.body });
  assert.ok(nodes.some((n) => n.attrs?.id === 'calendario-mensal'));
  const voltar = nodes.find((n) => n.attrs?.['aria-label'] === 'Mês anterior');
  assert.ok(voltar, 'calendário tem controle acessível para voltar um mês');
  assert.equal(voltar.children[0].children[0].attrs.d, 'M19 12H5', 'controle mostra seta para a esquerda, não ícone de informação');
  assert.equal(nodes.some((n) => (n.textContent || '').trim() === 'Atalhos'), false);
});
