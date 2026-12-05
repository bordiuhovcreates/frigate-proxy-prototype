import { icon, hydrateIcons } from '../icons.js';
import { mountShell, initTabs, toast } from './shell.js';

mountShell('partner');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rub = (n) => `${new Intl.NumberFormat('ru-RU', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n)} ₽`;
const COPY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h.5"/></svg>';

/* ---------- Вымышленные данные. ?state=empty — новый партнёр, ?state=few — без страниц ---------- */
const LINKS = [
  ['Ссылка с номером', 'https://frigate-proxy.ru/?ref=10000', 'Ссылка скопирована'],
  ['Ссылка с купоном', 'https://frigate-proxy.ru/Demo24', 'Ссылка скопирована'],
  ['Купон', 'Demo24', 'Купон скопирован'],
];
const TERMS = ['<b>10 %</b> от покупок приглашённого клиента', '<b>Весь период</b> пользования сервисом', '<b>До 5 банковских дней</b> на вывод средств', '<b>По вопросам выплат</b> — @frigate_admin'];
const YES = ['Упоминание в статьях на своих ресурсах', 'Баннеры на своих ресурсах', 'Подпись на форумах', 'Другие площадки по согласованию'];
const NO = ['Реклама в Яндекс Директе и Google Ads', 'Показы по брендовым запросам', 'Почтовый и любой другой спам', 'Покупки по своей партнёрской ссылке'];
const BANNERS = [
  ['728×90', 'frigate-proxy-mob-728x90', 'Мобильные прокси'],
  ['468×60', 'frigate-proxy-mob-468x60', 'Мобильные прокси'],
  ['300×60', 'frigate-proxy-mob-300x60', 'Мобильные прокси'],
  ['900×100', 'frigate-proxy-mob-900x100', 'Мобильные прокси'],
  ['200×200', 'frigate-proxy-mob-200x200', 'Мобильные прокси'],
  ['200×300', 'frigate-proxy-mob-200x300', 'Мобильные прокси'],
  ['900×100', 'frigate-proxy_900_100', 'Серверные прокси'],
];
// Единственная система вывода, которую видно на старом сайте; остальные добавить сюда
const SYSTEMS = [['wallet', 'Личный кошелёк (e-mail)', 0]];

const state = new URLSearchParams(location.search).get('state');
const MAILS = ['***lina@example.com', '***87@example.org', '***tech@example.net', '***go@example.com', '***mark@example.org'];
const SUMS = [72, 4.95, 54, 11.7, 99, 3.6, 135];
const ALL = Array.from({ length: 96 }, (_, i) => {
  const at = new Date(+new Date('2026-12-03T18:40') - i * 29.7 * 36e5 - ((i * 53) % 400) * 6e4);
  const m = Math.floor(i / 3) % 5;
  return { mail: MAILS[m], reg: new Date(+at - (20 + m * 9 + (i % 3) * 11) * 864e5), at, sum: SUMS[(i * 5) % 7], paid: i >= 41 };
});
const items = state === 'empty' ? [] : state === 'few' ? ALL.slice(0, 4) : ALL;
const total = (paid) => Math.round(items.filter((x) => x.paid === paid).reduce((s, x) => s + x.sum, 0) * 100) / 100;
let due = total(false);
let asked = 0;

/* ---------- Обзор ---------- */
$('[data-paid]').textContent = rub(total(true));
function renderMoney() {
  $('[data-due]').textContent = rub(due);
  const b = $('[data-withdraw]');
  b.setAttribute('aria-disabled', String(!due || !!asked));
  b.textContent = asked ? 'Заявка отправлена' : 'Вывести средства';
}
renderMoney();
$('[data-links]').innerHTML = LINKS.map(
  ([t, v], i) =>
    `<div class="pa-field"><span>${t}</span><b>${v.replace('https://', '')}</b><button type="button" class="px-ic" data-copy="${i}" aria-label="Скопировать: ${t}" title="Скопировать">${COPY}</button></div>`
).join('');
$('[data-terms]').innerHTML = TERMS.map((x) => `<li>${icon('check')}<span>${x}</span></li>`).join('');
$('[data-yes]').innerHTML = YES.map((x) => `<li>${icon('check')}<span>${x}</span></li>`).join('');
$('[data-no]').innerHTML = NO.map((x) => `<li>${icon('close')}<span>${x}</span></li>`).join('');

