const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { PATH_GATE, ACCEPT_GATE } = require('../lib/pages.cjs');

const root = path.resolve(__dirname, '..');
let serverProcess;
let baseUrl;

function waitForServer(child) {
  return new Promise((resolve, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(new Error(`Servidor local não iniciou: ${output}`)), 5000);

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      output += chunk;
      const url = output.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
      if (url) {
        clearTimeout(timeout);
        resolve(url);
      }
    });
    child.once('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`Servidor local encerrou antes de iniciar (código ${code}). ${output}`));
    });
  });
}

function visibleText(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--([\s\S]*?)-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

async function getPage(url, accept = 'text/html') {
  return fetch(new URL(url, baseUrl), { headers: { accept } });
}

before(async () => {
  serverProcess = spawn(process.execPath, ['serve-local.cjs', '--no-open'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  baseUrl = await waitForServer(serverProcess);
});

after(() => {
  serverProcess?.kill();
});

test('homepage exposes meaningful, progressively enhanced HTML and complete metadata', async () => {
  const response = await getPage('/');
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/html\b/i);
  assert.match(response.headers.get('vary') || '', /\baccept\b/i);
  assert.ok(visibleText(html).length >= 500, 'homepage must expose at least 500 characters before JavaScript runs');
  assert.match(html, /<html\s+lang="pt-BR"/i);
  assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/puro-pao\.vercel\.app\/"/i);
  assert.match(html, /<meta\s+property="og:image"\s+content="https:\/\/puro-pao\.vercel\.app\/assets\/og-image\.png"/i);
  assert.match(html, /<meta\s+property="og:type"\s+content="website"/i);
  assert.match(html, /Padaria Artesanal/i);

  const headings = [...html.matchAll(/<h([1-6])\b/gi)].map((match) => Number(match[1]));
  assert.ok(headings.length > 0 && headings[0] === 1, 'homepage must start with an H1');
  for (let index = 1; index < headings.length; index += 1) {
    assert.ok(headings[index] <= headings[index - 1] + 1, `heading hierarchy skips from H${headings[index - 1]} to H${headings[index]}`);
  }

  assert.match(html, /\.rv\{opacity:1/, 'content must remain visible when scripts are disabled');
  assert.match(html, /\.js-enabled \.rv\{opacity:0/, 'reveal animation should be an enhancement for initialized WebGL');

  const schemaSource = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1];
  assert.ok(schemaSource, 'homepage must include JSON-LD');
  const schema = JSON.parse(schemaSource);
  const types = Array.isArray(schema['@type']) ? schema['@type'] : [schema['@type']];
  assert.ok(types.includes('Organization'));
  assert.ok(types.includes('Bakery'));
  assert.equal(schema.url, 'https://puro-pao.vercel.app/');
  assert.ok(schema.address && schema.address['@type'] === 'PostalAddress');
  assert.ok(schema.contactPoint && schema.contactPoint.telephone === '+5584986224535');
  assert.ok(schema.knowsAbout.includes('Padaria artesanal'));
});

test('homepage negotiates Markdown and keeps HTML for browser requests', async () => {
  const response = await getPage('/', 'text/markdown');
  const body = await response.text();

  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/markdown\b/i);
  assert.match(response.headers.get('vary') || '', /\baccept\b/i);
  assert.match(body, /^# Puro Pão/m);
  assert.ok(body.length > 500);
  assert.doesNotMatch(body, /<html\b/i);

  const htmlResponse = await getPage('/', 'text/html');
  assert.equal(htmlResponse.status, 200);
  assert.match(htmlResponse.headers.get('content-type'), /^text\/html\b/i);
});

test('missing paths retain 404 and return a linked Markdown error when requested', async () => {
  const response = await getPage('/__ora-404-probe-agent-readiness', 'text/markdown');
  const body = await response.text();

  assert.equal(response.status, 404);
  assert.match(response.headers.get('content-type'), /^text\/markdown\b/i);
  assert.match(response.headers.get('vary') || '', /\baccept\b/i);
  assert.ok(body.length >= 20);
  assert.match(body, /\[[^\]]+\]\(https:\/\/puro-pao\.vercel\.app\/(?:sitemap\.xml|llms\.txt|docs\/?)\)/i);

  const htmlResponse = await getPage('/__html-404-probe-agent-readiness', 'text/html');
  assert.equal(htmlResponse.status, 404);
  assert.match(htmlResponse.headers.get('content-type'), /^text\/html\b/i);
  assert.match(await htmlResponse.text(), /Página não encontrada/i);
});

test('About, Contact, and Privacy pages contain readable raw HTML', async () => {
  for (const [route, heading] of [['/about', 'Sobre'], ['/contact', 'Contato'], ['/privacy', 'Privacidade']]) {
    const response = await getPage(route);
    const html = await response.text();
    assert.equal(response.status, 200, `${route} should be published`);
    assert.match(response.headers.get('content-type'), /^text\/html\b/i);
    assert.match(html, new RegExp(`<h1\\b[^>]*>${heading}`, 'i'));
    assert.ok(visibleText(html).length >= 500, `${route} must contain at least 500 characters of readable content`);
  }
});

test('llms.txt follows the Markdown outline and gives specific agent usage guidance', async () => {
  const response = await getPage('/llms.txt', 'text/plain');
  const body = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/plain\b/i);
  assert.match(body, /^# Puro Pão/m);
  assert.match(body, /^> .+/m);
  assert.match(body, /^Base URL: https:\/\/puro-pao\.vercel\.app\/$/m);
  assert.match(body, /^## When to use this$/m);
  assert.match(body, /^## Pages$/m);
  assert.ok(body.indexOf('## When to use this') < body.indexOf('## Pages'));
  assert.match(body, /tel:\+5584986224535/);
});

test('sitemap.xml is a same-host XML sitemap with lastmod for every indexable page', async () => {
  const response = await getPage('/sitemap.xml', 'application/xml');
  const xml = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/(?:xml|xhtml\+xml)\b/i);
  assert.match(xml, /^<\?xml\s+version="1\.0"\s+encoding="UTF-8"\?>/i);
  assert.match(xml, /<urlset\s+xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);

  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
  assert.deepEqual(entries.map((entry) => entry.match(/<loc>([^<]+)<\/loc>/)?.[1]), [
    'https://puro-pao.vercel.app/',
    'https://puro-pao.vercel.app/about',
    'https://puro-pao.vercel.app/contact',
    'https://puro-pao.vercel.app/privacy',
  ]);
  for (const entry of entries) assert.match(entry, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
});

test('Vercel routing negotiates only Markdown requests and leaves the model assets in place', () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  assert.equal(config.cleanUrls, true);
  assert.equal(config.headers.find((rule) => rule.source === '/')?.headers.find((header) => header.key.toLowerCase() === 'vary')?.value, 'Accept');

  assert.equal(config.routes.length, 1);
  const [route] = config.routes;
  assert.equal(route.src, PATH_GATE);
  assert.deepEqual(route.methods, ['GET', 'HEAD']);
  assert.equal(route.has[0].key.toLowerCase(), 'accept');
  assert.equal(route.has[0].value, ACCEPT_GATE);
  assert.equal(route.dest, '/api/negotiate?p=$1');

  const src = new RegExp(route.src);
  const accept = new RegExp('^' + route.has[0].value + '$');
  const gated = (pagePath, acceptHeader) => src.test(pagePath) && accept.test(acceptHeader);
  const markdown = 'text/markdown, text/html;q=0.9, */*;q=0.8';
  for (const pagePath of ['/', '/about', '/contact', '/privacy']) assert.ok(gated(pagePath, markdown), pagePath);
  for (const asset of ['/index.md', '/assets/og-image.png', '/assets/models/bread.glb', '/api/negotiate', '/_vercel/insights/script.js']) {
    assert.ok(!gated(asset, markdown), asset);
  }
  assert.ok(!gated('/', 'text/html'));

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const model of ['bread.glb', 'rmit_wheat_spin.glb', 'flour_aridll.glb']) {
    assert.ok(fs.statSync(path.join(root, 'assets', 'models', model)).isFile(), `${model} must remain available`);
    assert.ok(html.includes(`'${model}'`), `Three.js loader must continue requesting ${model}`);
  }
  assert.match(html, /new THREE\.WebGLRenderer/);
  assert.match(html, /THREE\.LoopRepeat/);
});
