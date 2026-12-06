'use strict';
// Verificações dos arquivos do site: metadados, dados estruturados, títulos, sitemap, robots,
// llms.txt, páginas de confiança e configuração do vercel.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, read, visibleText, headings, meta, link, jsonLd, pngSize } = require('./helpers.cjs');
const { PAGES, SITE_URL, PATH_GATE, ACCEPT_GATE } = require('../lib/pages.cjs');

const pageFiles = Object.values(PAGES); // index, about, contact, privacy
const trust = ['about', 'contact', 'privacy'];

// ---------- Homepage ----------
test('homepage: html lang, canonical, og:image, og:type e descrição', () => {
  const html = read('index.html');
  assert.match(html, /<html lang="pt-BR">/);
  assert.deepEqual(link(html, 'canonical'), [`<link rel="canonical" href="${SITE_URL}/">`]);
  assert.equal(meta(html, 'og:type'), 'website');
  assert.equal(meta(html, 'og:image'), `${SITE_URL}/assets/og-image.png`);
  assert.equal(meta(html, 'og:url'), `${SITE_URL}/`);
  assert.ok(meta(html, 'description').length >= 50);
  assert.ok(meta(html, 'keywords').includes('padaria'));
  assert.match(link(html, 'alternate').join(''), /type="text\/markdown" href="\/index\.md"/);
});

test('homepage: a imagem og:image existe, é PNG 1200x630', () => {
  assert.deepEqual(pngSize('assets/og-image.png'), { ok: true, width: 1200, height: 630 });
});

test('homepage: texto significativo no HTML bruto (>= 500 caracteres)', () => {
  assert.ok(visibleText(read('index.html')).length >= 500);
});

for (const name of [...pageFiles, '404']) {
  test(`${name}.html: um H1 e hierarquia de títulos sem saltos`, () => {
    const hs = headings(read(`${name}.html`));
    assert.equal(hs.filter((h) => h.level === 1).length, 1, 'exatamente um H1');
    assert.equal(hs[0].level, 1, 'o primeiro título é o H1');
    for (let i = 1; i < hs.length; i++) {
      assert.ok(hs[i].level <= hs[i - 1].level + 1, `salto de H${hs[i - 1].level} para H${hs[i].level} em "${hs[i].text}"`);
    }
  });
}

test('homepage: rodapé liga às páginas de confiança', () => {
  const html = read('index.html');
  for (const p of ['/about', '/contact', '/privacy']) assert.ok(html.includes(`href="${p}"`), p);
});

// ---------- JSON-LD ----------
test('homepage: JSON-LD de LocalBusiness com contato e endereço completos', () => {
  const [biz] = jsonLd(read('index.html'));
  const types = [].concat(biz['@type']);
  assert.ok(types.includes('LocalBusiness') && types.includes('Organization'));
  assert.equal(biz.name, 'Puro Pão');
  assert.equal(biz.url, `${SITE_URL}/`);
  assert.equal(biz['@id'], `${SITE_URL}/#bakery`);
  assert.equal(biz.address['@type'], 'PostalAddress');
  for (const k of ['streetAddress', 'addressLocality', 'addressRegion', 'postalCode', 'addressCountry']) assert.ok(biz.address[k], k);
  assert.equal(biz.contactPoint['@type'], 'ContactPoint');
  assert.ok(biz.contactPoint.telephone && biz.contactPoint.contactType);
  assert.ok(biz.keywords.includes('padaria') && biz.knowsAbout.includes('pães'));
  assert.ok(biz.openingHoursSpecification.length === 3);
  assert.ok(biz.hasOfferCatalog.itemListElement.length >= 4);
});

test('homepage: JSON-LD não inventa e-mail, coordenadas nem avaliação', () => {
  const raw = JSON.stringify(jsonLd(read('index.html')));
  assert.doesNotMatch(raw, /"email"|"geo"|aggregateRating/);
});

for (const name of trust) {
  test(`${name}.html: JSON-LD aponta para a padaria`, () => {
    const [ld] = jsonLd(read(`${name}.html`));
    assert.equal(ld.url, `${SITE_URL}/${name}`);
    assert.equal(ld.about['@id'], `${SITE_URL}/#bakery`);
  });
}

// ---------- Páginas de confiança ----------
for (const name of trust) {
  test(`${name}.html: conteúdo real (>= 500 caracteres) e metadados`, () => {
    const html = read(`${name}.html`);
    assert.ok(visibleText(html).length >= 500, `${name}: ${visibleText(html).length}`);
    assert.match(html, /<html lang="pt-BR">/);
    assert.deepEqual(link(html, 'canonical'), [`<link rel="canonical" href="${SITE_URL}/${name}">`]);
    assert.equal(meta(html, 'og:image'), `${SITE_URL}/assets/og-image.png`);
    assert.equal(meta(html, 'og:type'), 'website');
    assert.ok(meta(html, 'description').length >= 50);
    assert.doesNotMatch(html, /<script\b(?![^>]*ld\+json)/i, 'sem JavaScript');
  });
}

