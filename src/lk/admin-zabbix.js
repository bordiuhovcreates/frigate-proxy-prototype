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
  $('[data-zb-list]').classList.add('lk-card');
  /* Настройки партнёра — в общей правой панели поверх списка */
  root.insertAdjacentHTML('beforeend', '<dialog class="ba-dialog ba-dialog--full px-dialog cp-dialog zb-dialog" data-zb-dialog aria-labelledby="zb-d-title"></dialog>');
  const dlg = $('[data-zb-dialog]');
  let current = null;
  const renderFilters = () => {
    $('[data-zb-filters]').innerHTML = FILTERS.map(([key, title]) => `<button type="button" class="ba-chip" data-zb-filter="${key}" aria-pressed="${filter === key}">${title}<b>${partners.filter((p) => key === 'all' || (key === 'ready' ? zabbixState(p) === 'ready' : zabbixState(p) !== 'ready')).length}</b></button>`).join('');
  };
  const summary = (p) => `<span class="zb-partner-main"><strong>Партнёр ${p.number}<small class="zb-dirty" data-zb-dirty${dirty(p) ? '' : ' hidden'}>Не сохранено</small></strong><span>${esc(p.email)}</span></span><span class="zb-partner-state"><b class="zb-state is-${zabbixState(p)}"><span class="zb-mobile-label">Уведомления</span>${STATES[zabbixState(p)]}</b><small class="zb-group-count"><span>Серверы в группе</span><b>${zabbixGroupCount(p)} / ${p.servers.length}</b></small></span><span class="zb-recipient-count"><b>${p.settings.recipients.length}</b><small>получателей Telegram</small></span><button type="button" class="btn btn--sm zb-configure" data-zb-open="${p.number}" aria-label="Настроить уведомления партнёра ${p.number}">Настроить</button>`;
  const hostText = (p, s) => s.registered ? p.settings.selected.includes(s.id) ? 'В группе партнёра' : 'Не подключён' : 'Хост не найден';

  function openEditor(p) {
    const d = getDraft(p);
    current = p;
    dlg.innerHTML = `<form class="px-form zb-form" data-zb-form="${p.number}" novalidate>
      <header class="ba-form__head"><div><h2 class="lk-card__title" id="zb-d-title">Партнёр ${p.number}</h2><p class="cp-d-sub">${esc(p.email)} · <span class="zb-state is-${zabbixState(p)}">${STATES[zabbixState(p)]}</span></p></div><button type="button" class="icon-btn icon-btn--plain" data-zb-close aria-label="Закрыть">${icon('close')}</button></header>
      <div class="cp-d-body zb-d-body">
        <div class="zb-enable">${check('name="enabled"', d.enabled, '<b class="zb-toggle-title">Уведомления в Telegram</b><small class="zb-toggle-description">Проблемы Average, High, Disaster и восстановление.</small>')}</div>
        <section class="zb-d-sec" aria-labelledby="zb-d-rec"><h3 id="zb-d-rec">Получатели</h3>
          <label class="pf-field cp-field"><span>Telegram ID получателей</span><input class="input" name="recipients" value="${esc(d.recipients)}" maxlength="2000" placeholder="8000000001, -1000000000001" autocomplete="off" spellcheck="false" aria-describedby="zb-rec-note zb-error" /></label>
          <p class="zb-note" id="zb-rec-note">Несколько ID — через запятую. Для группы — с минусом.</p>
          <details class="zb-account"><summary><span>ID в профиле${p.accountTelegram ? `: <b>${p.accountTelegram}</b>` : ' не указан'}</span>${icon('chevron')}</summary><p>Привязка в профиле относится к боту сайта. Для Zabbix укажите ID вручную и запустите отдельного сервисного бота.</p></details>
          <div class="zb-connect"><p>Сначала запустите сервисного бота или добавьте его в группу.</p><div class="zb-bot-links"><a class="btn lk-btn2" href="https://t.me/frigate_service_messages_bot" target="_blank" rel="noopener">${icon('telegram')}Открыть бота</a><a class="btn btn--outline" href="https://t.me/userinfobot" target="_blank" rel="noopener">Узнать ID</a></div></div>
        </section>
        <section class="zb-d-sec zb-d-servers" aria-labelledby="zb-d-srv"><header><div><h3 id="zb-d-srv">Серверы</h3><p data-zb-selection></p></div><button type="button" class="btn btn--sm lk-btn2" data-zb-all${p.servers.length < 2 ? ' hidden' : ''}></button></header>
          <ul class="zb-d-rows">${p.servers.map((s) => `<li><label class="zb-d-row"><span class="zb-d-id">${check(`name="server" value="${s.id}" aria-label="Уведомлять по серверу ${esc(s.name)}"`, d.selected.includes(s.id), '', 'span')}<span class="zb-server-name"><b>${esc(s.name)}</b><small>ID ${s.id}</small></span></span><span class="zb-host${s.registered ? ' is-known' : ' is-missing'}">${hostText(p, s)}</span></label></li>`).join('')}</ul>
          <details class="zb-host-note"><summary>Как работают уведомления${icon('chevron')}</summary><div>${p.servers.some((s) => !s.registered) ? '<p class="zb-note"><b>Хост не найден?</b> Зарегистрируйте сервер в Zabbix 7.</p>' : ''}<p class="zb-note">Снятие отметки отключает уведомления партнёра. Мониторинг администратора продолжает работать.</p></div></details>
        </section>
        <p class="zb-warning" data-zb-warning hidden></p>
        <p class="zb-error" id="zb-error" data-zb-error role="alert"></p>
      </div>
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-zb-cancel>Отмена</button><button type="submit" class="btn btn--primary">Сохранить</button></footer></form>`;
    updateEditor(p);
    if (!dlg.open) dlg.showModal();
  }
  function updateEditor(p) {
    const d = getDraft(p), form = dlg.querySelector('form');
    if (!form) return;
    const missing = p.servers.filter((s) => d.selected.includes(s.id) && !s.registered).length;
    form.querySelector('[data-zb-selection]').textContent = `Выбрано ${d.selected.length} из ${p.servers.length}`;
    form.querySelector('[data-zb-all]').textContent = d.selected.length === p.servers.length ? 'Снять выбор' : 'Выбрать все';
    const warning = form.querySelector('[data-zb-warning]');
    warning.hidden = !d.enabled || !missing;
    warning.textContent = `Для выбранных серверов без хоста (${missing}) требуется регистрация в Zabbix 7.`;
  }
  /* Обновляет строку партнёра в списке, не перерисовывая весь список */
  function refreshRow(p) {
    const row = root.querySelector(`[data-zb-partner="${p.number}"] .zb-partner-summary`);
    if (row) row.innerHTML = summary(p);
    renderFilters();
    return row?.querySelector('[data-zb-open]');
  }
  function render() {
    const visible = partners.filter(isVisible);
    renderFilters();
    $('[data-zb-found]').textContent = `Найдено партнёров: ${visible.length} из ${partners.length}`;
    $('[data-zb-empty]').hidden = !!visible.length;
    $('[data-zb-list]').hidden = !visible.length;
    $('[data-zb-list]').innerHTML = '<div class="zb-list-columns" aria-hidden="true"><span>Партнёр</span><span>Уведомления и серверы</span><span>Получатели</span><span>Действия</span></div>' + visible.map((p) => `<article class="zb-partner" data-zb-partner="${p.number}"><div class="zb-partner-summary">${summary(p)}</div></article>`).join('');
  }
  dlg.addEventListener('close', () => {
    if (!current) return;
    const btn = refreshRow(current);
    current = null;
    btn?.focus({ preventScroll: true });
  });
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
      field.focus();
      return;
    }
    drafts.delete(p.number);
    dlg.close();
    toast('Настройки партнёра сохранены');
  });
  root.addEventListener('click', (e) => {
    const group = e.target.closest('[data-zb-filter]');
    if (group) { filter = group.dataset.zbFilter; render(); root.querySelector(`[data-zb-filter="${filter}"]`).focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-zb-reset]')) { query = ''; filter = 'all'; $('[data-zb-search]').value = ''; render(); return; }
    const open = e.target.closest('[data-zb-open]');
    if (open) { openEditor(getPartner(open.dataset.zbOpen)); return; }
    if (e.target.closest('[data-zb-close]')) { dlg.close(); return; }
    if (e.target.closest('[data-zb-cancel]')) { if (current) drafts.delete(current.number); dlg.close(); return; }
    if (e.target.closest('[data-zb-all]') && current) {
      const p = current, d = getDraft(p);
      d.selected = d.selected.length === p.servers.length ? [] : p.servers.map((s) => s.id);
      dlg.querySelectorAll('[name="server"]').forEach((input) => { input.checked = d.selected.includes(Number(input.value)); });
      updateEditor(p);
    }
  });
  $('[data-zb-search]').addEventListener('input', (e) => { query = e.target.value; render(); });
  render();
  /* Старые ссылки #zabbix/N открывают панель поверх списка */
  return function route() {
    const id = location.hash.split('/')[1];
    if (!dlg.open) render();
    if (!id) return;
    history.replaceState(null, '', '#zabbix');
    const p = /^\d+$/.test(id) ? getPartner(id) : null;
    if (p) openEditor(p);
  };
}
