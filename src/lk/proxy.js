import { createPageSize } from './list-page-size.js';
import data from '../data.json';
import { icon, hydrateIcons } from '../icons.js';
import { mountShell, toast, lkIcon, openMenu, qr as drawQr, BALANCE } from './shell.js';
import { rentalRemaining } from './rental-remaining.js';
import { needsRenewal } from './proxy-renewal.js';
import { buildDemoProxies, DEMO_PROXY_TIME } from './proxy-demo-data.js';
import { normalizeProxyQuery, proxySearchText } from './proxy-search.js';
import './proxy-access.css';
import './proxy-inline.css';
import './proxy-orders.css';

mountShell('proxy');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rub = (n) => `${new Intl.NumberFormat('ru-RU').format(n)} ₽`;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// Этих иконок в общем наборе нет
const COPY = icon('copy');
const DOWNLOAD = lkIcon('download');
const LOCK = lkIcon('lock');

/* ---------- Вымышленные прокси. ?state=empty — пусто, ?state=few — три штуки ---------- */
const NOW = DEMO_PROXY_TIME;
const DAY = 864e5;
const TYPES = Object.fromEntries(data.types.map((t) => [t.id, t]));
const state = new URLSearchParams(location.search).get('state');
const ALL = buildDemoProxies();
const items = (state === 'empty' ? [] : state === 'few' ? [0, 1, 4].map((i) => ALL[i]) : ALL).filter((p) => p && +p.until > Date.now());
const byId = (id) => items.find((p) => p.id === Number(id));
const selected = new Set();
const openOrders = new Set(); // раскрытые заказы с несколькими прокси
let type = 'all';
let query = new URLSearchParams(location.search).get('order') || ''; // ссылка из «Заказов»: ?order=номер
let quick = 'all';

const date = (d) => d.toLocaleDateString('ru-RU');
const time = (d) => d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
// Плитка, фильтр и красный срок используют одно правило ручного продления.
const soon = (p) => needsRenewal(p);
const autoText = (n) => (n ? `На ${n === 1 ? '1 день' : `${n} дней`}` : 'Выключено');
const rotate = (p) => `https://example.com/rotate/${p.id}`;
const line = (p, scheme) => `${scheme}://${p.login}:${p.pass}@${p.host}:${p.port}`;

