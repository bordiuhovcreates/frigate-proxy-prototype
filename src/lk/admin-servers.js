import { icon } from '../icons.js';
import { toast } from './shell.js';
import { serverForm } from './admin-server-form.js';
import { serverCron } from './admin-server-cron.js';
import { serverView, serverModems, serverActive, serverManage, serverUptime } from './admin-server-view.js';
import { serverSales } from './admin-server-sales.js';

/* ---------- Вымышленные серверы. Адреса — из учебных диапазонов, настоящие в репозиторий не кладём ----------
   [ID, имя, партнёр (0 — свой), IP, прокси, ошибки, скрыт, IP исключён] */
const RAW = [
  [0, 'makeadsafe', 'makeadsafe VirtualServer', 101, 10],
  [64, 'srv_1499', 0, 235, 213], [67, 'srv_1732', 0, 125, 174], [70, 'srv_1462-srv_1170', 0, 136, 188], [73, 'srv_1088', 0, 137, 159],
  [102, 'partner_18_srv1', 9072, 40, 36], [108, 'partner_23', 10640, 51, 19], [114, 'partner_18_srv2', 9072, 40, 32], [153, 'leopard77+avito', 0, 69, 75],
  [166, 'partner_20_srv2', 10415, 24, 0, 4], [179, 'srv_1561_POF_Windows', 0, 111, 118], [183, 'partner_48_BLR', 5291, 42, 25], [187, 'srv_1139+avito', 0, 188, 145],
  [190, 'partner_18_srv3', 9072, 61, 58, 0, 0, 1], [191, 'partner_18_srv4', 9072, 41, 38, 0, 0, 1], [193, 'partner_49_KZ_VPN', 8392867, 11, 9], [195, 'partner_18_srv5', 9072, 40, 11, 0, 1], [200, 'partner_51_srv1_parent_UA', 8393485, 61, 7],
  [229, 'partner_61_srv1', 8408801, 25, 25], [232, 'partner_16_srv3', 5984, 80, 37, 0, 1, 1], [242, 'leopard122+avito', 0, 539, 725], [245, 'partner_66_srv1', 5984, 62, 53, 0, 1, 1],
  [265, 'partner_71', 5224, 30, 30, 0, 1, 1], [270, 'partner_72_srv1_GE', 8415226, 4, 0, 0, 0, 1], [272, 'partner_73_srv1', 8416754, 48, 21], [247, 'partner_18_srv9', 9072, 25, 23], [248, 'partner_18_srv10', 9072, 28, 26], [254, 'partner_18_srv11', 9072, 40, 34], [255, 'partner_18_srv12', 9072, 40, 16],
  [256, 'partner_18_srv13', 9072, 39, 36, 0, 0, 1], [260, 'partner_70_srv1', 8415681, 31, 20, 0, 1, 1], [261, 'partner_66_srv2', 5984, 16, 16, 0, 0, 1], [266, 'partner_71_srv2', 5224, 30, 30, 0, 1, 1],
  [268, 'partner_71_srv3', 5224, 30, 30, 0, 1, 1], [269, 'partner_71_srv4', 5224, 30, 30, 0, 1, 1], [271, 'partner_18_srv14', 9072, 26, 6, 0, 0, 1], [273, 'partner_71_srv5', 5224, 30, 30, 0, 1, 1],
];
const NETS = ['192.0.2', '198.51.100', '203.0.113'];
let list = RAW.map(([id, name, partner, ips, proxies, errors = 0, hidden = 0, excluded = 0]) => ({
  id, name, partner, ips, proxies, errors, hidden: !!hidden, excluded: !!excluded, mobile: !!partner,
  addr: id ? `${NETS[id % 3]}.${(id * 7) % 250 + 2}` : '0.0.0.0',
}));

// Живой список для выбора сервера в журналах; скрытые тоже доступны для поиска.
export const serverOptions = () => list.map(({ id, name }) => ({ id, name })).sort((a, b) => a.id - b.id);
export const notificationServers = () => list.filter((s) => typeof s.partner === 'number' && s.partner > 0).map(({ id, name, partner }) => ({ id, name, partner })).sort((a, b) => a.id - b.id);

const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>');
const CRON = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>');
const DEL = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
const COPY = icon('copy');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const online = (s) => !s.errors;

