import { icon } from '../icons.js'; // страница сервера, модемы, активные прокси, управление модемами, uptime
import { createPageSize } from './list-page-size.js';
import { toast, lkIcon } from './shell.js';
import './admin-server-view.css';

/* Страница сервера: сводка, свободные IP по типам прокси и разделы сервера.
   Данные демонстрационные: распределение строится из числа IP и прокси сервера.
   Реальные остатки по локациям должен отдавать сервер. */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const TYPES = [['private', 'Приватные', 0.6], ['elite', 'Элитные', 0.2], ['shared', 'Шаред', 0.15], ['avito', 'Авито', 0.05]];
const LOCS = [['Tele2 Eesti AS', 'Таллин'], ['Orange S.A.', 'Мадрид'], ['Elisa Oyj', 'Хельсинки'], ['TIM', 'Милан'], ['Tele2 Sverige AB', 'Рига'], ['Hutchison 3G Ltd', 'Лондон'], ['T-Mobile US', 'Лос-Анджелес'], ['Elisa Eesti AS', 'Таллин']];
const SECTION_ROUTES = { 'Партнёрские продажи': 'sales', 'Активные прокси': 'active', 'Управление модемами': 'manage', Uptime: 'uptime' };
const SECTIONS = ['Партнёрские продажи', 'Активные прокси', 'Управление модемами', 'Uptime'];

// Делит total на части по весам, сумма частей ровно total
function split(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const parts = weights.map((w) => Math.floor((total * w) / sum));
  parts[parts.length - 1] += total - parts.reduce((a, b) => a + b, 0);
  return parts;
}

function places(s) {
  // Демо: у каждого сервера все локации из старой админки, порядок как на её скриншоте
  const locs = LOCS;
  return { locs, perLoc: split(s.ips, locs.map((_, i) => 18 + ((s.id + i * 5) % 7))) };
}

function model(s) {
  const modems = s.ips;
  const { locs, perLoc } = places(s);
  const active = split(Math.min(s.proxies, modems), TYPES.map((t) => t[2]));
  const rows = TYPES.map(([id, name], i) => {
    const free = Math.max(0, modems - active[i]);
    return { id, name, active: active[i], free, locs: locs.map((l, k) => [l, split(free, perLoc)[k]]).filter(([, n]) => n > 0) };
  });
  return { modems, rows };
}

