import { icon } from '../icons.js';
import { mountShell, initTabs, toast, qr } from './shell.js';
import { mountEmailInfo } from './profile-email-info.js';
import { DEMO_CHANNEL_CODE } from '../demo-account.js';

mountShell('profile');
initTabs('personal');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const phoneTabs = matchMedia('(max-width: 767px)');
const tablist = $('[role="tablist"]');
const orientTabs = () => tablist.setAttribute('aria-orientation', phoneTabs.matches ? 'vertical' : 'horizontal');
phoneTabs.addEventListener('change', orientTabs);
orientTabs();
tablist.addEventListener('keydown', (event) => {
  if (!phoneTabs.matches || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  const tabs = $$('[data-tab]'), index = tabs.indexOf(document.activeElement);
  if (index < 0) return;
  event.preventDefault();
  const next = tabs[(index + (event.key === 'ArrowDown' ? 1 : tabs.length - 1)) % tabs.length];
  next.focus(); next.click();
});

/* Состояния для просмотра: ?state=new | ok | error | password | email-unavailable (без параметра — обычный вид).
   Данные вымышленные, сервера нет */
const mode = new URLSearchParams(location.search).get('state');
const state = {
  email: mode === 'ok',
  phone: mode !== 'new',
  mts: mode === 'ok' ? 'ok' : 'none',
  id: mode === 'ok' ? 'ok' : mode === 'error' ? 'error' : 'none',
};
let emailSent = false;
let emailUnavailable = false;
const EMAIL_UNAVAILABLE = 'Письмо не отправлено.\nНапишите в поддержку.';
const NOTES = {
  none: 'Номер телефона в Т‑Банке должен совпадать с привязанным к аккаунту.',
  busy: 'Проверяем данные в T‑ID.',
  error: 'Не получилось: номер телефона в Т‑Банке не совпадает с привязанным к аккаунту.',
  ok: 'Личность подтверждена через T‑ID.',
};
const verificationSuccess = (text) => `${icon('checkCircle')}<span class="pf-success-copy"><span>${text}</span><span>Тарифы доступны для покупки.</span></span>`;
const emailInfo = mountEmailInfo($('[data-email-info]'));

function render() {
  for (const key of ['email', 'phone']) {
    const el = $(`[data-status="${key}"]`);
    el.classList.toggle('is-ok', state[key]);
    el.innerHTML = `${state[key] ? icon('checkCircle') : ''}<span class="pf-sr">${state[key] ? 'Подтверждён' : 'Не подтверждён'}</span>`;
    el.title = state[key] ? 'Подтверждён' : '';
  }
  $('[data-email-confirm]').hidden = state.email || emailUnavailable;
  $('[data-email-change]').hidden = !state.email;
  $('[data-email-support]').hidden = state.email || !emailUnavailable;
  emailInfo.update(state.email ? '' : emailUnavailable ? 'Подтверждение почты недоступно. Напишите в поддержку — поможем подтвердить адрес.' : emailSent ? 'Письмо отправлено. Проверьте почту и папку «Спам».' : 'Письмо с подтверждением придёт на этот адрес.', !state.email);
  if (state.email) { wait = 0; $('[data-email-confirm]').disabled = false; }
  const phoneBtn = $('[data-open="phone"]');
  phoneBtn.textContent = state.phone ? 'Изменить телефон' : 'Подтвердить телефон';
  const note = $('[data-id-note]');
  note.innerHTML = state.id === 'ok' ? verificationSuccess(NOTES.ok) : `<span>${NOTES[state.id]}</span>`;
  note.classList.toggle('is-error', state.id === 'error');
  note.classList.toggle('is-ok', state.id === 'ok');
  const mtsOk = state.mts === 'ok';
  $('[data-mts-consent]').classList.toggle('is-hidden', mtsOk);
  const mtsNote = $('[data-mts-ok]');
  mtsNote.classList.toggle('is-hidden', !mtsOk);
  mtsNote.innerHTML = mtsOk ? verificationSuccess('Паспорт и селфи проверены.') : '';
  const mts = $('[data-mts]');
  mts.classList.toggle('is-hidden', mtsOk);
  mts.setAttribute('aria-disabled', String(state.mts === 'busy'));
  mts.disabled = state.mts === 'busy';
  mts.textContent = state.mts === 'busy' ? 'Проверяем…' : 'Проверить паспорт и селфи';
  const btn = $('[data-tid]');
  btn.classList.toggle('is-hidden', state.id === 'ok');
  btn.setAttribute('aria-disabled', String(state.id === 'busy'));
  btn.disabled = state.id === 'busy';
  btn.textContent =
    state.id === 'busy' ? 'Проверяем…' : state.id === 'error' ? 'Попробовать ещё раз' : 'Подтвердить через T‑ID';
}

/* Формы в окне: скрытые поля больше не растягивают карточку данных. */
let opener = null;
const editDialog = $('[data-profile-edit]');
function show(name) {
  $$('form[data-pane]').forEach((p) => {
    p.hidden = p.dataset.pane !== name;
    p.inert = p.dataset.pane !== name;
  });
  if (name === 'rows') { if (editDialog.open) editDialog.close(); return; }
  editDialog.setAttribute('aria-label', name === 'pass' ? 'Смена пароля' : 'Изменение телефона');
  if (!editDialog.open) editDialog.showModal();
}
function openForm(name, from, focus = true) {
  opener = from;
  const form = $(`form[data-pane="${name}"]`);
  form.reset();
  $$('.input', form).forEach((i) => setError(i, ''));
  $$('[data-eye]', form).forEach((b) => setEye(b, false));
  if (name === 'phone') phoneStep(state.phone ? 'number' : 'code');
  show(name);
  if (focus) $('.input', form).focus({ preventScroll: true });
}
function closeForm() {
  show('rows');
}
editDialog.addEventListener('close', () => {
  $$('form[data-pane]').forEach((form) => {
    form.reset(); form.hidden = true; form.inert = true;
    $$('.input', form).forEach((input) => setError(input, ''));
    $$('[data-eye]', form).forEach((button) => setEye(button, false));
  });
  const back = opener && !opener.hidden ? opener : $('[data-open="pass"]');
  back.focus({ preventScroll: true });
});
editDialog.addEventListener('click', (e) => { if (e.target === editDialog) closeForm(); });
addEventListener('hashchange', () => { if (editDialog.open) closeForm(); });

function setError(input, text) {
  input.setAttribute('aria-invalid', String(!!text));
  $(`#${input.id}-err`).textContent = text;
}
function setEye(btn, on) {
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', on ? 'Скрыть пароль' : 'Показать пароль');
  $(`#${btn.getAttribute('aria-controls')}`).type = on ? 'text' : 'password';
}
function valid(checks) {
  checks.forEach(([input, text]) => setError(input, text));
  const bad = checks.find(([, text]) => text);
  bad?.[0].focus();
  return !bad;
}

$('form[data-pane="pass"]').addEventListener('submit', (e) => {
  e.preventDefault();
  const [cur, next, rep] = ['#pf-cur', '#pf-new', '#pf-rep'].map((s) => $(s));
  const ok = valid([
    [cur, cur.value ? '' : 'Введите текущий пароль'],
    [next, next.value.length < 8 ? 'Не короче 8 символов' : next.value === cur.value ? 'Совпадает с текущим' : ''],
    [rep, !rep.value ? 'Повторите новый пароль' : rep.value !== next.value ? 'Пароли не совпадают' : ''],
  ]);
  if (!ok) return;
  e.target.reset();
  closeForm();
  toast('Пароль изменён');
});

/* Телефон: новый номер, затем код. Неподтверждённому сразу нужен код */
let step = 'code';
let newPhone = '';
function phoneStep(name) {
  step = name;
  const number = name === 'number';
  const input = $('#pf-code');
  input.value = '';
  input.autocomplete = number ? 'tel' : 'one-time-code';
  input.inputMode = number ? 'tel' : 'numeric';
  input.maxLength = number ? 24 : 8;
  input.placeholder = number ? '+7 900 000-00-00' : 'Код из сообщения';
  if (number) newPhone = '';
  $('[data-phone-title]').textContent = state.phone ? 'Смена телефона' : 'Подтверждение телефона';
  $('[data-phone-text]').textContent = number ? 'На\u00a0новый номер придёт код.' : `Отправили код на\u00a0${newPhone || $('[data-phone]').textContent}.`;
  $('[data-phone-label]').textContent = number ? 'Новый номер' : 'Код';
  $('[data-phone-submit]').textContent = number ? 'Получить код' : 'Подтвердить';
}

$('form[data-pane="phone"]').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('#pf-code');
  if (step === 'number') {
    const n = code.value.replace(/\D/g, '');
    if (!valid([[code, n.length >= 10 && n.length <= 15 ? '' : 'Введите номер полностью']])) return;
    newPhone = code.value.trim();
    phoneStep('code');
    code.focus();
    return;
  }
  if (!valid([[code, /^\d{4,8}$/.test(code.value.trim()) ? '' : 'Введите код цифрами']])) return;
  if (newPhone) {
    $('[data-phone]').textContent = newPhone;
    // Проверка паспорта привязана к номеру: сменили номер — проходим заново
    state.mts = 'none';
    $('[data-mts-check]').checked = false;
  }
  newPhone = '';
  state.phone = true;
  render();
  closeForm();
});

