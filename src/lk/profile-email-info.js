import { icon } from '../icons.js';

// Те же .tip / .tooltip / .tipbox, что у информационных значков главной.
export function mountEmailInfo(button) {
  button.innerHTML = icon('info');
  const tooltip = document.createElement('div');
  tooltip.id = 'profile-email-tooltip';
  tooltip.className = 'tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  const dialog = document.createElement('dialog');
  dialog.id = 'profile-email-info-dialog';
  dialog.className = 'tipbox';
  dialog.setAttribute('aria-labelledby', 'profile-email-info-title');
  dialog.innerHTML = `<div class="tipbox__inner"><h2 class="tipbox__title" id="profile-email-info-title">Подтверждение почты</h2><button class="icon-btn icon-btn--plain tipbox__close" type="button" aria-label="Закрыть">${icon('close')}</button><p class="tipbox__text" data-email-note></p></div>`;
  document.body.append(tooltip, dialog);
  let message = '', suppressTip = false;
  const hide = () => { tooltip.hidden = true; button.removeAttribute('aria-describedby'); };
  const show = () => {
    if (suppressTip || matchMedia('(max-width: 767px)').matches || button.hidden || dialog.open) return;
    tooltip.textContent = message;
    tooltip.hidden = false;
    button.setAttribute('aria-describedby', tooltip.id);
    const r = button.getBoundingClientRect(), t = tooltip.getBoundingClientRect();
    tooltip.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - t.width / 2, document.documentElement.clientWidth - t.width - 8))}px`;
    tooltip.style.top = `${r.top - t.height - 8 < 72 ? r.bottom + 8 : r.top - t.height - 8}px`;
  };
  button.addEventListener('mouseenter', show);
  button.addEventListener('mouseleave', () => { suppressTip = false; if (document.activeElement !== button) hide(); });
  button.addEventListener('focus', show);
  button.addEventListener('blur', () => { suppressTip = false; hide(); });
  button.addEventListener('click', () => {
    suppressTip = true;
    hide();
    if (!dialog.open) dialog.showModal();
    button.setAttribute('aria-expanded', 'true');
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    suppressTip = true;
    button.setAttribute('aria-expanded', 'false');
    // При возврате фокуса после закрытия не оставляем подсказку поверх страницы.
    hide();
  });
  addEventListener('scroll', hide, { passive: true });
  addEventListener('resize', hide);
  addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  addEventListener('hashchange', () => { hide(); if (dialog.open) dialog.close(); });
  return {
    update(text, visible) {
      message = text;
      tooltip.textContent = text;
      dialog.querySelector('[data-email-note]').textContent = text;
      button.hidden = !visible;
      if (!visible) { hide(); if (dialog.open) dialog.close(); }
    },
  };
}
