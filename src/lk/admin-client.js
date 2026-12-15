import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast, lkIcon } from './shell.js';
import { rentalRemaining } from './rental-remaining.js';

/* ---------- Карточка клиента в админке: #clients/ID/вкладка ----------
   Все данные вымышленные: адреса из учебных диапазонов, логины и пароли случайные */
const TABS = [['wallet', 'Кошелёк'], ['orders', 'Заказы'], ['proxy', 'Прокси'], ['partner', 'Партнёрка'], ['profile', 'Профиль'], ['logs', 'Логи'], ['other', 'Настройки прокси']];
// Старые адреса вкладок ведут в новые разделы
const ALIAS = { overview: 'wallet', money: 'wallet', settings: 'profile' };
const RATE = 83.08; // ₽ за 1 USDT
const DAY = 864e5;
const FINGERPRINTS = ['Android', 'iOS', 'macOS', 'Windows 10', 'Windows 11'];
const BULK = [
  ['renew', 'Продлить выбранные прокси'],
  ['auto', 'Вкл/Выкл автопродление'],
  ['rotation', 'Установить ротацию'],
  ['download', 'Скачать выбранные прокси'],
  ['auth', 'Авторизация по IP'],
  ['unauth', 'Удалить авторизацию по IP'],
  ['replace', 'Заменить прокси массово (для серверн.)'],
  ['delete', 'Удалить (перерасчёт)'],
];
const UA_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 YaBrowser/26.11.0.0 Safari/537.36';
const UA_AND = 'Mozilla/5.0 (Linux; Android 16; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.8037.47 Mobile Safari/537.36';

