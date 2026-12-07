import { createPageSize } from './list-page-size.js';
import data from '../data.json';
import { icon } from '../icons.js';
import { mountShell, toast, BALANCE } from './shell.js';
import { buildDemoProxies } from './proxy-demo-data.js';
import { normalizeProxyQuery, proxyAccessSearchText } from './proxy-search.js';

mountShell('orders');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rub = (n) => `${new Intl.NumberFormat('ru-RU').format(n)} ₽`;

/* ---------- Вымышленные заказы. ?state=empty — пусто, ?state=few — без страниц ----------
   Номера 500707…500696 те же, что в proxy.js: у них есть действующие прокси */
const NOW = new Date('2026-12-03T21:00');
const DAY = 864e5;
const TYPES = Object.fromEntries(data.types.map((t) => [t.id, t]));
const ORDER_TYPES = ['private', 'ipv4', 'elite', 'ipv4', 'shared'];
const COUNTS = [1, 1, 3, 10, 5, 2];
const OLD_GEO = ['ru', 'ru', 'kz', 'ru', 'by'].map((id) => data.countries.find((c) => c.id === id));
const RU = data.countries[0];
const sumOf = (type, period, count, c) => Math.round(data.prices[type][period] * (c.priceFactor || 1)) * count;
function build() {
  // paid: оплачен; link: куда ведёт «Показать прокси» (нет — срок истёк)
  const make = (n, hours, type, count, period, c, extra) => ({
    n, at: new Date(+NOW - hours * 36e5 - ((n * 37) % 50) * 6e4),
    name: TYPES[type].name, geo: c.name, count, sum: sumOf(type, period, count, c), paid: true, link: '', ...extra,
  });
  const list = [
    make(500711, 1, 'ipv4', 5, '7d', RU, { paid: false }),
    make(500710, 2, 'private', 1, '1d', RU, { name: 'Продление', link: './proxy.html#1400127' }),
    make(500709, 6, 'elite', 1, '7d', RU, { paid: false }),
    make(500708, 22, 'ipv4', 1, '30d', RU, { name: 'Продление', link: './proxy.html#1400126' }),
  ];
  for (let o = 0; o < 12; o += 1) {
    const n = 500707 - o;
    list.push(make(n, 26 + o * 44, ORDER_TYPES[o % 5], COUNTS[o % 6], '30d', RU, { link: `./proxy.html?order=${n}` }));
  }
  for (let o = 0; o < 68; o += 1) {
    const c = OLD_GEO[o % 5];
    const type = c === RU ? ORDER_TYPES[o % 5] : 'elite';
    list.push(
      make(500690 - o * 7, 26 + 12 * 44 + 24 * 30 + o * 61, type, COUNTS[(o * 5) % 6], ['1d', '7d', '30d'][o % 3], c, {
        paid: o % 9 !== 2,
        ...(o % 7 === 3 && { name: 'Продление', count: 1, sum: sumOf(type, '7d', 1, c) }),
      })
    );
  }
  return list;
}
const state = new URLSearchParams(location.search).get('state');
const ALL = build();
const items = state === 'empty' ? [] : state === 'few' ? ALL.slice(1, 5) : ALL;
const issuedProxies = buildDemoProxies();
const orderAccess = new Map(ALL.map(o => {
  const proxyId = o.link.includes('#') ? Number(o.link.split('#')[1]) : null;
  const proxies = issuedProxies.filter(p => proxyId !== null ? p.id === proxyId : p.order === o.n);
  return [o.n, proxies.map(p => proxyAccessSearchText(p)).join(' ')];
}));
let balance = BALANCE;
let filter = 'all';
let query = '';

