/* Меню сообщения: правая кнопка мыши (и клавиша меню), на телефоне долгое нажатие */
import { openMenu } from './shell.js';
import { icon } from '../icons.js';

const svg = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONS = {
  'Ответить': '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="m12 9.25h-6.19l2.72-2.72c.29-.29.29-.77 0-1.06s-.77-.29-1.06 0l-4 4c-.29.29-.29.77 0 1.06l4 4c.15.15.34.22.53.22s.38-.07.53-.22c.29-.29.29-.77 0-1.06l-2.72-2.72h6.19c2.9 0 5.25 2.36 5.25 5.25v2c0 .41.34.75.75.75s.75-.34.75-.75v-2c0-3.72-3.03-6.75-6.75-6.75z"/></svg>',
  'Скопировать': icon('copy'),
  'Изменить': '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M1.172,19.119A4,4,0,0,0,0,21.947V24H2.053a4,4,0,0,0,2.828-1.172L18.224,9.485,14.515,5.776Z"/><path d="M23.145.855a2.622,2.622,0,0,0-3.71,0L15.929,4.362l3.709,3.709,3.507-3.506A2.622,2.622,0,0,0,23.145.855Z"/></svg>',
  'Добавить шаблон': icon('bolt'),
  'Открыть снимок': svg('M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4'),
  'Скачать снимок': svg('M12 4v11m-5-5 5 5 5-5M5 20h14'),
  'Удалить': icon('trash'),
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