export function serverView(root, { server: s }) {
  root._srvView = null;
  const { modems, rows } = model(s);
  const on = !s.errors;
  const stat = (label, value, cls = '') => `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  root.innerHTML = `<div class="srv-view">
    <div class="srv-view__top">
      <a class="btn lk-btn2" href="#servers">${icon('arrowLeft')}<span>К списку серверов</span></a>
      <a class="btn btn--primary" href="#servers/modems/${s.id}">Модемы</a>
    </div>
    <dl class="srv-view__sum">
      ${stat('Название', `<span class="srv-view__name" title="${esc(s.name)}">${esc(s.name)}</span>`, 'is-wide')}
      ${stat('IP', s.id ? `<span title="${esc(s.addr)}">${esc(s.addr)}</span>` : '—', 'is-ip')}
      ${stat('Статус', `<span class="srv-view__state${on ? '' : ' is-off'}">${on ? icon('checkCircle') : ''}${on ? 'Online' : 'Offline'}</span>`)}
      ${stat('Модемов', num(modems))}
      ${stat('Активных прокси', num(s.proxies))}
      ${stat('Ошибки за 24 ч', num(s.errors), s.errors ? 'is-bad' : 'is-ok')}
    </dl>
    <section class="lk-card srv-view__card" aria-labelledby="srv-view-free">
      <h2 class="lk-card__title" id="srv-view-free">Свободные IP по&nbsp;типам прокси</h2>
      <div class="srv-view__table" role="table" aria-labelledby="srv-view-free">
        <div class="srv-view__head" role="row"><span role="columnheader">Тип прокси</span><span role="columnheader">Свободно IP</span><span role="columnheader">Активных прокси</span></div>
        ${rows.map((r) => `<div class="srv-view__row" role="row">
          <span class="srv-view__type" role="rowheader">${r.name}</span>
          <span class="srv-view__free" role="cell"><b>${num(r.free)}</b>${r.locs.length ? `<span class="srv-view__locs">${r.locs.map(([[op, city], n]) => `<span class="srv-view__loc"><span>${esc(op)}, ${esc(city)}</span><b>${num(n)}</b></span>`).join('')}</span>` : ''}</span>
          <span class="srv-view__active" role="cell"><span class="srv-view__xs">Активных прокси </span>${num(r.active)}</span>
        </div>`).join('')}
      </div>
    </section>
    <nav class="srv-view__sections" aria-label="Разделы сервера">
      ${SECTIONS.map((t) => (SECTION_ROUTES[t] ? `<a class="btn lk-btn2" href="#servers/${SECTION_ROUTES[t]}/${s.id}">${t}</a>` : `<button type="button" class="btn lk-btn2" data-soon="${t}">${t}</button>`)).join('')}
    </nav>
  </div>`;
  root.querySelectorAll('[data-soon]').forEach((b) => b.addEventListener('click', () => toast(`«${b.dataset.soon}» появится позже`, 'warn')));
}

/* ---------- Модемы сервера ----------
   Правило из старой админки: средняя скорость за 7 дней ниже 3 Мбит/с исключает модем из продажи.
   Прочерк — замеров нет, ограничение не применяется. Скорости и статусы демонстрационные. */
const SLOW = 3;
const speedText = (v) => (v == null ? '—' : `${v.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} Мбит/с`);
const stamp = (d) => `${d.toLocaleDateString('ru-RU')}, ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
const MODEM_FILTERS = [
  ['all', 'Все', () => true],
  ['ok', 'Работают', (m) => m.ok],
  ['error', 'С ошибкой', (m) => !m.ok],
  ['slow', 'Ниже 3 Мбит/с', (m) => m.speed != null && m.speed < SLOW],
];
const MODEM_COLS = [['op', 'Оператор'], ['city', 'Город'], ['port', 'Порт'], ['speed', 'Ср. скорость'], ['ok', 'Статус']];

function modemsOf(s) {
  const { locs, perLoc } = places(s);
  const out = [];
  locs.forEach(([op, city], k) => {
    for (let j = 0; j < perLoc[k]; j += 1) {
      const i = out.length;
      const v = (s.id * 31 + i * 17) % 100;
      out.push({ i, op, city, port: 20000 + i, speed: v < 45 ? null : Math.round((v - 42) / 5.5 * 10) / 10, ok: (i * 7 + s.id) % 13 !== 0 });
    }
  });
  return out;
}

export function serverModems(root, { server: s }) {
  const token = {};
  root._srvView = token;
  const all = modemsOf(s);
  let filter = 'all';
  let query = '';
  let sort = { key: 'port', dir: 1 };
  let page = 1;
  let updated = new Date();
  root.innerHTML = `<div class="srv-view srv-modems">
    <div class="srv-view__top">
      <a class="btn lk-btn2" href="#servers/view/${s.id}">${icon('arrowLeft')}<span>К серверу</span></a>
      <div class="srv-modems__refresh"><button type="button" class="btn btn--primary" data-refresh>Обновить статус</button><small data-updated></small></div>
    </div>
    <section class="lk-card srv-view__card" aria-label="Модемы сервера">
      <p class="srv-modems__note">Если средняя скорость за&nbsp;последние 7&nbsp;дней ниже 3&nbsp;Мбит/с, модем исключён из&nbsp;продажи, такие значения выделены красным. Прочерк&nbsp;— замеров за&nbsp;этот период нет, ограничение по&nbsp;скорости не&nbsp;применяется.</p>
      <div class="srv-modems__bar">
        <div class="sv-chips" role="group" aria-label="Фильтр модемов" data-filters></div>
        <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Оператор, город, порт" aria-label="Поиск модема" data-search /></label>
      </div>
      <div class="srv-modems__table" role="table" aria-label="Модемы" data-table>
        <div class="srv-modems__head" role="row" data-head></div>
        <div class="srv-modems__body" role="rowgroup" data-rows></div>
      </div>
      <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div>
      <nav class="ba-pager" aria-label="Страницы списка модемов" data-pager><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav>
    </section>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const phone = matchMedia('(max-width: 767px)');
  const size = createPageSize(root, 'srv-modems', () => { page = 1; render(); });

  const found = () => {
    const q = query.trim().toLowerCase();
    const test = MODEM_FILTERS.find((f) => f[0] === filter)[2];
    const val = (m) => (sort.key === 'speed' ? m.speed ?? -1 : sort.key === 'ok' ? Number(m.ok) : m[sort.key]);
    return all
      .filter((m) => test(m) && (!q || `${m.op} ${m.city} ${m.port}`.toLowerCase().includes(q)))
      .sort((a, b) => (typeof val(a) === 'string' ? val(a).localeCompare(val(b), 'ru') : val(a) - val(b)) * sort.dir || a.port - b.port);
  };
  const row = (m) => {
    const slow = m.speed != null && m.speed < SLOW;
    return `<div class="srv-modems__row${m.ok ? '' : ' is-error'}" role="row">
      <span class="srv-modems__op" role="cell">${esc(m.op)}</span>
      <span class="srv-modems__city" role="cell">${esc(m.city)}</span>
      <span class="srv-modems__port" role="cell"><span class="srv-view__xs">Порт </span>${m.port}</span>
      <span class="srv-modems__speed${slow ? ' is-bad' : m.speed == null ? ' is-none' : ''}" role="cell"${m.speed == null ? ' title="Замеров за 7 дней нет"' : slow ? ' title="Ниже 3 Мбит/с — модем исключён из продажи"' : ''}><span class="srv-view__xs">Скорость </span>${speedText(m.speed)}</span>
      <span class="srv-modems__state${m.ok ? '' : ' is-off'}" role="cell">${icon(m.ok ? 'checkCircle' : 'exclamation')}${m.ok ? 'Работает' : 'Ошибка'}</span>
    </div>`;
  };
  function render() {
    if (root._srvView !== token) return; // раздел уже закрыт
    const list = found();
    const per = size.value;
    const pages = Math.max(1, Math.ceil(list.length / per));
    page = Math.min(page, pages);
    const from = phone.matches ? 0 : (page - 1) * per;
    const rows = list.slice(from, page * per);
    $('[data-updated]').textContent = `Обновлено ${stamp(updated)}`;
    $('[data-filters]').innerHTML = MODEM_FILTERS.map(([id, t, f]) => `<button type="button" class="ba-chip" data-filter="${id}" aria-pressed="${filter === id}">${t}<b>${all.filter(f).length}</b></button>`).join('');
    $('[data-head]').innerHTML = MODEM_COLS.map(([key, t]) => {
      const on = sort.key === key;
      return `<span role="columnheader"${on ? ` aria-sort="${sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-sort="${key}">${t}<i aria-hidden="true">${on ? (sort.dir > 0 ? '↑' : '↓') : ''}</i></button></span>`;
    }).join('');
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('[data-table]').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-pager]').hidden = !list.length;
    $('[data-count]').textContent = phone.matches ? `Показано ${rows.length} из ${list.length}` : `Модемы ${from + 1}–${from + rows.length} из ${list.length}`;
    const rest = Math.min(per, list.length - rows.length);
    const btn = (to, label, inner, cls) => `<button type="button" class="ba-page ${cls}" data-page="${to}" aria-label="${label}"${to < 1 || to > pages ? ' aria-disabled="true"' : ''}${cls === 'ba-page--num' && to === page ? ' aria-current="page"' : ''}>${inner}</button>`;
    const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
    $('[data-pages]').innerHTML = phone.matches
      ? rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : ''
      : pages === 1 ? '' : btn(page - 1, 'Предыдущая страница', icon('arrowLeft'), 'ba-page--arrow') + nums.map((n, i) => `${n - nums[i - 1] > 1 ? '<span class="ba-page" aria-hidden="true">…</span>' : ''}${btn(n, `Страница ${n}`, n, 'ba-page--num')}`).join('') + btn(page + 1, 'Следующая страница', icon('arrowRight'), 'ba-page--arrow');
  }
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    if (get('[data-filter]')) { filter = get('[data-filter]').dataset.filter; page = 1; render(); }
    if (get('[data-sort]')) {
      const key = get('[data-sort]').dataset.sort;
      sort = { key, dir: sort.key === key ? -sort.dir : key === 'ok' ? 1 : key === 'speed' ? 1 : 1 };
      page = 1; render();
      $(`[data-sort="${key}"]`)?.focus({ preventScroll: true });
    }
    const to = get('button[data-page]');
    if (to && !to.getAttribute('aria-disabled')) { page = Number(to.dataset.page); render(); if (!phone.matches) $('[data-table]').scrollIntoView({ block: 'nearest' }); }
    if (get('[data-reset]')) { filter = 'all'; query = $('[data-search]').value = ''; page = 1; render(); }
    if (get('[data-refresh]')) { updated = new Date(); render(); toast('Статус модемов обновлён'); }
  });
  $('[data-search]').addEventListener('input', (e) => { query = e.target.value; page = 1; render(); });
  phone.addEventListener('change', render);
  render();
}

