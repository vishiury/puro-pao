'use strict';
/*
 * Resolve uma requisição (caminho + Accept) para uma resposta HTTP completa.
 * É o único lugar com a regra de negociação: a função da Vercel (api/negotiate.js)
 * e o servidor local (serve-local.cjs) chamam o mesmo código.
 */
const { negotiate } = require('./negotiate.cjs');

const SITE_URL = 'https://puro-pao.vercel.app';

/** Páginas com versão HTML e Markdown: caminho limpo -> nome do arquivo (sem extensão). */
const PAGES = { '/': 'index', '/about': 'about', '/contact': 'contact', '/privacy': 'privacy' };

const CACHE = 'public, max-age=0, must-revalidate';
const SEC = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin' };

/*
 * Porta de entrada da função: o vercel.json só encaminha para ela requisições que
 *   (1) são de um caminho sem extensão (páginas, não arquivos) fora de /api e /_vercel, e
 *   (2) citam text/markdown no Accept (sem diferenciar maiúsculas de minúsculas).
 * Quem não cita Markdown recebe os arquivos estáticos direto da CDN. O servidor local usa
 * as mesmas duas regras, e os testes conferem que o vercel.json tem exatamente estes textos.
 */
const PATH_GATE = '^/((?!api(?:/|$)|_vercel/)[^.]*)$';
const ACCEPT_GATE = '.*[Tt][Ee][Xx][Tt]/[Mm][Aa][Rr][Kk][Dd][Oo][Ww][Nn].*';

/** Normaliza o caminho (sem barra final, exceto a raiz) e devolve o nome da página ou null. */
function pageFor(pathname) {
  let p = pathname || '/';
  if (!p.startsWith('/')) p = '/' + p;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return Object.prototype.hasOwnProperty.call(PAGES, p) ? PAGES[p] : null;
}

function cleanPath(page) {
  return page === 'index' ? '/' : '/' + page;
}

function plain(status, body) {
  return {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', Vary: 'Accept', ...SEC, 'Cache-Control': CACHE },
    body,
  };
}

/**
 * @param {{ pathname: string, accept?: string, readText: (file: string) => string }} input
 * @returns {{ status: number, headers: Record<string,string>, body: string }}
 */
function respond({ pathname, accept, readText }) {
  const page = pageFor(pathname);
  const choice = negotiate(accept);

  if (choice === 'none') {
    return plain(406, 'Not Acceptable. Available representations: text/html, text/markdown.\n');
  }

  if (page === null) {
    // Caminho inexistente: o status continua 404 nas duas representações.
    if (choice === 'markdown') {
      return {
        status: 404,
        headers: { 'Content-Type': 'text/markdown; charset=utf-8', Vary: 'Accept', ...SEC, 'Cache-Control': CACHE },
        body: readText('404.md'),
      };
    }
    return {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8', Vary: 'Accept', ...SEC, 'Cache-Control': CACHE },
      body: readText('404.html'),
    };
  }

  if (choice === 'markdown') {
    return {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        Vary: 'Accept',
        Link: `<${SITE_URL}${cleanPath(page)}>; rel="canonical", <${cleanPath(page)}>; rel="alternate"; type="text/html"`,
        ...SEC, 'Cache-Control': CACHE,
      },
      body: readText(page + '.md'),
    };
  }

  return {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      Vary: 'Accept',
      Link: `</${page}.md>; rel="alternate"; type="text/markdown"`,
      ...SEC, 'Cache-Control': CACHE,
    },
    body: readText(page + '.html'),
  };
}

module.exports = { respond, pageFor, cleanPath, PAGES, SITE_URL, PATH_GATE, ACCEPT_GATE };
