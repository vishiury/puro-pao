'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, read } = require('./helpers.cjs');

test('order.js: preserva número do WhatsApp, 10 produtos e imagens existentes', () => {
  const js = read('assets/order.js');
  assert.ok(js.includes("const WA = '5584986224535'"));
  for (const cat of ['Tudo', 'Pães', 'Bolos e doces', 'Salgados', 'Café da manhã']) {
    assert.ok(js.includes(cat), `categoria ausente: ${cat}`);
  }
  const imgs = [...js.matchAll(/img:\s*'(\/assets\/img\/[^']+)'/g)].map(m => m[1]);
  assert.equal(imgs.length, 10);
  for (const img of imgs) {
    assert.ok(fs.existsSync(path.join(ROOT, img.slice(1))), `imagem ausente: ${img}`);
  }
  assert.ok(js.includes('localStorage.getItem(\'pp-cart\')'));
  assert.ok(js.includes('localStorage.setItem(\'pp-cart\''));
  assert.ok(js.includes('RESUMO DO PEDIDO'));
  assert.ok(js.includes('RECEBIMENTO'));
  assert.ok(!js.includes('location.href = url'), 'não deve redirecionar automaticamente sem revisão');
});

test('order.css: aplica proporção 4:5, scroll-linked --hp, responsividade e prefers-reduced-motion', () => {
  const css = read('assets/order.css');
  assert.ok(css.includes('aspect-ratio:4 / 5'));
  assert.ok(css.includes('--hp'));
  assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'));
  assert.ok(css.includes('.nav-toggle'));
  assert.ok(css.includes('.nav-cart'));
});

test('index.html: contém novo header, hero animado de pedidos e revisão manual do WhatsApp', () => {
  const html = read('index.html');
  for (const id of ['id="navCart"', 'id="navToggle"', 'id="clearBusca"', 'id="donePreview"', 'id="copyMsg"', 'id="doneBack"']) {
    assert.ok(html.includes(id), `elemento ausente: ${id}`);
  }
});

test('shadcn & TypeScript: estrutura /components/ui configurada com produtos reais da Puro Pão', () => {
  for (const file of [
    'tsconfig.json',
    'components.json',
    'tailwind.config.ts',
    'lib/utils.ts',
    'components/ui/aspect-ratio.tsx',
    'components/ui/badge.tsx',
    'components/ui/aspect-ratio-06.tsx',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), `arquivo ausente: ${file}`);
  }
  const card = read('components/ui/aspect-ratio-06.tsx');
  assert.ok(card.includes('Pão francês'));
  assert.ok(!card.toLowerCase().includes('headphones'));
});

test('segurança: cabeçalhos HTTP em vercel.json, escape XSS e proteção de protótipo em order.js', () => {
  const vercel = JSON.parse(read('vercel.json'));
  const sec = vercel.headers.find(h => h.source === '/(.*)');
  assert.ok(sec, 'regra global de segurança presente em vercel.json');
  const keys = new Set(sec.headers.map(x => x.key));
  for (const k of ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy', 'Strict-Transport-Security', 'Content-Security-Policy']) {
    assert.ok(keys.has(k), `cabeçalho ausente: ${k}`);
  }
  const js = read('assets/order.js');
  assert.ok(js.includes('Object.create(null)'));
  assert.ok(js.includes('cleanText('));
  assert.ok(js.includes('esc('));
});
