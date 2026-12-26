import { icon } from '../icons.js';
import { lkIcon, openMenu, toast } from './shell.js';
import { STAFF } from './admin-chat-workflow.js';
import { utcDay, dayTime, shiftDay, escapeHtml as esc, readLocal, supportStaff, supportReport, reportOwner, durationText } from './admin-support-data.js';
import './admin-support-pages.css';

const dateText = value => new Date(`${value}T12:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace(' г.', '');
const rangeText = (from, to) => from === to ? dateText(from) : from.slice(0, 7) === to.slice(0, 7) ? `${Number(from.slice(-2))}–${dateText(to)}` : `${dateText(from)} — ${dateText(to)}`;
const timeText = value => new Date(value).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const defaultStaff = STAFF.map((id, i) => ({ id, name: ['Оператор', 'AI агент поддержки', 'Сотрудник поддержки'][i], role: i === 1 ? 'ИИ-агент' : 'Оператор' }));
let panelNumber = 0;
function panel() {
  const dialog = document.createElement('dialog');
  dialog.className = 'ba-dialog support-dialog';
  const id = `support-panel-${++panelNumber}`;
  dialog.setAttribute('aria-labelledby', id);
  document.body.append(dialog);
  let anchor;
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('[data-sp-close]')) dialog.close(); });
  dialog.addEventListener('close', () => anchor?.isConnected && anchor.focus({ preventScroll: true }));
  return {
    dialog,
    open(title, body, footer = '', trigger) {
      anchor = trigger || document.activeElement;
      dialog.innerHTML = `<form class="hm-edit support-panel-form"><header><h2 id="${id}">${title}</h2><button type="button" class="icon-btn icon-btn--plain" data-sp-close aria-label="Закрыть">${icon('close')}</button></header><div class="support-panel-body">${body}</div>${footer ? `<footer>${footer}</footer>` : ''}</form>`;
      if (!dialog.open) dialog.showModal();
    },
  };
}

export function mountSupportStatistics(root) {
  root.className = 'support-page support-statistics';
  root.dataset.selectionPanel = '';
  let people = defaultStaff;
  const today = utcDay();
  let filter = readLocal('frigate-support-report-filter', { from: shiftDay(today, -6), to: today, owner: '' });
  if (!Number.isFinite(dayTime(filter.from)) || !Number.isFinite(dayTime(filter.to)) || filter.from > filter.to) filter = { from: shiftDay(today, -6), to: today, owner: '' };
  let page = 1;
  const perPage = 10;
  const picker = panel();
  root.innerHTML = `<div class="support-intro"><p>Обращения, скорость ответа и нагрузка команды</p><span class="support-demo">Демо-данные</span></div>
    <section class="support-surface support-filters" aria-label="Фильтры статистики">
      <div class="support-filter-fields">
        <div class="support-field"><span id="sp-period-label">Период <span class="support-timezone">· UTC</span></span><button type="button" class="input support-picker" data-sp-period aria-labelledby="sp-period-label sp-period-value" aria-haspopup="dialog"><span id="sp-period-value"></span>${icon('chevron')}</button></div>
        <div class="support-field"><span id="sp-person-label">Сотрудник</span><button type="button" class="input support-picker" data-sp-person aria-labelledby="sp-person-label sp-person-value" aria-haspopup="dialog"><span id="sp-person-value"></span>${icon('chevron')}</button></div>
        <div class="support-presets" role="group" aria-label="Быстрый период">${[[1, 'Сегодня'], [7, '7 дней'], [30, '30 дней']].map(([days, label]) => `<button type="button" class="ba-chip" data-sp-days="${days}" aria-pressed="false">${label}</button>`).join('')}</div>
        <button type="button" class="btn btn--outline support-export" data-sp-export>Скачать CSV</button>
      </div>
    </section>
    <dl class="support-metrics" aria-label="Показатели поддержки"></dl>
    <div class="support-report-columns">
      <section class="support-surface support-load"><header class="support-section-head"><h2>Нагрузка сотрудников</h2><p>Сейчас · незакрытые обращения</p></header><div data-sp-load role="list" aria-label="Нагрузка сотрудников"></div><p class="sr-only" id="sp-load-hint">Выберите сотрудника, чтобы отфильтровать отчёт. Повторное нажатие сбрасывает фильтр.</p></section>
      <section class="support-surface support-records"><header class="support-section-head support-report-head"><div><h2 tabindex="-1">Обращения в отчёте <span data-sp-count></span></h2><p data-sp-report-period></p></div><button type="button" class="input support-owner-filter" data-sp-clear-owner aria-label="Сбросить фильтр сотрудника" hidden><span data-sp-owner-name></span>${icon('close')}</button></header><div class="support-record-head"><span>Обращение</span><span>Создано · UTC</span><span>Статус</span><span></span></div><div data-sp-records></div><footer class="support-pagination"><span data-sp-page-count></span><div><button type="button" class="icon-btn" data-sp-page="-1" aria-label="Предыдущая страница">${icon('arrowLeft')}</button><button type="button" class="icon-btn" data-sp-page="1" aria-label="Следующая страница">${icon('arrowRight')}</button></div></footer></section>
    </div>
    <details class="support-surface support-method"><summary>Как считается статистика ${icon('chevron')}</summary><div><p>Первый ответ — первое публичное сообщение сотрудника после создания обращения. Автоответы и внутренние заметки не учитываются.</p><p>Закрытия и повторные открытия считаются как события за период. Список обращений содержит уникальные обращения, созданные за выбранные даты. Ожидающие ответа и нагрузка сотрудников показаны на текущий момент.</p><p>Даты периода включаются целиком, часовой пояс — UTC. Фильтр сотрудника учитывает текущего ответственного. Рабочее время в макете — ежедневный график поддержки 09:00–24:00 МСК.</p><p>Это демонстрационный отчёт на вымышленных обращениях. Расчёты рабочего сайта подключаются к серверным данным.</p></div></details>`;

  const personName = id => people.find(p => p.id === id)?.name || id || 'Не назначен';
  function refresh() {
    const report = supportReport(filter);
    root.querySelector('#sp-period-value').textContent = rangeText(filter.from, filter.to);
    root.querySelector('#sp-person-value').textContent = filter.owner ? personName(filter.owner) : 'Все сотрудники';
    root.querySelector('[data-sp-clear-owner]').hidden = !filter.owner;
    root.querySelector('[data-sp-owner-name]').textContent = personName(filter.owner);
    root.querySelectorAll('[data-sp-days]').forEach(button => button.setAttribute('aria-pressed', String(filter.to === today && filter.from === shiftDay(today, 1 - Number(button.dataset.spDays)))));
    const metrics = [
      ['new', 'Новые <span>обращения</span>'],
      ['closed', 'Закрытия <span class="support-metric-mobile">за период</span>'],
      ['reopened', 'Повторные <span>открытия</span>'],
      ['waiting', 'Ожидают <span>ответа сейчас</span>'],
      ['calendar', 'Первый ответ · календарное время'],
      ['work', 'Первый ответ · рабочее время'],
    ];
    root.querySelector('.support-metrics').innerHTML = metrics.map(([key, title]) => `<div class="support-surface support-metric${['calendar', 'work'].includes(key) ? ' support-metric--time' : ''}"><dt>${title}</dt><dd>${['calendar', 'work'].includes(key) ? durationText(report[key]) : report[key]}</dd></div>`).join('');
    root.querySelector('[data-sp-load]').innerHTML = report.load.map(item => {
      const person = people.find(p => p.id === item.id);
      const selected = filter.owner === item.id;
      return `<div class="support-staff-entry" role="listitem"><button type="button" class="support-staff-row" data-sp-load-person="${esc(item.id)}" aria-pressed="${selected}" aria-label="${selected ? 'Сбросить фильтр:' : 'Показать отчёт:'} ${esc(personName(item.id))}" aria-describedby="sp-load-hint"><span class="support-staff-name">${esc(personName(item.id))}</span><small>${esc(person?.role || 'Оператор')}${item.id === STAFF[0] ? ' · Вы' : ''}</small><b><span class="sr-only">Незакрытых обращений: </span>${item.count}</b><span class="support-staff-action" aria-hidden="true">${icon(selected ? 'checkCircle' : 'arrowRight')}</span></button></div>`;
    }).join('');
    page = Math.max(1, Math.min(page, Math.ceil(report.records.length / perPage)));
    const rows = report.records.slice((page - 1) * perPage, page * perPage);
    root.querySelector('[data-sp-records]').innerHTML = rows.map(chat => {
      const state = chat.closed ? ['Закрыто', 'closed'] : chat.messages.filter(m => !m.auto).at(-1)?.from === 'me' ? ['Ждёт ответа', 'waiting'] : ['В работе', 'work'];
      return `<div class="support-record-entry"><a class="support-record-row" href="#chat/${chat.id}" aria-label="Открыть обращение №${chat.no}: ${esc(chat.topic)}"><span class="support-record-subject"><b>${esc(chat.topic)}</b><small>№${chat.no}</small></span><time datetime="${new Date(report.createdAt(chat)).toISOString()}">${timeText(report.createdAt(chat))}</time><span class="support-state support-state--${state[1]}">${state[0]}</span><span class="support-record-arrow">${icon('arrowRight')}</span></a></div>`;
    }).join('') || '<p class="support-empty">За этот период обращений нет. Выберите другой период или сотрудника.</p>';
    root.querySelector('[data-sp-count]').textContent = report.records.length;
    root.querySelector('[data-sp-report-period]').textContent = rangeText(filter.from, filter.to);
    root.querySelector('[data-sp-page-count]').textContent = report.records.length ? `${(page - 1) * perPage + 1}–${Math.min(page * perPage, report.records.length)} из ${report.records.length}` : '0 обращений';
    root.querySelector('[data-sp-page="-1"]').disabled = page === 1;
    root.querySelector('[data-sp-page="1"]').disabled = page * perPage >= report.records.length;
  }
  function apply(values) {
    filter = { ...filter, ...values }; page = 1;
    try { localStorage.setItem('frigate-support-report-filter', JSON.stringify(filter)); } catch {}
    refresh();
  }
  function openPeriod(trigger) {
    let month = new Date(`${filter.to.slice(0, 7)}-01T12:00:00Z`), first = '', focus;
    picker.open('Период отчёта', '<div class="support-range"><p class="support-range-hint" aria-live="polite"></p><div data-sp-calendar></div><p class="support-range-selection" aria-live="polite"></p><p class="support-muted">Выберите начало и конец. Период применится автоматически.</p></div>', '<button type="button" class="btn btn--outline" data-sp-close>Отмена</button>', trigger);
    const draw = () => {
      const begin = new Date(month); begin.setUTCDate(1 - (month.getUTCDay() + 6) % 7);
      const from = first || filter.from, to = first ? '' : filter.to;
      const tabDay = focus || (from.slice(0, 7) === utcDay(month).slice(0, 7) ? from : utcDay(month));
      const days = Array.from({ length: 42 }, (_, i) => {
        const value = shiftDay(utcDay(begin), i), date = new Date(`${value}T12:00:00Z`);
        const cls = [date.getUTCMonth() !== month.getUTCMonth() && 'is-out', value === today && 'is-today', (value === from || value === to) && 'is-on', to && value > from && value < to && 'is-in'].filter(Boolean).join(' ');
        return `<button type="button" class="${cls}" data-sp-day="${value}" aria-label="${dateText(value)}" aria-pressed="${value === from || value === to}" tabindex="${value === tabDay ? 0 : -1}"${value > today ? ' disabled' : ''}>${date.getUTCDate()}</button>`;
      }).join('');
      picker.dialog.querySelector('.support-range-hint').textContent = first ? 'Теперь выберите конец периода' : 'Выберите начало периода';
      picker.dialog.querySelector('[data-sp-calendar]').innerHTML = `<div class="lk-cal__head"><button type="button" class="icon-btn" data-sp-month="-1" aria-label="Предыдущий месяц">${icon('arrowLeft')}</button><b>${month.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(' г.', '')}</b><button type="button" class="icon-btn" data-sp-month="1" aria-label="Следующий месяц">${icon('arrowRight')}</button></div><div class="lk-cal__week" aria-hidden="true">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => `<span>${day}</span>`).join('')}</div><div class="lk-cal__days">${days}</div>`;
      picker.dialog.querySelector('.support-range-selection').textContent = first ? `Начало: ${dateText(first)}` : rangeText(filter.from, filter.to);
      picker.dialog.querySelector('[data-sp-month="1"]').disabled = utcDay(month).slice(0, 7) >= today.slice(0, 7);
      if (focus) picker.dialog.querySelector(`[data-sp-day="${focus}"]`)?.focus();
    };
    picker.dialog.onclick = event => {
      const nav = event.target.closest('[data-sp-month]');
      if (nav && !nav.disabled) { focus = ''; month.setUTCMonth(month.getUTCMonth() + Number(nav.dataset.spMonth)); draw(); const next = picker.dialog.querySelector(`[data-sp-month="${nav.dataset.spMonth}"]`); (next.disabled ? picker.dialog.querySelector('[data-sp-month="-1"]') : next).focus(); }
      const day = event.target.closest('[data-sp-day]');
      if (day && !day.disabled) {
        const value = day.dataset.spDay;
        if (!first) { first = value; focus = value; draw(); }
        else { const dates = [first, value].sort(); apply({ from: dates[0], to: dates[1] }); picker.dialog.close(); }
      }
    };
    picker.dialog.onkeydown = event => {
      const day = event.target.closest('[data-sp-day]');
      const movement = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
      if (!day || !movement) return;
      event.preventDefault();
      const value = shiftDay(day.dataset.spDay, movement);
      if (value > today) return;
      focus = value; month = new Date(`${value.slice(0, 7)}-01T12:00:00Z`); draw();
    };
    draw();
  }
  root.addEventListener('click', event => {
    const days = event.target.closest('[data-sp-days]');
    if (days) apply({ from: shiftDay(today, 1 - Number(days.dataset.spDays)), to: today });
    const period = event.target.closest('[data-sp-period]');
    if (period) openPeriod(period);
    const employee = event.target.closest('[data-sp-person]');
    if (employee) openMenu(employee, 'Сотрудник', ['Все сотрудники', ...people.map(p => p.name)], filter.owner ? people.find(p => p.id === filter.owner)?.name : 'Все сотрудники', name => apply({ owner: people.find(p => p.name === name)?.id || '' }));
    const load = event.target.closest('[data-sp-load-person]');
    if (load) { apply({ owner: filter.owner === load.dataset.spLoadPerson ? '' : load.dataset.spLoadPerson }); root.querySelector('.support-records h2').focus({ preventScroll: true }); root.querySelector('.support-records').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }
    if (event.target.closest('[data-sp-clear-owner]')) { apply({ owner: '' }); root.querySelector('.support-records h2').focus({ preventScroll: true }); }
    const pagination = event.target.closest('[data-sp-page]');
    if (pagination) { page += Number(pagination.dataset.spPage); refresh(); }
    if (event.target.closest('[data-sp-export]')) {
      const report = supportReport(filter);
      const cell = value => `"${String(value).replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;
      const rows = [['Номер', 'Тема', 'Создано UTC', 'Ответственный', 'Статус'], ...report.records.map(c => [c.no, c.topic, new Date(report.createdAt(c)).toISOString(), personName(reportOwner(c)), c.closed ? 'Закрыто' : 'Открыто'])];
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(row => row.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      link.download = `support-${filter.from}-${filter.to}.csv`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
  });
  supportStaff().then(value => { people = value; if (root.isConnected) refresh(); });
  refresh();
  return refresh;
}

