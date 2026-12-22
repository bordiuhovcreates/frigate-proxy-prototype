// Светлая / тёмная тема: выбор хранится в localStorage и общий для всех страниц
import './drawers.js';
import { mountSupportChat } from './support-chat.js';
import { mountSiteFooter } from './site-footer.js';
import { mountPublicMirrorNotice } from './mirror-notice.js';

mountSiteFooter();
mountSupportChat();
mountPublicMirrorNotice();

const KEY = 'frigate-theme';
const root = document.documentElement;
const btn = document.getElementById('theme-btn');
const meta = document.querySelector('meta[name="theme-color"]');

function apply(dark) {
  if (dark) root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  btn?.setAttribute('aria-pressed', String(dark));
  btn?.setAttribute('title', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
  meta?.setAttribute('content', dark ? (root.hasAttribute('data-dim') ? '#090d14' : '#0b1220') : '#ffffff');
}

apply(root.dataset.theme === 'dark');

// Делегирование: в личном кабинете кнопки темы рисует shell.js
document.addEventListener('click', (e) => {
  const b = e.target.closest('#theme-btn, [data-theme-btn]');
  if (!b) return;
  const dark = root.dataset.theme !== 'dark';
  apply(dark);
  document.querySelectorAll('[data-theme-btn]').forEach((x) => x.setAttribute('aria-pressed', String(dark)));
  try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch {}
});

window.addEventListener('storage', (e) => { if (e.key === KEY) apply(e.newValue === 'dark'); });
