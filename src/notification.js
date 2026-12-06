import { icon } from './icons.js';

const active = new WeakMap();

export function disposeNotification(element) {
  active.get(element)?.();
}

// Общие разметка, время чтения и закрытие; положение и очередь задаёт страница.
export function renderNotification(element, message, kind = 'ok', onDismiss = () => {}) {
  disposeNotification(element);
  const text = String(message ?? '');
  if (!['ok', 'error', 'warn', 'info'].includes(kind)) kind = 'info';
  element.classList.remove('is-ok', 'is-error', 'is-warn', 'is-info');
  element.classList.add('site-notice', `is-${kind}`);
  element.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  element.innerHTML = `${kind === 'ok' ? icon('checkCircle') : kind === 'info' ? icon('info') : icon('exclamation')}<p><span></span></p><button type="button" class="icon-btn icon-btn--plain notification-close" aria-label="Скрыть сообщение">${icon('close')}</button>`;
  element.querySelector('p > span').textContent = text;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const lifetime = Math.min(14000, Math.max(4000, text.length * 70));
  let timer, y = null;
  const pause = () => clearTimeout(timer);
  const dispose = () => { pause(); controller.abort(); active.delete(element); };
  const dismiss = () => { if (controller.signal.aborted) return; dispose(); onDismiss(); };
  const resume = () => {
    if (controller.signal.aborted) return;
    pause();
    if (!element.matches(':hover') && !element.contains(document.activeElement)) timer = setTimeout(dismiss, lifetime);
  };
  element.querySelector('button').addEventListener('click', dismiss, options);
  element.addEventListener('pointerenter', pause, options);
  element.addEventListener('pointerleave', resume, options);
  element.addEventListener('focusin', pause, options);
  element.addEventListener('focusout', () => queueMicrotask(resume), options);
  element.addEventListener('touchstart', event => { y = event.touches[0].clientY; }, { ...options, passive: true });
  element.addEventListener('touchmove', event => {
    if (y !== null && y - event.touches[0].clientY > 24) { y = null; dismiss(); }
  }, { ...options, passive: true });
  active.set(element, dispose);
  resume();
}
