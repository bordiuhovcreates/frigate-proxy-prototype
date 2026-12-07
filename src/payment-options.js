import data from './data.json';
import { icon } from './icons.js';
import { DEMO_BALANCE } from './demo-account.js';
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const plural = (n,a) => n % 10 === 1 && n % 100 !== 11 ? a[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? a[1] : a[2];
export function mountPaymentOptions(box) {
  const $ = (q, root = box) => root.querySelector(q);
  const mqSmall = matchMedia("(max-width: 767px)");
  const { methods } = data.payments;
  const extra = [...data.payments.extra, ...data.payments.checkoutExtra];
  const tile = (m, checked, cls = '') => `<label class="pay-option${cls}"><input type="radio" name="pay" value="${m.id}"${checked ? ' checked' : ''}>
        <span class="pay-option__body">${icon(m.icon)}<span class="pay-option__name">${esc(m.full ?? m.label)}${m.id === 'wallet' ? `<small>На кошельке ${new Intl.NumberFormat('ru-RU').format(DEMO_BALANCE)} ₽</small>` : ''}</span></span></label>`;

  // на ПК первые два дополнительных видны сразу (ровные три ряда), на телефоне — только основные
  const PC_EXTRA = 2;
  const more = (n) => `Ещё ${n} ${plural(n, ['способ', 'способа', 'способов'])}`;
  const moreText = more(extra.length - (mqSmall.matches ? 0 : PC_EXTRA));
  box.innerHTML =
    methods.map((m, i) => tile(m, i === 0)).join('') +
    extra.map((m, i) => tile(m, false, ` pay-option--extra${i < PC_EXTRA ? ' pay-option--pc' : ''}`)).join('') +
    `<button type="button" class="pay-option__body pay-more" aria-expanded="false" aria-controls="pay-options"><span class="pay-more__text">${moreText}</span><span class="pay-more__chev">${icon('chevron')}</span></button>`;
  const btn = $('.pay-more', box);
  const updateMore = () => {
    const open = box.classList.contains('is-open');
    const selected = $('input:checked', box)?.value;
    const hidden = extra.filter((m, i) => (mqSmall.matches || i >= PC_EXTRA) && m.id !== selected).length;
    btn.setAttribute('aria-expanded', String(open));
    $('.pay-more__text', btn).textContent = open ? 'Свернуть' : more(hidden);
  };
  btn.addEventListener('click', () => {
    const open = box.classList.toggle('is-open');
    updateMore();
    // на телефоне подкручиваем, чтобы раскрытый список был виден над кнопкой оплаты
    if (open && mqSmall.matches) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  box.addEventListener('change', updateMore);
  mqSmall.addEventListener('change', updateMore);
  updateMore();
}