document.addEventListener('input', (e) => {
  if (e.target.matches('.pf-form .input, .bl-card .input')) setError(e.target, '');
});
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-mts-check]')) { $('[data-mts-consent]').classList.remove('is-error'); $('[data-mts-error]').textContent = ''; }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && e.target.closest('.pf-form')) { e.preventDefault(); closeForm(); }
});

let wait = 0;
function tickEmail(btn) {
  if (state.email) { wait = 0; return; }
  btn.textContent = wait ? `Отправить снова: ${wait} с` : 'Отправить снова';
  btn.setAttribute('aria-disabled', String(wait > 0));
  btn.disabled = wait > 0;
  if (wait) setTimeout(() => (wait--, tickEmail(btn)), 1000);
}

document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) openForm(open.dataset.open, open);
  if (e.target.closest('[data-cancel]')) closeForm();
  const eye = e.target.closest('[data-eye]');
  if (eye) setEye(eye, eye.getAttribute('aria-pressed') !== 'true');

  const mail = e.target.closest('[data-email-confirm]');
  if (mail && !wait) {
    // Демонстрация ответа сервера о недоступности отправки, без реальной рассылки.
    if (mode === 'email-unavailable') {
      emailUnavailable = true; emailSent = false; render();
      toast(EMAIL_UNAVAILABLE, 'error');
      $('[data-email-support]').focus({ preventScroll: true });
      return;
    }
    wait = 60;
    emailSent = true;
    render();
    toast('Письмо отправлено.\nПроверьте почту и спам.');
    tickEmail(mail);
  }

  if (e.target.closest('[data-mts]') && state.mts !== 'busy') {
    const agreed = $('[data-mts-check]').checked;
    if (!state.phone) { $('[data-mts-error]').textContent = 'Сначала подтвердите телефон в данных для входа.'; toast('Сначала подтвердите телефон', 'warn'); }
    else if (!agreed) {
      $('[data-mts-consent]').classList.add('is-error');
      $('[data-mts-error]').textContent = 'Отметьте согласие, чтобы перейти к проверке.';
      $('[data-mts-check]').focus();
      toast('Отметьте согласие на проверку', 'warn');
    } else {
      state.mts = 'busy';
      $('[data-mts-error]').textContent = '';
      render();
      setTimeout(() => {
        state.mts = 'ok';
        render();
      }, 900);
    }
  }

  if (e.target.closest('[data-tid]') && state.id !== 'busy') {
    state.id = 'busy';
    render();
    setTimeout(() => {
      state.id = 'ok';
      render();
      toast('Личность подтверждена');
    }, 900);
  }
});