/* ---------- Активные прокси сервера ----------
   Каждая строка — модем: Plan ID, последняя проверка, заказ (если прокси продан) и три проверки:
   тех. прокси, интернет, устройство. Plan ID и заказы вымышленные. Сброс статусов — демонстрационный. */
const COUNTRY = { Таллин: ['Эстония', 'linear-gradient(#0072ce 33%, #000 33% 66%, #fff 66%)'], Рига: ['Латвия', 'linear-gradient(#9e3039 40%, #fff 40% 60%, #9e3039 60%)'], Мадрид: ['Испания', 'linear-gradient(#aa151b 25%, #f1bf00 25% 75%, #aa151b 75%)'], Лондон: ['Великобритания', 'linear-gradient(#012169, #012169)'], Хельсинки: ['Финляндия', 'linear-gradient(#fff 38%, #003580 38% 62%, #fff 62%)'], Милан: ['Италия', 'linear-gradient(90deg, #009246 33%, #fff 33% 66%, #ce2b37 66%)'], 'Лос-Анджелес': ['США', 'repeating-linear-gradient(#b22234 0 2px, #fff 2px 4px)'], Москва: ['Россия', 'linear-gradient(#fff 33%, #0039a6 33% 66%, #d52b1e 66%)'], Казань: ['Россия', 'linear-gradient(#fff 33%, #0039a6 33% 66%, #d52b1e 66%)'] };
const ACTIVE_FILTERS = [
  ['all', 'Все', () => true],
  ['sold', 'С заказом', (m) => m.order],
  ['net', 'Нет интернета', (m) => !m.net],
  ['device', 'Ошибка устройства', (m) => !m.device],
  ['tech', 'Ошибка тех. прокси', (m) => !m.tech],
];
const ACTIVE_COLS = [['i', '№'], ['city', 'Локация'], ['op', 'Оператор'], ['plan', 'Plan ID'], ['checked', 'Проверка'], ['order', 'Заказ'], ['tech', 'Тех. прокси'], ['net', 'Интернет'], ['device', 'Устройство'], ['speed', 'Скорость']];
const planId = (seed) => {
  const abc = 'abcdefghjkmnpqrstuvwxyz0123456789';
  let x = seed * 2654435761 >>> 0;
  return `kh7${Array.from({ length: 29 }, () => { x = (x * 1103515245 + 12345) >>> 0; return abc[x % abc.length]; }).join('')}`;
};

