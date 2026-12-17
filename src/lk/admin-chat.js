// «Чат»: ответы клиентам. Один диалог живой — его пишет виджет сайта в этом же браузере (frigate-support),
// остальные вымышленные. Сервер пока не подключён.
import { icon } from '../icons.js';
import { createChatSound } from '../chat-sound.js';
import { mountRecorder, voiceHtml } from '../chat-voice.js';
import { attachHtml } from '../chat-attach.js';
import { mountEmoji } from '../chat-emoji.js';
import { SPEAKER } from '../support-chat.js';
import { DEMO_BALANCE } from '../demo-account.js';
import site from '../data.json';
import { createReplies } from './admin-chat-replies.js';
import { LIST } from './admin-clients.js';
import { clientData } from './admin-client.js';
import { buildDemoProxies } from './proxy-demo-data.js';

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
const FILTERS = [['open', 'Открытые'], ['wait', 'Ждут ответа'], ['closed', 'Закрытые']];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const preview = (m) => m.text || (m.voice ? 'Голосовое сообщение' : m.image ? 'Снимок экрана' : m.file);
const last = (c) => c.messages.at(-1);
const waits = (c) => !c.closed && last(c).from === 'me';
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
const waitFrom = (c) => c.messages[c.messages.findLastIndex((m) => m.from !== 'me') + 1].at;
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
  if (id !== 'live') return fn(DEMO.find((c) => c.id === id));
  const s = liveState();
  if (!s) return;
  fn(s);
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function mountChat(root) {
  let filter = 'open';
  let query = '';
  const drafts = {};

  root.className = 'ach';
  root.innerHTML =
    `<div class="ach-side">
      <div class="ach-tools">
        <div class="ach-find"><input class="input" type="search" placeholder="Номер, e-mail, текст" aria-label="Поиск по всем обращениям: номер, e-mail, заказ или текст"><button type="button" class="sc-ic sc-mute ach-sound">${SPEAKER}</button></div>
        <div class="ach-filters" role="group" aria-label="Фильтр диалогов"></div>
      </div>
      <div class="ach-list"></div>
    </div>
    <section class="ach-talk" aria-label="Переписка"></section>
    <aside class="ach-info" aria-label="О клиенте" hidden></aside>`;
  const list = root.querySelector('.ach-list');
  const filters = root.querySelector('.ach-filters');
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
  const rub = (n) => `${n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`;
  const row = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  // Телефон копируется по нажатию (почта — просто текст); добавить или изменить можно то, чего нет в кабинете
  const contactRow = (label, kind, value, editable) => row(label,
    (!value ? '' : kind === 'mail' ? `<span class="ach-mail">${esc(value)}</span>` : `<button type="button" class="ach-copy" data-copy="${esc(value)}" title="Скопировать">${esc(value)}${icon('copy')}</button>`) +
    (editable ? `<button type="button" class="ach-link" data-contact-edit="${kind}" data-value="${esc(value)}">${value ? 'Изменить' : 'Добавить'}</button>` : ''));
  const CONTACTS = {
    phone: { key: PHONES, type: 'tel', label: 'Телефон клиента', sample: '+79001234567', error: 'Введите от 10 до 15 цифр', ok: (v) => /^\D*(\d\D*){10,15}$/.test(v) },
    mail: { key: MAILS, type: 'email', label: 'E-mail клиента', sample: 'client@example.com', error: 'Проверьте адрес', ok: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
  };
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
        <section class="ach-contacts"><h3>Контакты</h3><dl></dl>
          <form data-contact novalidate hidden><input maxlength="60"><p class="ach-hint" role="alert" hidden></p><button type="submit" class="btn btn--outline">Сохранить</button></form></section>
        <section><h3>Заметки</h3><ul class="ach-notes"></ul>
          <button type="button" class="btn btn--outline" data-note-add>Добавить заметку</button>
          <form data-note hidden><p class="ach-hint">Клиент её не увидит</p><textarea rows="2" maxlength="500" placeholder="Например: обещали замену до пятницы" aria-label="Новая заметка"></textarea><button type="submit" class="btn btn--outline">Добавить</button></form></section>`;
    }
    const a = about(c);
    const others = chats().filter((x) => x.email === c.email && x.id !== c.id);
    info.querySelector('.ach-facts').innerHTML =
      `<section><h3>Клиент</h3>${c.guest && a ? '<p class="ach-warn"><b>Не вошёл в аккаунт.</b> Личность не подтверждена: не отправляйте доступы и не меняйте ничего по этой просьбе.</p>' : ''}${a ? `<dl>${row('Баланс', rub(a.bal))}</dl>${a.id ? `<a class="btn btn--outline" href="#clients/${a.id}">Профиль клиента</a>` : ''}` : '<p class="ach-hint">Гость: кабинета с такой почтой нет</p>'}</section>` +
      (a ? `<section><h3>Последние заказы</h3><ul class="ach-orders">${a.orders.slice(0, 3).map((o) => `<li><b>№${o.no}</b><span>${o.paid ? 'Оплачен' : 'Не оплачен'}</span><p>${esc(o.item)}, ${o.qty} шт.</p></li>`).join('')}</ul></section>` : '') +
      (others.length ? `<section><h3>Другие обращения</h3><ul class="ach-others">${others.map((x) => `<li><a href="#chat/${x.id}">№${x.no} · ${esc(x.topic)}</a></li>`).join('')}</ul></section>` : '');
    const phone = read(PHONES, {})[c.email] ?? c.phone ?? a?.phone ?? '';
    info.querySelector('.ach-contacts dl').innerHTML =
      contactRow('E-mail', 'mail', c.email.includes('@') ? c.email : read(MAILS, {})[c.email] || '', !c.email.includes('@')) +
      contactRow('Телефон', 'phone', phone, true);
    info.querySelector('.ach-notes').innerHTML = (read(NOTES, {})[c.email] || []).map((n, i) =>
      `<li><p>${esc(n.text)}</p><span>${n.by === ME ? '' : `${esc(n.by)} · `}${when(n.at)}</span><button type="button" class="sc-ic" data-note-del="${i}" aria-label="Удалить заметку">${icon('trash')}</button></li>`).join('');
    syncNotes();
  }
  // Без заметок в колонке только кнопка: заголовок и поле появляются, когда нужны
  function syncNotes() {
    const form = info.querySelector('[data-note]');
    info.querySelector('[data-note-add]').hidden = !form.hidden;
    form.parentElement.querySelector('h3').hidden = form.hidden && !info.querySelector('.ach-notes li');
  }
  function toggleNote(open) {
    const form = info.querySelector('[data-note]');
    form.hidden = !open;
    syncNotes();
    (open ? form.querySelector('textarea') : info.querySelector('[data-note-add]')).focus();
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
  }

  function renderList() {
    const all = chats();
    const pick = { open: (c) => !c.closed, wait: waits, closed: (c) => c.closed };
    filters.innerHTML = FILTERS.map(([id, label]) =>
      `<button type="button" data-filter="${id}" aria-pressed="${!query.trim() && filter === id}">${label} <span>${all.filter(pick[id]).length}</span></button>`).join('');
    const q = query.trim().toLowerCase();
    // Поиск идёт по всей истории, в том числе по закрытым чатам, какой бы фильтр ни был выбран
    const rows = all.filter((c) => (q ? [c.email, c.order, c.topic, `№${c.no}`, ...c.messages.map((m) => m.text)].join(' ').toLowerCase().includes(q) : pick[filter](c)));
    list.innerHTML = rows.map((c) => {
      const [label, cls] = status(c);
      const m = last(c);
      return `<a class="ach-row${waits(c) ? ' is-wait' : ''}" href="#chat/${c.id}"${c.id === openId() ? ' aria-current="true"' : ''}>
        <span class="ach-row__top"><b>${esc(c.email)}</b><time>${when(m.at)}</time></span>
        <span class="ach-row__about">№${c.no} · ${esc(c.topic)}${c.guest ? ' · без входа' : ''}</span>
        <span class="ach-row__text">${m.from === 'me' ? '' : `${m.by && m.by !== ME ? esc(m.by) : 'Вы'}: `}${esc(preview(m))}</span>
        <span class="ach-row__status ${cls}">${label}</span></a>`;
    }).join('') || `<p class="ach-empty">${q ? 'Ничего не найдено' : filter === 'closed' ? 'Закрытых обращений нет' : 'Открытых обращений нет'}</p>`;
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
        <div class="sc-row"><button type="button" class="sc-ic" data-replies title="Быстрые ответы" aria-label="Быстрые ответы">${icon('bolt')}</button><textarea rows="1" placeholder="Ответ клиенту" aria-label="Ответ клиенту"></textarea><button type="submit" class="sc-send" aria-label="Отправить">${icon('send')}</button></div>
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
    grow(text);
    text.focus();
  });
  function grow(text) {
    text.style.height = '';
    if (text.value) text.style.height = `${text.scrollHeight}px`;
    recorder?.sync();
  }

  function render() {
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
      grow(e.target);
    }
  });
  root.addEventListener('click', (e) => {
    const f = e.target.closest('[data-filter]');
    if (f) {
      filter = f.dataset.filter;
      query = root.querySelector('[type="search"]').value = '';
      renderList();
      filters.querySelector(`[data-filter="${filter}"]`).focus();
    }
    if (e.target.closest('[data-info]')) root.classList.toggle('is-info');
    const copied = e.target.closest('[data-copy]');
    if (copied) navigator.clipboard?.writeText(copied.dataset.copy).then(() => {
      copied.classList.add('is-done');
      setTimeout(() => copied.classList.remove('is-done'), 1200);
    }, () => {});
    const edit = e.target.closest('[data-contact-edit]');
    if (edit) {
      const form = info.querySelector('[data-contact]');
      const rule = CONTACTS[edit.dataset.contactEdit];
      const input = form.querySelector('input');
      form.dataset.contact = edit.dataset.contactEdit;
      Object.assign(input, { type: rule.type, placeholder: rule.sample, value: edit.dataset.value });
      input.setAttribute('aria-label', rule.label);
      form.querySelector('.ach-hint').textContent = rule.error;
      form.querySelector('.ach-hint').hidden = true;
      form.hidden = false;
      input.focus();
    }
    if (e.target.closest('[data-note-add]')) toggleNote(true);
    const del = e.target.closest('[data-note-del]');
    if (del) changeNotes((notes) => notes.splice(Number(del.dataset.noteDel), 1));
    if (e.target.closest('[data-replies]')) openReplies();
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
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.matches('[data-contact]')) {
      const kind = e.target.dataset.contact;
      const rule = CONTACTS[kind];
      const value = e.target.querySelector('input').value.trim();
      // Пустое поле убирает значение
      const bad = value && !rule.ok(value);
      e.target.querySelector('.ach-hint').hidden = !bad;
      if (bad) return;
      localStorage.setItem(rule.key, JSON.stringify({ ...read(rule.key, {}), [infoFor]: value }));
      e.target.hidden = true;
      renderInfo(current());
      info.querySelector(`[data-contact-edit="${kind}"]`)?.focus();
      return;
    }
    if (e.target.matches('[data-note]')) {
      const note = e.target.querySelector('textarea');
      const words = note.value.trim();
      note.value = '';
      if (words) changeNotes((notes) => notes.push({ by: ME, text: words, at: Date.now() }));
      toggleNote(false); // пустая заметка просто закрывает поле
      return;
    }
    const id = openId();
    const text = talk.querySelector('textarea');
    const value = text.value.trim();
    text.focus();
    if (!value) return;
    answer(id, { text: value });
    delete drafts[id];
    render();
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
  setInterval(() => { if (!root.hidden && !list.contains(document.activeElement)) renderList(); }, MIN);
  renderSound();
  renderBadge();
  return render;
}
