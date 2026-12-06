import { icon } from '../icons.js';
import { openMenu } from './shell.js';
import { PAGE_SIZES, readPageSize, savePageSize } from './list-page-size-model.js';
import './list-page-size.css';

const mounted = new WeakMap();
export function createPageSize(root, key, onChange) {
  mounted.get(root)?.destroy();
  let storage;
  try { storage = localStorage; } catch { /* storage недоступен */ }
  let value = readPageSize(storage, key);
  let scheduled = false;
  root.dataset.pageSizeScope = key;
  root.classList.add('list-size-scope');

  function refresh() {
    scheduled = false;
    for (const pager of root.querySelectorAll('.ba-pager')) {
      // Вложенный профиль клиента имеет собственный размер и своё управление.
      if (pager.closest('[data-page-size-scope]') !== root) continue;
      let control = pager.querySelector('[data-list-page-size]');
      if (!control) {
        const box = document.createElement('div');
        box.className = 'list-page-size';
        box.innerHTML = `<span>На странице</span><button class="btn lk-btn2" type="button" data-list-page-size aria-haspopup="dialog"><span>${value}</span>${icon('chevron')}</button>`;
        const count = pager.querySelector('.ba-pager__count');
        if (count?.parentElement === pager) count.after(box);
        else pager.prepend(box);
        control = box.querySelector('button');
      }
      const label = control.querySelector('span');
      if (label.textContent !== String(value)) label.textContent = String(value);
      const aria = `Количество записей на странице: ${value}`;
      if (control.getAttribute('aria-label') !== aria) control.setAttribute('aria-label', aria);
      if (!pager.classList.contains('has-page-size')) pager.classList.add('has-page-size');
    }
  }
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(refresh);
  };
  const click = (event) => {
    const button = event.target.closest('[data-list-page-size]');
    if (!button || button.closest('[data-page-size-scope]') !== root) return;
    event.preventDefault();
    event.stopPropagation();
    openMenu(button, 'Записей на странице', PAGE_SIZES.map(String), String(value), (next) => {
      const size = savePageSize(storage, key, next);
      if (size === value) return;
      value = size;
      onChange(size);
      root.querySelectorAll('[data-scroll], .px-wrap, .cp-scroll').forEach(list => { list.scrollTop = 0; });
      refresh();
      root.querySelector('[data-list-page-size]')?.focus({ preventScroll: true });
    }, { compact: true });
  };
  root.addEventListener('click', click);
  const observer = new MutationObserver(schedule);
  observer.observe(root, { childList: true, subtree: true });
  schedule();
  const controller = {
    get value() { return value; },
    refresh,
    destroy() { observer.disconnect(); root.removeEventListener('click', click); },
  };
  mounted.set(root, controller);
  return controller;
}
