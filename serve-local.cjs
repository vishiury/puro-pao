const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { respond, pageFor, cleanPath, PAGES, PATH_GATE, ACCEPT_GATE } = require('./lib/pages.cjs');

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const pathGate = new RegExp(PATH_GATE);
const acceptGate = new RegExp('^' + ACCEPT_GATE + '$');

/*
 * Servidor local para visualizar o site. Reproduz o que o vercel.json faz na Vercel:
 *   - URLs limpas (/about em vez de /about.html) e sem barra final;
 *   - requisições que pedem text/markdown passam pela mesma lógica de negociação
 *     (lib/pages.cjs) que a função api/negotiate.js usa;
 *   - caminhos inexistentes devolvem 404.
 */
function createServer(root) {
  const readText = (file) => fs.readFileSync(path.join(root, file), 'utf8');

  function send(res, req, out) {
    const body = Buffer.from(out.body);
    res.writeHead(out.status, { ...out.headers, 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  }

  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD', 'X-Content-Type-Options': 'nosniff' }).end('Method Not Allowed');
      return;
    }
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end('Bad request'); return; }
    if (pathname.includes('\0') || pathname.length > 512) { res.writeHead(400).end('Bad request'); return; }

    const redirect = (to) => { res.writeHead(308, { Location: to }).end(); };

    // cleanUrls: /about.html -> /about, /index.html -> /
    const htmlMatch = /^\/([^/]+)\.html$/.exec(pathname);
    if (htmlMatch && Object.values(PAGES).includes(htmlMatch[1])) {
      redirect(cleanPath(htmlMatch[1])); return;
    }
    // trailingSlash: false
    if (pathname.length > 1 && pathname.endsWith('/')) { redirect(pathname.replace(/\/+$/, '')); return; }

    const wantsGate = (req.method === 'GET' || req.method === 'HEAD')
      && pathGate.test(pathname) && acceptGate.test(req.headers.accept || '');
    if (wantsGate) {
      send(res, req, respond({ pathname, accept: req.headers.accept, readText }));
      return;
    }

    const page = pageFor(pathname);
    const target = path.resolve(root, '.' + (page ? '/' + page + '.html' : pathname));
    if (!target.startsWith(root + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
    fs.stat(target, (statError, stat) => {
      if (statError || !stat.isFile()) {
        // Mesmo 404 que a Vercel mostra para quem não pede Markdown.
        let body = 'Not found';
        let type = 'text/plain; charset=utf-8';
        try { body = readText('404.html'); type = mime['.html']; } catch { /* sem 404.html */ }
        res.writeHead(404, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body), 'Vary': 'Accept' });
        res.end(req.method === 'HEAD' ? undefined : body);
        return;
      }
      res.writeHead(200, {
        'Content-Type': mime[path.extname(target).toLowerCase()] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': 'no-store',
        'Vary': 'Accept',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(target).pipe(res);
    });
  });
}

module.exports = { createServer };

if (require.main === module) {
  const server = createServer(path.resolve(__dirname));
  server.listen(0, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${server.address().port}/`;
    console.log(`Puro Pão disponível em ${url}. Feche esta janela para encerrar.`);
    if (process.platform === 'win32' && !process.argv.includes('--no-open')) spawn('cmd.exe', ['/c', 'start', 'Puro Pão', url], { stdio: 'ignore', windowsHide: true }).unref();
  });
}
