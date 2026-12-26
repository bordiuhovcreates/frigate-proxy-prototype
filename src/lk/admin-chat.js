// «Чат»: ответы клиентам. Один диалог живой — его пишет виджет сайта в этом же браузере (frigate-support),
// остальные вымышленные. Сервер пока не подключён.
import { icon } from '../icons.js';
import { chatIcon } from '../chat-icon-assets.js';
import { createChatSound } from '../chat-sound.js';
import { mountRecorder, voiceHtml } from '../chat-voice.js';
import { attachHtml, shrinkImage } from '../chat-attach.js';
import { mountEmoji } from '../chat-emoji.js';
import { emojiHtml } from '../chat-emoji-assets.js';
import { SPEAKER, CLIP } from '../support-chat.js';
import { DEMO_BALANCE } from '../demo-account.js';
import site from '../data.json';
import { createReplies } from './admin-chat-replies.js';
import { STATUSES, getStatus, setStatus, onStatus, autoAway } from '../chat-presence.js';
import { openMenu, toast } from './shell.js';
import { STAFF, TICKET_STATUSES, ticketSettings, updateTicket, WORKFLOW_KEY } from './admin-chat-workflow.js';
import './admin-chat-layout.css';
import './admin-chat-composer.css';
import './admin-chat-mobile.css';
import './calendar.js';
import { PERIODS, STATES, emptyFilter, bounds, findHit, snippet, stamp, filterText, FILTER_ICON } from './admin-chat-search.js';
import { mountMessageMenu, ICONS } from './admin-chat-menu.js';
import { LIST } from './admin-clients.js';
import { clientData } from './admin-client.js';
import { buildDemoProxies } from './proxy-demo-data.js';
import { createLocalChatSamples } from './admin-chat-samples.js';
import { createSupportReportSamples } from './admin-support-data.js';

const KEY = 'frigate-support';
const PHONES = 'frigate-chat-phones'; // телефоны, которые вписали операторы
const MAILS = 'frigate-chat-mails'; // и почты тех, у кого в кабинете её нет
const NOTES = 'frigate-chat-notes'; // заметки хранятся отдельно от переписки: клиенту их не отдаём
const BUSY = 'frigate-chat-busy';
const ME = 'Оператор'; // на сервере имя берётся из входа: по нему подписаны ответы коллеги и «сейчас отвечает»
// Имена со скриншота только в локальном файле, исключённом из Git и production.
const localStaff = import.meta.env.DEV
  ? fetch('/.local/chat-staff.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({}))
  : Promise.resolve({});
const MIN = 60000;
const now = Date.now();
// Клиент без почты в кабинете: для примера пустых контактов
const NO_MAIL = LIST.find((x) => !x.email);
const DEMO = [
  { id: 'd1', no: 1043, email: LIST[2].email, phone: '+7 900 123-45-67', topic: 'Прокси не работает', order: '586720', messages: [
    { from: 'me', text: 'Здравствуйте! Прокси не подключается с утра, пишет ошибку авторизации.', at: now - 12 * MIN },
  ] },
  // Для сравнения с диалогом из кабинета: гость с почтой чужого аккаунта и гость без аккаунта
  { id: 'd4', no: 1040, guest: true, email: LIST[11].email, topic: 'Прокси не работает', messages: [
    { from: 'me', text: 'Пришлите, пожалуйста, логин и пароль от моих прокси, не могу зайти в кабинет.', at: now - 7 * MIN },
  ] },
  { id: 'd5', no: 1039, guest: true, email: 'guest@example.com', topic: 'Оплата', messages: [
    { from: 'me', text: 'Здравствуйте! Можно оплатить без регистрации?', at: now - 4 * MIN },
  ] },
  { id: 'd6', no: 1038, email: `Клиент ${NO_MAIL.id}`, topic: 'Другое', messages: [
    { from: 'me', text: 'Здравствуйте! Как добавить почту в профиле?', at: now - 2 * MIN },
  ] },
  { id: 'd2', no: 1042, email: LIST[5].email, topic: 'Оплата', order: '586609', messages: [
    { from: 'me', text: 'Оплатил через СБП, но заказ всё ещё не оплачен.', at: now - 95 * MIN },
    { from: 'support', by: 'Руководитель', text: 'Здравствуйте! Проверяем платёж, напишем в течение получаса.', at: now - 90 * MIN },
  ] },
  { id: 'd3', no: 1041, email: LIST[8].email, topic: 'Замена и возврат', order: '586700', closed: true, rate: 'yes', messages: [
    { from: 'me', text: 'Можно заменить город на Казань?', at: now - 1500 * MIN },
    { from: 'support', text: 'Да, заменили. Данные для подключения в «Моих прокси».', at: now - 1490 * MIN },
    { from: 'me', text: 'Спасибо, всё работает!', at: now - 1480 * MIN },
  ] },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const preview = (m) => m.text || (m.voice ? 'Голосовое сообщение' : m.image ? 'Снимок экрана' : m.file);
const last = (c) => c.messages.at(-1);
// Автоответ не считается ответом человека: клиент по-прежнему ждёт
const human = (c) => c.messages.filter((m) => !m.auto);
const waits = (c) => !c.closed && human(c).at(-1)?.from === 'me';
const when = (at) => {
  const d = new Date(at);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
};
const ago = (at) => {
  const min = Math.floor((Date.now() - at) / MIN);
  return min < 1 ? 'меньше минуты' : min < 60 ? `${min} мин` : min < 1440 ? `${Math.floor(min / 60)} ч` : `${Math.floor(min / 1440)} дн.`;
};
// Сколько клиент ждёт: от первого сообщения после нашего последнего ответа
const waitFrom = (c) => { const h = human(c); return h[h.findLastIndex((m) => m.from !== 'me') + 1].at; };
const status = (c) => (c.closed ? [`Закрыто${{ yes: ' · помогли', no: ' · не помогли' }[c.rate] || ''}`, c.rate === 'no' ? 'is-wait' : 'is-closed'] : waits(c) ? [`Ждёт ${ago(waitFrom(c))}`, 'is-wait'] : ['Отвечено', 'is-done']);

function liveState() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.messages) s.messages = s.messages.filter((m) => m.text || m.voice || m.file || m.image);
    if (s?.messages?.length) return { no: 1044, ...s }; // у чатов, начатых до появления номеров, его нет
  } catch {}
  return null;
}
function chats() {
  const s = liveState();
  const mail = s?.email || 'user@example.com';
  const live = s ? [{ ...s, id: 'live', email: mail }, ...(s.past || []).map((p) => ({ ...p, id: `p${p.no}`, email: mail, closed: true, archived: true }))] : [];
  return [...live, ...DEMO.filter((c) => c.messages.length)].sort((a, b) => last(b).at - last(a).at);
}
const read = (key, empty) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? empty; } catch { return empty; }
};
const DEMO_KEY = 'frigate-chat-demo-v1';
const savedDemo = read(DEMO_KEY, []);
if (Array.isArray(savedDemo)) {
  for (const c of savedDemo.filter((x) => x?.id && Array.isArray(x.messages))) {
    const existing = DEMO.find((x) => x.id === c.id);
    if (existing) Object.assign(existing, c);
    else DEMO.push(c);
  }
}
if (import.meta.env.DEV) {
  const samples = [...createLocalChatSamples(), ...createSupportReportSamples()].filter(sample => !DEMO.some(chat => chat.id === sample.id));
  if (samples.length) {
    DEMO.push(...samples);
    for (const sample of samples.filter(c => c.id.startsWith('report-'))) {
      if (!read(WORKFLOW_KEY, {})[sample.id]) updateTicket(sample.id, { owner: sample.owner, status: sample.closed ? 'closed' : 'work' });
    }
    localStorage.setItem(DEMO_KEY, JSON.stringify(DEMO));
  }
}
const mailOf = (client) => client.email || `Клиент ${client.id}`;
// Пишем первыми: открытый диалог клиента или новое обращение
function startWith(client) {
  let c = DEMO.find((x) => x.email === mailOf(client) && !x.closed);
  if (!c) {
    const no = Math.max(1099, ...DEMO.map((x) => x.no)) + 1;
    DEMO.push((c = { id: `n${no}`, no, email: mailOf(client), topic: 'Написали первыми', messages: [] }));
  }
  return c.id;
}
// Данные клиента: вошедший в этом браузере — общий демокабинет, остальные — по почте из раздела «Клиенты»
function about(c) {
  if (/^(live|p\d+)$/.test(c.id) && !liveState()?.email) {
    const proxies = buildDemoProxies();
    const orders = [...new Set(proxies.map((p) => p.order))].sort((a, b) => b - a).map((no) => {
      const own = proxies.filter((p) => p.order === no);
      const type = site.types.find((t) => t.id === own[0].type);
      return { no, item: (type.fullName || type.name).replace('|', ' '), qty: own.length, paid: true };
    });
    return { bal: DEMO_BALANCE, active: proxies.filter((p) => p.until > new Date()).length, orders };
  }
  const client = LIST.find((x) => mailOf(x) === c.email);
  if (!client) return null;
  const s = clientData(client);
  return { id: s.id, since: s.date.slice(0, 10).split('-').reverse().join('.'), bal: s.bal, phone: s.profile.phone, active: s.proxies.filter((p) => p.end > Date.now()).length, orders: s.orders };
}

