import test from 'node:test';
import assert from 'node:assert/strict';

class FakeNode {
  constructor(tag = '#node') { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.dataset = {}; this.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } }; this.style = {}; this.value = ''; this.hidden = false; }
  appendChild(x) { this.children.push(x); return x; }
  append(...xs) { xs.forEach((x) => this.appendChild(x)); }
  replaceChildren(...xs) { this.children = []; this.append(...xs); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(k, fn) { this.listeners[k] = fn; }
  focus() {}
  get textContent() { return (this._text || '') + this.children.map((x) => x.textContent || '').join(''); }
  set textContent(v) { this._text = String(v); }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  scrollIntoView() {}
}

globalThis.Node = FakeNode;
globalThis.document = { visibilityState: 'visible', body: new FakeNode('body'), addEventListener() {}, removeEventListener() {}, createElement: (t) => new FakeNode(t), createElementNS: (_n, t) => new FakeNode(t), createTextNode: (t) => Object.assign(new FakeNode('#text'), { textContent: String(t) }), querySelector: () => null, getElementById: () => null };
globalThis.location = { hash: '#/', replace() {} };
globalThis.window = { addEventListener() {}, removeEventListener() {}, location: globalThis.location, matchMedia: () => ({ matches: false }), requestAnimationFrame: (fn) => fn() };
globalThis.history = { back() {} };
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node' }, configurable: true });

const { homeView, folhaDoNome } = await import('../www/js/views/home.js');
const { state } = await import('../www/js/store.js');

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

test('foto de perfil oferece zoom claro, ajustável e com avatar um pouco maior na tela inicial', () => {
  folhaDoNome();
  const all = (n) => [n, ...(n.children || []).flatMap(all)];
  const modal = all(document.body).find((n) => n.attrs?.['aria-label'] === 'Seu perfil');
  const nodes = all(modal);
  const zoom = nodes.find((n) => n.attrs?.['aria-label'] === 'Ajustar zoom da foto');
  const valor = nodes.find((n) => n.tagName === 'output');
  const aproximar = nodes.find((n) => n.attrs?.['aria-label'] === 'Aproximar foto');
  assert.ok(zoom, 'recorte inclui o controle de zoom');
  assert.equal(zoom.attrs.min, '100');
  assert.equal(zoom.attrs.max, '300');
  assert.equal(valor.textContent, '100%');
  aproximar.listeners.click();
  assert.equal(zoom.value, '110');
  assert.equal(valor.textContent, '110%');
  zoom.value = '200'; zoom.listeners.input();
  assert.equal(valor.textContent, '200%');

  const fotoAnterior = state.settings.fotoPerfil;
  const nomeAnterior = state.settings.nome;
  state.settings.fotoPerfil = 'data:image/jpeg;base64,AA==';
  state.settings.nome = 'Ana';
  const home = homeView();
  const avatar = all({ children: home.body }).find((n) => n.attrs?.['aria-label'] === 'Abrir seu perfil');
  assert.match(avatar.className, /com-foto/);
  assert.doesNotMatch(avatar.className, /nome-longo/, 'nome curto mantém o avatar maior');
  state.settings.nome = 'Verônica Cunha com um nome bastante comprido';
  const homeNomeLongo = homeView();
  const avatarNomeLongo = all({ children: homeNomeLongo.body }).find((n) => n.attrs?.['aria-label'] === 'Abrir seu perfil');
  assert.match(avatarNomeLongo.className, /nome-longo/, 'nome longo reduz um pouco o avatar para preservar o espaço do texto');
  state.settings.fotoPerfil = fotoAnterior;
  state.settings.nome = nomeAnterior;
});
