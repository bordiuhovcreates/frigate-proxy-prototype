// Смайлики в поле чата: общее для виджета и админки. На телефоне кнопка скрыта — они есть на клавиатуре.
import './chat-emoji.css';

const LIST = ['🙂', '😊', '😀', '😄', '😉', '😅', '😂', '🤝', '👍', '👎', '👌', '🙏', '👋', '💪', '🔥', '🎉', '✅', '❌', '❗', '❓', '⏳', '🕐', '💳', '🔑', '🚀', '💚', '😕', '😔', '🤔', '😮', '😢', '😡'];
const SMILE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>';

export function mountEmoji(row) {
  const text = row.querySelector('textarea');
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'sc-ic ce-btn', title: 'Смайлики', innerHTML: SMILE });
  button.setAttribute('aria-label', 'Смайлики');
  const box = Object.assign(document.createElement('div'), { className: 'ce-pop', popover: 'auto' });
  box.innerHTML = LIST.map((e) => `<button type="button">${e}</button>`).join('');
  button.popoverTargetElement = box;
  text.after(button, box);
  box.addEventListener('beforetoggle', (e) => {
    if (e.newState !== 'open') return;
    const r = row.getBoundingClientRect();
    box.style.bottom = `${innerHeight - r.top + 8}px`;
    box.style.right = `${document.documentElement.clientWidth - r.right}px`;
  });
  box.addEventListener('click', (e) => {
    const picked = e.target.closest('button');
    if (!picked) return;
    text.setRangeText(picked.textContent, text.selectionStart, text.selectionEnd, 'end');
    text.dispatchEvent(new Event('input', { bubbles: true }));
    text.focus();
  });
  // Escape закрывает только окошко смайликов, а не весь чат
  row.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !box.matches(':popover-open')) return;
    e.preventDefault();
    e.stopPropagation();
    box.hidePopover();
  });
}