render();
show('rows');
if (mode === 'password') openForm('pass', $('[data-open="pass"]'), false);

/* ---------- Уведомления ---------- */
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Скопировано');
  } catch {
    toast('Не удалось скопировать, выделите текст', 'error');
  }
}
const COMMAND = '/connect 000000';
document.addEventListener('click', (e) => {
  const s = e.target.closest('[data-switch]');
  if (!s) return;
  const on = s.getAttribute('aria-checked') !== 'true';
  s.setAttribute('aria-checked', String(on));
  toast(`${s.dataset.switch}: ${on ? 'включено' : 'выключено'}`);
});

/* Подключение бота: открыли бота, нажали «Старт» — о подключении скажет сервер, в макете через 4 секунды.
   Ссылку на бота MAX пока не знаем */
const BOTS = {
  tg: { app: 'Telegram', url: 'https://t.me/frigate_proxy_magaz_bot' },
  max: { app: 'MAX', url: '' },
};
const botDialog = $('[data-bot-dialog]');
let bot = null;
let botTimer;
function openBot(btn) {
  bot = { ...BOTS[btn.dataset.bot], btn, ok: false };
  botDialog.innerHTML = `<div class="px-form nt-bot">
    <header class="ba-form__head"><h2 class="lk-card__title" id="nt-d-title">Коды входа в ${bot.app}</h2><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
    <div class="px-form__body">${qr(btn.dataset.bot === 'tg' ? 77 : 91, `QR-код бота в ${bot.app}`)}
      <p class="nt-bot__state" role="status" data-bot-state></p></div>
    <footer class="px-form__foot"><button type="button" class="btn btn--primary" data-bot-go autofocus>Открыть ${bot.app}</button></footer></div>`;
  $('[data-bot-state]').textContent = matchMedia('(max-width: 767px)').matches ? 'Откройте бота и нажмите «Старт»' : `Отсканируйте код или откройте ${bot.app} здесь и нажмите «Старт»`;
  botDialog.showModal();
}
function botReady() {
  bot.ok = true;
  $('[data-bot-state]').className = 'nt-bot__state is-ok';
  $('[data-bot-state]').innerHTML = `${icon('checkCircle')}<span>Бот подключён</span>`;
  $('[data-bot-go]').textContent = 'Готово';
}
botDialog.addEventListener('click', (e) => {
  if (e.target === botDialog || e.target.closest('[data-close]')) botDialog.close();
  if (!e.target.closest('[data-bot-go]')) return;
  if (bot.ok) return botDialog.close();
  if (!bot.url) {
    $('[data-bot-state]').className = 'nt-bot__state is-error';
    $('[data-bot-state]').textContent = 'Не удалось открыть бота. Попробуйте позже.';
    $('[data-bot-state]').setAttribute('role', 'alert');
    $('[data-bot-go]').textContent = 'Попробовать снова';
    return;
  }
  try { window.open(bot.url, '_blank', 'noopener'); }
  catch {
    $('[data-bot-state]').textContent = 'Не удалось открыть приложение. Попробуйте ещё раз.';
    $('[data-bot-state]').className = 'nt-bot__state is-error';
    return;
  }
  $('[data-bot-state]').className = 'nt-bot__state';
  $('[data-bot-state]').setAttribute('role', 'status');
  $('[data-bot-state]').textContent = 'Ждём подключения…';
  clearTimeout(botTimer);
  botTimer = setTimeout(botReady, 4000);
});
botDialog.addEventListener('close', () => {
  clearTimeout(botTimer);
  if (!bot?.ok) return;
  const name = `Коды входа в ${bot.app}`;
  bot.btn.outerHTML = `<button type="button" class="nt-switch" role="switch" aria-checked="true" aria-label="${name}" data-switch="${name}"></button>`;
  $(`[data-switch="${name}"]`).focus({ preventScroll: true });
});
document.addEventListener('click', (e) => e.target.closest('[data-bot]') && openBot(e.target.closest('[data-bot]')));
let hasCommand = false;
$('[data-group]').addEventListener('click', (e) => {
  if (hasCommand) return copy(COMMAND);
  hasCommand = true;
  $('[data-group-note]').hidden = false;
  $('[data-group-note]').innerHTML = `<span>Команда</span><b>${COMMAND}</b>`;
  e.currentTarget.innerHTML = `${icon('copy')}<span>Скопировать команду</span>`;
});
$('[data-promo]').textContent = DEMO_CHANNEL_CODE;
$('[data-copy-promo]').innerHTML = `${icon('copy')}<span>Скопировать промокод</span>`;
$('[data-copy-promo]').addEventListener('click', () => copy($('[data-promo]').textContent));

