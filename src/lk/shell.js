/* Каркас ЛК: меню, верх и нижняя панель. Одинаковый для всех страниц кабинета */
import { icon, hydrateIcons } from '../icons.js';
import { cartQty } from '../cart-count.js';
import { DEMO_BALANCE } from '../demo-account.js';
import { renderNotification, disposeNotification } from '../notification.js';
import './calendar.js';
import { selectionAnchor } from '../selection-popup.js';
import './tabs.css';
import './list-layout.css';
import './list-row-cards.css';
import { initListRowCards } from './list-row-cards.js';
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
export const BALANCE = DEMO_BALANCE;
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
// Иконки разделов инфраструктуры — файлы владельца, залитые, цвет как у текста
const ADM_ICONS = {
  'logs-3proxy': ['0 0 24 24', '<path d="M19,0H5C2.243,0,0,2.243,0,5v14c0,2.757,2.243,5,5,5h14c2.757,0,5-2.243,5-5V5c0-2.757-2.243-5-5-5ZM10.121,14.121l-4.041,4.041c-.195,.195-.451,.293-.707,.293s-.512-.098-.707-.293c-.391-.391-.391-1.023,0-1.414l4.041-4.041c.39-.39,.39-1.024,0-1.414L4.667,7.252c-.391-.391-.391-1.023,0-1.414s1.023-.391,1.414,0l4.041,4.041c1.17,1.17,1.17,3.072,0,4.242Zm8.879,3.879h-7c-.552,0-1-.447-1-1s.448-1,1-1h7c.553,0,1,.447,1,1s-.447,1-1,1Z"/>'],
  'analytics': ['0 0 24 24', '<path d="M21,6h-6c-.553,0-1,.447-1,1s.447,1,1,1h5.586l-6.562,6.562c-.564,.564-1.482,.564-2.047,0l-2.539-2.539c-1.344-1.344-3.531-1.344-4.875,0L.293,16.293c-.391,.391-.391,1.023,0,1.414,.195,.195,.451,.293,.707,.293s.512-.098,.707-.293l4.27-4.27c.547-.547,1.5-.547,2.047,0l2.539,2.539c1.344,1.344,3.531,1.344,4.875,0l6.563-6.562v5.586c0,.553,.447,1,1,1s1-.447,1-1v-6c0-1.654-1.346-3-3-3Z"/>'],
  'rates': ['0 0 24 24', '<path d="M23,16H2.681l.014-.015L4.939,13.7a1,1,0,1,0-1.426-1.4L1.274,14.577c-.163.163-.391.413-.624.676a2.588,2.588,0,0,0,0,3.429c.233.262.461.512.618.67l2.245,2.284a1,1,0,0,0,1.426-1.4L2.744,18H23a1,1,0,0,0,0-2Z"/><path d="M1,8H21.255l-2.194,2.233a1,1,0,1,0,1.426,1.4l2.239-2.279c.163-.163.391-.413.624-.675a2.588,2.588,0,0,0,0-3.429c-.233-.263-.461-.513-.618-.67L20.487,2.3a1,1,0,0,0-1.426,1.4l2.251,2.29L21.32,6H1A1,1,0,0,0,1,8Z"/>'],
  'logger': ['0 0 24 24', '<path d="m19,1H5C2.243,1,0,3.243,0,6v12c0,2.757,2.243,5,5,5h14c2.757,0,5-2.243,5-5V6c0-2.757-2.243-5-5-5ZM6.5,18.5c-.828,0-1.5-.672-1.5-1.5s.672-1.5,1.5-1.5,1.5.672,1.5,1.5-.672,1.5-1.5,1.5Zm0-5c-.828,0-1.5-.672-1.5-1.5s.672-1.5,1.5-1.5,1.5.672,1.5,1.5-.672,1.5-1.5,1.5Zm0-5c-.828,0-1.5-.672-1.5-1.5s.672-1.5,1.5-1.5,1.5.672,1.5,1.5-.672,1.5-1.5,1.5Zm11.5,9.5h-7c-.552,0-1-.448-1-1s.448-1,1-1h7c.552,0,1,.448,1,1s-.448,1-1,1Zm0-5h-7c-.552,0-1-.448-1-1s.448-1,1-1h7c.552,0,1,.448,1,1s-.448,1-1,1Zm0-5h-7c-.552,0-1-.448-1-1s.448-1,1-1h7c.552,0,1,.448,1,1s-.448,1-1,1Z"/>'],
  'logger-2': ['0 0 24 24', '<path d="m14 7v-6.54a6.977 6.977 0 0 1 2.465 1.59l3.484 3.486a6.954 6.954 0 0 1 1.591 2.464h-6.54a1 1 0 0 1 -1-1zm8 3.485v8.515a5.006 5.006 0 0 1 -5 5h-10a5.006 5.006 0 0 1 -5-5v-14a5.006 5.006 0 0 1 5-5h4.515c.163 0 .324.013.485.024v6.976a3 3 0 0 0 3 3h6.976c.011.161.024.322.024.485zm-8 8.515a1 1 0 0 0 -1-1h-5a1 1 0 0 0 0 2h5a1 1 0 0 0 1-1zm3-4a1 1 0 0 0 -1-1h-8a1 1 0 0 0 0 2h8a1 1 0 0 0 1-1z"/>'],
  'payments': ['0 0 24 24', '<path d="M19,3H5A5.006,5.006,0,0,0,0,8H24A5.006,5.006,0,0,0,19,3Z"/><path d="M0,16a5.006,5.006,0,0,0,5,5H19a5.006,5.006,0,0,0,5-5V10H0Zm7-.5A1.5,1.5,0,1,1,5.5,14,1.5,1.5,0,0,1,7,15.5"/>'],
  'partners': ['0 0 24 24', '<path d="M15,24h-6V2c0-1.1,.9-2,2-2h2c1.1,0,2,.9,2,2V24Zm9,0h-6V8c0-1.1,.9-2,2-2h2c1.1,0,2,.9,2,2V24Zm-18,0H0V14c0-1.1,.9-2,2-2h2c1.1,0,2,.9,2,2v10Z"/>'],
  'stats': ['0 0 512 512', '<path d="M399.211,256H298.667C275.103,256,256,236.897,256,213.333V112.512c0.059-19.89-9.134-38.678-24.875-50.837 c-14.916-11.812-34.474-16.022-52.928-11.392C52.767,81.419-23.674,208.342,7.463,333.773 c21.937,88.372,93.145,155.995,182.532,173.342c122.11,23.373,241.257-52.547,271.659-173.099 c4.647-18.478,0.445-38.066-11.371-53.013C437.984,265.29,419.165,256.076,399.211,256z"/><path d="M504.555,158.848c-4.87-18.102-12.123-35.477-21.568-51.669c-28.41-48.738-74.818-84.375-129.237-99.243 C350.165,6.969,342.144,6.4,342.144,6.4c-2.866,0.001-15.21,0-24.981,7.915c-14.361,11.301-16.619,24.149-16.832,25.152 c-0.745,3.146-1.132,6.367-1.152,9.6v100.267c0,35.346,28.654,64,64,64h100.672c13.356,0.038,25.927-6.303,33.835-17.067 c5.848-7.885,8.856-17.517,8.533-27.328C506.049,165.523,505.491,162.137,504.555,158.848z"/>'],
  'clients': ['0 0 24 24', '<path d="m7.5 13a4.5 4.5 0 1 1 4.5-4.5 4.505 4.505 0 0 1 -4.5 4.5zm6.5 11h-13a1 1 0 0 1 -1-1v-.5a7.5 7.5 0 0 1 15 0v.5a1 1 0 0 1 -1 1zm3.5-15a4.5 4.5 0 1 1 4.5-4.5 4.505 4.505 0 0 1 -4.5 4.5zm-1.421 2.021a6.825 6.825 0 0 0 -4.67 2.831 9.537 9.537 0 0 1 4.914 5.148h6.677a1 1 0 0 0 1-1v-.038a7.008 7.008 0 0 0 -7.921-6.941z"/>'],
  'orders-mob': ['0 0 24 24', '<path d="M15,0h-6c-2.757,0-5,2.243-5,5v14c0,2.757,2.243,5,5,5h6c2.757,0,5-2.243,5-5V5c0-2.757-2.243-5-5-5Zm-2,21h-2c-.552,0-1-.448-1-1s.448-1,1-1h2c.552,0,1,.448,1,1s-.448,1-1,1Z"/>'],
  'periods': ['0 0 24 24', '<path d="M0,19a5.006,5.006,0,0,0,5,5H19a5.006,5.006,0,0,0,5-5V10H0Zm17-4.5A1.5,1.5,0,1,1,15.5,16,1.5,1.5,0,0,1,17,14.5Zm-5,0A1.5,1.5,0,1,1,10.5,16,1.5,1.5,0,0,1,12,14.5Zm-5,0A1.5,1.5,0,1,1,5.5,16,1.5,1.5,0,0,1,7,14.5Z"/><path d="M19,2H18V1a1,1,0,0,0-2,0V2H8V1A1,1,0,0,0,6,1V2H5A5.006,5.006,0,0,0,0,7V8H24V7A5.006,5.006,0,0,0,19,2Z"/>'],
  'coupons': ['0 0 24 24', '<path d="M6,24H8.13a2.02,2.02,0,0,0,1.941-1.532,2,2,0,0,1,3.858,0A2.02,2.02,0,0,0,15.87,24H18a3,3,0,0,0,3-3V17H17a1,1,0,0,1,0-2h4V5a5.006,5.006,0,0,0-5-5h-.13a2.02,2.02,0,0,0-1.941,1.532,2,2,0,0,1-3.858,0A2.02,2.02,0,0,0,8.13,0H8A5.006,5.006,0,0,0,3,5V15H7a1,1,0,0,1,0,2H3v4A3,3,0,0,0,6,24Zm5-9h2a1,1,0,0,1,0,2H11a1,1,0,0,1,0-2Z"/>'],
  'deposits': ['0 0 24 24', '<path d="M7.293,7.121c-.391-.391-.391-1.023,0-1.414s1.023-.391,1.414,0l2.293,2.293V1c0-.553,.447-1,1-1s1,.447,1,1v7l2.293-2.293c.391-.391,1.023-.391,1.414,0s.391,1.023,0,1.414l-3.293,3.293c-.387,.387-.896,.582-1.405,.584l-.009,.002-.009-.002c-.509-.002-1.018-.197-1.405-.584l-3.293-3.293Zm13.707,4.879h-3c-1.103,0-2,.897-2,2s-.897,2-2,2h-4c-1.103,0-2-.897-2-2s-.897-2-2-2H3c-1.654,0-3,1.346-3,3v4c0,2.757,2.243,5,5,5h14c2.757,0,5-2.243,5-5v-4c0-1.654-1.346-3-3-3Z"/>'],
  'withdrawals': ['0 0 24 24', '<path transform="matrix(1 0 0 -1 0 11)" d="M7.293,7.121c-.391-.391-.391-1.023,0-1.414s1.023-.391,1.414,0l2.293,2.293V1c0-.553,.447-1,1-1s1,.447,1,1v7l2.293-2.293c.391-.391,1.023-.391,1.414,0s.391,1.023,0,1.414l-3.293,3.293c-.387,.387-.896,.582-1.405,.584l-.009,.002-.009-.002c-.509-.002-1.018-.197-1.405-.584l-3.293-3.293Z"/><path d="M21,12h-3c-1.103,0-2,.897-2,2s-.897,2-2,2h-4c-1.103,0-2-.897-2-2s-.897-2-2-2H3c-1.654,0-3,1.346-3,3v4c0,2.757,2.243,5,5,5h14c2.757,0,5-2.243,5-5v-4c0-1.654-1.346-3-3-3Z"/>'],
  'servers': ['0 0 24 24', '<path d="M22,1H10.037V4H8V1H6V4H3.963V1H2A2,2,0,0,0,0,3V5A2,2,0,0,0,2,7H22a2,2,0,0,0,2-2V3A2,2,0,0,0,22,1Z"/><path d="M22,9H10.037v3H8V9H6v3H3.963V9H2a2,2,0,0,0-2,2v2a2,2,0,0,0,2,2H22a2,2,0,0,0,2-2V11A2,2,0,0,0,22,9Z"/><path d="M22,17H10.037v3H8V17H6v3H3.963V17H2a2,2,0,0,0-2,2v2a2,2,0,0,0,2,2H22a2,2,0,0,0,2-2V19A2,2,0,0,0,22,17Z"/>'],
  'stock': ['0 0 512.103 512.103', '<path d="M405.333,0.052H106.667C47.756,0.052,0,47.808,0,106.718l0,0c0,35.346,28.654,64,64,64h384 c33.692,0.411,61.813-25.619,64-59.243C514.568,52.562,468.892,2.721,409.979,0.153C408.431,0.085,406.882,0.052,405.333,0.052z"/><path d="M469.333,213.385H42.667c-11.782,0-21.333,9.551-21.333,21.333v170.667C21.404,464.266,69.119,511.981,128,512.052h256 c58.881-0.071,106.596-47.786,106.667-106.667V234.718C490.667,222.936,481.115,213.385,469.333,213.385z M320,320.052H192 c-11.782,0-21.333-9.551-21.333-21.333s9.551-21.333,21.333-21.333h128c11.782,0,21.333,9.551,21.333,21.333 S331.782,320.052,320,320.052z"/>'],
  'types': ['0 0 512 512', '<path d="M85.333,0h64c47.128,0,85.333,38.205,85.333,85.333v64c0,47.128-38.205,85.333-85.333,85.333h-64 C38.205,234.667,0,196.462,0,149.333v-64C0,38.205,38.205,0,85.333,0z"/><path d="M362.667,0h64C473.795,0,512,38.205,512,85.333v64c0,47.128-38.205,85.333-85.333,85.333h-64 c-47.128,0-85.333-38.205-85.333-85.333v-64C277.333,38.205,315.538,0,362.667,0z"/><path d="M85.333,277.333h64c47.128,0,85.333,38.205,85.333,85.333v64c0,47.128-38.205,85.333-85.333,85.333h-64 C38.205,512,0,473.795,0,426.667v-64C0,315.538,38.205,277.333,85.333,277.333z"/><path d="M362.667,277.333h64c47.128,0,85.333,38.205,85.333,85.333v64C512,473.795,473.795,512,426.667,512h-64 c-47.128,0-85.333-38.205-85.333-85.333v-64C277.333,315.538,315.538,277.333,362.667,277.333z"/>'],
  'operators': ['0 0 24 24', '<path d="m4.929,16.146c.391.391.391,1.023,0,1.414-.195.195-.451.293-.707.293s-.512-.098-.707-.293C-1.164,12.882-1.164,5.269,3.515.59c.391-.391,1.023-.391,1.414,0s.391,1.023,0,1.414c-3.898,3.899-3.898,10.243,0,14.142ZM20.485.59c-.391-.391-1.023-.391-1.414,0s-.391,1.023,0,1.414c3.898,3.899,3.898,10.243,0,14.142-.391.391-.391,1.023,0,1.414.195.195.451.293.707.293s.512-.098.707-.293c4.679-4.679,4.679-12.292,0-16.97Zm-8.485,5.41c-1.657,0-3,1.343-3,3,0,1.306.835,2.417,2,2.829v11.171c0,.552.448,1,1,1s1-.448,1-1v-11.171c1.165-.412,2-1.523,2-2.829,0-1.657-1.343-3-3-3Zm-3.536-1.95c-.391-.391-1.023-.391-1.414,0-2.729,2.729-2.729,7.17,0,9.899.195.195.451.293.707.293s.512-.098.707-.293c.391-.391.391-1.023,0-1.414-1.949-1.95-1.949-5.122,0-7.071.391-.391.391-1.023,0-1.414Zm8.485,0c-.391-.391-1.023-.391-1.414,0s-.391,1.023,0,1.414c1.949,1.95,1.949,5.122,0,7.071-.391.391-.391,1.023,0,1.414.195.195.451.293.707.293s.512-.098.707-.293c2.729-2.729,2.729-7.17,0-9.899Z"/>'],
  'countries': ['0 0 24 24', '<path d="M12,0A12,12,0,1,0,24,12,12.013,12.013,0,0,0,12,0Zm8.657,7H17.431A19.675,19.675,0,0,0,14.6,2.342,10.041,10.041,0,0,1,20.657,7ZM16.5,12a10.209,10.209,0,0,1-.473,3H7.973A10.209,10.209,0,0,1,7.5,12a10.209,10.209,0,0,1,.473-3h8.054A10.209,10.209,0,0,1,16.5,12ZM8.774,17h6.452A19.562,19.562,0,0,1,12,21.588,19.562,19.562,0,0,1,8.774,17Zm0-10A19.562,19.562,0,0,1,12,2.412,19.562,19.562,0,0,1,15.226,7ZM9.4,2.342A19.7,19.7,0,0,0,6.569,7H3.343A10.041,10.041,0,0,1,9.4,2.342ZM2.46,9H5.892a11.676,11.676,0,0,0,0,6H2.46a10.013,10.013,0,0,1,0-6Zm.883,8H6.569A19.675,19.675,0,0,0,9.4,21.658,10.041,10.041,0,0,1,3.343,17ZM14.6,21.658A19.7,19.7,0,0,0,17.431,17h3.226A10.041,10.041,0,0,1,14.6,21.658ZM21.54,15H18.108a11.676,11.676,0,0,0,0-6H21.54a10.013,10.013,0,0,1,0,6Z"/>'],
  'locations': ['0 0 24 24', '<path d="M12,.042a9.992,9.992,0,0,0-9.981,9.98c0,2.57,1.99,6.592,5.915,11.954a5.034,5.034,0,0,0,8.132,0c3.925-5.362,5.915-9.384,5.915-11.954A9.992,9.992,0,0,0,12,.042ZM12,14a4,4,0,1,1,4-4A4,4,0,0,1,12,14Z"/>'],
  'service-ip': ['0 0 24 24', '<path d="M14.302,8.646c.472,.288,.62,.903,.332,1.375-.29,.475-.911,.617-1.375,.332-.756-.463-1.762-.463-2.518,0-.472,.288-1.087,.14-1.375-.332s-.14-1.087,.332-1.375c1.385-.846,3.219-.846,4.604,0Zm2.237-1.146c.306,0,.606-.14,.803-.403,.33-.442,.238-1.069-.205-1.398-1.492-1.111-3.269-1.698-5.137-1.698s-3.645,.587-5.137,1.698c-.443,.329-.535,.956-.205,1.398,.329,.442,.955,.536,1.398,.205,2.291-1.703,5.596-1.703,7.887,0,.179,.134,.389,.198,.596,.198ZM5.516,4.279c1.826-1.47,4.129-2.279,6.484-2.279s4.658,.81,6.484,2.279c.428,.345,1.058,.279,1.406-.152,.346-.431,.278-1.06-.152-1.406C17.559,.967,14.81,0,12,0S6.441,.967,4.262,2.721c-.431,.347-.498,.976-.152,1.406,.347,.429,.975,.498,1.406,.152Zm18.484,14.221v2c0,1.933-1.567,3.5-3.5,3.5H3.5c-1.933,0-3.5-1.567-3.5-3.5v-2c0-1.933,1.567-3.5,3.5-3.5h1.485L.16,7.543c-.3-.464-.167-1.082,.297-1.383,.464-.3,1.083-.167,1.383,.297L7.34,14.957c.009,.013,.009,.029,.017,.043h9.286c.008-.014,.008-.029,.017-.043l5.5-8.5c.3-.464,.919-.597,1.383-.297,.464,.301,.597,.919,.297,1.383l-4.825,7.457h1.485c1.933,0,3.5,1.567,3.5,3.5Zm-18,1c0-.828-.672-1.5-1.5-1.5s-1.5,.672-1.5,1.5,.672,1.5,1.5,1.5,1.5-.672,1.5-1.5Zm4,0c0-.828-.672-1.5-1.5-1.5s-1.5,.672-1.5,1.5,.672,1.5,1.5,1.5,1.5-.672,1.5-1.5Z"/>'],
  'licenses': ['0 0 24 24', '<path d="m22 0h-1.436a2.978 2.978 0 0 0 -2.121.879l-8.527 8.521a7.518 7.518 0 1 0 4.684 4.684l2.4-2.4v-3.684h3v-3h3.551a2.978 2.978 0 0 0 .449-1.564v-1.436a2 2 0 0 0 -2-2zm-16.5 20a1.5 1.5 0 1 1 1.5-1.5 1.5 1.5 0 0 1 -1.5 1.5z"/>'],
};
const admIcon = (id) => {
  const [box, shapes] = ADM_ICONS[id];
  return `<svg viewBox="${box}" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">${shapes}</svg>`;
};

