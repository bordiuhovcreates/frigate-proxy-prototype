import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';
import { blankPage, blankLocale, seedPages, loadPage, cleanHtml, safeUrl, esc } from './admin-pages-data.js';
import { mountPageEditor } from './admin-page-editor.js';
import { pageRange, pageSlots } from './admin-pages-pagination.js';

const KEY = 'frigate-site-pages-v1';
const SIZE = 15;
const SORTS = { source: 'Исходный порядок', name: 'По названию', id: 'Сначала новые' };
const copy = (p) => structuredClone(p);
const normalize = (p) => ({ ...blankPage(), ...p, ru: { ...blankLocale(), ...p.ru }, en: { ...blankLocale(), ...p.en } });
const read = () => {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return { overrides: Array.isArray(data?.overrides) ? data.overrides.map(normalize) : [], removed: Array.isArray(data?.removed) ? data.removed : [] };
  } catch { return { overrides: [], removed: [] }; }
};
const fileData = (file) => new Promise((resolve, reject) => {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return reject(new Error('Выберите JPG, PNG, WebP или GIF.'));
  if (file.size > 2 * 1024 * 1024) return reject(new Error('Размер изображения — не больше 2 МБ.'));
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('Не удалось прочитать файл.'));
  reader.readAsDataURL(file);
});
const path = (p, lang = 'ru') => `/${lang}/${p[lang].slug || p.ru.slug}`;
const slugify = (text) => {
  const alphabet = { а:'a', б:'b', в:'v', г:'g', д:'d', е:'e', ё:'e', ж:'zh', з:'z', и:'i', й:'y', к:'k', л:'l', м:'m', н:'n', о:'o', п:'p', р:'r', с:'s', т:'t', у:'u', ф:'f', х:'h', ц:'ts', ч:'ch', ш:'sh', щ:'sch', ъ:'', ы:'y', ь:'', э:'e', ю:'yu', я:'ya' };
  return [...text.toLowerCase()].map((c) => alphabet[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
};

export function mountPages(root) {
  const pageSize = createPageSize(root, 'pages', () => { view.page = 1; drawList(); });
  let store = read();
  const seeds = seedPages();
  const drafts = new Map();
  let view = { q: '', type: '', sort: 'source', page: 1 };
  const phone = matchMedia('(max-width: 767px)');
  let lang = 'ru';
  let tab = 'content';
  let active = null;
  let rich = null;
  let serial = 0;
  let undo = null;
  root.innerHTML = '<div class="pg" data-view></div><dialog class="ba-dialog pg-dialog" data-dialog aria-labelledby="pg-dialog-title"></dialog>';
  const box = root.querySelector('[data-view]');
  const dialog = root.querySelector('[data-dialog]');
  const $ = (selector) => box.querySelector(selector);
  const title = (value) => {
    document.querySelector('[data-admin-title]').textContent = value;
    document.title = `${value} — Админка`;
  };
  const pages = () => {
    const all = new Map(seeds.map((p) => [p.id, p]));
    store.overrides.forEach((p) => all.set(p.id, p));
    return [...all.values()].filter((p) => !store.removed.includes(p.id));
  };
  const persist = (next) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)); store = next; return true; }
    catch { toast('Не удалось сохранить. Проверьте доступ к хранилищу или уменьшите размер изображений.', 'error'); return false; }
  };

  function openDialog(html) {
    if (dialog.open) dialog.close();
    dialog.innerHTML = html;
    dialog.showModal();
  }
  const closeButton = `<button class="icon-btn icon-btn--plain" type="button" data-close aria-label="Закрыть">${icon('close')}</button>`;
  dialog.addEventListener('click', (event) => { if (event.target === dialog || event.target.closest('[data-close]')) dialog.close(); });

  async function askMedia(kind) {
    const image = kind === 'image' || kind === 'cover';
    const heading = kind === 'link' ? 'Вставить ссылку' : kind === 'video' ? 'Добавить видео' : 'Добавить изображение';
    openDialog(`<form class="pg-dialog-form" novalidate><header><h2 id="pg-dialog-title">${heading}</h2>${closeButton}</header>
      ${image ? `<div class="pg-file-picker"><label class="btn lk-btn2 pg-file-button"><input class="sr-only" type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Выбрать изображение" aria-describedby="pg-file-hint" autofocus><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4m-4 4 4-4 4 4M4 15v5h16v-5"/></svg><span data-file-label>Выбрать файл</span></label><p class="pg-muted" id="pg-file-hint">JPG, PNG, WebP или GIF · до 2 МБ</p><div class="pg-file-selected" data-file-selected hidden><span data-file-name></span><button type="button" class="icon-btn icon-btn--plain" data-remove-file aria-label="Убрать выбранный файл">${icon('close')}</button></div></div>` : ''}
      <label class="pg-field"><span>${image ? 'Или ссылка на изображение' : 'Адрес ссылки'}</span><input class="input" name="url" placeholder="https://…" autocomplete="off"${image ? '' : ' autofocus'}></label>
      ${kind !== 'video' ? `<label class="pg-field"><span>${image ? 'Описание изображения' : 'Текст ссылки'}</span><input class="input" name="text"></label>` : '<p class="pg-muted">Прямая ссылка на видео MP4 или WebM.</p>'}
      <p class="pg-error" role="alert" data-media-error></p><footer><button class="btn lk-btn2" type="button" data-close>Отмена</button><button class="btn btn--primary" type="submit">Добавить</button></footer></form>`);
    const form = dialog.querySelector('form');
    if (image) {
      const fileInput = form.elements.file;
      const resetFile = () => {
        fileInput.value = '';
        form.elements.url.disabled = false;
        form.querySelector('[data-file-selected]').hidden = true;
        form.querySelector('[data-file-label]').textContent = 'Выбрать файл';
      };
      fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        const error = form.querySelector('[data-media-error]');
        error.textContent = '';
        if (!file) { resetFile(); return; }
        if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
          resetFile();
          error.textContent = 'Выберите JPG, PNG, WebP или GIF размером до 2 МБ.';
          return;
        }
        form.elements.url.disabled = true;
        form.querySelector('[data-file-name]').textContent = `${file.name} · ${Math.max(1, Math.round(file.size / 1024)).toLocaleString('ru-RU')} КБ`;
        form.querySelector('[data-file-selected]').hidden = false;
        form.querySelector('[data-file-label]').textContent = 'Заменить файл';
      });
      form.querySelector('[data-remove-file]').addEventListener('click', () => { resetFile(); fileInput.focus(); });
    }
    form.elements.url.addEventListener('input', () => { form.querySelector('[data-media-error]').textContent = ''; });
    return new Promise((resolve) => {
      let result = null;
      dialog.addEventListener('close', () => resolve(result), { once: true });
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const button = form.querySelector('[type="submit"]');
        button.disabled = true;
        try {
          const file = form.elements.file?.files[0];
          const url = file ? await fileData(file) : safeUrl(form.elements.url.value, image);
          if (!dialog.open || form.parentElement !== dialog) return;
          if (!url) throw new Error('Укажите корректный адрес или выберите файл.');
          if (kind === 'video' && !/\.(mp4|webm)(\?|#|$)/i.test(url)) throw new Error('Нужна прямая ссылка на MP4 или WebM.');
          result = { url, text: form.elements.text?.value.trim() || '' };
          dialog.close();
        } catch (error) { form.querySelector('[data-media-error]').textContent = error.message; }
        finally { button.disabled = false; }
      });
    });
  }

  function drawList() {
    active = null;
    rich = null;
    title('Страницы сайта');
    box.innerHTML = `<div class="pg-list-top"><div class="pg-filters" role="group" aria-label="Тип страниц">${[['', 'Все'], ['page', 'Страницы'], ['blog', 'Блог']].map(([key, label]) => `<button type="button" class="ba-chip" data-type="${key}" aria-pressed="${view.type === key}">${label} <b>${pages().filter((p) => !key || p.type === key).length}</b></button>`).join('')}</div><a class="btn btn--primary pg-new" href="#pages/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Новая страница</span></a></div>
      <div class="pg-list-tools"><label class="px-search pg-search"><span>${icon('search')}</span><input class="input" type="search" data-q aria-label="Поиск страницы" placeholder="Название, адрес или ID" value="${esc(view.q)}"></label><button type="button" class="op-select pg-sort" data-sort aria-haspopup="dialog" aria-label="Порядок страниц"><span>${SORTS[view.sort]}</span>${icon('chevron')}</button><button type="button" class="pg-reset" data-reset>Сбросить</button></div>
      <div class="pg-undo" data-undo-box ${undo ? '' : 'hidden'}><span>Страница удалена</span><button type="button" class="pf-act" data-undo>Восстановить</button></div>
      <p class="pg-result" data-result role="status"></p>
      <div class="pg-table"><div class="pg-cols" aria-hidden="true"><span>ID</span><span>Название и адрес</span><span>Тип</span><span>Действия</span></div><ul class="pg-rows" data-rows></ul></div>
      <nav class="ba-pager pg-pager" aria-label="Страницы списка"><p class="ba-pager__count" data-shown aria-live="polite"></p><div class="ba-pager__pages" data-pg-buttons></div></nav>`;
    $('[data-q]').addEventListener('input', (e) => { view.q = e.target.value; view.page = 1; fillRows(); });
    fillRows();
  }
  function fillRows() {
    const query = view.q.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').trim().split(/\s+/).filter(Boolean);
    const found = pages().filter((p) => (!view.type || p.type === view.type) && query.every((word) => `${p.id} ${p.ru.h1} ${p.en.h1} ${path(p)} ${path(p, 'en')}`.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').includes(word)));
    if (view.sort === 'name') found.sort((a, b) => a.ru.h1.localeCompare(b.ru.h1, 'ru'));
    if (view.sort === 'id') found.sort((a, b) => b.id - a.id);
    const range = pageRange(found.length, view.page, pageSize.value, phone.matches);
    view.page = range.page;
    $('[data-reset]').classList.toggle('is-unavailable', !view.q && !view.type && view.sort === 'source');
    $('[data-reset]').disabled = !view.q && !view.type && view.sort === 'source';
    $('[data-result]').textContent = `Найдено: ${found.length}`;
    $('[data-rows]').innerHTML = found.slice(range.from, range.to).map((p) => `<li class="pg-row"><span class="pg-id">${p.id}</span><a class="pg-page-link" href="#pages/edit/${p.id}" aria-label="Редактировать: ${esc(p.ru.h1 || p.en.h1 || 'Без названия')}"><strong>${esc(p.ru.h1 || p.en.h1 || 'Без названия')}</strong><small title="${esc(path(p))}">${esc(path(p))}</small>${drafts.get(String(p.id))?.dirty ? '<em>Есть изменения</em>' : ''}</a><span class="pg-kind" data-id="${p.id}">${p.type === 'blog' ? 'Блог' : 'Страница'}</span><div class="pg-row-actions"><a class="btn lk-btn2" href="#pages/edit/${p.id}"><span class="pg-edit-desktop">Редактировать</span><span class="pg-action-label">Изменить</span></a><button class="sv-act" type="button" data-preview-page="${p.id}" aria-label="Просмотр: ${esc(p.ru.h1)}" title="Просмотр">${icon('eye')}<span class="pg-action-label">Просмотр</span></button><button class="sv-act is-del pg-delete" type="button" data-delete-page="${p.id}" aria-label="Удалить: ${esc(p.ru.h1)}" title="Удалить">${icon('trash')}<span class="pg-action-label">Удалить</span></button></div></li>`).join('') || '<li class="pg-empty"><b>Страницы не найдены</b><p>Попробуйте другое название, адрес или ID.</p></li>';
    $('[data-shown]').textContent = found.length ? phone.matches ? `Показано ${range.to} из ${found.length}` : `Страницы ${range.from + 1}–${range.to} из ${found.length}` : 'Показано 0 из 0';
    const arrow = (to, label, name) => `<button type="button" class="ba-page ba-page--arrow" data-pg-page="${to}" aria-label="${label}"${to < 1 || to > range.all ? ' aria-disabled="true"' : ''}>${icon(name)}</button>`;
    const rest = Math.min(pageSize.value, found.length - range.to);
    $('[data-pg-buttons]').innerHTML = range.all === 1 ? '' : phone.matches
      ? rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-pg-page="${range.page + 1}">Показать ещё ${rest}</button>` : ''
      : arrow(range.page - 1, 'Предыдущая страница', 'arrowLeft') + pageSlots(range.page, range.all).map((n) => n ? `<button type="button" class="ba-page ba-page--num" data-pg-page="${n}" aria-label="Страница ${n}"${n === range.page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>').join('') + arrow(range.page + 1, 'Следующая страница', 'arrowRight');
  }

  function preview(page, locale = lang) {
    const text = page[locale];
    const dark = document.documentElement.dataset.theme === 'dark';
    openDialog(`<div class="pg-preview"><header><h2 id="pg-dialog-title">Предпросмотр · ${locale.toUpperCase()}</h2>${closeButton}</header><div class="pg-preview-sizes" role="group" aria-label="Ширина предпросмотра"><button type="button" class="ba-chip" data-preview-width="desktop" aria-pressed="true">ПК</button><button type="button" class="ba-chip" data-preview-width="mobile" aria-pressed="false">Телефон</button></div><iframe title="Предпросмотр страницы" sandbox="" referrerpolicy="no-referrer"></iframe></div>`);
    dialog.classList.add('pg-dialog--preview');
    dialog.addEventListener('close', () => dialog.classList.remove('pg-dialog--preview'), { once: true });
    const iframe = dialog.querySelector('iframe');
    iframe.srcdoc = `<!doctype html><html lang="${locale}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline'; media-src https: http:"><style>*{box-sizing:border-box}body{margin:0;background:${dark ? '#0d141e' : '#fff'};color:${dark ? '#e2e8f0' : '#101b2b'};font:16px/1.7 Arial,sans-serif}article{max-width:860px;margin:auto;padding:32px 24px;overflow-wrap:anywhere}h1{font-size:32px;line-height:1.2}h2,h3{line-height:1.3;margin-top:1.6em}img,video{max-width:100%;height:auto}a{color:${dark ? '#8cda92' : '#258c37'};pointer-events:none}pre{white-space:pre-wrap;padding:16px;background:${dark ? '#182230' : '#f3f5f6'}}table{display:block;max-width:100%;overflow:auto;border-collapse:collapse}td,th{padding:8px;border:1px solid #89939d}blockquote{margin:20px 0;padding-left:20px;border-left:3px solid #329d41}.meta{opacity:.65;font-size:14px}section,div{max-width:100%}</style></head><body><article>${page.cover && safeUrl(page.cover, true) ? `<img alt="${esc(page.coverAlt || '')}" src="${esc(page.cover)}">` : ''}<p class="meta">${esc([page.date, page.badge].filter(Boolean).join(' · '))}</p><h1>${esc(text.h1 || 'Без заголовка')}</h1>${cleanHtml(text.html) || '<p class="meta">Содержимое пока не добавлено.</p>'}</article></body></html>`;
    dialog.querySelectorAll('[data-preview-width]').forEach((b) => b.addEventListener('click', () => {
      dialog.querySelectorAll('[data-preview-width]').forEach((other) => other.setAttribute('aria-pressed', String(other === b)));
      iframe.classList.toggle('is-mobile', b.dataset.previewWidth === 'mobile');
    }));
  }

  let previewRequest = 0;
  async function previewFromList(id) {
    const token = ++previewRequest;
    try {
      const page = drafts.get(String(id))?.page || pages().find((p) => p.id === Number(id));
      if (!page) return;
      const loaded = await loadPage(copy(page));
      if (token === previewRequest && !root.hidden && location.hash === '#pages') preview(loaded, 'ru');
    } catch { toast('Не удалось загрузить страницу', 'error'); }
  }

  function changed() {
    active.dirty = JSON.stringify(active.page) !== active.baseline;
    $('[data-save-status]').textContent = active.dirty ? 'Есть несохранённые изменения' : '';
    $('[data-save-status]').classList.remove('is-error');
  }
  function capture() { if (rich && active) active.page[lang].html = rich.get(); }
  const input = (key, label, value, extra = '') => `<label class="pg-field"><span>${label}</span><input class="input" name="${key}" value="${esc(value)}" ${extra}></label>`;
  function drawEditor() {
    const p = active.page;
    title(p.id ? 'Редактирование страницы' : 'Новая страница');
    box.innerHTML = `<form data-edit-form novalidate>
      <div class="pg-edit-top"><a class="sf-back" href="#pages">← Все страницы</a><span class="pg-edit-id">${p.id ? `ID ${p.id}` : 'Новая страница'}</span><button class="btn lk-btn2" type="button" data-preview>Предпросмотр</button></div>
      <div class="pg-workbar"><div class="pg-locales" role="group" aria-label="Язык содержимого">${[['ru', 'Русский'], ['en', 'English']].map(([key, name]) => `<button type="button" data-locale="${key}" aria-pressed="${lang === key}">${name}<small>${key.toUpperCase()}</small></button>`).join('')}</div><div class="pg-tabs" role="tablist" aria-label="Параметры страницы">${[['content', 'Содержимое'], ['seo', 'SEO и адрес'], ['settings', 'Параметры']].map(([key, name]) => `<button type="button" role="tab" id="pg-tab-${key}" data-tab="${key}" aria-selected="${tab === key}" tabindex="${tab === key ? 0 : -1}" aria-controls="pg-panel">${name}</button>`).join('')}</div></div>
      <div class="pg-panel" id="pg-panel" role="tabpanel" aria-labelledby="pg-tab-${tab}" tabindex="0" data-panel></div>
      <footer class="pg-savebar"><span id="pg-save-status" data-save-status role="status" aria-live="polite"></span><div><button class="btn lk-btn2" type="button" data-cancel>Отмена</button><button class="btn btn--primary" type="submit">Сохранить</button></div></footer>
    </form>`;
    drawPanel();
    changed();
    $('[data-edit-form]').addEventListener('submit', save);
    $('[data-edit-form]').addEventListener('input', (event) => {
      const name = event.target.name;
      if (!name) return;
      if (['h1', 'slug', 'title', 'description'].includes(name)) {
        p[lang][name] = event.target.value;
        if (name === 'slug') active.autoSlug[lang] = false;
        if (name === 'h1' && active.autoSlug[lang]) p[lang].slug = slugify(event.target.value);
        if (name === 'h1' && $('[data-content-path]')) $('[data-content-path]').textContent = path(p, lang);
      }
      else if (['cover', 'coverAlt', 'date', 'badge', 'type'].includes(name)) p[name] = event.target.value;
      changed();
      if (tab === 'seo') updateSeo();
    });
  }
  function drawPanel() {
    rich = null;
    const p = active.page;
    const text = p[lang];
    const panel = $('[data-panel]');
    if (tab === 'content') {
      panel.innerHTML = `${input('h1', 'Заголовок страницы · H1', text.h1, `placeholder="${lang === 'ru' ? 'Название страницы' : 'Page title'}" lang="${lang}"`)}<p class="pg-content-path" data-content-path>${esc(path(p, lang))}</p><div class="pg-body-label">Содержание <span>${lang.toUpperCase()}</span></div><div data-rich></div>`;
      rich = mountPageEditor($('[data-rich]'), text.html, (html) => { text.html = html; changed(); }, askMedia);
      $('[data-writing]').lang = lang;
    } else if (tab === 'seo') {
      panel.innerHTML = `<div class="pg-seo-grid"><div class="pg-seo-fields"><div class="pg-address-field"><label class="pg-field"><span>Адрес страницы</span><span class="pg-address-control"><span>/${lang}/</span><input class="input" name="slug" value="${esc(text.slug)}" placeholder="nazvanie-stranitsy" spellcheck="false" autocomplete="off"></span></label><div class="pg-address-line"><span data-path></span><button class="pf-act" type="button" data-copy-path>${icon('copy')}<span>Копировать адрес</span></button></div></div>${input('title', 'Заголовок для поиска · Title', text.title, 'placeholder="По умолчанию — заголовок страницы"')}<label class="pg-field"><span>Описание для поиска · Description</span><textarea class="input" name="description" rows="4" placeholder="Кратко опишите, что посетитель найдёт на странице">${esc(text.description)}</textarea></label></div><aside class="pg-search-preview"><p class="pg-section-label">Предпросмотр в поиске</p><div class="pg-search-snippet"><span class="pg-search-site">Frigate Proxy</span><span class="pg-search-url" data-seo-url></span><h2 data-seo-title></h2><p data-seo-description></p></div><small data-seo-count></small></aside></div>`;
      updateSeo();
    } else {
      panel.innerHTML = `<div class="pg-settings"><div class="pg-cover"><div class="pg-field"><span>Обложка</span><div class="pg-cover-preview" data-cover-preview></div></div><div class="pg-cover-actions"><button type="button" class="btn lk-btn2" data-cover>Выбрать изображение</button><button type="button" class="pf-act" data-remove-cover>Убрать</button></div></div><div class="pg-settings-fields"><div class="pg-field"><span id="pg-type-label">Тип страницы</span><button type="button" class="op-select pg-type" data-page-type aria-labelledby="pg-type-label pg-type-value" aria-haspopup="dialog"><span id="pg-type-value">${p.type === 'blog' ? 'Статья блога' : 'Страница сайта'}</span>${icon('chevron')}</button></div>${input('date', 'Дата публикации', p.date, 'type="date"')}${input('badge', 'Бейдж', p.badge, 'placeholder="Например: Интересно"')}</div><div class="pg-cover-meta">${input('cover', 'Адрес изображения', p.cover, 'placeholder="/static/img/blog/slug.jpg"')}${input('coverAlt', 'Описание изображения · Alt', p.coverAlt || '', 'placeholder="Что изображено на обложке"')}</div><p class="pg-common-note">Эти параметры общие для RU и EN.</p></div>`;
      panel.querySelector('[name="cover"]').addEventListener('change', updateCover);
      updateCover();
    }
  }
  function updateCover() {
    const p = active.page;
    const url = safeUrl(p.cover, true);
    const coverBox = $('[data-cover-preview]');
    coverBox.innerHTML = url ? `<img src="${esc(url)}" alt="${esc(p.coverAlt || '')}">` : '<span>Изображение не выбрано</span>';
    coverBox.querySelector('img')?.addEventListener('error', () => { if (coverBox.isConnected) coverBox.innerHTML = '<span>Изображение не загрузилось. Проверьте адрес.</span>'; }, { once: true });
    $('[data-remove-cover]').hidden = !p.cover;
  }
  function updateSeo() {
    const p = active.page;
    const text = p[lang];
    const slug = text.slug || p.ru.slug || 'nazvanie-stranitsy';
    $('[data-path]').textContent = `/${lang}/${slug}`;
    $('[data-seo-url]').textContent = `frigate-proxy.ru/${lang}/${slug}`;
    $('[data-seo-title]').textContent = text.title || text.h1 || 'Заголовок страницы';
    $('[data-seo-description]').textContent = text.description || 'Здесь будет описание страницы для поисковых систем.';
    $('[data-seo-count]').textContent = `Заголовок: ${(text.title || text.h1).length} знаков · Описание: ${text.description.length} знаков`;
  }
  function fieldError(locale, targetTab, name, message) {
    lang = locale; tab = targetTab; drawEditor();
    const status = $('[data-save-status]');
    status.textContent = message; status.classList.add('is-error');
    const field = $(`[name="${name}"]`);
    field?.setAttribute('aria-invalid', 'true');
    field?.setAttribute('aria-describedby', 'pg-save-status');
    field?.focus();
  }
  function save(event) {
    event.preventDefault(); capture();
    const p = copy(active.page);
    for (const locale of ['ru', 'en']) {
      const t = p[locale];
      for (const key of ['h1', 'slug', 'title', 'description']) t[key] = t[key].trim();
      t.html = cleanHtml(t.html);
      if ((locale === 'ru' || t.html || t.slug || t.title || t.description) && !t.h1) return fieldError(locale, 'content', 'h1', `Добавьте заголовок ${locale.toUpperCase()}.`);
      if (locale === 'ru' && !t.slug) return fieldError(locale, 'seo', 'slug', 'Укажите адрес страницы на русском языке.');
      if (t.slug && !/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(t.slug)) return fieldError(locale, 'seo', 'slug', 'В адресе допустимы латинские буквы в нижнем регистре, цифры, дефис и подчёркивание.');
      if ((t.h1 || t.html) && pages().some((other) => other.id !== p.id && (other[locale].h1 || locale === 'ru') && (other[locale].slug || other.ru.slug) === (t.slug || p.ru.slug))) return fieldError(locale, 'seo', 'slug', 'Такой адрес уже используется другой страницей.');
    }
    if (p.cover && !safeUrl(p.cover, true)) return fieldError(lang, 'settings', 'cover', 'Укажите корректный адрес изображения.');
    if (!p.id) p.id = Math.max(54, ...seeds.map((item) => item.id), ...store.overrides.map((item) => item.id)) + 1;
    p.loaded = true;
    if (!persist({ ...store, overrides: [...store.overrides.filter((item) => item.id !== p.id), p] })) return;
    drafts.delete(active.key);
    active = { page: p, key: String(p.id), baseline: JSON.stringify(p), dirty: false, autoSlug: { ru: false, en: false } };
    drafts.set(active.key, active);
    if (location.hash === '#pages/new') { location.hash = `#pages/edit/${p.id}`; }
    else { drawEditor(); $('[data-save-status]').textContent = 'Сохранено'; }
    toast('Страница сохранена');
  }

  function confirmDelete(page) {
    openDialog(`<div class="pg-dialog-form"><header><h2 id="pg-dialog-title">Удалить страницу?</h2>${closeButton}</header><p class="pg-delete-name">${esc(page.ru.h1)}</p><p class="pg-muted">${esc(path(page))}</p><footer><button class="btn lk-btn2" type="button" data-close autofocus>Отмена</button><button class="btn sv-danger" type="button" data-confirm-delete>Удалить</button></footer></div>`);
    dialog.querySelector('[data-confirm-delete]').addEventListener('click', () => {
      if (!persist({ ...store, removed: [...store.removed, page.id] })) return;
      undo = page.id;
      drafts.delete(String(page.id));
      dialog.close(); drawList();
      $('[data-undo]').focus();
    });
  }
  function cancelEditing() {
    if (!active.dirty) { location.hash = '#pages'; return; }
    openDialog(`<div class="pg-dialog-form"><header><h2 id="pg-dialog-title">Отменить изменения?</h2>${closeButton}</header><p>Несохранённые правки этой страницы будут потеряны.</p><footer><button type="button" class="btn lk-btn2" data-close autofocus>Продолжить работу</button><button type="button" class="btn sv-danger" data-discard>Отменить изменения</button></footer></div>`);
    dialog.querySelector('[data-discard]').addEventListener('click', () => { drafts.delete(active.key); active.dirty = false; dialog.close(); location.hash = '#pages'; });
  }
  box.addEventListener('click', async (event) => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-type')) { view.type = b.dataset.type; view.page = 1; drawList(); $(`[data-type="${view.type}"]`).focus(); }
    if (b.hasAttribute('data-reset')) { view = { q: '', type: '', sort: 'source', page: 1 }; drawList(); $('[data-q]').focus(); }
    if (b.hasAttribute('data-sort')) {
      openMenu(b, 'Порядок страниц', Object.values(SORTS), SORTS[view.sort], (value) => {
        view.sort = Object.keys(SORTS).find((key) => SORTS[key] === value);
        view.page = 1;
        b.querySelector('span').textContent = value;
        fillRows();
      }, { fit: true, compact: true });
    }
    if (b.hasAttribute('data-pg-page')) {
      if (b.hasAttribute('aria-disabled') || Number(b.dataset.pgPage) === view.page) return;
      const oldCount = box.querySelectorAll('.pg-page-link').length;
      view.page = Number(b.dataset.pgPage); fillRows();
      if (phone.matches) box.querySelectorAll('.pg-page-link')[oldCount]?.focus();
      else { box.querySelector(`[data-pg-page="${view.page}"][aria-current]`)?.focus({ preventScroll: true }); scrollTo(0, 0); }
      return;
    }
    if (b.hasAttribute('data-undo') && undo && persist({ ...store, removed: store.removed.filter((id) => id !== undo) })) { undo = null; drawList(); $('[data-q]').focus(); }
    if (b.dataset.deletePage) confirmDelete(pages().find((p) => p.id === Number(b.dataset.deletePage)));
    if (b.dataset.previewPage) {
      b.disabled = true;
      try { await previewFromList(b.dataset.previewPage); }
      finally { b.disabled = false; }
    }
    if (!active) return;
    if (b.hasAttribute('data-page-type')) {
      const types = { page: 'Страница сайта', blog: 'Статья блога' };
      openMenu(b, 'Тип страницы', Object.values(types), types[active.page.type], (value) => {
        active.page.type = Object.keys(types).find((key) => types[key] === value);
        b.querySelector('span').textContent = value;
        changed();
      }, { fit: true, compact: true });
    }
    if (b.hasAttribute('data-copy-path')) {
      const slug = active.page[lang].slug || active.page.ru.slug;
      if (!slug) { toast('Сначала задайте адрес страницы', 'warn'); return; }
      try { await navigator.clipboard.writeText(`https://frigate-proxy.ru/${lang}/${slug}`); toast('Адрес скопирован'); }
      catch { toast('Не удалось скопировать адрес', 'error'); }
    }
    if (b.hasAttribute('data-locale') || b.hasAttribute('data-tab')) {
      capture();
      if (b.dataset.locale) lang = b.dataset.locale;
      if (b.dataset.tab) tab = b.dataset.tab;
      drawEditor();
      $(b.hasAttribute('data-locale') ? `[data-locale="${lang}"]` : `[data-tab="${tab}"]`)?.focus();
    }
    if (b.hasAttribute('data-preview')) { capture(); preview(active.page); }
    if (b.hasAttribute('data-cancel')) cancelEditing();
    if (b.hasAttribute('data-cover')) {
      const current = active;
      const result = await askMedia('cover');
      if (result && current === active && tab === 'settings' && !root.hidden) {
        active.page.cover = result.url; active.page.coverAlt = result.text;
        drawEditor(); changed();
      }
    }
    if (b.hasAttribute('data-remove-cover')) { active.page.cover = ''; active.page.coverAlt = ''; drawEditor(); }
  });
  box.addEventListener('keydown', (event) => {
    const current = event.target.closest('[role="tab"]');
    if (!current || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...box.querySelectorAll('[role="tab"]')];
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (tabs.indexOf(current) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[index].click();
  });
  addEventListener('beforeunload', (event) => {
    if ([...drafts.values()].some((draft) => draft.dirty)) { event.preventDefault(); event.returnValue = ''; }
  });
  document.addEventListener('keydown', (event) => {
    if (!root.hidden && active && !dialog.open && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); $('[data-edit-form]').requestSubmit(); }
  });
  phone.addEventListener('change', () => { if (!root.hidden && $('[data-rows]')) fillRows(); });
  return async () => {
    const token = ++serial;
    const parts = location.hash.split('/');
    if (parts.length === 1) { drawList(); return; }
    const key = parts[1] === 'new' && parts.length === 2 ? 'new' : parts[1] === 'edit' && /^\d+$/.test(parts[2]) && parts.length === 3 ? parts[2] : null;
    if (!key || (key !== 'new' && !pages().some((p) => String(p.id) === key))) {
      title('Страница не найдена'); box.innerHTML = '<div class="pg-empty"><p>Возможно, страница была удалена.</p><a class="btn lk-btn2" href="#pages">Все страницы</a></div>'; active = null; return;
    }
    title(key === 'new' ? 'Новая страница' : 'Редактирование страницы');
    box.innerHTML = '<p class="pg-loading" role="status">Загрузка страницы…</p>';
    try {
      if (!drafts.has(key)) {
        const page = key === 'new' ? blankPage() : await loadPage(copy(pages().find((p) => String(p.id) === key)));
        const draft = { page, key, baseline: JSON.stringify(page), dirty: false, autoSlug: { ru: !page.ru.slug, en: !page.en.slug } };
        drafts.set(key, draft);
      }
      if (token !== serial || root.hidden) return;
      active = drafts.get(key); lang = 'ru'; tab = 'content'; drawEditor();
    } catch {
      box.innerHTML = '<div class="pg-empty"><p>Не удалось загрузить содержимое.</p><a class="btn lk-btn2" href="#pages">Вернуться к списку</a></div>';
    }
  };
}
