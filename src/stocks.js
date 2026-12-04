/* Страница «Акции»: копирование купонов; шапка, подвал и чат — page.js */
import './page.js';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]');
  if (!b || !(await copyText(b.dataset.copy))) return;
  b.textContent = 'Скопировано ✓';
  b.focus({ preventScroll: true });
  clearTimeout(b.timer);
  b.timer = setTimeout(() => (b.textContent = 'Скопировать'), 2000);
});