async function copy(text, done = 'Скопировано') {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast('Не удалось скопировать', 'error');
  }
}
function save(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- Список ---------- */
const phone = matchMedia('(max-width: 767px)');
const wrap = $('.px-wrap');
const detail = $('[data-detail]');
const pager = $('[data-pager]');
let page = 1;
let size = 25;
const pageSize = createPageSize(document.querySelector('#lk-main'), 'proxy', () => { size = pageSize.value; page = 1; renderList(); wrap.scrollTop = 0; });
size = pageSize.value;

$('[data-types]').innerHTML = [['all', 'Все'], ['mobile', 'Мобильные'], ['server', 'Серверные']]
  .map(([id, t]) => `<button type="button" class="ba-chip" data-type="${id}">${t}</button>`)
  .join('');
$('[data-bulk]').innerHTML = [
  ['renew', 'Продлить', lkIcon('clock')],
  ['auto', 'Автопродление', lkIcon('refresh')],
  ['allow', 'Авторизация по IP', LOCK],
  ['download', 'Скачать', DOWNLOAD],
]
  .map(([id, t, ic], i) => `<button type="button" class="btn ${i ? 'lk-btn2' : 'btn--primary'}" data-do="${id}">${ic}<span>${t}</span></button>`)
  .join('');

const inQuick = { all: () => true, soon, auto: (p) => p.auto > 0 };
$('[data-tiles]').innerHTML = [['all', 'Активные', 'proxy'], ['soon', 'Нужно продлить', 'clock'], ['auto', 'С автопродлением', 'refresh']]
  .map(([id, t, i]) => `<button type="button" class="px-tile" data-quick="${id}"><span class="px-tile__ic">${lkIcon(i)}</span><span class="px-tile__t">${t}</span><b></b></button>`)
  .join('');

function found() {
  const q = normalizeProxyQuery(query);
  return items.filter(
    (p) =>
      inQuick[quick](p) &&
      (type === 'all' || (type === 'mobile') === p.mobile) &&
      (!q || proxySearchText(p, TYPES[p.type].name).includes(q))
  );
}
function fit() {
  wrap.style.setProperty('--row', '6rem');
  return pageSize.value;
}
function slots(cur, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (cur <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (cur >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, cur - 1, cur, cur + 1, 0, all];
}
const check = (p) =>
  `<label class="px-check pf-consent"><input type="checkbox" data-sel="${p.id}" aria-label="Выбрать ${p.host}:${p.port}, заказ ${p.order}"${selected.has(p.id) ? ' checked' : ''} /><span class="pf-consent__box">${icon('check')}</span></label>`;
function row(p, child = false, n = 0, of = 0) {
  const remaining = rentalRemaining(p.until);
  const deadline = remaining.days <= 1 ? 'urgent' : remaining.days <= 3 ? 'near' : 'safe';
  const expanded = current?.id === p.id;
  const kind = child ? p.geo : TYPES[p.type].name;
  return `<tr data-proxy-row="${p.id}" class="${selected.has(p.id) ? 'is-sel' : ''}${expanded ? ' is-expanded' : ''}${child ? ' is-child' : ''}"><td class="c-check">${check(p)}</td>
    <td class="c-addr"><a class="px-open" href="#${p.id}" aria-label="Настроить ${esc(p.host)}:${p.port} из заказа ${p.order}">${child ? `${n} из ${of}` : `<span class="px-order-prefix">Заказ </span>№${p.order}`}</a></td>
    <td class="c-proxy" title="${esc(kind)}"><div class="px-proxy-type">${esc(kind)}</div></td>
    <td class="c-connection"><div class="px-connection-main"><div class="px-endpoint-address" title="${esc(p.host)}:${p.port}"><span class="px-endpoint-host">${esc(p.host)}</span><span class="px-endpoint-port">:${p.port}</span></div><button type="button" class="px-copy-access" data-copy-row="${p.id}" aria-label="Скопировать доступы для ${esc(p.host)}:${p.port}" title="Скопировать доступы — адрес:порт:логин:пароль">${COPY}<span>Скопировать доступы</span></button></div></td>
    <td class="c-term"><div class="c-date is-${deadline}" title="Действует до ${date(p.until)}, ${time(p.until)}">${remaining.text}</div></td>
    <td class="c-note"><button type="button" class="px-memo${p.comment ? '' : ' is-empty'}" data-row-comment="${p.id}" aria-label="${p.comment ? 'Изменить комментарий' : 'Добавить комментарий'} к прокси ${p.id}" title="${p.comment ? esc(p.comment) : 'Добавить комментарий'}">${p.comment ? esc(p.comment) : phone.matches ? 'Добавить комментарий' : 'Добавить'}</button></td>
    <td class="c-more"><button type="button" class="px-ic px-expand" id="px-expand-${p.id}" data-expand-row="${p.id}" aria-expanded="${expanded}"${expanded ? ` aria-controls="px-settings-${p.id}"` : ''} aria-label="${expanded ? 'Свернуть' : 'Развернуть'} настройки заказа ${p.order}, порт ${p.port}" title="${expanded ? 'Свернуть' : 'Развернуть'} настройки">${icon('chevron')}</button></td></tr>`;
}
const groupsOf = (list) => {
  const map = new Map();
  list.forEach((p) => (map.has(p.order) ? map.get(p.order).push(p) : map.set(p.order, [p])));
  return [...map].map(([order, proxies]) => ({ order, proxies }));
};
const orderTotal = (order) => items.filter((p) => p.order === order).length;
function orderRow(g) {
  const first = g.proxies[0];
  const open = openOrders.has(g.order);
  const remaining = rentalRemaining(first.until);
  const deadline = remaining.days <= 1 ? 'urgent' : remaining.days <= 3 ? 'near' : 'safe';
  const total = orderTotal(g.order);
  const label = g.proxies.length === total ? `${g.proxies.length} прокси` : `${g.proxies.length} из ${total} прокси`;
  const name = `заказ ${g.order}, ${label}`;
  return `<tr data-proxy-row="o${g.order}" data-order-row="${g.order}" class="is-order${open ? ' is-expanded' : ''}"><td class="c-check"><label class="px-check pf-consent"><input type="checkbox" data-sel-order="${g.order}" aria-label="Выбрать все прокси: ${name}" /><span class="pf-consent__box">${icon('check')}</span></label></td>
    <td class="c-addr"><a class="px-open" href="#" data-expand-order="${g.order}" aria-label="${open ? 'Свернуть' : 'Развернуть'} ${name}"><span class="px-order-prefix">Заказ </span>№${g.order}</a></td>
    <td class="c-proxy" title="${esc(TYPES[first.type].name)}"><div class="px-proxy-type">${esc(TYPES[first.type].name)}</div></td>
    <td class="c-connection"><div class="px-connection-main"><div class="px-endpoint-address"><span class="px-endpoint-host">${label}</span></div><button type="button" class="px-copy-access" data-copy-order="${g.order}" aria-label="Скопировать доступы всех прокси: ${name}" title="Скопировать доступы всех прокси заказа — по строке на прокси">${COPY}<span>Скопировать доступы</span></button></div></td>
    <td class="c-term"><div class="c-date is-${deadline}" title="Действует до ${date(first.until)}, ${time(first.until)}">${remaining.text}</div></td>
    <td class="c-note"></td>
    <td class="c-more"><button type="button" class="px-ic px-expand" id="px-expand-o${g.order}" data-expand-order="${g.order}" aria-expanded="${open}" aria-label="${open ? 'Свернуть' : 'Развернуть'} ${name}" title="${open ? 'Свернуть' : 'Показать все прокси заказа'}">${icon('chevron')}</button></td></tr>`;
}
function renderSel() {
  // Выбранное не теряется при смене страницы; недоступное фильтру тоже остаётся выбранным
  const list = found();
  const n = selected.size;
  $('.px-bar').classList.toggle('is-sel', n > 0);
  document.body.classList.toggle('has-sel', n > 0 && !$('[data-list]').hidden);
  $$('[data-do]', $('[data-bulk]')).forEach((b) => b.setAttribute('aria-disabled', String(!n)));
  $('.px-count [data-clear]').classList.toggle('is-hidden', !n);
  const on = list.filter((p) => selected.has(p.id)).length;
  $('[data-sel-count]').textContent = n ? `Выбрано ${n}${n > on ? ` · вне фильтра: ${n - on}` : ''}` : `Найдено ${list.length}`;
  const orders = groupsOf(list);
  $$('[data-sel-order]').forEach((b) => {
    const g = orders.find((o) => String(o.order) === b.dataset.selOrder);
    const k = g ? g.proxies.filter((p) => selected.has(p.id)).length : 0;
    b.checked = !!g && k === g.proxies.length;
    b.indeterminate = k > 0 && !b.checked;
    b.closest('tr').classList.toggle('is-sel', b.checked);
  });
  $$('[data-all]').forEach((b) => {
    b.setAttribute('aria-label', `Выбрать все найденные прокси: ${list.length}`);
    b.checked = list.length > 0 && on === list.length;
    b.indeterminate = on > 0 && on < list.length;
  });
}
function renderList() {
  // Закончившаяся аренда остаётся в истории заказов, а не в активных прокси.
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (+items[i].until <= Date.now()) { selected.delete(items[i].id); items.splice(i, 1); }
  }
  if ($('[data-list]').hidden) return;
  const list = found();
  $('.px-tbl').hidden = !list.length;
  $('.px-all').hidden = !list.length;
  $('.px-bar').hidden = !items.length;
  $('[data-tiles]').hidden = !items.length;
  $$('[data-quick]').forEach((b) => {
    const count = items.filter(inQuick[b.dataset.quick]).length;
    b.setAttribute('aria-pressed', String(b.dataset.quick === quick));
    b.classList.toggle('is-warning', b.dataset.quick === 'soon' && count > 0);
    $('b', b).textContent = count;
  });
  $('[data-empty]').hidden = !!list.length;
  $('[data-empty] p').textContent = !items.length ? 'У вас пока нет прокси' : quick === 'soon' && type === 'all' && !query.trim() ? 'Сейчас нет прокси, которые нужно продлить' : 'Ничего не нашлось';
  $('[data-empty] a').hidden = !!items.length;
  $('[data-empty] button').hidden = !items.length;
  $('[data-renew-hint]').hidden = quick !== 'soon' || !items.length;
  $$('[data-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === type)));
  const groups = groupsOf(list);
  const first = (page - 1) * size;
  if (list.length) size = fit();
  const all = Math.max(1, Math.ceil(groups.length / size));
  page = Math.min(all, Math.floor(first / size) + 1);
  // Телефон: «Показать ещё» дописывает заказы снизу, уже показанные остаются
  const from = phone.matches ? 0 : (page - 1) * size;
  const shownGroups = groups.slice(from, page * size);
  const rows = shownGroups.flatMap((g) => (g.proxies.length > 1 && !openOrders.has(g.order) ? [] : g.proxies));
  const listScroll = wrap.scrollTop;
  detail.remove();
  $('[data-rows]').innerHTML = shownGroups
    .map((g) => (g.proxies.length === 1 ? row(g.proxies[0]) : orderRow(g) + (openOrders.has(g.order) ? g.proxies.map((p, i) => row(p, true, i + 1, g.proxies.length)).join('') : '')))
    .join('');
  attachDetail(rows);
  wrap.scrollTop = listScroll;
  pager.classList.toggle('is-off', all === 1);
  pager.hidden = !list.length;
  $('[data-count]').textContent = list.length ? phone.matches ? `Показано заказов: ${shownGroups.length} из ${groups.length}` : `Заказы ${from + 1}–${from + shownGroups.length} из ${groups.length}` : '';
  const arrow = (key, to, label, ic) =>
    `<button type="button" class="ba-page ba-page--arrow" data-key="${key}" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
  const focus = document.activeElement?.closest?.('[data-pager]') && document.activeElement.dataset.key;
  const rest = Math.min(size, groups.length - shownGroups.length);
  $('[data-pages]').innerHTML = phone.matches
    ? rest
      ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-key="more" data-page="${page + 1}">Показать ещё ${rest}</button>`
      : ''
    : arrow('prev', page - 1, 'Предыдущая страница', 'arrowLeft') +
    slots(page, all)
      .map((n) =>
        n
          ? `<button type="button" class="ba-page ba-page--num" data-key="${n}" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`
          : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>'
      )
      .join('') +
    arrow('next', page + 1, 'Следующая страница', 'arrowRight');
  if (focus) $(`[data-key="${focus}"]`, pager)?.focus({ preventScroll: true });
  renderSel();
}
pager.addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (!b || b.getAttribute('aria-disabled') || Number(b.dataset.page) === page) return;
  page = Number(b.dataset.page);
  renderList();
  if (!phone.matches) wrap.scrollTop = 0;
});
$('[data-search]').value = query;
$('[data-search]').addEventListener('input', (e) => {
  query = e.target.value;
  page = 1;
  renderList();
});