// Изменение диалога: живой пишем в хранилище, его подхватит виджет в другой вкладке
function change(id, fn) {
  if (id !== 'live') {
    const c = DEMO.find((c) => c.id === id);
    if (!c) return;
    fn(c);
    localStorage.setItem(DEMO_KEY, JSON.stringify(DEMO));
    return;
  }
  const s = liveState();
  if (!s) return;
  fn(s);
  localStorage.setItem(KEY, JSON.stringify(s));
}

const phone = matchMedia('(max-width: 767px)');
// Разделы обращений по адресу (#chat-new и т. д.): экран один и тот же, меняется только список
const VIEWS = [
  ['#chat', 'Все обращения', () => true],
  ['#chat-new', 'Новые', (c) => !c.closed && human(c).length > 0 && human(c).every((m) => m.from === 'me')],
  ['#chat-mine', 'Мои обращения', (c) => !c.closed && ticketSettings(c.id).owner === ME],
  ['#chat-free', 'Без ответственного', (c) => !c.closed && !ticketSettings(c.id).owner],
  ['#chat-work', 'В работе', (c) => !c.closed && !['waiting', 'snoozed'].includes(ticketSettings(c.id).status)],
  ['#chat-waiting', 'Ожидаем клиента', (c) => !c.closed && ticketSettings(c.id).status === 'waiting'],
  ['#chat-snoozed', 'Отложенные', (c) => !c.closed && ticketSettings(c.id).status === 'snoozed'],
  ['#chat-closed', 'Закрытые', (c) => c.closed || c.archived],
  ['#chat-unread', 'Непрочитанные', (c, seen) => waits(c) && (seen[c.id] || 0) < human(c).at(-1).at],
];

