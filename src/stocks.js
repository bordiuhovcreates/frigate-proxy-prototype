/* Страница «Акции»: копирование купонов; шапка, подвал и чат — page.js */
import './page.js';
import { icon } from './icons.js';
const copyLabel = () => `${icon('copy')}<span>Скопировать</span>`;
document.querySelectorAll('button[data-copy]').forEach(button => { button.innerHTML = copyLabel(); });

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
  b.innerHTML = `${icon('checkCircle')}<span>Скопировано</span>`;
  b.focus({ preventScroll: true });
  clearTimeout(b.timer);
  b.timer = setTimeout(() => (b.innerHTML = copyLabel()), 2000);
});
