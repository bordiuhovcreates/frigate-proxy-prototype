import data from '../data.json';
import { icon, hydrateIcons } from '../icons.js';
import { checkCoupon } from '../commerce-pricing.js';
import { CART_KEY, readCart, saveCart, cartStock, repriceCartItem } from '../cart-model.js';
import { mountPaymentOptions } from '../payment-options.js';
import { mountCheckoutExtras, revealCheckoutFeedback } from '../checkout-extras.js';
import markup from './cart-dialogs.html?raw';

let instance;
export function openCabinetCart({ email, toast }) {
  if (instance) return instance.open();
  let storage;
  try { storage = localStorage; } catch { /* необязательное хранилище */ }
  document.body.insertAdjacentHTML('beforeend', markup);
  const cartDialog = document.querySelector('#cart-dialog');
  const checkout = document.querySelector('#checkout-dialog');
  hydrateIcons(cartDialog);
  hydrateIcons(checkout);
  const get = (selector, root = document) => root.querySelector(selector);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rub = n => `${new Intl.NumberFormat('ru-RU').format(Math.round(n))} ₽`;
  const types = Object.fromEntries(data.types.map(t => [t.id, t]));
  const countries = Object.fromEntries(data.countries.map(c => [c.id, c]));
  const periods = Object.fromEntries(data.periods.map(p => [p.id, p]));
  let items = readCart(storage);
  let checkoutExtras;
  const total = key => items.reduce((sum, it) => sum + it[key], 0);
  const meta = it => [countries[it.country].name, it.city ? `${it.operator}, ${it.city}` : '', periods[it.period].label].filter(Boolean).join(' · ');
  const persist = () => {
    saveCart(storage, items);
    const count = items.reduce((sum, it) => sum + it.qty, 0);
    document.querySelectorAll('[data-lk-cart]').forEach(button => {
      button.hidden = !count && !document.body.classList.contains('lk--admin');
      button.setAttribute('aria-label', `Корзина, товаров: ${count}`);
      get('b', button).textContent = count > 99 ? '99+' : count;
    });
  };
  const totals = label => `${total('discount') ? `<div class="totals__row"><span>Без скидки</span><span>${rub(total('subtotal'))}</span></div><div class="totals__row totals__row--good"><span>Скидка</span><span>−${rub(total('discount'))}</span></div>` : ''}<div class="totals__row totals__row--main"><span>${label}</span><span>${rub(total('total'))}</span></div>`;
  function renderCart() {
    const body = get('#cart-body');
    const scroll = get('.cart-list', body)?.scrollTop || 0;
    if (!items.length) {
      body.innerHTML = `<div class="cart-empty"><span class="cart-empty__icon">${icon('cart')}</span><p class="cart-empty__title">Корзина пуста</p><p>Добавьте прокси в корзину на странице покупки.</p></div><a class="btn btn--primary btn--block" href="../#quickbuy">Выбрать прокси</a>`;
      return;
    }
    body.innerHTML = `<ul class="cart-list" tabindex="0" aria-label="Товары в корзине">${items.map((it, i) => `<li class="cart-row"><div class="cart-row__info"><b>${esc(types[it.type].name)}</b><span>${esc(meta(it))}</span>${it.coupon ? `<span class="cart-row__coupon">Купон ${esc(it.coupon)}</span>` : ''}</div><button class="sv-act is-del cart-row__remove" type="button" data-remove="${i}" aria-label="Удалить: ${esc(types[it.type].name)}">${icon('trash')}</button><div class="cart-row__bottom"><div class="cart-step" role="group" aria-label="Количество, шт."><button type="button" data-step="${i}" data-delta="-1" aria-label="Меньше"${it.qty <= 1 ? ' disabled' : ''}>−</button><span aria-live="polite">${it.qty}</span><button type="button" data-step="${i}" data-delta="1" aria-label="Больше"${it.qty >= cartStock(it) ? ' disabled' : ''}>+</button></div><div class="cart-row__price">${it.discount ? `<s>${rub(it.subtotal)}</s>` : ''}<b>${rub(it.total)}</b></div></div></li>`).join('')}</ul><div class="cart-foot"><div class="totals">${totals('Итого')}</div><button type="button" class="btn btn--primary btn--xl btn--block" data-checkout>Перейти к оплате</button><a class="cart-foot__more btn" href="../#quickbuy">Добавить ещё прокси</a></div>`;
    get('.cart-list', body).scrollTop = scroll;
  }
  function renderCheckout() {
    get('#checkout-account').textContent = email;
    get('#checkout-items').innerHTML = items.map(it => `<div class="co__item"><div class="co__item-info"><b>${esc(types[it.type].name)}</b><span>${esc(meta(it))} · ${it.qty} шт.</span></div><div class="co__item-price">${it.discount ? `<s>${rub(it.subtotal)}</s>` : ''}<b>${rub(it.total)}</b></div></div>`).join('');
    checkoutExtras.render();
    const code = items.find(it => it.coupon)?.coupon;
    get('#checkout-coupon-entry').hidden = !!code;
    get('#checkout-coupon-ok').hidden = !code;
    const codes = [...new Set(items.map(it => it.coupon).filter(Boolean))];
    get('#checkout-coupon-code').textContent = codes.map(value => {
      const promo = data.promos.find(p => p.code === value);
      return promo ? `${value} −${promo.discount}%` : value;
    }).join(' · ');
    get('#checkout-coupon-input').removeAttribute('aria-invalid');
    const message = get('#checkout-coupon-msg');
    message.className = 'coupon__msg'; message.textContent = '';
    const eligible = items.filter(it => it.coupon).length;
    if (eligible && eligible < items.length) { message.classList.add('is-ok'); message.textContent = `Скидка действует на ${eligible} из ${items.length} позиций.`; }
  }
  mountPaymentOptions(get('#pay-options'));
  checkoutExtras = mountCheckoutExtras(checkout, { getItems: () => items, clearCoupon() { items.forEach(it => repriceCartItem(it, '')); persist(); renderCheckout(); } });
  cartDialog.addEventListener('click', event => {
    const remove = event.target.closest('[data-remove]');
    const step = event.target.closest('[data-step]');
    if (event.target.closest('[data-close]')) return cartDialog.close();
    if (remove || step) {
      const at = Number((remove || step).dataset[remove ? 'remove' : 'step']);
      if (!items[at]) return;
      if (remove) items.splice(at, 1);
      else { items[at].qty = Math.max(1, Math.min(cartStock(items[at]), items[at].qty + Number(step.dataset.delta))); repriceCartItem(items[at]); }
      persist(); renderCart();
      (get(remove ? `[data-remove="${Math.min(at, items.length - 1)}"]` : `[data-step="${at}"][data-delta="${step.dataset.delta}"]`, cartDialog) || get('button, a', get('#cart-body')))?.focus({ preventScroll: true });
    }
    if (event.target.closest('[data-checkout]') && items.length) {
      cartDialog.close();
      get('#checkout-form').hidden = false;
      get('#checkout-success').hidden = true;
      get('#checkout-consent').checked = false;
      get('#checkout-consent').removeAttribute('aria-invalid');
      get('#checkout-consent-err').textContent = '';
      get('#checkout-coupon-msg').textContent = '';
      get('#checkout-coupon').open = false;
      get('#checkout-coupon-input').value = items.find(it => it.coupon)?.coupon || '';
      checkoutExtras.reset();
      renderCheckout(); checkout.showModal();
      if (items.some(it => it.coupon)) get('#checkout-coupon').open = true;
    }
  });
  const applyCoupon = () => {
    const code = get('#checkout-coupon-input').value.trim().toUpperCase();
    const checks = items.map(it => checkCoupon(code, it));
    const ok = code && checks.some(check => check.ok);
    const message = get('#checkout-coupon-msg');
    if (!ok) {
      message.className = 'coupon__msg is-error';
      message.textContent = !code ? 'Введите код купона.' : checks[0]?.msg || 'Купон недоступен.';
      get('#checkout-coupon-input').setAttribute('aria-invalid', 'true');
      get('#checkout-coupon-input').focus({ preventScroll: true });
      revealCheckoutFeedback(message);
      return;
    }
    const replaced = checkoutExtras.useCoupon();
    items.forEach(it => repriceCartItem(it, code));
    persist(); renderCheckout();
    if (replaced) { message.classList.add('is-ok'); message.textContent = ['Купон применён вместо скидки за подписку.', message.textContent].filter(Boolean).join(' '); }
    get('#checkout-coupon-clear').focus({ preventScroll: true });
    revealCheckoutFeedback(message);
  };
  checkout.addEventListener('click', event => {
    if (event.target.closest('[data-close]')) checkout.close();
    if (event.target.closest('#checkout-edit')) { checkout.close(); renderCart(); cartDialog.showModal(); }
    if (event.target.closest('#checkout-coupon-apply')) applyCoupon();
    if (event.target.closest('#checkout-coupon-clear')) {
      items.forEach(it => repriceCartItem(it, '')); persist(); renderCheckout();
      get('#checkout-coupon-input').value = ''; get('#checkout-coupon-msg').textContent = '';
      get('#checkout-coupon summary').focus({ preventScroll: true });
    }
  });
  get('#checkout-coupon-input').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); applyCoupon(); } });
  get('#checkout-coupon-input').addEventListener('input', () => { get('#checkout-coupon-input').removeAttribute('aria-invalid'); get('#checkout-coupon-msg').textContent = ''; });
  get('#checkout-consent').addEventListener('change', () => { get('#checkout-consent').removeAttribute('aria-invalid'); get('#checkout-consent-err').textContent = ''; });
  get('#checkout-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!items.length) { checkout.close(); renderCart(); return cartDialog.showModal(); }
    if (!checkoutExtras.validate()) return;
    if (!get('#checkout-consent').checked) {
      get('#checkout-consent').setAttribute('aria-invalid', 'true');
      get('#checkout-consent-err').textContent = 'Нужно согласие на обработку данных.';
      return get('#checkout-consent').focus();
    }
    // Демонстрационный сценарий, как на главной. В production здесь серверное создание заказа/платежа.
    get('#checkout-form').hidden = true; get('#checkout-success').hidden = false;
    get('#checkout-success').scrollTop = 0;
    get('#checkout-success-text').textContent = 'Доступы и инструкции появятся в личном кабинете после подтверждения оплаты.';
    items = []; persist();
    get('#checkout-success a').focus({ preventScroll: true });
  });
  for (const dialog of [cartDialog, checkout]) dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  instance = { open() { items = readCart(storage); persist(); renderCart(); if (!cartDialog.open) cartDialog.showModal(); } };
  addEventListener('storage', event => {
    if (event.key !== CART_KEY) return;
    items = readCart(storage); persist();
    if (cartDialog.open) renderCart();
    if (checkout.open) { checkout.close(); renderCart(); cartDialog.showModal(); toast('Корзина обновилась в другой вкладке'); }
  });
  return instance.open();
}
