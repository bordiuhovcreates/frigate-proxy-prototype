import { icon, hydrateIcons } from '../icons.js';
import { mountShell, initTabs, toast, openMenu } from './shell.js';

mountShell('servers');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rub = (n) => `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(n)} ₽`;

/* ---------- Вымышленные данные. ?state=empty — без серверов и выплат, ?state=money — есть что вывести ---------- */
const state = new URLSearchParams(location.search).get('state');
const empty = state === 'empty';
const SERVERS = empty ? [] : [{ id: 260, name: 'partner_70_srv1', ip: '192.0.2.191', modems: 31, proxy: 20, errors: 0, ok: true }];
// Платёжные системы: название, комиссия %, комиссия USDT, проверка реквизитов, подсказка об ошибке
const SYSTEMS = [
  ['Личный Кошелёк (email) - 0%', 0, 0, /^\S+@\S+\.\S+$/, 'Проверьте e-mail'],
  ['Безналичный расчёт (ИНН) - 0%', 0, 0, /^(\d{10}|\d{12})$/, 'ИНН — 10 или 12 цифр'],
  ['USDT TRC20 - комиссия 3 usdt (курс 83.06 руб.)', 0, 3, /^T\w{33}$/, 'Адрес TRC20: 34 символа, начинается с T'],
  ['СБП (банк и номер тел.) - 5%', 5, 0, /(\D.*(\d\D*){11})|((\d\D*){11}.*[a-zа-я])/i, 'Укажите банк и номер телефона'],
  ['VISA/MasterCard/MIR (номер карты) - RUB - 5%', 5, 0, /^(\d ?){16,19}$/, 'Номер карты — 16–19 цифр'],
];
const USDT = 83.06;
const CARD = 'VISA/MasterCard/MIR - RUB';
const W = '4100 0000 0000 0862';
const C = '2200 0000 0000 5069';
const PAYOUTS = empty ? [] : [
  ['2022-06-02T16:02', 1557, W, CARD], ['2022-05-04T21:52', 4451, C, 'Binance (freekassa.ru)'], ['2022-03-31T13:42', 6673, C, ''],
  ['2022-03-09T21:16', 233, 'name@example.com', 'Личный Кошелёк'], ['2022-02-22T00:57', 13820, W, ''], ['2022-02-01T22:18', 3854, W, ''],
  ['2022-01-02T17:59', 5038, C, ''], ['2021-11-29T10:13', 5479, C, ''], ['2021-10-31T17:07', 7173, C, ''], ['2021-09-29T02:14', 6229, C, ''],
  ...Array.from({ length: 15 }, (_, i) => [new Date(2021, 7 - Math.floor(i / 2), 28 - ((i * 11) % 25), 10 + (i % 12), (i * 17) % 60).toISOString(), 1200 + ((i * 937) % 6100), i % 3 ? C : W, '']),
].map(([at, sum, req, sys]) => ({ at: new Date(at), sum, req, sys }));
const paid = PAYOUTS.reduce((s, x) => s + x.sum, 0);
const RESERVE = empty ? 0 : 5000;
const reward = paid + (state === 'money' ? 12400 : 0);
let free = Math.max(0, reward - paid - RESERVE);

const day = (d) => d.toLocaleDateString('ru-RU');
const time = (d) => d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

/* ---------- Сервера ---------- */
$('[data-servers]').innerHTML = SERVERS.map(
  (s) => `<tr><td data-l="ID">${s.id}</td><td data-l="Название"><b>${s.name}</b></td><td data-l="IP">${s.ip}</td><td data-l="Модемов">${s.modems}</td><td data-l="Прокси">${s.proxy}</td><td data-l="Ошибки" class="${s.errors ? 'is-bad' : 'is-ok'}">${s.errors}</td><td data-l="Статус"><span class="lk-badge${s.ok ? ' is-ok' : ''}">${icon(s.ok ? 'checkCircle' : 'clock')}${s.ok ? 'Работает' : 'Не отвечает'}</span></td><td><button type="button" class="btn lk-btn2" data-soon="Модемы">Модемы</button></td></tr>`
).join('');
$('.ps-srv').hidden = !SERVERS.length;
$('[data-servers-empty]').hidden = !!SERVERS.length;

/* ---------- Списки со своим числом строк ---------- */
const LISTS = {
  sales: { items: [], row: () => '' },
  payouts: { items: PAYOUTS, row: (x) => `<tr><td>${day(x.at)} <i>${time(x.at)}</i></td><td><b>${rub(x.sum)}</b></td><td>${x.req}</td><td>${x.sys || '—'}</td><td><span class="lk-badge is-ok">${icon('checkCircle')}Оплачено</span></td></tr>` },
  cities: { items: [], row: () => '' },
  events: { items: [], row: () => '' },
};
function draw(name) {
  const l = LISTS[name];
  const box = $(`[data-list="${name}"]`);
  const size = l.size || 10;
  const all = Math.max(1, Math.ceil(l.items.length / size));
  l.page = Math.min(all, l.page || 1);
  const from = (l.page - 1) * size;
  const rows = l.items.slice(from, from + size);
  $('tbody', box).innerHTML = rows.map(l.row).join('');
  box.classList.toggle('is-empty', !rows.length);
  const pager = $('[data-pager]', box);
  if (!pager) return;
  pager.hidden = !rows.length;
  $('[data-count]', box).textContent = `Выплаты ${from + 1}–${from + rows.length} из ${l.items.length}`;
  const btn = (to, label, inner, cls) => `<button type="button" class="ba-page ${cls}" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}${cls === 'ba-page--num' && to === l.page ? ' aria-current="page"' : ''}>${inner}</button>`;
  // Номера: первая, последняя и соседи текущей
  const nums = Array.from({ length: all }, (_, i) => i + 1).filter((n) => n === 1 || n === all || Math.abs(n - l.page) <= 1);
  $('[data-pages]', box).innerHTML = all === 1 ? '' : btn(l.page - 1, 'Предыдущая страница', icon('arrowLeft'), 'ba-page--arrow') + nums.map((n, i) => `${n - nums[i - 1] > 1 ? '<span class="ba-page" aria-hidden="true">…</span>' : ''}${btn(n, `Страница ${n}`, n, 'ba-page--num')}`).join('') + btn(l.page + 1, 'Следующая страница', icon('arrowRight'), 'ba-page--arrow');
}
// «Строк на странице» — у списков, как на старом сайте
$$('[data-list]:not([data-list="cities"]) .ps-head').forEach((h) => h.insertAdjacentHTML('beforeend', '<p class="ps-size"><span>Строк на странице:</span><button type="button" class="ps-dd" data-size aria-haspopup="dialog" aria-label="Строк на странице: 10"><span>10</span></button></p>'));

