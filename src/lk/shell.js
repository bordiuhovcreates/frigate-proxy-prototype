/* Каркас ЛК: меню, верх и нижняя панель. Одинаковый для всех страниц кабинета */
import { icon, hydrateIcons } from '../icons.js';
import { cartQty } from '../cart-count.js';
import './calendar.js';
import './tabs.css';
import './list-layout.css';
import './proxy-selection.css';
import { initTableSpacing } from './table-spacing.js';

/* Иконки кабинета — набор владельца */
const LK_ICONS = {
  profile: ['0 0 512 512', '<circle cx="256" cy="128" r="128"/><path d="M256,298.667c-105.99,0.118-191.882,86.01-192,192C64,502.449,73.551,512,85.333,512h341.333 c11.782,0,21.333-9.551,21.333-21.333C447.882,384.677,361.99,298.784,256,298.667z"/>'],
  balance: ['0 0 24 24', '<path d="M21,6H5c-.859,0-1.672-.372-2.235-.999,.55-.614,1.349-1.001,2.235-1.001H23c1.308-.006,1.307-1.995,0-2H5C2.239,2,0,4.239,0,7v10c0,2.761,2.239,5,5,5H21c1.657,0,3-1.343,3-3V9c0-1.657-1.343-3-3-3Zm-1,9c-1.308-.006-1.308-1.994,0-2,1.308,.006,1.308,1.994,0,2Z"/>'],
  proxy: ['0 0 24 24', '<path d="M12,0A12,12,0,1,0,24,12,12.013,12.013,0,0,0,12,0Zm3.222,7H8.778A19.614,19.614,0,0,1,12,2.412,19.57,19.57,0,0,1,15.222,7Zm.8,2a10.211,10.211,0,0,1,.476,3,10.211,10.211,0,0,1-.476,3H7.976A10.211,10.211,0,0,1,7.5,12a10.211,10.211,0,0,1,.476-3ZM9.4,2.356A19.676,19.676,0,0,0,6.574,7H3.353A10.031,10.031,0,0,1,9.4,2.356ZM2,12a9.986,9.986,0,0,1,.461-3H5.9a12.016,12.016,0,0,0-.4,3,12.016,12.016,0,0,0,.4,3H2.461A9.986,9.986,0,0,1,2,12Zm1.353,5H6.574A19.676,19.676,0,0,0,9.4,21.644,10.031,10.031,0,0,1,3.353,17Zm5.425,0h6.444A19.614,19.614,0,0,1,12,21.588,19.57,19.57,0,0,1,8.778,17Zm5.827,4.644A19.676,19.676,0,0,0,17.426,17h3.221A10.031,10.031,0,0,1,14.605,21.644ZM22,12a9.986,9.986,0,0,1-.461,3H18.1a12.016,12.016,0,0,0,.4-3,12.016,12.016,0,0,0-.4-3h3.437A9.986,9.986,0,0,1,22,12ZM17.426,7a19.676,19.676,0,0,0-2.821-4.644A10.031,10.031,0,0,1,20.647,7Z"/>'],
  orders: ['0 0 24 24', '<path d="M8,0A5.006,5.006,0,0,0,3,5V23a1,1,0,0,0,1.564.825L6.67,22.386l2.106,1.439a1,1,0,0,0,1.13,0l2.1-1.439,2.1,1.439a1,1,0,0,0,1.131,0l2.1-1.438,2.1,1.437A1,1,0,0,0,21,23V5a5.006,5.006,0,0,0-5-5Zm6,14H8a1,1,0,0,1,0-2h6a1,1,0,0,1,0,2Zm3-5a1,1,0,0,1-1,1H8A1,1,0,0,1,8,8h8A1,1,0,0,1,17,9Z"/>'],
  farm: ['0 0 24 24', '<path d="M22,1H10.037V4H8V1H6V4H3.963V1H2A2,2,0,0,0,0,3V5A2,2,0,0,0,2,7H22a2,2,0,0,0,2-2V3A2,2,0,0,0,22,1Z"/><path d="M22,9H10.037v3H8V9H6v3H3.963V9H2a2,2,0,0,0-2,2v2a2,2,0,0,0,2,2H22a2,2,0,0,0,2-2V11A2,2,0,0,0,22,9Z"/><path d="M22,17H10.037v3H8V17H6v3H3.963V17H2a2,2,0,0,0-2,2v2a2,2,0,0,0,2,2H22a2,2,0,0,0,2-2V19A2,2,0,0,0,22,17Z"/>'],
  partner: ['0 0 24 24', '<path d="m7.5 13a4.5 4.5 0 1 1 4.5-4.5 4.505 4.505 0 0 1 -4.5 4.5zm6.5 11h-13a1 1 0 0 1 -1-1v-.5a7.5 7.5 0 0 1 15 0v.5a1 1 0 0 1 -1 1zm3.5-15a4.5 4.5 0 1 1 4.5-4.5 4.505 4.505 0 0 1 -4.5 4.5zm-1.421 2.021a6.825 6.825 0 0 0 -4.67 2.831 9.537 9.537 0 0 1 4.914 5.148h6.677a1 1 0 0 0 1-1v-.038a7.008 7.008 0 0 0 -7.921-6.941z"/>'],
  servers: ['0 0 24 24', '<path d="M17.5 7a6 6 0 0 0-11.3-.9A4.75 4.75 0 0 0 7 15.5h4V18H9.7a2 2 0 0 0-.4 .6H3a1 1 0 0 0 0 2h6.3a3 3 0 0 0 5.4 0H21a1 1 0 0 0 0-2h-6.3a2 2 0 0 0-.4-.6H13v-2.5h4a4.25 4.25 0 0 0 .5-8.500Z"/>'],
  api: ['0 0 24 24', '<path d="M19,0H5C2.243,0,0,2.243,0,5v14c0,2.757,2.243,5,5,5h14c2.757,0,5-2.243,5-5V5c0-2.757-2.243-5-5-5ZM7.293,12.705l2.583,2.583c.391,.391,.391,1.023,0,1.414-.195,.195-.451,.293-.707,.293s-.512-.098-.707-.293l-2.583-2.583c-.567-.566-.879-1.32-.879-2.122s.312-1.555,.879-2.122l2.583-2.583c.391-.391,1.023-.391,1.414,0s.391,1.023,0,1.414l-2.583,2.583c-.189,.189-.293,.44-.293,.707s.104,.519,.293,.708Zm10.828,1.419l-2.583,2.583c-.195,.195-.451,.293-.707,.293s-.512-.098-.707-.293c-.391-.391-.391-1.023,0-1.414l2.583-2.583c.188-.189,.293-.44,.293-.708s-.104-.518-.293-.707l-2.583-2.584c-.391-.391-.391-1.024,0-1.414,.391-.391,1.023-.391,1.414,0l2.583,2.583c.566,.566,.879,1.32,.879,2.121s-.312,1.555-.879,2.122Z"/>'],
  support: ['0 0 24 24', '<path d="m13-.004H5C2.243-.004,0,2.239,0,4.996v12.854c0,.793.435,1.519,1.134,1.894.318.171.667.255,1.015.255.416,0,.831-.121,1.191-.36l3.963-2.643h5.697c2.757,0,5-2.243,5-5v-7C18,2.239,15.757-.004,13-.004Zm11,9v12.854c0,.793-.435,1.519-1.134,1.894-.318.171-.667.255-1.015.256-.416,0-.831-.121-1.19-.36l-3.964-2.644h-5.697c-1.45,0-2.747-.631-3.661-1.62l.569-.38h5.092c3.859,0,7-3.141,7-7v-7c0-.308-.027-.608-.065-.906,2.311.44,4.065,2.469,4.065,4.906Z"/>'],
  admin: ['0 0 24 24', '<path d="M12,0 3,3.4V11c0,6.1 3.8,10.8 9,13 5.2-2.2 9-6.9 9-13V3.4Zm4.7,9.7-5.2,5.2a1,1,0,0,1-1.4,0L7.3,12.1a1,1,0,0,1,1.4-1.4l2.1,2.1 4.5-4.5a1,1,0,0,1,1.4,1.4Z" fill-rule="evenodd"/>'],
  exit: ['0 0 512 512', '<path d="M487.06,195.669l-82.752-82.752c-8.475-8.185-21.98-7.95-30.165,0.525c-7.985,8.267-7.985,21.374,0,29.641l82.752,82.752 c2.459,2.507,4.607,5.301,6.4,8.32c-0.32,0-0.576-0.171-0.896-0.171l0,0l-334.592,0.683c-11.782,0-21.333,9.551-21.333,21.333 c0,11.782,9.551,21.333,21.333,21.333l0,0l334.464-0.683c0.597,0,1.088-0.299,1.664-0.341c-1.892,3.609-4.292,6.928-7.125,9.856 l-82.752,82.752c-8.475,8.185-8.71,21.69-0.525,30.165c8.185,8.475,21.69,8.71,30.165,0.525c0.178-0.172,0.353-0.347,0.525-0.525 l82.752-82.752c33.313-33.323,33.313-87.339,0-120.661L487.06,195.669z"/><path d="M149.374,469.333h-42.667c-35.346,0-64-28.654-64-64V106.667c0-35.346,28.654-64,64-64h42.667 c11.782,0,21.333-9.551,21.333-21.333S161.157,0,149.374,0h-42.667C47.827,0.071,0.112,47.786,0.041,106.667v298.667 C0.112,464.214,47.827,511.93,106.708,512h42.667c11.782,0,21.333-9.551,21.333-21.333 C170.708,478.885,161.157,469.333,149.374,469.333z"/>'],
  bell: ['0 0 24 24', '<path d="M4.068,18H19.724a3,3,0,0,0,2.821-4.021L19.693,6.094A8.323,8.323,0,0,0,11.675,0h0A8.321,8.321,0,0,0,3.552,6.516l-2.35,7.6A3,3,0,0,0,4.068,18Z"/><path d="M7.1,20a5,5,0,0,0,9.8,0Z"/>'],
  download: ['0 0 512 512', '<path d="M210.731,386.603c24.986,25.002,65.508,25.015,90.51,0.029c0.01-0.01,0.019-0.019,0.029-0.029l68.501-68.501 c7.902-8.739,7.223-22.23-1.516-30.132c-8.137-7.357-20.527-7.344-28.649,0.03l-62.421,62.443l0.149-329.109 C277.333,9.551,267.782,0,256,0l0,0c-11.782,0-21.333,9.551-21.333,21.333l-0.192,328.704L172.395,288 c-8.336-8.33-21.846-8.325-30.176,0.011c-8.33,8.336-8.325,21.846,0.011,30.176L210.731,386.603z"/><path d="M490.667,341.333L490.667,341.333c-11.782,0-21.333,9.551-21.333,21.333V448c0,11.782-9.551,21.333-21.333,21.333H64 c-11.782,0-21.333-9.551-21.333-21.333v-85.333c0-11.782-9.551-21.333-21.333-21.333l0,0C9.551,341.333,0,350.885,0,362.667V448 c0,35.346,28.654,64,64,64h384c35.346,0,64-28.654,64-64v-85.333C512,350.885,502.449,341.333,490.667,341.333z"/>'],
  refresh: ['0 0 512.016 512.016', '<path d="M256.008,42.675c57.16,0.188,111.87,23.233,151.936,64h-66.603c-11.782,0-21.333,9.551-21.333,21.333 s9.551,21.333,21.333,21.333h88.384c21.874-0.012,39.604-17.742,39.616-39.616V21.341c0-11.782-9.551-21.333-21.333-21.333 s-21.333,9.551-21.333,21.333v44.331C321.782-28.795,160.169-20.343,65.702,84.55C28.733,125.6,6.058,177.523,1.075,232.541 c-1.096,11.814,7.593,22.279,19.407,23.375c0.64,0.059,1.283,0.09,1.927,0.092c10.813,0.138,19.954-7.977,21.099-18.731 C53.35,127.213,145.505,42.82,256.008,42.675z"/><path d="M489.629,256.008c-10.813-0.138-19.954,7.977-21.099,18.731C458.35,391.953,355.076,478.721,237.861,468.54 c-50.715-4.405-98.176-26.825-133.789-63.199h66.603c11.782,0,21.333-9.551,21.333-21.333c0-11.782-9.551-21.333-21.333-21.333 H82.291c-21.868-0.012-39.604,17.706-39.616,39.573c0,0.014,0,0.028,0,0.043v88.384c0,11.782,9.551,21.333,21.333,21.333 s21.333-9.551,21.333-21.333v-44.331c104.893,94.467,266.505,86.015,360.972-18.878c36.97-41.05,59.645-92.973,64.628-147.992 c1.096-11.814-7.593-22.279-19.407-23.375C490.901,256.041,490.265,256.01,489.629,256.008z"/>'],
  lock: ['0 0 512 512', '<path d="M405.333,179.712v-30.379C405.333,66.859,338.475,0,256,0S106.667,66.859,106.667,149.333v30.379 c-38.826,16.945-63.944,55.259-64,97.621v128C42.737,464.214,90.452,511.93,149.333,512h213.333 c58.881-0.07,106.596-47.786,106.667-106.667v-128C469.278,234.971,444.159,196.657,405.333,179.712z M277.333,362.667 c0,11.782-9.551,21.333-21.333,21.333c-11.782,0-21.333-9.551-21.333-21.333V320c0-11.782,9.551-21.333,21.333-21.333 c11.782,0,21.333,9.551,21.333,21.333V362.667z M362.667,170.667H149.333v-21.333c0-58.91,47.756-106.667,106.667-106.667 s106.667,47.756,106.667,106.667V170.667z"/>'],
  clock: ['0 0 24 24', '<path d="M12,0A12,12,0,1,0,24,12,12.013,12.013,0,0,0,12,0Zm1,11.879a1,1,0,0,1-.469.848l-3.84,2.4a1,1,0,1,1-1.062-1.7L11,11.325V7a1,1,0,0,1,2,0Z"/>'],
};
export const lkIcon = (n) => {
  if (!LK_ICONS[n]) return icon(n);
  const [box, shapes] = LK_ICONS[n];
  return `<svg viewBox="${box}" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">${shapes}</svg>`;
};

