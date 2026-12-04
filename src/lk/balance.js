import data from '../data.json';
import { icon } from '../icons.js';
import { mountShell, toast, BALANCE } from './shell.js';

mountShell('balance');

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const rub = (n) => `${new Intl.NumberFormat('ru-RU').format(n)} ₽`;

$('[data-balance]').textContent = rub(BALANCE);

/* ---------- Пополнение ----------
   Комиссию знаем только у СБП (5 %); у остальных способов её должен прислать сервер */
const FEE = { sbp: 5 };
const methods = [...data.payments.methods, ...data.payments.extra];
const MAIN = data.payments.methods.length;
$('[data-methods]').innerHTML =
  methods
    .map(
      (m, i) =>
        `<label class="ba-method${i >= MAIN ? ' ba-method--extra' : ''}"><input type="radio" name="method" value="${m.id}"${i ? '' : ' checked'} /><span>${icon(m.icon)}${m.label || m.full}</span></label>`
    )
    .join('') +
  `<button type="button" class="ba-more" data-more-methods aria-expanded="false">Ещё ${methods.length - MAIN}</button>`;
$('[data-chips]').innerHTML = [500, 1000, 3000, 5000]
  .map((n) => `<button type="button" class="ba-chip" data-sum="${n}">${rub(n)}</button>`)
  .join('');

const dialog = $('[data-dialog]');
function openTopup() {
  setError('');
  $('[data-consent]').classList.remove('is-error');
  dialog.showModal();
}
const sum = $('#ba-sum');
const value = () => Number(sum.value.replace(/\D/g, ''));
const setError = (text) => {
  sum.setAttribute('aria-invalid', String(!!text));
  $('#ba-sum-err').textContent = text;
};
function render() {
  const m = methods.find((x) => x.id === $('input[name="method"]:checked').value);
  const v = value();
  const fee = FEE[m.id];
  const total = fee === undefined ? null : Math.round(v * (1 + fee / 100));
  $('[data-t-sum]').textContent = rub(v);
  $('[data-t-fee]').textContent = total === null ? 'Может взять система' : `${fee} %, ${rub(total - v)}`;
  $('[data-t-total]').textContent = total === null ? `от\u00a0${rub(v)}` : rub(total);
  $('[data-pay]').textContent = v ? `Пополнить на ${rub(v)}` : 'Пополнить';
  $$('[data-sum]').forEach((c) => c.setAttribute('aria-pressed', String(Number(c.dataset.sum) === v)));
}
document.addEventListener('change', (e) => {
  if (e.target.name === 'method') render();
  if (e.target.matches('[data-agree]')) $('[data-consent]').classList.remove('is-error');
});
sum.addEventListener('input', () => {
  sum.value = sum.value.replace(/\D/g, '');
  setError('');
  render();
});
document.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-sum]');
  if (chip) {
    sum.value = chip.dataset.sum;
    setError('');
    render();
  }
  const more = e.target.closest('[data-more-methods]');
  if (more) {
    const open = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'Свернуть' : `Ещё ${methods.length - MAIN}`;
    // Выбранный способ не должен остаться невидимым
    if (!open && methods.findIndex((m) => m.id === $('input[name="method"]:checked').value) >= MAIN) {
      $('input[name="method"]').checked = true;
      render();
    }
  }
  if (e.target.closest('[data-open-topup]')) openTopup();
  if (e.target === dialog || e.target.closest('[data-close-topup]')) dialog.close();
});
$('[data-topup]').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!value()) {
    setError('Введите сумму');
    sum.focus();
    return;
  }
  if (!$('[data-agree]').checked) {
    $('[data-consent]').classList.add('is-error');
    $('[data-agree]').focus();
    toast('Отметьте согласие', 'warn');
    return;
  }
  toast('Открываем страницу оплаты');
});
render();

