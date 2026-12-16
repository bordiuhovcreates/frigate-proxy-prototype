import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { LIST as CLIENTS } from './admin-clients.js';

/* ---------- Админка: логгер (#logger). Данные вымышленные ----------
   Оформление и поведение общие с «Денежными операциями» (классы mo-*), своё — только таблица (lg-*). */
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const DAY = 86400000;
const TODAY = Date.UTC(2026, 11, 5);
const NOW = Date.UTC(2026, 11, 5, 10, 0, 6);
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
const stamp = (t) => { const d = new Date(t); return { date: `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`, time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}` }; };

const MODULES = ['users', 'orders', 'servers', 'messages', 'telegram_auth', 'domains', 'mobile_prolong_sync', 'max_auth', 'auth', 'licenses'];
const TYPES = ['info', 'info_admin', 'success', 'warning', 'danger'];

let seed = 11;
const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
const PEOPLE = CLIENTS.filter((c) => c.email).filter((_, i) => i % 19 === 0).slice(0, 90);
const order = () => 586100 + rnd(640);
// Шаблоны сообщений: [модуль, тип, сколько раз из ста, текст]
const KINDS = [
  ['users', 'info', 12, (c) => `${c.email} - воронка: письмо о скидке 5% за Telegram: отправлено`],
  ['users', 'info_admin', 3, (c) => `${c.email} - ручное пополнение баланса админом на ${[100, 300, 500, 1000][rnd(4)]} ₽`],
  ['servers', 'info', 10, () => `avg_speed_7d пересчитан, изменено строк: ${480 + rnd(120)}`],
  ['servers', 'info', 9, () => `mobile_speed_history: удалено записей старше 30 дней: ${800 + rnd(300)}`],
  ['servers', 'danger', 2, () => `Сервер 198.51.100.${rnd(250)} не отвечает: превышено время ожидания`],
  ['messages', 'info', 12, (c) => `${c.email} - напоминание о продлении #${order()}: отправлено`],
  ['messages', 'info', 8, (c) => `${c.email} - уведомление об истёкшем заказе #${order()}: отправлено`],
  ['messages', 'warning', 3, (c) => `${c.email} - письмо не доставлено: почтовый ящик переполнен`],
  ['orders', 'info', 10, () => `Заказ с OrderID ${order()} успешно оплачен`],
  ['orders', 'info_admin', 3, () => `Заказ с OrderID ${order()} подтверждён админом вручную`],
  ['orders', 'success', 4, () => `Заказ с OrderID ${order()} выдан клиенту`],
  ['orders', 'warning', 2, () => `Заказ с OrderID ${order()}: нет свободных прокси, выдача отложена`],
  ['telegram_auth', 'info', 7, (c) => `OK: код авторизации отправлен ботом, user_id=${c.id}, email=${c.email}, telegram_user=${1000000000 + rnd(900000000)}, message_id=${279000 + rnd(1400)}`],
  ['max_auth', 'info', 3, (c) => `OK: код входа отправлен в MAX (вместо Telegram), user_id=${c.id}, email=${c.email}`],
  ['auth', 'success', 5, (c) => `${c.email} - успешный вход в аккаунт`],
  ['auth', 'warning', 3, (c) => `${c.email} - неверный пароль, попытка ${1 + rnd(4)} из 5`],
  ['domains', 'success', 2, () => 'Проверка доменов завершена: все домены доступны'],
  ['domains', 'danger', 1, () => 'Домен mirror.example.com не открывается, SSL-сертификат истёк'],
  ['mobile_prolong_sync', 'info', 4, () => `Синхронизация продлений: обработано заказов ${3 + rnd(40)}`],
  ['mobile_prolong_sync', 'danger', 1, () => `Синхронизация продлений: ошибка API оператора по заказу #${order()}`],
  ['licenses', 'success', 2, (c) => `${c.email} - лицензия продлена на 30 дней`],
];
const MIX = KINDS.flatMap((k) => Array(k[2]).fill(k));
let t = NOW;
const LOGS = Array.from({ length: 1600 }, (_, i) => {
  const [module, type, , text] = MIX[rnd(MIX.length)];
  const client = PEOPLE[rnd(PEOPLE.length)];
  const msg = text(client);
  const log = { id: 1801746 - i, t, module, type, msg, client: msg.includes(client.email) ? client : null, ...stamp(t) };
  t -= rnd(3) ? 60000 + rnd(2400000) : rnd(2) * 1000;
  return log;
});