const date = (d) => `${d.toLocaleDateString('ru-RU')}, ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
const inFilter = { all: () => true, unpaid: (o) => !o.paid, paid: (o) => o.paid };
$('[data-filter]').innerHTML = [['all', 'Все'], ['unpaid', 'Не оплачены'], ['paid', 'Оплачены']]
  .map(([id, t]) => `<button type="button" class="ba-chip" data-status="${id}">${t}<b></b></button>`)
  .join('');

/* ---------- Список ---------- */
const phone = matchMedia('(max-width: 767px)');
const wrap = $('.px-wrap');
const pager = $('[data-pager]');
let page = 1;
let size = 25;
const pageSize = createPageSize(document.querySelector('#lk-main'), 'orders', () => { size = pageSize.value; page = 1; render(); wrap.scrollTop = 0; });
size = pageSize.value;

function found() {
  const q = normalizeProxyQuery(query);
  return items.filter((o) => inFilter[filter](o) && (!q || `${o.n} ${o.name} ${o.geo} ${orderAccess.get(o.n) || ''}`.toLowerCase().includes(q)));
}
function fit() {
  wrap.style.setProperty('--row', '4.5rem');
  return pageSize.value;
}
function slots(cur, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (cur <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (cur >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, cur - 1, cur, cur + 1, 0, all];
}
function action(o) {
  if (!o.paid) return `<button type="button" class="btn btn--primary or-pay" data-pay="${o.n}" aria-haspopup="dialog" aria-label="Оплатить заказ ${o.n}">Оплатить</button>`;
  if (o.link) return `<a class="btn lk-btn2 or-show" href="${o.link}" aria-label="Показать прокси заказа ${o.n}">Показать прокси</a>`;
  return `<span class="or-none">${o.fresh ? 'Выдаём прокси' : 'Срок истёк'}</span>`;
}
const status = (o) => `<span class="lk-badge${o.paid ? ' is-ok' : ''}">${icon(o.paid ? 'checkCircle' : 'clock')}${o.paid ? 'Оплачен' : 'Не оплачен'}</span>`;
const row = (o) =>
  `<tr><td><b>${o.n}</b><small>${date(o.at)}</small></td><td>${o.name}<small>${o.geo}<span class="or-qty">, ${o.count} шт.</span></small></td><td>${o.count} шт.</td><td>${rub(o.sum)}</td><td>${status(o)}</td><td>${action(o)}</td></tr>`;

function render() {
  const list = found();
  $('.or-table').hidden = !list.length;
  $('.px-bar').hidden = !items.length;
  $('[data-empty]').hidden = !!list.length;
  $('[data-empty] p').textContent = items.length ? 'Ничего не нашлось' : 'Заказов пока нет';
  $('[data-empty] a').hidden = !!items.length;
  $('[data-empty] button').hidden = !items.length;
  $$('[data-status]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.status === filter));
    $('b', b).textContent = items.filter(inFilter[b.dataset.status]).length;
  });
  // При смене размера окна остаёмся на тех же заказах
  const first = (page - 1) * size;
  if (list.length) size = fit();
  const all = Math.max(1, Math.ceil(list.length / size));
  page = Math.min(all, Math.floor(first / size) + 1);
  // Телефон: «Показать ещё» дописывает строки снизу, уже показанные остаются
  const from = phone.matches ? 0 : (page - 1) * size;
  const rows = list.slice(from, page * size);
  $('[data-rows]').innerHTML = rows.map(row).join('');
  pager.classList.toggle('is-off', all === 1);
  $('[data-count]').textContent = list.length ? phone.matches ? `Показано ${rows.length} из ${list.length}` : `Заказы ${from + 1}–${from + rows.length} из ${list.length}` : '';
  const arrow = (key, to, label, ic) =>
    `<button type="button" class="ba-page ba-page--arrow" data-key="${key}" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
  const focus = document.activeElement?.closest?.('[data-pager]') && document.activeElement.dataset.key;
  const rest = Math.min(size, list.length - rows.length);
  $('[data-pages]').innerHTML = phone.matches
    ? rest
      ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-key="more" data-page="${page + 1}">Показать ещё ${rest}</button>`
      : ''
    : arrow('prev', page - 1, 'Предыдущая страница', 'arrowLeft') +
    slots(page, all)
      .map((n) =>
        n
          ? `<button type="button" class="ba-page ba-page--num" data-key="${n}" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`
          : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>'
      )
      .join('') +
    arrow('next', page + 1, 'Следующая страница', 'arrowRight');
  if (focus) $(`[data-key="${focus}"]`, pager)?.focus({ preventScroll: true });
}
function top() {
  wrap.scrollTop = 0;
  if (phone.matches) scrollTo(0, 0);
}
pager.addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (!b || b.getAttribute('aria-disabled') || Number(b.dataset.page) === page) return;
  page = Number(b.dataset.page);
  render();
  if (!phone.matches) wrap.scrollTop = 0;
});
$('[data-search]').addEventListener('input', (e) => {
  query = e.target.value;
  page = 1;
  render();
});

/* ---------- Оплата: с баланса, а если не хватает — пополнение на недостающее ---------- */
const dialog = $('[data-dialog]');
let target = null;
function openPay(o) {
  target = o;
  const lack = o.sum - balance;
  dialog.innerHTML = `<form class="px-form" novalidate>
    <header class="ba-form__head"><div><h2 class="lk-card__title" id="or-d-title">Оплата заказа ${o.n}</h2><p class="px-form__sub">${o.name}, ${o.geo}, ${o.count} шт.</p></div>
      <button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
    <dl class="ba-total px-total"><div><dt>На счёте</dt><dd>${rub(balance)}</dd></div><div><dt>${lack > 0 ? 'Не хватает' : 'Останется'}</dt><dd>${rub(Math.abs(lack))}</dd></div><div class="ba-total__main"><dt>К оплате</dt><dd>${rub(o.sum)}</dd></div></dl>
    <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close>Отмена</button><button type="submit" class="btn btn--primary" autofocus>${lack > 0 ? 'Пополнить баланс' : 'Оплатить'}</button></footer>
  </form>`;
  dialog.showModal();
}
dialog.addEventListener('submit', (e) => {
  e.preventDefault();
  if (target.sum > balance) {
    location.href = './balance.html#topup';
    return;
  }
  balance -= target.sum;
  target.paid = true;
  target.fresh = true;
  dialog.close();
  render();
  $('#lk-main').focus({ preventScroll: true }); // кнопка «Оплатить» исчезла
  toast(`Заказ ${target.n} оплачен`);
});

document.addEventListener('click', (e) => {
  const get = (s) => e.target.closest(s);
  if (get('[data-status]')) {
    filter = get('[data-status]').dataset.status;
    page = 1;
    render();
    top();
  }
  if (get('[data-reset]')) {
    filter = 'all';
    query = $('[data-search]').value = '';
    page = 1;
    render();
  }
  if (get('[data-pay]')) openPay(items.find((o) => o.n === Number(get('[data-pay]').dataset.pay)));
  if (e.target === dialog || get('[data-dialog] [data-close]')) dialog.close();
});
render();
phone.addEventListener('change', render);
new ResizeObserver(() => !$('.or-table').hidden && fit() !== size && render()).observe(wrap);