const NOTIFY_KEY = 'frigate-support-notifications-preview';
export function mountSupportNotifications(root) {
  root.className = 'support-page support-notifications';
  root.dataset.selectionPanel = '';
  const initial = { site: { enabled: true, assigned: true, replies: true }, telegram: { connected: false, enabled: false, assigned: true, replies: true } };
  let settings = readLocal(NOTIFY_KEY, initial);
  settings = { site: { ...initial.site, ...settings.site }, telegram: { ...initial.telegram, ...settings.telegram } };
  const dialogs = panel();
  const check = (channel, event, label) => {
    const data = settings[channel];
    const muted = !data.enabled && (channel === 'site' || data.connected);
    return `<label class="support-event">
      <input type="checkbox" data-sp-event="${event}" data-channel="${channel}"${data[event] ? ' checked' : ''}${muted ? ' disabled' : ''}>
      <span class="pf-consent__box" aria-hidden="true">${icon('check')}</span><span>${label}</span>
    </label>`;
  };
  function channelCard(channel) {
    const data = settings[channel];
    const telegram = channel === 'telegram';
    const ready = !telegram || data.connected;
    const title = telegram ? 'Telegram' : 'На сайте';
    const testDisabled = !data.enabled || (!data.assigned && !data.replies);
    const control = ready
      ? `<button type="button" class="sv-sw support-switch" role="switch" aria-checked="${data.enabled}" aria-label="${telegram ? 'Уведомления в Telegram' : 'Уведомления на сайте'}" data-sp-toggle="${channel}"></button>`
      : '<span class="support-channel-status">Не подключён</span>';
    const action = ready
      ? `<button type="button" class="btn btn--outline" data-sp-test="${channel}"${testDisabled ? ' disabled' : ''}>${telegram ? icon('telegram') : lkIcon('bell')}${telegram ? 'Предпросмотр' : 'Отправить тест'}</button>`
      : `<button type="button" class="btn btn--primary" data-sp-connect>${icon('telegram')}Подключить Telegram</button>`;
    return `<section class="support-surface support-channel" data-channel-card="${channel}" aria-labelledby="sp-channel-${channel}">
      <header class="support-channel-head"><h2 id="sp-channel-${channel}">${title}</h2>${control}</header>
      <div class="support-events" role="group" aria-labelledby="sp-channel-${channel}">
        ${check(channel, 'assigned', 'Назначили обращение')}
        ${check(channel, 'replies', 'Клиент ответил')}
      </div>
      <footer class="support-channel-actions">
        ${action}
        ${telegram && ready ? '<button type="button" class="btn btn--outline" data-sp-disconnect>Отвязать аккаунт</button>' : ''}
      </footer>
    </section>`;
  }
  function render() {
    root.innerHTML = `<div class="support-channel-grid">${channelCard('site')}${channelCard('telegram')}</div>
      <div class="support-preview-note">
        <span class="support-autosave" role="status" data-sp-saved>Настройки сохраняются автоматически.</span>

      </div>`;
  }
  function save(next, focus) {
    try {
      localStorage.setItem(NOTIFY_KEY, JSON.stringify(next)); settings = next; render();
      root.querySelector('[data-sp-saved]').textContent = 'Изменения сохранены';
      if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
      return true;
    } catch { render(); toast('Не удалось сохранить настройки', 'error'); return false; }
  }
  root.addEventListener('click', event => {
    const toggle = event.target.closest('[data-sp-toggle]');
    if (toggle && !toggle.disabled) {
      const key = toggle.dataset.spToggle;
      save({ ...settings, [key]: { ...settings[key], enabled: !settings[key].enabled } }, `[data-sp-toggle="${key}"]`);
    }
    if (event.target.closest('[data-sp-connect]')) {
      dialogs.open('Подключить Telegram', `<div class="support-account-preview"><span>Демонстрационный аккаунт</span><b>@frigate_support_demo</b></div><p class="support-muted">Вы сможете посмотреть пример уведомления. Сообщения в Telegram отправляться не будут.</p>`, '<button type="button" class="btn btn--outline" data-sp-close>Отмена</button><button type="submit" class="btn btn--primary">Подключить демо-аккаунт</button>');
      dialogs.dialog.onsubmit = e => { e.preventDefault(); if (save({ ...settings, telegram: { ...settings.telegram, connected: true, enabled: true } })) { dialogs.dialog.close(); toast('Демо-аккаунт подключён'); } };
    }
    if (event.target.closest('[data-sp-disconnect]')) {
      dialogs.open('Отвязать Telegram', '<p>Выбранные события сохранятся. Настройки сайта останутся прежними.</p>', '<button type="button" class="btn btn--outline" data-sp-close>Отмена</button><button type="submit" class="btn btn--primary">Отвязать</button>');
      dialogs.dialog.onsubmit = e => { e.preventDefault(); if (save({ ...settings, telegram: { ...settings.telegram, connected: false, enabled: false } })) dialogs.dialog.close(); };
    }
    const test = event.target.closest('[data-sp-test]');
    if (test && !test.disabled) {
      if (test.dataset.spTest === 'site') toast(settings.site.assigned ? 'Тестовое уведомление: вам назначено новое обращение' : 'Тестовое уведомление: клиент ответил в обращении №26032');
      else dialogs.open('Предпросмотр уведомления', `<div class="support-message-preview"><b>Frigate Proxy · Поддержка</b><p>${settings.telegram.assigned ? 'Вам назначено обращение №26032' : 'Клиент ответил в обращении №26032'}</p><p>Тема: Прокси не работает</p><span>Сотрудник: Оператор</span></div><p class="support-muted">Пример сообщения Telegram. Уведомление не отправлено.</p>`, '<button type="button" class="btn btn--outline" data-sp-close>Закрыть</button>');
    }
  });
  root.addEventListener('change', event => {
    const input = event.target.closest('[data-sp-event]');
    if (!input) return;
    const channel = input.dataset.channel;
    save({ ...settings, [channel]: { ...settings[channel], [input.dataset.spEvent]: input.checked } }, `[data-channel="${channel}"][data-sp-event="${input.dataset.spEvent}"]`);
  });
  render();
  return render;
}
