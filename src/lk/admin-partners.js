import { icon } from '../icons.js';
import { toast } from './shell.js';
import { LIST as CLIENTS } from './admin-clients.js';

/* ---------- Админка: статистика по партнёрам (#partners) и страница партнёра (#partners/ID). Данные вымышленные ---------- */
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;
const kop = (n) => `${n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽`;
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const day = (t) => { const d = new Date(t); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
const time = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const svg = (d, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CHEV = svg('<path d="m6 9 6 6 6-6"/>');
const BACK = svg('<path d="M15 6l-6 6 6 6"/>');
const COPY = svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V4H4v11h5"/>', 16);
const SORT = svg('<path d="m7 10 5-5 5 5M7 14l5 5 5-5"/>', 14);
const INFO = svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', 16);
const XLS = svg('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>');

const RATE = 0.7; // доля партнёра от суммы заказа
const HIGH = 15000;
const MID = 5000;
const level = (n) => (n > HIGH ? 'high' : n > MID ? 'mid' : 'low');
const LEVELS = [['all', 'Все партнёры'], ['high', 'Доступно > 15 000 ₽'], ['mid', 'Доступно > 5 000 ₽'], ['low', 'Доступно ≤ 5 000 ₽']];
const KINDS = [['order', 'Заказы'], ['renew', 'Продления'], ['recalc', 'Перерасчёты'], ['payout', 'Выплаты']];
const TAG = { order: 'Заказ', renew: 'Продление', recalc: 'Перерасчёт', payout: 'Выплата' };
// Способы выплаты как в старой админке: [id, название, комиссия %, фикс. комиссия USDT, подпись поля реквизитов]
const METHODS = [
  ['wallet', 'Личный кошелёк (email)', 0, 0, 'Email личного кошелька'],
  ['inn', 'Безналичный расчёт (ИНН)', 0, 0, 'ИНН и реквизиты счёта'],
  ['usdt', 'USDT TRC20', 0, 3, 'Адрес кошелька TRC20'],
  ['sbp', 'СБП (банк и номер тел.)', 5, 0, 'Банк и номер телефона'],
  ['card', 'VISA / MasterCard / МИР (номер карты)', 5, 0, 'Номер карты'],
];
const feeText = (m) => (m[3] ? `комиссия ${m[3]} USDT` : m[2] ? `${m[2]}%` : '0%');
const USDT = 95; // курс для подсказки, ₽ за 1 USDT
const ITEMS = [['Моб. приват прокси', 850], ['Моб. приват прокси', 1700], ['Моб. элитные прокси', 2470], ['Серверные IPv4', 405]];

// Детерминированный «случайный» генератор, чтобы цифры не менялись при перезагрузке
const seq = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const WITH_MAIL = CLIENTS.filter((c) => c.email);
const NOW = Date.UTC(2026, 11, 5, 9, 0);

function build(k) {
  const r = seq(k * 7919 + 13);
  const client = WITH_MAIL[(k * 37 + 11) % WITH_MAIL.length];
  const target = k % 4 === 0 ? 13887 + k * 37 : 5000;
  const count = 24 + Math.floor(r() * 140);
  const since = NOW - (60 + Math.floor(r() * 400)) * 86400000;
  const step = (NOW - since) / count;
  const ops = [];
  let reserve = 0, bal = 0, earned = 0, paid = 0, no = 586000 - k * 900, op = 10279000 - k * 5000;
  for (let i = 0; i < count; i += 1) {
    const t = since + i * step + Math.floor(r() * step * 0.6);
    const pick = r();
    const prev = ops.filter((o) => o.kind === 'order' && o.price > 0);
    if (pick < 0.07 && prev.length) { // перерасчёт одного из недавних заказов: партнёрские списываются
      const ref = prev[prev.length - 1 - Math.floor(r() * Math.min(5, prev.length))];
      if (ref.recalc) continue;
      ref.recalc = true;
      const comm = -ref.comm;
      const was = bal;
      bal = Math.round((bal + comm) * 100) / 100;
      earned += comm;
      ops.push({ id: `#${op += 89}`, kind: 'recalc', t, ref: ref.no, item: ref.item, client: ref.client, price: -ref.price, comm, reserve, bal, was, pos: 1381000 + Math.floor(r() * 30000), note: r() < 0.3 });
      continue;
    }
    if (pick < 0.3 && bal > [3000, 9000, 22000][k % 3]) { // выплата партнёру
      const sum = Math.floor(bal / 1000) * 1000;
      const [m] = METHODS[Math.floor(r() * METHODS.length)];
      bal = Math.round((bal - sum) * 100) / 100;
      paid += sum;
      ops.push({ id: `#${op += 89}`, kind: 'payout', t, price: 0, comm: -sum, reserve, bal, method: m });
      continue;
    }
    // Продление повторяет заказ: тот же товар, количество и срок, цена без скидки
    const last = prev[prev.length - 1];
    const renew = pick < 0.3 && last && !last.recalc;
    const [item, base] = renew ? [last.item, 0] : ITEMS[Math.floor(r() * ITEMS.length)];
    const qty = renew ? last.qty : 1 + Math.floor(r() * 2.4);
    const days = renew ? last.days : r() < 0.4 ? 30 : 7;
    const off = renew ? 0 : r() < 0.25 ? [5, 10, 20][Math.floor(r() * 3)] : 0;
    const price = renew ? Math.round((last.price / (1 - last.off / 100)) * 100) / 100 : Math.round(base * qty * (days === 30 ? 2.9 : 1) * (1 - off / 100) * 100) / 100;
    const comm = Math.round(price * RATE * 100) / 100;
    const toRes = reserve < target ? Math.min(Math.round(comm * 30) / 100, target - reserve) : 0;
    reserve = Math.round((reserve + toRes) * 100) / 100;
    bal = Math.round((bal + comm - toRes) * 100) / 100;
    earned += comm;
    const cl = WITH_MAIL[Math.floor(r() * 600) * 4];
    ops.push({ id: no += 1 + Math.floor(r() * 30), no, kind: renew ? 'renew' : 'order', t, ref: renew ? last.no : 0, item, qty, days, price, off, comm, reserve, bal, client: renew ? last.client : cl });
  }
  const servers = Array.from({ length: 1 + (k % 3 === 0) }, (_, i) => `#${200 + k * 3 + i} — partner_${k}_srv${i + 1}`);
  return { id: client.id, email: client.email, since, target, servers, ops: ops.reverse(), earned, paid, reserve, bal };
}
const PARTNERS = Array.from({ length: 38 }, (_, k) => build(k + 1));
const byId = (id) => PARTNERS.find((p) => p.id === id);

function slots(page, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (page >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, page - 1, page, page + 1, 0, all];
}

export function mountPartners(root) {
  const phone = matchMedia('(max-width: 767px)');
  // То же условие, в которое сборка (автоскейл) превращает «@media (min-width: 1280px) and (min-height: 640px)» в CSS
  const oneScreen = matchMedia('(min-width: 768px) and (max-aspect-ratio: 1920 / 640) and (max-width: 1919.98px), (min-width: 768px) and (min-height: 640px) and (min-width: 1920px)');
  const list = { q: '', level: 'all', sort: 'bal', dir: -1, page: 1 };
  const one = { kind: 'all', q: '', page: 1 };
  let size = 20;
  let partner = null;

  const $ = (q) => root.querySelector(q);
  const dd = (name, items, value, label) => `<div class="cp-dd or-dd pt-dd--${name}"><button type="button" class="cp-dd__btn" aria-haspopup="true" aria-expanded="false" aria-label="${label}" data-dd data-v="${value}"><span>${items.find(([id]) => id === value)[1]}</span><span class="cp-dd__chev" aria-hidden="true">${CHEV}</span></button>
    <ul class="cp-dd__list or-list" hidden>${items.map(([id, t]) => `<li><button type="button" class="cp-dd__opt" data-set="${name}" data-v="${id}" aria-pressed="${id === value}">${t}</button></li>`).join('')}</ul></div>`;
  const pager = (page, all) => (all === 1 ? '' : phone.matches ? '' : `<button type="button" class="ba-page ba-page--arrow" data-page="${page - 1}" aria-label="Предыдущая страница"${page < 2 ? ' aria-disabled="true"' : ''}>${icon('arrowLeft')}</button>${slots(page, all).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('')}<button type="button" class="ba-page ba-page--arrow" data-page="${page + 1}" aria-label="Следующая страница"${page >= all ? ' aria-disabled="true"' : ''}>${icon('arrowRight')}</button>`);
  // Общая часть страниц: на ПК — страницы, на телефоне — «Показать ещё»
  function paged(items, state, noun) {
    const per = phone.matches ? 10 : size;
    const all = Math.max(1, Math.ceil(items.length / per));
    state.page = Math.min(state.page, phone.matches ? Math.max(1, Math.ceil(items.length / per)) : all);
    const from = phone.matches ? 0 : (state.page - 1) * per;
    const rows = items.slice(from, state.page * per);
    const rest = Math.min(per, items.length - from - rows.length);
    const count = items.length ? (phone.matches ? `Показано ${num(rows.length)} из ${num(items.length)}` : `${noun} ${num(from + 1)}–${num(from + rows.length)} из ${num(items.length)}`) : '';
    const more = phone.matches && rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${state.page + 1}">Показать ещё ${rest}</button>` : '';
    return { rows, foot: `<p class="ba-pager__count" aria-live="polite">${count}</p><div class="ba-pager__pages">${more || pager(state.page, all)}</div>` };
  }

  /* ---------- Список партнёров ---------- */
  const total = (key) => PARTNERS.reduce((a, p) => a + p[key], 0);
  function shell() {
    root.innerHTML = `<div class="pt pt-list">
      <dl class="sv-sum pt-sum">
        <div><dt>Партнёров</dt><dd>${PARTNERS.length}</dd></div>
        <div><dt>Заработано</dt><dd>${rub(total('earned'))}</dd></div>
        <div><dt>Выплачено</dt><dd>${rub(total('paid'))}</dd></div>
        <div class="is-bad"><dt>К выплате</dt><dd>${rub(total('bal'))}</dd></div>
      </dl>
      <section class="lk-card sv-card or-card pt-card" aria-label="Партнёры">
        <form class="or-tools" role="search">
          <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Поиск по email или ID..." aria-label="Поиск партнёра по email или ID" data-q value="${esc(list.q)}" /></label>
          <button type="submit" class="btn btn--primary or-find">Найти</button>
          <div class="or-filters">${dd('level', LEVELS, list.level, 'Доступно к выплате')}</div>
        </form>
        <div class="or-scroll" data-scroll><table class="pt-table pt-partners"><thead><tr>
          <th scope="col">Партнёр</th>${[['earned', 'Заработано'], ['paid', 'Выплачено'], ['reserve', 'Резерв'], ['bal', 'Доступно']].map(([k, t]) => `<th scope="col" class="pt-num" aria-sort="${list.sort === k ? (list.dir < 0 ? 'descending' : 'ascending') : 'none'}"><button type="button" class="pt-sort${list.sort === k ? ' is-on' : ''}" data-sort="${k}">${t}${SORT}</button></th>`).join('')}
        </tr></thead><tbody data-rows></tbody><tfoot data-total></tfoot></table>
        <div class="ba-empty" data-empty hidden><p>Партнёры не найдены</p><button type="button" class="btn lk-btn2" data-reset>Показать всех</button></div></div>
        <nav class="ba-pager or-pager" aria-label="Страницы списка" data-pager></nav>
      </section></div>`;
  }
  const foundPartners = () => {
    const q = list.q.trim().toLowerCase();
    return PARTNERS.filter((p) => (list.level === 'all' || level(p.bal) === list.level) && (!q || p.email.includes(q) || String(p.id).includes(q)))
      .sort((a, b) => (a[list.sort] - b[list.sort]) * list.dir);
  };
  const avail = (n) => `<span class="pt-avail is-${level(n)}">${rub(n)}</span>`;
  function drawList() {
    const items = foundPartners();
    const { rows, foot } = paged(items, list, 'Партнёры');
    $('[data-rows]').innerHTML = rows.map((p) => `<tr data-open="${p.id}">
      <td class="pt-who"><a href="#partners/${p.id}">${esc(p.email)}</a><small>ID ${p.id}</small></td>
      <td class="pt-num"><span class="pt-xs">Заработано</span>${rub(p.earned)}</td>
      <td class="pt-num"><span class="pt-xs">Выплачено</span>${rub(p.paid)}</td>
      <td class="pt-num"><span class="pt-xs">Резерв</span>${rub(p.reserve)}</td>
      <td class="pt-num pt-bal">${avail(p.bal)}</td></tr>`).join('');
    const sum = (k) => items.reduce((a, p) => a + p[k], 0);
    $('[data-total]').innerHTML = items.length > 1 ? `<tr><th scope="row">Итого <small>${num(items.length)}</small></th><td class="pt-num"><span class="pt-xs">Заработано</span>${rub(sum('earned'))}</td><td class="pt-num"><span class="pt-xs">Выплачено</span>${rub(sum('paid'))}</td><td class="pt-num"><span class="pt-xs">Резерв</span>${rub(sum('reserve'))}</td><td class="pt-num pt-bal"><span class="pt-xs">Доступно</span><b>${rub(sum('bal'))}</b></td></tr>` : '';
    $('.pt-table').hidden = !items.length;
    $('[data-empty]').hidden = !!items.length;
    $('[data-pager]').innerHTML = foot;
  }

  /* ---------- Страница партнёра ---------- */
  function shellOne(p) {
    root.innerHTML = `<div class="pt pt-one">
      <a class="sf-back" href="#partners">${BACK}Назад к партнёрам</a>
      <section class="lk-card pt-head" aria-label="Партнёр">
        <div class="pt-ava" aria-hidden="true">${esc(p.email[0].toUpperCase())}</div>
        <div class="pt-id">
          <h2><button type="button" class="cp-copy" data-copy="${esc(p.email)}" data-what="Email" title="Скопировать email"><span>${esc(p.email).replace('@', '@<wbr>')}</span>${COPY}</button></h2>
          <p><button type="button" class="cp-copy" data-copy="${p.id}" data-what="ID" title="Скопировать ID"><span>ID ${p.id}</span>${COPY}</button><span>Партнёр с ${day(p.since)}</span><span>Ставка ${RATE * 100}%</span><a href="#clients/${p.id}">Карточка клиента</a></p>
        </div>
        <div class="pt-acts"><button type="button" class="btn lk-btn2" data-xls>${XLS}<span><span class="pt-long">Выгрузить в </span>Excel</span></button><button type="button" class="btn btn--primary" data-pay>Выплатить</button></div>
      </section>
      <dl class="sv-sum pt-sum" data-sum></dl>
      <section class="lk-card sv-card or-card pt-card" aria-label="Операции партнёра">
        <form class="or-tools pt-tools" role="search">
          <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="№ заказа или email..." aria-label="Поиск по номеру заказа или email клиента" data-q value="${esc(one.q)}" /></label>
          <button type="submit" class="btn btn--primary or-find">Найти</button>
          <div class="pt-kinds" role="group" aria-label="Тип операций" data-kinds></div>
        </form>
        <div class="or-scroll" data-scroll><table class="pt-table pt-ops"><thead><tr><th scope="col">Операция</th><th scope="col">Описание</th><th scope="col" class="pt-num">Цена</th><th scope="col" class="pt-num">Партнёрские</th><th scope="col" class="pt-num">Резерв</th><th scope="col" class="pt-num">Баланс</th></tr></thead><tbody data-rows></tbody></table>
        <div class="ba-empty" data-empty hidden><p>Операций не найдено</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div></div>
        <nav class="ba-pager or-pager" aria-label="Страницы операций" data-pager></nav>
      </section>
      <dialog class="ba-dialog ba-dialog--full px-dialog cp-dialog pt-dialog" data-dialog aria-labelledby="pt-d-title"></dialog></div>`;
  }
  function drawSum(p) {
    const need = Math.max(0, p.target - p.reserve);
    $('[data-sum]').innerHTML = `<div><dt>Вознаграждение · ${RATE * 100}%</dt><dd>${rub(p.earned)}</dd></div>
      <div><dt>Выплачено</dt><dd>${rub(p.paid)}</dd></div>
      <div><dt>Резерв</dt><dd>${rub(p.reserve)}</dd><p class="pt-hint">${need ? `ещё ${rub(need)} до ${rub(p.target)}` : 'собран полностью'}</p></div>
      <div class="is-ok"><dt>К выплате</dt><dd>${rub(p.bal)}</dd></div>`;
  }
  const foundOps = (p) => {
    const q = one.q.trim().toLowerCase();
    return p.ops.filter((o) => (one.kind === 'all' || o.kind === one.kind) && (!q || String(o.no || '').includes(q) || String(o.ref || '').includes(q) || o.id.toString().includes(q) || o.client?.email.includes(q)));
  };
  const sign = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + kop(Math.abs(n));
  function opRow(o) {
    const head = o.kind === 'payout' || o.kind === 'recalc' ? `<b>${o.id}</b>` : `<a href="#orders">${o.no}</a>`;
    let desc;
    if (o.kind === 'payout') {
      const m = METHODS.find(([id]) => id === o.method);
      desc = `<span class="pt-tag is-payout">Выплата</span><span class="pt-what">${m[1]} · ${feeText(m)}</span>`;
    } else if (o.kind === 'recalc') {
      desc = `<span class="pt-tag is-recalc">Перерасчёт</span><span class="pt-what">Заказ <a href="#orders">${o.ref}</a> · позиция #${o.pos}${o.note ? ` <span class="pt-note" tabindex="0" title="Сумма восстановлена по операции ЛК: точная разбивка старого перерасчёта не сохранена" aria-label="Сумма восстановлена по операции ЛК: точная разбивка старого перерасчёта не сохранена">${INFO}</span>` : ''}</span><small>${esc(o.client.email)}</small>`;
    } else {
      desc = `<span class="pt-tag${o.kind === 'renew' ? ' is-renew' : ''}">${TAG[o.kind]}${o.kind === 'renew' ? ` ${o.ref}` : ''}</span><span class="pt-what">${o.item} · ${o.qty} шт. · ${o.days} дн.</span><small><a href="#clients/${o.client.id}">${esc(o.client.email)}</a></small>`;
    }
    const price = o.kind === 'payout' ? '<span class="sv-none">—</span>' : `${sign(o.price).replace('+', '')}${o.off ? `<small>скидка ${o.off}%</small>` : ''}${o.recalc ? '<small>после перерасчёта 0 ₽</small>' : ''}`;
    return `<tr class="${o.kind === 'recalc' ? 'is-recalc' : o.kind === 'payout' ? 'is-payout' : ''}">
      <td class="pt-op">${head}<small>${day(o.t)}, ${time(o.t)}</small></td>
      <td class="pt-desc">${desc}</td>
      <td class="pt-num pt-price"><span class="pt-xs">Цена</span>${price}</td>
      <td class="pt-num pt-comm${o.comm > 0 ? ' is-plus' : o.comm < 0 ? ' is-minus' : ''}"><span class="pt-xs">Партнёрские</span>${sign(o.comm)}${o.kind === 'order' || o.kind === 'renew' ? `<small>${RATE * 100}%</small>` : ''}</td>
      <td class="pt-num"><span class="pt-xs">Резерв</span>${kop(o.reserve)}</td>
      <td class="pt-num pt-balcell"><span class="pt-xs">Баланс</span><b>${kop(o.bal)}</b>${o.kind === 'recalc' ? `<small>было ${kop(o.was)}</small>` : ''}</td></tr>`;
  }
  function drawOps(p) {
    $('[data-kinds]').innerHTML = [['all', 'Все'], ...KINDS].map(([id, t]) => `<button type="button" class="ba-chip" data-kind="${id}" aria-pressed="${one.kind === id}">${t}<b>${num(id === 'all' ? p.ops.length : p.ops.filter((o) => o.kind === id).length)}</b></button>`).join('');
    const items = foundOps(p);
    const { rows, foot } = paged(items, one, 'Операции');
    $('[data-rows]').innerHTML = rows.map(opRow).join('');
    $('.pt-table').hidden = !items.length;
    $('[data-empty]').hidden = !!items.length;
    $('[data-pager]').innerHTML = foot;
  }

  /* ---------- Окна: выплата и выгрузка ---------- */
  const head = (title, sub) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="pt-d-title">${title}</h2><p class="cp-d-sub">${sub}</p></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (ok) => `<footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close>Отмена</button><button type="submit" class="btn btn--primary">${ok}</button></footer>`;
  let method = 'wallet';
  function payDialog(p) {
    const d = $('[data-dialog]');
    method = 'wallet';
    d.innerHTML = `<form class="px-form" novalidate data-form="pay">${head('Выплата партнёру', `${esc(p.email)} · доступно ${kop(p.bal)}`)}
      <div class="cp-d-body">
        <label class="pf-field cp-field"><span>Сумма, ₽</span><span class="pt-amount"><input class="input" name="sum" type="number" inputmode="decimal" min="1" step="0.01" max="${p.bal}" value="${Math.floor(p.bal)}" required /><button type="button" class="btn lk-btn2" data-all>Всё</button></span></label>
        <div class="pf-field cp-field"><span>Способ выплаты</span>${dd('method', METHODS.map((m) => [m[0], `${m[1]} — ${feeText(m)}`]), method, 'Способ выплаты')}</div>
        <label class="pf-field cp-field"><span data-req-label>${METHODS[0][4]}</span><input class="input" name="req" value="${esc(p.email)}" placeholder="Реквизиты партнёра: кошелёк, карта или счёт" autocomplete="off" required /></label>
        <p class="pt-calc" data-calc aria-live="polite"></p>
      </div>${foot('Выплатить')}</form>`;
    calc(p);
    d.showModal();
    d.querySelector('[name="sum"]').focus();
  }
  function calc(p) {
    const f = $('[data-form="pay"]');
    if (!f) return;
    const sum = +f.elements.sum.value || 0;
    const m = METHODS.find(([id]) => id === method);
    const fee = m[3] ? m[3] * USDT : sum * m[2] / 100;
    const get = m[3] ? `≈ ${Math.max(0, sum / USDT - m[3]).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} USDT` : kop(sum - fee);
    $('[data-calc]').innerHTML = sum > p.bal ? `<span class="is-bad">Больше доступного: максимум ${kop(p.bal)}</span>` : `Комиссия ${m[3] ? `${m[3]} USDT` : kop(fee)} · партнёр получит <b>${get}</b> · останется ${kop(Math.max(0, p.bal - sum))}`;
  }
  /* Свой календарь вместо системного: месяц, стрелки, «Сегодня» и «Очистить», выбранный период подсвечен */
  const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const CAL = svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>');
  const dates = { from: null, to: null };
  const view = { from: null, to: null };
  let server = 'all';
  const midnight = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dateField = (name, label) => `<div class="pf-field cp-field pt-date"><span>${label}</span><button type="button" class="cp-dd__btn" aria-haspopup="dialog" aria-expanded="false" data-cal="${name}"><span data-cal-text="${name}">Не выбрана</span><span class="cp-dd__chev" aria-hidden="true">${CAL}</span></button><div class="pt-cal" data-cal-pop="${name}" hidden></div></div>`;
  function drawCal(name) {
    const m = new Date(view[name]);
    const first = new Date(m.getFullYear(), m.getMonth(), 1);
    const start = first.getTime() - ((first.getDay() + 6) % 7) * 86400000;
    const today = midnight(Date.now());
    const [a, b] = [dates.from, dates.to];
    const days = Array.from({ length: 42 }, (_, i) => {
      const t = midnight(start + i * 86400000 + 3600000);
      const d = new Date(t);
      const cls = [d.getMonth() !== m.getMonth() && 'is-out', t === today && 'is-today', (t === a || t === b) && 'is-on', a && b && t > a && t < b && 'is-in'].filter(Boolean).join(' ');
      return `<button type="button" class="${cls}" data-day="${t}" aria-label="${day(t)}"${t === dates[name] ? ' aria-pressed="true"' : ''}>${d.getDate()}</button>`;
    }).join('');
    $(`[data-cal-pop="${name}"]`).innerHTML = `<div class="pt-cal__head"><button type="button" class="pt-cal__nav" data-cal-nav="-1" aria-label="Предыдущий месяц">${BACK}</button><b>${MONTHS[m.getMonth()]} ${m.getFullYear()}</b><button type="button" class="pt-cal__nav" data-cal-nav="1" aria-label="Следующий месяц">${svg('<path d="M9 6l6 6-6 6"/>')}</button></div>
      <div class="pt-cal__week" aria-hidden="true">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="pt-cal__days">${days}</div>
      <div class="pt-cal__foot"><button type="button" data-cal-clear>Очистить</button><button type="button" data-cal-today>Сегодня</button></div>`;
  }
  function setDate(name, t) {
    dates[name] = t;
    if (dates.from && dates.to && dates.from > dates.to) dates[name === 'from' ? 'to' : 'from'] = t; // период не может идти назад
    ['from', 'to'].forEach((n) => {
      const el = $(`[data-cal-text="${n}"]`);
      el.textContent = dates[n] ? day(dates[n]) : 'Не выбрана';
      el.classList.toggle('is-empty', !dates[n]);
    });
    closeCals();
  }
  const closeCals = () => root.querySelectorAll('[data-cal-pop]').forEach((pop) => {
    pop.hidden = true;
    root.querySelector(`[data-cal="${pop.dataset.calPop}"]`).setAttribute('aria-expanded', 'false');
  });
  function xlsDialog(p) {
    const d = $('[data-dialog]');
    dates.from = dates.to = null;
    server = 'all';
    d.innerHTML = `<form class="px-form" novalidate data-form="xls">${head('Выгрузка операций', `${esc(p.email)} · файл откроется в Excel`)}
      <div class="cp-d-body">
        <div class="pt-dates">${dateField('from', 'Дата с')}${dateField('to', 'Дата по (включительно)')}</div>
        <div class="pf-field cp-field"><span>ID сервера</span>${dd('server', [['all', 'Все серверы'], ...p.servers.map((s, i) => [String(i), s])], 'all', 'ID сервера')}</div>
        <p class="cp-note">Без дат выгрузятся все операции. «Все серверы» включают выплаты: они к серверу не привязаны. Начисления — до перерасчётов, корректировки идут отдельными строками.</p>
      </div>${foot('Скачать')}</form>`;
    setDate('from', null);
    d.showModal();
  }
  function download(p) {
    const from = dates.from ?? -Infinity;
    const to = dates.to ? dates.to + 86400000 - 1 : Infinity;
    const allServers = server === 'all';
    const rows = p.ops.filter((o) => o.t >= from && o.t <= to && (allServers || o.kind !== 'payout'));
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const money = (n) => n.toFixed(2).replace('.', ',');
    const csv = [['Операция', 'Дата', 'Тип', 'Описание', 'Клиент', 'Цена', 'Партнёрские', 'Резерв', 'Баланс'], ...rows.map((o) => [o.no || o.id, `${day(o.t)} ${time(o.t)}`, TAG[o.kind], o.kind === 'payout' ? METHODS.find(([id]) => id === o.method)[1] : o.kind === 'recalc' ? `Заказ ${o.ref}` : `${o.item} · ${o.qty} шт. · ${o.days} дн.`, o.client?.email || '', money(o.price), money(o.comm), money(o.reserve), money(o.bal)])].map((r) => r.map(cell).join(';')).join('\r\n');
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv' })), download: `partner-${p.id}.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
    $('[data-dialog]').close();
    toast(rows.length ? `Выгружено операций: ${num(rows.length)}` : 'За этот период операций нет');
  }
  function pay(p, f) {
    const sum = Math.round((+f.elements.sum.value || 0) * 100) / 100;
    const s = f.elements.sum;
    if (!(sum > 0) || sum > p.bal) { s.setCustomValidity(sum > p.bal ? `Не больше ${kop(p.bal)}` : 'Укажите сумму'); return s.reportValidity(); }
    if (!f.elements.req.value.trim()) { f.elements.req.setCustomValidity('Укажите реквизиты'); return f.elements.req.reportValidity(); }
    p.bal = Math.round((p.bal - sum) * 100) / 100;
    p.paid += sum;
    p.ops.unshift({ id: `#${10290000 + p.ops.length}`, kind: 'payout', t: Date.now(), price: 0, comm: -sum, reserve: p.reserve, bal: p.bal, method });
    $('[data-dialog]').close();
    drawSum(p);
    one.page = 1;
    drawOps(p);
    toast(`Выплата ${kop(sum)} отправлена`);
  }

  /* ---------- Подгонка под экран и маршруты ---------- */
  const draw = () => (partner ? drawOps(partner) : drawList());
  const found = () => (partner ? foundOps(partner) : foundPartners());
  function fit() {
    if (root.hidden) return;
    size = oneScreen.matches ? 40 : 20;
    const box = $('[data-scroll]');
    box.style.removeProperty('--pt-row');
    draw();
    const rows = [...box.querySelectorAll('tbody tr')];
    if (!oneScreen.matches || !rows.length || !box.clientHeight) return;
    const row1 = Math.max(...rows.map((r) => r.offsetHeight));
    const free = box.clientHeight - box.querySelector('thead').offsetHeight - (box.querySelector('tfoot')?.offsetHeight || 0) - 1;
    size = Math.max(3, Math.floor(free / row1));
    draw();
    // Остаток делим между строками, чтобы таблица доходила ровно до пагинации, без пустой полосы
    if (found().length >= size) box.style.setProperty('--pt-row', `${Math.floor(free / size)}px`);
  }
  const closeAll = (but) => root.querySelectorAll('.cp-dd').forEach((d) => {
    if (d === but) return;
    d.querySelector('.cp-dd__list').hidden = true;
    d.querySelector('[data-dd]').setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.pt .cp-dd')) closeAll();
    if (!e.target.closest('.pt .pt-date')) closeCals();
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    const calBtn = get('[data-cal]');
    if (calBtn) {
      const name = calBtn.dataset.cal;
      const pop = $(`[data-cal-pop="${name}"]`);
      const open = pop.hidden;
      closeCals();
      closeAll();
      if (!open) return;
      view[name] = dates[name] || dates.from || Date.now();
      drawCal(name);
      pop.hidden = false;
      return calBtn.setAttribute('aria-expanded', 'true');
    }
    const pop = get('[data-cal-pop]');
    if (pop) {
      const name = pop.dataset.calPop;
      const nav = get('[data-cal-nav]');
      if (nav) { const m = new Date(view[name]); view[name] = new Date(m.getFullYear(), m.getMonth() + +nav.dataset.calNav, 1).getTime(); return drawCal(name); }
      const d = get('[data-day]');
      if (d) return setDate(name, +d.dataset.day);
      if (get('[data-cal-today]')) return setDate(name, midnight(Date.now()));
      if (get('[data-cal-clear]')) return setDate(name, null);
      return;
    }
    const btn = get('[data-dd]');
    if (btn) {
      const box = btn.closest('.cp-dd');
      const l = box.querySelector('.cp-dd__list');
      closeAll(box);
      l.hidden = !l.hidden;
      return btn.setAttribute('aria-expanded', String(!l.hidden));
    }
    const set = get('[data-set]');
    if (set) {
      const box = set.closest('.cp-dd');
      box.querySelector('[data-dd] span').textContent = set.textContent;
      box.querySelector('[data-dd]').dataset.v = set.dataset.v;
      box.querySelectorAll('[data-set]').forEach((x) => x.setAttribute('aria-pressed', x === set));
      closeAll();
      if (set.dataset.set === 'server') { server = set.dataset.v; return; }
      if (set.dataset.set === 'method') { // способ выплаты в окне
        method = set.dataset.v;
        const req = $('[name="req"]');
        $('[data-req-label]').textContent = METHODS.find(([id]) => id === method)[4];
        req.value = method === 'wallet' ? partner.email : '';
        req.focus();
        return calc(partner);
      }
      list.level = set.dataset.v;
      list.page = 1;
      return fit();
    }
    const sort = get('[data-sort]');
    if (sort) {
      const k = sort.dataset.sort;
      list.dir = list.sort === k ? -list.dir : -1;
      list.sort = k;
      root.querySelectorAll('[data-sort]').forEach((b) => {
        b.classList.toggle('is-on', b === sort);
        b.parentElement.setAttribute('aria-sort', b === sort ? (list.dir < 0 ? 'descending' : 'ascending') : 'none');
      });
      list.page = 1;
      return drawList();
    }
    // Клик по строке партнёра — как по его email
    const tr = get('[data-open]');
    if (tr && !get('a')) { location.hash = `#partners/${tr.dataset.open}`; return; }
    const kind = get('[data-kind]');
    if (kind) { one.kind = kind.dataset.kind; one.page = 1; return fit(); }
    const to = get('[data-page]');
    if (to) {
      if (to.getAttribute('aria-disabled')) return;
      (partner ? one : list).page = +to.dataset.page;
      return draw();
    }
    if (get('[data-reset]')) {
      if (partner) { one.kind = 'all'; one.q = ''; } else { list.q = ''; list.level = 'all'; shell(); }
      $('[data-q]').value = '';
      return fit();
    }
    const cp = get('[data-copy]');
    if (cp) return navigator.clipboard?.writeText(cp.dataset.copy).then(() => toast(`${cp.dataset.what} скопирован`), () => toast('Не удалось скопировать', 'warn'));
    if (get('[data-pay]')) return partner.bal > 0 ? payDialog(partner) : toast('Нечего выплачивать: доступно 0 ₽', 'warn');
    if (get('[data-xls]')) return xlsDialog(partner);
    if (get('[data-all]')) { const s = $('[name="sum"]'); s.value = partner.bal; s.setCustomValidity(''); return calc(partner); }
    if (get('[data-close]')) return $('[data-dialog]').close();
    if (e.target.matches('[data-dialog]')) return e.target.close(); // клик по затемнению
  });
  root.addEventListener('input', (e) => {
    e.target.setCustomValidity?.('');
    if (e.target.name === 'sum') calc(partner);
    if (e.target.matches('[data-q]')) { (partner ? one : list).q = e.target.value; (partner ? one : list).page = 1; draw(); }
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.dataset.form === 'pay') return pay(partner, f);
    if (f.dataset.form === 'xls') return download(partner);
    (partner ? one : list).page = 1;
    draw();
  });
  let resizing;
  let width = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (root.hidden || (phone.matches && innerWidth === width)) return;
      width = innerWidth;
      fit();
    }, 150);
  });

  return function route() {
    const id = +location.hash.split('/')[1];
    const p = id ? byId(id) : null;
    const title = document.querySelector('[data-admin-title]');
    if (p) {
      if (partner !== p) { one.kind = 'all'; one.q = ''; one.page = 1; }
      partner = p;
      shellOne(p);
      drawSum(p);
      title.textContent = 'Партнёр';
    } else {
      partner = null;
      shell();
    }
    fit();
  };
}