/* ---------- Карточка прокси ---------- */
let current = null;
let shown = false;
const PRINTS = ['Android', 'iOS', 'macOS', 'Windows 10', 'Windows 11'];
const pfRow = (label, value, act) =>
  `<div class="pf-row"><p class="pf-row__label">${label}</p><p class="pf-row__value">${value}</p>${act || ''}</div>`;
const act = (id, label) => `<button type="button" class="pf-act btn lk-btn2" data-one="${id}">${label}</button>`;
const ic = (id, label, i) => `<button type="button" class="px-ic" data-one="${id}" aria-label="${label}" title="${label}">${i}</button>`;
const btn = (id, label) => `<button type="button" class="btn lk-btn2" data-one="${id}">${id.startsWith('copy-') ? `${icon('copy')}<span>${label}</span>` : label}</button>`;

function activity(p) {
  const max = Math.max(...p.bytes, 1);
  const total = p.bytes.reduce((a, b) => a + b, 0);
  const day = (i) => new Date(+NOW - (29 - i) * DAY).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
  return `<section class="lk-card px-act"><div class="px-act__head"><h2 class="lk-card__title">Активность за 30 дней</h2><p>${(total / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} ГБ</p></div>
    <div class="px-bars" role="img" aria-label="Трафик по дням, больше всего ${max} МБ">${p.bytes.map((b, i) => `<span title="${day(i)}: ${b} МБ"><i style="height:${Math.max(2, (b / max) * 100)}%"></i></span>`).join('')}</div>
    <div class="px-act__axis"><span>${day(0)}</span><span>Максимум ${max} МБ в день</span><span>${day(29)}</span></div></section>`;
}
function renderDetail() {
  const p = current;
  if (!p) return;
  const focus = document.activeElement?.dataset?.one;
  const m = p.mobile;
  const typed = $('#px-int')?.dataset.id === String(p.id) ? $('#px-int').value : p.interval; // набранное не теряем при обновлении
  detail.dataset.proxy = String(p.id);
  detail.innerHTML = `
    <div class="px-inline-head">
      <p>ID прокси ${p.id} · ${esc(p.geo)}</p>
    </div>
    <div class="px-grid">
      <section class="lk-card px-conn"><div class="px-card-head"><h2 class="lk-card__title">Подключение</h2>
        <div class="px-head-btns"><button type="button" class="btn lk-btn2" data-one="copy-http" aria-label="Копировать HTTP(S)">${icon('copy')}<span>HTTP(S)</span></button><button type="button" class="btn lk-btn2" data-one="copy-socks" aria-label="Копировать SOCKS5">${icon('copy')}<span>SOCKS5</span></button></div></div>
        <div class="pf-rows">
          ${pfRow('Адрес и порт', `<span>${p.host}:${p.port}</span>`, ic('copy-addr', 'Скопировать адрес и порт', COPY))}
          ${p.host !== p.ip ? pfRow('Текущий IP', esc(p.ip), ic('copy-ip', 'Скопировать текущий IP', COPY)) : ''}
          ${pfRow('Логин', p.login, ic('copy-login', 'Скопировать логин', COPY))}
          ${pfRow('Пароль', shown ? p.pass : '••••••••', `<span class="px-ics">${ic('eye', shown ? 'Скрыть пароль' : 'Показать пароль', icon(shown ? 'eyeOff' : 'eye'))}${ic('copy-pass', 'Скопировать пароль', COPY)}</span>`)}
          ${pfRow('Проверка', p.status === 'wait' ? 'Проверяем…' : p.status ? `<span class="px-ok">Работает, IP ${p.ip}</span>` : 'Не проверяли', act('check', 'Проверить'))}
        </div>
      </section>
      <section class="lk-card px-set"><h2 class="lk-card__title">Настройки</h2>
        <div class="pf-rows">
          ${pfRow('Действует до', `<span class="${soon(p) ? 'is-soon' : ''}">${date(p.until)}, ${time(p.until)}</span>`, act('renew-row', 'Продлить'))}
          ${pfRow('Автопродление', autoText(p.auto), act('auto', p.auto ? 'Изменить' : 'Включить'))}
          ${m ? `${pfRow('Отпечаток', p.print, `<button type="button" class="pf-act btn lk-btn2" data-one="print" aria-haspopup="dialog" aria-label="Изменить отпечаток устройства">Изменить</button>`)}` : ''}
          ${pfRow('Авторизация по&nbsp;IP', p.allow.length ? (p.allow.length === 1 ? p.allow[0] : `${p.allow.length} ${p.allow.length < 5 ? 'адреса' : 'адресов'}`) : 'Не настроена', act('allow', p.allow.length ? 'Изменить' : 'Настроить'))}
          ${pfRow('Комментарий', p.comment ? `<span class="px-comment">${esc(p.comment)}</span>` : 'Нет', act('comment', p.comment ? 'Изменить' : 'Добавить'))}
        </div>
      </section>
      ${m ? `<div class="px-side"><section class="lk-card px-rot"><h2 class="lk-card__title">Смена IP</h2>
        <p class="lk-text" id="px-int-hint">По&nbsp;таймеру от&nbsp;1 до&nbsp;59&nbsp;минут, 0&nbsp;— выключено</p>
        <form class="px-int" data-int novalidate><label><span class="pf-sr">Интервал смены IP в минутах</span><input class="input" id="px-int" data-id="${p.id}" inputmode="numeric" maxlength="2" autocomplete="off" value="${typed}" aria-describedby="px-int-hint" /><i aria-hidden="true">мин</i></label>${btn('interval', 'Сохранить')}</form>
        <div class="px-btns">${btn('rotate', 'Сменить сейчас')}${btn('copy-rotate', 'Ссылка смены IP')}</div></section>
      <section class="lk-card px-vpn"><div class="px-act__head"><h2 class="lk-card__title">VPN (VLESS)</h2><p class="px-ok">Готов</p></div>
        <p class="lk-text">Этот прокси как&nbsp;VPN для&nbsp;телефона и&nbsp;компьютера</p>
        <div class="px-btns"><button type="button" class="btn lk-btn2" data-one="qr" aria-label="Показать QR-код">QR-код</button><button type="button" class="btn lk-btn2" data-one="copy-vpn" aria-label="Копировать ссылку VPN">${icon('copy')}<span>Ссылка</span></button><button type="button" class="btn lk-btn2" data-one="vpn" aria-label="Скачать конфиг VPN">Конфиг</button></div></section></div>` : ''}
      ${activity(p)}
    </div>`;
  detail.querySelectorAll('.lk-card__title').forEach(title => {
    const heading = document.createElement('h3');
    heading.className = title.className; heading.textContent = title.textContent; title.replaceWith(heading);
  });
  $('.px-grid').classList.toggle('is-server', !m);
  if (focus) $(`[data-one="${focus}"]`)?.focus({ preventScroll: true });
}
function attachDetail(rows) {
  if (!current || !rows.some(p => p.id === current.id)) {
    if (current) {
      current = null; shown = false;
      history.replaceState(null, '', location.pathname + location.search);
    }
    detail.hidden = true; detail.replaceChildren(); delete detail.dataset.proxy;
    $('#lk-main').append(detail);
    document.title = 'Мои прокси — Frigate Proxy';
    return;
  }
  const tr = document.createElement('tr'); tr.className = 'px-expansion';
  const cell = document.createElement('td'); cell.colSpan = 7;
  tr.append(cell); cell.append(detail);
  $(`[data-proxy-row="${current.id}"]`).after(tr);
  detail.hidden = false;
  detail.classList.add('px-inline-detail'); detail.id = `px-settings-${current.id}`;
  detail.setAttribute('role', 'region'); detail.setAttribute('aria-labelledby', `px-expand-${current.id}`);
  if (detail.dataset.proxy !== String(current.id)) renderDetail();
}
function route(options = {}) {
  const p = byId(location.hash.slice(1));
  if (p !== current) shown = false;
  current = p || null;
  if (dialog.open) dialog.close();
  if (p) {
    if (!found().some(item => item.id === p.id)) {
      type = quick = 'all'; query = $('[data-search]').value = '';
    }
    if (!openOrders.has(p.order)) openOrders.clear();
    openOrders.add(p.order);
    const index = groupsOf(found()).findIndex(g => g.order === p.order);
    if (!phone.matches || index >= page * size) page = Math.floor(index / size) + 1;
  }
  renderList();
  if (p && options.scroll !== false) $(`[data-proxy-row="${p.id}"]`)?.scrollIntoView({ block: 'start', behavior: 'instant' });
}
function toggleDetail(id) {
  const close = current?.id === Number(id);
  const before = $(`[data-proxy-row="${id}"]`)?.getBoundingClientRect().top;
  history.pushState(null, '', location.pathname + location.search + (close ? '' : `#${id}`));
  route({ scroll: false });
  const row = $(`[data-proxy-row="${id}"]`);
  if (row && before !== undefined) {
    const shift = row.getBoundingClientRect().top - before;
    if (phone.matches) scrollBy({ top: shift, behavior: 'instant' });
    else wrap.scrollTop += shift;
  }
  if (!close && row && !phone.matches) { // раскрытая строка поднимается к верху экрана: настройки видны целиком
    const head = wrap.querySelector('thead')?.offsetHeight || 0;
    scrollBy({ top: row.getBoundingClientRect().top - head - 16, behavior: 'instant' });
  }
  if (close) row?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  if (close) $(`#px-expand-${id}`)?.focus({ preventScroll: true });
}
function toggleOrder(order) {
  order = Number(order);
  const before = $(`[data-order-row="${order}"]`)?.getBoundingClientRect().top;
  if (openOrders.has(order)) openOrders.delete(order);
  else { openOrders.clear(); openOrders.add(order); } // открыт один заказ: новый сворачивает прежний
  renderList(); // если внутри был раскрыт прокси, attachDetail сам закроет его карточку
  const row = $(`[data-order-row="${order}"]`);
  if (row && before !== undefined) {
    const shift = row.getBoundingClientRect().top - before;
    if (phone.matches) scrollBy({ top: shift, behavior: 'instant' });
    else wrap.scrollTop += shift;
  }
  $(`#px-expand-o${order}`)?.focus({ preventScroll: true });
}
const vless = (p) => `vless://demo-${p.id}@${p.host}:443?type=tcp&security=reality#Frigate-${p.id}`;
const ONE = {
  'copy-addr': (p) => copy(`${p.host}:${p.port}`),
  'copy-ip': (p) => copy(p.ip),
  'copy-login': (p) => copy(p.login),
  'copy-pass': (p) => copy(p.pass),
  'copy-http': (p) => copy(line(p, 'http'), 'Прокси HTTP(S) скопирован'),
  'copy-socks': (p) => copy(line(p, 'socks5'), 'Прокси SOCKS5 скопирован'),
  'copy-rotate': (p) => copy(rotate(p), 'Ссылка для смены IP скопирована'),
  'copy-vpn': (p) => copy(vless(p), 'Ссылка VPN скопирована'),
  vpn: (p) => save(`frigate-${p.id}.txt`, vless(p)),
  eye: () => {
    shown = !shown;
    renderDetail();
  },
  check: (p) => {
    if (p.status === 'wait') return;
    p.status = 'wait';
    renderDetail();
    setTimeout(() => {
      p.status = 'ok';
      if (current === p) renderDetail();
    }, 900);
  },
  rotate: (p) => {
    const a = p.ip.split('.');
    a[3] = String((Number(a[3]) + 37) % 250 + 1);
    p.ip = a.join('.');
    renderDetail();
    toast(`Новый IP: ${p.ip}`);
  },
  renew: (p) => open('renew', [p]),
  interval: (p) => {
    const el = $('#px-int');
    if (!/^[0-5]?[0-9]$/.test(el.value.trim())) {
      el.setAttribute('aria-invalid', 'true');
      el.focus();
      return toast('Введите от 0 до 59 минут', 'warn');
    }
    p.interval = Number(el.value);
    renderDetail();
    toast(p.interval ? `IP будет меняться каждые ${p.interval} мин` : 'Автоматическая смена IP выключена');
  },
  'renew-row': (p) => open('renew', [p]),
  auto: (p) => open('auto', [p]),
  allow: (p) => open('allow', [p]),
  comment: (p) => open('comment', [p]),
  qr: (p) => open('qr', [p]),
  print: (p) =>
    openMenu($('[data-one="print"]'), 'Отпечаток устройства', PRINTS, p.print, (v) => {
      p.print = v;
      renderDetail();
      $('[data-one="print"]').focus({ preventScroll: true });
      toast(`Отпечаток: ${v}`);
    }, { fit: false }),
};