const MODULE_OPTS = [['all', 'Все модули'], ...MODULES.map((m) => [m, m])];
const TYPE_OPTS = [['all', 'Все типы'], ...TYPES.map((x) => [x, x])];
const PERIODS = [['all', 'За всё время'], ['today', 'Сегодня'], ['yesterday', 'Вчера'], ['7', 'Последние 7 дней'], ['30', 'Последние 30 дней'], ['custom', 'Свой период']];
const PER = [10, 20, 30, 50, 100, 500].map((n) => [String(n), String(n)]);
const CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

function slots(page, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (page >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, page - 1, page, page + 1, 0, all];
}

export function mountLogger(root) {
  const pageSize = createPageSize(root, 'logger', () => { page = 1; draw(); });
  const dd = (name, list, value, label) => `<div class="cp-dd mo-dd mo-dd--${name}"><button type="button" class="cp-dd__btn" aria-haspopup="true" aria-expanded="false" aria-label="${label}" data-lg-dd><span>${list.find(([id]) => id === value)[1]}</span><span class="cp-dd__chev" aria-hidden="true">${CHEV}</span></button>
    <ul class="cp-dd__list mo-list" hidden>${list.map(([id, txt]) => `<li><button type="button" class="cp-dd__opt" data-set="${name}" data-v="${id}" aria-pressed="${id === value}">${txt}</button></li>`).join('')}</ul></div>`;
  root.innerHTML = `<div class="mo lg"><section class="lk-card sv-card mo-card" aria-label="Логгер">
    <div class="lg-top">
    <form class="mo-tools" role="search">
      <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Часть сообщения, email или ID" aria-label="Поиск по части сообщения, email или ID записи" data-q /></label>
      <button type="submit" class="btn btn--primary mo-find">Найти</button>
    </form>
    <div class="mo-filters">
      ${dd('module', MODULE_OPTS, 'all', 'Модуль')}
      ${dd('type', TYPE_OPTS, 'all', 'Тип')}
      ${dd('period', PERIODS, 'all', 'Период')}
      <div class="mo-range" data-range hidden><label><span>с</span><input class="input" type="date" data-from max="${isoDay(NOW)}" aria-label="Начало периода" /></label><label><span>по</span><input class="input" type="date" data-to max="${isoDay(NOW)}" aria-label="Конец периода" /></label></div>
      <button type="button" class="mo-clear" data-clear hidden>Сбросить фильтры</button>
      <div class="mo-per" data-page-size-legacy><span>Показать по</span>${dd('per', PER, '10', 'Показать по')}</div>
    </div>
    </div>
    <ul class="lg-hint"><li>Ручное пополнение баланса админом — модуль <b>users</b>, тип <b>info_admin</b></li><li>Ручное подтверждение заказа админом — модуль <b>orders</b>, тип <b>info_admin</b></li></ul>
    <div class="mo-scroll" data-scroll><table class="mo-table lg-table"><thead><tr><th scope="col">Запись</th><th scope="col">Модуль</th><th scope="col">Тип</th><th scope="col">Сообщение</th></tr></thead><tbody data-rows></tbody></table>
      <div class="ba-empty" data-empty hidden><p>Записей не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div></div>
    <nav class="ba-pager mo-pager" aria-label="Страницы списка"><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav>
  </section></div>`;
  const $ = (q) => root.querySelector(q);
  const phone = matchMedia('(max-width: 767px)');
  const START = { q: '', module: 'all', type: 'all', period: 'all', from: '', to: '' };
  const filter = { ...START, per: '10' };
  let page = 1;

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
    const q = filter.q.trim().toLowerCase();
    const [a, b] = span();
    return LOGS.filter((l) => (filter.module === 'all' || l.module === filter.module)
      && (filter.type === 'all' || l.type === filter.type)
      && l.t >= a && l.t < b
      && (!q || String(l.id) === q || l.msg.toLowerCase().includes(q)));
  };

  // Email в сообщении — ссылка на карточку клиента
  const message = (l) => (l.client ? esc(l.msg).replace(esc(l.client.email), `<a href="#clients/${l.client.id}" title="Открыть карточку клиента">${esc(l.client.email)}</a>`) : esc(l.msg));
  const row = (l) => `<tr>
    <td class="mo-id"><b>${l.id}</b><small>${l.date}, ${l.time}</small></td>
    <td class="lg-mod"><button type="button" data-only="${l.module}" title="Показать только этот модуль">${l.module}</button></td>
    <td class="lg-type"><span class="mo-pill lg-pill--${l.type}">${l.type}</span></td>
    <td class="lg-msg">${message(l)}</td>
  </tr>`;

  function draw() {
    const list = found();
    const per = pageSize.value;
    const all = Math.max(1, Math.ceil(list.length / per));
    page = Math.min(page, all);
    const from = phone.matches ? 0 : (page - 1) * per;
    const rows = list.slice(from, page * per);
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('.mo-table').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-count]').textContent = list.length ? (phone.matches ? `Показано ${num(rows.length)} из ${num(list.length)}` : `Записи ${num(from + 1)}–${num(from + rows.length)} из ${num(list.length)}`) : '';
    const arrow = (to, label, ic) => `<button type="button" class="ba-page ba-page--arrow" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
    const rest = Math.min(per, list.length - rows.length);
    $('[data-pages]').innerHTML = all === 1 ? ''
      : phone.matches ? (rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : '')
      : arrow(page - 1, 'Предыдущая страница', 'arrowLeft') + slots(page, all).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('') + arrow(page + 1, 'Следующая страница', 'arrowRight');
    $('[data-clear]').hidden = Object.keys(START).every((k) => filter[k] === START[k]);
  }

  const closeAll = (but) => root.querySelectorAll('.cp-dd').forEach((d) => {
    if (d === but) return;
    d.querySelector('.cp-dd__list').hidden = true;
    d.querySelector('[data-lg-dd]').setAttribute('aria-expanded', 'false');
  });
  const choose = (name, v) => {
    filter[name] = v;
    const box = root.querySelector(`.mo-dd--${name}`);
    box.querySelectorAll('[data-set]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === v));
    box.querySelector('[data-lg-dd] span').textContent = box.querySelector(`[data-v="${v}"]`).textContent;
    box.querySelector('[data-lg-dd]').classList.toggle('is-set', name !== 'per' && v !== 'all');
    if (name === 'period') {
      $('[data-range]').hidden = v !== 'custom';
      if (v === 'custom' && !filter.from) {
        filter.from = $('[data-from]').value = isoDay(TODAY - 6 * DAY);
        filter.to = $('[data-to]').value = isoDay(TODAY);
      }
      if (v !== 'custom') filter.from = filter.to = $('[data-from]').value = $('[data-to]').value = '';
    }
  };
  const apply = () => { page = 1; draw(); };

  document.addEventListener('click', (e) => { if (!e.target.closest('.lg .cp-dd')) closeAll(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    const btn = get('[data-lg-dd]');
    if (btn) {
      const box = btn.closest('.cp-dd');
      const list = box.querySelector('.cp-dd__list');
      closeAll(box);
      list.hidden = !list.hidden;
      btn.setAttribute('aria-expanded', String(!list.hidden));
      return;
    }
    const set = get('[data-set]');
    if (set) {
      choose(set.dataset.set, set.dataset.v);
      closeAll();
      if (set.dataset.v === 'custom') $('[data-from]').focus();
      return apply();
    }
    const only = get('[data-only]');
    if (only) { choose('module', only.dataset.only); return apply(); }
    const to = get('[data-page]');
    if (to) {
      if (to.getAttribute('aria-disabled') || +to.dataset.page === page) return;
      page = +to.dataset.page;
      return draw();
    }
    if (get('[data-reset], [data-clear]')) {
      $('[data-q]').value = filter.q = '';
      ['module', 'type', 'period'].forEach((k) => choose(k, 'all'));
      return apply();
    }
  });
  root.addEventListener('change', (e) => {
    if (!e.target.matches('[data-from], [data-to]')) return;
    filter.from = $('[data-from]').value;
    filter.to = $('[data-to]').value;
    apply();
  });
  const search = () => { filter.q = $('[data-q]').value; apply(); };
  $('form').addEventListener('submit', (e) => { e.preventDefault(); search(); });
  $('[data-q]').addEventListener('input', search);
  phone.addEventListener('change', apply);
  let shown = false;
  return function route() {
    if (!shown) draw();
    shown = true;
  };
}
