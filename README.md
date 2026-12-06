# puro-pao
landing page da puro pão

## Rodar localmente
Abra `Abrir Puro Pão.bat` (precisa do Node.js) ou rode `npm start`. O servidor local imita a Vercel: `/about`, `/contact`, `/privacy` e a versão em Markdown (`Accept: text/markdown`).

## Testes
`npm test` (Node 18+, sem dependências).

## Prontidão para agentes
- `/index.md`, `/about.md`, `/contact.md`, `/privacy.md`: versão em Markdown de cada página. Também são entregues no mesmo endereço quando o pedido traz `Accept: text/markdown`.
- `vercel.json` + `api/negotiate.js` + `lib/`: negociação de conteúdo (valores q do RFC 9110, `Vary: Accept`, 404 com corpo em Markdown). Só pedidos que citam `text/markdown` passam pela função; o resto é servido como arquivo estático.
- `llms.txt`, `sitemap.xml`, `robots.txt`: descoberta. O endereço do site (`https://puro-pao.vercel.app`) aparece nesses arquivos, em `index.html`, nas páginas e em `lib/pages.cjs`. Se o domínio mudar, troque em todos e rode os testes.

## Ao editar conteúdo
Horário, telefone, endereço e cardápio existem em `index.html`, `index.md` e no JSON-LD do `<head>`. Altere os três juntos; `npm test` avisa se telefone, endereço ou horários ficarem diferentes.
Ao criar uma página nova: crie `nome.html` e `nome.md`, adicione em `PAGES` (`lib/pages.cjs`), em `sitemap.xml`, em `llms.txt` e em `headers` do `vercel.json`.

## Verificar depois do deploy
    curl -sS -L -i -H 'Accept: text/markdown' https://puro-pao.vercel.app/
    curl -sS -L -i -H 'Accept: text/html' https://puro-pao.vercel.app/
    curl -sS -L -i -H 'Accept: text/markdown' https://puro-pao.vercel.app/caminho-que-nao-existe
