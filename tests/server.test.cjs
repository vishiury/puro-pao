'use strict';
// Testes HTTP contra o servidor local, que usa as mesmas regras do vercel.json.
// Repetem os comandos curl da auditoria (Accept: text/markdown em "/" e em um caminho inexistente).
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { ROOT, read, pngSize } = require('./helpers.cjs');
const { createServer } = require('../serve-local.cjs');

let server; let base;
test.before(async () => {
  server = createServer(ROOT);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => new Promise((r) => server.close(r)));

const get = (p, accept, init = {}) =>
  fetch(base + p, { redirect: 'manual', ...init, headers: accept === undefined ? {} : { Accept: accept } });

test('/ com Accept: text/markdown devolve Markdown com Vary: Accept', async () => {
  const res = await get('/', 'text/markdown');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/markdown/);
  assert.match(res.headers.get('vary'), /\bAccept\b/i);
  const body = await res.text();
  assert.equal(body, read('index.md'));
  assert.ok(body.trim().length > 0);
});

test('/ com Accept realista de agente devolve Markdown', async () => {
  const res = await get('/', 'text/markdown, text/html;q=0.9, */*;q=0.8');
  assert.match(res.headers.get('content-type'), /^text\/markdown/);
});

test('/ com Accept: text/html continua devolvendo HTML', async () => {
  const res = await get('/', 'text/html');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/html/);
  assert.equal(await res.text(), read('index.html'));
});

test('/ sem Accept específico (curl padrão, navegador) devolve HTML', async () => {
  for (const accept of ['*/*', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', undefined]) {
    const res = await get('/', accept);
    assert.match(res.headers.get('content-type'), /^text\/html/, String(accept));
  }
});

test('cliente que prefere HTML a Markdown recebe HTML', async () => {
  const res = await get('/', 'text/html, text/markdown;q=0.5');
  assert.match(res.headers.get('content-type'), /^text\/html/);
  assert.match(res.headers.get('vary'), /Accept/i);
});

for (const [p, file] of [['/about', 'about'], ['/contact', 'contact'], ['/privacy', 'privacy']]) {
  test(`${p}: HTML por padrão e Markdown sob negociação`, async () => {
    const html = await get(p, 'text/html');
    assert.equal(html.status, 200);
    assert.equal(await html.text(), read(`${file}.html`));
    const md = await get(p, 'text/markdown');
    assert.equal(md.status, 200);
    assert.match(md.headers.get('content-type'), /^text\/markdown/);
    assert.equal(await md.text(), read(`${file}.md`));
  });
}

test('404: caminho inexistente com Accept: text/markdown mantém status 404 e traz corpo em Markdown', async () => {
  const res = await get('/__ora-404-probe-alijteyv', 'text/markdown');
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /^text\/markdown/);
  const body = await res.text();
  assert.ok(body.length >= 20);
  assert.match(body, /\]\(https:\/\/puro-pao\.vercel\.app\/(llms\.txt|sitemap\.xml)\)/);
});

test('404: navegador recebe a página 404 em HTML', async () => {
  const res = await get('/__ora-404-probe-alijteyv', 'text/html');
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /^text\/html/);
  assert.match(await res.text(), /Página não/);
});

test('404: arquivo inexistente com extensão também é 404', async () => {
  const res = await get('/nada.png', 'image/png');
  assert.equal(res.status, 404);
});

test('URLs com .html e barra final redirecionam para o endereço limpo', async () => {
  for (const [from, to] of [['/about.html', '/about'], ['/index.html', '/'], ['/contact/', '/contact']]) {
    const res = await get(from, 'text/html');
    assert.equal(res.status, 308, from);
    assert.equal(res.headers.get('location'), to);
  }
});

test('arquivos .md são servidos como text/markdown', async () => {
  const res = await get('/index.md', '*/*');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/markdown/);
});

test('arquivos de descoberta têm o tipo certo', async () => {
  const types = { '/sitemap.xml': /^application\/xml/, '/robots.txt': /^text\/plain/, '/llms.txt': /^text\/plain/, '/assets/pages.css': /^text\/css/ };
  for (const [p, re] of Object.entries(types)) {
    const res = await get(p, '*/*');
    assert.equal(res.status, 200, p);
    assert.match(res.headers.get('content-type'), re, p);
  }
});

test('imagem Open Graph é servida inteira', async () => {
  const res = await get('/assets/og-image.png', 'image/*');
  assert.equal(res.headers.get('content-type'), 'image/png');
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf.length, require('node:fs').statSync(require('node:path').join(ROOT, 'assets/og-image.png')).size);
  assert.deepEqual(pngSize('assets/og-image.png'), { ok: true, width: 1200, height: 630 });
});

test('HEAD em / com Markdown não envia corpo', async () => {
  const res = await get('/', 'text/markdown', { method: 'HEAD' });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), '');
  assert.equal(Number(res.headers.get('content-length')), Buffer.byteLength(read('index.md')));
});

test('não sai da pasta do projeto', async () => {
  const status = await new Promise((resolve) => {
    http.get({ host: '127.0.0.1', port: server.address().port, path: '/..%2fpackage.json' }, (r) => { r.resume(); resolve(r.statusCode); });
  });
  assert.equal(status, 403);
});
