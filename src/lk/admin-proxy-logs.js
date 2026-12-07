import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast } from './shell.js';
import { serverOptions } from './admin-servers.js';
import { LIST as CLIENTS } from './admin-clients.js';
import { PROXY_CODES, PROXY_LOG_DAY, createProxyLogs, proxyLogDomain, filterProxyLogs } from './admin-proxy-logs-data.js';

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => n.toLocaleString('ru-RU');
const date = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: 'UTC' });
const time = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: 'UTC', hour12: false });
const bytes = (n) => n >= 1048576 ? `${(n / 1048576).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} МБ` : n >= 1024 ? `${(n / 1024).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} КБ` : `${n} Б`;
const codeName = (code) => PROXY_CODES.find((c) => c.code === code)?.label || 'Неизвестный код';
const badge = (code) => `<span class="l3-code${code === 0 ? ' is-ok' : ' is-error'}">${code === 0 ? '0 · OK' : code}</span>`;

export function mountProxyLogs(root) {
  const pageSize = createPageSize(root, 'proxy-logs', () => { page = 1; render(); });
  const logs = createProxyLogs(serverOptions(), CLIENTS);
  const phone = matchMedia('(max-width: 767px)');
  const defaults = () => ({ q: '', from: PROXY_LOG_DAY - 7 * DAY, to: PROXY_LOG_DAY, serverId: null, domain: '', code: null, onlyErrors: false });
  let draft = defaults(), applied = defaults(), matches = [], searched = false, page = 1;
  let pickerKind = '', pickerItems = [], pickerTrigger = null;
  const guideGroup = (group) => {
    const codes = PROXY_CODES.filter((c) => c.group === group);
    return `<section><h3>${group}<small>${codes.length} ${codes.length === 2 || codes.length === 3 || codes.length === 4 ? 'кода' : 'кодов'}</small></h3><ul>${codes.map((c) => `<li><button type="button" data-l3-code="${c.code}" aria-label="Найти записи с кодом ${c.code}: ${esc(c.label)}"><b>${c.code}</b><span>${esc(c.label)}</span></button></li>`).join('')}</ul></section>`;
  };
  const pick = (kind, label, value) => `<div class="op-field"><span id="l3-${kind}-label">${label}</span><button class="op-select l3-pick" type="button" data-l3-pick="${kind}" aria-labelledby="l3-${kind}-label l3-${kind}-value" aria-haspopup="dialog" aria-expanded="false"><span id="l3-${kind}-value">${value}</span>${icon('chevron')}</button></div>`;
  root.innerHTML = `<div class="l3">
    <section class="lk-card l3-filters" aria-label="Поиск по журналам 3proxy">
      <form class="l3-form" data-l3-form novalidate>
        <label class="op-field l3-client-field"><span>Клиент или IP</span><input class="input" type="search" name="q" maxlength="200" placeholder="Email, логин, IP клиента или прокси" autocomplete="off" /></label>
        <label class="op-field"><span>С</span><input class="input" name="from" type="date" value="${iso(draft.from)}" max="${iso(PROXY_LOG_DAY)}" aria-label="Начало периода" aria-describedby="l3-error" required /></label>
        <label class="op-field"><span>По</span><input class="input" name="to" type="date" value="${iso(draft.to)}" max="${iso(PROXY_LOG_DAY)}" aria-label="Конец периода" aria-describedby="l3-error" required /></label>
        ${pick('server', 'Сервер', 'Все серверы')}
        <label class="op-field"><span>Домен назначения</span><input class="input" name="domain" type="text" maxlength="253" placeholder="Например: example.com" autocomplete="off" spellcheck="false" aria-describedby="l3-error" /></label>
        <div class="l3-code-field">${pick('code', 'Код ошибки', 'Любой код')}</div>
        <label class="l3-check"><input type="checkbox" name="onlyErrors" /><span class="pf-consent__box" aria-hidden="true">${icon('check')}</span><span>Только ошибки</span></label>
        <p class="l3-error" id="l3-error" role="alert"></p>
        <div class="l3-form-foot"><p>Для поиска посещений укажите домен и период. Email или логин можно оставить пустым.</p><div class="l3-form-actions"><button class="btn lk-btn2" type="button" data-l3-reset>Сбросить</button><button class="btn btn--primary" type="submit">Найти</button></div></div>
      </form>
      <p class="l3-time-note">Новые журналы FP1/FP2/FP3 — время в UTC. Старые записи сохраняют время источника. Данные появляются после доставки и индексации журналов.</p>
    </section>
    <section class="lk-card l3-results" aria-label="Результаты поиска по журналам">
      <header class="l3-result-head"><div><h2>Записи журнала <span data-l3-found></span></h2><p data-l3-context></p></div><span class="l3-zone">UTC · новые журналы</span></header>
      <div class="l3-table" data-l3-table hidden><div class="l3-columns" aria-hidden="true"><span>Время · UTC</span><span>Сервер</span><span>Клиент</span><span>Прокси</span><span>Назначение</span><span>Результат</span><span>Действия</span></div><ul class="l3-rows" data-l3-rows></ul></div>
      <div class="l3-empty" data-l3-empty><span aria-hidden="true">${icon('search')}</span><h3 data-l3-empty-title>Найдите записи журнала</h3><p data-l3-empty-text>Задайте период и нужные фильтры, затем нажмите «Найти».</p><button type="button" class="btn lk-btn2" data-l3-reset hidden>Сбросить фильтры</button></div>
      <nav class="ba-pager" data-l3-pager aria-label="Страницы журнала" hidden></nav>
    </section>
    <details class="lk-card l3-guide"><summary><span>Коды ошибок 3proxy<small>Справочник частых кодов</small></span>${icon('chevron')}</summary><div class="l3-guide-grid">${['Доступ и лимиты', 'Сеть и соединение', 'SOCKS5', 'HTTP proxy'].map(guideGroup).join('')}</div></details>
  </div><dialog class="ba-dialog ba-dialog--full l3-picker" data-l3-picker aria-labelledby="l3-picker-title"></dialog><dialog class="ba-dialog px-dialog sv-dialog l3-detail" data-l3-detail aria-labelledby="l3-detail-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const form = $('[data-l3-form]'), picker = $('[data-l3-picker]'), detail = $('[data-l3-detail]');
  const perPage = () => pageSize.value;
  const getServer = (id) => serverOptions().find((s) => s.id === id);
  const updatePicks = () => {
    $('#l3-server-value').textContent = draft.serverId === null ? 'Все серверы' : `#${draft.serverId} · ${getServer(draft.serverId)?.name || 'Сервер удалён'}`;
    $('#l3-code-value').textContent = draft.code === null ? 'Любой код' : `${draft.code} · ${codeName(draft.code)}`;
    form.elements.onlyErrors.checked = draft.onlyErrors;
    root.querySelectorAll('[data-l3-code]').forEach((button) => button.setAttribute('aria-pressed', String(+button.dataset.l3Code === draft.code)));
  };

  function drawPicker() {
    const q = picker.querySelector('[data-l3-picker-search]').value.trim().toLowerCase();
    const current = pickerKind === 'server' ? draft.serverId : draft.code;
    const items = pickerItems.filter((o) => `${o.value ?? ''} ${o.name}`.toLowerCase().includes(q));
    picker.querySelector('[data-l3-options]').innerHTML = items.map((o) => `<li><button type="button" role="option" aria-selected="${o.value === current}" data-l3-option="${o.value ?? 'all'}"><b class="l3-option-code">${o.value === null ? '—' : `${pickerKind === 'server' ? '#' : ''}${o.value}`}</b><span>${esc(o.name)}</span>${o.value === current ? icon('checkCircle') : '<i></i>'}</button></li>`).join('');
    const count = items.filter((item) => item.value !== null).length;
    picker.querySelector('[data-l3-picker-count]').textContent = q ? (items.length ? `Найдено: ${count}` : 'Ничего не найдено. Измените запрос.') : `${pickerKind === 'server' ? 'Серверов' : 'Кодов'}: ${count}`;
  }
  function openPicker(kind, trigger) {
    pickerKind = kind;
    pickerTrigger = trigger;
    pickerItems = kind === 'server' ? [{ value: null, name: 'Все серверы' }, ...serverOptions().map((s) => ({ value: s.id, name: s.name }))] : [{ value: null, name: 'Любой код' }, ...PROXY_CODES.map((c) => ({ value: c.code, name: c.label }))];
    picker.innerHTML = `<header class="l3-picker-head"><h2 id="l3-picker-title">${kind === 'server' ? 'Выбор сервера' : 'Код ошибки'}</h2><button class="icon-btn icon-btn--plain" type="button" data-l3-picker-close aria-label="Закрыть">${icon('close')}</button></header><div class="l3-picker-search"><label class="op-search">${icon('search')}<input type="search" data-l3-picker-search aria-label="${kind === 'server' ? 'Поиск по ID или имени сервера' : 'Поиск по коду или описанию'}" placeholder="${kind === 'server' ? 'ID или имя сервера' : 'Код или описание'}" autocomplete="off" aria-controls="l3-options" /></label></div><div class="l3-picker-body"><ul id="l3-options" class="l3-options" data-l3-options role="listbox" aria-label="${kind === 'server' ? 'Серверы' : 'Коды ошибок'}"></ul></div><p class="l3-picker-count" data-l3-picker-count role="status"></p>`;
    drawPicker();
    picker.classList.remove('is-above');
    picker.style.setProperty('--l3-space', `${innerHeight - 24}px`);
    picker.style.setProperty('--l3-width', `${trigger.getBoundingClientRect().width}px`);
    trigger.setAttribute('aria-expanded', 'true');
    const scrollY = window.scrollY;
    const previousGutter = document.documentElement.style.scrollbarGutter;
    if (!document.querySelector('dialog[open]')) document.documentElement.style.scrollbarGutter = 'stable';
    picker.addEventListener('close', () => {
      document.documentElement.style.scrollbarGutter = previousGutter;
      window.scrollTo({ top: scrollY, behavior: 'instant' });
    }, { once: true });
    picker.showModal();
    window.scrollTo({ top: scrollY, behavior: 'instant' });
    positionPicker();
    picker.querySelector('input').focus({ preventScroll: true });
  }
  function positionPicker() {
    if (!picker.open || !pickerTrigger) return;
    if (phone.matches) {
      picker.style.setProperty('--l3-vtop', `${window.visualViewport?.offsetTop || 0}px`);
      picker.style.setProperty('--l3-vheight', `${window.visualViewport?.height || innerHeight}px`);
      return;
    }
    const r = pickerTrigger.getBoundingClientRect();
    const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    const edge = 12 * scale, gap = 6 * scale;
    const viewport = document.documentElement.clientWidth;
    picker.style.setProperty('--l3-width', `${Math.min(r.width, viewport - edge * 2)}px`);
    picker.style.setProperty('--l3-space', `${innerHeight - edge * 2}px`);
    const belowSpace = Math.max(0, innerHeight - r.bottom - gap - edge);
    const aboveSpace = Math.max(0, r.top - gap - edge);
    const above = picker.offsetHeight > belowSpace && aboveSpace > belowSpace;
    picker.classList.toggle('is-above', above);
    picker.style.setProperty('--l3-space', `${above ? aboveSpace : belowSpace}px`);
    picker.style.setProperty('--l3-bottom', `${innerHeight - r.top + gap}px`);
    picker.style.setProperty('--l3-left', `${Math.max(edge, Math.min(r.left, viewport - picker.offsetWidth - edge))}px`);
    picker.style.setProperty('--l3-top', `${r.bottom + gap}px`);
  }
  picker.addEventListener('input', (e) => { if (e.target.matches('[data-l3-picker-search]')) drawPicker(); });
  picker.addEventListener('click', (e) => {
    if (e.target === picker || e.target.closest('[data-l3-picker-close]')) return picker.close();
    const button = e.target.closest('[data-l3-option]');
    if (!button) return;
    const value = button.dataset.l3Option === 'all' ? null : Number(button.dataset.l3Option);
    if (pickerKind === 'server') draft.serverId = value;
    else { draft.code = value; if (value === 0) draft.onlyErrors = false; }
    updatePicks();
    picker.close();
  });
  picker.addEventListener('keydown', (e) => {
    const all = [...picker.querySelectorAll('[data-l3-option]')];
    if (!all.length) return;
    const i = all.indexOf(document.activeElement);
    if (i < 0 && e.key !== 'ArrowDown') return;
    const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i + all.length - 1) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all[to].focus({ preventScroll: true });
    all[to].scrollIntoView({ block: 'nearest' });
  });
  picker.addEventListener('close', () => { pickerTrigger?.setAttribute('aria-expanded', 'false'); pickerTrigger?.focus({ preventScroll: true }); });

  const cell = (label, html, cls = '') => `<span class="l3-cell ${cls}" data-label="${label}">${html}</span>`;
  function render() {
    const count = matches.length, per = perPage(), pages = Math.max(1, Math.ceil(count / per));
    page = Math.min(page, pages);
    const first = phone.matches ? 0 : (page - 1) * per, end = Math.min(page * per, count);
    $('[data-l3-found]').textContent = searched ? `Найдено: ${num(count)}` : '';
    $('[data-l3-context]').textContent = searched ? [`${date(applied.from)} — ${date(applied.to)}`, applied.domain || 'Все домены', applied.serverId === null ? 'Все серверы' : `Сервер #${applied.serverId}`, applied.code === null ? '' : `Код ${applied.code}`, applied.onlyErrors ? 'Только ошибки' : ''].filter(Boolean).join(' · ') : '';
    $('[data-l3-table]').hidden = !count;
    $('[data-l3-empty]').hidden = !!count;
    $('[data-l3-empty-title]').textContent = searched ? 'Записей не найдено' : 'Найдите записи журнала';
    $('[data-l3-empty-text]').textContent = searched ? 'Измените период или фильтры. Новые данные появятся после индексации журналов.' : 'Задайте период и нужные фильтры, затем нажмите «Найти».';
    $('[data-l3-empty] button').hidden = !searched;
    $('[data-l3-rows]').innerHTML = matches.slice(first, end).map((log) => `<li class="l3-row">
      ${cell('Время · UTC', `<b>${time(log.t)}</b><small>${date(log.t)}</small>`, 'l3-date')}
      ${cell('Сервер', `<b>${esc(log.serverName)}</b><small>ID ${log.serverId}</small>`, 'l3-server')}
      ${cell('Клиент', `<span>${esc(log.email)}</span><small>${esc(log.username)} · ${log.clientIp}</small>`, 'l3-client')}
      ${cell('Прокси', `<span>${log.proxyIp}:${log.proxyPort}</span><small>${log.protocol}</small>`, 'l3-proxy')}
      ${cell('Назначение', `<span>${log.domain}:${log.targetPort}</span>`, 'l3-destination')}
      ${cell('Результат', `${badge(log.code)}${log.code ? `<small>${esc(codeName(log.code))}</small>` : ''}`, 'l3-result')}
      <button type="button" class="sv-act l3-open" data-l3-detail="${log.id}" aria-label="Открыть запись от ${date(log.t)} ${time(log.t)}">${icon('arrowRight')}</button>
    </li>`).join('');
    const nav = $('[data-l3-pager]');
    nav.hidden = !count;
    if (!count) return;
    const btn = (n, text, html) => `<button type="button" class="ba-page${typeof html === 'number' ? '' : ' ba-page--arrow'}" data-l3-page="${n}" aria-label="${text}"${n < 1 || n > pages ? ' disabled aria-disabled="true"' : ''}${typeof html === 'number' && n === page ? ' aria-current="page"' : ''}>${html}</button>`;
    const slots = pages <= 7 ? Array.from({ length: pages }, (_, i) => i + 1) : [...new Set([1, ...Array.from({ length: 5 }, (_, i) => Math.max(2, Math.min(pages - 5, page - 2)) + i), pages])];
    const controls = phone.matches ? (end < count ? `<button class="btn lk-btn2 ba-more-rows" type="button" data-l3-page="${page + 1}">Показать ещё ${Math.min(per, count - end)}</button>` : '') : pages > 1 ? btn(page - 1, 'Предыдущая страница', icon('arrowLeft')) + slots.map((n, i) => (i && n - slots[i - 1] > 1 ? '<span class="ba-page" aria-hidden="true">…</span>' : '') + btn(n, `Страница ${n}`, n)).join('') + btn(page + 1, 'Следующая страница', icon('arrowRight')) : '';
    nav.innerHTML = `<p class="ba-pager__count">Записи ${num(first + 1)}–${num(end)} из ${num(count)}</p><div class="ba-pager__pages">${controls}</div>`;
  }

  function search() {
    const from = Date.parse(form.elements.from.value), to = Date.parse(form.elements.to.value);
    let message = '', invalid = '';
    if (!Number.isFinite(from) || from > PROXY_LOG_DAY) { message = 'Укажите дату начала не позже сегодняшней'; invalid = 'from'; }
    else if (!Number.isFinite(to) || to > PROXY_LOG_DAY) { message = 'Укажите дату окончания не позже сегодняшней'; invalid = 'to'; }
    else if (from > to) { message = 'Начало периода должно быть не позже конца'; invalid = 'from'; }
    let domain = '';
    try { domain = proxyLogDomain(form.elements.domain.value); } catch (error) { if (!message) { message = error.message; invalid = 'domain'; } }
    $('#l3-error').textContent = message;
    form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
    if (message) { form.elements[invalid].setAttribute('aria-invalid', 'true'); form.elements[invalid].focus(); return; }
    applied = { ...draft, q: form.elements.q.value.trim(), from, to, domain, onlyErrors: form.elements.onlyErrors.checked };
    matches = filterProxyLogs(logs, applied);
    searched = true; page = 1;
    render();
  }
  function reset() {
    draft = defaults();
    form.elements.q.value = '';
    form.elements.domain.value = '';
    form.elements.from.value = iso(draft.from);
    form.elements.to.value = iso(draft.to);
    updatePicks();
    search();
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); search(); });
  form.addEventListener('input', (e) => {
    $('#l3-error').textContent = '';
    e.target.removeAttribute('aria-invalid');
    if (e.target.name === 'onlyErrors') { draft.onlyErrors = e.target.checked; if (draft.onlyErrors && draft.code === 0) draft.code = null; updatePicks(); }
  });

  function openDetail(log) {
    const fact = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
    detail.innerHTML = `<div class="px-form"><header class="ba-form__head"><h2 class="lk-card__title" id="l3-detail-title">Запись журнала</h2><button type="button" class="icon-btn icon-btn--plain" data-l3-detail-close aria-label="Закрыть">${icon('close')}</button></header><div class="l3-detail-result">${badge(log.code)}<span>${esc(codeName(log.code))}</span></div><dl class="l3-facts">${fact('Время · UTC', `${date(log.t)} ${time(log.t)}`)}${fact('Формат журнала', log.format)}${fact('Сервер', `#${log.serverId} · ${esc(log.serverName)}`)}${fact('Клиент', esc(log.email))}${fact('Логин', esc(log.username))}${fact('IP клиента', log.clientIp)}${fact('Прокси', `${log.proxyIp}:${log.proxyPort}`)}${fact('Протокол', log.protocol)}${fact('Назначение', `${log.domain}:${log.targetPort}`)}${fact('Длительность', `${(log.duration / 1000).toLocaleString('ru-RU')} с`)}${fact('Получено', bytes(log.received))}${fact('Отправлено', bytes(log.sent))}</dl><footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-l3-detail-close>Закрыть</button><button type="button" class="btn btn--primary" data-l3-copy="${log.id}">${icon('copy')}<span>Скопировать</span></button></footer></div>`;
    detail.showModal();
  }
  detail.addEventListener('click', async (e) => {
    if (e.target === detail || e.target.closest('[data-l3-detail-close]')) return detail.close();
    const button = e.target.closest('[data-l3-copy]');
    if (!button) return;
    const log = logs.find((l) => l.id === +button.dataset.l3Copy);
    try { await navigator.clipboard.writeText([...detail.querySelectorAll('.l3-facts > div')].map((el) => `${el.querySelector('dt').textContent}: ${el.querySelector('dd').textContent}`).join('\n') + `\nРезультат: ${log.code} · ${codeName(log.code)}`); toast('Запись скопирована'); }
    catch { toast('Не удалось скопировать запись', 'error'); }
  });
  root.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-l3-pick]');
    if (pick) return openPicker(pick.dataset.l3Pick, pick);
    if (e.target.closest('[data-l3-reset]')) return reset();
    const code = e.target.closest('[data-l3-code]');
    if (code) { draft.code = +code.dataset.l3Code; updatePicks(); search(); $('[data-l3-found]').scrollIntoView({ block: 'nearest' }); return; }
    const paging = e.target.closest('[data-l3-page]');
    if (paging) { page = +paging.dataset.l3Page; render(); if (!phone.matches) $('[data-l3-table]').scrollIntoView({ block: 'nearest' }); return; }
    const record = e.target.closest('button[data-l3-detail]');
    if (record) openDetail(logs.find((l) => l.id === +record.dataset.l3Detail));
  });
  phone.addEventListener('change', () => { page = 1; render(); });
  window.visualViewport?.addEventListener('resize', positionPicker);
  window.visualViewport?.addEventListener('scroll', positionPicker);
  let viewportWidth = innerWidth;
  addEventListener('resize', () => {
    // Клавиатура на телефоне меняет высоту окна: поиск при этом остаётся открыт.
    if (innerWidth === viewportWidth) return positionPicker();
    viewportWidth = innerWidth;
    if (picker.open) picker.close();
  });
  addEventListener('hashchange', () => { if (location.hash.split('/')[0] !== '#logs-3proxy') { if (picker.open) picker.close(); if (detail.open) detail.close(); } });
  updatePicks();
  render();
  return render;
}
