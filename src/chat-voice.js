// Голосовые сообщения чата: запись с микрофона и проигрыватель. Общий код виджета клиента и админки.
// Пока нет сервера, запись хранится прямо в переписке (data URL), поэтому она короткая и сжатая.
import './chat-voice.css';
import { icon } from './icons.js';
import { chatIcon } from './chat-icon-assets.js';

const MAX_SEC = 60;
const svg = (d, fill = false) => `<svg viewBox="0 0 24 24" width="20" height="20" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'} aria-hidden="true">${d}</svg>`;
const MIC = chatIcon('microphone');
const PLAY = svg('<path d="M8 5.500v13a1 1 0 0 0 1.500.86l10.500-6.500a1 1 0 0 0 0-1.720L9.500 4.640A1 1 0 0 0 8 5.500Z"/>', true);
const PAUSE = svg('<path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>', true);
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/* ---------- Проигрыватель: один на страницу, переживает перерисовку переписки ---------- */
const voices = new Map();
const audio = new Audio();
let current = '';

function paint() {
  document.querySelectorAll('[data-voice]').forEach((el) => {
    const v = voices.get(el.dataset.voice);
    const mine = el.dataset.voice === current;
    const playing = mine && !audio.paused;
    const at = mine ? audio.currentTime : 0;
    const btn = el.querySelector('button');
    if (btn.dataset.on !== String(playing)) {
      btn.dataset.on = playing;
      btn.innerHTML = playing ? PAUSE : PLAY;
      btn.setAttribute('aria-label', playing ? 'Пауза' : 'Прослушать голосовое сообщение');
    }
    el.style.setProperty('--played', `${Math.min(100, (at / Math.max(v.sec, 0.1)) * 100)}%`);
    el.querySelector('span').textContent = clock(at ? Math.min(at, v.sec) : v.sec);
  });
}
['play', 'pause', 'timeupdate'].forEach((type) => audio.addEventListener(type, paint));
audio.addEventListener('ended', () => { current = ''; paint(); });
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-voice] button')?.closest('[data-voice]');
  if (!el) return;
  if (current !== el.dataset.voice) {
    current = el.dataset.voice;
    audio.src = voices.get(current).url;
  } else if (!audio.paused) return audio.pause();
  audio.play().catch(() => { current = ''; paint(); });
});

export function voiceHtml(m) {
  const key = `${m.from}-${m.at}`;
  // Принимаем только звук, записанный здесь же
  if (!/^data:audio\/[\w.+-]+(;[\w.=+-]+)*;base64,/.test(m.voice)) return '';
  voices.set(key, { url: m.voice, sec: Number(m.sec) || 1 });
  queueMicrotask(paint);
  return `<div class="cv-play" data-voice="${key}"><button type="button">${PLAY}</button><i aria-hidden="true"></i><span></span></div>`;
}