function activeOf(s) {
  const now = new Date();
  return modemsOf(s).map((m) => {
    const k = (s.id * 13 + m.i * 7) % 29;
    const sold = m.i < s.proxies;
    const net = k !== 3 && k !== 11;
    return {
      ...m, i: m.i + 1, country: COUNTRY[m.city] || ['—', ''],
      plan: planId(s.id * 1000 + Math.floor(m.i / 4) * 4 + (m.i % 3)),
      order: sold || !net ? 584000 + ((s.id * 97 + m.i * 131) % 2700) : 0,
      checked: net ? now : new Date(+now - (3 + k) * 864e5 - k * 37e5),
      tech: k !== 17, net, device: k % 4 !== 0,
      live: m.speed == null ? null : Math.round(m.speed * (0.8 + (k % 5) / 10) * 10) / 10,
    };
  });
}

export function serverActive(root, { server: s }) {
  const token = {};
  root._srvView = token;
  const all = activeOf(s);
  let filter = 'all';
  let query = '';
  let sort = { key: 'i', dir: 1 };
  let page = 1;
  const mark = (ok, what) => `<span class="srv-act__mark${ok ? '' : ' is-off'}" title="${what}: ${ok ? 'в порядке' : 'ошибка'}">${icon(ok ? 'checkCircle' : 'exclamation')}<span class="srv-act__mark-t">${what}</span><span class="pf-sr">: ${ok ? 'в порядке' : 'ошибка'}</span></span>`;
  root.innerHTML = `<div class="srv-view srv-modems srv-act">
    <div class="srv-view__top">
      <a class="btn lk-btn2" href="#servers/view/${s.id}">${icon('arrowLeft')}<span>К серверу</span></a>
      <div class="srv-act__resets"><button type="button" class="btn lk-btn2" data-reset-status="tech">${lkIcon('refresh')}<span>Сбросить тех. прокси</span></button><button type="button" class="btn lk-btn2" data-reset-status="net">${lkIcon('refresh')}<span>Сбросить статус интернета</span></button></div>
    </div>
    <section class="lk-card srv-view__card" aria-label="Активные прокси сервера">
      <div class="srv-modems__bar">
        <div class="sv-chips" role="group" aria-label="Фильтр прокси" data-filters></div>
        <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Оператор, город, Plan ID, заказ" aria-label="Поиск прокси" data-search /></label>
      </div>
      <div class="srv-act__table" role="table" aria-label="Активные прокси" data-table>
        <div class="srv-act__head" role="row" data-head></div>
        <div class="srv-act__body" role="rowgroup" data-rows></div>
      </div>
      <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div>
      <nav class="ba-pager" aria-label="Страницы списка прокси" data-pager><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav>
    </section>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const phone = matchMedia('(max-width: 767px)');
  const size = createPageSize(root, 'srv-active', () => { page = 1; render(); });
  const val = (m) => ({ i: m.i, city: m.city, op: m.op, plan: m.plan, checked: +m.checked, order: m.order || 0, tech: +m.tech, net: +m.net, device: +m.device, speed: m.live ?? -1 })[sort.key];
  const found = () => {
    const q = query.trim().toLowerCase();
    const test = ACTIVE_FILTERS.find((f) => f[0] === filter)[2];
    return all.filter((m) => test(m) && (!q || `${m.op} ${m.city} ${m.country[0]} ${m.plan} ${m.order || ''}`.toLowerCase().includes(q)))
      .sort((a, b) => (typeof val(a) === 'string' ? val(a).localeCompare(val(b), 'ru') : val(a) - val(b)) * sort.dir || a.i - b.i);
  };
  const row = (m) => `<div class="srv-act__row${m.net && m.tech ? '' : ' is-error'}" role="row">
      <span class="srv-act__n" role="cell">${m.i}</span>
      <span class="srv-act__loc" role="cell"><span class="flag" style="background:${m.country[1]}" aria-hidden="true"></span><span>${esc(m.city)}<small>${esc(m.country[0])}</small></span></span>
      <span class="srv-act__op" role="cell">${esc(m.op)}</span>
      <span class="srv-act__plan" role="cell"><button type="button" class="srv-act__copy" data-copy-plan="${m.plan}" title="Скопировать Plan ID ${m.plan}" aria-label="Скопировать Plan ID ${m.plan}"><span>${m.plan}</span>${icon('copy')}</button></span>
      <span class="srv-act__date${m.net ? '' : ' is-old'}" role="cell">${stamp(m.checked)}</span>
      <span class="srv-act__order" role="cell">${m.order ? `<span class="srv-view__xs">Заказ </span>№${m.order}` : '<span class="srv-act__none">—</span>'}</span>
      <span role="cell">${mark(m.tech, 'Тех. прокси')}</span>
      <span role="cell">${mark(m.net, 'Интернет')}</span>
      <span role="cell">${mark(m.device, 'Устройство')}</span>
      <span class="srv-act__speed" role="cell"${m.live == null ? ' title="Замеров нет"' : ''}>${m.live == null ? '<span class="srv-act__none">—</span>' : `${speedText(m.live)}<small>сред. ${speedText(m.speed)}</small>`}</span>
      <span class="srv-act__marks">${mark(m.tech, 'Тех. прокси')}${mark(m.net, 'Интернет')}${mark(m.device, 'Устройство')}</span>
    </div>`;
  function render() {
    if (root._srvView !== token) return; // раздел уже закрыт
    const list = found();
    const per = size.value;
    const pages = Math.max(1, Math.ceil(list.length / per));
    page = Math.min(page, pages);
    const from = phone.matches ? 0 : (page - 1) * per;
    const rows = list.slice(from, page * per);
    $('[data-filters]').innerHTML = ACTIVE_FILTERS.map(([id, t, f]) => `<button type="button" class="ba-chip" data-filter="${id}" aria-pressed="${filter === id}">${t}<b>${all.filter(f).length}</b></button>`).join('');
    $('[data-head]').innerHTML = ACTIVE_COLS.map(([key, t]) => {
      const on = sort.key === key;
      return `<span role="columnheader"${on ? ` aria-sort="${sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-sort="${key}">${t}<i aria-hidden="true">${on ? (sort.dir > 0 ? '↑' : '↓') : ''}</i></button></span>`;
    }).join('');
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('[data-table]').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-pager]').hidden = !list.length;
    $('[data-count]').textContent = phone.matches ? `Показано ${rows.length} из ${list.length}` : `Прокси ${from + 1}–${from + rows.length} из ${list.length}`;
    const rest = Math.min(per, list.length - rows.length);
    const btn = (to, label, inner, cls) => `<button type="button" class="ba-page ${cls}" data-page="${to}" aria-label="${label}"${to < 1 || to > pages ? ' aria-disabled="true"' : ''}${cls === 'ba-page--num' && to === page ? ' aria-current="page"' : ''}>${inner}</button>`;
    const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
    $('[data-pages]').innerHTML = phone.matches
      ? rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : ''
      : pages === 1 ? '' : btn(page - 1, 'Предыдущая страница', icon('arrowLeft'), 'ba-page--arrow') + nums.map((n, i) => `${n - nums[i - 1] > 1 ? '<span class="ba-page" aria-hidden="true">…</span>' : ''}${btn(n, `Страница ${n}`, n, 'ba-page--num')}`).join('') + btn(page + 1, 'Следующая страница', icon('arrowRight'), 'ba-page--arrow');
  }
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    if (get('[data-filter]')) { filter = get('[data-filter]').dataset.filter; page = 1; render(); }
    if (get('[data-sort]')) {
      const key = get('[data-sort]').dataset.sort;
      sort = { key, dir: sort.key === key ? -sort.dir : 1 };
      page = 1; render();
      $(`[data-sort="${key}"]`)?.focus({ preventScroll: true });
    }
    const to = get('button[data-page]');
    if (to && !to.getAttribute('aria-disabled')) { page = Number(to.dataset.page); render(); if (!phone.matches) $('[data-table]').scrollIntoView({ block: 'nearest' }); }
    if (get('[data-reset]')) { filter = 'all'; query = $('[data-search]').value = ''; page = 1; render(); }
    const reset = get('[data-reset-status]')?.dataset.resetStatus;
    if (reset) {
      all.forEach((m) => { m[reset] = true; if (reset === 'net') m.checked = new Date(); });
      render();
      toast(reset === 'tech' ? 'Статусы тех. прокси сброшены' : 'Статусы интернета сброшены');
    }
    const plan = get('[data-copy-plan]')?.dataset.copyPlan;
    if (plan) navigator.clipboard?.writeText(plan).then(() => toast('Plan ID скопирован'), () => toast('Не удалось скопировать', 'error'));
  });
  $('[data-search]').addEventListener('input', (e) => { query = e.target.value; page = 1; render(); });
  phone.addEventListener('change', render);
  render();
}

