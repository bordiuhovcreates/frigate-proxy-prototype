// Виджет поддержки: кнопка и окно на всех страницах, кроме админки.
// Клиенту Telegram не нужен; операторы будут отвечать из Telegram через сервер (пока не подключён),
// поэтому переписка хранится только в этом браузере.
import './support-chat.css';
import { mountEmoji } from './chat-emoji.js';
import { emojiHtml } from './chat-emoji-assets.js';
import { icon } from './icons.js';
import { chatIcon } from './chat-icon-assets.js';
import { createChatSound } from './chat-sound.js';
import { mountRecorder, voiceHtml } from './chat-voice.js';
import { attachHtml, shrinkImage } from './chat-attach.js';
import { support } from './data.json';
import { getStatus, onStatus, statusLine, noticeLine, AUTOREPLY, applySchedule } from './chat-presence.js';

const KEY = 'frigate-support';
const TOPICS = ['Оплата', 'Прокси не работает', 'Замена и возврат', 'Партнёрам', 'Другое'];
const PROXY_TOPIC = TOPICS[1];
// Вопросы из общего FAQ под тему: [раздел, номер вопроса]
const HINTS = {
  'Оплата': [['pay', 0], ['before', 8], ['pay', 8]],
  'Прокси не работает': [['setup', 4], ['setup', 3], ['rules', 7]],
  'Замена и возврат': [['pay', 5], ['pay', 1], ['pay', 2]],
  'Партнёрам': [['pay', 6], ['pay', 3]],
  'Другое': [['setup', 0], ['test', 0], ['setup', 8]],
};
const FIRST_NO = 1044; // номер обращения; на сайте его выдаёт сервер
const MAX_FILE = 10 * 1024 * 1024;
export const SPEAKER = '<svg class="sc-mute__on" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M20.8,4.293A1,1,0,0,0,19.39,5.707a8.911,8.911,0,0,1,0,12.586A1,1,0,1,0,20.8,19.707,10.911,10.911,0,0,0,20.8,4.293Z"/><path d="M18.093,7.293a1,1,0,1,0-1.414,1.414,4.664,4.664,0,0,1,0,6.586,1,1,0,1,0,1.414,1.414A6.665,6.665,0,0,0,18.093,7.293Z"/><path d="M13.819.207A12.055,12.055,0,0,0,6.268,5H5a5.006,5.006,0,0,0-5,5v4a5.006,5.006,0,0,0,5,5H6.269a12.051,12.051,0,0,0,7.55,4.793A1,1,0,0,0,15,22.81V1.19A1,1,0,0,0,13.819.207Z"/></svg><svg class="sc-mute__off" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="m13.644.418c-.228-.19-.529-.268-.821-.215-3.001.555-5.754,2.302-7.554,4.794h-.271C2.241,4.998-.002,7.241-.002,9.998v4.005C-.002,16.76,2.241,19.003,4.998,19.003h.271c1.802,2.495,4.555,4.243,7.554,4.794.06.011.121.017.181.017.232,0,.459-.081.64-.231.228-.19.36-.472.36-.769V1.187c0-.297-.131-.579-.36-.769Zm10.089,13.875c.391.391.391,1.023,0,1.414-.195.195-.451.293-.707.293s-.512-.098-.707-.293l-2.293-2.293-2.293,2.293c-.195.195-.451.293-.707.293s-.512-.098-.707-.293c-.391-.391-.391-1.023,0-1.414l2.293-2.293-2.293-2.293c-.391-.391-.391-1.023,0-1.414s1.023-.391,1.414,0l2.293,2.293,2.293-2.293c.391-.391,1.023-.391,1.414,0s.391,1.023,0,1.414l-2.293,2.293,2.293,2.293Z"/></svg>';
export const CLIP = chatIcon('attachment');

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(s?.messages)) return { past: [], no: FIRST_NO, ...s };
  } catch {}
  return { topic: '', email: '', messages: [], seen: 0, past: [], no: FIRST_NO };
}

