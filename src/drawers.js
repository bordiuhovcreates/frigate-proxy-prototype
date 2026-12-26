/* Общая оболочка окон. Уведомления сохраняют собственный формат.
   Native dialog оставляет Escape, фокус, inert и немедленный submit/close.
   CSS сохраняет верхний слой до конца анимации закрытия. */
import { icon } from './icons.js';
import { selectionAnchor, compactSelection, placeSelection } from './selection-popup.js';
import { alignCartList } from './cart-layout.js';

const nativeOpen = HTMLDialogElement.prototype.showModal;
const prepared = new WeakSet();
const drawerStack = [];
const nestedParents = new WeakMap();
const backControls = new WeakMap();
const frames = '.modal__inner, .px-form, .ba-form, .pf-form, .pg-dialog-form, .ct-form, .hm-confirm, .hm-edit, .lk-menu__in, .lk-sheet__in, .bt-picker, .call, .tipbox__inner';
const heads = 'header, .pf-edit-head, .ba-form__head, .modal__head, .dd__sheet-head';
const feet = 'footer, .pf-form__actions, .ct-form__actions';

function layout(d) {
  if (!d.classList.contains('site-drawer')) return;
  d.classList.toggle('drawer--pinned', d.matches('#cart-dialog, #checkout-dialog'));
  ensureClose(d);
  if (d.matches('.dd__popup')) d.querySelector('.dd__sheet-head')?.classList.add('drawer-head');
  // Information and date windows previously had no shared heading row.
  const simple = d.querySelector('.tipbox__inner, .call');
  if (simple && !simple.querySelector(':scope > header')) {
    const head = document.createElement('header'); simple.prepend(head);
    const title = simple.querySelector('h2'); if (title) head.append(title);
    const close = d.querySelector('.tipbox__close, [data-drawer-close]'); if (close) { close.classList.remove('drawer-close', 'tipbox__close'); head.append(close); }
    if (simple.matches('.call')) {
      const foot = document.createElement('footer'); simple.append(foot);
      simple.querySelectorAll('.call__dial, .call__close').forEach(x => foot.append(x));
    }
  }
  if (d.matches('.lk-cal') && !d.querySelector(':scope > .drawer-head')) {
    const head = document.createElement('header'); head.className = 'drawer-head';
    head.append(Object.assign(document.createElement('h2'), { textContent: 'Выбор даты' }));
    const close = d.querySelector('[data-drawer-close]'); if (close) { close.classList.remove('drawer-close'); head.append(close); }
    d.prepend(head);
  }
  d.querySelector('.cart-list')?.classList.add('drawer-scroll');
  if (d.id === 'cart-dialog') alignCartList(d.querySelector('.cart-list'));
  d.querySelector('.cart-foot')?.classList.add('drawer-foot');
  const checkout = d.querySelector('form.co');
  if (checkout && !checkout.querySelector(':scope > .drawer-scroll')) {
    const scroll = document.createElement('div'); scroll.className = 'drawer-scroll';
    const foot = document.createElement('div'); foot.className = 'drawer-foot co-drawer-foot';
    checkout.prepend(scroll); checkout.append(foot);
    const main = checkout.querySelector('.co__main');
    const side = checkout.querySelector('.co__side');
    const account = main?.querySelector('.co__field:not(fieldset)');
    // Состав заказа и купон видны до длинного списка оплаты.
    [account, side, main].filter(Boolean).forEach(el => scroll.append(el));
    checkout.querySelectorAll('.co__totals, .co__consent, .co__footer').forEach(el => foot.append(el));
  }
  for (const frame of d.querySelectorAll(frames)) {
    frame.classList.add('drawer-frame');
    const head = [...frame.children].find(x => x.matches(heads));
    head?.classList.add('drawer-head');
    const foot = [...frame.children].find(x => x.matches(feet));
    foot?.classList.add('drawer-foot');
    if (frame.matches('.modal__inner, .lk-menu__in, .lk-sheet__in, .bt-picker')) continue;
    if (frame.querySelector(':scope > .drawer-scroll')) continue;
    const children = [...frame.children].filter(x => x !== head && x !== foot);
    const body = children.find(x => x.matches('.px-form__body, .ba-form__body, .pf-form__fields'));
    if (body) { body.classList.add('drawer-scroll'); continue; }
    if (children.length) {
      const scroll = document.createElement('div'); scroll.className = 'drawer-scroll';
      frame.insertBefore(scroll, children[0]); children.forEach(x => scroll.append(x));
    }
  }
  // Keep submit controls inside their original forms: validation and listeners
  // are unchanged. Public auth steps reuse one dialog and may replace content.
  for (const form of d.querySelectorAll('form.modal__body:not(.co), .auth__form')) {
    form.classList.add('drawer-public-form');
    if (form.querySelector(':scope > .drawer-foot')) continue;
    const children = [...form.children];
    const submit = children.findIndex(x => x.matches('button[type="submit"], .auth__buttons, .auth__pair') || (form.matches('[data-auth-view="sent"]') && x.matches('button')));
    if (submit < 0) continue;
    const foot = document.createElement('div'); foot.className = 'drawer-foot';
    const scroll = document.createElement('div'); scroll.className = 'drawer-scroll';
    form.prepend(scroll); children.slice(0, submit).forEach(x => scroll.append(x));
    form.append(foot); children.slice(submit).forEach(x => foot.append(x));
  }
  const close = d.querySelector('button[data-drawer-back], button[aria-label^="Закрыть"], button[data-x], button[data-drawer-close]');
  if (close && nestedParents.get(d)?.open && !close.hasAttribute('data-drawer-back')) {
    if (!backControls.has(close)) {
      backControls.set(close, { html: close.innerHTML, label: close.getAttribute('aria-label'), title: close.getAttribute('title') });
      close.addEventListener('click', (e) => {
        if (!close.hasAttribute('data-drawer-back')) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        close.closest('dialog')?.close();
      }, true);
    }
    close.dataset.drawerBack = '';
    close.innerHTML = icon('arrowLeft');
    close.setAttribute('aria-label', 'Назад');
    close.setAttribute('title', 'Назад');
  } else if (close?.hasAttribute('data-drawer-back') && !nestedParents.get(d)?.open) {
    const original = backControls.get(close);
    close.removeAttribute('data-drawer-back');
    close.innerHTML = original?.html || icon('close');
    for (const attr of ['label', 'title']) {
      const name = attr === 'label' ? 'aria-label' : attr;
      original?.[attr] ? close.setAttribute(name, original[attr]) : close.removeAttribute(name);
    }
  }
}
function ensureClose(d) {
  if (d.querySelector('button[aria-label^="Закрыть"], [data-x], .dd__close, [data-drawer-close], [data-drawer-back]')) return;
  const close = document.createElement('button'); close.type = 'button';
  close.className = 'icon-btn icon-btn--plain drawer-close'; close.dataset.drawerClose = '';
  close.setAttribute('aria-label', 'Закрыть'); close.innerHTML = icon('close');
  close.addEventListener('click', e => { e.stopPropagation(); d.close(); }); d.prepend(close);
}
const observer = new MutationObserver(records => {
  const dialogs = new Set(records.map(r => r.target.closest?.('dialog.site-drawer')).filter(Boolean));
  dialogs.forEach(d => { if (d.open) layout(d); });
});
HTMLDialogElement.prototype.showModal = function showModal() {
  if (this.matches('[data-notification-dialog], [data-image-dialog]')) return nativeOpen.call(this);
  if (this.matches('.dd__popup')) selectionAnchor(this, this.closest('.dd')?.querySelector('.dd__button'), this.querySelectorAll('.dd__option').length);
  if (compactSelection(this)) {
    this.classList.remove('site-drawer'); this.classList.add('selection-popup');
    nativeOpen.call(this); placeSelection(this); return;
  }
  this.classList.remove('selection-popup');
  this.classList.add('site-drawer'); this.classList.remove('is-full');
  const parent = [...drawerStack].reverse().find(d => d !== this && d.open);
  nestedParents.set(this, parent || null);
  this.classList.toggle('drawer--nested', Boolean(parent));
  if (!prepared.has(this)) {
    prepared.add(this);
    // Empty space inside a full-height panel is not a backdrop click.
    this.addEventListener('click', e => {
      if (e.target !== this) return;
      const r = this.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) e.stopImmediatePropagation();
    }, true);
    observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    this.addEventListener('close', () => {
      if (this.open) return;
      const index = drawerStack.indexOf(this);
      if (index !== -1) drawerStack.splice(index, 1);
      for (const child of [...drawerStack]) {
        if (nestedParents.get(child) === this && child.open) child.close();
      }
    });
  }
  layout(this);
  nativeOpen.call(this);
  const index = drawerStack.indexOf(this);
  if (index !== -1) drawerStack.splice(index, 1);
  drawerStack.push(this);
};
addEventListener('resize', () => document.querySelectorAll('dialog[open]').forEach(d => {
  if (!d.selectionAnchor) return layout(d);
  d.classList.toggle('selection-popup', !!compactSelection(d));
  d.classList.toggle('site-drawer', !compactSelection(d));
  if (compactSelection(d)) placeSelection(d); else layout(d);
}));

