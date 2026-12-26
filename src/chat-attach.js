// Вложения чата: снимок экрана или файл. Общее для виджета и админки.
import { mountZoom } from './chat-zoom.js';
import './chat-attach.css';
import { icon } from './icons.js';

const SIDE = 1600;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Уменьшаем снимок: в переписке нужен читаемый экран, а не оригинал
export async function shrinkImage(file) {
  if (!file?.type.startsWith('image/')) return '';
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width * k));
    canvas.height = Math.max(1, Math.round(bmp.height * k));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    return ''; // формат не читается браузером: останется имя файла
  }
}

const safe = (m) => (/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(m.image || '') ? m.image : '');
export const attachHtml = (m) =>
  (safe(m) ? `<button type="button" class="ct-shot" aria-label="Открыть снимок ${esc(m.file)}"><img src="${safe(m)}" alt=""></button>`
    : m.file ? `<p class="sc-msg__file">${esc(m.file)}</p>` : '');

let viewer;
let resetZoom;
document.addEventListener('click', (e) => {
  const shot = e.target.closest('.ct-shot');
  if (!shot) return;
  if (!viewer) {
    viewer = document.createElement('dialog');
    viewer.className = 'ct-view';
    viewer.dataset.imageDialog = '';
    viewer.setAttribute('aria-label', 'Снимок из чата');
    viewer.innerHTML = `<img alt="Снимок из чата"><button type="button" class="sc-ic" aria-label="Закрыть снимок">${icon('close')}</button>`;
    viewer.addEventListener('click', (ev) => { if (!ev.target.closest('img')) viewer.close(); });
    resetZoom = mountZoom(viewer, viewer.querySelector('img'));
    document.body.append(viewer);
  }
  viewer.querySelector('img').src = shot.querySelector('img').src;
  if (e.detail) shot.blur(); // открыли мышью или пальцем — после закрытия рамка фокуса не остаётся
  resetZoom();
  viewer.showModal();
});
