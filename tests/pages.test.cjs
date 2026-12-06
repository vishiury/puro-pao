'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { read, ROOT } = require('./helpers.cjs');
const { respond, pageFor, PAGES } = require('../lib/pages.cjs');
const handler = require('../api/negotiate.js');

const readText = (file) => read(file);

test('pageFor mapeia caminhos limpos e ignora a barra final', () => {
  assert.equal(pageFor('/'), 'index');
  assert.equal(pageFor('/about'), 'about');
  assert.equal(pageFor('/about/'), 'about');
  assert.equal(pageFor('/contact'), 'contact');
  assert.equal(pageFor('/privacy'), 'privacy');
  assert.equal(pageFor('/nada'), null);
  assert.equal(pageFor('/index'), null);
  assert.equal(pageFor('/constructor'), null, 'não pode vazar propriedades do protótipo');
});

test('cada página tem HTML e Markdown', () => {
  for (const name of Object.values(PAGES)) {
    assert.ok(read(`${name}.html`).length > 0, `${name}.html`);
    assert.ok(read(`${name}.md`).length > 0, `${name}.md`);
  }
});

for (const [pathname, name] of Object.entries(PAGES)) {
  test(`respond ${pathname}: Markdown quando pedido`, () => {
    const out = respond({ pathname, accept: 'text/markdown', readText });
    assert.equal(out.status, 200);
    assert.equal(out.headers['Content-Type'], 'text/markdown; charset=utf-8');
    assert.equal(out.headers.Vary, 'Accept');
    assert.equal(out.body, read(`${name}.md`));
    assert.match(out.headers.Link, /rel="canonical"/);
  });
  test(`respond ${pathname}: HTML quando o cliente prefere HTML`, () => {
    const out = respond({ pathname, accept: 'text/html, text/markdown;q=0.5', readText });
    assert.equal(out.status, 200);
    assert.equal(out.headers['Content-Type'], 'text/html; charset=utf-8');
    assert.equal(out.headers.Vary, 'Accept');
    assert.equal(out.body, read(`${name}.html`));
    assert.match(out.headers.Link, new RegExp(`</${name}\\.md>; rel="alternate"; type="text/markdown"`));
  });
}

test('respond: caminho inexistente mantém 404 e devolve Markdown com link útil', () => {
  const out = respond({ pathname: '/__ora-404-probe-alijteyv', accept: 'text/markdown', readText });
  assert.equal(out.status, 404);
  assert.equal(out.headers['Content-Type'], 'text/markdown; charset=utf-8');
  assert.equal(out.headers.Vary, 'Accept');
  assert.ok(out.body.length >= 20);
  assert.match(out.body, /https:\/\/puro-pao\.vercel\.app\/(llms\.txt|sitemap\.xml)/);
});

test('respond: caminho inexistente para quem prefere HTML devolve a página 404 em HTML', () => {
  const out = respond({ pathname: '/nada', accept: 'text/html, text/markdown;q=0.1', readText });
  assert.equal(out.status, 404);
  assert.equal(out.headers['Content-Type'], 'text/html; charset=utf-8');
  assert.equal(out.body, read('404.html'));
});

test('respond: 406 quando o cliente recusa HTML e Markdown', () => {
  const out = respond({ pathname: '/', accept: 'text/html;q=0, text/markdown;q=0', readText });
  assert.equal(out.status, 406);
  assert.equal(out.headers.Vary, 'Accept');
});

// --- função da Vercel (api/negotiate.js) ---
function call({ method = 'GET', query, url = '/api/negotiate', accept }) {
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.body = body; },
  };
  handler({ method, query, url, headers: accept === undefined ? {} : { accept } }, res);
  return res;
}

test('função: usa req.query.p (como a Vercel entrega) e responde Markdown', () => {
  const res = call({ query: { p: 'about' }, accept: 'text/markdown' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Type'], 'text/markdown; charset=utf-8');
  assert.equal(res.body, read('about.md'));
  assert.equal(res.headers['Content-Length'], Buffer.byteLength(read('about.md')));
});

test('função: p vazio é a página inicial', () => {
  const res = call({ query: { p: '' }, accept: 'text/markdown' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, read('index.md'));
});

test('função: sem req.query, lê p da URL', () => {
  const res = call({ url: '/api/negotiate?p=contact', accept: 'text/markdown' });
  assert.equal(res.body, read('contact.md'));
});

test('função: caminho desconhecido devolve 404 em Markdown', () => {
  const res = call({ query: { p: '__ora-404-probe-alijteyv' }, accept: 'text/markdown' });
  assert.equal(res.statusCode, 404);
  assert.equal(res.headers['Content-Type'], 'text/markdown; charset=utf-8');
  assert.ok(res.body.length >= 20);
});

test('função: HEAD não envia corpo, mas informa o tamanho', () => {
  const res = call({ method: 'HEAD', query: { p: '' }, accept: 'text/markdown' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, undefined);
  assert.equal(res.headers['Content-Length'], Buffer.byteLength(read('index.md')));
});

test('função: erro de leitura vira 500 sem vazar detalhes', () => {
  const fs = require('node:fs');
  const original = fs.readFileSync;
  fs.readFileSync = () => { throw new Error('segredo'); };
  const silence = console.error; console.error = () => {};
  try {
    const res = call({ query: { p: '' }, accept: 'text/markdown' });
    assert.equal(res.statusCode, 500);
    assert.doesNotMatch(res.body, /segredo/);
  } finally {
    fs.readFileSync = original; console.error = silence;
  }
});

test('ROOT aponta para a pasta do projeto', () => {
  assert.ok(require('node:fs').existsSync(require('node:path').join(ROOT, 'vercel.json')));
});