/* ---------- Запись ---------- */
// row — строка с полем ввода; before() возвращает false, если писать ещё нельзя;
// send({ voice, sec }) возвращает false, если сохранить не удалось
export function mountRecorder({ row, before = () => true, send, fail, separateControls = false, onActivate }) {
  const supported = Boolean(window.MediaRecorder && navigator.mediaDevices?.getUserMedia);
  const text = row.querySelector('textarea');
  const mic = document.createElement('button');
  mic.type = 'button';
  mic.className = `${separateControls ? 'sc-ic' : 'sc-send'} cv-mic`;
  mic.title = 'Записать голосовое сообщение';
  mic.setAttribute('aria-label', mic.title);
  mic.innerHTML = MIC;
  (row.querySelector('[data-chat-tools]') || row).append(mic);
  row.classList.toggle('cv-separate', separateControls);
  mic.hidden = !supported;
  const bar = document.createElement('div');
  bar.className = `sc-row cv-bar${separateControls ? ' cv-bar--compact' : ''}`;
  bar.hidden = true;
  bar.innerHTML = separateControls
    ? `<button type="button" class="sc-ic" data-cancel title="Отменить запись" aria-label="Отменить запись">${icon('close')}</button><p role="status"><span></span><i class="cv-wave" aria-hidden="true">${[8, 16, 10, 24, 14, 20, 12, 24, 10, 18, 12, 8].map((height, i) => `<b style="--wave-height:${height / 24 * 100}%;--wave-delay:${i * -0.09}s"></b>`).join('')}</i></p><button type="button" class="sc-send" data-done aria-label="Остановить и отправить запись">${icon('stop')}</button>`
    : `<button type="button" class="sc-ic" data-cancel title="Удалить запись" aria-label="Удалить запись">${chatIcon('trash')}</button><p role="status"><i></i><span></span></p><button type="button" class="sc-send" data-done aria-label="Отправить голосовое сообщение">${icon('send')}</button>`;
  row.after(bar);
  let rec = null; // { recorder, stream, chunks, from, sec, timer }
  let turn = 0; // отменяет запрос микрофона, если пользователь уже ушёл

  // В большой форме микрофон отдельный, отправка справа остаётся на месте.
  const sync = (hasFile = false) => {
    const ready = Boolean(text.value.trim() || hasFile);
    if (separateControls) row.querySelector('[type="submit"]').disabled = !ready;
    else row.classList.toggle('is-voice', supported && !ready);
  };
  const label = () => {
    const ended = rec.recorder.state === 'inactive';
    bar.classList.toggle('is-ended', ended);
    bar.querySelector('span').textContent = ended ? `Записано ${clock(rec.sec)}` : `Запись ${clock((Date.now() - rec.from) / 1000)}`;
    if (separateControls) {
      const done = bar.querySelector('[data-done]');
      if (done.dataset.ended !== String(ended)) {
        done.dataset.ended = String(ended);
        done.innerHTML = icon(ended ? 'arrowUp' : 'stop');
        done.setAttribute('aria-label', ended ? 'Отправить голосовое сообщение' : 'Остановить и отправить запись');
        done.title = done.getAttribute('aria-label');
      }
    }
  };
  function stop() {
    clearInterval(rec.timer);
    if (rec.recorder.state !== 'inactive') {
      rec.sec = Math.max(1, Math.min(MAX_SEC, Math.round((Date.now() - rec.from) / 1000)));
      rec.recorder.stop();
    }
    rec.stream.getTracks().forEach((t) => t.stop());
  }
  function close() {
    rec = null;
    bar.hidden = true;
    row.hidden = false;
  }
  function cancel() {
    turn++;
    if (!rec) return;
    stop();
    close();
  }
  async function start() {
    if (rec || before() === false) return;
    fail('');
    const mine = ++turn;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      if (mine === turn) fail(e.name === 'NotFoundError' ? 'Микрофон не найден.' : 'Нет доступа к микрофону. Разрешите его в настройках браузера.');
      return;
    }
    if (mine !== turn) return stream.getTracks().forEach((t) => t.stop());
    const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
    const now = { recorder, stream, chunks: [], from: Date.now(), sec: 0 };
    now.ended = new Promise((done) => recorder.addEventListener('stop', done));
    recorder.addEventListener('dataavailable', (e) => now.chunks.push(e.data));
    recorder.start();
    rec = now;
    audio.pause();
    row.hidden = true;
    bar.hidden = false;
    label();
    rec.timer = setInterval(() => {
      if (Date.now() - rec.from >= MAX_SEC * 1000) stop(); // предел: ждём отправки или удаления
      label();
    }, 250);
    bar.querySelector('[data-done]').focus();
  }
  async function done() {
    if (!rec || rec.sending) return;
    const now = rec;
    now.sending = true;
    stop();
    await now.ended;
    const blob = new Blob(now.chunks, { type: now.recorder.mimeType || 'audio/webm' });
    const voice = await new Promise((ok) => {
      const reader = new FileReader();
      reader.onload = () => ok(reader.result);
      reader.readAsDataURL(blob);
    });
    if (rec !== now) return; // удалили, пока готовилась
    now.sending = false;
    label();
    if (send({ voice, sec: now.sec }) === false) return fail('Не удалось сохранить запись: в браузере закончилось место.');
    close();
    text.focus();
  }
  mic.addEventListener('click', () => onActivate ? onActivate(mic, start) : start());
  bar.querySelector('[data-cancel]').addEventListener('click', () => { cancel(); mic.focus(); });
  bar.querySelector('[data-done]').addEventListener('click', done);
  sync();
  return { sync, cancel, start, mic };
}
