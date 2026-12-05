import { mountShell, ADMIN_ITEMS, isAdmin } from './shell.js';
import { mountServers } from './admin-servers.js';
import { mountClients } from './admin-clients.js';
import { mountOrders } from './admin-orders.js';
import { mountPartners } from './admin-partners.js';
import { mountAnalytics } from './admin-analytics.js';
import { mountMoney } from './admin-money.js';
import { mountLogger } from './admin-logger.js';
import { mountTypes } from './admin-types.js';
import { mountStock } from './admin-stock.js';

if (!isAdmin()) location.replace('./profile.html');

const sections = ADMIN_ITEMS.filter((i) => i.href?.startsWith('#'));
const current = () => sections.find((i) => i.href === location.hash.split('/')[0]) || sections[0];

mountShell(current().id);
const servers = document.querySelector('[data-servers]');
const routeServers = mountServers(servers);
const clients = document.querySelector('[data-clients]');
const routeClients = mountClients(clients);
const orders = document.querySelector('[data-orders]');
const routeOrders = mountOrders(orders);
const partners = document.querySelector('[data-partners]');
const routePartners = mountPartners(partners);
const analytics = document.querySelector('[data-analytics]');
const routeAnalytics = mountAnalytics(analytics);
const money = document.querySelector('[data-money]');
const routeMoney = mountMoney(money);
const logger = document.querySelector('[data-logger]');
const routeLogger = mountLogger(logger);
const types = document.querySelector('[data-types]');
const routeTypes = mountTypes(types);
const stock = document.querySelector('[data-stock]');
const routeStock = mountStock(stock);

// Разделы переключаются по адресу #имя: отмечаем пункт меню и меняем заголовок
function show() {
  const now = current();
  document.querySelector('[data-admin-title]').textContent = now.title;
  document.title = `${now.title} — Админка`;
  document.querySelectorAll('.lk-nav__item[href^="#"], .lk-tab[href^="#"]').forEach((a) => {
    const on = a.getAttribute('href') === now.href;
    a.classList.toggle('is-current', on);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  servers.hidden = now.id !== 'a-servers';
  clients.hidden = now.id !== 'a-clients';
  orders.hidden = now.id !== 'a-orders';
  partners.hidden = now.id !== 'a-partners';
  analytics.hidden = now.id !== 'a-analytics';
  money.hidden = now.id !== 'a-logger-2';
  logger.hidden = now.id !== 'a-logger';
  types.hidden = now.id !== 'a-types';
  stock.hidden = now.id !== 'a-stock';
  document.querySelector('[data-soon-card]').hidden = !servers.hidden || !clients.hidden || !orders.hidden || !partners.hidden || !analytics.hidden || !money.hidden || !logger.hidden || !types.hidden || !stock.hidden;
  if (!servers.hidden) routeServers();
  if (!clients.hidden) routeClients();
  if (!orders.hidden) routeOrders();
  if (!partners.hidden) routePartners();
  if (!analytics.hidden) routeAnalytics();
  if (!money.hidden) routeMoney();
  if (!logger.hidden) routeLogger();
  if (!types.hidden) routeTypes();
  if (!stock.hidden) routeStock();
  const inTabs = ['a-servers', 'a-clients', 'a-orders'].includes(now.id);
  document.querySelector('[data-lk-bottom] [data-more]')?.classList.toggle('is-current', !inTabs);
  document.querySelector('.lk-sheet')?.close();
}
addEventListener('hashchange', () => {
  show();
  scrollTo(0, 0);
});
show();
