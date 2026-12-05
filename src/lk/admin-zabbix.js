import { icon } from '../icons.js';
import { toast } from './shell.js';
import { notificationServers } from './admin-servers.js';
import { createZabbixPartners, validateZabbixSettings, zabbixState, zabbixGroupCount } from './admin-zabbix-data.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STATES = { ready: 'Настроено', off: 'Не подключено', attention: 'Требует настройки' };
const FILTERS = [['all', 'Все партнёры'], ['ready', 'Настроено'], ['other', 'Не настроено']];

export function mountZabbix(root) {
  const partners = createZabbixPartners(notificationServers());
  const drafts = new Map();
  let query = '', filter = 'all';
  const getPartner = (id) => partners.find((p) => p.number === Number(id));
  const getDraft = (partner) => {
    if (!drafts.has(partner.number)) drafts.set(partner.number, { enabled: partner.settings.enabled, recipients: partner.settings.recipients.join(', '), selected: [...partner.settings.selected] });
    return drafts.get(partner.number);
  };
  const dirty = (partner) => {
    const d = getDraft(partner), s = partner.settings;
    return d.enabled !== s.enabled || d.recipients !== s.recipients.join(', ') || d.selected.length !== s.selected.length || d.selected.some((id) => !s.selected.includes(id));
  };
  const isVisible = (p) => (filter === 'all' || (filter === 'ready' ? zabbixState(p) === 'ready' : zabbixState(p) !== 'ready'))
    && `${p.number} ${p.email} ${p.ownerId} ${p.servers.map((s) => `${s.id} ${s.name}`).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase());
  const check = (attrs, checked, label = '', tag = 'label') => `<${tag} class="zb-check"><input type="checkbox" ${attrs}${checked ? ' checked' : ''} /><span class="pf-consent__box" aria-hidden="true">${icon('check')}</span>${label ? `<span>${label}</span>` : ''}</${tag}>`;

  root.innerHTML = `<div class="zb">
    <section class="lk-card zb-intro"><div class="zb-intro-main"><div><h2>Уведомления партнёрам</h2><p>Проблемы уровня <b>Average, High, Disaster</b> и восстановление выбранных серверов.</p></div><div class="zb-intro-actions"><a class="btn lk-btn2" href="https://t.me/frigate_service_messages_bot" target="_blank" rel="noopener">${icon('telegram')}Открыть бота</a><a class="btn btn--outline" href="https://t.me/userinfobot" target="_blank" rel="noopener">Узнать Telegram ID</a></div></div>
      <details class="zb-instructions"><summary>Как подключить Telegram${icon('chevron')}</summary><ol>
        <li><b>Подключите бота</b><span>Откройте сервисного бота и нажмите «Запустить». Для уведомлений в группе добавьте бота в неё.</span></li>
        <li><b>Добавьте получателей</b><span>Узнайте Telegram ID и укажите их в настройках партнёра. ID группы начинается с минуса.</span></li>
        <li><b>Выберите серверы</b><span>Включите уведомления, отметьте нужные серверы и сохраните. Получатели общие для всех выбранных серверов.</span></li>
      </ol></details>
    </section>
    <section class="lk-card zb-tools" aria-label="Поиск партнёра или сервера"><label class="op-field"><span>Найти партнёра или сервер</span><input class="input" type="search" placeholder="Email, номер партнёра, ID или имя сервера" data-zb-search autocomplete="off" /></label><div class="zb-filters" role="group" aria-label="Настройка уведомлений" data-zb-filters></div><p class="zb-found" data-zb-found role="status"></p></section>
    <div class="zb-partners" data-zb-list></div><div class="lk-card zb-empty" data-zb-empty hidden><h2>Партнёры не найдены</h2><p>Измените запрос или фильтр настройки.</p><button type="button" class="btn lk-btn2" data-zb-reset>Сбросить поиск</button></div>
  </div>`;
  const $ = (s) => root.querySelector(s);
  $('.zb').setAttribute('data-zb-list-view', '');
  $('[data-zb-list]').classList.add('lk-card');
  root.insertAdjacentHTML('beforeend', '<div class="zb zb-edit-view" data-zb-edit-view hidden></div>');
  const editorOf = (id) => root.querySelector(`[data-zb-editor="${id}"]`);
  const renderFilters = () => {
    $('[data-zb-filters]').innerHTML = FILTERS.map(([key, title]) => `<button type="button" class="ba-chip" data-zb-filter="${key}" aria-pressed="${filter === key}">${title}<b>${partners.filter((p) => key === 'all' || (key === 'ready' ? zabbixState(p) === 'ready' : zabbixState(p) !== 'ready')).length}</b></button>`).join('');
  };
  const summary = (p) => `<span class="zb-partner-main"><strong>Партнёр ${p.number}<small class="zb-dirty" data-zb-dirty${dirty(p) ? '' : ' hidden'}>Не сохранено</small></strong><span>${esc(p.email)}</span></span><span class="zb-partner-state"><b class="zb-state is-${zabbixState(p)}"><span class="zb-mobile-label">Уведомления</span>${STATES[zabbixState(p)]}</b><small class="zb-group-count"><span>Серверы в группе</span><b>${zabbixGroupCount(p)} / ${p.servers.length}</b></small></span><span class="zb-recipient-count"><b>${p.settings.recipients.length}</b><small>получателей Telegram</small></span><a class="btn btn--sm zb-configure" href="#zabbix/${p.number}" aria-label="Настроить уведомления партнёра ${p.number}">Настроить</a>`;

  function renderEditor(p) {
    const d = getDraft(p), editor = editorOf(p.number);
    if (!editor) return;
    editor.innerHTML = `<form class="zb-form" data-zb-form="${p.number}" novalidate>
      <div class="zb-editor-grid"><section class="lk-card zb-delivery"><h3>Получатели</h3>
      <div class="zb-enable">${check('name="enabled"', d.enabled, '<b class="zb-toggle-title">Уведомления в Telegram</b><small class="zb-toggle-description">Проблемы Average, High, Disaster и восстановление.</small>')}</div>
      <div class="zb-recipients"><label class="op-field"><span>Telegram ID получателей</span><input class="input" name="recipients" value="${esc(d.recipients)}" maxlength="2000" placeholder="8000000001, -1000000000001" autocomplete="off" spellcheck="false" aria-describedby="zb-account-${p.number} zb-error-${p.number}" /></label><p class="zb-note">Несколько ID — через запятую. Для группы — с минусом.</p>
      <details class="zb-account" id="zb-account-${p.number}"><summary><span>ID в профиле${p.accountTelegram ? `: <b>${p.accountTelegram}</b>` : ' не указан'}</span>${icon('chevron')}</summary><p>Привязка в профиле относится к боту сайта. Для Zabbix укажите ID вручную и запустите отдельного сервисного бота.</p></details></div>
      <div class="zb-connect"><p>Сначала запустите сервисного бота или добавьте его в группу.</p><div class="zb-bot-links"><a class="btn lk-btn2" href="https://t.me/frigate_service_messages_bot" target="_blank" rel="noopener">${icon('telegram')}Открыть бота</a><a class="btn btn--outline" href="https://t.me/userinfobot" target="_blank" rel="noopener">Узнать ID</a></div></div></section>
      <section class="lk-card zb-servers"><header><div><h3>Серверы</h3><p data-zb-selection></p></div><button type="button" class="btn btn--sm lk-btn2" data-zb-all="${p.number}"${p.servers.length < 2 ? ' hidden' : ''}></button></header>
      <div class="zb-server-table"><div class="zb-server-columns" aria-hidden="true"><span>Сервер</span><span>Состояние Zabbix 7</span></div><ul class="zb-server-rows">${p.servers.map((s) => `<li class="zb-server-item"><label class="zb-server-row"><span class="zb-server-identity"><span class="zb-server-checkbox">${check(`name="server" value="${s.id}" aria-label="Уведомлять по серверу ${esc(s.name)}"`, d.selected.includes(s.id), '', 'span')}</span><span class="zb-server-name"><b>${esc(s.name)}</b><small>ID ${s.id}</small></span></span><span class="zb-host${s.registered ? ' is-known' : ' is-missing'}">${s.registered ? p.settings.selected.includes(s.id) ? 'В группе партнёра' : 'Не подключён к уведомлениям' : 'Хост не найден'}</span></label></li>`).join('')}</ul></div>
      <details class="zb-host-note"><summary>Как работают уведомления${icon('chevron')}</summary><div>${p.servers.some((s) => !s.registered) ? '<p class="zb-note"><b>Хост не найден?</b> Зарегистрируйте сервер в Zabbix 7.</p>' : ''}<p class="zb-note">Снятие отметки отключает уведомления партнёра. Мониторинг администратора продолжает работать.</p></div></details></section></div>
      <p class="zb-error" id="zb-error-${p.number}" data-zb-error role="alert"></p><p class="zb-warning" data-zb-warning hidden></p>
      <footer class="lk-card zb-footer"><span data-zb-save-state role="status"></span><div><button type="button" class="btn lk-btn2" data-zb-cancel="${p.number}">Отменить</button><button type="submit" class="btn btn--primary">Сохранить</button></div></footer></form>`;
    updateEditor(p);
  }
  function updateEditor(p) {
    const d = getDraft(p), form = editorOf(p.number)?.querySelector('form');
    if (!form) return;
    const changed = dirty(p), missing = p.servers.filter((s) => d.selected.includes(s.id) && !s.registered).length;
    form.querySelector('[data-zb-selection]').textContent = `Выбрано ${d.selected.length} из ${p.servers.length}`;
    form.querySelector('[data-zb-all]').textContent = d.selected.length === p.servers.length ? 'Снять выбор' : 'Выбрать все';
    const warning = form.querySelector('[data-zb-warning]');
    warning.hidden = !d.enabled || !missing;
    warning.textContent = `Для выбранных серверов без хоста (${missing}) требуется регистрация в Zabbix 7.`;
    form.querySelector('[data-zb-cancel]').disabled = !changed;
    form.querySelector('[data-zb-save-state]').textContent = changed ? 'Есть несохранённые изменения' : 'Изменений нет';
    const parent = form.closest('[data-zb-partner]');
    if (parent?.querySelector('[data-zb-dirty]')) parent.querySelector('[data-zb-dirty]').hidden = !changed;
  }
  function render() {
    const visible = partners.filter(isVisible);
    renderFilters();
    $('[data-zb-found]').textContent = `Найдено партнёров: ${visible.length} из ${partners.length}`;
    $('[data-zb-empty]').hidden = !!visible.length;
    $('[data-zb-list]').hidden = !visible.length;
    $('[data-zb-list]').innerHTML = '<div class="zb-list-columns" aria-hidden="true"><span>Партнёр</span><span>Уведомления и серверы</span><span>Получатели</span><span>Действия</span></div>' + visible.map((p) => `<article class="zb-partner" data-zb-partner="${p.number}"><div class="zb-partner-summary">${summary(p)}</div></article>`).join('');
  }
  root.addEventListener('input', (e) => {
    const form = e.target.closest('[data-zb-form]');
    if (!form) return;
    const p = getPartner(form.dataset.zbForm), d = getDraft(p);
    if (e.target.name === 'recipients') d.recipients = e.target.value;
    if (e.target.name === 'enabled') d.enabled = e.target.checked;
    if (e.target.name === 'server') {
      const id = Number(e.target.value);
      d.selected = e.target.checked ? [...new Set([...d.selected, id])] : d.selected.filter((s) => s !== id);
    }
    form.querySelector('[data-zb-error]').textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach((field) => field.removeAttribute('aria-invalid'));
    updateEditor(p);
  });
  root.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-zb-form]');
    if (!form) return;
    e.preventDefault();
    const p = getPartner(form.dataset.zbForm);
    try { p.settings = validateZabbixSettings(p, getDraft(p)); }
    catch (error) {
      form.querySelector('[data-zb-error]').textContent = error.message;
      const field = error.field === 'server' ? form.querySelector('[name="server"]') : form.elements.recipients;
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', `zb-error-${p.number}`);
      field.focus();
      return;
    }
    drafts.delete(p.number);
    renderEditor(p);
    editorOf(p.number).querySelector('[data-zb-save-state]').textContent = 'Сохранено';
    $('[data-zb-edit-state]').innerHTML = `<span class="zb-state is-${zabbixState(p)}">${STATES[zabbixState(p)]}</span>`;
    $('[data-zb-edit-view] .sf-back').focus({ preventScroll: true });
    toast('Настройки партнёра сохранены');
  });
  root.addEventListener('click', (e) => {
    const group = e.target.closest('[data-zb-filter]');
    if (group) { filter = group.dataset.zbFilter; render(); root.querySelector(`[data-zb-filter="${filter}"]`).focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-zb-reset]')) { query = ''; filter = 'all'; $('[data-zb-search]').value = ''; render(); return; }
    const cancel = e.target.closest('[data-zb-cancel]');
    if (cancel) { const p = getPartner(cancel.dataset.zbCancel); drafts.delete(p.number); renderEditor(p); $('[data-zb-edit-view] .sf-back').focus({ preventScroll: true }); return; }
    const all = e.target.closest('[data-zb-all]');
    if (all) { const p = getPartner(all.dataset.zbAll), d = getDraft(p); d.selected = d.selected.length === p.servers.length ? [] : p.servers.map((s) => s.id); editorOf(p.number).querySelectorAll('[name="server"]').forEach((input) => { input.checked = d.selected.includes(Number(input.value)); }); updateEditor(p); }
  });
  $('[data-zb-search]').addEventListener('input', (e) => { query = e.target.value; render(); });
  render();
  return function route() {
    const id = location.hash.split('/')[1];
    const p = /^\d+$/.test(id || '') ? getPartner(id) : null;
    $('[data-zb-list-view]').hidden = !!id;
    $('[data-zb-edit-view]').hidden = !id;
    if (!id) { render(); return; }
    if (!p) { $('[data-zb-edit-view]').innerHTML = `<a class="sf-back" href="#zabbix">${icon('arrowLeft')}К партнёрам</a><section class="lk-card zb-empty"><h2>Партнёр не найден</h2></section>`; return; }
    $('[data-zb-edit-view]').innerHTML = `<a class="sf-back" href="#zabbix">${icon('arrowLeft')}К партнёрам</a><header class="zb-edit-head"><div><h2>Партнёр ${p.number}</h2><p>${esc(p.email)}</p></div><span data-zb-edit-state><span class="zb-state is-${zabbixState(p)}">${STATES[zabbixState(p)]}</span></span></header><div class="zb-editor" data-zb-editor="${p.number}"></div>`;
    renderEditor(p);
  };
}