export function mountSupportChat() {
  if (/\/lk\/admin(\.html)?$/.test(location.pathname)) return;
  const inCabinet = location.pathname.includes('/lk/');
  const signedIn = () => inCabinet || Boolean(localStorage.getItem('frigate-auth'));

  const root = document.createElement('div');
  root.className = 'sc';
  root.innerHTML =
    `<button type="button" class="sc-fab" aria-expanded="false" aria-controls="sc-panel">${icon('commentAltDots')}<span class="sc-fab__down">${icon('chevron')}</span><b class="sc-badge" hidden></b></button>` +
    `<section class="sc-panel" id="sc-panel" role="dialog" aria-labelledby="sc-title" hidden>
      <header class="sc-head">
        <div><h2 class="sc-title" id="sc-title">Поддержка Frigate&nbsp;Proxy</h2><p class="sc-status"><i class="sc-dot" aria-hidden="true"></i><span></span></p></div>
        <button type="button" class="sc-ic sc-mute">${SPEAKER}</button>
        <button type="button" class="sc-ic sc-close" aria-label="Закрыть чат">${icon('close')}</button>
      </header>
      <div class="sc-log" aria-live="polite" tabindex="0" aria-label="Сообщения"></div>
      <div class="sc-done" hidden></div>
      <form class="sc-form" novalidate>
        <fieldset class="sc-topics"><legend>Тема обращения</legend>${TOPICS.map((t) => `<label><input type="radio" name="sc-topic" value="${t}"><span>${t}</span></label>`).join('')}</fieldset>
        <label class="sc-email"><span>E-mail для ответа</span><input type="email" autocomplete="email" placeholder="you@example.com"></label>
        <p class="sc-error" role="alert" hidden></p>
        <p class="sc-away" role="status" hidden></p>
        <p class="sc-file" hidden><span></span><button type="button" class="sc-ic" aria-label="Убрать файл">${icon('close')}</button></p>
        <div class="sc-row">
          <label class="sc-ic sc-attach" title="Прикрепить файл или вставить снимок Ctrl+V">${CLIP}<input type="file" accept="image/*,.pdf,.txt,.log" aria-label="Прикрепить файл"></label>
          <textarea rows="1" placeholder="Напишите сообщение" aria-label="Сообщение"></textarea>
          <button type="submit" class="sc-send" aria-label="Отправить">${icon('send')}</button>
        </div>
      </form>
    </section>`;
  document.body.append(root);
  mountEmoji(root.querySelector('.sc-row'));

  const q = (s) => root.querySelector(s);
  const paintStatus = (status) => {
    const line = q('.sc-status');
    line.dataset.status = status;
    line.querySelector('span').textContent = statusLine(status, support.responseMinutes);
    const away = q('.sc-away');
    away.textContent = noticeLine(status);
    away.hidden = !away.textContent;
  };
  applySchedule();
  setInterval(() => { applySchedule(); paintStatus(getStatus()); }, 60000);
  paintStatus(getStatus());
  onStatus(paintStatus);
  const fab = q('.sc-fab');
  const panel = q('.sc-panel');
  const log = q('.sc-log');
  const form = q('.sc-form');
  const topics = q('.sc-topics');
  const emailBox = q('.sc-email');
  const email = emailBox.querySelector('input');
  const text = q('textarea');
  const file = q('.sc-attach input');
  const fileRow = q('.sc-file');
  const error = q('.sc-error');
  const phone = matchMedia('(max-width: 767px)');
  let state = load();
  const done = q('.sc-done');
  let opener = fab;
  let starting = false; // клиент нажал «Новый вопрос» после закрытого обращения
  let faq = null;

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  };
  const fail = (message, field) => {
    error.textContent = message;
    error.hidden = !message;
    field?.focus();
  };

  function bubble(m) {
    const el = document.createElement('div');
    el.className = `sc-msg${m.from === 'me' ? ' is-me' : ''}`;
    if (m.reply) el.append(Object.assign(document.createElement('p'), { className: 'sc-quote', innerHTML: emojiHtml(m.reply.text) }));
    if (m.text) el.append(Object.assign(document.createElement('p'), { innerHTML: emojiHtml(m.text) }));
    if (m.voice) el.insertAdjacentHTML('beforeend', voiceHtml(m));
    el.insertAdjacentHTML('beforeend', attachHtml(m));
    el.append(Object.assign(document.createElement('time'), {
      textContent: new Date(m.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
        + (m.from === 'me' && state.readAt && m.at <= state.readAt ? ' · Прочитано' : '')
        + (m.edited ? ' · Изменено' : ''),
    }));
    return el;
  }

  // Следующее сообщение начнёт новое обращение
  const fresh = () => !state.messages.length || Boolean(state.closed);

  // Ответы из FAQ по выбранной теме: часть вопросов решается без ожидания
  const siteRoot = inCabinet || location.pathname.includes('/blog/') ? '../' : './';
  const line = (s) => {
    const p = document.createElement('p');
    String(s).split(/(\[[^\]|]+\|[^\]]+\])/).forEach((part) => {
      const link = part.match(/^\[([^|]+)\|(.+)\]$/);
      if (link) p.append(Object.assign(document.createElement('a'), { textContent: link[1], href: link[2].replace(/^\.\//, siteRoot) }));
      else p.append(part);
    });
    return p;
  };
  function hints() {
    const topic = fresh() && topics.querySelector('input:checked')?.value;
    if (!topic) return [];
    if (!faq) {
      import('./faq-data.js').then((m) => { faq = m.default; render(); }, () => {});
      return [];
    }
    const box = document.createElement('div');
    box.className = 'sc-hints';
    box.append(Object.assign(document.createElement('p'), { textContent: 'Частые вопросы по теме' }));
    const list = document.createElement('div');
    list.className = 'sc-hints__list';
    box.append(list);
    HINTS[topic].forEach(([group, n]) => {
      const item = faq.find(([id]) => id === group)?.[2][n];
      if (!item) return;
      const d = document.createElement('details');
      d.name = 'sc-faq'; // открыт один ответ
      const title = document.createElement('summary');
      title.innerHTML = `<span></span>${icon('chevron')}`;
      title.firstChild.textContent = item[0];
      d.append(title, ...item[1].flat().map(line));
      list.append(d);
    });
    return [box];
  }
  // Закрытое обращение: вместо поля ввода итог, оценка и одна кнопка
  function renderDone() {
    const on = Boolean(state.closed) && !starting;
    form.hidden = on;
    done.hidden = !on;
    done.innerHTML = on ? `<p class="sc-done__title">Обращение №${state.no} закрыто</p>
      ${state.rate ? '<p class="sc-done__thanks">Спасибо за оценку!</p>' : '<div class="sc-rate"><p>Мы помогли?</p><button type="button" data-rate="yes">Да</button><button type="button" data-rate="no">Нет</button></div>'}
      <button type="button" class="btn btn--primary sc-new">Новый вопрос</button>` : '';
  }

  const unreadCount = () => state.messages.filter((m) => m.from !== 'me').length - (state.seen || 0);
  // Клиент ушёл в другую вкладку или свернул чат: в названии вкладки видно, что поддержка ответила
  const baseTitle = document.title.replace(/^\(\d+\) Ответ от поддержки · /, '');
  const paintTitle = () => {
    const n = unreadCount();
    document.title = n > 0 && (panel.hidden || document.hidden) ? `(${n}) Ответ от поддержки · ${baseTitle}` : baseTitle;
  };
  document.addEventListener('visibilitychange', paintTitle);
  function render() {
    const hello = bubble({ text: 'Здравствуйте! Выберите тему и напишите, чем помочь.', at: (!starting && (state.past[0] || state).messages[0]?.at) || Date.now() });
    const mark = (t) => Object.assign(document.createElement('p'), { className: 'sc-note', textContent: `Обращение №${t.no} · ${t.topic}` });
    // Новый вопрос начинаем с чистого окна, история вернётся после отправки
    if (starting) log.replaceChildren(hello);
    else log.replaceChildren(hello, ...[...state.past, ...(state.messages.length ? [state] : [])].flatMap((t) => [mark(t), ...t.messages.filter((m) => m.text || m.voice || m.file || m.image).map(bubble)]));
    renderDone();
    if (!state.closed && state.messages.at(-1)?.from === 'me') {
      const note = document.createElement('p');
      note.className = 'sc-note';
      note.textContent = !signedIn() && state.email
        ? `Отправлено. Ответим здесь и напишем на ${state.email}.`
        : 'Отправлено. Ответим здесь.';
      log.append(note);
    }
    if (!form.hidden) log.append(...hints());
    // Тему и почту спрашиваем один раз, в начале разговора
    // О каком прокси речь, просим написать сразу, чтобы не переспрашивать
    text.placeholder = fresh() && topics.querySelector('input:checked')?.value === PROXY_TOPIC ? 'Номер заказа или IP прокси' : 'Напишите сообщение';
    grow();
    topics.hidden = !fresh();
    emailBox.hidden = !fresh() || Boolean(state.email) || signedIn();
    const unread = unreadCount();
    const badge = q('.sc-badge');
    badge.hidden = unread <= 0 || !panel.hidden;
    badge.textContent = unread > 9 ? '9+' : unread;
    fab.setAttribute('aria-label', !panel.hidden ? 'Свернуть чат' : unread > 0 ? `Чат, новых ответов: ${unread}` : 'Чат с поддержкой');
    paintTitle();
    log.scrollTop = log.scrollHeight;
  }

  function markSeen() {
    state.seen = state.messages.filter((m) => m.from !== 'me').length;
    save();
  }

  // Телефон: окно на весь экран, поле ввода держим над виртуальной клавиатурой
  function fit() {
    const vv = window.visualViewport;
    const on = !panel.hidden && phone.matches && vv;
    panel.style.height = on ? `${vv.height}px` : '';
    panel.style.top = on ? `${vv.offsetTop}px` : '';
  }

  function toggle(open, from) {
    if (open && from) opener = from;
    panel.hidden = !open;
    if (!open) recorder.cancel();
    fab.setAttribute('aria-expanded', String(open));
    fab.setAttribute('aria-label', open ? 'Свернуть чат' : 'Чат с поддержкой');
    // Телефон: останавливаем плавную прокрутку, иначе блокировка страницы прерывает её и окно рисуется со сдвигом
    if (open && phone.matches) window.scrollTo({ top: window.scrollY, behavior: 'instant' });
    document.body.classList.toggle('sc-open', open);
    fit();
    if (open) markSeen();
    render();
    // На телефоне не поднимаем клавиатуру сами
    if (open) (phone.matches || form.hidden ? q('.sc-close') : text).focus();
    else (opener.isConnected && opener.getClientRects().length ? opener : fab).focus();
  }

  function setFile() {
    const f = file.files[0];
    if (f && f.size > MAX_FILE) {
      file.value = '';
      fail('Файл больше 10 МБ. Выберите другой.');
    } else fail('');
    fileRow.hidden = !file.files.length;
    fileRow.querySelector('span').textContent = file.files[0]?.name || '';
    recorder.sync(extra());
  }
  const extra = () => file.files.length > 0;

  const grow = () => {
    text.style.height = '';
    if (text.value || text.scrollHeight > text.clientHeight) text.style.height = `${text.scrollHeight}px`;
  };

  fab.addEventListener('click', () => toggle(panel.hidden, fab));
  q('.sc-close').addEventListener('click', () => toggle(false));
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-chat-open], [data-open-chat]');
    if (!trigger) return;
    e.preventDefault();
    toggle(true, trigger);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden && !e.defaultPrevented && !document.querySelector('dialog[open]')) toggle(false);
  });
  file.addEventListener('change', setFile);
  fileRow.querySelector('button').addEventListener('click', () => {
    file.value = '';
    setFile();
    text.focus();
  });
  // Снимок экрана можно вставить прямо в поле
  text.addEventListener('paste', (e) => {
    const shot = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
    if (!shot) return;
    e.preventDefault();
    const box = new DataTransfer();
    box.items.add(shot);
    file.files = box.files;
    setFile();
  });
  done.addEventListener('click', (e) => {
    if (e.target.closest('.sc-new')) {
      starting = true;
      render();
      topics.querySelector('input').focus({ preventScroll: true });
      return;
    }
    const rate = e.target.closest('[data-rate]');
    if (!rate) return;
    state.rate = rate.dataset.rate;
    save();
    render();
    done.querySelector('.sc-new').focus({ preventScroll: true });
  });
  text.addEventListener('input', () => { grow(); fail(''); recorder.sync(extra()); });
  email.addEventListener('input', () => fail(''));
  topics.addEventListener('change', () => { fail(''); render(); });
  text.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || phone.matches || e.isComposing) return;
    e.preventDefault();
    form.requestSubmit();
  });
  // Первое сообщение: сначала тема и, для гостя, почта
  function ready() {
    if (!fresh()) return true;
    const topic = topics.querySelector('input:checked')?.value;
    if (!topic) return fail('Выберите тему обращения.', topics.querySelector('input')), false;
    if (!signedIn() && !state.email && !/^\S+@\S+\.\S+$/.test(email.value.trim())) return fail('Укажите e-mail, чтобы получить ответ.', email), false;
    return true;
  }
  // Закрытое обращение остаётся в истории, новое получает свой номер и тему
  function begin() {
    if (!fresh()) return;
    if (state.messages.length) {
      const { no, topic, email: mail, guest, messages, rate } = state;
      state.past.push({ no, topic, email: mail, guest, messages, rate });
      state.no = no + 1;
    }
    const picked = topics.querySelector('input:checked');
    state.topic = picked?.value || state.topic || 'Другое'; // обращение могли закрыть, пока клиент отправлял
    if (picked) picked.checked = false;
    starting = false;
    if (!signedIn()) state.email ||= email.value.trim();
    Object.assign(state, { messages: [], seen: 0, closed: false, rate: '' });
  }
  function push(message) {
    const was = structuredClone(state);
    begin();
    state.guest = !signedIn(); // оператор видит, писал человек из кабинета или без входа
    state.messages.push({ from: 'me', text: '', file: '', ...message, at: Date.now() });
    // Мы не в сети: один раз за час отвечаем автоматически, чтобы клиент знал, что его услышали
    const away = AUTOREPLY[getStatus()];
    if (away && !state.messages.some((m) => m.auto && Date.now() - m.at < 3600000)) state.messages.push({ from: 'support', by: 'Автоответ', auto: true, text: away, file: '', at: Date.now() });
    if (!save()) {
      state = was;
      render();
      return false;
    }
    return true;
  }
  let sending = false;
  const recorder = mountRecorder({
    row: q('.sc-row'),
    before: ready,
    fail,
    send: (record) => {
      if (!push(record)) return false;
      render();
    },
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const value = text.value.trim();
    const attached = file.files[0];
    if (sending || !ready()) return;
    if (!value && !attached) return fail('Напишите сообщение.', text);
    sending = true;
    const image = await shrinkImage(attached);
    sending = false;
    if (!push({ text: value, file: attached?.name || '', ...(image && { image }) })) return fail('Не удалось отправить: в браузере закончилось место.', text);
    text.value = '';
    file.value = '';
    setFile();
    grow();
    render();
    text.focus();
  });

  // Звук, когда поддержка ответила: слышен и при закрытом окне чата
  const mute = q('.sc-mute');
  const sound = createChatSound({ key: 'frigate-support-sound', onChange: () => renderMute() });
  function renderMute() {
    const off = sound.state() === 'off';
    const label = off ? 'Включить звук ответов' : 'Выключить звук ответов';
    mute.classList.toggle('is-off', off);
    mute.setAttribute('aria-label', label);
    mute.title = label;
  }
  mute.addEventListener('click', () => sound.toggle(sound.state() === 'off'));
  renderMute();
  const replies = () => state.messages.filter((m) => m.from !== 'me').length;

  // Ответ оператора или сообщение из другой вкладки
  addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const before = replies();
    state = load();
    if (!state.closed) starting = false;
    else if (!starting) recorder.cancel();
    if (replies() > before) sound.play();
    if (!panel.hidden) markSeen();
    render();
  });
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);
  phone.addEventListener('change', fit);

  render();
  if (/\/lk\/support(\.html)?$/.test(location.pathname) && location.hash === '#chat') toggle(true);
}
