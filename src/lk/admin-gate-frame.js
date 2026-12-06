import { icon } from '../icons.js';
import { lkIcon } from './shell.js';
import './admin-gate-frame.css';

// Навигация остаётся внутри слоя входа; сама админка под ним сохраняет inert.
export function mountGateFrame(gate) {
  const events = new AbortController();
  const options = { signal: events.signal };
  const links = [
    ['profile', 'Личный кабинет', './profile.html'],
    ['proxy', 'Мои прокси', './proxy.html'],
    ['balance', 'Баланс', './balance.html'],
    ['orders', 'Заказы', './orders.html'],
    ['support', 'Поддержка', './support.html'],
  ];
  gate.innerHTML = `<header class="gate__header"><div class="gate__header-brand"></div><div class="gate__header-tools"><button class="burger gate__menu-button" type="button" aria-label="Открыть меню" aria-controls="gate-mobile-menu" aria-expanded="false" aria-haspopup="dialog"><span></span></button></div></header><div class="gate__content"></div><dialog class="lk-sheet gate__menu" id="gate-mobile-menu" aria-labelledby="gate-menu-title"><div class="lk-sheet__in"><header class="lk-sheet__head"><h2 id="gate-menu-title">Меню кабинета</h2><button type="button" class="icon-btn icon-btn--plain" data-gate-close aria-label="Закрыть меню">${icon('close')}</button></header><nav aria-label="Навигация кабинета"><ul class="lk-nav">${links.map(([name, text, href]) => `<li><a class="lk-nav__item" href="${href}">${lkIcon(name)}<span>${text}</span></a></li>`).join('')}</ul></nav></div></dialog>`;
  const logo = document.querySelector('[data-lk-top] .logo')?.cloneNode(true);
  if (logo) gate.querySelector('.gate__header-brand').append(logo);
  const theme = document.querySelector('[data-lk-top] [data-theme-btn]')?.cloneNode(true);
  if (theme) gate.querySelector('.gate__header-tools').prepend(theme);
  const button = gate.querySelector('.gate__menu-button');
  const menu = gate.querySelector('.gate__menu');
  const closeMenu = () => { if (menu.open) menu.close(); };
  button.addEventListener('click', () => {
    menu.showModal();
    button.setAttribute('aria-expanded', 'true');
  }, options);
  menu.querySelector('[data-gate-close]').addEventListener('click', closeMenu, options);
  menu.addEventListener('click', event => { if (event.target === menu) closeMenu(); }, options);
  menu.addEventListener('close', () => button.setAttribute('aria-expanded', 'false'), options);
  matchMedia('(min-width: 768px)').addEventListener('change', event => { if (event.matches) closeMenu(); }, options);
  return {
    content: gate.querySelector('.gate__content'),
    closeMenu,
    dispose() { closeMenu(); events.abort(); },
  };
}
