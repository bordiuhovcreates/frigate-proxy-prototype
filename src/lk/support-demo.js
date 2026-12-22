// Отдельный просмотр двух макетов на GitHub Pages без открытия административной сессии.
import { mountShell, ADMIN_ITEMS, markCats } from './shell.js';
import { mountSupportStatistics, mountSupportNotifications } from './admin-support-pages.js';

const pages = new Map([
  ['#support-statistics', [document.querySelector('[data-support-statistics]'), mountSupportStatistics]],
  ['#support-notifications', [document.querySelector('[data-support-notifications]'), mountSupportNotifications]],
]);
const current = () => ADMIN_ITEMS.find(i => i.href === (pages.has(location.hash) ? location.hash : '#support-statistics'));
mountShell(current().id);

// Остальные разделы и диалоги открываются только в обычной админке с её экраном входа.
for (const a of document.querySelectorAll('.lk-nav a[href^="#"], .lk-tab[href^="#"]')) {
  if (!pages.has(a.hash)) a.href = './admin.html' + a.hash;
}
for (const [root, mount] of pages.values()) mount(root);

function show() {
  if (location.hash.startsWith('#chat/')) {
    location.replace('./admin.html' + location.hash);
    return;
  }
  if (location.hash === '#lk-main') return;
  const page = current();
  document.querySelector('[data-admin-title]').textContent = page.title;
  document.title = page.title + ' — демо Frigate Proxy';
  for (const [hash, [root]] of pages) root.hidden = hash !== page.href;
  for (const link of document.querySelectorAll('.lk-nav a[href^="#"]')) {
    const active = link.hash === page.href;
    link.classList.toggle('is-current', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  markCats();
  document.querySelector('.lk-sheet')?.close();
  scrollTo(0, 0);
}
addEventListener('hashchange', show);
show();
