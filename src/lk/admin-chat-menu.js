/* Меню сообщения: правая кнопка мыши (и клавиша меню), на телефоне долгое нажатие */
import { openMenu } from './shell.js';
import { icon } from '../icons.js';
import { chatIcon } from '../chat-icon-assets.js';

const svg = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONS = {
  'Ответить': '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M24,11.5v12.5h-3V11.5c0-.275-.224-.5-.5-.5H11.539l5.509,5.927-2.197,2.043-7.126-7.669c-.976-.976-.976-2.626,.038-3.64L14.817,.062l2.198,2.041-5.476,5.896h8.961c1.93,0,3.5,1.57,3.5,3.5ZM10.016,2.104L7.817,.062,.762,7.661c-1.013,1.014-1.013,2.664-.038,3.64l7.126,7.669,2.197-2.043L3.146,9.501,10.016,2.104Z"/></svg>',
  'Скопировать': icon('copy'),
  'Изменить': '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M1.172,19.119A4,4,0,0,0,0,21.947V24H2.053a4,4,0,0,0,2.828-1.172L18.224,9.485,14.515,5.776Z"/><path d="M23.145.855a2.622,2.622,0,0,0-3.71,0L15.929,4.362l3.709,3.709,3.507-3.506A2.622,2.622,0,0,0,23.145.855Z"/></svg>',
  'Добавить шаблон': icon('bolt'),
  'Открыть снимок': '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.122,12.536a3,3,0,0,0-4.244,0l-6.84,6.84A4.991,4.991,0,0,0,5,24H19a4.969,4.969,0,0,0,2.753-.833Z"/><circle cx="18" cy="6" r="2"/><path d="M19,0H5A5.006,5.006,0,0,0,0,5V16.586l5.464-5.464a5,5,0,0,1,7.072,0L23.167,21.753A4.969,4.969,0,0,0,24,19V5A5.006,5.006,0,0,0,19,0ZM18,10a4,4,0,1,1,4-4A4,4,0,0,1,18,10Z"/></svg>',
  'Скачать снимок': '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.293,7.121c-.391-.391-.391-1.023,0-1.414s1.023-.391,1.414,0l2.293,2.293V1c0-.553,.447-1,1-1s1,.447,1,1v7l2.293-2.293c.391-.391,1.023-.391,1.414,0s.391,1.023,0,1.414l-3.293,3.293c-.387,.387-.896,.582-1.405,.584l-.009,.002-.009-.002c-.509-.002-1.018-.197-1.405-.584l-3.293-3.293Zm13.707,4.879h-3c-1.103,0-2,.897-2,2s-.897,2-2,2h-4c-1.103,0-2-.897-2-2s-.897-2-2-2H3c-1.654,0-3,1.346-3,3v4c0,2.757,2.243,5,5,5h14c2.757,0,5-2.243,5-5v-4c0-1.654-1.346-3-3-3Z"/></svg>',
  'Удалить': chatIcon('trash'),
};
const look = { variant: 'chat-message', renderOption: (name) => `<span class="ach-msg-act">${ICONS[name]}${name}</span>` };

export function mountMessageMenu(talk, actionsFor) {
  let timer = 0;
  let start = null;
  let openedAt = 0;
  // Список должен открываться у курсора, а не боковой панелью, поэтому крепим его к невидимой точке вне чата
  const point = Object.assign(document.createElement('button'), { type: 'button', tabIndex: -1, className: 'ach-menu-at' });
  point.setAttribute('aria-hidden', 'true');
  document.body.append(point);
  const show = (el, x, y) => {
    const actions = actionsFor(el);
    if (!actions.length || Date.now() - openedAt < 800) return;
    openedAt = Date.now();
    // Пункт выполняем после закрытия меню, чтобы фокус и панели не мешали друг другу
    const box = el.getBoundingClientRect();
    const width = Math.max(240, Math.round((innerWidth / 1920) * 300));
    Object.assign(point.style, { width: `${width}px`, left: `${Math.min(x || box.left, innerWidth - width - 12)}px`, top: `${y || box.bottom}px` });
    openMenu(point, 'Сообщение', actions.map(([name]) => name), '', (name) => setTimeout(() => actions.find(([x]) => x === name)[1]()), look);
  };
  const messageOf = (e) => e.target.closest('.sc-msg[data-at]');
  const cancel = () => clearTimeout(timer);

  talk.addEventListener('contextmenu', (e) => {
    const el = messageOf(e);
    if (!el) return;
    e.preventDefault();
    cancel();
    show(el, e.clientX, e.clientY);
  });
  talk.addEventListener('pointerdown', (e) => {
    const el = messageOf(e);
    if (!el || e.pointerType === 'mouse') return;
    start = [e.clientX, e.clientY];
    timer = setTimeout(() => {
      show(el, ...start);
      // Отпускание пальца не должно открыть снимок или закрыть только что открытое меню
      const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
      addEventListener('click', swallow, { capture: true, once: true });
      addEventListener('pointerup', () => setTimeout(() => removeEventListener('click', swallow, { capture: true }), 50), { once: true });
    }, 500);
  });
  talk.addEventListener('pointermove', (e) => { if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) cancel(); });
  for (const type of ['pointerup', 'pointercancel']) talk.addEventListener(type, cancel);
  talk.addEventListener('scroll', cancel, { capture: true, passive: true });
}