// Сумма вымышлена, как и BALANCE ниже. Адреса даём только готовым страницам; остальные пункты показывают сообщение, а не 404
const ITEMS = [
  { id: 'profile', label: 'Профиль', icon: 'profile', href: './profile.html' },
  { id: 'balance', label: 'Баланс', icon: 'balance', href: './balance.html', sum: '1 250 ₽' },
  { group: 'Прокси' },
  { id: 'proxy', label: 'Мои прокси', icon: 'proxy', href: './proxy.html' },
  { id: 'orders', label: 'Заказы', icon: 'orders', href: './orders.html' },
  { id: 'farm', label: 'ProxyFarm', icon: 'farm', href: './farm.html' },
  { group: 'Дополнительно' },
  { id: 'partner', label: 'Партнёрам', icon: 'partner', href: './partners.html' },
  { id: 'servers', label: 'Партнёрские сервера', icon: 'servers', href: './servers.html' },
  { id: 'api', label: 'API', icon: 'api', href: './api.html' },
  { id: 'support', label: 'Поддержка', icon: 'support', href: './support.html' },
  { sep: true },
  { id: 'admin', label: 'Админ', icon: 'admin', admin: true, href: './admin.html' },
  { id: 'exit', label: 'Выйти', icon: 'exit', href: '../' },
];
// Пункт «Админ» видят только администраторы. В макете роль не проверяется: скрыть можно так — localStorage 'frigate-role' = 'user'. На сайте роль отдаёт сервер
export const isAdmin = () => {
  try {
    return localStorage.getItem('frigate-role') !== 'user';
  } catch {
    return true;
  }
};
export const BALANCE = 1250;
const BUY = '../#quickbuy';
const EMAIL = 'user@example.com';
const LOGO = `<a class="logo" href="../" aria-label="Frigate Proxy — на главную"><span class="logo__mark" data-icon="logo"></span><span class="logo__text"><span class="logo__name">Frigate Proxy</span><span class="logo__tagline">Анонимные прокси</span></span></a>`;