/* ---------- Управление модемами ----------
   Логин модема (номер телефона) задаётся прямо в строке, «Рестарт» перезапускает модем.
   Сигнал, баланс и режим сети демонстрационные; перезапуск и сохранение логина — без сервера. */
const MANAGE_FILTERS = [
  ['all', 'Все', () => true],
  ['error', 'С ошибкой', (m) => !m.ok],
  ['nologin', 'Без логина', (m) => !m.login],
];
const signalText = (dbm) => (dbm == null ? '—' : `${dbm} дБм`);
const signalLevel = (dbm) => (dbm == null ? 0 : dbm >= -75 ? 3 : dbm >= -90 ? 2 : 1);

function manageOf(s) {
  return modemsOf(s).map((m) => {
    const k = (s.id * 11 + m.i * 7) % 23;
    const known = k % 5 !== 0;
    return {
      n: m.i + 1, op: m.op, city: m.city, ok: m.ok,
      ip: `10.${s.id % 200}.${Math.floor(m.i / 250)}.${(m.i % 250) + 2}`,
      out: known ? `203.0.113.${(s.id * 7 + m.i * 3) % 250 + 2}` : '',
      signal: known ? -60 - ((k * 7) % 45) : null,
      balance: known ? Math.round(((k * 37) % 900) / 10) : null,
      mode: known ? (k % 7 === 1 ? '3G' : '4G') : '',
      login: m.i % 6 === 0 ? `+372 5${String(100000 + ((s.id + m.i) * 7919) % 899999).slice(0, 6)}` : '',
      editing: false, restarting: false,
    };
  });
}