export function mountChat(root) {
  // Раздел берём из адреса: #chat-new, а открытый диалог — #chat-new/ID
  const isChat = (hash) => VIEWS.some(([id]) => id === hash.split('/')[0]);
  const base = () => (isChat(location.hash) ? location.hash.split('/')[0] : '#chat');
  const viewOf = () => VIEWS.find(([id]) => id === base());
  let query = '';
  let find = emptyFilter();
  const quotes = {}; // на какое сообщение отвечаем, по обращениям
  let ownerFilter = '';
  let choosing = false;
  const selected = new Set();
  const select = (name, values, value, label) => `<span class="ach-select"><input type="hidden" name="${name}" value="${esc(value)}"><button type="button" class="input ach-picker" data-chat-choice data-choices="${esc(JSON.stringify(values))}" aria-haspopup="dialog" aria-label="${label}"><span>${values.find(([id]) => id === value)?.[1] || values[0][1]}</span>${icon('chevron')}</button></span>`;
  const syncChoice = (input) => {
    const button = input.parentElement.querySelector('[data-chat-choice]');
    const label = JSON.parse(button.dataset.choices).find(([id]) => id === input.value)[1];
    button.querySelector('span').textContent = ['owner-filter', 'owner'].includes(input.name) ? staffDetails[label]?.name || label : label;
  };
  const owners = [['', 'Не назначен'], ...STAFF.map((name) => [name, name])];
  let staffDetails = {};
  // Старые ключи назначения сохраняются; меняется только представление сотрудников.
  const staffPresentation = {
    variant: 'chat-staff',
    renderOption: (label) => {
      if (!STAFF.includes(label)) return `<span>${esc(label)}</span>`;
      const own = label === ME;
      const detail = staffDetails[label] || {};
      const presence = STATUSES[detail.presence] ? detail.presence : own ? getStatus() : 'offline';
      const name = detail.name || (label === 'Руководитель' ? 'Сотрудник поддержки' : label);
      const role = detail.role || (label === 'AI агент поддержки' ? 'ИИ-агент' : 'Оператор');
      return `<span class="ach-staff"><span class="ach-staff__name">${esc(name)}</span><span class="ach-staff__meta"><span class="ach-staff__role">${esc(role)}${own ? ' · Вы' : ''}</span><span class="ach-staff__presence" data-presence="${presence}"><i aria-hidden="true"></i>${STATUSES[presence].label}</span></span></span>`;
    },
  };
  // Недописанные ответы и «прочитано» живут в браузере: после перехода к другому клиенту и после обновления страницы не теряются
  const drafts = read('frigate-chat-drafts', {});
  const seen = read('frigate-chat-seen', {});
  const saveDrafts = () => localStorage.setItem('frigate-chat-drafts', JSON.stringify(Object.fromEntries(Object.entries(drafts).filter(([, v]) => v && v.trim()))));
  const markSeen = (id) => { seen[id] = Date.now(); localStorage.setItem('frigate-chat-seen', JSON.stringify(seen)); };

  const DOTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  root.className = 'ach';
  root.dataset.selectionPanel = '';
  root.innerHTML =
    `<div class="ach-side">
      <div class="ach-find"><input class="input" type="search" placeholder="Поиск" title="Номер, e-mail, заказ или текст" aria-label="Поиск по всем обращениям: номер, e-mail, заказ или текст"><button type="button" class="ach-filter" data-filter title="Фильтр поиска" aria-label="Фильтр поиска">${FILTER_ICON}</button><button type="button" class="ach-status" aria-haspopup="dialog"><i class="sc-dot" aria-hidden="true"></i></button><button type="button" class="sc-ic sc-mute ach-sound">${SPEAKER}</button><button type="button" class="sc-ic ach-more" data-list-actions aria-haspopup="dialog" aria-label="Действия со списком">${DOTS}</button></div>
      <p class="ach-found" role="status" hidden></p>
      <div class="ach-tools">
        ${select('owner-filter', [['', 'Все сотрудники'], ...STAFF.map((name) => [name, name])], '', 'Фильтр по сотруднику')}
        <div class="ach-list-actions"><button type="button" class="btn btn--outline" data-new-chat>Написать клиенту</button><button type="button" class="btn btn--outline" data-choose aria-pressed="false">Выбрать</button></div>
        <div class="ach-bulk" hidden><span data-chosen role="status"></span><div><button type="button" class="btn btn--outline" data-bulk-assign>Назначить</button><button type="button" class="btn btn--outline" data-bulk-close>Закрыть</button></div></div>
      </div>
      <div class="ach-list"></div>
    </div>
    <section class="ach-talk" aria-label="Переписка"></section>
    <aside class="ach-info" aria-label="О клиенте" hidden></aside>
    <dialog class="ba-dialog ach-dialog" aria-labelledby="ach-dialog-title"></dialog>`;
  const list = root.querySelector('.ach-list');
  const statusBtn = root.querySelector('.ach-status');
  const paintStatus = () => {
    const v = getStatus();
    statusBtn.dataset.status = v;
    statusBtn.title = statusBtn.ariaLabel = `Ваш статус для клиентов: ${STATUSES[v].label}`;
  };
  paintStatus();
  onStatus(paintStatus);
  autoAway();
  statusBtn.addEventListener('click', () => openStatus());
  // Телефон: функции чата собраны в «…». Каждый пункт нажимает ту же кнопку, что видна на ПК; недоступные не показываем
  const openActions = (btn, title, items) => {
    const found = items.map(([name, selector]) => [name, root.querySelector(selector)]).filter(([, el]) => el);
    openMenu(btn, title, found.map(([name]) => name), '', (name) => setTimeout(() => found.find(([x]) => x === name)[1].click()));
  };
  // Назад возвращает на прошлый экран, а не добавляет новый: жест «назад» в браузере работает как в приложении
  const trail = [location.hash];
  addEventListener('hashchange', () => { if (trail.at(-2) === location.hash) trail.pop(); else trail.push(location.hash); });
  const goBack = (to) => { if (trail.at(-2) === to) history.back(); else location.hash = to; };
  // Список скрыт, пока открыт диалог, и теряет прокрутку: запоминаем её
  let listTop = 0;
  list.addEventListener('scroll', () => { if (list.offsetParent) listTop = list.scrollTop; }, { passive: true });
  const LIST_ACTIONS = [['Написать клиенту', '[data-new-chat]'], ['Выбрать несколько', '[data-choose]'], ['Фильтр по сотруднику', '.ach-tools [data-chat-choice]'], ['Фильтр поиска', '[data-filter]']];
  const CHAT_ACTIONS = [['О клиенте', '.ach-about'], ['Взять в работу', '[data-take]'], ['Передать', '[data-transfer]'], ['Снять назначение', '[data-unassign]'],
    ['Статус обращения', '[name="ticket-status"] + button'], ['После ответа', '[name="after-reply"] + button'], ['Добавить заметку', '[data-note-add]'], ['Изменить контакты', '[data-contacts-edit]'], ['Профиль клиента', '.ach-info-head a'], ['Завершить обращение', '.ach-end']];
  // Поле ответа держим над экранной клавиатурой
  const fit = () => {
    const vv = window.visualViewport;
    const on = vv && phone.matches && !root.hidden;
    root.parentElement.style.setProperty('--ach-vh', on ? `${vv.height}px` : '100dvh');
    root.parentElement.style.setProperty('--ach-vtop', on ? `${vv.offsetTop}px` : '0px');
  };
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);
  phone.addEventListener('change', () => { fit(); if (!root.hidden) render(); });
  const talk = root.querySelector('.ach-talk');
  const info = root.querySelector('.ach-info');
  const openId = () => {
    const [section, id, clientId] = location.hash.split('/');
    if (!isChat(section)) return '';
    const client = id === 'to' && LIST.find((x) => String(x.id) === clientId);
    if (!client) return id || '';
    const own = startWith(client);
    history.replaceState(null, '', `#chat/${own}`);
    return own;
  };
  const current = () => {
    const id = openId();
    return chats().find((x) => x.id === id) || DEMO.find((x) => x.id === id);
  };

  // Коллега уже пишет этому клиенту
  let busyTimer = 0;
  let busySent = 0;
  function renderBusy() {
    const line = talk.querySelector('.ach-busy');
    if (!line) return;
    const b = read(BUSY, null);
    const on = Boolean(b && b.by !== ME && b.id === openId() && Date.now() - b.at < 10000);
    line.hidden = !on;
    line.textContent = on ? `${b.by} сейчас отвечает этому клиенту` : '';
    clearTimeout(busyTimer);
    if (on) busyTimer = setTimeout(renderBusy, 10500 - (Date.now() - b.at));
  }
  function sayBusy() {
    if (Date.now() - busySent < 3000) return;
    busySent = Date.now();
    localStorage.setItem(BUSY, JSON.stringify({ id: openId(), by: ME, at: busySent }));
  }

  // О клиенте: сведения обновляем отдельно от поля заметки, чтобы не сбить набор
  let infoFor = '';
  const row = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  // Контакты меняются вместе кнопкой под данными, адрес входа клиента при этом не меняется.
  const contactRow = (label, value) => row(label, value ? esc(value).replace('@', '<wbr>@') : '<span class="ach-none">Не указан</span>');
  const CONTACTS = {
    phone: { key: PHONES, type: 'tel', label: 'Телефон', sample: '+79001234567', error: 'Введите от 10 до 15 цифр', ok: (v) => /^\D*(\d\D*){10,15}$/.test(v) },
    mail: { key: MAILS, type: 'email', label: 'E-mail', sample: 'client@example.com', error: 'Проверьте адрес', ok: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
  };
  const contacts = (c) => ({
    mail: read(MAILS, {})[c.email] || (c.email.includes('@') ? c.email : ''),
    phone: read(PHONES, {})[c.email] ?? c.phone ?? about(c)?.phone ?? '',
  });
  function renderInfo(c) {
    info.hidden = !c;
    if (!c) {
      infoFor = '';
      return;
    }
    if (infoFor !== c.email) {
      infoFor = c.email;
      info.innerHTML = `<div class="ach-info-head"></div><div class="ach-info-body" tabindex="0" aria-label="Сведения и настройки обращения"><button type="button" class="btn btn--outline ach-info__back" data-info>К переписке</button>
        <div class="ach-facts"></div>
        <section class="ach-contacts"><header><h3>Контакты</h3></header><dl></dl><button type="button" class="btn btn--outline" data-contacts-edit>Изменить контакты</button></section>
        <section class="ach-responsible"></section>
        <section class="ach-ticket-settings"></section>
        <section><h3>Заметки</h3><ul class="ach-notes"></ul>
          <button type="button" class="btn btn--outline" data-note-add>Добавить заметку</button></section></div>`;
    }
    const a = about(c);
    info.querySelector('.ach-info-head').innerHTML = `<button type="button" class="sc-ic ach-info-x" data-info aria-label="К переписке">${icon('arrowLeft')}</button>${a?.id ? '<h3 class="ach-info-title">О клиенте</h3>' : ''}` + (a?.id ? `<a class="btn btn--outline" href="#clients/${a.id}">Профиль клиента</a>` : '<h3>О клиенте</h3>');
    const others = chats().filter((x) => x.email === c.email && x.id !== c.id);
    info.querySelector('.ach-facts').innerHTML =
      (c.guest && a ? '<section><p class="ach-warn"><b>Не вошёл в аккаунт.</b> Личность не подтверждена. Не отправляйте доступы и не меняйте ничего по этой просьбе.</p></section>' : !a ? '<section><p class="ach-hint">Гость. Кабинета с такой почтой нет.</p></section>' : '') +
      (others.length ? `<section><h3>Другие обращения</h3><ul class="ach-others">${others.map((x) => `<li><a href="${base()}/${x.id}">№${x.no} · ${esc(x.topic)}</a></li>`).join('')}</ul></section>` : '');
    const { mail, phone } = contacts(c);
    info.querySelector('.ach-contacts dl').innerHTML = contactRow('E-mail', mail) + contactRow('Телефон', phone);
    const settings = ticketSettings(c.id);
    const currentStatus = c.closed ? 'closed' : settings.status === 'closed' ? 'work' : settings.status || 'work';
    info.querySelector('.ach-responsible').innerHTML = `<h3>Ответственный</h3><p>${esc(settings.owner || 'Не назначен')}</p>${c.archived ? '' : `<div class="ach-owner-actions">${settings.owner === ME ? '' : '<button type="button" class="btn btn--outline" data-take>Взять в работу</button>'}<button type="button" class="btn btn--outline" data-transfer>Передать</button>${settings.owner ? '<button type="button" class="btn btn--outline" data-unassign>Снять назначение</button>' : ''}</div>`}`;
    const afterLabels = [['work', 'Оставить в работе'], ['waiting', 'Ожидать клиента'], ['closed', 'Закрыть обращение']];
    info.querySelector('.ach-ticket-settings').innerHTML = c.archived ? '' : `<h3>Статус обращения</h3>${select('ticket-status', Object.entries(TICKET_STATUSES), currentStatus, 'Статус обращения')}<label class="ach-field"><span>После ответа</span>${select('after-reply', afterLabels, settings.afterReply, 'После ответа')}</label>`;
    info.querySelector('.ach-ticket-settings').hidden = Boolean(c.archived);
    info.querySelector('.ach-notes').innerHTML = (read(NOTES, {})[c.email] || []).map((n, i) =>
      `<li><p>${esc(n.text)}</p><span>${n.by === ME ? '' : `${esc(n.by)} · `}${when(n.at)}</span><button type="button" class="sc-ic" data-note-del="${i}" aria-label="Удалить заметку">${chatIcon('trash')}</button></li>`).join('');
    syncNotes();
  }
  // Без заметок в колонке только кнопка: заголовок и поле появляются, когда нужны
  function syncNotes() {
    info.querySelector('.ach-notes').parentElement.querySelector('h3').hidden = !info.querySelector('.ach-notes li');
  }
  // Всё, что вводит оператор (статус, заметка, контакт), открывается в общей правой панели сайта
  const panel = root.querySelector('.ach-dialog');
  function openPanel({ title, body, submit, hint = '', onSubmit, focus }) {
    panel.innerHTML = `<form class="hm-edit ach-form-panel" novalidate><header><h2 id="ach-dialog-title">${title}</h2><button class="icon-btn icon-btn--plain" type="button" data-panel-close aria-label="Закрыть">${icon('close')}</button></header><div class="ach-fields">${body}<p class="ach-hint" role="alert" hidden></p>${hint ? `<p class="ach-note-hint">${hint}</p>` : ''}</div>${submit ? `<footer><button class="btn btn--outline" type="button" data-panel-close>Отмена</button><button class="btn btn--primary" type="submit">${submit}</button></footer>` : ''}</form>`;
    panel.onSubmit = onSubmit;
    if (!panel.open) panel.showModal();
    panel.querySelector(focus || 'textarea, input:not([type="hidden"]), [data-chat-choice]')?.focus({ preventScroll: true });
  }
  function openNote() {
    openPanel({ title: 'Новая заметка', submit: 'Добавить', hint: 'Клиент её не увидит', focus: 'textarea',
      body: '<label class="ach-field"><span>Заметка</span><textarea class="input" rows="5" maxlength="500" placeholder="Например: обещали замену до пятницы"></textarea></label>',
      onSubmit: (form) => {
        const words = form.querySelector('textarea').value.trim();
        if (!words) return false;
        changeNotes((notes) => notes.push({ by: ME, text: words, at: Date.now() }));
        return true;
      } });
  }
  function openContacts() {
    const now = contacts(current());
    const kinds = ['mail', 'phone'];
    openPanel({ title: 'Контакты клиента', submit: 'Сохранить', focus: 'input',
      body: kinds.map((k) => `<label class="ach-field"><span>${CONTACTS[k].label}</span><input class="input" name="${k}" type="${CONTACTS[k].type}" maxlength="60" placeholder="${CONTACTS[k].sample}" value="${esc(now[k])}" aria-describedby="ach-e-${k}"><small class="ach-hint" id="ach-e-${k}" role="alert" hidden>${CONTACTS[k].error}</small></label>`).join(''),
      onSubmit: (form) => {
        const value = (k) => form.elements[k].value.trim();
        const bad = kinds.filter((k) => {
          const wrong = Boolean(value(k)) && !CONTACTS[k].ok(value(k)); // пустое поле убирает значение
          form.elements[k].setAttribute('aria-invalid', wrong);
          form.querySelector(`#ach-e-${k}`).hidden = !wrong;
          return wrong;
        });
        if (bad.length) { form.elements[bad[0]].focus(); return false; }
        kinds.filter((k) => value(k) !== now[k]).forEach((k) => localStorage.setItem(CONTACTS[k].key, JSON.stringify({ ...read(CONTACTS[k].key, {}), [infoFor]: value(k) })));
        renderInfo(current());
        return true;
      } });
  }
  function openEdit(at) {
    const id = openId();
    const message = current()?.messages.find((m) => m.at === at && m.from === 'support');
    if (!message) return;
    openPanel({
      title: 'Изменить сообщение',
      body: '<label class="ach-field"><span>Текст</span><textarea class="input" name="text" rows="6"></textarea></label>',
      submit: 'Сохранить',
      hint: 'Клиент увидит новый текст с пометкой «Изменено».',
      onSubmit: (form) => {
        const value = form.elements.text.value.trim();
        if (!value) {
          const error = form.querySelector('.ach-hint[role="alert"]');
          error.textContent = 'Введите текст сообщения.';
          error.hidden = false;
          return false;
        }
        if (value !== message.text) change(id, (c) => Object.assign(c.messages.find((m) => m.at === at && m.from === 'support'), { text: value, edited: Date.now() }));
        render();
        return true;
      },
    });
    panel.querySelector('textarea').value = message.text;
  }
  function renderQuote() {
    const row = talk.querySelector('.ach-quote');
    if (!row) return;
    const source = current()?.messages.find((m) => m.at === quotes[openId()]);
    row.hidden = !source;
    row.querySelector('span').innerHTML = source ? emojiHtml(preview(source)) : '';
  }
  function openDelete(at) {
    const id = openId();
    const message = current()?.messages.find((m) => m.at === at && m.from === 'support');
    if (!message) return;
    openPanel({
      title: 'Удалить сообщение?',
      body: `<p class="sv-warn">«${emojiHtml(preview(message).slice(0, 140))}» пропадёт из переписки, в том числе у клиента. Вернуть будет нельзя.</p>`,
      submit: 'Удалить',
      focus: 'footer [data-panel-close]',
      onSubmit: () => {
        change(id, (c) => c.messages.splice(c.messages.findIndex((m) => m.at === at && m.from === 'support'), 1));
        render();
        toast('Сообщение удалено');
        return true;
      },
    });
    panel.querySelector('[type="submit"]').classList.add('sv-danger');
  }
  // Действия с сообщением: правая кнопка мыши на ПК, долгое нажатие на телефоне
  mountMessageMenu(talk, (el) => {
    const c = current();
    const at = Number(el.dataset.at);
    const message = c?.messages.find((m) => m.at === at);
    if (!message) return [];
    const live = !c.archived && !c.closed;
    const own = live && message.from === 'support' && !message.auto && (!message.by || message.by === ME);
    const shot = el.querySelector('.ct-shot');
    return [
      live && message.from !== 'support' && ['Ответить', () => { quotes[openId()] = at; renderQuote(); talk.querySelector('textarea').focus(); }],
      message.text && ['Скопировать', () => navigator.clipboard.writeText(message.text).then(() => toast('Сообщение скопировано'), () => toast('Не удалось скопировать', 'error'))],
      own && message.text && ['Изменить', () => openEdit(at)],
      message.from === 'support' && message.text && ['Добавить шаблон', () => openReplies(message.text)],
      shot && ['Открыть снимок', () => shot.click()],
      shot && ['Скачать снимок', () => Object.assign(document.createElement('a'), { href: shot.querySelector('img').src, download: message.file || 'snimok.jpg' }).click()],
      own && ['Удалить', () => openDelete(at)],
    ].filter(Boolean);
  });
  function openFilter() {
    const topics = [['', 'Все темы'], ...[...new Set(chats().map((c) => c.topic))].sort().map((t) => [t, t])];
    const field = (label, control) => `<div class="ach-field"><span>${label}</span>${control}</div>`;
    openPanel({
      title: 'Фильтр поиска',
      body: `${field('Период сообщений', select('period', PERIODS, find.period, 'Период сообщений'))}
        <div class="ach-dates"><label class="ach-field"><span>С</span><input class="input" type="date" name="from" value="${find.from}"></label><label class="ach-field"><span>По</span><input class="input" type="date" name="to" value="${find.to}"></label></div>
        ${field('Статус', select('state', STATES, find.state, 'Статус'))}
        ${field('Тема', select('topic', topics, find.topic, 'Тема'))}`,
      submit: 'Показать',
      focus: '[data-chat-choice]',
      onSubmit: (form) => {
        const v = (name) => form.elements[name].value;
        const [from, to] = v('from') && v('to') && v('from') > v('to') ? [v('to'), v('from')] : [v('from'), v('to')];
        find = { period: v('period'), from, to, state: v('state'), topic: v('topic') };
        if (find.period !== 'custom') find.from = find.to = '';
        selected.clear();
        renderList();
        return true;
      },
    });
  }
  function openStatus() {
    const now = getStatus();
    openPanel({ title: 'Статус поддержки',
      body: `<div class="ach-opts" role="radiogroup" aria-label="Статус поддержки">${Object.entries(STATUSES).map(([k, x]) => `<button type="button" class="ach-opt" role="radio" aria-checked="${k === now}" data-status-set="${k}"><span><b>${x.label}</b><small>${x.hint}</small></span>${k === now ? icon('checkCircle') : ''}</button>`).join('')}</div>` });
  }
  function setTicketStatus(id, value) {
    change(id, (c) => {
      const closed = value === 'closed';
      if (c.events && closed !== c.closed) c.events.push({ type: closed ? 'closed' : 'reopened', at: Date.now() });
      c.closed = closed; c.rate = '';
    });
    updateTicket(id, { status: value });
  }
  function openTransfer(ids = [openId()]) {
    const owner = ids.length === 1 ? ticketSettings(ids[0]).owner : '';
    openPanel({ title: ids.length === 1 ? 'Передать обращение' : 'Назначить ответственного', submit: ids.length === 1 ? 'Передать обращение' : 'Назначить',
      body: `<label class="ach-field"><span>Сотрудник</span>${select('owner', owners, owner, 'Ответственный сотрудник')}</label><label class="ach-field"><span>Внутренний комментарий</span><textarea class="input" name="comment" rows="3" maxlength="500" placeholder="Что нужно знать коллеге"></textarea></label>`,
      hint: 'Комментарий видят только сотрудники поддержки.',
      onSubmit: (form) => {
        const employee = form.elements.owner.value;
        ids.forEach((id) => updateTicket(id, { owner: employee }));
        const comment = form.elements.comment.value.trim();
        if (comment) {
          const notes = read(NOTES, {});
          for (const id of ids) {
            const chat = chats().find((x) => x.id === id);
            if (chat) (notes[chat.email] ||= []).push({ by: ME, text: comment, at: Date.now() });
          }
          localStorage.setItem(NOTES, JSON.stringify(notes));
        }
        selected.clear();
        render();
        toast(employee ? 'Ответственный назначен' : 'Назначение снято');
        return true;
      },
    });
  }
  function openNewChat() {
    openPanel({ title: 'Написать клиенту', submit: 'Создать обращение', focus: '[name="client"]',
      body: `<label class="ach-field"><span>ID или e-mail клиента</span><input class="input" name="client" required placeholder="client@example.com" autocomplete="off"></label><label class="ach-field"><span>Тема</span><input class="input" name="topic" required maxlength="120"></label><label class="ach-field"><span>Заказ</span><input class="input" name="order" inputmode="numeric" placeholder="Необязательно"></label><label class="ach-field"><span>Сообщение</span><textarea class="input" name="message" required rows="4"></textarea></label>`,
      onSubmit: (form) => {
        const values = Object.fromEntries(new FormData(form));
        const client = LIST.find((x) => String(x.id) === values.client.trim() || x.email === values.client.trim());
        const error = form.querySelector('.ach-hint[role="alert"]');
        if (!client || !values.topic.trim() || !values.message.trim()) {
          error.textContent = !client ? 'Клиент не найден. Укажите его ID или e-mail.' : 'Заполните тему и сообщение.';
          error.hidden = false;
          form.querySelector(!client ? '[name="client"]' : !values.topic.trim() ? '[name="topic"]' : '[name="message"]').focus();
          return false;
        }
        const id = startWith(client);
        const c = DEMO.find((x) => x.id === id);
        c.topic = values.topic.trim();
        c.order = values.order.trim();
        answer(id, { text: values.message.trim() });
        updateTicket(id, { owner: ME });
        ownerFilter = '';
        root.querySelector('[name="owner-filter"]').value = '';
        syncChoice(root.querySelector('[name="owner-filter"]'));
        query = '';
        root.querySelector('[type="search"]').value = '';
        location.hash = `#chat/${id}`;
        render();
        return true;
      },
    });
  }
  const changeNotes = (fn) => {
    const all = read(NOTES, {});
    fn((all[infoFor] ||= []));
    localStorage.setItem(NOTES, JSON.stringify(all));
    renderInfo(current());
  };

  // Звук работает в любом разделе админки, пока её вкладка открыта
  const soundBtn = root.querySelector('.ach-sound');
  const sound = createChatSound({ key: 'frigate-chat-sound', eager: true, onChange: () => renderSound() });
  function renderSound() {
    const state = sound.state();
    soundBtn.classList.toggle('is-off', state !== 'on');
    const label = { on: 'Выключить звук новых сообщений', blocked: 'Нажмите, чтобы включить звук' }[state] || 'Включить звук новых сообщений';
    soundBtn.title = label;
    soundBtn.setAttribute('aria-label', label);
  }
  let wasOn = null; // состояние до нажатия: само нажатие уже снимает запрет браузера
  soundBtn.addEventListener('pointerdown', () => { wasOn = sound.state() === 'on'; }, true);
  soundBtn.addEventListener('keydown', () => { wasOn = sound.state() === 'on'; }, true);
  soundBtn.addEventListener('click', () => {
    sound.toggle(!(wasOn ?? sound.state() === 'on'));
    wasOn = null;
  });
  const incoming = () => [liveState() || { messages: [] }].flatMap((s) => [...(s.past || []).flatMap((p) => p.messages), ...s.messages]).filter((m) => m.from === 'me').length;
  let heard = incoming();

  function renderBadge() {
    const n = chats().filter(waits).length;
    document.querySelectorAll('.lk-nav__item[href="#chat"]').forEach((a) => {
      let b = a.querySelector('.ach-count');
      if (!b) a.append((b = Object.assign(document.createElement('b'), { className: 'ach-count' })));
      b.hidden = !n;
      b.textContent = n;
      b.title = `Ждут ответа: ${n}`;
    });
    // Число ждущих в названии вкладки: оператор работает в других вкладках
    const wanted = `${n ? `(${n}) ` : ''}${document.title.replace(/^\(\d+\) /, '')}`;
    if (document.title !== wanted) document.title = wanted;
  }

  function renderList() {
    const all = chats();
    const q = query.trim().toLowerCase();
    // Поиск идёт по всей истории, в том числе по закрытым чатам, какой бы фильтр ни был выбран
    const longest = (c) => (waits(c) ? waitFrom(c) : Infinity);
    const range = bounds(find);
    const searching = Boolean(q || range);
    const hits = new Map();
    const rows = all.filter((c) => {
      const closed = Boolean(c.closed || c.archived);
      if (find.topic && c.topic !== find.topic) return false;
      if ((find.state === 'open' && closed) || (find.state === 'closed' && !closed)) return false;
      if (searching) {
        const hit = findHit(c, q, range, preview);
        if (hit) hits.set(c.id, hit);
        return Boolean(hit);
      }
      if (find.state) return true;
      return base() === '#chat' && !phone.matches ? !c.closed : viewOf()[2](c, seen);
    })
      .filter((c) => !ownerFilter || (ticketSettings(c.id).owner || 'unassigned') === ownerFilter)
      // Сверху тот, кто ждёт дольше всех, ниже остальные по времени последнего сообщения
      .sort((a, b) => (searching ? hits.get(b.id).at - hits.get(a.id).at : longest(a) - longest(b) || last(b).at - last(a).at));
    const found = root.querySelector('.ach-found');
    const chosen = filterText(find);
    found.hidden = !searching && !chosen;
    found.innerHTML = `<span>${chosen ? `${esc(chosen)} · ` : ''}Найдено: ${rows.length}</span>${chosen ? '<button type="button" class="btn btn--outline" data-filter-reset>Сбросить</button>' : ''}`;
    root.querySelector('.ach-filter').classList.toggle('is-on', Boolean(chosen));
    list.ariaLabel = viewOf()[1];
    list.innerHTML = rows.map((c) => {
      const [label, cls] = status(c);
      const hit = hits.get(c.id);
      const m = hit || last(c);
      const draft = drafts[c.id]?.trim() && c.id !== openId() ? drafts[c.id].trim() : '';
      const messagePreview = draft ? `Черновик: ${draft}` : `${m.from === 'me' ? '' : `${m.by && m.by !== ME ? m.by : 'Вы'}: `}${preview(m)}`;
      const aboutText = `№${c.no} · ${c.topic}${c.guest ? ' · Без входа' : ''}`;
      const close = c.archived || c.closed ? '' : `<button type="button" class="ach-row-close" data-close-row="${c.id}" title="Завершить диалог" aria-label="Завершить диалог №${c.no}">${icon('circleXmark')}</button>`;
      const checkbox = choosing && !c.archived ? `<label class="ach-row-check"><input type="checkbox" data-chat-select="${c.id}" ${selected.has(c.id) ? 'checked' : ''} aria-label="Выбрать обращение №${c.no}"><span class="pf-consent__box" aria-hidden="true">${icon('check')}</span></label>` : '';
      return `<div class="ach-item${checkbox ? ' is-selectable' : ''}">${checkbox}<a class="ach-row${waits(c) ? ' is-wait' : ''}" href="${base()}/${c.id}"${q && hit ? ` data-hit="${hit.at}"` : ''}${c.id === openId() ? ' aria-current="true"' : ''}>
        <span class="ach-row__top"><b title="${esc(c.email)}">${esc(c.email)}</b></span>
        <span class="ach-row__about" title="${esc(aboutText)}"><span class="ach-row__details"><span class="ach-row__subject">№${c.no} · ${esc(c.topic)}</span>${c.guest ? '<span class="ach-row__guest">Без входа</span>' : ''}</span></span>
        <span class="ach-row__text" title="${esc(messagePreview)}">${q && hit ? snippet(preview(hit), q) : draft ? `<em class="ach-draft">Черновик:</em> ${emojiHtml(draft)}` : emojiHtml(messagePreview)}</span>
        <span class="ach-row__foot"><span class="ach-row__status ${cls}" title="${esc(label)}">${label}</span><time title="${hit ? 'Время найденного сообщения' : 'Время последнего сообщения'}">${hit ? stamp(hit.at) : when(m.at)}</time></span></a>${close}</div>`;
    }).join('') || `<p class="ach-empty">${searching || chosen ? 'Ничего не найдено' : 'В этом разделе обращений нет'}</p>`;
    root.querySelector('.ach-bulk').hidden = !choosing;
    root.querySelector('[data-chosen]').textContent = `Выбрано ${selected.size}`;
    root.querySelectorAll('[data-bulk-assign], [data-bulk-close]').forEach((b) => b.disabled = !selected.size);
  }

  let recorder = null;
  let shown = ''; // диалог, для которого построена форма ответа
  const answer = (id, message) => change(id, (c) => {
    const source = quotes[id] && c.messages.find((m) => m.at === quotes[id]);
    delete quotes[id];
    c.messages.push({ from: 'support', by: ME, text: '', file: '', ...(source && { reply: { at: source.at, text: preview(source).slice(0, 140) } }), ...message, at: Date.now() });
    c.closed = ticketSettings(id).afterReply === 'closed';
    updateTicket(id, { status: ticketSettings(id).afterReply });
    c.rate = '';
    localStorage.removeItem(BUSY);
    busySent = 0;
  });

  function renderTalk() {
    const id = openId();
    const c = current();
    if (c && !c.archived && waits(c) && !root.hidden) markSeen(c.id);
    // Клиент видит у своих сообщений «Прочитано», как только мы открыли диалог
    const lastFromClient = c ? Math.max(0, ...c.messages.filter((m) => m.from === 'me').map((m) => m.at)) : 0;
    if (c?.id === 'live' && !c.archived && !root.hidden && (c.readAt || 0) < lastFromClient) change('live', (s) => { s.readAt = Date.now(); });
    renderInfo(c);
    root.classList.toggle('is-info', Boolean(c) && location.hash.split('/')[2] === 'info');
    root.classList.toggle('is-open', Boolean(c));
    if (!c) {
      recorder?.cancel();
      recorder = null;
      shown = '';
      talk.innerHTML = '<p class="ach-empty">Выберите диалог слева, чтобы прочитать и ответить</p>';
      return;
    }
    const top = `<header class="ach-head">
        <a class="sc-ic ach-back" href="${base()}" aria-label="К списку диалогов">${icon('arrowLeft')}</a>
        <div class="ach-identity"><h2>${esc(c.email).replace('@', '<wbr>@')}</h2><p class="ach-meta"><span>№${c.no} · ${esc(c.topic)}</span>${c.order ? `<span>Заказ ${esc(c.order)}</span>` : ''}${c.guest ? '<span>Без входа</span>' : ''}</p></div>
        <button type="button" class="btn btn--outline ach-about" data-info><span>О клиенте</span></button>
        ${c.archived || !c.messages.length ? '' : c.closed ? '<button type="button" class="btn btn--outline" data-close-chat>Открыть снова</button>' : `<button type="button" class="sc-ic ach-end" data-close-chat title="Завершить диалог" aria-label="Завершить диалог">${icon('close')}</button>`}
        <button type="button" class="sc-ic ach-more" data-chat-actions aria-haspopup="dialog" aria-label="Действия с обращением">${DOTS}</button>
      </header>
      <div class="sc-log ach-log" tabindex="0" aria-label="Сообщения">${c.order || c.guest ? `<p class="ach-context">${[c.order && `Заказ ${esc(c.order)}`, c.guest && 'Без входа'].filter(Boolean).join(' · ')}</p>` : ''}${c.messages.map((m) =>
        `<div class="sc-msg${m.from === 'me' ? '' : ' is-me'}" data-at="${m.at}" tabindex="0">${m.reply ? `<button type="button" class="ach-reply" data-goto="${m.reply.at}">${ICONS['Ответить']}<span><b>${c.messages.find((x) => x.at === m.reply.at)?.from === 'support' ? 'Поддержка' : 'Клиент'}:</b> ${emojiHtml(m.reply.text)}</span></button>` : ''}${m.text ? `<p>${emojiHtml(m.text)}</p>` : ''}${m.voice ? voiceHtml(m) : ''}${attachHtml(m)}<time>${m.by && m.by !== ME ? `${esc(m.by)} · ` : ''}${when(m.at)}${m.edited ? ' · изменено' : ''}</time></div>`).join('') || '<p class="sc-note">Напишите первым. Клиент увидит сообщение в чате на сайте</p>'}</div>`;
    // Прошлое обращение только читаем: отвечать нужно в текущем, его клиент и видит последним
    if (c.archived || c.closed) {
      recorder?.cancel();
      recorder = null;
      shown = '';
      talk.innerHTML = `${top}<p class="ach-past" role="status">Диалог завершён.${c.archived ? ' <a href="#chat/live">Перейти к последнему обращению</a>' : ' Чтобы продолжить, откройте обращение снова.'}</p>${c.archived ? '' : '<div class="ach-reopen"><button type="button" class="btn btn--primary" data-close-chat>Открыть снова</button></div>'}`;
      talk.querySelector('.ach-log').scrollTop = 1e6;
      return;
    }
    // Тот же диалог: обновляем только переписку, чтобы не сбить набор текста и запись голоса
    if (shown === id) {
      talk.querySelector('.ach-head').remove();
      talk.querySelector('.ach-log').remove();
      talk.insertAdjacentHTML('afterbegin', top);
    } else {
      recorder?.cancel();
      shown = id;
      talk.innerHTML = `${top}
      <form class="ach-form">
        <p class="ach-busy" role="status" hidden></p>
        <p class="sc-error" role="alert" hidden></p>
        <p class="ach-quote" hidden><span></span><button type="button" class="sc-ic" data-quote-remove aria-label="Не отвечать на сообщение">${icon('close')}</button></p>
        <p class="sc-file" hidden><span></span><button type="button" class="sc-ic" data-file-remove aria-label="Убрать файл">${icon('close')}</button></p>
        <div class="sc-row ach-composer"><textarea rows="2" placeholder="Ответ клиенту…" aria-label="Ответ клиенту"></textarea><div class="ach-composer__tools" data-chat-tools role="group" aria-label="Инструменты сообщения"><button type="button" class="sc-ic" data-replies title="Быстрые ответы" aria-label="Быстрые ответы">${icon('bolt')}</button><label class="sc-ic sc-attach" title="Прикрепить файл или вставить снимок Ctrl+V">${CLIP}<input type="file" accept="image/*,.pdf,.txt,.log" aria-label="Прикрепить файл"></label></div><button type="submit" class="sc-send" aria-label="Отправить" title="Отправить сообщение" disabled>${icon('arrowUp')}</button></div>
      </form>`;
      mountEmoji(talk.querySelector('.sc-row'));
      const error = talk.querySelector('.sc-error');
      recorder = mountRecorder({
        row: talk.querySelector('.sc-row'),
        separateControls: true,
        fail: (message) => {
          error.textContent = message;
          error.hidden = !message;
        },
        send: (record) => {
          try {
            answer(id, record);
          } catch {
            return false;
          }
          render();
        },
      });
    }
    const text = talk.querySelector('textarea');
    text.value = drafts[id] || '';
    grow(text);
    renderQuote();
    renderBusy();
    const log = talk.querySelector('.ach-log');
    log.scrollTop = log.scrollHeight;
  }

  // Заготовку вставляем в поле, чтобы её можно было поправить перед отправкой; начатый текст сохраняем
  const openReplies = createReplies((reply) => {
    const text = talk.querySelector('textarea');
    if (!text) return;
    text.value = drafts[openId()] = text.value.trim() ? `${text.value.trimEnd()}\n${reply}` : reply;
    saveDrafts();
    grow(text);
    text.focus();
  });
  function grow(text) {
    text.style.height = '';
    if (text.value) text.style.height = `${text.scrollHeight}px`;
    recorder?.sync(Boolean(fileInput()?.files.length));
  }
  const fileInput = () => talk.querySelector('.sc-attach input');
  function setFile(fail = '') {
    const input = fileInput();
    const f = input.files[0];
    const error = talk.querySelector('.sc-error');
    const row = talk.querySelector('.sc-file');
    if (f && f.size > 10 * 1024 * 1024) {
      input.value = '';
      error.textContent = 'Файл больше 10 МБ. Выберите другой.';
      error.hidden = false;
    } else if (!fail) error.hidden = true;
    row.hidden = !input.files.length;
    row.querySelector('span').textContent = input.files[0]?.name || '';
    recorder?.sync(input.files.length > 0);
  }

  function render() {
    renderBadge();
    if (root.hidden) return;
    renderList();
    renderTalk();
    requestAnimationFrame(alignHeaders);
  }
  function alignHeaders() {
    if (root.hidden || matchMedia('(max-width: 767px)').matches) {
      root.style.removeProperty('--ach-top-size');
      return;
    }
    const heights = [...root.querySelectorAll('.ach-find, .ach-head, .ach-info-head')].filter((el) => el.getClientRects().length).map((el) => {
      const style = getComputedStyle(el);
      const content = Math.max(0, ...[...el.children].map((x) => x.getBoundingClientRect().height));
      return content + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth);
    });
    root.style.setProperty('--ach-top-size', `${Math.max(...heights)}px`);
  }
  new ResizeObserver(() => requestAnimationFrame(alignHeaders)).observe(root);
  document.fonts.ready.then(alignHeaders);

  root.addEventListener('input', (e) => {
    if (e.target.matches('[type="search"]')) {
      query = e.target.value;
      renderList();
    } else if (e.target.matches('.ach-form textarea')) {
      sayBusy();
      drafts[openId()] = e.target.value;
      saveDrafts();
      grow(e.target);
    }
  });
  root.addEventListener('click', async (e) => {
    const picker = e.target.closest('[data-chat-choice]');
    if (picker) {
      const input = picker.parentElement.querySelector('input');
      if (['owner-filter', 'owner'].includes(input.name)) {
        staffDetails = await localStaff;
        if (!picker.isConnected) return;
        syncChoice(input);
      }
      const options = JSON.parse(picker.dataset.choices);
      openMenu(picker, picker.getAttribute('aria-label'), options.map(([, label]) => label), options.find(([id]) => id === input.value)?.[1], (label) => {
        input.value = options.find(([, text]) => text === label)[0];
        syncChoice(input);
        input.dispatchEvent(new Event('change', { bubbles: true }));
        requestAnimationFrame(() => root.querySelector(`[name="${input.name}"]`)?.parentElement.querySelector('[data-chat-choice]')?.focus({ preventScroll: true }));
      }, ['owner-filter', 'owner'].includes(input.name) ? staffPresentation : undefined);
      return;
    }
    if (e.target.closest('[data-filter]')) openFilter();
    if (e.target.closest('[data-filter-reset]')) { find = emptyFilter(); renderList(); }
    const goto = e.target.closest('[data-goto]');
    if (goto) {
      const source = talk.querySelector(`[data-at="${goto.dataset.goto}"]`);
      source?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      source?.classList.add('is-found');
      setTimeout(() => source?.classList.remove('is-found'), 1500);
    }
    if (e.target.closest('[data-quote-remove]')) { delete quotes[openId()]; renderQuote(); talk.querySelector('textarea').focus(); }
    // Из результата поиска открываем переписку сразу на найденном сообщении
    const hit = e.target.closest('.ach-row[data-hit]');
    if (hit) setTimeout(() => {
      const found = talk.querySelector(`[data-at="${hit.dataset.hit}"]`);
      found?.classList.add('is-found');
      found?.scrollIntoView({ block: 'center' });
    }, 120);
    const listActions = e.target.closest('[data-list-actions]');
    if (listActions) openActions(listActions, 'Действия', LIST_ACTIONS);
    const chatActions = e.target.closest('[data-chat-actions]');
    if (chatActions) openActions(chatActions, 'Обращение', CHAT_ACTIONS);
    if (e.target.closest('[data-new-chat]')) openNewChat();
    const chooser = e.target.closest('[data-choose]');
    if (chooser) {
      choosing = !choosing;
      selected.clear();
      chooser.setAttribute('aria-pressed', String(choosing));
      chooser.textContent = choosing ? 'Отмена' : 'Выбрать';
      renderList();
    }
    if (e.target.closest('[data-bulk-assign]') && selected.size) openTransfer([...selected]);
    if (e.target.closest('[data-bulk-close]') && selected.size) {
      for (const id of selected) setTicketStatus(id, 'closed');
      selected.clear();
      render();
    }
    if (e.target.closest('[data-transfer]')) openTransfer();
    if (e.target.closest('[data-unassign]')) {
      updateTicket(openId(), { owner: '' });
      render();
      if (phone.matches) toast('Назначение снято');
    }
    if (e.target.closest('[data-take]')) {
      updateTicket(openId(), { owner: ME });
      render();
      if (phone.matches) toast('Обращение у вас в работе');
    }
    const back = e.target.closest('.ach-back');
    if (back) { e.preventDefault(); goBack(back.hash); }
    if (e.target.closest('[data-info]') || (phone.matches && e.target.closest('.ach-identity'))) {
      const chat = `${base()}/${openId()}`;
      if (root.classList.contains('is-info')) goBack(chat);
      else location.hash = `${chat}/info`;
    }
    if (e.target.closest('[data-contacts-edit]')) openContacts();
    if (e.target.closest('[data-note-add]')) openNote();
    const del = e.target.closest('[data-note-del]');
    if (del) changeNotes((notes) => notes.splice(Number(del.dataset.noteDel), 1));
    const setTo = e.target.closest('[data-status-set]');
    if (setTo) {
      setStatus(setTo.dataset.statusSet);
      paintStatus();
      panel.close();
    }
    if (e.target.closest('[data-panel-close]')) panel.close();
    if (e.target.closest('[data-replies]')) openReplies();
    if (e.target.closest('[data-file-remove]')) { fileInput().value = ''; setFile(); talk.querySelector('textarea').focus(); }
    const closeRow = e.target.closest('[data-close-row]');
    if (closeRow) {
      const rowId = closeRow.dataset.closeRow;
      setTicketStatus(rowId, 'closed');
      // Закрыли открытый диалог прямо из списка: в центре снова пусто, пока не выберут другой
      if (rowId === openId() && !closeRow.classList.contains('is-reopen')) { location.hash = base(); return; }
      render();
      return;
    }
    if (e.target.closest('[data-close-chat]')) {
      setTicketStatus(openId(), current().closed ? 'work' : 'closed');
      render();
      talk.querySelector('[data-close-chat]')?.focus();
    }
  });
  root.addEventListener('keydown', (e) => {
    if (!e.target.matches('.ach-form textarea') || e.key !== 'Enter' || e.shiftKey || e.isComposing || matchMedia('(max-width: 767px)').matches) return;
    e.preventDefault();
    e.target.form.requestSubmit();
  });
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (e.target.closest('.ach-dialog')) {
      if (panel.onSubmit?.(e.target)) panel.close();
      return;
    }
    const id = openId();
    if (!e.target.isConnected || openId() !== id) return;
    const text = talk.querySelector('textarea');
    const value = text.value.trim();
    const attached = fileInput().files[0];
    text.focus();
    if (!value && !attached) return;
    const image = await shrinkImage(attached);
    answer(id, { text: value, ...(attached && { file: attached.name }), ...(image && { image }) });
    delete drafts[id];
    saveDrafts();
    render();
  });
  root.addEventListener('change', (e) => {
    if (e.target.matches('.sc-attach input')) setFile();
    if (e.target.name === 'owner-filter') {
      ownerFilter = e.target.value;
      selected.clear();
      renderList();
    }
    if (e.target.matches('[data-chat-select]')) {
      const id = e.target.dataset.chatSelect;
      const top = list.scrollTop;
      e.target.checked ? selected.add(id) : selected.delete(id);
      renderList();
      list.scrollTop = top;
      root.querySelector(`[data-chat-select="${id}"]`)?.focus({ preventScroll: true });
    }
    if (e.target.name === 'ticket-status') {
      setTicketStatus(openId(), e.target.value);
      render();
    }
    // Своя дата = свой период, готовый период очищает даты
    if (e.target.matches('.ach-dialog input[type="date"]')) {
      const period = e.target.form.elements.period;
      period.value = 'custom';
      syncChoice(period);
    }
    if (e.target.name === 'period' && e.target.value !== 'custom') e.target.form.elements.from.value = e.target.form.elements.to.value = '';
    if (e.target.name === 'after-reply') updateTicket(openId(), { afterReply: e.target.value });
  });
  root.addEventListener('paste', (e) => {
    if (!e.target.matches('.ach-form textarea')) return;
    const shot = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
    if (!shot) return;
    e.preventDefault();
    const box = new DataTransfer();
    box.items.add(shot);
    fileInput().files = box.files;
    setFile();
  });
  addEventListener('storage', (e) => {
    if (e.key === BUSY) return renderBusy();
    if (e.key === WORKFLOW_KEY && !root.hidden) return render();
    if (e.key === NOTES && !root.hidden) return renderInfo(current());
    if (e.key !== KEY) return;
    const n = incoming();
    if (n > heard) sound.play();
    heard = n;
    render();
  });

  // Время ожидания в карточках
  setInterval(() => { renderBadge(); if (!root.hidden && !list.contains(document.activeElement)) renderList(); }, MIN);
  // Админка меняет название вкладки при смене раздела: возвращаем число ждущих
  new MutationObserver(renderBadge).observe(document.querySelector('title'), { childList: true, characterData: true, subtree: true });
  new MutationObserver(() => {
    if (root.hidden) { recorder?.cancel(); }
  }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('pagehide', () => { recorder?.cancel(); });
  renderSound();
  renderBadge();
  let lastView = '';
  return () => {
    fit();
    render();
    if (lastView !== base()) listTop = 0;
    if (list.offsetParent) list.scrollTop = listTop;
    lastView = base();
  };
}
