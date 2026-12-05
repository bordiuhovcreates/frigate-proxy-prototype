import { cleanHtml, esc, safeUrl } from './admin-pages-data.js';
import { mountFormatPicker } from './editor-format.js';

const arrow = (redo = false) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g${redo ? ' transform="translate(24 0) scale(-1 1)"' : ''}><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12" transform="translate(0 -2)"/></g></svg>`;

export function mountPageEditor(root, initial, onChange, ask) {
  let range = null;
  let code = false;
  let formatPicker;
  root.innerHTML = `<div class="pg-editor">
    <div class="pg-toolbar" role="toolbar" aria-label="Форматирование текста">
      <div class="pg-format"><button type="button" data-format aria-haspopup="dialog" aria-expanded="false"><span data-format-label>Обычный текст</span></button><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></div>
      <div class="pg-toolgroup pg-toolgroup--primary">${[['bold', 'Жирный', '<b>B</b>'], ['italic', 'Курсив', '<i>I</i>'], ['underline', 'Подчёркнутый', '<u>U</u>']].map(([cmd, title, text]) => `<button type="button" data-cmd="${cmd}" title="${title}" aria-label="${title}" aria-pressed="false">${text}</button>`).join('')}</div>
      <button type="button" class="pg-toolbar-toggle" data-tools-toggle aria-expanded="false" aria-controls="pg-extra-tools">Ещё</button>
      <div class="pg-extra-tools" id="pg-extra-tools">
      <button type="button" data-cmd="superscript" title="Надстрочный текст" aria-label="Надстрочный текст" aria-pressed="false">x²</button>
      <div class="pg-toolgroup">${[['insertUnorderedList', 'Маркированный список', '• ≡'], ['insertOrderedList', 'Нумерованный список', '1. ≡'], ['justifyLeft', 'По левому краю', '≡←'], ['justifyCenter', 'По центру', '≡']].map(([cmd, title, text]) => `<button type="button" data-cmd="${cmd}" title="${title}" aria-label="${title}">${text}</button>`).join('')}</div>
      <div class="pg-toolgroup"><button type="button" data-insert="link" title="Вставить ссылку">Ссылка</button><button type="button" data-insert="image">Фото</button><button type="button" data-insert="video">Видео</button></div>
      <div class="pg-toolgroup"><button type="button" data-cmd="undo" aria-label="Отменить действие" title="Отменить действие">${arrow()}</button><button type="button" data-cmd="redo" aria-label="Повторить действие" title="Повторить действие">${arrow(true)}</button><button type="button" data-cmd="removeFormat" aria-label="Убрать форматирование" title="Убрать форматирование">T×</button></div>
      <button type="button" data-code aria-pressed="false" title="Редактировать HTML">&lt;/&gt;</button>
      </div>
    </div>
    <div class="pg-writing" contenteditable="true" role="textbox" aria-label="Содержание страницы" aria-multiline="true" spellcheck="true" data-writing></div>
    <textarea class="pg-code" data-source aria-label="HTML страницы" spellcheck="false" hidden></textarea>
    <div class="pg-editor-foot"><span data-words></span><span data-mode>Визуальный редактор</span></div>
  </div>`;
  const writing = root.querySelector('[data-writing]');
  const source = root.querySelector('[data-source]');
  writing.innerHTML = cleanHtml(initial);
  const get = () => cleanHtml(code ? source.value : writing.innerHTML);
  const count = () => {
    const doc = new DOMParser().parseFromString(get(), 'text/html');
    const text = doc.body.textContent.trim();
    root.querySelector('[data-words]').textContent = `${text ? text.split(/\s+/).length.toLocaleString('ru-RU') : 0} слов · ${text.length.toLocaleString('ru-RU')} знаков`;
  };
  const changed = () => { count(); onChange(get()); };
  const remember = () => {
    const sel = getSelection();
    if (sel.rangeCount && writing.contains(sel.anchorNode) && writing.contains(sel.focusNode)) {
      range = sel.getRangeAt(0).cloneRange();
      const block = sel.anchorNode?.parentElement?.closest('p, h2, h3, h4, blockquote, pre');
      formatPicker?.set(block?.tagName.toLowerCase() || 'p');
    }
  };
  const restore = () => {
    writing.focus({ preventScroll: true });
    const sel = getSelection();
    sel.removeAllRanges();
    if (range && writing.contains(range.commonAncestorContainer)) sel.addRange(range);
    else { const last = document.createRange(); last.selectNodeContents(writing); last.collapse(false); sel.addRange(last); }
  };
  const command = (cmd, value = null) => { restore(); document.execCommand(cmd, false, value); remember(); changed(); };
  writing.addEventListener('input', changed);
  source.addEventListener('input', changed);
  ['keyup', 'mouseup', 'focusout', 'touchend'].forEach((type) => writing.addEventListener(type, remember));
  writing.addEventListener('paste', (event) => {
    event.preventDefault();
    remember();
    const html = event.clipboardData.getData('text/html');
    command('insertHTML', html ? cleanHtml(html) : esc(event.clipboardData.getData('text/plain')).replace(/\n/g, '<br>'));
  });
  writing.addEventListener('drop', (event) => event.preventDefault());
  root.querySelectorAll('.pg-toolbar button').forEach((button) => button.addEventListener('mousedown', (e) => e.preventDefault()));
  formatPicker = mountFormatPicker(root.querySelector('[data-format]'), [['p', 'Обычный текст'], ['h2', 'Заголовок 2'], ['h3', 'Заголовок 3'], ['h4', 'Заголовок 4'], ['blockquote', 'Цитата'], ['pre', 'Код']], (value) => command('formatBlock', value), remember);
  root.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-tools-toggle')) {
      const expanded = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? 'Свернуть' : 'Ещё';
      root.querySelector('.pg-toolbar').classList.toggle('is-expanded', expanded);
      button.focus({ preventScroll: true });
      return;
    }
    if (button.hasAttribute('data-code')) {
      if (code) writing.innerHTML = cleanHtml(source.value); else source.value = cleanHtml(writing.innerHTML);
      code = !code;
      writing.hidden = code;
      source.hidden = !code;
      button.setAttribute('aria-pressed', String(code));
      root.querySelectorAll('[data-cmd], [data-insert], [data-format]').forEach((el) => el.disabled = code);
      root.querySelector('[data-mode]').textContent = code ? 'HTML' : 'Визуальный редактор';
      (code ? source : writing).focus();
      changed();
    }
    if (button.dataset.cmd) command(button.dataset.cmd);
    if (button.dataset.insert) {
      remember();
      const kind = button.dataset.insert;
      const result = await ask(kind);
      if (!result || !root.isConnected) return;
      if (kind === 'link') {
        const url = safeUrl(result.url);
        if (!url) return;
        restore();
        const selection = getSelection();
        if (selection.isCollapsed) command('insertHTML', `<a href="${esc(url)}">${esc(result.text || url)}</a>`);
        else command('createLink', url);
      } else if (kind === 'image') {
        command('insertHTML', `<img src="${esc(result.url)}" alt="${esc(result.text)}"><p><br></p>`);
      } else command('insertHTML', `<video controls src="${esc(result.url)}"></video><p><br></p>`);
    }
    root.querySelectorAll('[aria-pressed][data-cmd]').forEach((b) => b.setAttribute('aria-pressed', String(document.queryCommandState(b.dataset.cmd))));
  });
  count();
  return { get, focus: () => (code ? source : writing).focus() };
}
