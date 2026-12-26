import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast, lkIcon } from './shell.js';
import { LIST as CLIENTS } from './admin-clients.js';
import './admin-order-cards.css';

/* ---------- Админка: заказы (#orders) и мобильные заказы (#orders-mob). Данные вымышленные ---------- */
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (n) => `${n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽`;
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const dayPlural = new Intl.PluralRules('ru');
const dayUnit = (n) => ({ one: 'день', few: 'дня', many: 'дней', other: 'дня' })[dayPlural.select(n)];

const KINDS = [['Мобильные приватные прокси', 1, 1, 339.15], ['Мобильные приватные прокси', 1, 30, 2990], ['Мобильные приватные прокси', 1, 7, 905.25], ['Мобильные элитные прокси', 1, 30, 6500], ['Серверные IPv4 для всех сайтов', 10, 7, 850.5], ['Продление заказа', 1, 7, 765], ['Мобильные приватные прокси', 1, 30, 2457]];
const PAYS = ['СБП', 'СБП', 'Криптовалюта', 'Личный кошелёк'];
const WITH_MAIL = CLIENTS.filter((c) => c.email);
const START = Date.UTC(2026, 11, 5, 5, 59);
export const ORDERS = Array.from({ length: 640 }, (_, i) => {
  const [item, qty, days, price] = KINDS[(i * 3 + (i >> 2)) % KINDS.length];
  const paid = !(i % 9 < 3 || i % 17 === 8);
  const d = new Date(START - i * 3720000 - ((i * 977) % 1800) * 1000);
  return {
    no: 586746 - i,
    date: `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
    item: item === 'Продление заказа' ? `Продление заказа ${586700 - i}` : item,
    qty, days, price,
    off: price === 2457 || price === 765 ? 10 : price === 6500 && paid ? 5 : 0,
    pay: paid || i % 4 === 1 ? PAYS[(i * 5) % PAYS.length] : '',
    client: WITH_MAIL[(i >> 1) % 90 * 3],
    paid,
  };
});

// Старый заказ — чтобы проверять поиск по давним номерам
ORDERS.push({ no: 84050, date: '18.06.2020', time: '14:21', item: 'Мобильные приватные прокси', qty: 1, days: 1, price: 1, off: 99, pay: 'Qiwi', client: WITH_MAIL[5], paid: true });

// Два примера для локального просмотра мобильной компоновки по образцам владельца.
if (import.meta.env.DEV) ORDERS.unshift(
  { no: 586939, date: '20.12.2026', time: '09:30', item: 'Продление заказа 585488', renewalOf: 585488, qty: 1, days: 30, price: 2800, off: 0, pay: '', client: WITH_MAIL[0], paid: false },
  { no: 586937, date: '10.12.2026', time: '08:23', item: 'Серверные IPv4 для всех сайтов → Приватные для всех сайтов', qty: 1, days: 0, minutes: 30, price: 0, off: 0, pay: 'Личный кошелёк', client: WITH_MAIL[5], paid: true },
);

// Город и оператор — только у мобильных; «Заказы (мобильные)» — выборка из тех же заказов, статус и email общие
const GEO = [['Новосибирск', 'Билайн'], ['Минусинск', 'Теле2'], ['Гомель', 'A1'], ['Москва', 'Билайн'], ['Москва', 'Yota'], ['Алматы', 'Билайн'], ['Хабаровск', 'Yota']];
const MOBILE = ORDERS.filter((o) => !o.item.startsWith('Серверные'));
MOBILE.forEach((o, i) => { [o.city, o.operator] = GEO[(i * 3 + (i >> 3)) % GEO.length]; });

const STATUS = [['all', 'Все статусы'], ['unpaid', 'Не оплачен'], ['paid', 'Оплачен']];
const PER = [['fit', 'По экрану'], ...[10, 20, 30, 50, 100, 200, 500, 1000, 2000].map((n) => [String(n), String(n)])];
const CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

function slots(page, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (page >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, page - 1, page, page + 1, 0, all];
}

export function mountOrders(root, { mobile = false } = {}) {
  const pageSize = createPageSize(root, mobile ? 'admin-orders-mobile' : 'admin-orders', () => { page = 1; fit(); });
  const source = mobile ? MOBILE : ORDERS;
  const titleId = mobile ? 'om-d-title' : 'or-d-title';
  const hint = mobile ? 'Поиск по №, email, городу или оператору...' : 'Поиск по № заказа или email...';
  const dd = (name, list, value, label) => `<div class="cp-dd or-dd or-dd--${name}"><button type="button" class="cp-dd__btn" aria-haspopup="true" aria-expanded="false" aria-label="${label}" data-or-dd><span>${list.find(([id]) => id === value)[1]}</span><span class="cp-dd__chev" aria-hidden="true">${CHEV}</span></button>
    <ul class="cp-dd__list or-list" hidden>${list.map(([id, t]) => `<li><button type="button" class="cp-dd__opt" data-set="${name}" data-v="${id}" aria-pressed="${id === value}">${t}</button></li>`).join('')}</ul></div>`;
  root.innerHTML = `<div class="or${mobile ? ' or--mob' : ''}"><section class="lk-card sv-card or-card" aria-label="${mobile ? 'Список мобильных заказов' : 'Список заказов'}">
    <form class="or-tools" role="search">
      <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="${hint}" aria-label="${mobile ? 'Поиск по номеру заказа, email, городу или оператору' : 'Поиск по номеру заказа или email'}" data-q /></label>
      <button type="submit" class="btn btn--primary or-find">Найти</button>
      <div class="or-filters">
        <div class="or-per" data-page-size-legacy><span>Показать по</span>${dd('per', PER, 'fit', 'Показать по')}</div>
        ${dd('status', STATUS, 'all', 'Статус заказа')}
      </div>
    </form>
    <div class="or-scroll" data-scroll><table class="or-table"><thead><tr><th scope="col">Заказ</th><th scope="col">Товар</th>${mobile ? '<th scope="col">Город и оператор</th>' : ''}<th scope="col">Цена</th><th scope="col" class="or-col-pay">Платёжка</th><th scope="col">Email</th><th scope="col">Статус</th><th scope="col">Скачать</th></tr></thead><tbody data-rows></tbody></table>
      <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div></div>
    <nav class="ba-pager or-pager" aria-label="Страницы списка"><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav>
  </section>
  <dialog class="ba-dialog px-dialog cp-dialog" data-dialog aria-labelledby="${titleId}"></dialog></div>`;
  const $ = (q) => root.querySelector(q);
  const phone = matchMedia('(max-width: 767px)');
  const wide = matchMedia('(min-width: 768px)'); // таблица: каждая ячейка в две строки
  const oneScreen = matchMedia('(min-width: 1280px) and (min-height: 640px)');
  const dialog = $('[data-dialog]');
  const filter = { q: '', status: 'all', per: 'fit' };
  let page = 1;
  let size = pageSize.value;
  let moving = null;

  const found = () => {
    const q = filter.q.trim().toLowerCase();
    const match = (o) => String(o.no).includes(q) || o.client.email.includes(q) || (mobile && `${o.city} ${o.operator}`.toLowerCase().includes(q));
    return source.filter((o) => (filter.status === 'all' || o.paid === (filter.status === 'paid')) && (!q || match(o)));
  };
  const row = (o) => {
    const origin = o.renewalOf || /^Продление заказа (\d+)$/.exec(o.item)?.[1];
    const title = phone.matches && origin ? `Продление заказа <span class="or-origin">№${esc(origin)}</span>` : esc(o.item);
    const term = o.minutes ? `${o.minutes} мин` : `${o.days} ${phone.matches ? dayUnit(o.days) : 'дн.'}`;
    // Широкий ПК: тариф уходит во вторую строку, а повторяющий название не показываем
    const [kind, plan] = o.item.split(' → ');
    const extra = plan && !kind.toLowerCase().includes(plan.toLowerCase()) ? plan : '';
    const off = o.off ? `скидка ${o.off}%` : '';
    const sub = wide.matches ? [o.pay, o.off ? (o.pay ? `−${o.off}%` : `скидка ${o.off}%`) : ''].filter(Boolean).join(' · ') || 'Способ не выбран' : off;
    return `<tr data-no="${o.no}">
    <td class="or-no"><b><span class="or-order-label">Заказ №</span>${o.no}</b><small class="or-date">${o.date}, ${o.time}</small></td>
    <td class="or-item"><span>${wide.matches ? esc(kind) : title}</span><small class="or-summary"><span>${o.qty} ${phone.matches ? 'шт' : 'шт.'}</span><span>${term}</span>${wide.matches && extra ? `<span>${esc(extra)}</span>` : ''}</small></td>
    ${mobile ? `<td class="or-geo"><span>${o.city}</span><small>${o.operator}</small></td>` : ''}
    <td class="or-price"><b>${money(o.price)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</td>
    <td class="or-payment">${o.pay || '<span class="sv-none">—</span>'}</td>
    <td class="or-mail"><a href="#clients/${o.client.id}" title="${esc(o.client.email)}">${esc(o.client.email)}</a>${wide.matches ? `<small>ID ${o.client.id}</small>` : ''}<button type="button" class="icon-btn icon-btn--plain or-move" data-move aria-label="Перенести заказ ${o.no} на другой email" title="Перенести на другой email">${lkIcon('refresh')}</button></td>
    <td class="or-st"><div class="cp-dd"><button type="button" class="or-pill${o.paid ? ' is-ok' : ''}" aria-haspopup="true" aria-expanded="false" aria-label="Статус заказа ${o.no}" data-or-dd><span>${o.paid ? 'Оплачен' : 'Не оплачен'}</span>${CHEV}</button>
      <ul class="cp-dd__list or-list" hidden>${[[1, 'Оплачен'], [0, 'Не оплачен']].map(([v, t]) => `<li><button type="button" class="cp-dd__opt" data-paid="${v}" aria-pressed="${!!v === o.paid}">${t}</button></li>`).join('')}</ul></div></td>
    <td class="or-dl"><div class="or-dlrow">${o.paid ? `<button type="button" class="btn lk-btn2 or-dlbtn" data-dl aria-label="Скачать прокси заказа ${o.no}"><span>Скачать</span></button>` : '<span class="or-nodl" aria-hidden="true">—</span>'}<button type="button" class="icon-btn icon-btn--plain or-del" data-del aria-label="Удалить заказ ${o.no}" title="Удалить заказ">${icon('trash')}<span>Удалить заказ</span></button></div></td>
  </tr>`;
  };

  function draw() {
    const list = found();
    const per = pageSize.value;
    const all = Math.max(1, Math.ceil(list.length / per));
    page = Math.min(page, all);
    const from = phone.matches ? 0 : (page - 1) * per;
    const rows = list.slice(from, page * per);
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('.or-table').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-count]').textContent = list.length ? (phone.matches ? `Показано ${num(rows.length)} из ${num(list.length)}` : `Заказы ${num(from + 1)}–${num(from + rows.length)} из ${num(list.length)}`) : '';
    const arrow = (to, label, ic) => `<button type="button" class="ba-page ba-page--arrow" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
    const rest = Math.min(per, list.length - rows.length);
    $('[data-pages]').innerHTML = all === 1 ? ''
      : phone.matches ? (rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : '')
      : arrow(page - 1, 'Предыдущая страница', 'arrowLeft') + slots(page, all).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('') + arrow(page + 1, 'Следующая страница', 'arrowRight');
  }

  // «По экрану»: на большом ПК столько строк, сколько влезает без прокрутки
  function fit() {
    if (root.hidden) return; size = pageSize.value; draw();
  }

  const closeAll = (but) => root.querySelectorAll('.cp-dd').forEach((d) => {
    if (d === but) return;
    d.querySelector('.cp-dd__list').hidden = true;
    d.querySelector('[data-or-dd]').setAttribute('aria-expanded', 'false');
  });
  const byRow = (el) => ORDERS.find((o) => o.no === +el.closest('[data-no]').dataset.no);

  document.addEventListener('click', (e) => { if (!e.target.closest('.or .cp-dd')) closeAll(); });
  // Плавающий список не едет за прокруткой — при прокрутке закрываем его
  addEventListener('scroll', () => { if (root.querySelector('.or-list.is-float:not([hidden])')) closeAll(); }, { capture: true, passive: true });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dialog.open) closeAll(); });
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    const btn = get('[data-or-dd]');
    if (btn) {
      const box = btn.closest('.cp-dd');
      const list = box.querySelector('.cp-dd__list');
      closeAll(box);
      list.hidden = !list.hidden;
      btn.setAttribute('aria-expanded', String(!list.hidden));
      // У нижних строк список открываем вверх, чтобы не обрезался краем карточки
      // Статус в строке: список всегда открывается вниз, поверх карточки (fixed), чтобы его не обрезал её край
      if (!list.hidden && btn.closest('tbody')) {
        const r = btn.getBoundingClientRect();
        list.classList.add('is-float');
        list.style.top = `${r.bottom + 6}px`;
        list.style.left = `${r.right - list.offsetWidth}px`;
      }
      return;
    }
    const set = get('[data-set]');
    if (set) {
      filter[set.dataset.set] = set.dataset.v;
      const box = set.closest('.cp-dd');
      box.querySelector('[data-or-dd] span').textContent = set.textContent;
      box.querySelectorAll('[data-set]').forEach((x) => x.setAttribute('aria-pressed', x === set));
      closeAll();
      page = 1;
      return fit();
    }
    const st = get('[data-paid]');
    if (st) {
      const o = byRow(st);
      const paid = st.dataset.paid === '1';
      closeAll();
      if (paid === o.paid) return;
      o.paid = paid;
      draw();
      return toast(paid ? `Заказ ${o.no} активирован` : `Заказ ${o.no} деактивирован`);
    }
    if (get('[data-move]')) {
      moving = byRow(e.target);
      dialog.innerHTML = `<form class="px-form" novalidate><header class="ba-form__head"><div><h2 class="lk-card__title" id="${titleId}">Перенести заказ ${moving.no}</h2><p class="cp-d-sub">Сейчас: ${esc(moving.client.email)}</p></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
        <div class="cp-d-body"><label class="pf-field cp-field"><span>ID или email клиента</span><input class="input" name="to" placeholder="client@example.com" autocomplete="off" required /></label><p class="cp-note">Заказ и его прокси перейдут на этот аккаунт.</p></div>
        <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close>Отмена</button><button type="submit" class="btn btn--primary">Перенести</button></footer></form>`;
      dialog.showModal();
      return dialog.querySelector('input').focus();
    }
    if (get('[data-del]')) {
      const o = byRow(e.target);
      dialog.innerHTML = `<form class="px-form" data-delete="${o.no}"><header class="ba-form__head"><div><h2 class="lk-card__title" id="${titleId}">Удалить заказ ${o.no}?</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
        <p class="sv-warn">«${esc(o.item)}», ${o.qty} шт., ${money(o.price)}. Клиент: ${esc(o.client.email)}. Заказ пропадёт из списка, вернуть будет нельзя.</p>
        <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close autofocus>Отмена</button><button type="submit" class="btn btn--primary sv-danger">Удалить</button></footer></form>`;
      return dialog.showModal();
    }
    if (get('[data-close]')) return dialog.close();
    if (get('[data-dl]')) {
      const o = byRow(e.target);
      const text = Array.from({ length: o.qty }, (_, i) => `198.51.100.${(o.no + i) % 250}:8000:demo${o.no}:demo`).join('\n');
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: `order-${o.no}.txt` });
      a.click();
      URL.revokeObjectURL(a.href);
      return toast(`Скачано прокси: ${o.qty}`);
    }
    const to = get('[data-page]');
    if (to) {
      if (to.getAttribute('aria-disabled') || +to.dataset.page === page) return;
      page = +to.dataset.page;
      return draw();
    }
    if (get('[data-reset]')) {
      filter.q = '';
      $('[data-q]').value = '';
      root.querySelector('[data-set="status"][data-v="all"]').click();
    }
  });
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const no = +e.target.dataset.delete;
    if (no) {
      [ORDERS, MOBILE].forEach((list) => { const i = list.findIndex((o) => o.no === no); if (i >= 0) list.splice(i, 1); });
      dialog.close();
      draw();
      return toast(`Заказ ${no} удалён`);
    }
    const input = e.target.elements.to;
    const v = input.value.trim().toLowerCase();
    const client = v && CLIENTS.find((c) => String(c.id) === v || c.email === v);
    if (!client || client === moving.client) {
      input.setCustomValidity(client ? 'Заказ уже на этом аккаунте' : 'Клиент с таким ID или email не найден');
      return input.reportValidity();
    }
    if (!client.email) { input.setCustomValidity('У этого клиента нет email'); return input.reportValidity(); }
    moving.client = client;
    dialog.close();
    draw();
    toast(`Заказ ${moving.no} перенесён на ${client.email}`);
  });
  dialog.addEventListener('input', (e) => e.target.setCustomValidity?.(''));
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
  // Статус и email общие для обоих списков — перерисовываем при каждом заходе
  return fit;
}
