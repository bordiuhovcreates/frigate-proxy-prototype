// «Чат»: ответы клиентам. Один диалог живой — его пишет виджет сайта в этом же браузере (frigate-support),
// остальные вымышленные. Сервер пока не подключён.
import { icon } from '../icons.js';
import { createChatSound } from '../chat-sound.js';
import { mountRecorder, voiceHtml } from '../chat-voice.js';
import { attachHtml, shrinkImage } from '../chat-attach.js';
import { mountEmoji } from '../chat-emoji.js';
import { SPEAKER, CLIP } from '../support-chat.js';
import { DEMO_BALANCE } from '../demo-account.js';
import site from '../data.json';
import { createReplies } from './admin-chat-replies.js';
import { STATUSES, getStatus, setStatus, onStatus, autoAway } from '../chat-presence.js';
import { openMenu } from './shell.js';
import { LIST } from './admin-clients.js';
import { clientData } from './admin-client.js';
import { buildDemoProxies } from './proxy-demo-data.js';
import { reportChats } from './admin-support-data.js';

const KEY = 'frigate-support';
const PHONES = 'frigate-chat-phones'; // телефоны, которые вписали операторы
const MAILS = 'frigate-chat-mails'; // и почты тех, у кого в кабинете её нет
const NOTES = 'frigate-chat-notes'; // заметки хранятся отдельно от переписки: клиенту их не отдаём
const BUSY = 'frigate-chat-busy';
const ME = 'Оператор'; // на сервере имя берётся из входа: по нему подписаны ответы коллеги и «сейчас отвечает»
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
    const chat = DEMO.find(c => c.id === id);
    const wasClosed = chat?.closed;
    fn(chat);
    if (chat?.events && wasClosed !== chat.closed) {
      chat.events.push({ type: chat.closed ? 'closed' : 'reopened', at: Date.now() });
    }
    return;
  }
  const s = liveState();
  if (!s) return;
  fn(s);
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function mountChat(root) {
  let query = '';
  // Недописанные ответы и «прочитано» живут в браузере: после перехода к другому клиенту и после обновления страницы не теряются
  const drafts = read('frigate-chat-drafts', {});
  const seen = read('frigate-chat-seen', {});
  const saveDrafts = () => localStorage.setItem('frigate-chat-drafts', JSON.stringify(Object.fromEntries(Object.entries(drafts).filter(([, v]) => v && v.trim()))));
  const markSeen = (id) => { seen[id] = Date.now(); localStorage.setItem('frigate-chat-seen', JSON.stringify(seen)); };

  root.className = 'ach';
  root.innerHTML =
    `<div class="ach-side">
      <div class="ach-tools">
        <div class="ach-find"><input class="input" type="search" placeholder="Номер, e-mail, текст" aria-label="Поиск по всем обращениям: номер, e-mail, заказ или текст"><button type="button" class="ach-status" aria-haspopup="dialog"><i class="sc-dot" aria-hidden="true"></i></button><button type="button" class="sc-ic sc-mute ach-sound">${SPEAKER}</button></div>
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
  const talk = root.querySelector('.ach-talk');
  const info = root.querySelector('.ach-info');
  const openId = () => {
    const [section, id, clientId] = location.hash.split('/');
    if (section !== '#chat') return '';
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
  // Почта и телефон — просто текст; меняются вместе одной кнопкой в заголовке, адрес входа клиента при этом не меняется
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
      info.innerHTML = `<button type="button" class="btn btn--outline ach-info__back" data-info>К переписке</button>
        <div class="ach-facts"></div>
        <section class="ach-contacts"><header><h3>Контакты</h3><button type="button" class="ach-link" data-contacts-edit aria-label="Изменить контакты">Изменить</button></header><dl></dl></section>
        <section><h3>Заметки</h3><ul class="ach-notes"></ul>
          <button type="button" class="btn btn--outline" data-note-add>Добавить заметку</button></section>`;
    }
    const a = about(c);
    const others = chats().filter((x) => x.email === c.email && x.id !== c.id);
    info.querySelector('.ach-facts').innerHTML =
      `<section aria-label="Клиент">${c.guest || !a ? '<h3>Клиент</h3>' : ''}${c.guest && a ? '<p class="ach-warn"><b>Не вошёл в аккаунт.</b> Личность не подтверждена: не отправляйте доступы и не меняйте ничего по этой просьбе.</p>' : ''}${a ? `${a.id ? `<a class="btn btn--outline" href="#clients/${a.id}">Профиль клиента</a>` : ''}` : '<p class="ach-hint">Гость: кабинета с такой почтой нет</p>'}</section>` +
      (others.length ? `<section><h3>Другие обращения</h3><ul class="ach-others">${others.map((x) => `<li><a href="#chat/${x.id}">№${x.no} · ${esc(x.topic)}</a></li>`).join('')}</ul></section>` : '');
    const { mail, phone } = contacts(c);
    info.querySelector('.ach-contacts dl').innerHTML = contactRow('E-mail', mail) + contactRow('Телефон', phone);
    info.querySelector('.ach-notes').innerHTML = (read(NOTES, {})[c.email] || []).map((n, i) =>
      `<li><p>${esc(n.text)}</p><span>${n.by === ME ? '' : `${esc(n.by)} · `}${when(n.at)}</span><button type="button" class="sc-ic" data-note-del="${i}" aria-label="Удалить заметку">${icon('trash')}</button></li>`).join('');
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
    panel.querySelector(focus || 'textarea, input')?.focus({ preventScroll: true });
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
  function openStatus() {
    const now = getStatus();
    openPanel({ title: 'Статус поддержки',
      body: `<div class="ach-opts" role="radiogroup" aria-label="Статус поддержки">${Object.entries(STATUSES).map(([k, x]) => `<button type="button" class="ach-opt" role="radio" aria-checked="${k === now}" data-status-set="${k}"><span><b>${x.label}</b><small>${x.hint}</small></span>${k === now ? icon('checkCircle') : ''}</button>`).join('')}</div>` });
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
    const rows = all.filter((c) => (q ? [c.email, c.order, c.topic, `№${c.no}`, ...c.messages.map((m) => m.text)].join(' ').toLowerCase().includes(q) : !c.closed))
      // Сверху тот, кто ждёт дольше всех, ниже остальные по времени последнего сообщения
      .sort((a, b) => longest(a) - longest(b) || last(b).at - last(a).at);
    list.innerHTML = rows.map((c) => {
      const [label, cls] = status(c);
      const m = last(c);
      const close = c.archived ? '' : c.closed
        ? `<button type="button" class="ach-row-close is-reopen" data-close-row="${c.id}" aria-label="Открыть обращение №${c.no}">Открыть снова</button>`
        : `<button type="button" class="ach-row-close" data-close-row="${c.id}" title="Закрыть обращение" aria-label="Закрыть обращение №${c.no}">${icon('circleXmark')}</button>`;
      return `<div class="ach-item"><a class="ach-row${waits(c) ? ' is-wait' : ''}" href="#chat/${c.id}"${c.id === openId() ? ' aria-current="true"' : ''}>
        <span class="ach-row__top"><b>${esc(c.email)}</b></span>
        <span class="ach-row__about">№${c.no} · ${esc(c.topic)}${c.guest ? ' · без входа' : ''}</span>
        <span class="ach-row__text">${drafts[c.id] && drafts[c.id].trim() && c.id !== openId() ? `<em class="ach-draft">Черновик:</em> ${esc(drafts[c.id].trim())}` : `${m.from === 'me' ? '' : `${m.by && m.by !== ME ? esc(m.by) : 'Вы'}: `}${esc(preview(m))}`}</span>
        <span class="ach-row__foot"><span class="ach-row__status ${cls}">${label}</span><time title="Время последнего сообщения">${when(m.at)}</time></span></a>${close}</div>`;
    }).join('') || `<p class="ach-empty">${q ? 'Ничего не найдено' : 'Обращений в работе нет'}</p>`;
  }

  let recorder = null;
  let shown = ''; // диалог, для которого построена форма ответа
  const answer = (id, message) => change(id, (c) => {
    c.messages.push({ from: 'support', by: ME, text: '', file: '', ...message, at: Date.now() });
    c.closed = false;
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
    if (!c) root.classList.remove('is-info');
    root.classList.toggle('is-open', Boolean(c));
    if (!c) {
      recorder?.cancel();
      recorder = null;
      shown = '';
      talk.innerHTML = '<p class="ach-empty">Выберите диалог слева, чтобы прочитать и ответить</p>';
      return;
    }
    const top = `<header class="ach-head">
        <a class="sc-ic ach-back" href="#chat" aria-label="К списку диалогов">${icon('arrowLeft')}</a>
        <div><h2>${esc(c.email)}</h2><p>№${c.no} · ${esc(c.topic)}${c.order ? ` · Заказ ${esc(c.order)}` : ''}${c.guest ? ' · без входа' : ''}</p></div>
        <button type="button" class="btn btn--outline ach-about" data-info>О клиенте</button>
        ${c.archived || !c.messages.length ? '' : `<button type="button" class="btn btn--outline" data-close-chat>${c.closed ? 'Открыть снова' : 'Закрыть обращение'}</button>`}
      </header>
      <div class="sc-log ach-log" tabindex="0" aria-label="Сообщения">${c.messages.map((m) =>
        `<div class="sc-msg${m.from === 'me' ? '' : ' is-me'}">${m.text ? `<p>${esc(m.text)}</p>` : ''}${m.voice ? voiceHtml(m) : ''}${attachHtml(m)}<time>${m.by && m.by !== ME ? `${esc(m.by)} · ` : ''}${when(m.at)}</time></div>`).join('') || '<p class="sc-note">Напишите первым. Клиент увидит сообщение в чате на сайте</p>'}</div>`;
    // Прошлое обращение только читаем: отвечать нужно в текущем, его клиент и видит последним
    if (c.archived) {
      recorder?.cancel();
      recorder = null;
      shown = '';
      talk.innerHTML = `${top}<p class="ach-past">Это закрытое обращение. <a href="#chat/live">Перейти к последнему</a></p>`;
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
        <p class="sc-file" hidden><span></span><button type="button" class="sc-ic" data-file-remove aria-label="Убрать файл">${icon('close')}</button></p>
        <div class="sc-row"><button type="button" class="sc-ic" data-replies title="Быстрые ответы" aria-label="Быстрые ответы">${icon('bolt')}</button><label class="sc-ic sc-attach" title="Прикрепить файл или вставить снимок Ctrl+V">${CLIP}<input type="file" accept="image/*,.pdf,.txt,.log" aria-label="Прикрепить файл"></label><textarea rows="1" placeholder="Ответ клиенту" aria-label="Ответ клиенту"></textarea><button type="submit" class="sc-send" aria-label="Отправить">${icon('send')}</button></div>
      </form>`;
      mountEmoji(talk.querySelector('.sc-row'));
      const error = talk.querySelector('.sc-error');
      recorder = mountRecorder({
        row: talk.querySelector('.sc-row'),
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
    // В общий список добавляем только открытые из отчёта примеры.
    const sample = reportChats.find(c => location.hash === '#chat/' + c.id);
    if (sample && !DEMO.includes(sample)) DEMO.push(sample);
    renderBadge();
    if (root.hidden) return;
    renderList();
    renderTalk();
  }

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
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-info]')) root.classList.toggle('is-info');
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
      change(rowId, (c) => { c.closed = !c.closed; c.rate = ''; });
      // Закрыли открытый диалог прямо из списка: в центре снова пусто, пока не выберут другой
      if (rowId === openId() && !closeRow.classList.contains('is-reopen')) { location.hash = '#chat'; return; }
      render();
      return;
    }
    if (e.target.closest('[data-close-chat]')) {
      change(openId(), (c) => { c.closed = !c.closed; c.rate = ''; });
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
  root.addEventListener('change', (e) => { if (e.target.matches('.sc-attach input')) setFile(); });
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
  renderSound();
  renderBadge();
  return render;
}
