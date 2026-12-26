// Макет оплаты лицензии ProxyFarm. Данные с рабочего сайта, оплата демонстрационная.
import { icon } from '../icons.js';
import { mountShell } from './shell.js';

mountShell('farm');

const ORDERS = [
  { id: 33, order: 586719, days: 30, sum: '1 000 ₽', created: '04.12.2026 09:42 МСК' },
  { id: 32, order: 586713, days: 30, sum: '1 000 ₽' },
  { id: 31, order: 586712, days: 30, sum: '1 000 ₽' },
  { id: 30, days: 7, paid: true },
];
// Суммы справа — как на рабочем сайте.
const METHODS = [
  ['wallet', 'wallet', 'Личный кошелёк', '0 ₽', 'Без комиссии'],
  ['sbp', 'sbp', 'СБП', '50 ₽'],
  ['card', 'card', 'VISA / MasterCard / MIR · RUB', '50 ₽'],
  ['crypto', 'crypto', 'Криптовалюта', '', 'Доступно после подтверждения личности'],
  ['wmt', 'globe', 'WebMoney WMT', '100 ₽'],
  ['wmz', 'globe', 'WebMoney WMZ', '300 ₽'],
  ['fkrub', 'fkwallet', 'FKWallet RUB', '50 ₽'],
  ['fkusd', 'fkwallet', 'FKWallet USD', '50 ₽'],
];
const $ = id => document.getElementById(id);
let current = 33;
let method = 'wallet';

const state = o => o.paid ? 'Оплачено · нужна активация' : 'Ожидает оплаты';

function renderList() {
  $('pf2-count').textContent = ORDERS.length;
  $('pf2-list').innerHTML = ORDERS.map(o => `<button type="button" class="pf2__order" data-id="${o.id}" aria-pressed="${o.id === current}">
    <span class="pf2__wide"><b>10 модемов, ${o.days} дней</b><span>Покупка ${o.id}${o.order ? ` · заказ ${o.order}` : ''}</span></span>
    <span class="pf2__phone">
      <span class="pf2__top"><span><small>Покупка ${o.id}</small>${o.order ? `Заказ ${o.order}` : 'ProxyFarm'}</span>${o.sum ? `<span><small>Сумма</small><b>${o.sum}</b></span>` : ''}</span>
      <span class="pf2__pair"><span><small>Модемы</small>10</span><span><small>Срок</small>${o.days} дней</span></span>
    </span>
    <span class="pf2__state">${icon('clock')}${state(o)}</span>
    <span class="pf2__go">${o.paid ? 'Активировать' : 'Оплатить'}</span>
  </button>`).join('');
}

function renderCard() {
  const o = ORDERS.find(item => item.id === current);
  const facts = [['Модемы', '10'], ['Срок', `${o.days} дней`], ['Покупка', o.id], ['Заказ', o.order || '—'], ['Создана', o.created || '—']];
  $('pf2-facts').innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('pf2-status').innerHTML = `${icon('clock')}${state(o)}`;
  [...$('pf2-steps').children].forEach((li, i) => li.classList.toggle('is-now', i === (o.paid ? 1 : 0)));
  $('pf2-form').hidden = Boolean(o.paid);
  $('pf2-activate').hidden = !o.paid;
}

const NOTE = 'Комиссия зависит от способа оплаты и будет показана при переходе к оплате';
function note(text = NOTE, error = false) {
  $('pf2-fine').textContent = text;
  $('pf2-fine').classList.toggle('is-error', error);
}

// Вторая плитка есть всегда, поэтому при смене способа карточка не прыгает.
function renderSum() {
  const wallet = method === 'wallet';
  $('pf2-from-label').textContent = wallet ? 'На кошельке' : 'Способ оплаты';
  $('pf2-from').textContent = wallet ? '0 ₽' : method === 'card' ? 'Карта' : METHODS.find(m => m[0] === method)[2];
  $('pf2-total-label').textContent = wallet ? 'Не хватает' : 'К оплате';
  $('pf2-submit').textContent = wallet ? 'Пополнить на 1 000 ₽' : 'Оплатить 1 000 ₽';
  note();
}

$('pf2-pay').innerHTML = METHODS.map(([id, ico, name, value, note]) => `<label class="cp2__tile"><input type="radio" name="pay" value="${id}"${id === method ? ' checked' : ''} />${icon(ico)}<span>${name}${note ? `<small>${note}</small>` : ''}</span><span class="pf2__value">${value}</span></label>`).join('');
$('pf2-pay').addEventListener('change', e => { method = e.target.value; renderSum(); });
$('pf2-more').addEventListener('click', () => {
  const open = $('pf2-more').getAttribute('aria-expanded') !== 'true';
  $('pf2-more').setAttribute('aria-expanded', open);
  renderMore(open);
});
function renderMore(open) {
  $('pf2-pay').classList.toggle('is-open', open);
  $('pf2-more-label').textContent = open ? 'Свернуть' : `Ещё ${METHODS.length - 4} способа`;
}

// Номер покупки в адресе: на телефоне «назад» возвращает к списку.
const phone = matchMedia('(max-width: 767px)');
$('pf2-list').addEventListener('click', e => {
  const button = e.target.closest('[data-id]');
  if (button) location.hash = button.dataset.id;
});
function route(first) {
  const id = Number(location.hash.slice(1));
  const found = ORDERS.some(o => o.id === id);
  const previous = current;
  if (found) current = id;
  $('pf2').dataset.view = found ? 'detail' : 'list';
  renderList(); renderCard();
  if (first) return;
  if (phone.matches) {
    scrollTo({ top: 0, behavior: 'instant' });
    if (found) document.querySelector('.pf2__back').focus({ preventScroll: true });
    else $('pf2-list').querySelector(`[data-id="${previous}"]`).focus();
  } else if (found) $('pf2-list').querySelector(`[data-id="${current}"]`).focus();
}
addEventListener('hashchange', () => route());
$('pf2-consent').addEventListener('change', () => note());
$('pf2-form').addEventListener('submit', e => {
  e.preventDefault();
  const ok = $('pf2-consent').checked;
  note(ok ? 'Макет: оплата не проводится' : 'Примите условия использования', !ok);
});

document.querySelectorAll('[data-i]').forEach(el => { el.innerHTML = icon(el.dataset.i); });
renderMore(false);
route(true);
renderSum();
