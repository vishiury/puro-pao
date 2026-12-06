'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseAccept, negotiate } = require('../lib/negotiate.cjs');

test('parseAccept lê media ranges e valores q', () => {
  assert.deepEqual(parseAccept('text/markdown, text/html;q=0.9, */*;q=0.8'), [
    { type: 'text', subtype: 'markdown', q: 1 },
    { type: 'text', subtype: 'html', q: 0.9 },
    { type: '*', subtype: '*', q: 0.8 },
  ]);
});

test('parseAccept ignora lixo, limita q a 0..1 e aceita maiúsculas', () => {
  assert.deepEqual(parseAccept('nao-e-media-range, TEXT/Markdown ; Q=5, text/html;q=abc'), [
    { type: 'text', subtype: 'markdown', q: 1 },
    { type: 'text', subtype: 'html', q: 1 },
  ]);
  assert.deepEqual(parseAccept(undefined), []);
});

// [Accept, resultado esperado, motivo]
const cases = [
  ['text/markdown', 'markdown', 'pedido simples'],
  ['text/markdown, text/html;q=0.9, */*;q=0.8', 'markdown', 'cabeçalho realista de agente'],
  ['text/markdown;q=0.9, text/html;q=0.5', 'markdown', 'q de Markdown maior'],
  ['text/html;q=0.9, text/markdown;q=1.0', 'markdown', 'q de Markdown maior (ordem invertida)'],
  ['text/markdown, text/html', 'markdown', 'empate com Markdown explícito vai para Markdown'],
  ['text/html, text/markdown;q=0.5', 'html', 'cliente prefere HTML'],
  ['text/markdown;q=0.5, text/html', 'html', 'HTML com q maior'],
  ['text/markdown;q=0, text/html', 'html', 'recusa explícita de Markdown'],
  ['text/markdown;q=0, */*', 'html', 'recusa Markdown, curinga aceita HTML'],
  ['TEXT/MARKDOWN', 'markdown', 'tipos de mídia não diferenciam maiúsculas'],
  ['text/html;q=0, */*', 'markdown', 'recusa HTML, curinga aceita Markdown'],
  ['text/html;q=0, text/markdown;q=0', 'none', 'recusa os dois'],
  ['application/json', 'none', 'nenhum dos dois é aceito'],
  ['text/markdown;q=0', 'none', 'HTML não citado e Markdown recusado'],
  ['*/*', 'html', 'curinga sozinho não pede Markdown'],
  ['text/*', 'html', 'text/* sozinho não pede Markdown'],
  ['text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8', 'html', 'navegador'],
  [undefined, 'html', 'sem Accept'],
  ['', 'html', 'Accept vazio'],
  [',,;;', 'html', 'cabeçalho sem nenhuma media range'],
];

for (const [accept, expected, why] of cases) {
  test(`negotiate(${JSON.stringify(accept)}) -> ${expected} (${why})`, () => {
    assert.equal(negotiate(accept), expected);
  });
}