const $ = (s, r = document) => r.querySelector(s);

function item(i, page) {
  const cls = `lk-nav__item${i.id === page ? ' is-current' : ''}${i.id === 'exit' ? ' is-exit' : ''}${i.admin ? ' is-admin' : ''}`;
  const inner = `${i.svg || lkIcon(i.icon)}<span>${i.label}</span>${i.sum ? `<b>${i.sum}</b>` : ''}`;
  return i.href
    ? `<li><a class="${cls}" href="${i.href}"${i.id === page ? ' aria-current="page"' : ''}>${inner}</a></li>`
    : `<li><button type="button" class="${cls}" data-soon="${i.label}">${inner}</button></li>`;
}
const group = (g, page, place) => {
  const open = g.items.some((i) => i.id === page) && !document.body.classList.contains('lk--admin');
  const id = `lk-cat-${place}-${g.cat}`;
  return `<li class="lk-cat${open ? ' is-open has-current' : ''}"><button type="button" class="lk-nav__item lk-cat__btn" data-cat aria-expanded="${open}" aria-controls="${id}">${lkIcon(g.icon)}<span>${g.title}</span>${icon('chevron')}</button>` +
    `<div class="lk-cat__body" id="${id}"><ul class="lk-nav">${g.items.map((i) => item(i, page)).join('')}</ul></div></li>`;
};
/* Открыта только одна категория; повторное нажатие закрывает */
function openCat(cat, open) {
  cat.parentElement.querySelectorAll(':scope > .lk-cat').forEach((c) => {
    const on = c === cat && open;
    c.classList.toggle('is-open', on);
    c.querySelector('[data-cat]').setAttribute('aria-expanded', String(on));
  });
}
/* Сменился раздел: раскрываем его категорию и помечаем её */
export function markCats(expand = true) {
  document.querySelectorAll('.lk-cat').forEach((c) => c.classList.toggle('has-current', !!c.querySelector('.is-current')));
  if (expand) document.querySelectorAll('.lk-cat.has-current').forEach((c) => openCat(c, true));
}
const row = (i, page, place) => {
  if (i.items) return group(i, page, place);
  if (i.group) return `<li class="lk-nav__group">${i.group}</li>`;
  return i.sep ? '<li class="lk-nav__sep" aria-hidden="true"></li>' : item(i, page);
};
const list = (items, page, place) => `<ul class="lk-nav">${items.filter((i) => !i.admin || isAdmin()).map((i) => row(i, page, place)).join('')}</ul>`;

