const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname);
const mime = { '.html':'text/html; charset=utf-8', '.glb':'model/gltf-binary', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png' };
const server = http.createServer((req,res)=>{
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  if (pathname === '/') pathname = '/index.html';
  const target = path.resolve(root, '.' + pathname);
  if (!target.startsWith(root + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  fs.stat(target,(statError,stat)=>{
    if(statError || !stat.isFile()){res.writeHead(404).end('Not found');return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(target).toLowerCase()] || 'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-store'});
    fs.createReadStream(target).pipe(res);
  });
});
server.listen(0,'127.0.0.1',()=>{
  const url = `http://127.0.0.1:${server.address().port}/`;
  console.log(`Puro Pão disponível em ${url}. Feche esta janela para encerrar.`);
  if(process.platform === 'win32' && !process.argv.includes('--no-open')) spawn('cmd.exe',['/c','start','Puro Pão',url],{stdio:'ignore',windowsHide:true}).unref();
});