'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

/** Remove blocos que não são texto da página (script, style, svg, comentários). */
function stripNonContent(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, ' ');
}

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
}

/** Texto visível aproximado da página, com espaços normalizados. */
function visibleText(html) {
  return decodeEntities(stripNonContent(html).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

/** Títulos na ordem do documento: [{ level, text }]. */
function headings(html) {
  const out = [];
  const re = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  const body = stripNonContent(html);
  let m;
  while ((m = re.exec(body))) {
    out.push({ level: Number(m[1]), text: decodeEntities(m[2].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim() });
  }
  return out;
}

/** Conteúdo de <meta name|property="x" content="..."> */
function meta(html, key) {
  const re = new RegExp(`<meta\\s+(?:name|property)="${key.replace(/[:.]/g, '\\$&')}"\\s+content="([^"]*)"`, 'i');
  const m = re.exec(html);
  return m ? decodeEntities(m[1]) : null;
}

function link(html, rel) {
  const re = new RegExp(`<link\\s+rel="${rel}"[^>]*>`, 'ig');
  return html.match(re) || [];
}

function jsonLd(html) {
  const out = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) out.push(JSON.parse(m[1]));
  return out;
}

function pngSize(file) {
  const buf = fs.readFileSync(path.join(ROOT, file));
  const signature = buf.subarray(0, 8).toString('hex');
  return { ok: signature === '89504e470d0a1a0a', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

module.exports = { ROOT, read, visibleText, headings, meta, link, jsonLd, pngSize, stripNonContent };