function pick(btn, title, options, value, done) {
  openMenu(btn, title, options, value, done);
  const menu = $('.lk-menu');
  menu.style.width = matchMedia('(min-width: 768px)').matches ? `${btn.getBoundingClientRect().width}px` : '';
}

/* ---------- Вывод и выгрузка ---------- */
let system = SYSTEMS[0];
let server = 'Все серверы';
const req = $('#ps-req');
const submit = $('[data-pay] .ps-submit');
const error = (t) => {
  req.setAttribute('aria-invalid', String(!!t));
  $('#ps-req-err').textContent = t;
};
function money() {
  $('[data-sum]').innerHTML = [['Партнёрское вознаграждение', reward], ['Выплачено', paid], ['Резерв', RESERVE], ['Доступно к выводу', free]]
    .map(([t, n], i) => `<div${i === 3 ? ' class="is-ok"' : ''}><dt>${t}</dt><dd>${rub(n)}</dd></div>`)
    .join('');
  $('[data-system] span').textContent = system[0];
  $('[data-server] span').textContent = server;
  const get = system[2] ? `≈ ${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(Math.max(0, free / USDT - system[2]))} USDT` : rub(free * (1 - system[1] / 100));
  submit.textContent = free ? `Вывести ${rub(free)} · получите ${get}` : 'Вывести';
  submit.setAttribute('aria-disabled', String(!free));
}
req.addEventListener('input', () => error(''));
$('[data-pay]').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!free) return toast('Пока нечего выводить', 'warn');
  const v = req.value.trim();
  const bad = !v ? 'Введите реквизиты' : system[3].test(v) ? '' : system[4];
  error(bad);
  if (bad) return req.focus();
  toast(`Заявка на ${rub(free)} отправлена`);
  free = 0;
  req.value = '';
  money();
});
$('[data-xls]').addEventListener('submit', (e) => {
  e.preventDefault();
  const [a, b] = [$('#ps-from').value, $('#ps-to').value];
  if (a && b && a > b) return toast('Дата «с» позже даты «по»', 'warn');
  const from = a ? +new Date(`${a}T00:00`) : -Infinity;
  const to = b ? +new Date(`${b}T23:59:59`) : Infinity;
  // Транзакций в макете нет; выплаты к серверу не привязаны
  const rows = server === 'Все серверы' ? PAYOUTS.filter((x) => x.at >= from && x.at <= to) : [];
  if (!rows.length) return toast('За этот период операций нет', 'warn');
  const csv = [['Дата', 'Сумма', 'Реквизиты', 'Платёжная система'], ...rows.map((x) => [`${day(x.at)} ${time(x.at)}`, x.sum, x.req, x.sys])].map((r) => r.map((v) => `"${v}"`).join(';')).join('\r\n');
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv' })), download: 'partner-servers.csv' });
  link.click();
  URL.revokeObjectURL(link.href);
  toast(`Выгружено операций: ${rows.length}`);
});

document.addEventListener('click', (e) => {
  const get = (s) => e.target.closest(s);
  const sys = get('[data-system]');
  if (sys) pick(sys, 'Платёжная система', SYSTEMS.map((s) => s[0]), system[0], (v) => {
    system = SYSTEMS.find((s) => s[0] === v);
    error('');
    money();
  });
  const srv = get('[data-server]');
  if (srv) pick(srv, 'ID сервера', ['Все серверы', ...SERVERS.map((s) => String(s.id))], server, (v) => {
    server = v;
    money();
  });
  const size = get('[data-size]');
  if (size) {
    const name = size.closest('[data-list]').dataset.list;
    pick(size, 'Строк на странице', ['10', '50', '100', '500'], String(LISTS[name].size || 10), (v) => {
      Object.assign(LISTS[name], { size: Number(v), page: 1 });
      $('span', size).textContent = v;
      size.setAttribute('aria-label', `Строк на странице: ${v}`);
      draw(name);
    });
  }
  const to = get('[data-page]');
  if (to && !to.getAttribute('aria-disabled')) {
    const name = to.closest('[data-list]').dataset.list;
    LISTS[name].page = Number(to.dataset.page);
    draw(name);
    $(`[data-list="${name}"] [aria-current="page"]`)?.focus({ preventScroll: true });
  }
});

money();
Object.keys(LISTS).forEach(draw);
initTabs('list');
hydrateIcons();