const ADMIN_GROUPS = [
  { cat: 'infra', icon: 'farm', title: 'Прокси и серверы', items: [
    adm('servers', 'Серверы', admIcon('servers')),
    adm('stock', 'Наличие прокси', admIcon('stock')),
    adm('types', 'Типы прокси', admIcon('types')),
    adm('checker', 'Прокси чекер', icon('proxyChecker')),
    adm('operators', 'Операторы', admIcon('operators')),
    adm('countries', 'Страны', admIcon('countries')),
    adm('locations', 'Локации', admIcon('locations')),
    adm('service-ip', 'Служебные IP', admIcon('service-ip')),
    adm('licenses', 'Лицензии', admIcon('licenses')),
  ] },
  { cat: 'sales', icon: 'partner', title: 'Клиенты и продажи', items: [
    adm('clients', 'Клиенты', admIcon('clients')),
    adm('orders', 'Заказы', lkIcon('orders')),
    adm('orders-mob', 'Заказы (мобильные)', admIcon('orders-mob'), 'Заказы (мобильные)'),
    adm('periods', 'Периоды аренды', admIcon('periods')),
    adm('coupons', 'Купоны', admIcon('coupons')),
    adm('mailing', 'Telegram-рассылки', icon('telegram'), 'Telegram-рассылки'),
  ] },
  { cat: 'money', icon: 'balance', title: 'Финансы', items: [
    adm('deposits', 'Депозиты', admIcon('deposits')),
    adm('withdrawals', 'Заявки на вывод средств', admIcon('withdrawals')),
    adm('logger-2', 'Логгер 2', admIcon('logger-2'), 'Денежные операции'),
    adm('payments', 'Платёжные системы', admIcon('payments')),
    adm('rates', 'Курсы валют', admIcon('rates')),
  ] },
  { cat: 'stats', icon: 'seo', title: 'Статистика и логи', items: [
    adm('stats', 'Статистика', admIcon('stats')),
    adm('analytics', 'Аналитика', admIcon('analytics')),
    adm('partners', 'Статистика по партнёрам', admIcon('partners')),
    adm('logger', 'Логгер', admIcon('logger')),
    adm('logs-3proxy', 'Логи 3proxy', admIcon('logs-3proxy')),
    adm('zabbix', 'Zabbix уведомления', lkIcon('bell')),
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
      toast('Не удалось открыть корзину. Попробуйте ещё раз.', 'error');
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
      toast('Английская версия пока не переведена', 'info');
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
   kind: 'ok' — сделано, 'error' — ошибка, 'warn' — нужно действие, 'info' — информация */
export function toast(text, kind = 'ok') {
  const box = $('[data-lk-toast]');
  // Окно лежит поверх страницы: сообщение показываем внутри него
  const host = $('dialog[open]') || document.body;
  if (box.parentElement !== host) host.append(box);
  const remove = element => { if (element) { disposeNotification(element); element.remove(); } };
  remove([...box.children].find((x) => x.dataset.text === text));
  while (box.children.length > 2) remove(box.firstChild);
  const el = document.createElement('div');
  el.className = `lk-note is-${kind}`;
  el.dataset.text = text;
  renderNotification(el, text, kind, () => {
    el.classList.remove('is-on');
    setTimeout(() => el.remove(), 250);
  });
  box.append(el);
  el.offsetWidth; // начальное положение для выезда
  el.classList.add('is-on');
}
// Окно закрыли: сообщения остаются на странице
document.addEventListener('close', (e) => $('[data-lk-toast]', e.target) && ($('dialog[open]') || document.body).append($('[data-lk-toast]')), true);

/* Боковое меню ПК сворачивается до полосы иконок; выбор запоминается для ЛК и админки. */
const SIDE_KEY = 'frigate-lk-side';
function mountSideToggle() {
  const side = $('[data-lk-side]');
  const btn = $('[data-side-toggle]', side);
  side.id = 'lk-side-panel';
  const set = (min, save) => {
    document.body.classList.toggle('is-side-min', min);
    btn.setAttribute('aria-expanded', String(!min));
    btn.setAttribute('aria-label', min ? 'Развернуть меню' : 'Свернуть меню');
    btn.querySelector('span').textContent = min ? 'Развернуть меню' : 'Свернуть меню';
    // В свёрнутом виде название пункта показывает подсказка
    side.querySelectorAll('.lk-nav__item, .lk-side__buy').forEach((el) => {
      if (min) el.title = el.querySelector(':scope > span')?.textContent.trim() || '';
      else el.removeAttribute('title');
    });
    if (save) {
      // Текст появляется плавно только при нажатии, не при загрузке страницы
      document.body.classList.add('is-side-moving');
      clearTimeout(set.t); set.t = setTimeout(() => document.body.classList.remove('is-side-moving'), 300);
      try { localStorage.setItem(SIDE_KEY, min ? 'min' : 'full'); } catch {}
    }
  };
  let saved = null;
  try { saved = localStorage.getItem(SIDE_KEY); } catch {}
  set(saved === 'min', false);
  btn.addEventListener('click', () => set(!document.body.classList.contains('is-side-min'), true));
  // Категорию админки в свёрнутом меню открываем вместе с меню
  side.addEventListener('click', (e) => {
    if (e.target.closest('[data-cat]') && document.body.classList.contains('is-side-min')) set(false, true);
  }, true);
}

export function mountShell(page) {
  initListRowCards(document.querySelector('.lk-main'));
  const admin = ADMIN_ITEMS.some((i) => i.id === page);
  const items = admin ? [...ADMIN_GROUPS, ...ADMIN_FOOT] : ITEMS;
  document.body.classList.toggle('lk--admin', admin);
  $('[data-lk-top]').innerHTML = LOGO;
  $('[data-lk-side]').innerHTML =
    `${LOGO}${admin ? '' : `<a class="btn btn--primary lk-side__buy" href="${BUY}">${lkIcon('cart')}<span>Купить прокси</span></a>`}` +
    `<nav aria-label="${admin ? 'Меню администратора' : 'Основное меню'}">${list(items, page, 'side')}</nav>` +
    `<button type="button" class="lk-nav__item lk-side__toggle" data-side-toggle aria-controls="lk-side-panel">${icon('chevron')}<span>Свернуть меню</span></button>`;
  mountSideToggle();

  mountNotices();
  const main = (admin ? ['a-servers', 'a-clients', 'a-orders'] : ['proxy', 'buy', 'balance']).includes(page) ? page : 'more';
  const tab = (id, label, ic, attrs, tag = 'button') =>
    `<${tag} class="lk-tab${main === id ? ' is-current' : ''}" ${tag === 'button' ? 'type="button" ' : ''}${attrs}>${ic.startsWith('<') ? ic : lkIcon(ic)}<span>${label}</span></${tag}>`;
  $('[data-lk-bottom]').innerHTML =
    (admin
      ? tab('a-servers', 'Серверы', admIcon('servers'), 'href="#servers"', 'a') + tab('a-clients', 'Клиенты', admIcon('clients'), 'href="#clients"', 'a') + tab('a-orders', 'Заказы', 'orders', 'href="#orders"', 'a')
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

/* Выбор значения в общей боковой панели; клавиатура и возврат фокуса общие. */
let menu;
// На ПК короткий список рядом с полем; длинный список и телефон — в панели.
export function openMenu(btn, title, options, value, done) {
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
  }
  menu.btn = btn;
  menu.done = done;
  menu.setAttribute('aria-label', title);
  menu.innerHTML = `<div class="lk-menu__in"><header><p>${title}</p><button type="button" class="lk-menu__x" data-x aria-label="Закрыть">${icon('close')}</button></header><ul>${options.map((o) => `<li><button type="button" data-opt="${o}"${o === value ? ' aria-current="true" autofocus' : ''}><span>${o}</span>${o === value ? icon('checkCircle') : ''}</button></li>`).join('')}</ul></div>`;
  btn.setAttribute('aria-expanded', 'true');
  if (menu.open) menu.close();
  menu.addEventListener('close', () => { if (btn.isConnected) btn.focus({ preventScroll: true }); }, { once: true });
  selectionAnchor(menu, btn, options.length);
  menu.showModal();
}