/* ---------- История: вымышленные операции. ?state=empty — пустая, ?state=few — без страниц ---------- */
const OPS = [
  [1012, '2026-12-03 18:54', 'Списание', 'Заказ 500707', -500, 1250],
  [1011, '2026-11-28 12:10', 'Списание', 'Заказ 500706', -750, 1750],
  [1010, '2026-11-28 12:04', 'Пополнение', 'СБП', 1000, 2500],
  [1009, '2026-11-20 09:31', 'Списание', 'Заказ 500705', -1000, 1500],
  [1008, '2026-11-02 21:02', 'Списание', 'Заказ 500704', -500, 2500],
  [1007, '2026-10-28 11:29', 'Пополнение', 'Карты', 2000, 3000],
  [1006, '2026-10-20 14:44', 'Списание', 'Заказ 500703', -1000, 1000],
  [1005, '2026-09-20 08:55', 'Списание', 'Заказ 500702', -500, 2000],
  [1004, '2026-09-19 22:29', 'Пополнение', 'ЮMoney', 1500, 2500],
  [1003, '2026-08-20 21:56', 'Списание', 'Заказ 500701', -2000, 1000],
  [1002, '2026-06-25 21:37', 'Списание', 'Заказ 500700', -500, 3000],
  [1001, '2026-06-24 11:13', 'Пополнение', 'СБП', 3500, 3500],
].map(([n, at, type, details, sum, left]) => ({ n, at, type, details, sum, left }));
// Старые операции для большой истории: пополнение на 1 000 ₽ и два списания по 500 ₽, остаток не меняется
const OLD = Array.from({ length: 236 }, (_, i) => {
  const at = new Date(Date.UTC(2026, 5, 23, 18, 40) - i * 2.6 * 864e5).toISOString();
  const step = i % 3;
  return {
    n: 1000 - i,
    at: `${at.slice(0, 10)} ${at.slice(11, 16)}`,
    type: step === 2 ? 'Пополнение' : 'Списание',
    details: step === 2 ? ['СБП', 'Карты', 'ЮMoney'][i % 9 === 2 ? 0 : i % 9 === 5 ? 1 : 2] : `Заказ ${500699 - i}`,
    sum: step === 2 ? 1000 : -500,
    left: [0, 500, 1000][step],
  };
});
const state = new URLSearchParams(location.search).get('state');
const ops = state === 'empty' ? [] : state === 'few' ? OPS : [...OPS, ...OLD];
const PERIODS = [[7, '7 дней'], [30, '30 дней'], [0, 'Всё время']];
const LAST = new Date('2026-12-04T00:00');
let period = 0;
$('[data-period]').innerHTML = PERIODS.map(([d, t]) => `<button type="button" class="ba-chip" data-days="${d}">${t}</button>`).join('');
const date = (at) => {
  const [d, t] = at.split(' ');
  return `${d.split('-').reverse().join('.')}<i>${t}</i>`;
};
const money = (n) => `${n > 0 ? '+' : '−'}${rub(Math.abs(n))}`;

/* Страницы: на ПК строк столько, сколько входит в экран, на телефоне по 10 */
const phone = matchMedia('(max-width: 767px)');
const wrap = $('.ba-table-wrap');
const pager = $('[data-pager]');
let page = 1;
let size = 10;
$('.ba-history').classList.toggle('is-paged', ops.length > 0);

function fit() {
  if (phone.matches) return 10;
  const px = 3 * parseFloat(getComputedStyle(document.documentElement).fontSize); // 48 px с автоскейлом
  const free = wrap.clientHeight - $('.ba-table thead').offsetHeight;
  const n = Math.max(3, Math.floor(free / px));
  wrap.style.setProperty('--row', `${Math.max(px, Math.floor((free / n) * 100) / 100 - 0.02)}px`);
  return n;
}
// Всегда не больше 7 мест, чтобы кнопки не сдвигались под курсором
function slots(cur, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (cur <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (cur >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, cur - 1, cur, cur + 1, 0, all];
}
function renderHistory() {
  const list = ops.filter((o) => !period || (LAST - new Date(o.at.replace(' ', 'T'))) / 864e5 <= period);
  $('.ba-table').hidden = !list.length;
  $('[data-empty]').hidden = !!list.length;
  $('[data-empty] p').textContent = ops.length ? 'За этот период операций нет' : 'Операций пока нет';
  $('[data-empty] button').hidden = !!ops.length;
  $('[data-period]').hidden = !ops.length;
  $$('[data-days]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.days) === period)));

  // При смене размера окна остаёмся на тех же операциях
  const first = (page - 1) * size;
  if (list.length) size = fit();
  const all = Math.max(1, Math.ceil(list.length / size));
  page = Math.min(all, Math.floor(first / size) + 1);
  // Телефон: «Показать ещё» дописывает строки снизу, уже показанные остаются
  const from = phone.matches ? 0 : (page - 1) * size;
  const rows = list.slice(from, page * size);
  $('[data-rows]').innerHTML = rows
    .map(
      (o) =>
        `<tr><td>${o.n}</td><td>${date(o.at)}</td><td><b>${o.type}</b></td><td>${o.details}</td><td class="${o.sum > 0 ? 'is-plus' : ''}">${money(o.sum)}</td><td>${rub(o.left)}</td></tr>`
    )
    .join('');

  pager.classList.toggle('is-off', all === 1);
  $('[data-count]').textContent = list.length ? phone.matches ? `Показано ${rows.length} из ${list.length}` : `Операции ${from + 1}–${from + rows.length} из ${list.length}` : '';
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
  if (focus) pager.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
}
pager.addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (!b || b.getAttribute('aria-disabled') || Number(b.dataset.page) === page) return;
  page = Number(b.dataset.page);
  renderHistory();
  if (!phone.matches) wrap.scrollTop = 0;
});
$('[data-period]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-days]');
  if (!b) return;
  period = Number(b.dataset.days);
  page = 1;
  renderHistory();
});
renderHistory();
phone.addEventListener('change', renderHistory);
new ResizeObserver(() => fit() !== size && renderHistory()).observe(wrap);
if (location.hash === '#topup') openTopup();
