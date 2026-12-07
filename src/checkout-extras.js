import data from './data.json';
import { DEMO_BALANCE, DEMO_CHANNEL_CODE } from './demo-account.js';

const methods = [...data.payments.methods, ...data.payments.extra, ...data.payments.checkoutExtra];
const channelPercent = data.promos.find(p => p.id === 'telegram').discount;
const rub = n => `${new Intl.NumberFormat('ru-RU').format(Math.round(n))} ₽`;

export function revealCheckoutFeedback(node) {
  if (node?.textContent) node.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}

// Скидка подписчика заменяет купон. Комиссия начисляется на сумму после скидки.
// Неизвестную комиссию возвращает платёжный сервер, а не предполагает макет.
export function checkoutQuote(items, methodId, channel = false) {
  const priced = items.map(item => {
    const discount = channel ? Math.round(item.subtotal * channelPercent / 100) : item.discount;
    return { ...item, discount, total: item.subtotal - discount };
  });
  const sum = key => priced.reduce((n, item) => n + item[key], 0);
  const method = methods.find(m => m.id === methodId);
  const percent = method && data.payments.fees[method.id];
  const fee = percent === undefined ? 0 : Math.round(sum('total') * percent / 100);
  return { items: priced, method, percent, fee, subtotal: sum('subtotal'), discount: sum('discount'), total: sum('total') + fee };
}

export function mountCheckoutExtras(dialog, { getItems, clearCoupon }) {
  const $ = selector => dialog.querySelector(selector);
  let channel = false;
  const selected = () => $('#pay-options input:checked');
  const quote = () => checkoutQuote(getItems(), selected()?.value, channel);
  const error = $('#checkout-payment-error');
  const channelInput = $('#checkout-channel-input');
  const channelMessage = $('#checkout-channel-msg');
  const clearPaymentError = () => {
    error.hidden = true;
    error.querySelector('p').textContent = '';
    dialog.querySelectorAll('#pay-options input').forEach(input => input.removeAttribute('aria-invalid'));
  };
  const clearChannelMessage = () => {
    channelInput.removeAttribute('aria-invalid');
    channelMessage.className = 'coupon__msg';
    channelMessage.textContent = '';
  };
  function render() {
    clearPaymentError();
    const q = quote();
    const main = q.method && q.percent === undefined ? `от ${rub(q.total)}` : rub(q.total);
    const note = !q.method ? 'Выберите способ оплаты.' : q.percent === undefined ? 'Комиссия платёжной системы уточняется при оплате.' : q.percent ? `С учётом комиссии ${q.percent}% (+${rub(q.fee)})` : 'Без комиссии';
    $('#checkout-totals').innerHTML = `<div class="totals">${q.discount ? `<div class="totals__row"><span>Стоимость</span><span>${rub(q.subtotal)}</span></div><div class="totals__row totals__row--good"><span>${channel ? 'Скидка за подписку 5%' : 'Скидка'}</span><span>−${rub(q.discount)}</span></div>` : ''}<div class="totals__row totals__row--main"><span>К оплате</span><span>${main}</span></div><p class="co__fee-note">${note}</p></div>`;
    $('#checkout-pay').textContent = q.method && q.percent === undefined ? 'Перейти к оплате' : `Оплатить ${rub(q.total)}`;
    dialog.querySelectorAll('.co__item-price').forEach((node, index) => {
      const item = q.items[index];
      if (item) node.innerHTML = `${item.discount ? `<s>${rub(item.subtotal)}</s>` : ''}<b>${rub(item.total)}</b>`;
    });
    $('#checkout-channel-entry').hidden = channel;
    $('#checkout-channel-ok').hidden = !channel;
    $('#checkout-channel-code').textContent = `${DEMO_CHANNEL_CODE} −${channelPercent}%`;
    $('#checkout-discount-title').textContent = channel || getItems().some(item => item.coupon) ? 'Скидка применена' : 'Есть купон?';
  }
  function setPaymentError(message, topup = false) {
    error.querySelector('p').textContent = message;
    error.querySelector('a').hidden = !topup;
    error.hidden = false;
    const input = selected() || $('#pay-options input');
    input?.setAttribute('aria-invalid', 'true');
    input?.focus({ preventScroll: true });
    error.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    return false;
  }
  function validate() {
    clearPaymentError();
    const q = quote();
    if (!q.method) return setPaymentError('Выберите способ оплаты, чтобы продолжить.');
    if (!getItems().length) return setPaymentError('Заказ пуст. Добавьте прокси перед оплатой.');
    if (q.method.id === 'wallet' && q.total > DEMO_BALANCE) return setPaymentError(`Недостаточно средств. На кошельке ${rub(DEMO_BALANCE)}, к оплате ${rub(q.total)}. Не хватает ${rub(q.total - DEMO_BALANCE)}.`, true);
    return true;
  }
  function applyChannel() {
    clearChannelMessage();
    const code = channelInput.value.trim().toUpperCase();
    if (code !== DEMO_CHANNEL_CODE) {
      channelMessage.className = 'coupon__msg is-error';
      channelMessage.textContent = code ? 'Промокод не найден. Проверьте код в профиле.' : 'Введите промокод за подписку.';
      channelInput.setAttribute('aria-invalid', 'true');
      channelInput.focus({ preventScroll: true });
      revealCheckoutFeedback(channelMessage);
      return;
    }
    const replaced = getItems().some(item => item.coupon);
    channel = true;
    clearCoupon();
    render();
    channelMessage.className = 'coupon__msg is-ok';
    channelMessage.textContent = replaced ? 'Скидка 5% за подписку применена вместо купона.' : 'Скидка 5% за подписку применена.';
    $('#checkout-channel-clear').focus({ preventScroll: true });
    revealCheckoutFeedback(channelMessage);
  }
  $('#pay-options').querySelectorAll('input').forEach(input => input.setAttribute('aria-describedby', 'checkout-payment-error'));
  $('#pay-options').addEventListener('change', render);
  $('#checkout-channel-apply').addEventListener('click', applyChannel);
  channelInput.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); applyChannel(); } });
  channelInput.addEventListener('input', clearChannelMessage);
  $('#checkout-channel-clear').addEventListener('click', () => {
    channel = false; clearChannelMessage(); render();
    channelInput.focus({ preventScroll: true });
  });
  return {
    render, validate, quote, setPaymentError,
    reset() { channel = false; clearChannelMessage(); channelInput.value = DEMO_CHANNEL_CODE; clearPaymentError(); },
    useCoupon() {
      const replaced = channel;
      channel = false; clearChannelMessage();
      return replaced;
    },
  };
}