test('404.html não é indexável', () => {
  assert.equal(meta(read('404.html'), 'robots'), 'noindex');
});

// ---------- Dados da padaria iguais em todo lugar ----------
test('telefone, endereço, CEP e horários iguais no HTML, no Markdown e no JSON-LD', () => {
  const html = visibleText(read('index.html'));
  const md = read('index.md');
  const contact = read('contact.md');
  const [biz] = jsonLd(read('index.html'));
  for (const text of [html, md, contact]) {
    assert.ok(text.includes('(84) 98622-4535'));
    assert.ok(text.includes('R. Genival Barbosa de Souza, 207'));
    assert.ok(text.includes('59218-000'));
    assert.ok(text.includes('05:30–10:00'));
    assert.ok(text.includes('14:00–19:00'));
  }
  assert.equal(biz.telephone.replace(/\D/g, ''), '5584986224535');
  assert.equal(biz.address.postalCode, '59218-000');
  assert.ok(read('index.html').includes('href="tel:+5584986224535"'));
});

// ---------- Markdown ----------
for (const name of [...pageFiles, '404']) {
  test(`${name}.md: começa com um título H1 e tem conteúdo`, () => {
    const md = read(`${name}.md`);
    assert.match(md, /^# \S/);
    assert.ok(md.length > 100);
  });
}

test('404.md explica o erro (>= 20 caracteres) e aponta para llms.txt e sitemap', () => {
  const md = read('404.md');
  assert.ok(md.replace(/\s+/g, ' ').length >= 20);
  assert.ok(md.includes(`${SITE_URL}/llms.txt`) && md.includes(`${SITE_URL}/sitemap.xml`));
});

// ---------- Sitemap ----------
test('sitemap.xml segue o protocolo sitemaps.org', () => {
  const xml = read('sitemap.xml');
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const urls = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)];
  assert.equal(urls.length, (xml.match(/<url>/g) || []).length, 'todo <url> tem loc e lastmod');
  assert.equal(urls.length, Object.keys(PAGES).length, 'uma entrada por página');
  for (const [, loc, lastmod] of urls) {
    assert.ok(loc.startsWith(SITE_URL), loc);
    assert.ok(loc.length <= 2048);
    assert.match(lastmod, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(lastmod)));
  }
  assert.deepEqual(urls.map((u) => u[1].replace(SITE_URL, '') || '/').sort(), Object.keys(PAGES).sort());
  assert.ok(Buffer.byteLength(xml) < 50 * 1024 * 1024);
});

test('robots.txt libera o site e aponta para o sitemap', () => {
  const robots = read('robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, new RegExp(`^Sitemap: ${SITE_URL}/sitemap\\.xml$`, 'm'));
});

// ---------- llms.txt ----------
test('llms.txt segue llmstxt.org e traz orientação de quando usar', () => {
  const lines = read('llms.txt').split('\n');
  assert.match(lines[0], /^# \S/, 'H1 na primeira linha');
  const quote = lines.findIndex((l) => l.startsWith('> '));
  assert.ok(quote > 0 && quote <= 2, 'resumo em citação logo após o H1');
  const firstH2 = lines.findIndex((l) => l.startsWith('## '));
  const intro = lines.slice(quote + 1, firstH2).join('\n');
  assert.ok(!/^#{1,6} /m.test(intro), 'introdução sem títulos');
  assert.match(intro, /when to use this site/i);
  assert.match(read('llms.txt'), /^## When to use each page$/m);
  const items = lines.filter((l) => l.startsWith('- '));
  assert.ok(items.length >= 6);
  for (const item of items) assert.match(item, /^- \[[^\]]+\]\(https?:\/\/[^)\s]+\)(: .+)?$/, item);
  const when = lines.slice(lines.indexOf('## When to use each page') + 1).join('\n').split('## ')[0];
  assert.ok(/use (for|to|when)/i.test(when));
});

test('llms.txt: links do próprio site existem', () => {
  const links = [...read('llms.txt').matchAll(/\]\((https:\/\/puro-pao\.vercel\.app[^)]*)\)/g)].map((m) => m[1]);
  assert.ok(links.length >= 6);
  for (const url of links) {
    const p = new URL(url).pathname;
    const clean = p === '/' ? 'index.html' : p.startsWith('/') && path.extname(p) ? p.slice(1) : `${p.slice(1)}.html`;
    assert.ok(fs.existsSync(path.join(ROOT, clean)), `${url} -> ${clean}`);
  }
});

