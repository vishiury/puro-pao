'use strict';
/*
 * Função da Vercel que entrega HTML ou Markdown conforme o cabeçalho Accept.
 *
 * Só recebe requisições que o vercel.json encaminha (as que citam text/markdown
 * no Accept). Quem abre o site no navegador continua recebendo os arquivos
 * estáticos direto da CDN, sem passar por aqui.
 */
const fs = require('node:fs');
const path = require('node:path');
const { respond } = require('../lib/pages.cjs');

const ROOT = path.join(__dirname, '..');

function readText(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

function requestedPath(req) {
  let p = req.query && req.query.p;
  if (Array.isArray(p)) p = p[0];
  if (p === undefined) {
    p = new URL(req.url || '/', 'http://localhost').searchParams.get('p');
  }
  return '/' + String(p || '').replace(/^\/+/, '').slice(0, 512);
}

module.exports = function handler(req, res) {
  let out;
  try {
    out = respond({ pathname: requestedPath(req), accept: req.headers && typeof req.headers.accept === 'string' ? req.headers.accept.slice(0, 2048) : undefined, readText });
  } catch (error) {
    console.error('negotiate failed', error);
    out = {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      body: 'Internal error\n',
    };
  }
  res.statusCode = out.status;
  for (const [name, value] of Object.entries(out.headers)) res.setHeader(name, value);
  res.setHeader('Content-Length', Buffer.byteLength(out.body));
  res.end(req.method === 'HEAD' ? undefined : out.body);
};