/* ---------- Реквизиты и счёт ---------- */
const inn = $('#bl-inn');
const orgName = $('#bl-name');
const kpp = $('#bl-kpp');
const sum = $('#bl-sum');
const MIN = 5000;
let saved = false;
const innError = () => (/^(\d{10}|\d{12})$/.test(inn.value.trim()) ? '' : 'Введите 10 или 12 цифр');
function renderBill() {
  $('[data-bill-note]').textContent = saved ? 'Счёт придёт на\u00a0user@example.com.' : 'Сначала сохраните реквизиты.';
  $('[data-bill-btn]').setAttribute('aria-disabled', String(!saved));
  $('[data-bill-btn]').disabled = !saved;
}
// Автозаполнение по ИНН делает сервер; здесь показываем пример
$('[data-find]').addEventListener('click', () => {
  if (!valid([[inn, innError()]])) return;
  orgName.value = inn.value.trim().length === 10 ? 'ООО Компания' : 'Иванов Иван Иванович';
  saved = false; renderBill();
  setError(orgName, '');
  toast('Название заполнено');
});
$('[data-req]').addEventListener('submit', (e) => {
  e.preventDefault();
  const k = kpp.value.trim();
  if (!valid([[inn, innError()], [orgName, orgName.value.trim() ? '' : 'Введите название или ФИО'], [kpp, !k || /^\d{9}$/.test(k) ? '' : 'В КПП 9 цифр']])) return;
  saved = true;
  renderBill();
  toast('Реквизиты сохранены');
});
// Изменили реквизиты: сохраняем заново, иначе счёт уйдёт со старыми
$('[data-req]').addEventListener('input', () => {
  saved = false;
  renderBill();
});
const sumValue = () => Number(sum.value.replace(/\D/g, ''));
$$('[data-step]').forEach((b) =>
  b.addEventListener('click', () => {
    sum.value = String(Math.max(MIN, sumValue() + Number(b.dataset.step)));
    setError(sum, '');
  })
);
$('[data-bill]').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!saved) return toast('Сначала сохраните реквизиты', 'warn');
  if (valid([[sum, sumValue() >= MIN ? '' : 'Минимум 5\u00a0000\u00a0₽']])) toast('Счёт отправлен на e-mail');
});
renderBill();