// ---------- vercel.json ----------
const vercel = JSON.parse(read('vercel.json'));

test('vercel.json: negociação por "routes" (avaliada antes dos arquivos estáticos)', () => {
  assert.equal(vercel.routes.length, 1);
  const [route] = vercel.routes;
  assert.equal(route.src, PATH_GATE);
  assert.equal(route.has[0].type, 'header');
  assert.equal(route.has[0].key, 'accept');
  assert.equal(route.has[0].value, ACCEPT_GATE);
  assert.deepEqual(route.methods, ['GET', 'HEAD']);
  assert.equal(route.dest, '/api/negotiate?p=$1');
  assert.ok(fs.existsSync(path.join(ROOT, 'api/negotiate.js')));
  assert.equal(vercel.cleanUrls, true);
  assert.equal(vercel.trailingSlash, false);
});

test('vercel.json: só caminhos de página com Accept citando Markdown vão para a função', () => {
  const src = new RegExp(vercel.routes[0].src);
  const accept = new RegExp('^' + vercel.routes[0].has[0].value + '$');
  const gated = (p, a) => src.test(p) && accept.test(a);
  const md = 'text/markdown, text/html;q=0.9, */*;q=0.8';
  for (const p of ['/', '/about', '/contact', '/privacy', '/about/', '/__ora-404-probe-alijteyv', '/qualquer/coisa']) assert.ok(gated(p, md), p);
  assert.equal(src.exec('/about')[1], 'about');
  assert.equal(src.exec('/')[1], '');
  for (const p of ['/index.md', '/llms.txt', '/sitemap.xml', '/robots.txt', '/assets/og-image.png', '/assets/models/bread.glb', '/api/negotiate', '/api', '/_vercel/insights/script.js', '/.well-known/x']) {
    assert.ok(!gated(p, md), p);
  }
  for (const a of ['text/html', '*/*', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', '']) assert.ok(!gated('/', a), a);
  assert.ok(gated('/', 'TEXT/Markdown'));
});

test('vercel.json: a função inclui os HTML e Markdown que ela lê', () => {
  const pattern = vercel.functions['api/negotiate.js'].includeFiles;
  assert.equal(pattern, '*.{html,md}');
  for (const f of [...pageFiles.flatMap((n) => [`${n}.html`, `${n}.md`]), '404.html', '404.md']) {
    assert.ok(/\.(html|md)$/.test(f) && !f.includes('/'), f);
    assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  }
});

test('vercel.json: Vary: Accept e Link para o Markdown em cada página HTML; .md com tipo correto', () => {
  const by = Object.fromEntries(vercel.headers.map((h) => [h.source, Object.fromEntries(h.headers.map((x) => [x.key, x.value]))]));
  for (const [route, name] of Object.entries({ '/': 'index', '/about': 'about', '/contact': 'contact', '/privacy': 'privacy' })) {
    assert.equal(by[route].Vary, 'Accept', route);
    assert.equal(by[route].Link, `</${name}.md>; rel="alternate"; type="text/markdown"`, route);
  }
  assert.equal(by['/(.*)\\.md']['Content-Type'], 'text/markdown; charset=utf-8');
});

test('todo arquivo .html de página está em PAGES (ou é o 404) e tem versão .md', () => {
  const htmls = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')).map((f) => f.replace(/\.html$/, ''));
  for (const n of htmls) {
    if (n === '404') continue;
    assert.ok(pageFiles.includes(n), `${n}.html não está em lib/pages.cjs`);
    assert.ok(fs.existsSync(path.join(ROOT, `${n}.md`)), `${n}.md ausente`);
  }
});

// ---------- Modelos 3D ----------
test('modelos 3D: cada .glb citado no index.html existe em assets/models/ ou na raiz', () => {
  const html = read('index.html');
  const files = [...html.matchAll(/loadAndPlace\('([^']+\.glb)'/g)].map((m) => m[1]);
  assert.equal(files.length, 3);
  const dirs = ['assets/models', ''];
  for (const f of files) {
    const found = dirs.some((d) => fs.existsSync(path.join(ROOT, d, f)));
    assert.ok(found, `${f} não está em assets/models/ nem na raiz`);
  }
});

// ---------- Comportamento existente preservado ----------
test('homepage: cena 3D e carregamento dos modelos permanecem intactos', () => {
  const html = read('index.html');
  for (const needle of ["loadAndPlace('bread.glb'", "loadAndPlace('rmit_wheat_spin.glb'", "loadAndPlace('flour_aridll.glb'", "const modelDirs=['assets/models/','']", 'loadModelFile(file)', 'id="cv"', 'id="status"', 'WhatsApp']) {
    assert.ok(html.includes(needle), needle);
  }
});