/* ---------- Материалы ---------- */
const bannerUrl = (f) => `https://frigate-proxy.ru/images/${f}.gif`;
$('[data-banners]').innerHTML = BANNERS.map(([size, f, t], i) => {
  const [w, h] = size.split('×').map(Number);
  // Прямоугольник с пропорциями баннера: ширина до 96, высота до 40
  const k = Math.min(96 / w, 40 / h);
  return `<li><span class="pa-shape" aria-hidden="true"><i style="width:${(w * k) / 16}rem;height:${(h * k) / 16}rem"></i></span><p>${size}<small>${t}</small></p><a class="pa-url" href="${bannerUrl(f)}" target="_blank" rel="noopener" aria-label="Открыть баннер ${size}, ${t.toLowerCase()}"><span>${bannerUrl(f).replace('https://', '')}</span></a><button type="button" class="btn lk-btn2" data-banner="${i}" aria-label="Скопировать ссылку на баннер ${size}, ${t.toLowerCase()}">${COPY}<span>Копировать</span></button></li>`;
}).join('');

async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast('Не удалось скопировать', 'warn');
  }
}

/* ---------- История ---------- */
const phone = matchMedia('(max-width: 767px)');
const wrap = $('.px-wrap');
const pager = $('[data-pager]');
let filter = 'all';
let page = 1;
let size = 10;
const inFilter = { all: () => true, due: (x) => !x.paid, paid: (x) => x.paid };
$('[data-filter]').innerHTML = [['all', 'Все'], ['due', 'Не выплачено'], ['paid', 'Выплачено']]
  .map(([id, t]) => `<button type="button" class="ba-chip" data-state="${id}">${t}</button>`)
  .join('');
const day = (d) => d.toLocaleDateString('ru-RU');
const time = (d) => d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
function fit() {
  if (phone.matches || !wrap.clientHeight) return 10;
  const px = 3.5 * parseFloat(getComputedStyle(document.documentElement).fontSize); // 56 px с автоскейлом
  const free = wrap.clientHeight - $('.pa-table thead').offsetHeight;
  const n = Math.max(3, Math.floor(free / px));
  wrap.style.setProperty('--row', `${Math.max(px, Math.floor((free / n) * 100) / 100 - 0.02)}px`);
  return n;
}
function slots(cur, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (cur <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (cur >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, cur - 1, cur, cur + 1, 0, all];
}
const row = (x) =>
  `<tr><td>${x.mail}</td><td><span class="pa-reg">Регистрация </span>${day(x.reg)}</td><td><span class="pa-buy">Покупка </span>${day(x.at)}<i>${time(x.at)}</i></td><td><span class="lk-badge${x.paid ? ' is-ok' : ''}">${icon(x.paid ? 'checkCircle' : 'clock')}${x.paid ? 'Выплачено' : 'Не выплачено'}</span></td><td>${rub(x.sum)}</td></tr>`;
function render() {
  const list = items.filter(inFilter[filter]);
  $('.pa-table').hidden = !list.length;
  $('#panel-history .px-bar').hidden = !items.length;
  $('[data-empty]').hidden = !!list.length;
  $('[data-empty] p').textContent = items.length ? 'Таких начислений нет' : 'Покупок по вашей ссылке пока нет';
  $('[data-empty] button').hidden = !!items.length;
  $$('[data-state]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.state === filter)));
  const first = (page - 1) * size;
  if (list.length) size = fit();
  const all = Math.max(1, Math.ceil(list.length / size));
  page = Math.min(all, Math.floor(first / size) + 1);
  const from = phone.matches ? 0 : (page - 1) * size;
  const rows = list.slice(from, page * size);
  $('[data-rows]').innerHTML = rows.map(row).join('');
  pager.classList.toggle('is-off', all === 1);
  $('[data-count]').textContent = list.length ? (phone.matches ? `Показано ${rows.length} из ${list.length}` : `Покупки ${from + 1}–${from + rows.length} из ${list.length}`) : '';
  const arrow = (key, to, label, ic) =>
    `<button type="button" class="ba-page ba-page--arrow" data-key="${key}" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
  const focus = document.activeElement?.closest?.('[data-pager]') && document.activeElement.dataset.key;
  const rest = Math.min(size, list.length - rows.length);
  $('[data-pages]').innerHTML = phone.matches
    ? rest
      ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-key="more" data-page="${page + 1}">Показать ещё ${rest}</button>`
      : ''
    : arrow('prev', page - 1, 'Предыдущая страница', 'arrowLeft') +
      slots(page, all)
        .map((n) =>
          n
            ? `<button type="button" class="ba-page ba-page--num" data-key="${n}" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`
            : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>'
        )
        .join('') +
      arrow('next', page + 1, 'Следующая страница', 'arrowRight');
  if (focus) $(`[data-key="${focus}"]`, pager)?.focus({ preventScroll: true });
}
pager.addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (!b || b.getAttribute('aria-disabled') || Number(b.dataset.page) === page) return;
  page = Number(b.dataset.page);
  render();
  if (!phone.matches) wrap.scrollTop = 0;
});