// Native single selects share the drawer too. Preserve their input/change
// contract instead of rewriting the forms or their data models.
let selectDrawer;
function openSelect(select) {
  if (select.disabled || select.multiple || select.size > 1) return;
  selectDrawer ||= document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'lk-menu drawer-select' }));
  const d = selectDrawer;
  if (d.open) d.close();
  d.replaceChildren();
  const frame = d.appendChild(Object.assign(document.createElement('div'), { className: 'lk-menu__in' }));
  const header = frame.appendChild(document.createElement('header'));
  const title = header.appendChild(document.createElement('p'));
  const label = select.labels?.[0]?.cloneNode(true);
  label?.querySelectorAll('select, input, button, textarea').forEach(el => el.remove());
  const labelled = select.getAttribute('aria-labelledby')?.split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ').trim();
  title.textContent = select.getAttribute('aria-label') || labelled || label?.textContent.trim() || 'Выберите вариант';
  d.setAttribute('aria-label', title.textContent);
  const close = header.appendChild(Object.assign(document.createElement('button'), { type: 'button', className: 'icon-btn icon-btn--plain', innerHTML: icon('close') }));
  close.setAttribute('aria-label', 'Закрыть'); close.onclick = () => d.close();
  const list = frame.appendChild(document.createElement('ul'));
  [...select.options].forEach((option, index) => {
    if (option.hidden) return;
    const li = list.appendChild(document.createElement('li'));
    const b = li.appendChild(Object.assign(document.createElement('button'), { type: 'button', disabled: option.disabled || option.parentElement.disabled }));
    b.dataset.opt = String(index);
    b.appendChild(Object.assign(document.createElement('span'), { textContent: option.textContent }));
    if (index === select.selectedIndex) { b.setAttribute('aria-current', 'true'); b.autofocus = true; b.insertAdjacentHTML('beforeend', icon('checkCircle')); }
    b.onclick = () => {
      if (select.selectedIndex !== index) { select.selectedIndex = index; select.dispatchEvent(new Event('input', { bubbles: true })); select.dispatchEvent(new Event('change', { bubbles: true })); }
      d.close();
    };
  });
  d.onkeydown = e => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); const buttons = [...list.querySelectorAll('button:not(:disabled)')], i = buttons.indexOf(document.activeElement);
    buttons[e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus();
  };
  d.addEventListener('close', () => select.isConnected && select.focus({ preventScroll: true }), { once: true });
  d.onclick = e => { if (e.target === d) d.close(); };
  selectionAnchor(d, select, [...select.options].filter(o => !o.hidden).length);
  d.showModal();
}
document.addEventListener('pointerdown', e => { if (e.target.matches('select:not([multiple])') && e.button === 0) { e.preventDefault(); openSelect(e.target); } }, true);
document.addEventListener('keydown', e => { if (e.target.matches('select:not([multiple])') && [' ', 'Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); openSelect(e.target); } }, true);