export function serverManage(root, { server: s }) {
  const token = {};
  root._srvView = token;
  const all = manageOf(s);
  let filter = 'all';
  let query = '';
  let page = 1;
  root.innerHTML = `<div class="srv-view srv-modems srv-man">
    <div class="srv-view__top">
      <a class="btn lk-btn2" href="#servers/view/${s.id}">${icon('arrowLeft')}<span>К серверу</span></a>
    </div>
    <section class="lk-card srv-view__card" aria-label="Управление модемами">
      <div class="srv-modems__bar">
        <div class="sv-chips" role="group" aria-label="Фильтр модемов" data-filters></div>
        <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="IP, оператор, город, логин" aria-label="Поиск модема" data-search /></label>
      </div>
      <div class="srv-man__table" role="table" aria-label="Модемы" data-table>
        <div class="srv-man__head" role="row">${['IP', 'Оператор', 'Исходящий IP', 'Город', 'Сигнал', 'Баланс', 'Статус', 'Логин', 'Режим сети', ''].map((t) => `<span role="columnheader">${t || '<span class="pf-sr">Действия</span>'}</span>`).join('')}</div>
        <div class="srv-man__body" role="rowgroup" data-rows></div>
      </div>
      <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div>
      <nav class="ba-pager" aria-label="Страницы списка модемов" data-pager><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav>
    </section>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const phone = matchMedia('(max-width: 767px)');
  const size = createPageSize(root, 'srv-manage', () => { page = 1; render(); });
  const none = '<span class="srv-act__none">—</span>';
  const found = () => {
    const q = query.trim().toLowerCase();
    const test = MANAGE_FILTERS.find((f) => f[0] === filter)[2];
    return all.filter((m) => test(m) && (!q || `${m.ip} ${m.out} ${m.op} ${m.city} ${m.login}`.toLowerCase().includes(q)));
  };
  const loginCell = (m) => m.editing
    ? `<form class="srv-man__login" data-login-form="${m.n}" novalidate><label class="pf-sr" for="srv-login-${m.n}">Телефон для логина модема ${m.n}</label><input class="input" id="srv-login-${m.n}" type="tel" inputmode="tel" autocomplete="off" placeholder="Телефон" value="${esc(m.login)}" aria-describedby="srv-login-err-${m.n}" /><button type="submit" class="btn btn--primary">Сохранить</button><button type="button" class="btn lk-btn2" data-login-cancel="${m.n}">Отмена</button><p class="field__error" id="srv-login-err-${m.n}"></p></form>`
    : `${m.login ? `<span class="srv-man__phone">${esc(m.login)}</span>` : ''}<button type="button" class="srv-man__link" data-login="${m.n}">${m.login ? 'Изменить' : 'Установить'}</button>`;
  const row = (m) => {
    const lvl = signalLevel(m.signal);
    return `<div class="srv-man__row${m.ok ? '' : ' is-error'}${m.editing ? ' is-editing' : ''}" role="row" data-n="${m.n}">
      <span class="srv-man__ip" role="cell"><b>${m.ip}</b><span class="srv-man__no">Модем ${m.n}</span></span>
      <span class="srv-man__op" role="cell">${esc(m.op)}</span>
      <span class="srv-man__out" role="cell"><span class="srv-view__xs">Исходящий IP </span>${m.out || none}</span>
      <span class="srv-man__city" role="cell">${esc(m.city)}</span>
      <span class="srv-man__sig is-l${lvl}" role="cell" title="${m.signal == null ? 'Нет данных' : ['', 'Слабый', 'Средний', 'Хороший'][lvl] + ' сигнал'}">${m.signal == null ? none : `<i aria-hidden="true"><b></b><b></b><b></b></i>${signalText(m.signal)}`}</span>
      <span class="srv-man__bal" role="cell"><span class="srv-view__xs">Баланс </span>${m.balance == null ? none : `${m.balance.toLocaleString('ru-RU')} €`}</span>
      <span class="srv-modems__state${m.ok ? '' : ' is-off'}" role="cell">${icon(m.ok ? 'checkCircle' : 'exclamation')}<span>${m.ok ? 'В сети' : 'Ошибка'}</span></span>
      <span class="srv-man__log" role="cell">${loginCell(m)}</span>
      <span class="srv-man__mode" role="cell"><span class="srv-view__xs">Режим сети </span>${m.mode || none}</span>
      <span class="srv-man__acts" role="cell"><button type="button" class="btn lk-btn2 srv-man__restart" data-restart="${m.n}"${m.restarting ? ' aria-disabled="true"' : ''}>${lkIcon('refresh')}<span>${m.restarting ? 'Перезапуск…' : 'Рестарт'}</span></button></span>
    </div>`;
  };
  function render() {
    if (root._srvView !== token) return; // раздел уже закрыт
    const list = found();
    const per = size.value;
    const pages = Math.max(1, Math.ceil(list.length / per));
    page = Math.min(page, pages);
    const from = phone.matches ? 0 : (page - 1) * per;
    const rows = list.slice(from, page * per);
    $('[data-filters]').innerHTML = MANAGE_FILTERS.map(([id, t, f]) => `<button type="button" class="ba-chip" data-filter="${id}" aria-pressed="${filter === id}">${t}<b>${all.filter(f).length}</b></button>`).join('');
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('[data-table]').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-pager]').hidden = !list.length;
    $('[data-count]').textContent = phone.matches ? `Показано ${rows.length} из ${list.length}` : `Модемы ${from + 1}–${from + rows.length} из ${list.length}`;
    const rest = Math.min(per, list.length - rows.length);
    const btn = (to, label, inner, cls) => `<button type="button" class="ba-page ${cls}" data-page="${to}" aria-label="${label}"${to < 1 || to > pages ? ' aria-disabled="true"' : ''}${cls === 'ba-page--num' && to === page ? ' aria-current="page"' : ''}>${inner}</button>`;
    const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
    $('[data-pages]').innerHTML = phone.matches
      ? rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : ''
      : pages === 1 ? '' : btn(page - 1, 'Предыдущая страница', icon('arrowLeft'), 'ba-page--arrow') + nums.map((n, i) => `${n - nums[i - 1] > 1 ? '<span class="ba-page" aria-hidden="true">…</span>' : ''}${btn(n, `Страница ${n}`, n, 'ba-page--num')}`).join('') + btn(page + 1, 'Следующая страница', icon('arrowRight'), 'ba-page--arrow');
  }
  const byN = (n) => all.find((m) => m.n === Number(n));
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    if (get('[data-filter]')) { filter = get('[data-filter]').dataset.filter; page = 1; render(); }
    const to = get('button[data-page]');
    if (to && !to.getAttribute('aria-disabled')) { page = Number(to.dataset.page); render(); if (!phone.matches) $('[data-table]').scrollIntoView({ block: 'nearest' }); }
    if (get('[data-reset]')) { filter = 'all'; query = $('[data-search]').value = ''; page = 1; render(); }
    if (get('[data-login]')) {
      const m = byN(get('[data-login]').dataset.login);
      all.forEach((x) => { x.editing = false; });
      m.editing = true; render();
      $(`#srv-login-${m.n}`)?.focus();
    }
    if (get('[data-login-cancel]')) {
      const m = byN(get('[data-login-cancel]').dataset.loginCancel);
      m.editing = false; render();
      $(`[data-login="${m.n}"]`)?.focus();
    }
    const r = get('[data-restart]');
    if (r && !r.getAttribute('aria-disabled')) {
      const m = byN(r.dataset.restart);
      m.restarting = true; render();
      toast(`Модем ${m.n} перезапускается`);
      setTimeout(() => { m.restarting = false; m.ok = true; if (root.isConnected) render(); toast(`Модем ${m.n} перезапущен`); }, 3000);
    }
  });
  root.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-login-form]');
    if (!f) return;
    e.preventDefault();
    const m = byN(f.dataset.loginForm);
    const input = f.querySelector('input');
    const digits = input.value.replace(/\D/g, '');
    const err = !digits ? 'Введите номер телефона' : digits.length < 10 || digits.length > 15 ? 'Номер: от 10 до 15 цифр' : '';
    input.setAttribute('aria-invalid', String(!!err));
    f.querySelector('.field__error').textContent = err;
    if (err) return input.focus();
    m.login = `+${digits}`; m.editing = false; render();
    toast(`Логин модема ${m.n} сохранён`);
    $(`[data-login="${m.n}"]`)?.focus();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !e.target.closest('[data-login-form]')) return;
    const m = byN(e.target.closest('[data-login-form]').dataset.loginForm);
    m.editing = false; render(); $(`[data-login="${m.n}"]`)?.focus();
  });
  $('[data-search]').addEventListener('input', (e) => { query = e.target.value; page = 1; render(); });
  phone.addEventListener('change', render);
  render();
}