/* ---------- Вывод ---------- */
const dialog = $('[data-dialog]');
let system = SYSTEMS[0];
function openWithdraw() {
  dialog.innerHTML = `<form class="px-form" novalidate>
    <header class="ba-form__head"><h2 class="lk-card__title" id="pa-d-title">Вывод средств</h2><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
    <div class="px-form__body">
      <fieldset class="ba-set"><legend>Система оплаты</legend><div class="pa-systems">${SYSTEMS.map((s, i) => `<label class="ba-method"><input type="radio" name="system" value="${i}"${s === system ? ' checked' : ''} /><span>${s[1]}<small>${s[2] ? `комиссия ${s[2]} %` : 'без комиссии'}</small></span></label>`).join('')}</div></fieldset>
      <div class="pf-field"><label for="pa-wallet">Номер кошелька</label><input class="input" id="pa-wallet" type="text" inputmode="email" autocomplete="off" spellcheck="false" placeholder="name@example.com" aria-describedby="pa-wallet-err" autofocus /><p class="field__error" id="pa-wallet-err"></p></div>
      <dl class="ba-total px-total"><div><dt>Комиссия</dt><dd data-fee></dd></div><div class="ba-total__main"><dt>Вы получите</dt><dd data-get></dd></div></dl>
      <p class="lk-text px-hint">Выплата в&nbsp;течение 5&nbsp;рабочих дней после заявки.</p>
    </div>
    <footer class="px-form__foot"><button type="submit" class="btn btn--primary">Вывести ${rub(due)}</button></footer></form>`;
  renderFee();
  dialog.showModal();
}
function renderFee() {
  const fee = Math.round(due * system[2]) / 100;
  $('[data-fee]', dialog).textContent = fee ? rub(fee) : 'Нет';
  $('[data-get]', dialog).textContent = rub(due - fee);
}
dialog.addEventListener('change', (e) => {
  if (e.target.name !== 'system') return;
  system = SYSTEMS[e.target.value];
  renderFee();
});
const walletError = (t) => {
  $('#pa-wallet').setAttribute('aria-invalid', String(!!t));
  $('#pa-wallet-err').textContent = t;
};
dialog.addEventListener('input', (e) => e.target.id === 'pa-wallet' && walletError(''));
dialog.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#pa-wallet').value.trim();
  const bad = !v ? 'Введите номер кошелька' : /^\S+@\S+\.\S+$/.test(v) ? '' : 'Проверьте e-mail';
  walletError(bad);
  if (bad) return $('#pa-wallet').focus();
  asked = due;
  dialog.close();
  renderMoney();
  toast(`Заявка на ${rub(asked)} отправлена`);
});

document.addEventListener('click', (e) => {
  const get = (s) => e.target.closest(s);
  const link = get('[data-copy]');
  if (link) copy(LINKS[link.dataset.copy][1], LINKS[link.dataset.copy][2]);
  const b = get('[data-banner]');
  if (b) copy(bannerUrl(BANNERS[b.dataset.banner][1]), 'Ссылка на баннер скопирована');
  if (get('[data-state]')) {
    filter = get('[data-state]').dataset.state;
    page = 1;
    render();
    wrap.scrollTop = 0;
  }
  const w = get('[data-withdraw]');
  if (w && w.getAttribute('aria-disabled') !== 'true') openWithdraw();
  else if (w) toast(asked ? 'Заявка уже отправлена' : 'Пока нечего выводить', 'warn');
  if (e.target === dialog || get('[data-dialog] [data-close]')) dialog.close();
});

initTabs('main');
hydrateIcons();
render();
phone.addEventListener('change', render);
new ResizeObserver(() => wrap.clientHeight && items.length && fit() !== size && render()).observe(wrap);
