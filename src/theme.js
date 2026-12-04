// Светлая / тёмная тема: выбор хранится в localStorage и общий для всех страниц
const KEY = 'frigate-theme';
const root = document.documentElement;
const btn = document.getElementById('theme-btn');
const meta = document.querySelector('meta[name="theme-color"]');

function apply(dark) {
  if (dark) root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  btn?.setAttribute('aria-pressed', String(dark));
  btn?.setAttribute('title', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
  meta?.setAttribute('content', dark ? '#0b1220' : '#ffffff');
}

apply(root.dataset.theme === 'dark');

btn?.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  apply(dark);
  try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch {}
});

window.addEventListener('storage', (e) => { if (e.key === KEY) apply(e.newValue === 'dark'); });
