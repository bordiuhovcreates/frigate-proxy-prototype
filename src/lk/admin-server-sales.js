import { icon } from '../icons.js'; // сервер: партнёрские продажи — вознаграждение, выплата, операции
import { createPageSize } from './list-page-size.js';
import { toast, lkIcon } from './shell.js';
import './admin-server-sales.css';

/* Данные демонстрационные: вымышленные заказы и e-mail. Выплата и резерв без сервера. */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const money = (n) => `${new Intl.NumberFormat('ru-RU').format(n)}\u00a0₽`;
const SHARE = 75;
const SUM = { reward: 12496559, paid: 10903985, reserve: 8335, reserveCalc: 477772 };
const OPS = [['Моб. приват прокси', true, '30 мин.'], ['Мобильные элитные прокси', false, '30 дн.'], ['Мобильные shared прокси', true, '7 дн.'], ['Моб. приват прокси', false, '14 дн.']];
const PRICES = [0, 390, 1490, 0, 2990, 790, 4500, 0, 250];
const HEAD = ['ID', 'Дата', 'Операция', 'Цена', 'Партнёрские', 'Резерв', 'Баланс'];

function salesOf(s) {
  let balance = SUM.reward - SUM.paid - SUM.reserveCalc;
  return Array.from({ length: 64 }, (_, i) => {
    const k = s.id + i * 7;
    const [op, cart, term] = OPS[k % OPS.length];
    const price = PRICES[k % PRICES.length];
    const d = new Date(2026, 11, 10, 18, 34 - i * 97);
    const row = {
      id: 586883 - i * 3, op, cart, term, price,
      qty: k % 5 === 0 ? 3 : 1,
      email: `client${(k % 17) + 1}@example.com`,
      date: d.toLocaleDateString('ru-RU'),
      time: d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      discount: price === 0 && i % 2 === 0 ? 100 : 0,
      reward: Math.round((price * SHARE) / 100),
      reserve: SUM.reserveCalc,
      balance,
    };
    balance -= row.reward;
    return row;
  });
}