/* ---------- Окна ---------- */
const dialog = $('[data-dialog]');
let target = [];
let kind = '';
let bulk = false;
const radios = (name, list, value) =>
  `<div class="px-opts">${list.map(([v, t, sub]) => `<label class="ba-method"><input type="radio" name="${name}" value="${v}"${String(v) === String(value) ? ' checked' : ''} /><span>${t}${sub ? `<small>${sub}</small>` : ''}</span></label>`).join('')}</div>`;
const field = (id, label, control, hint = '') =>
  `<div class="pf-field"><label for="${id}">${label}</label>${control}<p class="field__error" id="${id}-err">${hint}</p></div>`;
const price = (p, period) => {
  const base = data.prices[p.type][period];
  return base ? Math.round(base * (data.countries[0].priceFactor || 1)) : null;
};
const val = (name) => $(`[name="${name}"]:checked`, dialog)?.value;
const periods = () => data.periods.filter((x) => target.every((p) => price(p, x.id)));
const sumFor = (id) => target.reduce((s, p) => s + price(p, id), 0);

const FORMATS = ['host:port:login:pass', 'login:pass@host:port', 'host:port:login:pass|url', 'login:pass@host:port@url'];
function exported() {
  const f = val('format') === 'custom' ? $('#px-custom', dialog).value : val('format');
  const ip = $('[data-use-ip]', dialog).checked;
  return target
    .map((p) => {
      const v = { host: ip ? p.ip : p.host, port: p.port, login: p.login, pass: p.pass, url: p.mobile ? rotate(p) : '' };
      const body = f.replace(/host|port|login|pass|url/g, (k) => v[k]).replace(/[|@]$/, '');
      return val('prefix') + body;
    })
    .join('\n');
}
function ips(text) {
  const list = [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
  const bad = list.find((x) => !/^(\d{1,3}\.){3}\d{1,3}$/.test(x) || x.split('.').some((n) => n > 255));
  return { list, error: bad ? `Проверьте адрес ${bad}` : list.length > 20 ? `Можно до 20 адресов, сейчас ${list.length}` : '' };
}
const qr = (p) => drawQr(p.id, 'QR-код VPN');

const one = () => target[0];
const same = (f) => (target.every((p) => f(p) === f(one())) ? f(one()) : undefined);
const DLG = {
  renew: {
    title: 'Продление', ok: 'Продлить',
    body: () => {
      const list = periods();
      const def = list.some((x) => x.id === data.defaultPeriod) ? data.defaultPeriod : list[0].id;
      return radios('period', list.map((x) => [x.id, x.label, rub(sumFor(x.id))]), def) + '<dl class="ba-total px-total"><div><dt>На счёте</dt><dd>' + rub(BALANCE) + '</dd></div><div class="ba-total__main"><dt>К оплате</dt><dd data-total></dd></div></dl>';
    },
    update: () => {
      const s = sumFor(val('period'));
      $('[data-total]', dialog).textContent = rub(s);
      $('[data-ok]', dialog).textContent = s > BALANCE ? `Пополнить на ${rub(s - BALANCE)}` : `Продлить за ${rub(s)}`;
    },
    done: () => {
      const x = data.periods.find((y) => y.id === val('period'));
      if (sumFor(x.id) > BALANCE) {
        location.href = './balance.html#topup';
        return false;
      }
      target.forEach((p) => {
        p.until = new Date(+p.until + (x.days ? x.days * DAY : 4 * 36e5));
        p.rentalDays = x.days || 1 / 6;
      });
      items.sort((a, b) => a.until - b.until || b.id - a.id);
      return `Продлено на ${x.label}`;
    },
  },
  auto: {
    title: 'Автопродление', ok: 'Сохранить',
    body: () => radios('auto', [[1, '1 день'], [7, '7 дней'], [30, '30 дней'], [0, 'Выключить']], same((p) => p.auto) ?? 30) + '<p class="lk-text px-hint">Деньги за новый срок спишутся с баланса.</p>',
    done: () => {
      target.forEach((p) => (p.auto = Number(val('auto'))));
      return Number(val('auto')) ? 'Автопродление включено' : 'Автопродление выключено';
    },
  },
  allow: {
    title: 'Авторизация по IP', ok: 'Сохранить',
    body: () => field('px-ips', 'До 20 IP через запятую', `<textarea class="input px-area" id="px-ips" inputmode="decimal" placeholder="198.51.100.10, 198.51.100.11" aria-describedby="px-ips-err">${(same((p) => p.allow.join(', ')) ?? '')}</textarea>`),
    done: () => {
      const r = ips($('#px-ips').value);
      if (r.error) return fail('px-ips', r.error);
      target.forEach((p) => (p.allow = r.list));
      return r.list.length ? 'Адреса сохранены' : 'Авторизация по IP выключена';
    },
  },
  comment: {
    title: 'Комментарий', ok: 'Сохранить',
    body: () => field('px-com', 'Видите только вы', `<textarea class="input px-area px-comment-area" id="px-com" rows="5" maxlength="60" autocomplete="off">${esc(one().comment)}</textarea>`),
    done: () => {
      one().comment = $('#px-com').value.trim();
      return 'Комментарий сохранён';
    },
  },
  qr: { title: 'QR-код VPN', ok: 'Скопировать ссылку', body: () => qr(one()) + '<p class="lk-text px-hint px-hint--c">Отсканируйте код в приложении с поддержкой VLESS.</p>', done: () => (ONE['copy-vpn'](one()), false) },
  download: {
    title: 'Скачать прокси', ok: 'Скачать .txt', extra: 'Скопировать',
    body: () =>
      `<fieldset class="ba-set"><legend>Префикс</legend><div class="px-opts px-opts--3">${radios('prefix', [['', 'Нет'], ['http://', 'http://'], ['socks5://', 'socks5://']], '')}</div></fieldset>` +
      `<fieldset class="ba-set"><legend>Формат</legend>${radios('format', [...FORMATS.map((f) => [f, f]), ['custom', 'Свой формат']], FORMATS[0])}<input class="input px-custom" id="px-custom" value="host:port" aria-label="Свой формат: host, port, login, pass, url" autocomplete="off" spellcheck="false" /></fieldset>` +
      `<label class="pf-consent px-useip"><input type="checkbox" data-use-ip /><span class="pf-consent__box">${icon('check')}</span><span>IP вместо домена. Домен надёжнее: он не меняется при переезде сервера.</span></label>`,
    update: () => {
      const on = val('format') === 'custom';
      $('#px-custom', dialog).classList.toggle('is-on', on);
      $('#px-custom', dialog).disabled = !on;
      if (on && document.activeElement?.name === 'format') $('#px-custom', dialog).focus();
    },
    done: () => {
      save('frigate-proxy.txt', exported());
      return 'Файл скачан';
    },
  },
};
function fail(id, text) {
  const el = $(`#${id}`);
  el.setAttribute('aria-invalid', 'true');
  $(`#${id}-err`).textContent = text;
  el.focus();
  return false;
}
function open(k, list, group = false) {
  kind = k;
  bulk = group;
  target = list;
  const d = DLG[k];
  dialog.innerHTML = `<form class="px-form" novalidate><header class="ba-form__head"><div><h2 class="lk-card__title" id="px-d-title">${d.title}</h2><p class="px-form__sub">${list.length === 1 ? `ID прокси ${list[0].id}` : `Выбрано прокси: ${list.length}`}</p></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header><div class="px-form__body">${d.body()}</div><footer class="px-form__foot">${d.extra ? `<button type="button" class="btn lk-btn2" data-extra>${d.extra}</button>` : ''}<button type="submit" class="btn btn--primary" data-ok>${d.ok}</button></footer></form>`;
  dialog.dataset.kind = k;
  dialog.showModal();
  // Фокус на заголовок, а не на крестик: иначе вокруг него сразу появляется кольцо
  if (document.activeElement?.matches('.icon-btn')) {
    const title = dialog.querySelector('h2');
    title.tabIndex = -1;
    title.focus();
  }
  d.update?.();
  $('.px-form__body :is(textarea, input:checked, input:not([type="radio"]))', dialog)?.focus({ preventScroll: true });
}
dialog.addEventListener('change', () => DLG[kind].update?.());
dialog.addEventListener('input', (e) => {
  if (e.target.getAttribute('aria-invalid') !== 'true') return;
  e.target.removeAttribute('aria-invalid');
  $(`#${e.target.id}-err`).textContent = '';
});
dialog.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = DLG[kind].done();
  if (!text) return;
  dialog.close();
  if (bulk) selected.clear();
  renderList();
  if (current) renderDetail();
  toast(text);
});
// Закрытое окно не должно оставить сообщение внутри себя
dialog.addEventListener('close', () => document.body.append($('[data-lk-toast]')));

