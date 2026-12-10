/* Pedido pelo site → WhatsApp da Puro Pão.
 * EDITE O CARDÁPIO AQUI: p = preço em reais (ex.: 0.8). Com p: null o site não mostra valor
 * e não calcula total; o pedido segue só com as quantidades. */
(() => {
const WA = '5584986224535';
const MENU = [
  { id: 'frances',  cat: 'paes',     n: 'Pão francês',    d: 'Casca crocante e miolo macio, assado ao longo do dia.', img: '/assets/img/pao-frances.jpg', alt: 'Cesta de pães variados da padaria', p: null },
  { id: 'doce',     cat: 'paes',     n: 'Pão doce',       d: 'Folhado e macio, perfeito para o café da tarde.',       img: '/assets/img/pao-doce.jpg', alt: 'Croissants dourados polvilhados com açúcar', p: null },
  { id: 'integral', cat: 'paes',     n: 'Pão integral',   d: 'De grãos selecionados, mais sabor e leveza.',           img: '/assets/img/integral.jpg', alt: 'Pão integral fatiado sobre tábua de madeira', p: null },
  { id: 'bolo',     cat: 'bolos',    n: 'Bolo inteiro',   d: 'Para a mesa toda e para as datas especiais.',           img: '/assets/img/bolo-inteiro.jpg', alt: 'Bolo inteiro de chocolate com cobertura', p: null },
  { id: 'fatia',    cat: 'bolos',    n: 'Fatia de bolo',  d: 'Um pedaço generoso para adoçar o dia.',                 img: '/assets/img/fatia-bolo.jpg', alt: 'Fatia de bolo com frutas vermelhas no prato', p: null },
  { id: 'brigadeiro', cat: 'bolos',  n: 'Brigadeiro',     d: 'Docinho de chocolate, como manda a tradição.',          img: '/assets/img/brigadeiro.jpg', alt: 'Brigadeiros de chocolate granulados', p: null },
  { id: 'coxinha',  cat: 'salgados', n: 'Coxinha',        d: 'Dourada e crocante, servida quentinha.',                img: '/assets/img/coxinha.jpg', alt: 'Coxinha dourada em forminha de papel', p: null },
  { id: 'assado',   cat: 'salgados', n: 'Salgado assado', d: 'Assado na hora, para um lanche rápido e leve.',         img: '/assets/img/salgado-assado.jpg', alt: 'Pães e salgados assados com sementes', p: null },
  { id: 'cafe',     cat: 'cafe',     n: 'Café coado',     d: 'Passado na hora, para acompanhar o pão quente.',        img: '/assets/img/cafe-coado.jpg', alt: 'Café coado sendo preparado em coador', p: null },
  { id: 'tapioca',  cat: 'cafe',     n: 'Tapioca',        d: 'Massa fina e macia, feita na hora da manhã.',           img: '/assets/img/tapioca.jpg', alt: 'Massa fina dobrada servida no prato', p: null },
];
const CATS = [['todos', 'Tudo'], ['paes', 'Pães'], ['bolos', 'Bolos e doces'], ['salgados', 'Salgados'], ['cafe', 'Café da manhã']];
const catLabel = Object.fromEntries(CATS);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const by = id => MENU.find(m => m.id === id);
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanText = (s, max = 160) => String(s ?? '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim().slice(0, max);

let cart = Object.create(null), mode = 'retirada', cat = 'todos', term = '';
try {
  const saved = JSON.parse(localStorage.getItem('pp-cart') || '{}');
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    for (const k of Object.keys(saved)) {
      if (by(k) && Number.isFinite(Number(saved[k])) && Number(saved[k]) > 0) {
        cart[k] = Math.min(99, Math.max(1, saved[k] | 0));
      }
    }
  }
} catch (e) {}
const save = () => { try { localStorage.setItem('pp-cart', JSON.stringify(cart)); } catch (e) {} };
const total = () => Object.values(cart).reduce((a, b) => a + b, 0);
const priced = () => Object.keys(cart).length > 0 && Object.keys(cart).every(k => by(k).p != null);
const sum = () => Object.entries(cart).reduce((a, [k, q]) => a + by(k).p * q, 0);

// ---------- Navegação mobile & scroll-spy ----------
const nav = $('#nav'), navToggle = $('#navToggle'), navLinks = $$('.nl a.c[href^="#"]');
if (navToggle && nav) {
  navToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('menu-open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', e => {
    if (e.target.closest('.nl a') && nav.classList.contains('menu-open')) {
      nav.classList.remove('menu-open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

// ---------- Hero animado & Scroll-linked ----------
const pedidoEl = $('#pedido');
if (pedidoEl) {
  if (reduce) {
    pedidoEl.classList.add('hero-in');
  } else {
    const heroIo = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        pedidoEl.classList.add('hero-in');
        heroIo.disconnect();
      }
    }, { threshold: 0.08 });
    heroIo.observe(pedidoEl);
  }
}

let rafScroll = 0;
function updateScrollEffects() {
  rafScroll = 0;
  if (pedidoEl && !reduce) {
    const rect = pedidoEl.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const progress = Math.max(0, Math.min(1, (vh * 0.45 - rect.top) / (vh * 0.75)));
    pedidoEl.style.setProperty('--hp', progress.toFixed(4));
  }
  const probeY = (window.innerHeight || 800) * 0.32;
  let activeId = '';
  for (const a of navLinks) {
    const target = $(a.getAttribute('href'));
    if (!target) continue;
    const r = target.getBoundingClientRect();
    if (r.top <= probeY && r.bottom > probeY) { activeId = a.getAttribute('href'); break; }
  }
  navLinks.forEach(a => {
    if (a.getAttribute('href') === activeId) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll', () => { if (!rafScroll) rafScroll = requestAnimationFrame(updateScrollEffects); }, { passive: true });
updateScrollEffects();

// ---------- Cardápio & Filtros ----------
const grid = $('#grid'), chips = $('#chips'), countEl = $('#gridCount'), buscaEl = $('#busca'), clearBuscaBtn = $('#clearBusca');
chips.innerHTML = CATS.map(([k, l]) =>
  `<button type="button" data-c="${k}" aria-pressed="${k === cat}">${l}</button>`
).join('');

function visibleItems() {
  const t = norm(term.trim());
  return MENU.filter(m =>
    (cat === 'todos' || m.cat === cat) &&
    (!t || norm(m.n + ' ' + m.d + ' ' + catLabel[m.cat]).includes(t))
  );
}

function render() {
  const items = visibleItems();
  if (clearBuscaBtn) clearBuscaBtn.hidden = !term.trim();
  const suffix = cat === 'todos' ? 'no cardápio' : `em ${catLabel[cat]}`;
  countEl.textContent = items.length
    ? `${items.length} ${items.length === 1 ? 'item' : 'itens'} ${suffix}`
    : '0 itens encontrados';
  grid.innerHTML = items.length ? items.map((m, i) => `
  <article class="cd" data-id="${m.id}" data-q="0" style="--i:${i}">
    <figure class="ph">
      <img src="${esc(m.img)}" alt="${esc(m.alt)}" loading="lazy" width="640" height="800">
      <span class="qty-badge" aria-hidden="true"></span>
    </figure>
    <div class="cd-body">
      <span class="cd-cat">${esc(catLabel[m.cat])}</span>
      <h3>${esc(m.n)}</h3>
      <p>${esc(m.d)}</p>
      <div class="cf">
        ${m.p != null ? `<span class="pr">${brl(m.p)}</span>` : '<span class="pr-muted">Sob consulta</span>'}
        <div class="st">
          <button type="button" class="mn" aria-label="Tirar ${esc(m.n)}">−</button>
          <output aria-live="polite" aria-label="Quantidade de ${esc(m.n)}">0</output>
          <button type="button" class="pl" aria-label="Adicionar ${esc(m.n)}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            <span>Adicionar</span>
          </button>
        </div>
      </div>
    </div>
  </article>`).join('') : `
  <div class="empty">
    <p><b>Nenhum item encontrado</b><span>Confira a grafia ou limpe os filtros para ver todo o cardápio.</span></p>
    <button type="button" id="clearSearch">Limpar filtros</button>
  </div>`;
  sync();
}

chips.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  cat = b.dataset.c;
  chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  render();
});

buscaEl.addEventListener('input', e => { term = e.target.value; render(); });
if (clearBuscaBtn) {
  clearBuscaBtn.addEventListener('click', () => {
    term = ''; buscaEl.value = ''; render(); buscaEl.focus();
  });
}

new IntersectionObserver((es, o) => es.forEach(e => {
  if (e.isIntersecting) { grid.classList.add('in'); o.disconnect(); }
}), { threshold: 0.06 }).observe(grid);

// ---------- Carrinho ----------
const fab = $('#fab'), navCart = $('#navCart'), navCartN = $('#navCartN');
const dr = $('#dr'), ov = $('#ov'), ls = $('#ls'), orderStatus = $('#orderStatus');

function bump(el) {
  if (!el) return;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}

function sync() {
  grid.querySelectorAll('.cd').forEach(c => {
    const q = cart[c.dataset.id] || 0;
    c.dataset.q = q;
    const out = $('output', c);
    if (out) out.textContent = q;
    const badge = $('.qty-badge', c);
    if (badge) badge.textContent = q ? `${q} no cesto` : '';
  });

  const n = total();
  fab.classList.toggle('show', n > 0);
  $('#fabN').textContent = n;
  $('#fabT').textContent = priced() ? `Ver cesto · ${brl(sum())}` : 'Ver cesto';

  if (navCartN) {
    navCartN.textContent = n;
    navCartN.classList.toggle('is-zero', n === 0);
  }
  if (navCart) navCart.setAttribute('aria-label', `Abrir cesto (${n} ${n === 1 ? 'item' : 'itens'})`);

  $('#e0').hidden = n > 0;
  $('#lsT').hidden = n === 0;
  $('#ok').disabled = n === 0;
  $('#clear').hidden = n === 0;
  $('#fmBox').hidden = n === 0;

  $('#tt').innerHTML = n
    ? `<span>${n} ${n === 1 ? 'item' : 'itens'}</span><b>${priced() ? brl(sum()) : 'A confirmar'}</b>`
    : '';

  ls.innerHTML = Object.entries(cart).map(([k, q]) => {
    const m = by(k);
    const priceInfo = m.p != null ? `${brl(m.p)} un. · ${brl(m.p * q)}` : catLabel[m.cat];
    return `
    <li data-id="${k}">
      <span class="thumb"><img src="${esc(m.img)}" alt="" loading="lazy" width="96" height="120"></span>
      <span class="ln">${esc(m.n)}<small>${priceInfo}</small></span>
      <div class="st">
        <button type="button" class="mn" aria-label="Tirar ${esc(m.n)}">−</button>
        <output aria-label="Quantidade de ${esc(m.n)}">${q}</output>
        <button type="button" class="pl" aria-label="Adicionar ${esc(m.n)}">+</button>
      </div>
      <button type="button" class="rm" aria-label="Remover ${esc(m.n)} do pedido">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </li>`;
  }).join('');
  save();
}

function change(id, d, from) {
  const m = by(id);
  if (!m) return;
  const q = Math.max(0, Math.min(99, (cart[id] || 0) + d));
  if (q) cart[id] = q; else delete cart[id];
  sync();
  if (orderStatus && m) {
    orderStatus.textContent = q
      ? `${esc(m.n)}: ${q} ${q === 1 ? 'unidade' : 'unidades'} no cesto.`
      : `${esc(m.n)} removido do cesto.`;
  }
  const o = from && $('output', from.closest('.cd') || dr);
  if (o) bump(o);
  if (d > 0) { bump(fab); bump(navCart); }
}

document.addEventListener('click', e => {
  if (e.target.closest('#clearSearch')) {
    term = ''; buscaEl.value = ''; cat = 'todos';
    chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c === 'todos')));
    render(); buscaEl.focus(); return;
  }
  const rm = e.target.closest('.rm');
  if (rm) { const host = rm.closest('[data-id]'); delete cart[host.dataset.id]; sync(); return; }
  const b = e.target.closest('.st button');
  if (!b) return;
  const host = b.closest('[data-id]');
  change(host.dataset.id, b.classList.contains('pl') ? 1 : -1, b);
});

// ---------- Gaveta do Pedido & Revisão WhatsApp ----------
let lastFocus;
function openDrawer() {
  lastFocus = document.activeElement;
  dr.classList.add('open');
  dr.removeAttribute('aria-hidden');
  dr.removeAttribute('inert');
  ov.classList.add('open');
  document.documentElement.style.overflow = 'hidden';
  $('#x').focus();
}
function closeDrawer() {
  dr.classList.remove('open');
  dr.setAttribute('aria-hidden', 'true');
  dr.setAttribute('inert', '');
  ov.classList.remove('open');
  $('#done').classList.remove('open');
  document.documentElement.style.overflow = '';
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

fab.addEventListener('click', openDrawer);
if (navCart) navCart.addEventListener('click', openDrawer);
ov.addEventListener('click', closeDrawer);
$('#x').addEventListener('click', closeDrawer);
addEventListener('keydown', e => {
  if (e.key === 'Escape' && dr.classList.contains('open')) closeDrawer();
  if (e.key === 'Escape' && nav && nav.classList.contains('menu-open')) {
    nav.classList.remove('menu-open');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }
});
$('#e0go').addEventListener('click', () => {
  closeDrawer();
  setTimeout(() => pedidoEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 60);
});
$('#clear').addEventListener('click', () => { cart = Object.create(null); sync(); });

const seg = $('#seg');
seg.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  mode = b.dataset.m;
  seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  $('#addrL').hidden = mode !== 'entrega';
  $('#modeHint').textContent = mode === 'entrega'
    ? 'Informe o endereço completo. Taxa e prazo são combinados no WhatsApp.'
    : 'Retirada: R. Genival Barbosa de Souza, 207 — Centro.';
  if (mode !== 'entrega') { $('#addrErr').hidden = true; $('#addr').removeAttribute('aria-invalid'); }
});

try { $('#nome').value = localStorage.getItem('pp-nome') || ''; } catch (e) {}
[['nome', 'nomeErr'], ['addr', 'addrErr']].forEach(([id, err]) => {
  $('#' + id).addEventListener('input', () => {
    $('#' + err).hidden = true;
    $('#' + id).removeAttribute('aria-invalid');
  });
});

function buildMessage(code) {
  const nome = cleanText($('#nome').value, 80);
  const obs = cleanText($('#obs').value, 300);
  const hora = $('#hora').value;
  const dia = $('#dia').value;
  const quando = dia + (hora ? ` às ${hora}` : ' (horário a combinar)');
  const isPriced = priced();

  const itens = Object.entries(cart).map(([k, q]) => {
    const m = by(k);
    return m.p != null ? `- ${q}x ${esc(m.n)} — ${brl(m.p * q)}` : `- ${q}x ${esc(m.n)}`;
  }).join('\n');

  const lines = [
    `Olá! Gostaria de fazer um pedido na Puro Pão. (#${code})`,
    '',
    'RESUMO DO PEDIDO',
    `Cliente: ${nome}`,
    '',
    'Produtos:',
    itens,
  ];

  if (isPriced) {
    lines.push('', `Subtotal: ${brl(sum())}`, `Total: ${brl(sum())}`);
  } else {
    lines.push('', 'Total: A confirmar na conversa');
  }

  lines.push(
    '',
    'RECEBIMENTO',
    `Modalidade: ${mode === 'entrega' ? 'Entrega' : 'Retirada na padaria'}`
  );
  if (mode === 'entrega') {
    lines.push(`Endereço: ${cleanText($('#addr').value, 180)}`);
  } else {
    lines.push('Local: R. Genival Barbosa de Souza, 207 — Centro');
  }
  lines.push(`Quando: ${quando}`);

  if (obs) {
    lines.push('', 'Observações:', obs);
  }

  lines.push('', 'Aguardo a confirmação do pedido. Obrigado!');
  return lines.join('\n');
}

function need(el, err) {
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  el.setAttribute('aria-invalid', 'true');
  $(err).hidden = false;
  el.focus();
}

let lastMsg = '';
$('#ok').addEventListener('click', () => {
  if (!total()) return;
  if (!$('#nome').value.trim()) return need($('#nome'), '#nomeErr');
  if (mode === 'entrega' && !$('#addr').value.trim()) return need($('#addr'), '#addrErr');
  try { localStorage.setItem('pp-nome', $('#nome').value.trim()); } catch (e) {}

  const code = Math.random().toString(36).slice(2, 6).toUpperCase();
  lastMsg = buildMessage(code);
  const url = `https://wa.me/${WA}?text=${encodeURIComponent(lastMsg)}`;

  $('#dn').textContent = '#' + code;
  $('#donePreview').textContent = lastMsg;
  $('#go').href = url;
  $('#done').classList.add('open');
});

const copyBtn = $('#copyMsg');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    if (!lastMsg) return;
    try {
      await navigator.clipboard.writeText(lastMsg);
      copyBtn.textContent = 'Mensagem copiada!';
      setTimeout(() => { copyBtn.textContent = 'Copiar mensagem'; }, 2000);
    } catch (e) {
      copyBtn.textContent = 'Não foi possível copiar';
    }
  });
}

const backBtn = $('#doneBack');
if (backBtn) {
  backBtn.addEventListener('click', () => {
    $('#done').classList.remove('open');
  });
}

$('#again').addEventListener('click', () => {
  cart = Object.create(null);
  sync();
  closeDrawer();
});

render();
})();