/* ---------- Уведомления. События вымышлены, номера те же, что на страницах ---------- */
const svg = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
/* ---------- Админка: своё меню вместо пользовательского. Названия полные, каждое в одну строку ---------- */
const adm = (id, label, d, title = label) => ({ id: `a-${id}`, label, title, href: `#${id}`, svg: d.startsWith('<svg') ? d : svg(d) });
/* Пунктов много, поэтому они разложены по категориям; изначально всё свёрнуто */
const ADMIN_GROUPS = [
  { cat: 'infra', icon: 'farm', title: 'Прокси и серверы', items: [
    adm('servers', 'Серверы', '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>'),
    adm('stock', 'Наличие прокси', '<path d="M12 3l9 4.5v9L12 21l-9-4.5v-9ZM3 7.5l9 4.5 9-4.5M12 12v9"/>'),
    adm('types', 'Типы прокси', '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    adm('checker', 'Прокси чекер', icon('proxyChecker')),
    adm('operators', 'Операторы', '<path d="M12 11v10M8.5 7.5a5 5 0 0 0 0 7M15.5 7.5a5 5 0 0 1 0 7M5.6 4.6a9 9 0 0 0 0 12.8M18.4 4.6a9 9 0 0 1 0 12.8"/>'),
    adm('countries', 'Страны', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
    adm('locations', 'Локации', '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    adm('service-ip', 'Служебные IP', '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h.01M11 12h6"/>'),
    adm('licenses', 'Лицензии', '<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8L20 3M16 7l3 3"/>'),
  ] },
  { cat: 'sales', icon: 'partner', title: 'Клиенты и продажи', items: [
    adm('clients', 'Клиенты', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.4a6.5 6.5 0 0 1 3.5 5.6"/>'),
    adm('orders', 'Заказы', '<path d="M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21ZM9 8h6M9 12h6"/>'),
    adm('orders-mob', 'Заказы (мобильные)', '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>', 'Заказы (мобильные)'),
    adm('periods', 'Периоды аренды', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    adm('coupons', 'Купоны', '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4ZM14 7v10"/>'),
    adm('mailing', 'Telegram-рассылки', '<path d="M21 3L3 10.5l6.5 3L12.5 20ZM9.5 13.5L21 3"/>', 'Telegram-рассылки'),
  ] },
  { cat: 'money', icon: 'balance', title: 'Финансы', items: [
    adm('deposits', 'Депозиты', '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5M4 19h16"/>'),
    adm('withdrawals', 'Заявки на вывод средств', '<path d="M12 14V3M7.5 7.5L12 3l4.5 4.5M4 19h16"/>'),
    adm('logger-2', 'Логгер 2', '<path d="M6 2.5h9l4 4v15H6ZM9 11h7M9 15h7"/>', 'Денежные операции'),
    adm('payments', 'Платёжные системы', '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>'),
    adm('rates', 'Курсы валют', '<path d="M4 8h14l-4-4M20 16H6l4 4"/>'),
  ] },
  { cat: 'stats', icon: 'seo', title: 'Статистика и логи', items: [
    adm('stats', 'Статистика', '<path d="M12 3a9 9 0 1 0 9 9h-9ZM16 3.5A9 9 0 0 1 20.5 8H16Z"/>'),
    adm('analytics', 'Аналитика', '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),
    adm('partners', 'Статистика по партнёрам', '<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>'),
    adm('logger', 'Логгер', '<path d="M4 6h16M4 12h16M4 18h10"/>'),
    adm('logs-3proxy', 'Логи 3proxy', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>'),
    adm('zabbix', 'Zabbix уведомления', '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 1.5h-15ZM10 21h4"/>'),
  ] },
  { cat: 'site', icon: 'proxy', title: 'Сайт и контент', items: [
    adm('news', 'Важные новости', '<path d="M4 10v4h3l9 5V5l-9 5ZM19.5 9.5v5"/>'),
    adm('pages', 'Страницы сайта', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01"/>'),
    adm('content', 'Контент', '<path d="M4 20l4-1L19 8l-3-3L5 16ZM14 7l3 3"/>'),
    adm('menu-top', 'Меню в шапке', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h4M13 6.5h4"/>'),
    adm('menus', 'Другие меню', '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
    adm('faq', 'FAQ', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.700M12 17v.01"/>'),
    adm('faq-pages', 'FAQ для страниц', '<path d="M4 5h16v11H9l-5 4ZM8 9h8M8 12h5"/>'),
  ] },
  { cat: 'access', icon: 'lock', title: 'Доступ и безопасность', items: [
    adm('access', 'Доступ к настройкам', '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
    adm('security', 'Безопасность администратора', '<path d="M12 3l8 3v5c0 5-3.3 8.5-8 10-4.7-1.5-8-5-8-10V6Z"/>', 'Безопасность администратора'),
  ] },
];
const ADMIN_FOOT = [
  { sep: true },
  { id: 'cabinet', label: 'Личный кабинет', icon: 'profile', href: './profile.html' },
  { id: 'exit', label: 'Выйти', icon: 'exit', href: '../' },
];
export const ADMIN_ITEMS = [...ADMIN_GROUPS.flatMap((g) => g.items), ...ADMIN_FOOT];

const BELL = lkIcon('bell');
const MOON = '<svg class="theme-btn__moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15,24a12.021,12.021,0,0,1-8.914-3.966,11.9,11.9,0,0,1-3.02-9.309A12.122,12.122,0,0,1,13.085.152a13.061,13.061,0,0,1,5.031.205,2.5,2.5,0,0,1,1.108,4.226c-4.56,4.166-4.164,10.644.807,14.41a2.5,2.5,0,0,1-.7,4.32A13.894,13.894,0,0,1,15,24Z"/></svg>';
const SUN = '<svg class="theme-btn__sun" viewBox="0 0 24 24" aria-hidden="true"><path d="M12,17c-2.76,0-5-2.24-5-5s2.24-5,5-5,5,2.24,5,5-2.24,5-5,5Zm1-13V1c0-.55-.45-1-1-1s-1,.45-1,1v3c0,.55,.45,1,1,1s1-.45,1-1Zm0,19v-3c0-.55-.45-1-1-1s-1,.45-1,1v3c0,.55,.45,1,1,1s1-.45,1-1ZM5,12c0-.55-.45-1-1-1H1c-.55,0-1,.45-1,1s.45,1,1,1h3c.55,0,1-.45,1-1Zm19,0c0-.55-.45-1-1-1h-3c-.55,0-1,.45-1,1s.45,1,1,1h3c.55,0,1-.45,1-1ZM6.71,6.71c.39-.39,.39-1.02,0-1.41l-2-2c-.39-.39-1.02-.39-1.41,0s-.39,1.02,0,1.41l2,2c.2,.2,.45,.29,.71,.29s.51-.1,.71-.29Zm14,14c.39-.39,.39-1.02,0-1.41l-2-2c-.39-.39-1.02-.39-1.41,0s-.39,1.02,0,1.41l2,2c.2,.2,.45,.29,.71,.29s.51-.1,.71-.29Zm-16,0l2-2c.39-.39,.39-1.02,0-1.41s-1.02-.39-1.41,0l-2,2c-.39,.39-.39,1.02,0,1.41,.2,.2,.45,.29,.71,.29s.51-.1,.71-.29ZM18.71,6.71l2-2c.39-.39,.39-1.02,0-1.41s-1.02-.39-1.41,0l-2,2c-.39,.39-.39,1.02,0,1.41,.2,.2,.45,.29,.71,.29s.51-.1,.71-.29Z"/></svg>';
const NOTICES = [
  { id: 5, ic: 'clock', t: 'Прокси 1400127 закончится завтра', at: 'Сегодня, 09:00', href: './proxy.html#1400127' },
  { id: 4, ic: 'farm', t: 'Демо ProxyFarm ждёт активации', at: 'Сегодня, 00:10', href: './farm.html#30' },
  { id: 3, ic: 'balance', t: 'Заказ 500711 ждёт оплаты', at: 'Вчера, 19:54', href: './orders.html' },
  { id: 2, ic: 'checkCircle', t: 'Прокси по заказу 500707 выданы', at: '02.12.2026, 18:20', href: './proxy.html?order=500707', old: true },
  { id: 1, ic: 'checkCircle', t: 'Баланс пополнен на 1 000 ₽', at: '01.12.2026, 12:05', href: './balance.html', old: true },
];
// В макете прочитанное помнит только эта вкладка, на сайте — сервер
const KEY = 'frigate-lk-read-s';
let read = [];
try {
  read = JSON.parse(sessionStorage.getItem(KEY)) || [];
} catch {
  /* без хранилища прочитанное живёт до перезагрузки */
}
const isNew = (x) => !x.old && !read.includes(x.id);
function markRead(ids) {
  read = [...new Set([...read, ...ids])];
  try {
    sessionStorage.setItem(KEY, JSON.stringify(read));
  } catch {
    /* см. выше */
  }
}
function mountNotices() {
  const qty = cartQty();
  // Одна корзина с главной, окно открывается поверх текущего раздела.
  const cart = `<button type="button" class="lk-tool" data-lk-cart aria-haspopup="dialog" aria-label="Корзина, товаров: ${qty}"${qty ? '' : ' hidden'}>${icon('cart')}<b>${qty > 99 ? '99+' : qty}</b></button>`;
  // Кнопка темы — пока только на страницах, где тёмная тема готова (data-dark)
  const dark = document.body.hasAttribute('data-dark');
  const lang = `<div class="lk-lang" role="group" aria-label="Язык сайта"><button type="button" data-lk-lang="ru" aria-pressed="true">RU</button><button type="button" data-lk-lang="en" aria-pressed="false">EN</button></div>`;
  const theme = dark ? `<button type="button" class="lk-tool" data-theme-btn aria-label="Тёмная тема" aria-pressed="${document.documentElement.dataset.theme === 'dark'}">${MOON}${SUN}</button>` : '';
  const tools = `${lang}${theme}${cart}<button type="button" class="lk-tool" data-bell aria-haspopup="dialog">${BELL}<b></b></button>`;
  $('[data-lk-top]').insertAdjacentHTML('beforeend', `<div class="lk-tools-m">${tools}</div>`);
  // ПК: белая полоса сверху — аккаунт и уведомления
  $('.lk-main').insertAdjacentHTML('beforebegin', `<div class="lk-bar"><div><a class="lk-user" href="./profile.html"><i aria-hidden="true">${EMAIL[0].toUpperCase()}</i><span>${EMAIL}</span></a><div class="lk-tools">${tools}</div></div></div>`);
  let cartModule;
  document.querySelectorAll('[data-lk-cart]').forEach(button => button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const module = await (cartModule ||= import('./cart.js'));
      module.openCabinetCart({ email: EMAIL, toast });
    } catch {
      cartModule = null;
      toast('Не удалось открыть корзину. Попробуйте ещё раз.', 'warn');
    } finally { button.disabled = false; }
  }));
  addEventListener('storage', event => {
    if (event.key !== 'frigate-cart') return;
    const count = cartQty();
    document.querySelectorAll('[data-lk-cart]').forEach(button => {
      button.hidden = !count;
      button.setAttribute('aria-label', `Корзина, товаров: ${count}`);
      button.querySelector('b').textContent = count > 99 ? '99+' : count;
    });
  });
  document.querySelectorAll('[data-lk-lang]').forEach((button) => button.addEventListener('click', () => {
    if (button.dataset.lkLang === 'en') {
      toast('Английская версия пока не переведена', 'warn');
      return;
    }
    document.querySelectorAll('[data-lk-lang]').forEach((item) => item.setAttribute('aria-pressed', String(item.dataset.lkLang === 'ru')));
  }));
  const box = document.createElement('dialog');
  box.className = 'lk-notices';
  box.setAttribute('aria-labelledby', 'lk-notices-t');
  document.body.append(box);
  const draw = () => {
    const n = NOTICES.filter(isNew).length;
    document.querySelectorAll('[data-bell]').forEach((b) => {
      b.setAttribute('aria-label', n ? `Уведомления, новых: ${n}` : 'Уведомления');
      $('b', b).textContent = n || '';
    });
    box.innerHTML = `<div class="lk-notices__in"><header><h2 id="lk-notices-t" tabindex="-1" autofocus>Уведомления</h2><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
      <ul>${NOTICES.map((x) => `<li><a class="${isNew(x) ? 'is-new' : ''}" href="${x.href}" data-notice="${x.id}"><i>${lkIcon(x.ic)}</i><span>${x.t}<small>${x.at}</small></span>${isNew(x) ? '<span class="sr-only">Новое</span>' : ''}</a></li>`).join('')}</ul>
      <footer><a class="pf-act" href="./profile.html#notify">Настроить</a><button type="button" class="pf-act" data-read${n ? '' : ' aria-disabled="true"'}>Прочитать все</button></footer></div>`;
  };
  draw();
  document.addEventListener('click', (e) => {
    const bell = e.target.closest('[data-bell]');
    if (bell) {
      const r = bell.getBoundingClientRect();
      box.style.setProperty('--top', `${r.bottom + 8}px`);
      box.style.setProperty('--right', `${document.documentElement.clientWidth - r.right}px`);
      box.showModal();
    }
    const one = e.target.closest('[data-notice]');
    if (one) {
      markRead([Number(one.dataset.notice)]);
      box.close();
      draw();
    }
    if (e.target.closest('[data-read]') && NOTICES.some(isNew)) {
      markRead(NOTICES.map((x) => x.id));
      draw();
      $('[data-read]', box).focus();
    }
    if (e.target === box || e.target.closest('.lk-notices :is([data-close], footer a)')) box.close();
  });
  matchMedia('(min-width: 768px)').addEventListener('change', () => {
    box.close();
    hide();
  });

  /* Пришло новое: цифра на колокольчике, он качнётся, под ним на 7 секунд карточка.
     В макете показываем по адресу с ?notice, на сайте вызовет сервер */
  const push = document.createElement('div');
  push.className = 'lk-push';
  push.setAttribute('role', 'status');
  document.body.append(push);
  let wait;
  const hide = () => {
    clearTimeout(wait);
    push.classList.remove('is-on');
  };
  const hideLater = () => {
    clearTimeout(wait);
    wait = setTimeout(hide, 7000);
  };
  const arrive = (x) => {
    NOTICES.unshift(x);
    draw();
    const bell = [...document.querySelectorAll('[data-bell]')].find((b) => b.offsetWidth);
    document.querySelectorAll('[data-bell]').forEach((b) => b.classList.add('is-ring'));
    setTimeout(() => document.querySelectorAll('[data-bell]').forEach((b) => b.classList.remove('is-ring')), 1000);
    // Открыто окно: не мешаем, хватит цифры
    if ($('dialog[open]')) return;
    const r = bell.getBoundingClientRect();
    push.style.setProperty('--top', `${r.bottom + 8}px`);
    push.style.setProperty('--right', `${document.documentElement.clientWidth - r.right}px`);
    push.innerHTML = `<a href="${x.href}" data-notice="${x.id}"><i>${lkIcon(x.ic)}</i><span>${x.t}<small>${x.at}</small></span></a><button type="button" class="icon-btn icon-btn--plain" data-push-close aria-label="Скрыть уведомление">${icon('close')}</button>`;
    push.classList.add('is-on');
    hideLater();
  };
  push.addEventListener('pointerenter', () => clearTimeout(wait));
  push.addEventListener('pointerleave', hideLater);
  push.addEventListener('focusin', () => clearTimeout(wait));
  push.addEventListener('focusout', hideLater);
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-push-close], .lk-push a, [data-bell]')) hide();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
  });
  if (new URLSearchParams(location.search).has('notice'))
    setTimeout(() => arrive({ id: Date.now(), ic: 'clock', t: 'Прокси 1400105 закончится через 2 дня', at: 'Только что', href: './proxy.html#1400105' }), 2000);
}

/* Сообщение справа сверху (телефон — под шапкой): до трёх сразу, под курсором не исчезает.
   kind: 'ok' — сделано, 'warn' — нужно внимание */
const WARN = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>');
export function toast(text, kind = 'ok') {
  const box = $('[data-lk-toast]');
  // Окно лежит поверх страницы: сообщение показываем внутри него
  const host = $('dialog[open]') || document.body;
  if (box.parentElement !== host) host.append(box);
  [...box.children].find((x) => x.dataset.text === text)?.remove();
  while (box.children.length > 2) box.firstChild.remove();
  const el = document.createElement('div');
  el.className = `lk-note is-${kind}`;
  el.dataset.text = text;
  el.innerHTML = `${kind === 'ok' ? icon('checkCircle') : WARN}<p></p><button type="button" class="icon-btn icon-btn--plain" aria-label="Скрыть сообщение">${icon('close')}</button>`;
  $('p', el).textContent = text;
  box.append(el);
  el.offsetWidth; // начальное положение для выезда
  el.classList.add('is-on');
  let t;
  const hide = () => {
    clearTimeout(t);
    el.classList.remove('is-on');
    setTimeout(() => el.remove(), 250);
  };
  const later = () => (clearTimeout(t), (t = setTimeout(hide, 3000)));
  $('button', el).addEventListener('click', hide);
  el.addEventListener('pointerenter', () => clearTimeout(t));
  el.addEventListener('pointerleave', later);
  let y = null;
  el.addEventListener('touchstart', (e) => (y = e.touches[0].clientY), { passive: true });
  el.addEventListener('touchmove', (e) => y !== null && y - e.touches[0].clientY > 24 && ((y = null), hide()), { passive: true });
  later();
}
// Окно закрыли: сообщения остаются на странице
document.addEventListener('close', (e) => $('[data-lk-toast]', e.target) && ($('dialog[open]') || document.body).append($('[data-lk-toast]')), true);

export function mountShell(page) {
  const admin = ADMIN_ITEMS.some((i) => i.id === page);
  const items = admin ? [...ADMIN_GROUPS, ...ADMIN_FOOT] : ITEMS;
  document.body.classList.toggle('lk--admin', admin);
  $('[data-lk-top]').innerHTML = LOGO;
  $('[data-lk-side]').innerHTML =
    `${LOGO}${admin ? '' : `<a class="btn btn--primary lk-side__buy" href="${BUY}">Купить прокси</a>`}` +
    `<nav aria-label="${admin ? 'Меню администратора' : 'Основное меню'}">${list(items, page, 'side')}</nav>`;

  mountNotices();
  const main = (admin ? ['a-servers', 'a-clients', 'a-orders'] : ['proxy', 'buy', 'balance']).includes(page) ? page : 'more';
  const tab = (id, label, ic, attrs, tag = 'button') =>
    `<${tag} class="lk-tab${main === id ? ' is-current' : ''}" ${tag === 'button' ? 'type="button" ' : ''}${attrs}>${lkIcon(ic)}<span>${label}</span></${tag}>`;
  $('[data-lk-bottom]').innerHTML =
    (admin
      ? tab('a-servers', 'Серверы', 'proxy', 'href="#servers"', 'a') + tab('a-clients', 'Клиенты', 'partner', 'href="#clients"', 'a') + tab('a-orders', 'Заказы', 'orders', 'href="#orders"', 'a')
      : tab('proxy', 'Прокси', 'proxy', 'href="./proxy.html"', 'a') +
        tab('buy', 'Купить', 'cart', `href="${BUY}"`, 'a') +
        tab('balance', 'Баланс', 'balance', 'href="./balance.html"', 'a')) +
    tab('more', 'Меню', 'other', 'data-more aria-haspopup="dialog"');

  const sheet = document.createElement('dialog');
  sheet.className = `lk-sheet${admin ? ' lk-sheet--full' : ''}`;
  sheet.setAttribute('aria-label', 'Меню кабинета');
  sheet.innerHTML =
    `<div class="lk-sheet__in"><div class="lk-sheet__head"><p><span class="lk-user"><i aria-hidden="true">${EMAIL[0].toUpperCase()}</i><span>${EMAIL}</span></span></p><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></div>` +
    list(items, page, 'sheet') +
    '</div>';
  document.body.append(sheet);

  document.addEventListener('click', (e) => {
    const cat = e.target.closest('[data-cat]');
    if (cat) openCat(cat.parentElement, cat.getAttribute('aria-expanded') !== 'true');
    const soon = e.target.closest('[data-soon]');
    if (soon) toast(`Раздел «${soon.dataset.soon}» ещё не готов`, 'warn');
    // Выход: главная снова покажет «Войти»
    if (e.target.closest('.is-exit')) {
      try {
        localStorage.removeItem('frigate-auth');
        localStorage.removeItem('frigate-admin');
      } catch {
        /* нечего забывать */
      }
    }
    if (e.target.closest('[data-more]')) sheet.showModal();
    if (e.target === sheet || e.target.closest('.lk-sheet [data-close]')) sheet.close();
  });
  // Окно стало шире телефона — шторка не нужна
  matchMedia('(min-width: 768px)').addEventListener('change', (e) => e.matches && sheet.close());
  hydrateIcons();
  initTableSpacing(document.querySelector('.lk-main'));
}

/* Вкладки страницы: адрес #имя, стрелки с клавиатуры. Возвращает функцию перехода на вкладку */
export function initTabs(first) {
  const tabs = [...document.querySelectorAll('[data-tab]')];
  const select = (name) =>
    tabs.forEach((t) => {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $(`#panel-${t.dataset.tab}`).hidden = !on;
    });
  const fromHash = () => {
    const name = location.hash.slice(1);
    return tabs.some((t) => t.dataset.tab === name) ? name : first;
  };
  const go = (name) => {
    select(name);
    history.replaceState(null, '', `${location.pathname}${location.search}#${name}`);
  };
  tabs.forEach((t) => t.addEventListener('click', () => go(t.dataset.tab)));
  $('[role="tablist"]').addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    const to = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    tabs[to].focus();
    go(tabs[to].dataset.tab);
  });
  addEventListener('hashchange', () => select(fromHash()));
  select(fromHash());
  return go;
}

/* QR-код: рисунок-образец, настоящий отдаст сервер */
export function qr(id, label) {
  const n = 29;
  const eye = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, b]) => x >= a - 1 && x < a + 8 && y >= b - 1 && y < b + 8);
  let d = '';
  let seed = id;
  for (let y = 0; y < n; y += 1)
    for (let x = 0; x < n; x += 1) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      if (!eye(x, y) && seed > 1073741824) d += `M${x} ${y}h1v1h-1z`;
    }
  for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) d += `M${a} ${b}h7v7h-7zM${a + 1} ${b + 1}v5h5v-5zM${a + 2} ${b + 2}h3v3h-3z`;
  return `<svg class="px-qr" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="${label}"><path d="${d}" fill="currentColor"/></svg>`;
}

