// Chrome распознаёт речь, отдельная локальная модель восстанавливает пунктуацию.
// Результат остаётся черновиком и никогда не отправляется автоматически.
import { icon } from './icons.js';
import { chatIcon } from './chat-icon-assets.js';
import './chat-dictation.css';

const clean = text => String(text).replace(/[ \t]+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
const SYMBOL = chatIcon('microphone');

export function mountDictation({ row, button, before = () => {}, fail }) {
  const text = row.querySelector('textarea');
  const tools = row.querySelector('[data-chat-tools]');
  button.classList.add('cd-btn');
  button.innerHTML = SYMBOL;
  button.setAttribute('aria-label', 'Голосовой ввод');
  button.setAttribute('aria-pressed', 'false');
  button.title = 'Голосовое сообщение или надиктовка текста';
  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'sc-ic cd-cancel';
  cancelButton.hidden = true;
  cancelButton.title = 'Отменить надиктовку';
  cancelButton.setAttribute('aria-label', cancelButton.title);
  cancelButton.innerHTML = icon('close');
  const announcement = document.createElement('span');
  announcement.className = 'cd-announcement';
  announcement.setAttribute('role', 'status');
  tools.append(cancelButton, announcement);
  text.spellcheck = true;
  text.setAttribute('autocorrect', 'on');
  text.setAttribute('autocapitalize', 'sentences');
  let session = null;
  let writing = false;

  function write(value, cursor) {
    writing = true;
    text.value = value;
    text.setSelectionRange(cursor, cursor);
    text.dispatchEvent(new Event('input', { bubbles: true }));
    text.scrollTop = text.scrollHeight;
    writing = false;
  }
  function release(current) {
    if (session !== current) return;
    session = null;
    clearTimeout(current.timeout);
    row.classList.remove('is-dictating');
    button.disabled = false;
    button.setAttribute('aria-pressed', 'false');
    button.removeAttribute('aria-busy');
    button.innerHTML = SYMBOL;
    button.classList.remove('is-pending');
    button.setAttribute('aria-label', 'Голосовой ввод');
    button.title = 'Голосовое сообщение или надиктовка текста';
    cancelButton.hidden = true;
    announcement.textContent = '';
    current.resolve();
  }
  function cancel({ restore = true, focus = false } = {}) {
    const current = session;
    if (!current) return;
    release(current);
    try { current.engine.abort(); } catch { /* сеанс уже остановлен */ }
    if (restore) write(current.value, current.start);
    if (focus && text.isConnected) text.focus({ preventScroll: true });
  }
  function stop() {
    const current = session;
    if (!current) return Promise.resolve();
    if (current.stopping) return current.done;
    current.stopping = true;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.classList.add('is-pending');
    button.title = 'Завершаю распознавание';
    announcement.textContent = 'Завершаю распознавание';
    // Зависший ответ Chrome не мешает обработать уже показанный текст.
    current.timeout = setTimeout(() => { current.engine.abort(); finish(current); }, 5000);
    try { current.engine.stop(); }
    catch { finish(current); }
    return current.done;
  }
  function applySpoken(current, raw) {
    if (session !== current || !text.isConnected) return;
    let spoken = clean(raw);
    if (!spoken) return;
    const prefix = current.value.slice(0, current.start);
    const suffix = current.value.slice(current.end);
    if (!prefix.trim() || /[.!?\n]\s*$/.test(prefix)) spoken = spoken.replace(/^\p{L}/u, char => char.toLocaleUpperCase('ru-RU'));
    const leftGap = spoken && prefix && !/\s$/.test(prefix) && !/^[,.;:!?]/.test(spoken) ? ' ' : '';
    const rightGap = spoken && suffix && !/^\s|^[,.;:!?]/.test(suffix) ? ' ' : '';
    const at = prefix.length + leftGap.length + spoken.length;
    write(prefix + leftGap + spoken + rightGap + suffix, at);
  }
  function formatted(current) {
    const raw = current.spoken;
    if (current.formatted?.raw !== raw) current.formatted = {
      raw, promise: current.formatter.then(module => module.punctuateRussian(raw)),
    };
    return current.formatted.promise;
  }
  async function finish(current) {
    if (session !== current || current.processing) return;
    current.processing = true;
    current.stopping = true;
    clearTimeout(current.timeout);
    button.disabled = true;
    button.classList.add('is-pending');
    button.setAttribute('aria-busy', 'true');
    button.title = 'Расставляю знаки препинания';
    announcement.textContent = 'Расставляю знаки препинания';
    try {
      if (current.spoken) applySpoken(current, await formatted(current));
    } catch {
      if (session === current) fail('Не удалось обработать пунктуацию. Надиктованный текст сохранён в поле.');
    }
    if (session !== current) return;
    release(current);
    if (text.isConnected) text.focus({ preventScroll: true });
  }
  function start() {
    if (session) return stop();
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return fail('Не удалось запустить надиктовку. Обновите Chrome и попробуйте снова.');
    before();
    fail('');
    const engine = new Recognition();
    engine.lang = 'ru-RU';
    engine.continuous = true;
    engine.interimResults = true;
    engine.unspokenPunctuation = true;
    const current = {
      engine, value: text.value, start: text.selectionStart, end: text.selectionEnd,
      stopping: false, timeout: null, spoken: '', version: 0,
      formatter: import('./chat-punctuation.js'),
    };
    current.formatter.then(module => module.preparePunctuation()).catch(() => {});
    current.done = new Promise(resolve => { current.resolve = resolve; });
    session = current;
    row.classList.add('is-dictating');
    button.setAttribute('aria-pressed', 'true');
    button.setAttribute('aria-label', 'Завершить надиктовку');
    button.title = 'Завершить надиктовку';
    button.innerHTML = icon('stop');
    button.classList.add('is-pending');
    cancelButton.hidden = false;
    announcement.textContent = 'Запускаю надиктовку';
    engine.onstart = () => {
      if (session !== current || current.stopping) return;
      button.classList.remove('is-pending');
      announcement.textContent = 'Слушаю. Говорите обычным темпом';
    };
    engine.onresult = event => {
      if (session !== current) return;
      current.spoken = clean(Array.from(event.results, item => item[0]?.transcript || '').join(' '));
      const version = ++current.version;
      applySpoken(current, current.spoken);
      if (current.spoken && Array.from(event.results).every(item => item.isFinal)) formatted(current).then(value => {
        if (session === current && version === current.version && !current.stopping) applySpoken(current, value);
      }).catch(() => {});
    };
    engine.onend = () => finish(current);
    engine.onerror = event => {
      if (session !== current) return;
      const messages = {
        'not-allowed': 'Разрешите Chrome доступ к микрофону, затем нажмите «Надиктовать» ещё раз.',
        'service-not-allowed': 'Chrome не разрешил распознавание речи. Проверьте настройки доступа к микрофону.',
        'audio-capture': 'Chrome не видит микрофон. Проверьте его подключение.',
        'network': 'Не удалось связаться со службой распознавания Chrome. Проверьте интернет и повторите надиктовку.',
        'no-speech': 'Не удалось разобрать речь. Нажмите «Надиктовать» и попробуйте ещё раз.',
      };
      if (event.error !== 'aborted') fail(messages[event.error] || 'Надиктовка прервалась. Уже распознанный текст сохранён в поле.');
      if (current.spoken) finish(current);
      else release(current);
    };
    try { engine.start(); }
    catch {
      release(current);
      fail('Не удалось начать надиктовку. Попробуйте ещё раз.');
    }
  }
  cancelButton.addEventListener('click', () => cancel({ focus: true }));
  // Ручная правка или вставка эмодзи завершает сеанс без отката текста.
  text.addEventListener('input', () => { if (session && !writing) cancel({ restore: false }); });
  return { start, stop, cancel, active: () => Boolean(session) };
}
