'use strict';
/*
 * Negociação de conteúdo entre HTML e Markdown a partir do cabeçalho Accept.
 * Segue o RFC 9110 §12.5.1 (media ranges, valores q, especificidade) e as
 * recomendações de https://acceptmarkdown.com:
 *   - os valores q são comparados (não basta procurar "text/markdown" no texto);
 *   - empate entre os dois tipos resolve para Markdown, mas só quando o cliente
 *     citou text/markdown de forma explícita; curingas sozinhos (*​/*, text/*)
 *     continuam recebendo HTML;
 *   - se o cliente recusa os dois tipos (q=0), o resultado é "none" (406).
 */

const MARKDOWN = 'text/markdown';
const HTML = 'text/html';

const RANGE = /^(?:\*\/\*|[a-z0-9!#$&^_.+-]+\/(?:\*|[a-z0-9!#$&^_.+-]+))$/;

/** Lê o Accept e devolve [{ type, subtype, q }]. Entradas inválidas são ignoradas. */
function parseAccept(header) {
  if (typeof header !== 'string') return [];
  const entries = [];
  for (const part of header.split(',')) {
    const [rangeRaw, ...params] = part.split(';');
    const range = rangeRaw.trim().toLowerCase();
    if (!RANGE.test(range)) continue;
    let q = 1;
    for (const param of params) {
      const m = /^\s*q\s*=\s*(.+?)\s*$/i.exec(param);
      if (!m) continue;
      const n = Number(m[1]);
      // q malformado é ignorado (vale 1), como fazem os servidores tolerantes.
      if (Number.isFinite(n)) q = Math.min(1, Math.max(0, n));
      break; // parâmetros depois de q são "accept-ext" e não importam aqui
    }
    const [type, subtype] = range.split('/');
    entries.push({ type, subtype, q });
  }
  return entries;
}

/** Qualidade que o cliente dá a um tipo: a regra mais específica vence. */
function qualityOf(entries, mediaType) {
  const [type, subtype] = mediaType.split('/');
  const pick = (pred) => {
    const found = entries.filter(pred);
    return found.length ? Math.max(...found.map((e) => e.q)) : null;
  };
  const exact = pick((e) => e.type === type && e.subtype === subtype);
  if (exact !== null) return { q: exact, explicit: true };
  const family = pick((e) => e.type === type && e.subtype === '*');
  if (family !== null) return { q: family, explicit: false };
  const any = pick((e) => e.type === '*' && e.subtype === '*');
  if (any !== null) return { q: any, explicit: false };
  return { q: 0, explicit: false };
}

/**
 * Decide a representação.
 * @returns {'markdown'|'html'|'none'}
 */
function negotiate(acceptHeader) {
  const entries = parseAccept(acceptHeader);
  // Sem Accept (ou sem nenhuma media range válida): qualquer tipo serve; entregamos HTML.
  if (entries.length === 0) return 'html';

  const md = qualityOf(entries, MARKDOWN);
  const html = qualityOf(entries, HTML);

  if (md.explicit && md.q > 0 && md.q >= html.q) return 'markdown';
  if (html.q > 0) return 'html';
  if (md.q > 0) return 'markdown'; // recusou HTML, mas um curinga aceita Markdown
  return 'none';
}

module.exports = { parseAccept, qualityOf, negotiate, MARKDOWN, HTML };
