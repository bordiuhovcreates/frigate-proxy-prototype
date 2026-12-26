// Макет страницы оформления . Оплата и купон демонстрационные.
import { icon } from '../icons.js';
import data from '../data.json';
import { DEMO_CHANNEL_CODE } from '../demo-account.js';
import { mountShell } from './shell.js';

mountShell('buy');

const PRICE = 2490;
const FIRST = 4; // на телефоне остальные под «Ещё»
const NOTES = { wallet: 'На кошельке 0 ₽', crypto: 'Доступно после подтверждения личности' };
// Список приходит с сервера; на рабочем сайте способов 12, без безналичного расчёта.
const P = data.payments;
const METHODS = [P.checkoutExtra.find(m => m.id === 'wallet'), ...P.methods, ...P.extra];
const $ = id => document.getElementById(id);
// Целые суммы без копеек, дробные всегда с двумя знаками: 2 490 ₽, 2 614,50 ₽
const rub = n => `${n.toLocaleString('ru-RU', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} ₽`;
let selected = 'sbp';
let applied = null;

document.querySelectorAll('[data-i]').forEach(el => { el.innerHTML = icon(el.dataset.i); });

$('cp2-pay').innerHTML = METHODS.map(m => `<label class="cp2__tile"><input type="radio" name="pay" value="${m.id}"${m.id === selected ? ' checked' : ''} />${icon(m.icon)}<span>${m.full}${NOTES[m.id] ? `<small>${NOTES[m.id]}</small>` : ''}</span></label>`).join('');
function renderMore(open) {
  $('cp2-pay').classList.toggle('is-open', open);
  $('cp2-more').setAttribute('aria-expanded', open);
  $('cp2-more-label').textContent = open ? 'Свернуть' : `Ещё ${METHODS.length - FIRST} способов`;
}
$('cp2-more').addEventListener('click', () => renderMore($('cp2-more').getAttribute('aria-expanded') !== 'true'));

function renderTotal() {
  const price = PRICE - (applied ? Math.round(PRICE * applied.percent) / 100 : 0);
  const fee = selected === 'sbp' ? Math.round(price * 5) / 100 : 0;
  $('cp2-price').textContent = rub(PRICE);
  $('cp2-base').textContent = rub(PRICE);
  $('cp2-discount-label').textContent = applied ? `Скидка ${applied.percent}%` : 'Скидка';
  $('cp2-discount').textContent = applied ? `−${rub(PRICE - price)}` : 'Нет';
  $('cp2-discount').classList.toggle('is-ok', Boolean(applied));
  $('cp2-coupon-title').textContent = applied ? `Скидка ${applied.percent}% · ${applied.code}` : 'Есть купон?';
  $('cp2-total').textContent = rub(price + fee);
  $('cp2-fee-label').textContent = fee ? 'Комиссия СБП 5%' : 'Комиссия';
  $('cp2-fee').textContent = fee ? rub(fee) : selected === 'wallet' ? 'Нет' : 'Уточняется при оплате';
}

const fine = (text, error) => {
  $('cp2-fine').textContent = text;
  $('cp2-fine').classList.toggle('is-error', Boolean(error));
};

$('cp2-pay').addEventListener('change', e => { selected = e.target.value; renderTotal(); });
// Оба кода вводятся в боковой панели, действует только один.
const drawer = $('cp2-drawer');
const codes = Object.fromEntries(data.promos.filter(p => p.code && p.discount).map(p => [p.code.toUpperCase(), p.discount]));
const channel = data.promos.find(p => p.id === 'telegram').discount;
function message(kind, text, ok) {
  $(`cp2-${kind}-msg`).textContent = text;
  $(`cp2-${kind}-msg`).classList.toggle('is-ok', Boolean(ok));
}
function apply(kind) {
  const code = $(`cp2-${kind}`).value.trim().toUpperCase();
  const percent = kind === 'channel' ? (code === DEMO_CHANNEL_CODE && channel) : codes[code];
  if (!percent) return message(kind, code ? 'Код не найден' : 'Введите код');
  applied = { kind, code, percent };
  $(kind === 'coupon' ? 'cp2-channel' : 'cp2-coupon').value = '';
  message('coupon', ''); message('channel', '');
  renderTotal();
  drawer.close();
}
$('cp2-coupon-open').addEventListener('click', () => {
  drawer.showModal();
  // На телефоне не фокусируем, чтобы не всплывала клавиатура
  if (matchMedia('(min-width: 768px)').matches) requestAnimationFrame(() => $('cp2-coupon').focus());
  if (applied) message(applied.kind, `Применено: скидка ${applied.percent}%`, true);
});
$('cp2-close').addEventListener('click', () => drawer.close());
drawer.addEventListener('click', e => {
  if (e.target === drawer) return drawer.close();
  const button = e.target.closest('[data-apply]');
  if (button) apply(button.dataset.apply);
});
drawer.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.code) apply(e.target.dataset.code); });
drawer.addEventListener('input', e => {
  const kind = e.target.dataset.code;
  message(kind, '');
  if (applied?.kind === kind && !e.target.value.trim()) { applied = null; renderTotal(); }
});

$('cp2-form').addEventListener('change', e => { if (e.target.id === 'cp2-consent') fine('Выдача после подтверждения оплаты'); });
$('cp2-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!$('cp2-consent').checked) return fine('Отметьте согласие, чтобы оплатить', true);
  if (selected === 'wallet') return fine('На кошельке недостаточно средств', true);
  fine('Макет: оплата не проводится');
});

renderMore(false);
renderTotal();
