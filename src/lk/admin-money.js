import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast, lkIcon } from './shell.js';
import { LIST as CLIENTS } from './admin-clients.js';

/* ---------- Админка: денежные операции (#logger-2). Данные вымышленные ----------
   В старом списке один и тот же способ оплаты повторялся под разными именами
   («Bitcoin», «BTC (Bitcoin)», «Bitcoin (freekassa.ru)»…). Здесь способ и платёжный агрегатор
   разделены: в фильтре — короткий список способов, агрегатор виден в строке операции. */
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const rub = (n) => `${num(n)} ₽`;
const DAY = 86400000;
const NOW = Date.UTC(2026, 11, 5, 23, 59, 59);
const TODAY = Date.UTC(2026, 11, 5);
const dayOf = (t) => t - (t % DAY);
const stamp = (t) => { const d = new Date(t); return { date: `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`, time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}` }; };

// Способы и модули. Модули — названия платёжных модулей со старого сайта, как есть;
// один способ часто подключён несколькими модулями (напрямую и через агрегаторы)
const METHODS = [
  { id: 'order', label: 'Оплата заказа', group: 'orders', modules: ['order'] },
  { id: 'refund', label: 'Возврат за заказ', group: 'orders', modules: ['refund'] },
  { id: 'recalc', label: 'Перерасчёт заказа', group: 'orders', modules: ['recalc'] },
  { id: 'admin', label: 'Начислено вручную', group: 'orders', modules: ['admin deposit', 'admin_deposit', 'extra'] },
  { id: 'sbp', label: 'СБП', group: 'pay', modules: ['Fast payment system'] },
  { id: 'sberpay', label: 'SberPay', group: 'pay', modules: ['SberPay'] },
  { id: 'card', label: 'Банковская карта', group: 'pay', modules: ['Bank cards / Google Pay', 'Bank cards RUB', 'Cashless payment', 'Credit card USD/EUR', 'VISA / MasterCard USD', 'Visa/Mastercard (Free-kassa)', 'Visa/Mastercard (Robokassa)', 'VISA/MasterCard - KZT', 'VISA/MasterCard - UAH', 'VISA/MasterCard - USD', 'Visa/Mastercard Robokassa', 'VISA/MASTERCARD RUB', 'Visa/Mastercard RUB Free-kassa', 'Visa/Mastercard RUB Robokassa', 'VISA/MasterCard/MIR - RUB', 'VISA/MasterCard/MIR - RUB (tinkoff)'] },
  { id: 'crypto', label: 'Криптовалюта', group: 'pay', modules: ['Cryptocurrency', 'Cryptocurrency (coinbase.com)', 'Binance (freekassa.ru)', 'Bitcoin', 'Bitcoin (Free-kassa)', 'Bitcoin (freekassa.ru)', 'Bitcoin Cash (freekassa.ru)', 'BTC (Bitcoin)', 'ETH (Ethereum)', 'Ethereum (freekassa.ru)', 'Litecoin', 'Litecoin (Free-kassa)', 'Litecoin (freekassa.ru)', 'LTC (Litecoin)', 'Tether USDT', 'Tether USDT (Free-kassa)', 'USDT (Tether TRC20)', 'USDT (TRC20)', 'USDT ERC20 (freekassa.ru)', 'USDT TRC20', 'USDT TRC20 (freekassa.ru)', 'USDT TRC20 (oplata.info)'] },
  { id: 'fkwallet', label: 'FKWallet', group: 'pay', modules: ['FKWallet RUB', 'FKWallet RUB (freekassa.ru)', 'FK WALLET RUB', 'Fk wallet (Free-kassa)', 'FKWallet USD', 'FKWallet USD (freekassa.ru)'] },
  { id: 'yoomoney', label: 'ЮMoney', group: 'pay', modules: ['Yoomoney', 'Yoomoney (enot)', 'Yoomoney (Free-kassa)', 'IOMoney', 'Yandex.Money', 'Yandex.Money2'] },
  { id: 'qiwi', label: 'Qiwi', group: 'pay', modules: ['Qiwi', 'Qiwi (lava.ru)', 'Qiwi (Robokassa)', 'Robokassa – Qiwi'] },
  { id: 'payeer', label: 'Payeer', group: 'pay', modules: ['Payeer', 'Payeer (oplata.info)'] },
  { id: 'pm', label: 'Perfect Money', group: 'pay', modules: ['Perfect Money USD', 'Perfect Money (oplata.info)'] },
  { id: 'webmoney', label: 'WebMoney', group: 'pay', modules: ['WebMoney', 'WebMoney (oplata.info)', 'WebMoney WMT', 'WebMoney WMZ', 'WMR (Oplata.info)', 'WMZ (Oplata.info)'] },
  { id: 'advcash', label: 'AdvCash / Volet', group: 'pay', modules: ['AdvCash', 'AdvCash (oplata.info)', 'ADVCASH USD', 'Volet'] },
  { id: 'paypal', label: 'PayPal', group: 'pay', modules: ['Paypal', 'Paypal (Oplata.info)'] },
  { id: 'multi', label: 'Агрегаторы (разные способы)', group: 'pay', modules: ['Freekassa (+ 20 payment methods)', 'Enot.io (+ 11 payment methods)', 'Enot.io – IOMoney + 11 payment methods', 'Oplata.info (all payment methods)'] },
];
const LABEL = Object.fromEntries(METHODS.map((m) => [m.id, m.label]));
const MOD = Object.fromEntries(METHODS.map((m) => [m.id, m.modules]));
const PAY_MIX = ['sbp', 'sbp', 'sbp', 'sbp', 'card', 'card', 'card', 'crypto', 'crypto', 'crypto', 'fkwallet', 'fkwallet', 'yoomoney', 'sberpay', 'qiwi', 'payeer', 'pm', 'webmoney', 'advcash', 'paypal', 'multi'];

// Генерируем от старых к новым, чтобы баланс после операции сходился по каждому клиенту
let seed = 7;
const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
const PEOPLE = CLIENTS.filter((c) => c.email).filter((_, i) => i % 23 === 0).slice(0, 70);
const wallet = new Map();
const OPS = [];
let orderNo = 585900;
let t = NOW - 46 * DAY;
for (let i = 0; i < 1100; i++) {
  t += 1200000 + rnd(4800000);
  if (t > NOW - 120000) break;
  const client = PEOPLE[rnd(PEOPLE.length)];
  const bal = wallet.get(client.id) ?? 0;
  const op = { t, client, ok: true };
  const r = rnd(100);
  if (bal >= 150 && r < 52) {
    Object.assign(op, { kind: 'out', method: 'order', module: 'order', amount: Math.min(bal, [167, 185, 316, 581, 765, 850, 1105, 1700, 2080, 2600][rnd(10)]), order: ++orderNo });
  } else if (r < 56 && OPS.some((o) => o.client === client && o.method === 'order')) {
    const last = [...OPS].reverse().find((o) => o.client === client && o.method === 'order');
    const recalc = rnd(2);
    Object.assign(op, { kind: 'in', method: recalc ? 'recalc' : 'refund', module: recalc ? 'recalc' : 'refund', amount: recalc ? Math.round(last.amount * (0.3 + rnd(60) / 100)) : last.amount, order: last.order, item: recalc ? 1399000 + rnd(900) : 0 });
  } else if (r < 58) {
    Object.assign(op, { kind: 'in', method: 'admin', module: MOD.admin[rnd(3)], amount: [100, 300, 500][rnd(3)], note: 'бонус за отзыв' });
  } else {
    const method = PAY_MIX[rnd(PAY_MIX.length)];
    const list = MOD[method];
    Object.assign(op, { kind: 'in', method, module: list[rnd(list.length)], amount: [100, 300, 500, 750, 1000, 1500, 2550, 3200, 5000, 10000, 15500][rnd(11)] });
    // Часть попыток оплаты не завершается: клиент закрыл страницу платёжки. Повтор — через пару минут
    if (rnd(5) === 0) {
      OPS.push({ ...op, ok: false, bal });
      op.t = t += 30000 + rnd(150000);
    }
  }
  op.bal = bal + (op.kind === 'in' ? op.amount : -op.amount);
  wallet.set(client.id, op.bal);
  OPS.push(op);
}
OPS.reverse().forEach((o, i) => Object.assign(o, { id: 10279299 - i }, stamp(o.t)));

const TYPES = [['all', 'Все операции'], ['in', 'Пополнения'], ['out', 'Списания']];
const STATUS = [['all', 'Все статусы'], ['ok', 'Проведена'], ['fail', 'Не завершена']];
const PERIODS = [['all', 'За всё время'], ['today', 'Сегодня'], ['yesterday', 'Вчера'], ['7', 'Последние 7 дней'], ['30', 'Последние 30 дней'], ['custom', 'Свой период']];
const PER = [10, 20, 30, 50, 100, 200, 500].map((n) => [String(n), String(n)]);
const ALL_MODULES = METHODS.reduce((n, m) => n + m.modules.length, 0);
// Список «Модуль»: поиск, разделы, способ (выбирает все его модули) и сами модули под ним
const moduleList = () => `<li class="mo-list__find"><input class="input" type="search" placeholder="Найти модуль" aria-label="Найти модуль" data-mod-q /></li>
  <li><button type="button" class="cp-dd__opt" data-set="method" data-v="all" data-label="Все модули" aria-pressed="true">Все модули <i>${ALL_MODULES}</i></button></li>
  ${[['orders', 'Операции с заказами'], ['pay', 'Пополнение баланса']].map(([g, title]) => `<li class="mo-list__group" role="presentation">${title}</li>
  ${METHODS.filter((m) => m.group === g).map((m) => `<li data-m="${m.id}"><button type="button" class="cp-dd__opt mo-opt--method" data-set="method" data-v="${m.id}" data-label="${esc(m.label)}" aria-pressed="false">${esc(m.label)}${m.modules.length > 1 ? ` <i>${m.modules.length}</i>` : ''}</button></li>
  ${m.modules.length > 1 || m.modules[0] !== m.id ? m.modules.map((x) => `<li data-m="${m.id}" data-mod="${esc(x.toLowerCase())}"><button type="button" class="cp-dd__opt mo-opt--mod" data-set="method" data-v="m:${esc(x)}" data-label="${esc(x)}" aria-pressed="false">${esc(x)}</button></li>`).join('') : ''}`).join('')}`).join('')}
  <li class="mo-list__none" hidden>Ничего не нашлось</li>`;
const CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);

function slots(page, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (page >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, page - 1, page, page + 1, 0, all];
}

export function mountMoney(root) {
  const pageSize = createPageSize(root, "money", () => { page = 1; fit(); });
  const dd = (name, list, value, label) => `<div class="cp-dd mo-dd mo-dd--${name}"><button type="button" class="cp-dd__btn" aria-haspopup="true" aria-expanded="false" aria-label="${label}" data-mo-dd><span>${list.find(([id]) => id === value)[1]}</span><span class="cp-dd__chev" aria-hidden="true">${CHEV}</span></button>
    <ul class="cp-dd__list mo-list" hidden>${list.map(([id, txt]) => (id.startsWith('-') ? `<li class="mo-list__group" role="presentation">${txt}</li>` : `<li><button type="button" class="cp-dd__opt" data-set="${name}" data-v="${id}" aria-pressed="${id === value}">${txt}</button></li>`)).join('')}</ul></div>`;
  root.innerHTML = `<div class="mo"><section class="lk-card sv-card mo-card" aria-label="Денежные операции">
    <form class="mo-tools" role="search">
      <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="ID операции, ID клиента, email или № заказа" aria-label="Поиск по ID операции, ID клиента, email или номеру заказа" data-q /></label>
      <button type="submit" class="btn btn--primary mo-find">Найти</button>
      <button type="button" class="btn lk-btn2 mo-export" data-export>${lkIcon('download')}<span>Выгрузить CSV</span></button>
    </form>
    <div class="mo-filters">
      ${dd('type', TYPES, 'all', 'Тип операции')}
      <div class="cp-dd mo-dd mo-dd--method"><button type="button" class="cp-dd__btn" aria-haspopup="true" aria-expanded="false" aria-label="Модуль" data-mo-dd><span>Все модули</span><span class="cp-dd__chev" aria-hidden="true">${CHEV}</span></button><ul class="cp-dd__list mo-list" hidden>${moduleList()}</ul></div>
      ${dd('period', PERIODS, 'all', 'Период')}
      <div class="mo-range" data-range hidden><label><span>с</span><input class="input" type="date" data-from min="${isoDay(NOW - 60 * DAY)}" max="${isoDay(NOW)}" aria-label="Начало периода" /></label><label><span>по</span><input class="input" type="date" data-to min="${isoDay(NOW - 60 * DAY)}" max="${isoDay(NOW)}" aria-label="Конец периода" /></label></div>
      ${dd('status', STATUS, 'all', 'Статус операции')}
      <button type="button" class="mo-clear" data-clear hidden>Сбросить фильтры</button>
      <div class="mo-per" data-page-size-legacy><span>Показать по</span>${dd('per', PER, '10', 'Показать по')}</div>
    </div>
    <dl class="mo-sum" aria-live="polite" data-sum></dl>
    <div class="mo-scroll" data-scroll><table class="mo-table"><thead><tr><th scope="col">Операция</th><th scope="col">Клиент</th><th scope="col">Назначение</th><th scope="col" class="mo-r">Сумма</th><th scope="col" class="mo-r">Баланс после</th><th scope="col">Статус</th></tr></thead><tbody data-rows></tbody></table>
      <div class="ba-empty" data-empty hidden><p>Операций не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div></div>
    <nav class="ba-pager mo-pager" aria-label="Страницы списка"><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav>
  </section></div>`;
  const $ = (q) => root.querySelector(q);
  const phone = matchMedia('(max-width: 767px)');
  const START = { q: '', type: 'all', method: 'all', period: 'all', status: 'all', from: '', to: '' };
  const filter = { ...START, per: '10' };
  let page = 1;
  let size = pageSize.value;

  function span() {
    const p = filter.period;
    if (p === 'today') return [TODAY, TODAY + DAY];
    if (p === 'yesterday') return [TODAY - DAY, TODAY];
    if (p === '7' || p === '30') return [TODAY - (+p - 1) * DAY, TODAY + DAY];
    if (p === 'custom') {
      const a = filter.from ? Date.parse(filter.from) : 0;
      const b = filter.to ? Date.parse(filter.to) + DAY : Infinity;
      return a <= b ? [a, b] : [b - DAY, a + DAY];
    }
    return [0, Infinity];
  }
  const found = () => {
    const q = filter.q.trim().toLowerCase().replace(/^#/, '');
    const [a, b] = span();
    return OPS.filter((o) => (filter.type === 'all' || o.kind === filter.type)
      && (filter.method === 'all' || (filter.method.startsWith('m:') ? o.module === filter.method.slice(2) : o.method === filter.method))
      && (filter.status === 'all' || o.ok === (filter.status === 'ok'))
      && o.t >= a && o.t < b
      && (!q || String(o.id) === q || String(o.client.id) === q || o.client.email.includes(q) || String(o.order || '') === q || String(o.item || '') === q));
  };

  const purpose = (o) => {
    if (o.method === 'order') return `Заказ ${o.order}`;
    if (o.method === 'refund') return `Заказ ${o.order} отменён`;
    if (o.method === 'recalc') return `Заказ ${o.order}, позиция ${o.item}`;
    return o.note ? `${o.module} · ${o.note}` : o.module;
  };
  const row = (o) => `<tr class="${o.ok ? '' : 'is-fail'}">
    <td class="mo-id"><b>${o.id}</b><small>${o.date}, ${o.time}</small></td>
    <td class="mo-client"><a href="#clients/${o.client.id}" title="Открыть карточку клиента">${o.client.id}</a><small title="${esc(o.client.email)}">${esc(o.client.email)}</small></td>
    <td class="mo-what"><span>${LABEL[o.method]}</span><small>${esc(purpose(o))}</small></td>
    <td class="mo-r mo-amount ${o.kind === 'in' ? 'is-in' : 'is-out'}"><b>${o.kind === 'in' ? '+' : '−'}${rub(o.amount)}</b></td>
    <td class="mo-r mo-bal">${o.ok ? rub(o.bal) : '<span class="sv-none" title="Баланс не менялся">—</span>'}</td>
    <td class="mo-st"><span class="mo-pill${o.ok ? ' is-ok' : ''}">${o.ok ? 'Проведена' : 'Не завершена'}</span></td>
  </tr>`;

  function draw() {
    const list = found();
    const okIn = list.filter((o) => o.ok && o.kind === 'in');
    const okOut = list.filter((o) => o.ok && o.kind === 'out');
    const fails = list.length - okIn.length - okOut.length;
    const total = (arr) => arr.reduce((s, o) => s + o.amount, 0);
    $('[data-sum]').innerHTML = list.length ? `<div class="is-in"><dt>Пополнения</dt><dd>+${rub(total(okIn))}<small>${num(okIn.length)} шт.</small></dd></div>
      <div class="is-out"><dt>Списания</dt><dd>−${rub(total(okOut))}<small>${num(okOut.length)} шт.</small></dd></div>
      <div><dt>Не завершены</dt><dd>${num(fails)}<small>не изменили баланс</small></dd></div>` : '';
    const per = pageSize.value;
    const all = Math.max(1, Math.ceil(list.length / per));
    page = Math.min(page, all);
    const from = phone.matches ? 0 : (page - 1) * per;
    const rows = list.slice(from, page * per);
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('.mo-table').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-count]').textContent = list.length ? (phone.matches ? `Показано ${num(rows.length)} из ${num(list.length)}` : `Операции ${num(from + 1)}–${num(from + rows.length)} из ${num(list.length)}`) : '';
    const arrow = (to, label, ic) => `<button type="button" class="ba-page ba-page--arrow" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
    const rest = Math.min(per, list.length - rows.length);
    $('[data-pages]').innerHTML = all === 1 ? ''
      : phone.matches ? (rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : '')
      : arrow(page - 1, 'Предыдущая страница', 'arrowLeft') + slots(page, all).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('') + arrow(page + 1, 'Следующая страница', 'arrowRight');
    $('[data-clear]').hidden = Object.keys(START).every((k) => filter[k] === START[k]);
    $('[data-export]').disabled = !list.length;
  }

  function fit() {
    if (root.hidden) return; size = pageSize.value; draw();
  }

  const closeAll = (but) => root.querySelectorAll('.cp-dd').forEach((d) => {
    if (d === but) return;
    d.querySelector('.cp-dd__list').hidden = true;
    d.querySelector('[data-mo-dd]').setAttribute('aria-expanded', 'false');
  });
  const choose = (name, v) => {
    filter[name] = v;
    const box = root.querySelector(`.mo-dd--${name}`);
    box.querySelectorAll('[data-set]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === v));
    const opt = [...box.querySelectorAll('[data-set]')].find((x) => x.dataset.v === v);
    box.querySelector('[data-mo-dd] span').textContent = opt.dataset.label || opt.textContent;
    box.querySelector('[data-mo-dd]').classList.toggle('is-set', name !== 'per' && v !== 'all');
    if (name === 'period') {
      $('[data-range]').hidden = v !== 'custom';
      if (v === 'custom' && !filter.from) {
        filter.from = $('[data-from]').value = isoDay(TODAY - 6 * DAY);
        filter.to = $('[data-to]').value = isoDay(TODAY);
      }
      if (v !== 'custom') filter.from = filter.to = $('[data-from]').value = $('[data-to]').value = '';
    }
  };

  document.addEventListener('click', (e) => { if (!e.target.closest('.mo .cp-dd')) closeAll(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    const btn = get('[data-mo-dd]');
    if (btn) {
      const box = btn.closest('.cp-dd');
      const list = box.querySelector('.cp-dd__list');
      closeAll(box);
      list.hidden = !list.hidden;
      btn.setAttribute('aria-expanded', String(!list.hidden));
      if (!list.hidden) list.querySelector('[data-mod-q]')?.focus();
      return;
    }
    const set = get('[data-set]');
    if (set) {
      choose(set.dataset.set, set.dataset.v);
      closeAll();
      page = 1;
      if (set.dataset.v === 'custom') $('[data-from]').focus();
      return fit();
    }
    const to = get('[data-page]');
    if (to) {
      if (to.getAttribute('aria-disabled') || +to.dataset.page === page) return;
      page = +to.dataset.page;
      return draw();
    }
    if (get('[data-reset], [data-clear]')) {
      $('[data-q]').value = filter.q = '';
      ['type', 'method', 'period', 'status'].forEach((k) => choose(k, 'all'));
      const mq = $('[data-mod-q]');
      mq.value = '';
      mq.dispatchEvent(new Event('input', { bubbles: true }));
      page = 1;
      return draw();
    }
    if (get('[data-export]')) {
      const list = found();
      const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
      const lines = [['ID', 'Дата', 'Время', 'ID клиента', 'Email', 'Тип', 'Способ', 'Модуль и подробности', 'Сумма', 'Баланс после', 'Статус'].map(cell).join(';'),
        ...list.map((o) => [o.id, o.date, o.time, o.client.id, o.client.email, o.kind === 'in' ? 'Пополнение' : 'Списание', LABEL[o.method], purpose(o), (o.kind === 'in' ? '' : '-') + o.amount, o.ok ? o.bal : '', o.ok ? 'Проведена' : 'Не завершена'].map(cell).join(';'))];
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' })), download: `operations-${isoDay(NOW)}.csv` });
      a.click();
      URL.revokeObjectURL(a.href);
      return toast(`Выгружено операций: ${num(list.length)}`);
    }
  });
  root.addEventListener('change', (e) => {
    if (!e.target.matches('[data-from], [data-to]')) return;
    filter.from = $('[data-from]').value;
    filter.to = $('[data-to]').value;
    page = 1;
    draw();
  });
  // Поиск внутри списка модулей: показываем подходящие модули и их способ
  root.addEventListener('input', (e) => {
    if (!e.target.matches('[data-mod-q]')) return;
    const q = e.target.value.trim().toLowerCase();
    const list = e.target.closest('.mo-list');
    const hit = new Set();
    list.querySelectorAll('[data-mod]').forEach((li) => { li.hidden = !!q && !li.dataset.mod.includes(q); if (!li.hidden) hit.add(li.dataset.m); });
    METHODS.forEach((m) => {
      const own = !q || m.label.toLowerCase().includes(q) || m.modules.some((x) => x.toLowerCase().includes(q));
      list.querySelectorAll(`[data-m="${m.id}"]:not([data-mod])`).forEach((li) => { li.hidden = !own; });
      if (own && q && m.label.toLowerCase().includes(q)) list.querySelectorAll(`[data-m="${m.id}"][data-mod]`).forEach((li) => { li.hidden = false; });
    });
    list.querySelectorAll('.mo-list__group, [data-v="all"]').forEach((li) => { (li.closest('li') || li).hidden = !!q; });
    list.querySelector('.mo-list__none').hidden = !q || !!list.querySelector('[data-m]:not([hidden])');
  });
  const search = () => { filter.q = $('[data-q]').value; page = 1; draw(); };
  $('form').addEventListener('submit', (e) => { e.preventDefault(); search(); });
  $('[data-q]').addEventListener('input', search);
  let resizing;
  let width = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (phone.matches && innerWidth === width) return; // на телефоне меняется только высота
      width = innerWidth;
      page = 1;
      fit();
    }, 150);
  });
  let shown = false;
  return function route() {
    if (!shown) fit();
    shown = true;
  };
}