const FILTERS = [
  ['all', '<span class="sv-long">Любой статус</span><span class="sv-short">Все</span>', () => true],
  ['online', 'Online', online],
  ['offline', 'Offline', (s) => !online(s)],
  ['hidden', 'Скрытые', (s) => s.hidden],
  ['errors', 'С ошибками', (s) => s.errors > 0],
];
// Тип сервера: серый буллет — серверный, синий — мобильный
const KINDS = [
  ['all', 'Все', '', () => true],
  ['server', 'Серверные', 'Серверный', (s) => !s.mobile],
  ['mobile', 'Мобильные', 'Мобильный', (s) => s.mobile],
];
const dot = () => ''; // цветные точки убраны: тип пишем словом
const COLS = [['id', 'ID'], ['name', 'Сервер'], [null, 'IP-адрес'], ['partner', 'Партнёр'], ['ips', 'IP'], ['proxies', 'Прокси'], ['errors', 'Статус'], [null, 'Скрыть'], [null, 'Искл. IP'], [null, 'Действия']];
let filter = 'all';
let kind = 'all';
let query = '';
let sort = { key: 'errors', dir: -1 }; // сначала проблемные

export function mountServers(root) {
  root.innerHTML = `<div data-list>
    <div class="sv-top">
      <div class="sv-kinds" role="group" aria-label="Тип серверов" data-kinds></div>
      <div class="sv-add"><button type="button" class="btn btn--primary" data-add><i class="btn-plus" aria-hidden="true"></i><span><span class="sv-xs">Добавить </span>сервер</span></button><button type="button" class="btn lk-btn2" data-add="mobile"><i class="btn-plus" aria-hidden="true"></i><span>Мобильный<span class="sv-xs"> сервер</span></span></button></div>
    </div>
    <dl class="sv-sum" data-sum></dl>
    <section class="lk-card sv-card" aria-label="Список серверов">
      <div class="sv-bar">
        <div class="sv-chips" role="group" aria-label="Фильтр серверов" data-filters></div>
        <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Имя, IP, ID, партнёр" aria-label="Поиск сервера" data-search /></label>
      </div>
      <table class="sv-table"><thead><tr data-head></tr></thead><tbody data-rows></tbody></table>
      <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div>
    </section>
    </div>
    <div data-page hidden></div>
    <dialog class="ba-dialog px-dialog sv-dialog" data-dialog aria-labelledby="sv-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');

  const ofKind = () => list.filter(KINDS.find((k) => k[0] === kind)[3]);
  const found = () => {
    const q = query.trim().toLowerCase();
    const test = FILTERS.find((f) => f[0] === filter)[2];
    return ofKind()
      .filter((s) => test(s) && (!q || `${s.id} ${s.name} ${s.addr} ${s.partner || ''}`.toLowerCase().includes(q)))
      .sort((a, b) => (['name', 'partner'].includes(sort.key) ? String(a[sort.key] || '').localeCompare(String(b[sort.key] || ''), 'ru', { numeric: true }) : a[sort.key] - b[sort.key]) * sort.dir || a.id - b.id);
  };
  const toggle = (s, key, label) => `<button type="button" class="sv-sw" role="switch" aria-checked="${s[key]}" aria-label="${label}: ${esc(s.name)}" data-toggle="${key}"></button>`;
  const act = (kind, ic, label, s) => `<button type="button" class="sv-act${kind === 'del' ? ' is-del' : ''}" data-act="${kind}" title="${label}" aria-label="${label}: ${esc(s.name)}">${ic}<span>${label}</span></button>`;
  // Строка: на ПК — таблица, на телефоне те же ячейки складываются в компактную карточку (см. admin.css)
  const row = (s) => {
    const on = online(s);
    const type = s.mobile ? 'мобильный' : 'серверный';
    return `<tr data-id="${s.id}"${on ? '' : ' class="is-off"'}>
      <td class="sv-id" data-label="ID">${s.id}</td>
      <td class="sv-name"><a href="#servers/view/${s.id}" title="Открыть сервер ${esc(s.name)}, ${type}"><span>${esc(s.name)}</span></a><small class="sv-type">${type}</small></td>
      <td class="sv-addr" data-id="ID ${s.id}"><button type="button" class="sv-copy" data-copy="${esc(s.addr)}" title="Скопировать IP" aria-label="Скопировать IP ${esc(s.addr)}">${esc(s.addr)}${COPY}</button></td>
      <td class="sv-partner" data-label="Партнёр">${s.partner ? `<a class="sv-link" href="#clients" title="${esc(s.partner)}">${esc(s.partner)}</a>` : '<span class="sv-none" title="Свой сервер, без партнёра">—</span>'}</td>
      <td class="sv-ips" data-label="IP">${num(s.ips)}</td>
      <td class="sv-prx" data-label="Прокси">${num(s.proxies)}</td>
      <td class="sv-state"><span class="sv-status${on ? '' : ' is-off'}">${on ? 'Online' : 'Offline'}</span>${s.errors ? `<small>Ошибок: ${s.errors}</small>` : ''}</td>
      <td class="sv-hide" data-label="Скрыть">${toggle(s, 'hidden', 'Скрыть сервер')}</td>
      <td class="sv-excl" data-label="Искл. IP">${toggle(s, 'excluded', 'Исключить IP')}</td>
      <td class="sv-acts"><div>${act('edit', EDIT, 'Изменить', s)}${act('cron', CRON, 'Крон', s)}${act('del', DEL, 'Удалить', s)}</div></td>
    </tr>`;
  };

  function summary() {
    const of = ofKind();
    const total = (k) => num(of.reduce((a, s) => a + s[k], 0));
    $('[data-kinds]').innerHTML = KINDS.map(([id, t, , f]) => `<button type="button" class="ba-chip" data-kind="${id}" aria-pressed="${kind === id}">${id === 'all' ? '' : dot(id)}${t}<b>${list.filter(f).length}</b></button>`).join('');
    const off = of.filter((s) => !online(s)).length;
    $('[data-sum]').innerHTML = [['Серверов', of.length], ['Offline', off, off ? 'is-bad' : ''], ['IP всего', total('ips')], ['Прокси<span class="sv-long"> всего</span>', total('proxies')]]
      .map(([t, v, c = '']) => `<div class="${c}"><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    $('[data-filters]').innerHTML = FILTERS.map(([id, t, f]) => `<button type="button" class="ba-chip" data-filter-id="${id}" aria-pressed="${filter === id}">${t}<b>${of.filter(f).length}</b></button>`).join('');
  }
  function render() {
    const rows = found();
    summary();
    $('[data-head]').innerHTML = COLS.map(([key, t]) => {
      if (!key) return `<th scope="col">${t}</th>`;
      const on = sort.key === key;
      return `<th scope="col"${on ? ` aria-sort="${sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-sort="${key}">${t}<i aria-hidden="true">${on ? (sort.dir > 0 ? '↑' : '↓') : ''}</i></button></th>`;
    }).join('');
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('.sv-table').hidden = !rows.length;
    $('[data-empty]').hidden = !!rows.length;
  }

  const head = (title) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="sv-d-title">${title}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  function openDelete(s) {
    dialog.innerHTML = `<form class="px-form" data-delete="${s.id}">${head('Удалить сервер?')}<p class="sv-warn">${esc(s.name)}, ${esc(s.addr)}. Прокси на нём: ${num(s.proxies)}. Вернуть сервер будет нельзя.</p>
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close autofocus>Отмена</button><button type="submit" class="btn btn--primary sv-danger">Удалить</button></footer></form>`;
    dialog.showModal();
  }

  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    list = list.filter((s) => s.id !== Number(e.target.dataset.delete));
    dialog.close();
    render();
    toast('Сервер удалён');
  });

  // #servers — список, #servers/new, #servers/new-mobile и #servers/edit/ID[/partner] — страница сервера
  function route() {
    const [, mode, id, focus] = location.hash.split('/');
    $('[data-page]')._srvView = null; // разделы сервера перестают перерисовываться после ухода
    const server = mode === 'edit' || mode === 'cron' || mode === 'view' || mode === 'modems' || mode === 'active' || mode === 'manage' || mode === 'uptime' || mode === 'sales' ? list.find((s) => s.id === Number(id)) : null;
    const open = !!server || mode === 'new' || mode === 'new-mobile';
    $('[data-list]').hidden = open;
    $('[data-page]').hidden = !open;
    if (!open) {
      $('[data-page]').innerHTML = '';
      render();
      return;
    }
    if (mode === 'view') {
      serverView($('[data-page]'), { server });
      document.querySelector('[data-admin-title]').textContent = `Сервер ${server.name}`;
      scrollTo(0, 0);
      return;
    }
    if (mode === 'sales') {
      serverSales($('[data-page]'), { server });
      document.querySelector('[data-admin-title]').textContent = `Партнёрские продажи — ${server.name}`;
      scrollTo(0, 0);
      return;
    }
    if (mode === 'uptime') {
      serverUptime($('[data-page]'), { server });
      document.querySelector('[data-admin-title]').textContent = `Uptime — ${server.name}`;
      scrollTo(0, 0);
      return;
    }
    if (mode === 'manage') {
      serverManage($('[data-page]'), { server });
      document.querySelector('[data-admin-title]').textContent = `Управление модемами — ${server.name}`;
      scrollTo(0, 0);
      return;
    }
    if (mode === 'active') {
      serverActive($('[data-page]'), { server });
      document.querySelector('[data-admin-title]').textContent = `Активные прокси — ${server.name}`;
      scrollTo(0, 0);
      return;
    }
    if (mode === 'modems') {
      serverModems($('[data-page]'), { server });
      document.querySelector('[data-admin-title]').textContent = `Модемы — ${server.name}`;
      scrollTo(0, 0);
      return;
    }
    if (mode === 'cron') {
      serverCron($('[data-page]'), { server, onSave() { location.hash = '#servers'; toast('Сохранено'); } });
      document.querySelector('[data-admin-title]').textContent = `Cron ротации — ${server.name}`;
      scrollTo(0, 0);
      return;
    }
    serverForm($('[data-page]'), {
      server,
      mobile: mode === 'new-mobile',
      focus,
      onSave(data) {
        if (server) Object.assign(server, data);
        else list.push({ id: Math.max(0, ...list.map((s) => s.id)) + 1, ips: 0, proxies: 0, errors: 0, excluded: false, ...data });
        location.hash = '#servers';
        toast(server ? 'Сохранено' : 'Сервер добавлен');
      },
    });
    document.querySelector('[data-admin-title]').textContent = server ? server.name : mode === 'new-mobile' ? 'Новый мобильный сервер' : 'Новый сервер';
    scrollTo(0, 0);
  }

  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    const s = list.find((x) => x.id === Number(get('tr[data-id]')?.dataset.id));
    const add = get('[data-add]');
    if (add) location.hash = add.dataset.add === 'mobile' ? '#servers/new-mobile' : '#servers/new';
    if (e.target === dialog || get('[data-close]')) dialog.close();
    if (get('[data-filter-id]')) {
      filter = get('[data-filter-id]').dataset.filterId;
      render();
    }
    if (get('[data-kind]')) {
      kind = get('[data-kind]').dataset.kind;
      render();
    }
    if (get('[data-reset]')) {
      filter = kind = 'all';
      query = $('[data-search]').value = '';
      render();
    }
    if (get('[data-sort]')) {
      const key = get('[data-sort]').dataset.sort;
      sort = { key, dir: sort.key === key ? -sort.dir : ['name', 'partner', 'id'].includes(key) ? 1 : -1 };
      render();
    }
    if (get('[data-copy]')) {
      navigator.clipboard?.writeText(get('[data-copy]').dataset.copy).then(() => toast('IP скопирован'), () => toast('Не удалось скопировать', 'error'));
    }
    const sw = get('[data-toggle]');
    if (sw) {
      const key = sw.dataset.toggle;
      s[key] = !s[key];
      sw.setAttribute('aria-checked', s[key]); // строку не перерисовываем: она не должна убегать из-под курсора
      summary();
      toast(key === 'hidden' ? (s[key] ? 'Сервер скрыт' : 'Сервер снова виден') : s[key] ? 'IP исключён' : 'IP возвращён');
    }
    const what = get('[data-act]')?.dataset.act;
    if (what === 'edit') location.hash = `#servers/edit/${s.id}`;
    if (what === 'del') openDelete(s);
    if (what === 'cron') location.hash = `#servers/cron/${s.id}`;
  });
  $('[data-search]').addEventListener('input', (e) => {
    query = e.target.value;
    render();
  });
  return route;
}