document.addEventListener('change', (e) => {
  const so = e.target.dataset?.selOrder;
  if (so) {
    groupsOf(found()).find((g) => String(g.order) === so)?.proxies.forEach((p) => (e.target.checked ? selected.add(p.id) : selected.delete(p.id)));
    renderList();
    $(`[data-sel-order="${so}"]`)?.focus({ preventScroll: true });
    return;
  }
  const s = e.target.dataset?.sel;
  if (s) {
    if (e.target.checked) selected.add(Number(s));
    else selected.delete(Number(s));
    e.target.closest('tr').classList.toggle('is-sel', e.target.checked);
    renderSel();
  }
  if (e.target.matches('[data-all]')) {
    found().forEach((p) => (e.target.checked ? selected.add(p.id) : selected.delete(p.id)));
    renderList();
  }
});
document.addEventListener('click', (e) => {
  const t = e.target;
  const get = (a) => t.closest(`[data-${a}]`);
  const orderLink = t.closest('.px-open');
  if (get('expand-order')) {
    e.preventDefault();
    toggleOrder(get('expand-order').dataset.expandOrder);
    return;
  }
  if (get('copy-order')) {
    const ps = items.filter((p) => String(p.order) === get('copy-order').dataset.copyOrder);
    copy(ps.map((p) => `${p.host}:${p.port}:${p.login}:${p.pass}`).join('\n'), `Доступы скопированы: ${ps.length} прокси`);
    return;
  }
  if (get('expand-row') || (orderLink && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey)) {
    e.preventDefault();
    const id = get('expand-row')?.dataset.expandRow || orderLink.hash.slice(1);
    if (id) toggleDetail(id);
    return;
  }
  if (get('type')) {
    type = get('type').dataset.type;
    page = 1;
    renderList();
  }
  if (get('quick')) {
    quick = get('quick').dataset.quick;
    page = 1;
    renderList();
  }
  if (get('renew-row')) open('renew', [byId(get('renew-row').dataset.renewRow)]);
  if (get('row-comment')) open('comment', [byId(get('row-comment').dataset.rowComment)]);
  if (get('copy-row')) {
    const p = byId(get('copy-row').dataset.copyRow);
    copy(`${p.host}:${p.port}:${p.login}:${p.pass}`, 'Прокси с логином и паролем скопирован');
  }
  if (get('clear')) {
    selected.clear();
    renderList();
  }
  if (get('reset')) {
    type = quick = 'all';
    page = 1;
    query = $('[data-search]').value = '';
    renderList();
  }
  if (get('do') && !selected.size) {
    toast('Сначала отметьте прокси галочкой', 'warn');
    wrap.classList.add('is-hint');
    setTimeout(() => wrap.classList.remove('is-hint'), 1600);
  } else if (get('do')) open(get('do').dataset.do, items.filter((p) => selected.has(p.id)), true);
  if (get('one')) ONE[get('one').dataset.one](current);
  if (t === dialog || (t.closest('.px-dialog') && get('close'))) dialog.close();
  if (get('extra')) copy(exported(), 'Список скопирован');
});
document.addEventListener('submit', (e) => {
  if (!e.target.matches('[data-int]')) return;
  e.preventDefault();
  ONE.interval(current);
});
addEventListener('hashchange', route);
hydrateIcons();
if (query) found().forEach((p) => openOrders.add(p.order)); // ссылка из «Заказов»: сразу показываем прокси этого заказа
route();
new ResizeObserver(() => !$('[data-list]').hidden && found().length && fit() !== size && renderList()).observe(wrap);
phone.addEventListener('change', () => current ? route({ scroll: false }) : renderList());