export function serverSales(root, { server: s }) {
  const token = {};
  root._srvView = token;
  const all = salesOf(s);
  const available = SUM.reward - SUM.paid - SUM.reserve;
  let query = '';
  let page = 1;
  const card = (title, value, notes = '', cls = '') => `<div class="lk-card srv-sales__stat${cls}"><dt>${title}</dt><dd>${money(value)}</dd>${notes}</div>`;

  root.innerHTML = `<div class="srv-view srv-sales">
    <div class="srv-view__top"><a class="btn lk-btn2" href="#servers/view/${s.id}">${icon('arrowLeft')}<span>К серверу</span></a></div>
    <dl class="srv-sales__sum">
      ${card('Партнёрское вознаграждение', SUM.reward)}
      ${card('Выплачено', SUM.paid)}
      ${card('Резерв', SUM.reserve, `<dd class="srv-sales__note">осталось добавить ${money(0)}</dd><dd class="srv-sales__note">по расчёту ${money(SUM.reserveCalc)} — значение в базе не пересчитано</dd>`)}
      ${card('Доступно к выплате', available, '', ' is-main')}
    </dl>
    <section class="lk-card srv-sales__pay" aria-labelledby="srv-pay-title">
      <h2 id="srv-pay-title">Запрос выплаты</h2>
      <form class="srv-sales__form" novalidate data-pay data-selection-panel>
        <label class="srv-sales__method"><span>Способ выплаты</span><select class="input" name="method"><option>Личный Кошелёк (email) - 0%</option></select>${icon('chevron')}</label>
        <label><span>Номер кошелька</span><input class="input" name="wallet" value="700000000001" autocomplete="off" aria-describedby="srv-pay-error" /></label>
        <button type="submit" class="btn btn--primary">Выплатить</button>
        <p class="srv-sales__error" id="srv-pay-error" role="alert" hidden></p>
      </form>
    </section>
    <section class="lk-card srv-view__card" aria-label="Операции партнёрских продаж">
      <div class="srv-modems__bar">
        <form class="srv-sales__search" role="search" data-find><label class="px-search"><span>${icon('search')}</span><input class="input" type="search" name="q" placeholder="№ или email" aria-label="Поиск по номеру заказа или email" /></label><button type="submit" class="btn btn--primary">Найти</button></form>
        <button type="button" class="btn lk-btn2" data-export>${lkIcon('download')}<span>Выгрузить операции</span></button>
      </div>
      <p class="srv-modems__note">Начисления показаны до перерасчётов, корректировки — отдельными списаниями. Итог учитывает текущую стоимость заказов. Баланс — доступная сумма после резерва.</p>
      <div class="srv-sales__table" role="table" aria-label="Операции" data-table>
        <div class="srv-sales__head" role="row">${HEAD.map((t) => `<span role="columnheader">${t}</span>`).join('')}</div>
        <div class="srv-sales__body" role="rowgroup" data-rows></div>
      </div>
      <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div>
      <nav class="ba-pager" aria-label="Страницы операций" data-pager><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav>
    </section>
  </div>`;

  const view = root.firstElementChild; // обработчики вешаем на сам раздел, они исчезают вместе с ним
  const $ = (q) => view.querySelector(q);
  const phone = matchMedia('(max-width: 767px)');
  const size = createPageSize(root, 'srv-sales', () => { page = 1; render(); });
  const found = () => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return q ? all.filter((r) => `${r.id} ${r.email}`.includes(q)) : all;
  };
  const xs = (t) => `<span class="srv-view__xs">${t}</span>`;
  const row = (r) => `<div class="srv-sales__row" role="row">
      <span class="srv-sales__id" role="cell">#${r.id}</span>
      <span class="srv-sales__date" role="cell">${r.date}<small>${r.time}</small></span>
      <span class="srv-sales__op" role="cell"><b>${r.op}${r.cart ? ' <i>(корзина)</i>' : ''}</b><small>${r.qty} шт. · ${r.term}</small><small>${esc(r.email)}</small></span>
      <span class="srv-sales__price" role="cell">${money(r.price)}${r.discount ? `<small>−${r.discount}%</small>` : ''}</span>
      <span class="srv-sales__reward" role="cell">${xs('Партнёрские')}<b>${money(r.reward)}</b><small>${SHARE}%</small></span>
      <span class="srv-sales__reserve" role="cell">${xs('Резерв')}${money(r.reserve)}</span>
      <span class="srv-sales__balance" role="cell">${xs('Баланс')}<b>${money(r.balance)}</b></span>
    </div>`;

  function render() {
    if (root._srvView !== token) return; // раздел уже закрыт
    const list = found();
    const per = size.value;
    const pages = Math.max(1, Math.ceil(list.length / per));
    page = Math.min(page, pages);
    const from = phone.matches ? 0 : (page - 1) * per;
    const rows = list.slice(from, page * per);
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('[data-table]').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-pager]').hidden = !list.length;
    $('[data-count]').textContent = phone.matches ? `Показано ${rows.length} из ${list.length}` : `Операции ${from + 1}–${from + rows.length} из ${list.length}`;
    const rest = Math.min(per, list.length - rows.length);
    const btn = (to, label, inner, cls) => `<button type="button" class="ba-page ${cls}" data-page="${to}" aria-label="${label}"${to < 1 || to > pages ? ' aria-disabled="true"' : ''}${cls === 'ba-page--num' && to === page ? ' aria-current="page"' : ''}>${inner}</button>`;
    const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
    $('[data-pages]').innerHTML = phone.matches
      ? rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : ''
      : pages === 1 ? '' : btn(page - 1, 'Предыдущая страница', icon('arrowLeft'), 'ba-page--arrow') + nums.map((n, i) => `${n - nums[i - 1] > 1 ? '<span class="ba-page" aria-hidden="true">…</span>' : ''}${btn(n, `Страница ${n}`, n, 'ba-page--num')}`).join('') + btn(page + 1, 'Следующая страница', icon('arrowRight'), 'ba-page--arrow');
  }

  const fail = (text) => {
    $('[data-pay] [name="wallet"]').setAttribute('aria-invalid', String(!!text));
    $('.srv-sales__error').textContent = text;
    $('.srv-sales__error').hidden = !text;
  };
  $('[data-pay]').addEventListener('submit', (e) => {
    e.preventDefault();
    const { wallet } = e.target.elements;
    if (!wallet.value.trim()) { fail('Укажите номер кошелька'); wallet.focus(); return; }
    fail('');
    toast('Заявка на выплату создана');
  });
  $('[data-pay]').addEventListener('input', () => fail(''));
  $('[data-find]').addEventListener('submit', (e) => { e.preventDefault(); query = e.target.elements.q.value; page = 1; render(); });
  $('[data-find] input').addEventListener('input', (e) => { query = e.target.value; page = 1; render(); });
  view.addEventListener('click', (e) => {
    const to = e.target.closest('button[data-page]');
    if (to && !to.getAttribute('aria-disabled')) { page = Number(to.dataset.page); render(); if (!phone.matches) $('[data-table]').scrollIntoView({ block: 'nearest' }); }
    if (e.target.closest('[data-reset]')) { query = $('[data-find] input').value = ''; page = 1; render(); }
    if (e.target.closest('[data-export]')) {
      const csv = [HEAD, ...found().map((r) => [r.id, `${r.date} ${r.time}`, `${r.op}, ${r.qty} шт., ${r.term}, ${r.email}`, r.price, r.reward, r.reserve, r.balance])]
        .map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv' })), download: `partner-sales-${s.id}.csv` });
      link.click();
      URL.revokeObjectURL(link.href);
    }
  });
  phone.addEventListener('change', render);
  render();
}
