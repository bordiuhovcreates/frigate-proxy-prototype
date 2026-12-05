import { icon } from '../icons.js';
import { toast } from './shell.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rub = (n) => `${new Intl.NumberFormat('ru-RU').format(n)}\u00a0₽`;
export const paymentName = (method) => method.full || method.label || method.id;

export function mountTopup(dialog, methods, fees = {}) {
  const $ = (s) => dialog.querySelector(s), $$ = (s) => [...dialog.querySelectorAll(s)];
  const form = $('[data-topup]'), picker = $('[data-payment-picker]'), sum = $('#ba-sum');
  const trigger = $('[data-choose-method]');
  let selected = methods[0]?.id, choosing = false;
  const value = () => Number(sum.value.replace(/\D/g, ''));
  const current = () => methods.find((m) => m.id === selected);
  const setError = (text) => { sum.setAttribute('aria-invalid', String(!!text)); $('#ba-sum-err').textContent = text; };
  $('[data-payment-options]').innerHTML = methods.map((m) => `<li data-payment-row="${esc(m.id)}"><button class="bt-option" type="button" data-payment-option="${esc(m.id)}" aria-pressed="false"><span class="bt-option-icon" aria-hidden="true">${icon(m.icon)}</span><span class="bt-option-name">${esc(paymentName(m))}</span><span class="bt-option-check" aria-hidden="true">${icon('checkCircle')}</span></button></li>`).join('');
  $('[data-chips]').innerHTML = [500, 1000, 3000, 5000].map((n) => `<button class="ba-chip" type="button" data-sum="${n}">${rub(n)}</button>`).join('');
  function render() {
    const method = current(), n = value(), fee = method && fees[method.id];
    const total = fee === undefined ? null : Math.round(n * (1 + fee / 100));
    $('[data-t-sum]').textContent = rub(n);
    $('[data-t-fee]').textContent = total === null ? 'Может взять система' : `${fee}\u00a0%, ${rub(total - n)}`;
    $('[data-t-total]').textContent = total === null ? `от\u00a0${rub(n)}` : rub(total);
    $('[data-pay]').textContent = n ? `Пополнить на\u00a0${rub(n)}` : 'Пополнить';
    $('[data-pay]').disabled = !method;
    trigger.disabled = !method;
    $('[data-payment-name]').textContent = method ? paymentName(method) : 'Способы оплаты недоступны';
    $('[data-payment-icon]').innerHTML = method ? icon(method.icon) : '';
    $$('[data-payment-option]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.paymentOption === selected)));
    $$('[data-sum]').forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.sum) === n)));
  }
  function filter() {
    const q = $('[data-payment-search]').value.trim().toLocaleLowerCase('ru-RU');
    let count = 0;
    for (const m of methods) {
      const show = `${paymentName(m)} ${m.label || ''} ${m.id}`.toLocaleLowerCase('ru-RU').includes(q);
      $(`[data-payment-row="${CSS.escape(m.id)}"]`).hidden = !show;
      if (show) count++;
    }
    $('[data-payment-count]').textContent = q ? `Найдено: ${count} из ${methods.length}` : `Способов оплаты: ${methods.length}`;
    $('[data-payment-empty]').hidden = count > 0;
    $('[data-payment-frame]').hidden = count === 0;
    $('[data-payment-options]').scrollTop = 0;
    $('[data-payment-clear]').hidden = !q;
  }
  function showMain(focus = true) {
    choosing = false; form.hidden = false; picker.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    dialog.setAttribute('aria-labelledby', 'ba-d-title');
    dialog.classList.remove('bt-is-picking', 'is-full'); dialog.scrollTop = 0;
    if (focus) trigger.focus({ preventScroll: true });
  }
  function showPicker() {
    choosing = true; form.hidden = true; picker.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    dialog.setAttribute('aria-labelledby', 'bt-picker-title');
    dialog.classList.add('bt-is-picking'); dialog.scrollTop = 0;
    $('[data-payment-search]').value = ''; filter();
    if (matchMedia('(max-width: 767px)').matches) $('#bt-picker-title').focus({ preventScroll: true });
    else $('[data-payment-search]').focus({ preventScroll: true });
  }
  sum.addEventListener('input', () => { sum.value = sum.value.replace(/\D/g, ''); setError(''); render(); });
  $('[data-payment-search]').addEventListener('input', filter);
  dialog.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (e.target === dialog || get('[data-close-topup]')) return dialog.close();
    if (get('[data-choose-method]')) return showPicker();
    if (get('[data-payment-back]')) return showMain();
    if (get('[data-payment-clear], [data-payment-reset]')) {
      $('[data-payment-search]').value = ''; filter(); return $('[data-payment-search]').focus({ preventScroll: true });
    }
    const option = get('[data-payment-option]');
    if (option && methods.some((m) => m.id === option.dataset.paymentOption)) { selected = option.dataset.paymentOption; render(); return showMain(); }
    const chip = get('[data-sum]');
    if (chip) { sum.value = chip.dataset.sum; setError(''); render(); }
  });
  dialog.addEventListener('change', (e) => { if (e.target.matches('[data-agree]')) { $('[data-consent]').classList.remove('is-error'); $('[data-consent-error]').textContent = ''; } });
  picker.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) || !event.target.closest('[data-payment-option]')) return;
    const buttons = $$('[data-payment-option]').filter((button) => !button.closest('li').hidden), index = buttons.indexOf(document.activeElement);
    if (!buttons.length) return;
    event.preventDefault();
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length;
    buttons[to].focus();
  });
  dialog.addEventListener('cancel', (e) => { if (choosing) { e.preventDefault(); showMain(); } });
  dialog.addEventListener('close', () => showMain(false));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!value()) { setError('Введите сумму'); return sum.focus(); }
    if (!current()) return;
    if (!$('[data-agree]').checked) {
      $('[data-consent]').classList.add('is-error'); $('[data-consent-error]').textContent = 'Подтвердите согласие с условиями.'; return $('[data-agree]').focus();
    }
    toast('Открываем страницу оплаты');
  });
  render(); filter();
  return { open() { setError(''); $('[data-consent]').classList.remove('is-error'); $('[data-consent-error]').textContent = ''; showMain(false); dialog.showModal(); } };
}