/* ---------- Uptime ----------
   Доступность локаций сервера и события недоступности IP. Значения демонстрационные:
   у сервера без ошибок все локации 100 % и событий нет, как на скриншоте старой админки. */
export function serverUptime(root, { server: s }) {
  root._srvView = null;
  const { locs } = places(s);
  const cities = [...new Set(locs.map(([, city]) => city))];
  const modems = modemsOf(s);
  const events = s.errors ? Array.from({ length: s.errors * 3 }, (_, k) => {
    const m = modems[(k * 7 + s.id) % modems.length];
    return { at: new Date(Date.now() - (k * 5 + 1) * 36e5 - k * 41e4), ip: `203.0.113.${(s.id * 7 + m.i * 3) % 250 + 2}`, city: m.city, op: m.op };
  }) : [];
  const up = cities.map((city) => {
    const n = events.filter((e) => e.city === city).length;
    return { city, country: COUNTRY[city] || ['', ''], value: Math.max(0, 100 - n * 0.0417) };
  });
  const pct = (v) => `${v.toLocaleString('ru-RU', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} %`;
  root.innerHTML = `<div class="srv-view srv-up">
    <div class="srv-view__top"><a class="btn lk-btn2" href="#servers/view/${s.id}">${icon('arrowLeft')}<span>К серверу</span></a></div>
    <section class="lk-card srv-view__card" aria-labelledby="srv-up-loc">
      <h2 class="lk-card__title" id="srv-up-loc">Uptime локаций</h2>
      <ul class="srv-up__list">${up.map((u) => `<li class="srv-up__row${u.value < 99.5 ? ' is-low' : ''}">
        <span class="srv-up__city"><span class="flag" style="background:${u.country[1]}" aria-hidden="true"></span><span>${esc(u.city)}<small>${esc(u.country[0])}</small></span></span>
        <span class="srv-up__bar" aria-hidden="true"><i style="width:${u.value}%"></i></span>
        <b class="srv-up__val">${pct(u.value)}</b></li>`).join('')}</ul>
    </section>
    <section class="lk-card srv-view__card" aria-labelledby="srv-up-ev">
      <div class="srv-up__head"><h2 class="lk-card__title" id="srv-up-ev">События недоступности IP</h2>${events.length ? `<span class="srv-up__count">${events.length}</span>` : ''}</div>
      ${events.length ? `<div class="srv-up__table" role="table" aria-labelledby="srv-up-ev">
        <div class="srv-up__thead" role="row">${['Время', 'Сервер', 'IP', 'Город', 'Оператор'].map((t) => `<span role="columnheader">${t}</span>`).join('')}</div>
        ${events.map((e) => `<div class="srv-up__ev" role="row"><span role="cell">${stamp(e.at)}</span><span role="cell"><span class="srv-view__xs">Сервер </span>${esc(s.name)}</span><span role="cell"><span class="srv-view__xs">IP </span>${e.ip}</span><span role="cell">${esc(e.city)}</span><span role="cell">${esc(e.op)}</span></div>`).join('')}
      </div>` : `<div class="srv-up__empty">${icon('checkCircle')}<p>Недоступности IP не&nbsp;было</p></div>`}
    </section>
  </div>`;
}
