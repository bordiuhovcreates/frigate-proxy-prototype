// Общая галерея для виджета и оператора. Символ добавляется в позицию курсора.
import './chat-emoji.css';
import { icon } from './icons.js';
import groups from './chat-emoji-data.js';
import { emojiAsset } from './chat-emoji-assets.js';

let gallery;
let target;
let cursor;
let category = '';
let query = '';

function render() {
  const q = query.trim().toLocaleLowerCase('ru');
  let count = 0;
  const list = groups.filter((g) => !category || g.name === category).map((g) => {
    const items = g.items.filter((item) => !q || `${g.name} ${item.emoji} ${item.keywords}`.toLocaleLowerCase('ru').includes(q));
    count += items.length;
    return items.length ? `<section><h3>${g.name}</h3><div class="ce-grid">${items.map((item) => `<button type="button" data-emoji="${item.emoji}" aria-label="${item.emoji}" title="${item.keywords || item.emoji}"><img src="${emojiAsset(item.emoji)}" width="28" height="28" alt="" loading="lazy" draggable="false"></button>`).join('')}</div></section>` : '';
  }).join('');
  gallery.querySelector('.ce-count').textContent = `Найдено ${count}`;
  gallery.querySelector('.ce-groups').innerHTML = list || '<p class="ce-empty">Эмодзи не найдены. Попробуйте другое слово.</p>';
  gallery.querySelectorAll('[data-emoji-category]').forEach((button) => {
    const active = button.dataset.emojiCategory === category;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('btn--primary', active);
    button.classList.toggle('btn--outline', !active);
  });
}

function ensureGallery() {
  if (gallery) return;
  gallery = Object.assign(document.createElement('dialog'), { className: 'ba-dialog ce-gallery' });
  gallery.setAttribute('aria-labelledby', 'ce-gallery-title');
  gallery.innerHTML = `<section class="hm-edit"><header><h2 id="ce-gallery-title">Эмодзи</h2><button type="button" class="icon-btn icon-btn--plain" data-emoji-close aria-label="Закрыть">${icon('close')}</button></header><div class="ce-content"><div class="ce-tools"><input class="input" type="search" placeholder="Поиск — спасибо, радость, оплата…" aria-label="Поиск эмодзи"><div class="ce-categories" aria-label="Категории эмодзи">${['', ...groups.map((g) => g.name)].map((name) => `<button type="button" class="btn btn--outline" data-emoji-category="${name}" aria-pressed="${name === category}">${name || 'Все'}</button>`).join('')}</div></div><p class="ce-count" role="status"></p><div class="ce-groups"></div></div></section>`;
  document.body.append(gallery);
  gallery.addEventListener('input', (e) => {
    if (!e.target.matches('[type="search"]')) return;
    query = e.target.value;
    render();
  });
  gallery.addEventListener('click', (e) => {
    if (e.target.closest('[data-emoji-close]')) gallery.close();
    const tab = e.target.closest('[data-emoji-category]');
    if (tab) {
      category = tab.dataset.emojiCategory;
      render();
      gallery.scrollTo({ top: 0, behavior: 'instant' });
    }
    const chosen = e.target.closest('[data-emoji]');
    if (!chosen) return;
    if (target?.isConnected) {
      target.setRangeText(chosen.dataset.emoji, cursor.start, cursor.end, 'end');
      target.dispatchEvent(new Event('input', { bubbles: true }));
    }
    gallery.close();
    if (target?.isConnected) target.focus({ preventScroll: true });
  });
}

export function mountEmoji(row) {
  const text = row.querySelector('textarea');
  const button = Object.assign(document.createElement('button'), {
    type: 'button', className: 'sc-ic ce-btn', title: 'Эмодзи', innerHTML: icon('grin'),
  });
  button.setAttribute('aria-label', 'Эмодзи');
  button.setAttribute('aria-haspopup', 'dialog');
  const tools = row.querySelector('[data-chat-tools]');
  if (tools) tools.append(button);
  else text.after(button);
  button.addEventListener('click', () => {
    ensureGallery();
    target = text;
    cursor = { start: text.selectionStart, end: text.selectionEnd };
    render();
    gallery.showModal();
    gallery.style.setProperty('--ce-header-height', `${gallery.querySelector('header').getBoundingClientRect().height}px`);
  });
}
