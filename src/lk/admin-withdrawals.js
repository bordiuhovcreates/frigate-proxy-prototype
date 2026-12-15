import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { openMenu, toast } from './shell.js';
import { LIST as CLIENTS } from './admin-clients.js';

// Только демонстрационные записи. Реальную выплату и её статус подтверждает сервер.
const METHODS = ['USDT TRC20', 'Личный кошелёк', 'Безналичный расчёт', 'СБП'];
const STATUSES = ['Все заявки', 'Не оплачено', 'Оплачено'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rub = (n) => `${new Intl.NumberFormat('ru-RU').format(n)} ₽`;
const date = (t) => new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Moscow' }).format(t);
const DAY = 86400000;
const START = Date.UTC(2026, 11, 3, 7, 25);
const PEOPLE = CLIENTS.filter((c) => c.email).slice(0, 12);

export function mountWithdrawals(root) {
  const pageSize = createPageSize(root, 'withdrawals', () => { page = 1; render(); });
  const phone = matchMedia('(max-width: 767px)');
  const items = Array.from({ length: 94 }, (_, i) => ({
    id: 7100 - i, created: START - i * DAY, client: PEOPLE[i % PEOPLE.length],
    amount: 6476 + (i * 7919 + 11266) % 36000, method: i % 4,
    wallet: [`DEMO-TRC20-WALLET-${String(i % 12 + 1).padStart(3, '0')}`, `DEMO-WALLET-${i % 12 + 1}`, `DEMO-ACCOUNT-${i % 12 + 1}`, `Демо Банк · +7 (000) 000-00-${String(i % 100).padStart(2, '0')}`][i % 4],
    paid: i !== 0 && i % 19 !== 0, paidAt: START - i * DAY + 3600000,
  }));
  let status = STATUSES[0], query = '', page = 1;
  root.innerHTML = `<div class="wd">
    <dl class="sv-sum wd-summary" data-summary></dl>
    <section class="lk-card wd-card" aria-label="Список заявок">
      <form class="wd-tools" role="search">
        <label class="wd-search"><span class="sr-only">Найти по пользователю, номеру заявки или реквизитам</span><input class="input" type="search" name="query" placeholder="Пользователь, ID или реквизиты" /></label>
        <button type="button" class="btn lk-btn2 wd-filter" data-filter aria-haspopup="dialog"><span data-filter-label>Все заявки</span>${icon('chevron')}</button>
        <button type="submit" class="btn btn--primary">Фильтр</button>
        <button type="button" class="btn lk-btn2" data-reset hidden>Сбросить</button>
      </form>
      <p class="wd-count" data-count role="status"></p>
      <table class="wd-table"><caption class="sr-only">Заявки на вывод средств</caption><thead><tr>${['Дата заявки', 'Пользователь', 'Сумма', 'Кошелёк / реквизиты', 'Платёжная система', 'Статус'].map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody data-rows></tbody></table>
      <div class="ba-empty" data-empty hidden><p>Заявки не найдены</p><button type="button" class="btn lk-btn2" data-reset>Показать все заявки</button></div>
      <nav class="ba-pager" data-pager aria-label="Страницы заявок"></nav>
    </section>
    <dialog class="ba-dialog px-dialog sv-dialog wd-dialog" aria-labelledby="wd-title"></dialog>
  </div>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('dialog');
  function render() {
    const waiting = items.filter((o) => !o.paid);
    $('[data-summary]').innerHTML = `<div><dt>Ожидают оплаты</dt><dd>${waiting.length}</dd></div><div><dt>К выплате</dt><dd>${rub(waiting.reduce((n, o) => n + o.amount, 0))}</dd></div><div><dt>Оплачено заявок</dt><dd>${items.length - waiting.length}</dd></div>`;
    const q = query.toLowerCase().trim();
    const list = items.filter((o) => (status === STATUSES[0] || o.paid === (status === STATUSES[2])) && `${o.id} ${o.client.email} ${o.wallet}`.toLowerCase().includes(q));
    const total = Math.max(1, Math.ceil(list.length / pageSize.value));
    page = Math.min(page, total);
    const rows = list.slice(phone.matches ? 0 : (page - 1) * pageSize.value, page * pageSize.value);
    $('[data-rows]').innerHTML = rows.map((o) => `<tr>
      <td data-label="Дата заявки"><span>${date(o.created)}</span><small>Заявка #${o.id}</small></td>
      <td data-label="Пользователь"><a href="#clients/${o.client.id}">${esc(o.client.email)}</a></td>
      <td data-label="Сумма"><strong>${rub(o.amount)}</strong>${o.method === 0 ? `<small>${(o.amount / 83).toLocaleString('ru-RU', { maximumFractionDigits: 2, minimumFractionDigits: 2 })} USDT</small>` : ''}</td>
      <td data-label="Реквизиты"><span class="wd-wallet">${esc(o.wallet)}</span><button type="button" class="wd-copy" data-copy="${o.id}" aria-label="Скопировать реквизиты заявки ${o.id}">${icon('copy')}</button></td>
      <td data-label="Платёжная система">${METHODS[o.method]}</td>
      <td data-label="Статус">${o.paid ? `<span class="wd-paid">${icon('checkCircle')}Оплачено</span><small>${date(o.paidAt)}</small>` : `<button type="button" class="btn btn--primary btn--sm" data-pay="${o.id}">Оплатить</button>`}</td>
    </tr>`).join('');
    $('.wd-table').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-count]').textContent = `Найдено: ${list.length}`;
    $('[data-reset]').hidden = !query && status === STATUSES[0];
    const button = (p, label, disabled = false) => `<button type="button" class="ba-page" data-page="${p}"${disabled ? ' disabled' : ''}${p === page ? ' aria-current="page"' : ''}>${label}</button>`;
    $('[data-pager]').innerHTML = `<p class="ba-pager__count">${list.length ? `${phone.matches ? 'Показано' : 'Заявки'} ${phone.matches ? rows.length : `${(page - 1) * pageSize.value + 1}–${Math.min(page * pageSize.value, list.length)}`} из ${list.length}` : ''}</p><div class="ba-pager__pages">${phone.matches ? page < total ? `<button type="button" class="btn lk-btn2" data-page="${page + 1}">Показать ещё</button>` : '' : total > 1 ? button(page - 1, '←', page === 1) + Array.from({ length: total }, (_, i) => button(i + 1, i + 1)).join('') + button(page + 1, '→', page === total) : ''}</div>`;
  }
  function openPayment(o) {
    dialog.innerHTML = `<form class="px-form" data-confirm="${o.id}"><header class="px-form__head"><h2 id="wd-title">Оплата заявки #${o.id}</h2><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
      <div class="px-form__body"><dl class="wd-details"><div><dt>Пользователь</dt><dd><a href="#clients/${o.client.id}">${esc(o.client.email)}</a></dd></div><div><dt>Создана</dt><dd>${date(o.created)}</dd></div><div class="wd-sum"><dt>Сумма</dt><dd>${o.method === 0 ? `<strong>${(o.amount / 83).toLocaleString('ru-RU', { maximumFractionDigits: 2, minimumFractionDigits: 2 })} USDT</strong><small>${rub(o.amount)}</small>` : `<strong>${rub(o.amount)}</strong>`}</dd></div><div><dt>Платёжная система</dt><dd>${METHODS[o.method]}</dd></div><div><dt>Реквизиты</dt><dd><span>${esc(o.wallet)}</span></dd></div></dl><p class="wd-note">Демонстрационный режим: перевод денег не выполняется. Подтверждение изменит статус заявки только на этой странице до перезагрузки.</p><label class="wd-confirm"><input type="checkbox" name="confirmed" />Подтверждаю отметку заявки как оплаченной</label></div>
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close>Отмена</button><button type="submit" class="btn btn--primary" disabled>Отметить оплаченной</button></footer></form>`;
    dialog.showModal();
  }
  $('.wd-tools').addEventListener('submit', (e) => { e.preventDefault(); query = e.target.elements.query.value; page = 1; render(); });
  root.addEventListener('click', async (e) => {
    const target = e.target.closest('button');
    if (e.target === dialog || target?.hasAttribute('data-close')) return dialog.close();
    if (!target) return;
    if (target.hasAttribute('data-filter')) return openMenu(target, 'Статус заявки', STATUSES, status, (s) => { status = s; $('[data-filter-label]').textContent = s; page = 1; render(); }, { fit: true });
    if (target.hasAttribute('data-reset')) { status = STATUSES[0]; query = ''; $('.wd-tools').reset(); $('[data-filter-label]').textContent = status; page = 1; render(); }
    if (target.dataset.page) { page = +target.dataset.page; render(); if (!phone.matches) root.scrollIntoView({ block: 'start' }); }
    if (target.dataset.pay) openPayment(items.find((o) => o.id === +target.dataset.pay));
    if (target.dataset.copy) {
      try { await navigator.clipboard.writeText(items.find((o) => o.id === +target.dataset.copy).wallet); toast('Реквизиты скопированы'); }
      catch { toast('Не удалось скопировать реквизиты', 'error'); }
    }
  });
  dialog.addEventListener('change', (e) => { if (e.target.name === 'confirmed') e.target.form.querySelector('[type=submit]').disabled = !e.target.checked; });
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const o = items.find((x) => x.id === +e.target.dataset.confirm);
    if (!o || o.paid || !e.target.elements.confirmed.checked) return;
    o.paid = true; o.paidAt = Date.now(); dialog.close(); render(); toast(`Заявка #${o.id} отмечена оплаченной в деморежиме`);
  });
  phone.addEventListener('change', () => { page = 1; render(); });
  return render;
}