const svg = (d, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const COPY = icon('copy');
const CHEV = svg('<path d="m6 9 6 6 6-6"/>', 20);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rub = (n) => `${n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽`;
const pad = (n) => String(n).padStart(2, '0');
const fmt = (t) => { const d = new Date(t); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const at = (s) => new Date(s).getTime();
const left = (end) => Math.max(0, Math.ceil((end - Date.now()) / DAY));
const rnd = (n) => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
const copy = (text, what) => navigator.clipboard?.writeText(text).then(() => toast(`${what} скопирован`), () => toast('Не удалось скопировать', 'error'));

// Данные клиента собираем один раз и держим, пока открыта админка: правки не теряются при переходах
const cache = new Map();
function build(c) {
  const wallet = [];
  let bal = 0;
  const op = (date, sum, details, note = '') => {
    bal = Math.round((bal + sum) * 100) / 100;
    wallet.unshift({ no: 10279230 + wallet.length, type: sum >= 0 ? 'Пополнение' : 'Списание', date: at(date), details, note, sum, bal });
  };
  op('2026-11-29T10:12:40', 9000, 'Пополнение через СБП');
  op('2026-12-01T11:57:10', -57.75, 'Заказ 586610');
  op('2026-12-01T13:22:05', -869.4, 'Заказ 586612');
  for (let i = 0; i < 9; i++) op(`2026-12-03T13:01:${pad(5 + i * 3)}`, 18.9, `Перерасчёт 586612 (${1399444 + i})`, 'Проблема с нашей стороны: нестабильные прокси');
  op('2026-12-04T10:04:15', -2600, 'Заказ 586720');

  const orders = [
    { no: 586720, date: at('2026-12-04T10:04'), item: 'Мобильные приватные прокси', qty: 1, cost: 2600, paid: true },
    { no: 586700, date: at('2026-11-13T21:28'), item: 'Мобильные приватные прокси', qty: 6, cost: 15600, paid: true },
    { no: 586612, date: at('2026-12-01T13:22'), item: 'Серверные IPv4 для всех сайтов', qty: 46, cost: 869.4, paid: true },
    { no: 586610, date: at('2026-12-01T11:57'), item: 'Серверные IPv4 для всех сайтов', qty: 1, cost: 57.75, paid: true },
    { no: 586609, date: at('2026-12-01T11:47'), item: 'Серверные IPv4 для всех сайтов', qty: 1, cost: 55, paid: false },
    // История: более ранние заказы (демо)
    ...Array.from({ length: 70 }, (_, i) => {
      const mob = i % 4 === 0;
      const qty = mob ? 1 : [1, 5, 10, 25][i % 4];
      return { no: 586500 - i * 7, date: Date.now() - (6 + i * 2) * DAY - (i % 5) * 3600e3, item: mob ? 'Мобильные приватные прокси' : 'Серверные IPv4 для всех сайтов', qty, cost: mob ? 2600 : +(qty * 18.9).toFixed(2), paid: i % 11 !== 3 };
    }),
  ];
  orders.sort((a, b) => b.date - a.date);
  const activity = (seed) => Array.from({ length: 14 }, (_, i) => ((i * seed) % 7 > 4 ? ((i * 37 + seed) % 90) + 10 : 0));
  const proxies = [
    { id: 1403142, order: 586720, mobile: true, op: 'Теле2', city: 'Минусинск', host: 'proxy-1403142.frigate-proxy.com', port: 41000, login: `demo${rnd(4)}`, pass: rnd(10),
      auth: '', server: 114, modem: '192.168.51.100', link: `https://frigate-proxy.ru/ru/change_ip/${rnd(24)}/1403142`, rotation: 0, print: 'Windows 10',
      end: at('2027-01-03T10:04'), auto: false, act: activity(3) },
    { id: 1398801, order: 586610, mobile: false, addr: '203.0.113.48', port: 8000, login: `demo${rnd(4)}`, pass: rnd(10), auth: '', server: 64,
      end: at('2026-12-31T11:57'), auto: true, act: activity(5) },
    // Заказ 586700 — 6 мобильных в одном заказе (демо)
    ...Array.from({ length: 6 }, (_, i) => {
      const bee = i < 3;
      const id = 1396916 + i;
      return { id, order: 586700, mobile: true, op: bee ? 'Билайн' : 'Теле2', city: bee ? 'Новосибирск' : 'Минусинск', host: `proxy-${id}.frigate-proxy.com`, port: 40800 + i * 37, login: `demo${rnd(4)}`, pass: rnd(10),
        auth: '', server: bee ? 102 : 114, modem: `192.168.${bee ? 39 + i * 5 : 52 + i}.100`, link: `https://frigate-proxy.ru/ru/change_ip/${rnd(24)}/${id}`, rotation: [13, 12, 4, 9, 0, 5][i], print: 'Android',
        end: at(i === 2 ? '2026-12-14T21:28' : '2026-12-13T21:28'), auto: false, act: activity(11 + i) };
    }),
    // Заказ 586612 — 46 серверных IPv4 (вымышленные адреса из документационного диапазона)
    ...Array.from({ length: 46 }, (_, i) => ({ id: 1399453 + i, order: 586612, mobile: false, addr: `198.51.100.${10 + i}`, port: 8000 + (i % 4), login: `demo${rnd(4)}`, pass: rnd(10), auth: i % 9 ? '' : '203.0.113.162', server: 64 + (i % 3),
      end: at(i < 6 ? '2026-12-07T13:01' : '2027-01-02T13:01'), auto: i % 5 !== 0, act: activity(7 + i) })),
  ];
  // Прокси по истории заказов — чтобы список занимал несколько страниц (демо)
  let nextId = 1380000;
  orders.filter((o) => o.no <= 586500 && o.paid).forEach((o, n) => {
    const mob = o.item.startsWith('Мобильные');
    const [op, city] = [['МегаФон', 'Казань'], ['Билайн', 'Москва'], ['Теле2', 'Екатеринбург']][n % 3];
    const end = Date.now() + (4 + (n % 26)) * DAY;
    const auto = n % 3 === 0;
    for (let i = 0; i < o.qty; i++) {
      const id = nextId++;
      const base = { id, order: o.no, mobile: mob, login: `demo${rnd(4)}`, pass: rnd(10), auth: '', end, auto, act: activity(2 + (id % 9)) };
      proxies.push(mob
        ? { ...base, op, city, host: `proxy-${id}.frigate-proxy.com`, port: 40000 + (id % 900), server: 102, modem: `192.168.${10 + (n % 80)}.100`, link: `https://frigate-proxy.ru/ru/change_ip/${rnd(24)}/${id}`, rotation: 0, print: 'Android' }
        : { ...base, addr: `192.0.2.${10 + (id % 200)}`, port: 8000 + (id % 50), server: 64 + (n % 3) });
    }
  });
  const logs = [
    [1206270, 'Оплата заказа #586720', '198.51.100.217', UA_WIN, '2026-12-04T10:04'],
    [1206269, 'Сформирован заказ #586720', '198.51.100.217', UA_WIN, '2026-12-04T10:04'],
    [1206142, 'Авторизация', '203.0.113.162', UA_AND, '2026-12-02T23:14'],
    [1206030, 'Оплата заказа #586612', '192.0.2.250', 'HTTP Client', '2026-12-01T13:23'],
    [1206029, 'Сформирован заказ #586612', '198.51.100.25', UA_WIN, '2026-12-01T13:22'],
    [1206026, 'Оплата заказа #586610', '192.0.2.250', 'HTTP Client', '2026-12-01T11:58'],
    [1206025, 'Сформирован заказ #586610', '198.51.100.25', UA_WIN, '2026-12-01T11:57'],
    [1206024, 'Авторизация', '198.51.100.25', UA_WIN, '2026-12-01T11:57'],
    [1206023, 'Сформирован заказ #586609', '198.51.100.25', UA_WIN, '2026-12-01T11:47'],
  ].map(([id, action, ip, ua, date]) => ({ id, action, ip, ua, date: at(date) }));
  return {
    ...c, bal, wallet, orders, proxies, logs, open: new Set(), openOrders: new Set(), shutOrders: new Set(), sel: new Set(), checks: {},
    partner: { paid: 0, due: 0, orders: 0 },
    profile: { tg: c.telegram ? c.telegram.replace('@', '') : '', kyc: 0, org: '', inn: '', kpp: '', phone: '' },
    same: false,
  };
}
// Свободные IP для переноса мобильного прокси
const IPS = [
  ['same', 'partner_18_srv2', 114, '192.168.63.100', 'Билайн-Новосибирск', 79.28, 7.65],
  ['same', 'partner_18_srv2', 114, '192.168.79.100', 'Теле2-Минусинск', 78.15, 3.5],
  ...[['Yota', 100, 2.72], ['Мегафон', 99.95, 2.64], ['Мегафон', 99.95, 1.9], ['Мегафон', 99.95, 1.54], ['Мегафон', 99.95, 1.3], ['Мегафон', 99.95, 1.14], ['Билайн', 99.86, 2.34], ['Билайн', 99.86, 1.6], ['Билайн', 99.86, 1.48], ['Билайн', 99.86, 1.43], ['Билайн', 99.86, 1.25], ['Билайн', 99.86, 1.24], ['Билайн', 99.86, 1.21], ['Билайн', 99.86, 0], ['Теле2', 99.7, 2.15]]
    .map(([op, up, sp], i) => ['other', 'partner_18_srv12', 255, `192.168.${[29, 13, 19, 20, 22, 16, 44, 47, 49, 34, 36, 50, 35, 24, 27][i]}.100`, `${op}-Москва`, up, sp]),
];

export const clientData = (c) => cache.get(c.id) || cache.set(c.id, build(c)).get(c.id);
export function clientPage(root, c, tab, back) {
  const pageSize = createPageSize(root, 'admin-client', () => { page = 1; size = pageSize.value; panel.innerHTML = VIEWS[tab](); });
  const s = clientData(c);
  tab = ALIAS[tab] || tab;
  if (!TABS.some(([id]) => id === tab)) tab = 'wallet';

  const last = s.logs.find((l) => l.action === 'Авторизация');
  root.innerHTML = `<div class="cp cp3">
    <a class="sf-back" href="#clients" data-back><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Назад к клиентам</a>
    <div class="cp3-grid">
      <aside class="lk-card cp4" aria-label="Клиент">
        <div class="cp4-top">
          <div class="cp3-ava" aria-hidden="true">${esc((s.email || '?')[0].toUpperCase())}</div>
          <div class="cp4-who">
            <h2 class="cp3-mail">${s.email ? `<button type="button" class="cp-copy" data-copy="${esc(s.email)}" data-what="Email" title="Скопировать email"><span>${esc(s.email).replace('@', '@<wbr>')}</span>${COPY}</button>` : 'Без email'}</h2>
            <p class="cp4-meta"><button type="button" class="cp-copy" data-copy="${s.id}" data-what="ID" title="Скопировать ID"><span>ID ${s.id}</span>${COPY}</button><span>Клиент с ${esc(s.date.slice(0, 10).split('-').reverse().join('.'))}</span></p>
          </div>
          <div class="cp3-bal"><span>Баланс</span><b data-bal></b><small data-usdt></small></div>
          <div class="cp4-btns"><button type="button" class="btn btn--primary" data-topup><i class="btn-plus" aria-hidden="true"></i>Пополнить баланс</button><a class="btn lk-btn2" href="#chat/to/${s.id}">Написать в чат</a><button type="button" class="btn lk-btn2" data-tg-write>Написать в Telegram</button></div>
        </div>
        <dl class="cp4-facts">
          <div><dt>Телефон</dt><dd>${s.phone ? `<button type="button" class="cp-copy" data-copy="${esc(s.phone)}" data-what="Телефон" title="Скопировать"><span>${esc(s.phone)}</span>${COPY}</button>` : '<span class="cp-muted">не указан</span>'}</dd></div>
          <div><dt>Telegram</dt><dd>${s.telegram ? esc(s.telegram) : '<span class="cp-muted">не привязан</span>'}</dd></div>
          <div><dt>Последний вход</dt><dd>${last ? `${fmt(last.date)} <span class="cp-muted">· ${last.ip}</span>` : '<span class="cp-muted">—</span>'}</dd></div>
          <div><dt>Личность (T-ID)</dt><dd><span class="cp4-st${s.profile.kyc ? ' is-ok' : ''}">${s.profile.kyc ? 'Подтверждена' : 'Не подтверждена'}</span></dd></div>
        </dl>
      </aside>
      <div class="cp3-main">
        <nav class="cp-tabs" role="tablist" aria-label="Разделы клиента">${TABS.map(([id, t]) => `<button type="button" role="tab" class="lk-tabs__tab cp-tab" id="cp-t-${id}" aria-controls="cp-panel" data-tab="${id}">${t}</button>`).join('')}</nav>
        <div class="cp-panel" id="cp-panel" role="tabpanel" data-panel></div>
      </div>
    </div>
    <dialog class="ba-dialog px-dialog cp-dialog" data-dialog aria-labelledby="cp-d-title"></dialog>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const $$ = (q) => [...root.querySelectorAll(q)];
  const panel = $('[data-panel]');
  const dialog = $('[data-dialog]');
  let page = 1;

  const balance = () => {
    $('[data-bal]').textContent = rub(s.bal);
    $('[data-usdt]').textContent = `≈ ${(s.bal / RATE).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT`;
  };
  balance();

  /* ---------- Общие куски ---------- */
  const sum = (items) => `<dl class="sv-sum cp-sum">${items.map(([t, v, cls = '']) => `<div class="${cls}"><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const empty = (t) => `<p class="cp-empty">${t}</p>`;
  let size = pageSize.value;
  const phone = matchMedia('(max-width: 767px)');
  function paged(list, what = 'Записи') {
    size = pageSize.value;
    const all = Math.max(1, Math.ceil(list.length / size));
    page = Math.min(page, all);
    const from = phone.matches ? 0 : (page - 1) * size;
    const rows = list.slice(from, page * size);
    const button = (to, label, content, current = false) => '<button type="button" class="ba-page" data-page="' + to + '" aria-label="' + label + '"' + (to < 1 || to > all ? ' aria-disabled="true"' : '') + (current ? ' aria-current="page"' : '') + '>' + content + '</button>';
    const nums = all <= 7 ? Array.from({ length: all }, (_, i) => i + 1) : page <= 4 ? [1,2,3,4,5,0,all] : page >= all - 3 ? [1,0,all-4,all-3,all-2,all-1,all] : [1,0,page-1,page,page+1,0,all];
    const rest = Math.min(size, list.length - rows.length);
    const controls = phone.matches ? (rest ? '<button type="button" class="btn lk-btn2 ba-more-rows" data-page="' + (page + 1) + '">Показать ещё ' + rest + '</button>' : '') : all > 1 ? button(page - 1, 'Предыдущая страница', icon('arrowLeft')) + nums.map(n => n ? button(n, 'Страница ' + n, n, n === page) : '<span class="ba-page" aria-hidden="true">…</span>').join('') + button(page + 1, 'Следующая страница', icon('arrowRight')) : '';
    const count = list.length ? phone.matches ? 'Показано ' + rows.length : what + ' ' + (from + 1) + '–' + (from + rows.length) : 'Нет записей';
    const pager = '<nav class="ba-pager cp-pager" aria-label="Страницы списка"><p class="ba-pager__count">' + count + ' из ' + list.length + '</p><div class="ba-pager__pages">' + controls + '</div></nav>';
    return { rows, pages: pager, pager };
  }
  const head = (title, sub = '') => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="cp-d-title">${title}</h2>${sub ? `<p class="cp-d-sub">${sub}</p>` : ''}</div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  let onSubmit = null;
  function ask({ title, sub = '', body = '', ok = 'Применить', danger = false, submit }) {
    dialog.innerHTML = `<form class="px-form" novalidate>${head(title, sub)}${body ? `<div class="cp-d-body">${body}</div>` : ''}
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close>Отмена</button><button type="submit" class="btn btn--primary${danger ? ' sv-danger' : ''}">${ok}</button></footer></form>`;
    onSubmit = submit;
    dialog.showModal();
    (dialog.querySelector('.input') || dialog.querySelector('[data-close]')).focus();
  }
  const field = (name, label, attrs = '') => `<label class="pf-field cp-field"><span>${label}</span><input class="input" name="${name}" ${attrs} /></label>`;

  /* ---------- Кошелёк ---------- */
  function wallet() {
    if (!s.wallet.length) return empty('Операций пока нет');
    const { rows, pager } = paged(s.wallet, 'Операции');
    return `<section class="lk-card cp-card"><table class="cp-table cp-wallet"><thead><tr><th scope="col">№</th><th scope="col">Тип</th><th scope="col">Дата</th><th scope="col">Детали</th><th scope="col">Сумма</th><th scope="col">Баланс</th></tr></thead><tbody>${rows.map((w) => `<tr>
      <td class="cp-muted">${w.no}</td><td><span class="cp-type${w.sum >= 0 ? ' is-plus' : ''}">${w.type}</span></td><td class="cp-date">${fmt(w.date)}</td>
      <td class="cp-det">${esc(w.details)}${w.note ? `<small>${esc(w.note)}</small>` : ''}</td>
      <td class="cp-num${w.sum >= 0 ? ' is-plus' : ''}">${w.sum >= 0 ? '+' : '−'}${rub(Math.abs(w.sum))}</td><td class="cp-num"><span class="cp-xs">Баланс </span>${rub(w.bal)}</td></tr>`).join('')}</tbody></table>${pager}</section>`;
  }

  /* ---------- Заказы ---------- */
  function orders() {
    if (!s.orders.length) return empty('Заказов пока нет');
    const { rows, pager } = paged(s.orders, 'Заказы');
    return `<section class="lk-card cp-card"><table class="cp-table cp-orders"><thead><tr><th scope="col">№</th><th scope="col">Дата</th><th scope="col">Товар</th><th scope="col">Кол-во</th><th scope="col">Стоимость</th><th scope="col">Статус</th><th scope="col"><span class="sr-only">Действия</span></th></tr></thead><tbody>${rows.map((o) => `<tr>
      <td class="cp-strong">${ofOrder(o.no).length ? `<button type="button" class="cp-orderlink is-go" data-q-order="${o.no}" title="Открыть прокси заказа">${o.no}</button>` : o.no}</td><td class="cp-date">${fmt(o.date)}</td><td class="cp-item">${esc(o.item)}</td><td class="cp-qty"><span class="cp-xs">Кол-во </span>${o.qty} шт.</td>
      <td class="cp-num">${rub(o.cost)}</td><td><span class="cp-badge${o.paid ? ' is-ok' : ' is-bad'}">${o.paid ? 'Оплачено' : 'Не оплачено'}</span></td>
      <td class="cp-end">${o.paid ? `<button type="button" class="btn lk-btn2 cp-sm" data-restore="${o.no}">Восстановить</button>` : ''}</td></tr>`).join('')}</tbody></table>${pager}</section>`;
  }

  /* ---------- Прокси ---------- */
  const ofOrder = (no) => s.proxies.filter((p) => p.order === no);
  // Поиск и фильтр списка прокси: один источник для строк, выбора и «Развернуть все»
  const query = () => (s.q || '').trim().toLowerCase();
  const addrOf = (p) => `${p.mobile ? p.host : p.addr}:${p.port}`;
  const found = () => {
    const kind = s.kind || 'all';
    const q = query();
    return s.proxies.filter((p) => (kind === 'all' || (kind === 'mob') === p.mobile)
      && (!q || [p.id, p.order, p.op, p.city, `${p.city || ''}, ${p.op || ''}`, addrOf(p), p.modem, p.auth, p.login].some((v) => String(v || '').toLowerCase().includes(q))));
  };
  const isGroup = (no) => ofOrder(no).length > 1;
  const groupsOf = (list) => [...new Set(list.map((p) => p.order))].filter(isGroup);
  // При поиске найденные заказы раскрыты сразу; свёрнутые вручную помним до смены запроса
  const orderOpen = (no) => (query() ? !s.shutOrders.has(no) : s.openOrders.has(no));
  const setOrder = (no, open) => (query() ? s.shutOrders[open ? 'delete' : 'add'](no) : s.openOrders[open ? 'add' : 'delete'](no));
  // «Развернуть все» — целиком: и заказы, и карточки каждого прокси
  const allOpened = (list) => list.length > 0 && groupsOf(list).every(orderOpen) && list.every((p) => s.open.has(p.id));
  const mark = (value) => {
    const text = String(value ?? '');
    const q = query();
    const i = q ? text.toLowerCase().indexOf(q) : -1;
    return i < 0 ? esc(text) : `${esc(text.slice(0, i))}<mark class="cp-hit">${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`;
  };
  const chart = (p) => {
    const max = Math.max(1, ...p.act);
    const days = p.act.map((_, i) => new Date(Date.now() - (13 - i) * DAY));
    const d = (t) => `${pad(t.getDate())}.${pad(t.getMonth() + 1)}`;
    return `<figure class="cp-chart"><figcaption>Активность за 14 дней, МБ</figcaption><div class="cp-bars" role="img" aria-label="Трафик за 14 дней: всего ${p.act.reduce((a, b) => a + b, 0)} МБ">${p.act.map((v, i) => `<i style="height:${Math.max(2, (v / max) * 100)}%" title="${d(days[i])}: ${v} МБ"></i>`).join('')}</div><div class="cp-axis"><span>${d(days[0])}</span><span>макс. ${max} МБ</span><span>${d(days[13])}</span></div></figure>`;
  };
  const checkLine = (p) => s.checks[p.id] || '';
  function proxyCard(p) {
    const addr = p.mobile ? `${p.host}:${p.port}` : `${p.addr}:${p.port}`;
    const kv = (label, value, copyVal, what, cls = '') => `<div class="cp-kv__row"><dt>${label}</dt><dd>${copyVal ? `<button type="button" class="cp-copy ${cls}" data-copy="${esc(copyVal)}" data-what="${what}" title="Скопировать"><span>${value}</span>${COPY}</button>` : value}</dd></div>`;
    return `<article class="cp-px${s.sel.has(p.id) ? ' is-sel' : ''}" data-px="${p.id}">
      <header class="cp-px__head">
        <label class="cp-px__id"><input type="checkbox" class="cp-cb" data-sel="${p.id}"${s.sel.has(p.id) ? ' checked' : ''} aria-label="Выбрать прокси ${p.id}" /><b>${p.id}</b></label>
        <span class="cp-geo">${p.mobile ? `${esc(p.op)} · ${esc(p.city)}` : 'Серверный IPv4'}</span>
        <span class="cp-px__until">до <b>${fmt(p.end)}</b><span class="cp-badge is-ok">Осталось ${left(p.end)} д.</span></span>
        <label class="cp-auto"><span>Автопродление</span><button type="button" class="sv-sw" role="switch" aria-checked="${p.auto}" data-auto="${p.id}" aria-label="Автопродление прокси ${p.id}"></button></label>
      </header>
      <div class="cp-px__body">
        <section class="cp-box" aria-label="Подключение"><h4>Подключение</h4>
          <dl class="cp-kv">${kv('Адрес', esc(addr), addr, 'Адрес', 'cp-mono')}${kv('Логин:пароль', `${esc(p.login)}:${esc(p.pass)}`, `${p.login}:${p.pass}`, 'Логин и пароль', 'cp-mono')}${p.mobile ? kv('Смена IP', esc(p.link.replace('https://', '')), p.link, 'Ссылка', 'cp-ellipsis') : ''}</dl>
          <div class="cp-row"><button type="button" class="btn lk-btn2 cp-sm" data-check="yandex" data-id="${p.id}">Чек на Яндекс</button><button type="button" class="btn lk-btn2 cp-sm" data-check="ipinfo" data-id="${p.id}">Чек на ipinfo</button>${p.mobile ? `<button type="button" class="btn lk-btn2 cp-sm" data-vless="${p.id}">Импорт VPN (VLESS)</button>` : ''}</div>
          ${checkLine(p)}
        </section>
        <section class="cp-box" aria-label="Параметры"><h4>Параметры</h4>
          <dl class="cp-kv">${kv('Auth IP', p.auth ? esc(p.auth) : '<span class="cp-muted">Не установлена</span>')}${kv('Сервер ID', p.server)}${p.mobile ? kv('IP модема', p.modem) : ''}</dl>
          ${p.mobile ? `<div class="cp-set">
            <label><span>Ротация, мин.</span><span class="cp-set__in"><input class="input cp-in" type="number" min="0" max="1440" inputmode="numeric" value="${p.rotation}" data-rot="${p.id}" /><button type="button" class="btn lk-btn2 cp-sm" data-rot-save="${p.id}">Сохранить</button></span></label>
            <div class="cp-ddf"><span id="cp-fp-${p.id}">Отпечаток</span><div class="cp-dd" data-dd="${p.id}">
              <button type="button" class="cp-dd__btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="cp-fp-${p.id} cp-fpv-${p.id}" data-dd-btn><span id="cp-fpv-${p.id}">${esc(p.print)}</span><span class="cp-dd__chev" aria-hidden="true">${CHEV}</span></button>
              <ul class="cp-dd__list" role="listbox" tabindex="-1" aria-labelledby="cp-fp-${p.id}" hidden>${FINGERPRINTS.map((f) => `<li role="option" class="cp-dd__opt" aria-selected="${f === p.print}" data-dd-opt="${esc(f)}"><span>${esc(f)}</span><svg class="cp-dd__ok" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></li>`).join('')}</ul>
            </div></div>
          </div>` : ''}
          ${chart(p)}
        </section>
      </div>
      <footer class="cp-px__foot">
        <div class="cp-renew"><input class="input cp-in" type="number" min="0" inputmode="numeric" placeholder="дн." aria-label="Продлить на дней" data-days="${p.id}" /><input class="input cp-in" type="number" min="0" max="23" inputmode="numeric" placeholder="ч." aria-label="Продлить на часов" data-hours="${p.id}" /><button type="button" class="btn btn--primary cp-sm" data-renew="${p.id}"><i class="btn-plus" aria-hidden="true"></i>Продлить</button></div>
        <div class="cp-row"><button type="button" class="btn lk-btn2 cp-sm" data-creds="${p.id}">Лог/Пас</button><button type="button" class="btn lk-btn2 cp-sm" data-dl="${p.id}">Скачать</button>${p.mobile ? `<button type="button" class="btn lk-btn2 cp-sm" data-pick="${p.id}">Выбрать IP</button><button type="button" class="btn lk-btn2 cp-sm" data-modem="${p.id}">Замена IP модема</button>` : `<button type="button" class="btn lk-btn2 cp-sm" data-srvip="${p.id}">Замена IP</button>`}</div>
      </footer>
    </article>`;
  }
  // Большое окно выбора IP: поиск и таблица вместо мелкого выпадающего списка
  function pickIp(p) {
    const cur = `${p.op}-${p.city}`;
    const rows = (g) => IPS.map((x, i) => [x, i]).filter(([x]) => x[0] === g).map(([x, i]) => {
      const now = x[3] === p.modem;
      return `<button type="button" class="cp-ip${now ? ' is-now' : ''}" data-ip="${i}" data-q="${esc(`${x[3]} ${x[4]} server${x[2]} ${x[1]}`.toLowerCase())}"${now ? ' disabled' : ''}>
        <span class="cp-ip__addr">${x[3]}</span><span class="cp-ip__geo">${esc(x[4].replace('-', ' · '))}</span><span class="cp-ip__srv">server${x[2]} <small>${x[1]}</small></span>
        <span class="cp-ip__up">${x[5].toFixed(2)}%</span><span class="cp-ip__sp${x[6] && x[6] < 3 ? ' is-slow' : ''}">${x[6] ? `${x[6].toFixed(2)} Мбит` : 'скорость ?'}${x[6] && x[6] < 3 ? '<em>медленный</em>' : ''}${now ? '<em class="is-now">текущий</em>' : ''}</span></button>`;
    }).join('');
    dialog.dataset.px = p.id;
    dialog.innerHTML = `<div class="px-form cp-ips">${head('Выбрать IP', `Прокси ${p.id}, сейчас ${p.modem} · ${esc(cur.replace('-', ' · '))}`)}
      <label class="px-search cp-ips__search"><span>${icon('search')}</span><input class="input" type="search" placeholder="IP, оператор, город или сервер" aria-label="Поиск IP" data-ipq /></label>
      <div class="cp-ips__head" aria-hidden="true"><span>IP</span><span>Оператор · город</span><span>Сервер</span><span>Uptime</span><span>Скорость</span></div>
      <div class="cp-ips__list">
        <p class="cp-ips__group">На этом же сервере <small>порт не изменится</small></p>${rows('same')}
        <p class="cp-ips__group is-warn">Другой сервер <small>порт сменится — клиенту нужно перекачать прокси или поправить порт</small></p>${rows('other')}
        <p class="cp-empty" data-ip-none hidden>Ничего не нашлось</p>
      </div></div>`;
    dialog.classList.add('is-wide');
    dialog.showModal();
    dialog.querySelector('[data-ipq]').focus();
  }
  // Как «Мои прокси» в кабинете клиента: таблица, фильтр по типу, поиск, панель действий снизу
  function proxy() {
    const all = s.proxies;
    const mob = all.filter((p) => p.mobile);
    const srv = all.filter((p) => !p.mobile);
    const kind = s.kind || 'all';
    const q = query();
    const list = found();
    const on = list.length && list.every((p) => s.sel.has(p.id));
    if (!all.length) return sum([['Всего', 0], ['Серверные', 0], ['Мобильные', 0]]) + empty('У клиента нет активных прокси');
    const n = s.sel.size;
    // Поиск по номеру заказа — шапка заказа и полные карточки
    const ord = q && s.orders.find((o) => String(o.no) === q);
    const inOrd = ord ? ofOrder(ord.no) : [];
    const canExpand = !inOrd.length && list.length > 0;
    const allOpen = canExpand && allOpened(list);
    // Строка списка — заказ; несколько прокси раскрываются под ней
    const units = inOrd.length ? inOrd : [...new Set(list.map((p) => p.order))].map((no) => {
      const g = list.filter((p) => p.order === no);
      return isGroup(no) ? { group: no, list: g } : g[0];
    });
    const pg = paged(units, inOrd.length ? 'Прокси' : 'Заказы');
    // IP виден без раскрытия карточки: у мобильных — модема, у серверных — самого прокси.
    // Адрес, Auth IP и логин показываем, только если нашлось по ним
    const ipLine = (p) => {
      const [ip, what] = p.mobile ? [p.modem, 'IP модема'] : [addrOf(p), 'Адрес'];
      return `<button type="button" class="cp-copy cp-addrcopy" data-copy="${esc(ip)}" data-what="${what}" title="Скопировать: ${what}"><span>${p.mobile ? 'Модем ' : ''}${mark(ip)}</span>${COPY}</button>`;
    };
    const hits = (p) => (q ? [['', p.mobile && addrOf(p)], ['Auth IP ', p.auth], ['Логин ', p.login]] : [])
      .filter(([, v]) => v && v.toLowerCase().includes(q)).map(([l, v]) => `<small class="cp-sub__note">${l}${mark(v)}</small>`).join('');
    const proxyRow = (p, pos = null) => {
      const open = s.open.has(p.id);
      const remaining = rentalRemaining(p.end);
      return `<tr class="cp-pxrow${pos ? ` cp-sub${pos.last ? ' is-last' : ''}` : ''}${open ? ' is-open' : ''}${s.sel.has(p.id) ? ' is-sel' : ''}" data-toggle-px="${p.id}">
          <td><input type="checkbox" class="cp-cb" data-sel="${p.id}"${s.sel.has(p.id) ? ' checked' : ''} aria-label="Выбрать прокси ${p.id}" /></td>
          <td class="cp-strong"><button type="button" class="cp-copy cp-idcopy" data-copy="${p.id}" data-what="ID" title="Скопировать ID"><span>${mark(p.id)}</span>${COPY}</button></td>
          <td>${pos ? '' : `<span class="cp-pxtype">${p.mobile ? 'Мобильный приватный' : 'Серверный IPv4'}</span>`}${ipLine(p)}${hits(p)}</td>
          <td class="cp-muted">${pos ? `${pos.n} из ${pos.of}` : `<button type="button" class="cp-orderlink" data-q-order="${p.order}" title="Показать все прокси заказа ${p.order}"><span class="cp-xs">Заказ </span>${mark(p.order)}</button> <span class="cp-grp__n is-one">1 шт.</span>`}</td>
          <td>${p.mobile ? `${mark(p.city)}, ${mark(p.op)}` : 'Россия'}</td>
          <td class="cp-date${remaining.soon ? ' is-soon' : ''}" title="Действует до ${fmt(p.end)}">${remaining.text}</td>
          <td class="cp-muted">${p.auto ? 'Включено' : 'Выключено'}</td>
          <td class="cp-end"><button type="button" class="icon-btn icon-btn--plain cp-chev lk-disclosure" aria-expanded="${open}" aria-label="${open ? 'Скрыть' : 'Показать'} прокси ${p.id}">${CHEV}</button></td>
        </tr>${open ? `<tr class="cp-pxdet"><td colspan="8">${proxyCard(p)}</td></tr>` : ''}`;
    };
    const groupRow = ({ group, list: g }) => {
      const whole = ofOrder(group);
      const open = orderOpen(group);
      const first = g.reduce((a, b) => (b.end < a.end ? b : a));
      const remaining = rentalRemaining(first.end);
      const geo = [...new Set(g.map((x) => (x.mobile ? `${x.city}, ${x.op}` : 'Россия')))];
      const autos = g.filter((x) => x.auto).length;
      const ids = g.map((x) => x.id).sort((a, b) => a - b);
      return `<tr class="cp-pxrow cp-grp${g.every((x) => s.sel.has(x.id)) ? ' is-sel' : ''}${open ? ' is-open' : ''}" data-toggle-order="${group}">
          <td><input type="checkbox" class="cp-cb" data-sel-order="${group}"${g.every((x) => s.sel.has(x.id)) ? ' checked' : ''} aria-label="${g.length < whole.length ? 'Выбрать найденные прокси заказа' : 'Выбрать весь заказ'} ${group}" /></td>
          <td class="cp-strong cp-ids">${ids[0]}<small>${ids.length < 2 ? '' : ids.at(-1) - ids[0] === g.length - 1 ? `по ${ids.at(-1)}` : `и ещё ${g.length - 1}`}</small></td>
          <td>${first.mobile ? 'Мобильные приватные' : 'Серверные IPv4'}</td>
          <td class="cp-muted cp-ordcell"><button type="button" class="cp-orderlink" data-q-order="${group}" title="Открыть заказ ${group} отдельно"><span class="cp-xs">Заказ </span>${mark(group)}</button> <span class="cp-grp__n">${g.length < whole.length ? `${g.length} из ${whole.length}` : `${g.length} шт.`}</span></td>
          <td>${esc(geo[0])}${geo.length > 1 ? ` <span class="cp-muted">+${geo.length - 1}</span>` : ''}</td>
          <td class="cp-date${remaining.soon ? ' is-soon' : ''}" title="Ближайшее окончание аренды: ${fmt(first.end)}">${remaining.text}</td>
          <td class="cp-muted">${autos === 0 ? 'Выключено' : autos === g.length ? 'Включено' : `Включено у ${autos}`}</td>
          <td class="cp-end"><button type="button" class="icon-btn icon-btn--plain cp-chev lk-disclosure cp-grp__go" aria-expanded="${open}" aria-label="${open ? 'Свернуть' : 'Развернуть'} заказ ${group}">${CHEV}</button></td>
        </tr>${open ? g.map((p, i) => proxyRow(p, { n: whole.indexOf(p) + 1, of: whole.length, last: i === g.length - 1 })).join('') : ''}`;
    };
    let ordHead = '';
    if (inOrd.length) {
      const days = Math.min(...inOrd.map((p) => left(p.end)));
      const geo = [...new Set(inOrd.map((p) => (p.mobile ? `${p.city}, ${p.op}` : 'Россия')))].join(' · ');
      ordHead = `<div class="cp-ordhead"><input type="checkbox" class="cp-cb" data-sel-order="${ord.no}"${inOrd.every((p) => s.sel.has(p.id)) ? ' checked' : ''} aria-label="Выбрать весь заказ ${ord.no}" />
        <div class="cp-ordhead__main"><b>Заказ ${ord.no}</b><span>${esc(ord.item)} · ${esc(geo)}</span></div>
        <span class="cp-badge">${inOrd.length} шт.</span><span class="cp-badge${days <= 3 ? ' is-bad' : ' is-ok'}">Осталось ${days} д.</span>
        <button type="button" class="btn lk-btn2 cp-sm" data-q-order="">Все прокси</button></div>`;
    }
    const act = (id, t, cls = '') => `<button type="button" class="btn lk-btn2 cp-sm${cls}" data-bulk-go="${id}"${n ? '' : ' disabled'}>${t}</button>`;
    // Низ списка: выбор действия и «Выполнить», как на старом сайте; страницы справа
    const acts = [['renew', 'Продлить'], ['auto', 'Автопродление'], ['auth', 'Авторизация по IP'], ['download', 'Скачать'], ['rotation', 'Ротация'], ['unauth', 'Убрать авторизацию'], ['replace', 'Заменить серверные'], ['delete', 'Удалить (перерасчёт)']];
    const cur = acts.find(([id]) => id === s.act);
    const foot = `<div class="cp-pxfoot${n ? ' is-on' : ''}">
        <div class="px-bulk cp-pxacts">
          <div class="cp-dd cp-act"><button type="button" class="cp-dd__btn" aria-haspopup="true" aria-expanded="false" data-act-btn><span>${cur ? cur[1] : 'Выберите действие'}</span><span class="cp-dd__chev" aria-hidden="true">${CHEV}</span></button>
            <ul class="cp-dd__list cp-act__list" hidden>${acts.map(([id, t]) => `<li><button type="button" class="cp-dd__opt${id === 'delete' ? ' is-danger' : ''}" data-act="${id}">${t}</button></li>`).join('')}</ul></div>
          <button type="button" class="btn btn--primary" data-run data-bulk-go="${cur ? s.act : ''}"${n ? '' : ' aria-disabled="true"'}>Выполнить</button>
          <span class="cp-selcount">Выбрано <b>${n}</b>${n ? '<button type="button" class="lk-link cp3-more" data-sel-clear>Снять</button>' : ''}</span>
        </div>
        ${pg.pages}
      </div>`;
    // Есть раскрытое — список растёт по содержимому, листается вся страница
    const long = canExpand && pg.rows.some((u) => (u.group ? orderOpen(u.group) : s.open.has(u.id)));
    return `
    <section class="lk-card cp-card cp-pxlist${long ? ' is-long' : ''}">
      <div class="cp-tools">
        <div class="sv-chips" role="group" aria-label="Тип прокси">${[['all', 'Все', all.length], ['mob', 'Мобильные', mob.length], ['srv', 'Серверные', srv.length]].map(([id, t, c]) => `<button type="button" class="ba-chip" data-kind="${id}" aria-pressed="${kind === id}">${t}<b>${c}</b></button>`).join('')}</div>
        <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="IP, ID, заказ, город, логин" aria-label="Поиск прокси" value="${esc(s.q || '')}" data-pxq /></label>
        <button type="button" class="btn lk-btn2 cp-expand" data-expand-all aria-expanded="${allOpen}"${canExpand ? '' : ' disabled'}><span${allOpen ? ' class="is-off" aria-hidden="true"' : ''}>Развернуть все</span><span${allOpen ? '' : ' class="is-off" aria-hidden="true"'}>Свернуть все</span></button>
      </div>
      ${ordHead}
      ${inOrd.length ? `<div class="cp-scroll"><div class="cp-ordlist">${pg.rows.map((p) => proxyCard(p)).join('')}</div></div>${foot}` : list.length ? `<div class="cp-scroll"><table class="cp-table cp-pxt"><thead><tr><th scope="col"><input type="checkbox" class="cp-cb" data-sel-all${on ? ' checked' : ''} aria-label="Выбрать все в списке" /></th><th scope="col">ID</th><th scope="col">Тип</th><th scope="col">Заказ</th><th scope="col">Локация</th><th scope="col">Осталось</th><th scope="col">Автопродление</th><th scope="col"><span class="sr-only">Подробнее</span></th></tr></thead>
      <tbody>${pg.rows.map((p) => (p.group ? groupRow(p) : proxyRow(p))).join('')}</tbody></table></div>${foot}` : empty('Ничего не нашлось')}
    </section>
`;
  }

  /* ---------- Партнёрка ---------- */
  const partner = () => sum([['Выплачено', rub(s.partner.paid)], ['Осталось выплатить', rub(s.partner.due), 'is-ok'], ['Заказов партнёров', s.partner.orders]]) + (s.partner.orders ? '' : empty('Нет заказов партнёров'));

  /* ---------- Профиль ---------- */
  function profile() {
    const p = s.profile;
    return `<div class="cp-grid">
      <form class="lk-card cp-card cp-form" data-form="pass" novalidate><h3>Пароль</h3>${field('pass', 'Новый пароль', 'type="password" autocomplete="new-password" minlength="6" placeholder="Введите новый пароль" required')}<button type="submit" class="btn btn--primary">Сохранить пароль</button></form>
      <form class="lk-card cp-card cp-form" data-form="tg" novalidate><h3>Telegram</h3>${field('tg', 'Telegram ID', `inputmode="numeric" placeholder="Telegram ID" value="${esc(p.tg)}"`)}<button type="submit" class="btn btn--primary">Сохранить Telegram</button></form>
      <form class="lk-card cp-card cp-form cp-wide" data-form="msg" novalidate><h3>Сообщение в Telegram</h3><label class="pf-field cp-field"><span>Текст сообщения</span><textarea class="input" name="msg" rows="4" required placeholder="Сообщение клиенту"></textarea></label>${p.tg ? '' : '<p class="cp-note">Сначала укажите Telegram ID клиента</p>'}<button type="submit" class="btn lk-btn2"${p.tg ? '' : ' disabled'}>Отправить сообщение</button></form>
      <section class="lk-card cp-card cp-form"><h3>Подтверждение личности (T-ID)</h3><p class="cp-kyc${p.kyc ? ' is-ok' : ''}">${p.kyc ? `Подтверждена (kyc_level=${p.kyc})` : 'Не подтверждена (kyc_level=0)'}</p></section>
      <form class="lk-card cp-card cp-form cp-wide" data-form="req" novalidate><h3>Реквизиты клиента</h3>
        <div class="cp-find">${field('find', 'Поиск по ИНН', 'inputmode="numeric" pattern="\\d{10}|\\d{12}" placeholder="10 или 12 цифр"')}<button type="button" class="btn btn--primary" data-inn>Найти</button></div>
        <div class="cp-req">${field('org', 'Название организации / ФИО ИП', `placeholder="ООО Компания или Иванов Иван Иванович" value="${esc(p.org)}"`)}${field('inn', 'ИНН', `inputmode="numeric" pattern="\\d{10}|\\d{12}" placeholder="1234567890" value="${esc(p.inn)}"`)}${field('kpp', 'КПП (только для юрлиц)', `inputmode="numeric" pattern="\\d{9}" placeholder="Необязательно" value="${esc(p.kpp)}"`)}${field('phone', 'Телефон', `type="tel" placeholder="+79001234567" value="${esc(p.phone)}"`)}</div>
        <button type="submit" class="btn btn--primary">Сохранить реквизиты</button></form>
    </div>`;
  }

  /* ---------- Логи ---------- */
  function logs() {
    if (!s.logs.length) return empty('Записей пока нет');
    const { rows, pager } = paged(s.logs, 'Записи');
    return `<section class="lk-card cp-card"><table class="cp-table cp-logs"><thead><tr><th scope="col">ID</th><th scope="col">Действие</th><th scope="col">IP</th><th scope="col">UA</th><th scope="col">Дата</th></tr></thead><tbody>${rows.map((l) => `<tr>
      <td class="cp-muted">${l.id}</td><td class="cp-strong">${esc(l.action)}</td><td class="cp-mono">${l.ip}</td><td class="cp-ua" title="${esc(l.ua)}">${esc(l.ua)}</td><td class="cp-date">${fmt(l.date)}</td></tr>`).join('')}</tbody></table>${pager}</section>`;
  }

  /* ---------- Настройки прокси ---------- */
  const other = () => `<section class="lk-card cp-card cp-form cp-settings"><label class="cp-auto cp-other"><span>Единый логин и пароль<small>Для всех прокси этого клиента</small></span><button type="button" class="sv-sw" role="switch" aria-checked="${s.same}" data-same aria-label="Единый логин и пароль для всех прокси"></button></label></section>`;

  const VIEWS = { wallet, orders, proxy, partner, profile, logs, other };
  function show(next, keepPage) {
    tab = next;
    if (!keepPage) page = 1;
    $$('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', `cp-t-${tab}`);
    if (keepPage) panel.innerHTML = VIEWS[tab]();
    else fit();
    history.replaceState(null, '', `#clients/${s.id}/${tab}`);
  }
  // ПК: на странице столько строк, сколько влезает в экран, — остальное на следующих страницах
  const oneScreen = matchMedia('(min-width: 1024px) and (min-height: 640px)');
  function fit() {
    size = pageSize.value;
    panel.innerHTML = VIEWS[tab]();
  }
  let resizing;
  let width = innerWidth;
  const onResize = () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (!panel.isConnected) return removeEventListener('resize', onResize);
      if (phone.matches) { // на телефоне меняется только высота (адресная строка) — показанное не сбрасываем
        if (innerWidth !== width) panel.innerHTML = VIEWS[tab]();
        width = innerWidth;
        return;
      }
      width = innerWidth;
      const first = (page - 1) * size;
      const keep = page;
      fit();
      page = Math.floor(first / size) + 1;
      if (page !== 1 || keep !== 1) panel.innerHTML = VIEWS[tab]();
    }, 150);
  };
  addEventListener('resize', onResize);

  // Перерисовка вкладки «Прокси» без прыжка страницы
  // Раскрытие и выбор не сбрасывают прокрутку; новый запрос, фильтр или страница — список с начала
  const listKey = () => [tab, page, s.kind, s.q].join('|');
  let drawn = '';
  const redraw = (keep) => {
    const y = scrollY;
    const at = keep && panel.querySelector(keep)?.getBoundingClientRect().top;
    const top = drawn === listKey() || !drawn ? panel.querySelector('.cp-scroll')?.scrollTop : 0;
    show(tab, true);
    drawn = listKey();
    const box = panel.querySelector('.cp-scroll');
    if (box && top) box.scrollTop = top;
    scrollTo({ top: y, behavior: 'instant' });
    // Нажатая строка остаётся под курсором, даже если прокрутка перешла от списка к странице
    const row = keep && panel.querySelector(keep);
    if (row && at !== undefined) {
      const shift = () => row.getBoundingClientRect().top - at;
      if (box) box.scrollTop += shift();
      scrollBy({ top: shift(), behavior: 'instant' });
    }
  };
  const px = (id) => s.proxies.find((p) => p.id === +id);
  const selected = () => s.proxies.filter((p) => s.sel.has(p.id));
  const download = (list) => {
    const text = list.map((p) => `${p.mobile ? p.host : p.addr}:${p.port}:${p.login}:${p.pass}`).join('\n');
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: `proxy-${s.id}.txt` });
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Скачано прокси: ${list.length}`);
  };
  const extend = (list, days, hours) => {
    list.forEach((p) => (p.end += days * DAY + hours * 36e5));
    redraw();
    toast(`Продлено: ${list.length} шт. на ${days ? `${days} д.` : ''}${days && hours ? ' ' : ''}${hours ? `${hours} ч.` : ''}`);
  };

  /* ---------- События ---------- */
  // Выпадающий список «Отпечаток» в стиле сайта
  const ddClose = (dd, focus) => {
    if (!dd) return;
    const btn = dd.querySelector('[data-dd-btn], [data-act-btn]');
    dd.querySelector('.cp-dd__list').hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (focus) btn.focus();
  };
  const ddActive = (dd, li) => {
    dd.querySelectorAll('.cp-dd__opt').forEach((x) => x.classList.toggle('is-active', x === li));
  };
  const ddPick = (dd, li) => {
    const p = px(dd.dataset.dd);
    p.print = li.dataset.ddOpt;
    dd.querySelectorAll('.cp-dd__opt').forEach((x) => x.setAttribute('aria-selected', x === li));
    dd.querySelector('[data-dd-btn] span').textContent = p.print;
    ddClose(dd, true);
    toast(`Отпечаток: ${p.print}`);
  };
  document.addEventListener('click', (e) => {
    root.querySelectorAll('.cp-dd').forEach((dd) => { if (!dd.contains(e.target)) ddClose(dd); });
  });
  root.addEventListener('click', (e) => {
    const ab = e.target.closest('[data-act-btn]');
    if (ab) {
      const list = ab.nextElementSibling;
      list.hidden = !list.hidden;
      ab.setAttribute('aria-expanded', String(!list.hidden));
      return;
    }
    const ao = e.target.closest('[data-act]');
    if (ao) {
      s.act = ao.dataset.act;
      const dd = ao.closest('.cp-dd');
      dd.querySelector('[data-act-btn] span').textContent = ao.textContent;
      dd.parentElement.querySelector('[data-run]').dataset.bulkGo = s.act;
      return ddClose(dd, true);
    }
    const ddb = e.target.closest('[data-dd-btn]');
    if (ddb) {
      const dd = ddb.closest('.cp-dd');
      const list = dd.querySelector('.cp-dd__list');
      if (!list.hidden) return ddClose(dd);
      list.hidden = false;
      ddb.setAttribute('aria-expanded', 'true');
      ddActive(dd, list.querySelector('[aria-selected="true"]'));
      list.focus({ preventScroll: true });
      return;
    }
    const ddo = e.target.closest('[data-dd-opt]');
    if (ddo) return ddPick(ddo.closest('.cp-dd'), ddo);
    const t = e.target;
    const get = (q) => t.closest(q);
    if (get('[data-back]')) { e.preventDefault(); back(); return; }
    const tb = get('[data-tab]');
    if (tb) return show(tb.dataset.tab);
    if (get('[data-close]')) return dialog.close();

    const pg = get('[data-page]');
    if (pg) { if (pg.getAttribute('aria-disabled') !== 'true') { page = +pg.dataset.page; show(tab, true); drawn = listKey(); } return; }
    const cp = get('[data-copy]');
    if (cp) return copy(cp.dataset.copy, cp.dataset.what);

    if (get('[data-topup]')) {
      return ask({
        title: 'Корректировка баланса', sub: `Сейчас: ${rub(s.bal)}`, ok: 'Применить',
        body: `${field('amount', 'Сумма корректировки, ₽', 'type="number" step="0.01" inputmode="decimal" placeholder="Например, 500 или −200" required')}${field('reason', 'Комментарий (необязательно)', 'placeholder="Например, компенсация за простой"')}<p class="cp-note">Отрицательная сумма — списание с баланса.</p>`,
        submit(f) {
          const v = Math.round(parseFloat(f.amount.value) * 100) / 100;
          if (!v) { f.amount.setCustomValidity('Введите сумму, отличную от нуля'); f.amount.reportValidity(); return false; }
          s.bal = Math.round((s.bal + v) * 100) / 100;
          s.wallet.unshift({ no: s.wallet[0].no + 1, type: v > 0 ? 'Пополнение' : 'Списание', date: Date.now(), details: 'Корректировка администратором', note: f.reason.value.trim(), sum: v, bal: s.bal });
          balance();
          show('wallet');
          toast(v > 0 ? `Баланс пополнен на ${rub(v)}` : `Списано ${rub(-v)}`);
        },
      });
    }
    if (get('[data-tg-write]')) {
      if (!s.profile.tg) return toast('У клиента не указан Telegram ID — добавьте его в «Профиле»', 'warn');
      return ask({ title: 'Сообщение в Telegram', sub: s.email, ok: 'Отправить', body: '<label class="pf-field cp-field"><span>Текст сообщения</span><textarea class="input" name="msg" rows="5" required placeholder="Сообщение клиенту"></textarea></label>', submit: () => toast('Сообщение отправлено в Telegram') });
    }
    const rs = get('[data-restore]');
    if (rs) return ask({ title: `Восстановить заказ ${rs.dataset.restore}?`, body: '<p class="cp-note">Прокси заказа снова станут активны у клиента.</p>', ok: 'Восстановить', submit: () => toast(`Заказ ${rs.dataset.restore} восстановлен`) });

    // Прокси
    const kd = get('[data-kind]');
    if (kd) { s.kind = kd.dataset.kind; page = 1; return redraw(); }
    const tp = get('[data-toggle-px]');
    if (tp && !get('input, select, a, .cp-pxdet') && (!get('button') || get('.cp-chev'))) {
      const id = +tp.dataset.togglePx;
      s.open.has(id) ? s.open.delete(id) : s.open.add(id);
      return redraw(`[data-toggle-px="${id}"]`);
    }
    const tog = get('[data-toggle-order]');
    if (tog && !get('input, select, a') && (!get('button') || get('.cp-chev'))) {
      const no = +tog.dataset.toggleOrder;
      setOrder(no, !orderOpen(no));
      return redraw(`[data-toggle-order="${no}"]`);
    }
    if (get('[data-expand-all]')) {
      // Часть раскрыта вручную — раскрываем остальные; сворачиваем, только когда открыты все
      const list = found();
      const open = !allOpened(list);
      groupsOf(list).forEach((no) => setOrder(no, open));
      list.forEach((p) => s.open[open ? 'add' : 'delete'](p.id));
      redraw();
      // Свернули из середины длинного списка — показываем его начало
      const card = panel.querySelector('.cp-pxlist');
      if (!open && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start', behavior: 'instant' });
      root.querySelector('[data-expand-all]')?.focus({ preventScroll: true });
      return;
    }
    const pa = get('[data-pick-all]');
    if (pa) {
      const kind = pa.dataset.pickAll;
      if (kind === 'all' && s.sel.size === s.proxies.length) s.sel.clear();
      else s.proxies.filter((p) => kind === 'all' || (kind === 'mob') === p.mobile).forEach((p) => s.sel.add(p.id));
      return redraw();
    }
    const ck = get('[data-check]');
    if (ck) {
      const p = px(ck.dataset.id);
      const name = ck.dataset.check === 'yandex' ? 'Яндекс' : 'ipinfo';
      s.checks[p.id] = `<div class="cp-ck is-wait" role="status"><span class="cp-ck__ic" aria-hidden="true"></span><span><b>Проверяем…</b><small>через ${name}</small></span></div>`;
      redraw();
      setTimeout(() => {
        const ip = `203.0.113.${(p.id % 200) + 10}`;
        s.checks[p.id] = `<div class="cp-ck" role="status"><span class="cp-ck__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></span><span><b>Прокси работает</b><small>Проверка через ${name}</small></span><span class="cp-ck__ip"><small>Внешний IP</small><button type="button" class="cp-copy" data-copy="${ip}" data-what="IP" title="Скопировать"><span>${ip}</span>${COPY}</button></span></div>`;
        if (tab === 'proxy') redraw();
      }, 900);
      return;
    }
    const au = get('[data-auto]');
    if (au) {
      const p = px(au.dataset.auto);
      p.auto = !p.auto;
      au.setAttribute('aria-checked', p.auto);
      return toast(p.auto ? 'Автопродление включено' : 'Автопродление выключено');
    }
    const rn = get('[data-renew]');
    if (rn) {
      const d = +root.querySelector(`[data-days="${rn.dataset.renew}"]`).value || 0;
      const h = +root.querySelector(`[data-hours="${rn.dataset.renew}"]`).value || 0;
      if (!d && !h) return toast('Укажите дни или часы', 'warn');
      return extend([px(rn.dataset.renew)], d, h);
    }
    const rt = get('[data-rot-save]');
    if (rt) {
      const p = px(rt.dataset.rotSave);
      p.rotation = Math.max(0, +root.querySelector(`[data-rot="${p.id}"]`).value || 0);
      return toast(p.rotation ? `Ротация: каждые ${p.rotation} мин.` : 'Ротация выключена');
    }
    const cr = get('[data-creds]');
    if (cr) {
      const p = px(cr.dataset.creds);
      return ask({ title: 'Сменить логин и пароль?', sub: `Прокси ${p.id}`, body: '<p class="cp-note">Старые данные перестанут работать, клиенту нужно будет обновить их в своих программах.</p>', ok: 'Сменить', submit() { p.login = `demo${rnd(4)}`; p.pass = rnd(10); redraw(); toast('Новые логин и пароль созданы'); } });
    }
    const dl = get('[data-dl]');
    if (dl) return download([px(dl.dataset.dl)]);
    const si = get('[data-srvip]');
    if (si) {
      const p = px(si.dataset.srvip);
      return ask({ title: 'Заменить IP?', sub: `Прокси ${p.id}, сейчас ${p.addr}:${p.port}`, body: '<p class="cp-note">Прокси получит новый IP на том же сервере. Логин и пароль не изменятся.</p>', ok: 'Заменить', danger: true, submit() { p.addr = `198.51.100.${(p.id + Date.now()) % 200 + 20}`; redraw(); toast('IP заменён'); } });
    }
    const oq = get('[data-q-order]');
    if (oq) { s.q = oq.dataset.qOrder; s.shutOrders.clear(); s.kind = 'all'; page = 1; return tab === 'proxy' ? redraw() : show('proxy'); }
    const md = get('[data-modem]');
    if (md) {
      const p = px(md.dataset.modem);
      return ask({ title: 'Заменить IP модема?', sub: `Прокси ${p.id}, сейчас ${p.modem}`, body: '<p class="cp-note">Прокси получит новый IP. Соединения клиента ненадолго прервутся.</p>', ok: 'Заменить', danger: true, submit() { p.modem = `192.168.${(p.id + Date.now()) % 90 + 10}.100`; redraw(); toast('IP модема заменён'); } });
    }
    const vl = get('[data-vless]');
    if (vl) {
      const p = px(vl.dataset.vless);
      return copy(`vless://${rnd(8)}-${rnd(4)}@${p.host}:443?type=tcp&security=reality#frigate-${p.id}`, 'Ключ VLESS');
    }
    const pk = get('[data-pick]');
    if (pk) return pickIp(px(pk.dataset.pick));
    const ip = get('[data-ip]');
    if (ip) {
      const x = IPS[+ip.dataset.ip];
      const p = px(dialog.dataset.px);
      dialog.classList.remove('is-wide');
      return ask({
        title: 'Перенести прокси на этот IP?', sub: `${x[3]} · ${x[4]}, server${x[2]}`, ok: 'Перенести', danger: x[0] === 'other',
        body: x[0] === 'other' ? '<p class="cp-warn-box">Другой сервер: порт сменится. Клиенту нужно перекачать прокси или поправить порт.</p>' : '<p class="cp-note">Сервер тот же, порт не изменится.</p>',
        submit() { p.modem = x[3]; p.server = x[2]; [p.op, p.city] = x[4].split('-'); if (x[0] === 'other') p.port += 7; redraw(); toast('Прокси перенесён'); },
      });
    }
    if (get('[data-sel-clear]')) { s.sel.clear(); return redraw(); }
    if (get('[data-bulk-go]')) {
      if (get('[data-bulk-go]').getAttribute('aria-disabled') === 'true') return toast('Сначала отметьте прокси галочкой', 'warn');
      const act = get('[data-bulk-go]').dataset.bulkGo;
      const list = selected();
      if (!act) return toast('Выберите действие', 'warn');
      const n = `Выбрано прокси: ${list.length}`;
      if (act === 'download') return download(list);
      if (act === 'renew') return ask({ title: 'Продлить выбранные прокси', sub: n, ok: 'Продлить', body: `<div class="cp-two">${field('days', 'Дней', 'type="number" min="0" inputmode="numeric" placeholder="0"')}${field('hours', 'Часов', 'type="number" min="0" max="23" inputmode="numeric" placeholder="0"')}</div>`, submit(f) { const d = +f.days.value || 0; const h = +f.hours.value || 0; if (!d && !h) { f.days.setCustomValidity('Укажите дни или часы'); f.days.reportValidity(); return false; } extend(list, d, h); } });
      if (act === 'auto') return ask({ title: 'Автопродление', sub: n, ok: 'Применить', body: '<div class="cp-two"><label class="check"><input type="radio" name="auto" value="1" checked /><span>Включить</span></label><label class="check"><input type="radio" name="auto" value="0" /><span>Выключить</span></label></div>', submit(f) { const on = f.auto.value === '1'; list.forEach((p) => (p.auto = on)); redraw(); toast(on ? 'Автопродление включено' : 'Автопродление выключено'); } });
      if (act === 'rotation') {
        const mob = list.filter((p) => p.mobile);
        if (!mob.length) return toast('Ротация есть только у мобильных прокси', 'warn');
        return ask({ title: 'Установить ротацию', sub: `Мобильных прокси: ${mob.length}`, ok: 'Установить', body: field('min', 'Период, минут (0 — выключить)', 'type="number" min="0" max="1440" inputmode="numeric" required value="10"'), submit(f) { mob.forEach((p) => (p.rotation = +f.min.value || 0)); redraw(); toast('Ротация установлена'); } });
      }
      if (act === 'auth') return ask({ title: 'Авторизация по IP', sub: n, ok: 'Установить', body: field('ip', 'IP-адрес клиента', 'inputmode="decimal" pattern="(\\d{1,3}\\.){3}\\d{1,3}" placeholder="203.0.113.10" required'), submit(f) { list.forEach((p) => (p.auth = f.ip.value.trim())); redraw(); toast('Авторизация по IP установлена'); } });
      if (act === 'unauth') return ask({ title: 'Удалить авторизацию по IP?', sub: n, ok: 'Удалить', submit() { list.forEach((p) => (p.auth = '')); redraw(); toast('Авторизация по IP удалена'); } });
      if (act === 'replace') {
        const srv = list.filter((p) => !p.mobile);
        if (!srv.length) return toast('Массовая замена — только для серверных прокси', 'warn');
        return ask({ title: 'Заменить серверные прокси?', sub: `Серверных прокси: ${srv.length}`, ok: 'Заменить', danger: true, body: '<p class="cp-note">Клиент получит новые адреса. Старые перестанут работать.</p>', submit() { srv.forEach((p) => (p.addr = `203.0.113.${(p.id + Date.now()) % 200 + 20}`)); redraw(); toast(`Заменено прокси: ${srv.length}`); } });
      }
      if (act === 'delete') {
        const back = list.reduce((a, p) => a + Math.round(left(p.end) * (p.mobile ? 86.67 : 1.9) * 100) / 100, 0);
        return ask({ title: 'Удалить прокси с перерасчётом?', sub: n, ok: 'Удалить', danger: true, body: `<p class="cp-warn-box">Прокси будут удалены, на баланс клиента вернётся ${rub(back)} за оставшиеся дни.</p>`, submit() {
          s.proxies = s.proxies.filter((p) => !s.sel.has(p.id));
          s.bal = Math.round((s.bal + back) * 100) / 100;
          s.wallet.unshift({ no: s.wallet[0].no + 1, type: 'Пополнение', date: Date.now(), details: 'Перерасчёт за удалённые прокси', note: `Прокси: ${list.map((p) => p.id).join(', ')}`, sum: back, bal: s.bal });
          s.sel.clear();
          balance();
          redraw();
          toast('Прокси удалены, деньги возвращены на баланс');
        } });
      }
    }
    if (get('[data-same]')) {
      s.same = !s.same;
      get('[data-same]').setAttribute('aria-checked', s.same);
      return toast(s.same ? 'Одинаковые логины и пароли включены' : 'Одинаковые логины и пароли выключены');
    }
    if (get('[data-inn]')) {
      const f = get('form');
      const v = f.find.value.replace(/\D/g, '');
      if (!/^(\d{10}|\d{12})$/.test(v)) { f.find.setCustomValidity('Введите 10 или 12 цифр'); f.find.reportValidity(); return; }
      f.find.setCustomValidity('');
      f.org.value = v.length === 10 ? 'ООО «Пример»' : 'ИП Иванов Иван Иванович';
      f.inn.value = v;
      f.kpp.value = v.length === 10 ? '770101001' : '';
      toast('Реквизиты найдены — проверьте и сохраните');
    }
  });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.sel) {
      t.checked ? s.sel.add(+t.dataset.sel) : s.sel.delete(+t.dataset.sel);
      return redraw();
    }
    if (t.dataset.selAll !== undefined) {
      found().forEach((p) => (t.checked ? s.sel.add(p.id) : s.sel.delete(p.id)));
      return redraw();
    }
    if (t.dataset.selOrder) {
      found().filter((p) => p.order === +t.dataset.selOrder).forEach((p) => (t.checked ? s.sel.add(p.id) : s.sel.delete(p.id)));
      return redraw();
    }
    if (t.dataset.print) {
      px(t.dataset.print).print = t.value;
      toast(`Отпечаток: ${t.value}`);
    }
  });
  root.addEventListener('input', (e) => {
    e.target.setCustomValidity?.('');
    if (e.target.dataset.pxq !== undefined) {
      s.q = e.target.value;
      s.shutOrders.clear();
      page = 1;
      const pos = e.target.selectionStart;
      redraw();
      const box = root.querySelector('[data-pxq]');
      box.focus();
      box.setSelectionRange(pos, pos);
      return;
    }
    if (e.target.dataset.ipq === undefined) return;
    const q = e.target.value.trim().toLowerCase();
    let n = 0;
    dialog.querySelectorAll('[data-ip]').forEach((b) => { b.hidden = !!q && !b.dataset.q.includes(q); n += !b.hidden; });
    dialog.querySelector('[data-ip-none]').hidden = !!n;
  });
  dialog.addEventListener('close', () => dialog.classList.remove('is-wide'));
  root.addEventListener('keydown', (e) => {
    const ddl = e.target.closest?.('.cp-dd__list');
    if (ddl) {
      const dd = ddl.closest('.cp-dd');
      const opts = [...ddl.querySelectorAll('.cp-dd__opt')];
      const i = opts.findIndex((x) => x.classList.contains('is-active'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ddActive(dd, opts[(i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length]); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (opts[i]) ddPick(dd, opts[i]); }
      else if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.preventDefault(); ddClose(dd, e.key === 'Escape'); }
      return;
    }
    const tb = e.target.closest('[data-tab]');
    if (!tb || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const i = TABS.findIndex(([id]) => id === tb.dataset.tab);
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
    show(TABS[n][0]);
    root.querySelector(`[data-tab="${TABS[n][0]}"]`).focus();
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.closest('dialog')) {
      if (!f.checkValidity()) return f.reportValidity();
      if (onSubmit?.(f.elements) !== false) dialog.close();
      return;
    }
    if (!f.checkValidity()) return f.reportValidity();
    const kind = f.dataset.form;
    if (kind === 'pass') { f.reset(); toast('Пароль клиента изменён'); }
    if (kind === 'tg') { s.profile.tg = f.tg.value.trim(); show('profile'); toast(s.profile.tg ? 'Telegram ID сохранён' : 'Telegram ID удалён'); }
    if (kind === 'msg') { f.reset(); toast('Сообщение отправлено в Telegram'); }
    if (kind === 'req') { Object.assign(s.profile, { org: f.org.value.trim(), inn: f.inn.value.trim(), kpp: f.kpp.value.trim(), phone: f.phone.value.trim() }); toast('Реквизиты сохранены'); }
  });

  show(tab);
}