/* Выпадающий список у кнопки: на ПК под ней (нет места — над ней), на телефоне шторка */
let menu;
// fit — список по ширине кнопки и не выше 400 px, дальше прокрутка
export function openMenu(btn, title, options, value, done, { fit = true, compact = false } = {}) {
  if (!menu) {
    menu = document.createElement('dialog');
    menu.className = 'lk-menu';
    document.body.append(menu);
    menu.addEventListener('click', (e) => {
      const o = e.target.closest('[data-opt]');
      if (o || e.target === menu || e.target.closest('[data-x]')) menu.close();
      if (o) menu.done(o.dataset.opt);
    });
    menu.addEventListener('keydown', (e) => {
      const all = [...menu.querySelectorAll('[data-opt]')];
      const i = all.indexOf(document.activeElement);
      const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i + all.length - 1) % all.length, Home: 0, End: all.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      all[to].focus();
    });
    menu.addEventListener('close', () => {
      menu.btn?.removeAttribute('aria-expanded');
    });
    addEventListener('resize', () => menu.open && menu.close());
  }
  menu.btn = btn;
  menu.done = done;
  menu.setAttribute('aria-label', title);
  menu.innerHTML = `<div class="lk-menu__in"><header><p>${title}</p><button type="button" class="lk-menu__x" data-x aria-label="Закрыть">${icon('close')}</button></header><ul>${options.map((o) => `<li><button type="button" data-opt="${o}"${o === value ? ' aria-current="true" autofocus' : ''}><span>${o}</span>${o === value ? icon('checkCircle') : ''}</button></li>`).join('')}</ul></div>`;
  btn.setAttribute('aria-expanded', 'true');
  let r = btn.getBoundingClientRect();
  menu.classList.toggle('is-fit', fit);
  menu.classList.toggle('is-compact', compact);
  menu.style.setProperty('--w', `${r.width}px`);
  menu.style.setProperty('--left', `${r.left}px`);
  menu.style.setProperty('--top', `${r.bottom + 4}px`);
  menu.style.removeProperty('--menu-list-max-height');
  // A modal dialog may lock the document scrollbar and shift centered layouts.
  // Keep the current scroll position and reserve scrollbar space for the duration.
  const scrollY = window.scrollY;
  if (menu.open) menu.close();
  const previousGutter = document.documentElement.style.scrollbarGutter;
  // Внутри уже открытого окна ширина страницы зафиксирована этим окном.
  // Добавление нового gutter здесь сдвигало и родительскую форму, и список.
  if (!document.querySelector('dialog[open]')) document.documentElement.style.scrollbarGutter = 'stable';
  menu.addEventListener('close', () => {
    document.documentElement.style.scrollbarGutter = previousGutter;
    window.scrollTo({ top: scrollY, behavior: 'instant' });
    // Restore focus without scrolling: native dialog focus restoration can move the page.
    btn.focus({ preventScroll: true });
  }, { once: true });
  menu.showModal();
  if (window.scrollY !== scrollY) window.scrollTo({ top: scrollY, behavior: 'instant' });
  // открытое окно может убрать полосу прокрутки и сдвинуть страницу — кнопку меряем заново
  r = btn.getBoundingClientRect();
  const edge = 12;
  const gap = 4;
  const viewport = document.documentElement.clientWidth;
  menu.style.setProperty('--w', `${Math.min(r.width, viewport - edge * 2)}px`);
  const width = menu.getBoundingClientRect().width;
  menu.style.setProperty('--left', `${Math.max(edge, Math.min(r.left, viewport - edge - width))}px`);
  const floating = !matchMedia('(max-width: 767px)').matches || (compact && !menu.classList.contains('is-full'));
  if (floating) {
    const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    const belowSpace = Math.max(0, innerHeight - r.bottom - gap - edge);
    const aboveSpace = Math.max(0, r.top - gap - edge);
    const below = menu.offsetHeight <= belowSpace || belowSpace >= aboveSpace;
    const space = below ? belowSpace : aboveSpace;
    menu.style.setProperty('--menu-list-max-height', `${Math.max(0, Math.min(366 * scale, space - 16 * scale))}px`);
    const h = menu.offsetHeight;
    menu.style.setProperty('--top', `${below ? r.bottom + gap : Math.max(edge, r.top - gap - h)}px`);
  }
}
