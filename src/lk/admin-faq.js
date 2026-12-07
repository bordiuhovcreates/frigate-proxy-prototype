import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';
import { mountPageEditor } from './admin-page-editor.js';
import { cleanHtml, safeUrl, esc } from './admin-pages-data.js';
import { pageRange, pageSlots } from './admin-pages-pagination.js';
import { FAQ_FIELDS, readFaq } from './admin-faq-data.js';

const KEY = 'frigate-admin-faq-v1', SIZE = 15;
export const EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5-12 12H4v-5L16 3Zm-2 2 5 5"/></svg>';
// Цвета старого HTML не переносятся: ответ читается в светлой и тёмной теме.
export const neutralHtml = (value) => {
  const doc = new DOMParser().parseFromString(cleanHtml(value), 'text/html');
  doc.querySelectorAll('[style]').forEach((el) => { el.style.removeProperty('color'); el.style.removeProperty('background-color'); });
  return doc.body.innerHTML;
};
export const hasText = (value) => !!new DOMParser().parseFromString(value, 'text/html').body.textContent.trim() || /<(img|video)\b/i.test(value);

export function mountFaq(root) {
  const pageSize = createPageSize(root, 'faq', () => { page = 1; rows(); });
  let items = readFaq(localStorage), query = '', category = '', page = 1, draft = null, rich = null, lang = 'ru', deleting = null, mediaDone = null;
  const phone = matchMedia('(max-width: 767px)');
  root.innerHTML = '<div class="af" data-af-view></div><dialog class="ba-dialog pg-dialog af-dialog" data-af-dialog aria-labelledby="af-dialog-title"></dialog>';
  const view = root.querySelector('[data-af-view]'), dialog = root.querySelector('[data-af-dialog]');
  const $ = (s) => view.querySelector(s);
  const save = (next) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)); items = next; return true; }
    catch { toast('Не удалось сохранить FAQ в браузере', 'error'); return false; }
  };
  const title = (text) => { document.querySelector('[data-admin-title]').textContent = text; document.title = `${text} — Админка`; };
  function rows() {
    const q = query.trim().toLocaleLowerCase('ru-RU');
    const found = items.filter((x) => (!category || x.categoryRu === category) && `${x.questionRu} ${x.questionEn} ${x.categoryRu} ${x.categoryEn}`.toLocaleLowerCase('ru-RU').includes(q));
    const range = pageRange(found.length, page, pageSize.value, phone.matches); page = range.page;
    $('[data-af-count]').textContent = `Найдено: ${found.length}`;
    $('[data-af-rows]').innerHTML = found.slice(range.from, range.to).map((x) => `<li class="af-row"><a class="af-question" href="#faq/edit/${x.id}">${esc(x.questionRu)}</a><span class="af-category">${esc(x.categoryRu)}<small lang="en">${esc(x.categoryEn || '—')}</small></span><span class="af-langs" aria-label="Заполненные языки"><b class="is-ready" title="Русский ответ">RU</b><b${x.questionEn && hasText(x.answerEn) ? ' class="is-ready" title="Английский ответ"' : ' title="Английский ответ не заполнен"'}>EN</b></span><div class="af-actions"><a class="sv-act" href="#faq/edit/${x.id}" aria-label="Изменить вопрос ${esc(x.questionRu)}" title="Изменить">${EDIT}<span>Изменить</span></a><button class="sv-act is-del" type="button" data-af-delete="${x.id}" aria-label="Удалить вопрос ${esc(x.questionRu)}" title="Удалить">${icon('trash')}<span>Удалить</span></button></div></li>`).join('') || '<li class="af-empty"><b>Вопросы не найдены</b><p>Измените запрос или категорию.</p></li>';
    $('[data-af-shown]').textContent = found.length ? `Вопросы ${range.from + 1}–${range.to} из ${found.length}` : 'Вопросов нет';
    const button = (to, text, content) => `<button class="ba-page${typeof content === 'number' ? '' : ' ba-page--arrow'}" type="button" data-af-page="${to}" aria-label="${text}"${to < 1 || to > range.all ? ' disabled aria-disabled="true"' : ''}${to === page && typeof content === 'number' ? ' aria-current="page"' : ''}>${content}</button>`;
    $('[data-af-pages]').innerHTML = range.all === 1 ? '' : phone.matches ? range.to < found.length ? `<button class="btn lk-btn2 ba-more-rows" type="button" data-af-page="${page + 1}">Показать ещё ${Math.min(pageSize.value, found.length - range.to)}</button>` : '' : button(page - 1, 'Предыдущая страница', icon('arrowLeft')) + pageSlots(page, range.all).map((n) => n ? button(n, `Страница ${n}`, n) : '<span class="ba-page" aria-hidden="true">…</span>').join('') + button(page + 1, 'Следующая страница', icon('arrowRight'));
  }
  function list() {
    title('FAQ'); rich = null;
    view.innerHTML = `<div class="af-toolbar"><label class="px-search af-search"><span>${icon('search')}</span><input class="input" type="search" data-af-search value="${esc(query)}" placeholder="Вопрос или категория" aria-label="Поиск по FAQ"></label><a class="btn btn--primary af-add" href="#faq/new"><i class="btn-plus" aria-hidden="true"></i>Новый вопрос</a></div><div class="af-filters"><button class="op-select" type="button" data-af-category aria-haspopup="dialog"><span>${esc(category || 'Все категории')}</span>${icon('chevron')}</button><p data-af-count role="status"></p></div><div class="af-table"><div class="af-columns" aria-hidden="true"><span>Вопрос</span><span>Категория</span><span>Языки</span><span>Действия</span></div><ul class="af-rows" data-af-rows></ul></div><nav class="ba-pager" aria-label="Страницы FAQ"><p class="ba-pager__count" data-af-shown></p><div class="ba-pager__pages" data-af-pages></div></nav>`;
    $('[data-af-search]').addEventListener('input', (e) => { query = e.target.value; page = 1; rows(); }); rows();
  }
  const capture = () => { if (rich && draft) draft[lang === 'ru' ? 'answerRu' : 'answerEn'] = neutralHtml(rich.get()); };
  function askMedia(kind) {
    return new Promise((resolve) => {
      mediaDone = resolve;
      dialog.innerHTML = `<form class="pg-dialog-form" data-af-media="${kind}" novalidate><header><h2 id="af-dialog-title">${{ link: 'Ссылка', image: 'Изображение', video: 'Видео' }[kind]}</h2><button class="icon-btn icon-btn--plain" type="button" data-af-close aria-label="Закрыть">${icon('close')}</button></header><label class="pg-field"><span>Адрес</span><input class="input" name="url" placeholder="https://…" autocomplete="off" autofocus required></label>${kind === 'video' ? '' : `<label class="pg-field"><span>${kind === 'image' ? 'Описание изображения' : 'Текст ссылки'}</span><input class="input" name="text" maxlength="300"></label>`}<p class="op-error" data-af-media-error role="alert"></p><footer><button class="btn lk-btn2" type="button" data-af-close>Отмена</button><button class="btn btn--primary" type="submit">Добавить</button></footer></form>`;
      dialog.showModal();
    });
  }
  function editor() {
    title(draft.id ? 'Редактирование вопроса' : 'Новый вопрос');
    const field = (key, label, required = false) => `<label class="pg-field"><span>${label}</span>${key.startsWith('question')
      ? `<textarea class="input af-question-input" name="${key}" rows="2" maxlength="500"${required ? ' required' : ''}>${esc(draft[key])}</textarea>`
      : `<input class="input" name="${key}" value="${esc(draft[key])}" maxlength="120"${required ? ' required' : ''} autocomplete="off">`}</label>`;
    view.innerHTML = `<div class="af-edit-top"><a class="sf-back" href="#faq">${icon('arrowLeft')}К вопросам</a><button class="btn lk-btn2" type="button" data-af-preview>Предпросмотр</button></div><form class="af-form" data-af-form novalidate><section class="lk-card af-fields"><div class="af-field-grid">${field('categoryRu', 'Категория RU', true)}${field('categoryEn', 'Категория EN')}${field('questionRu', 'Вопрос RU', true)}${field('questionEn', 'Вопрос EN')}</div></section><section class="lk-card af-answer"><header><h2>Ответ</h2><div class="pg-locales" role="group" aria-label="Язык ответа">${['ru', 'en'].map((x) => `<button type="button" data-af-lang="${x}" aria-pressed="${lang === x}">${x.toUpperCase()}</button>`).join('')}</div></header><div data-af-rich></div></section><p class="op-error" data-af-error role="alert"></p><footer class="af-savebar"><span data-af-state role="status">${draft.dirty ? 'Есть несохранённые изменения' : 'Изменений нет'}</span><div><button class="btn lk-btn2" type="button" data-af-cancel>Отмена</button><button class="btn btn--primary" type="submit">Сохранить</button></div></footer></form>`;
    rich = mountPageEditor($('[data-af-rich]'), neutralHtml(draft[lang === 'ru' ? 'answerRu' : 'answerEn']), (value) => { draft[lang === 'ru' ? 'answerRu' : 'answerEn'] = neutralHtml(value); draft.dirty = true; $('[data-af-state]').textContent = 'Есть несохранённые изменения'; $('[data-af-error]').textContent = ''; }, askMedia);
  }
  function route() {
    const [, mode, id] = location.hash.split('/');
    if (!mode) { capture(); return list(); }
    const item = items.find((x) => String(x.id) === id);
    if (mode !== 'new' && (mode !== 'edit' || !item)) { title('FAQ'); view.innerHTML = `<a class="sf-back" href="#faq">${icon('arrowLeft')}К вопросам</a><section class="lk-card af-empty"><h2>Вопрос не найден</h2></section>`; return; }
    const key = item?.id || null;
    if (!draft || draft.id !== key) { draft = { ...(item || Object.fromEntries(FAQ_FIELDS.map((k) => [k, '']))), id: key, dirty: false }; lang = 'ru'; }
    editor();
  }
  view.addEventListener('input', (e) => {
    if (!draft || !['categoryRu', 'categoryEn', 'questionRu', 'questionEn'].includes(e.target.name)) return;
    draft[e.target.name] = e.target.value; draft.dirty = true; e.target.removeAttribute('aria-invalid'); $('[data-af-state]').textContent = 'Есть несохранённые изменения'; $('[data-af-error]').textContent = '';
  });
  view.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-af-form]')) return; e.preventDefault(); capture();
    const bad = !draft.categoryRu.trim() ? ['categoryRu', 'Укажите категорию RU.'] : !draft.questionRu.trim() ? ['questionRu', 'Укажите вопрос RU.'] : !hasText(draft.answerRu) ? ['answer', 'Напишите ответ RU.'] : null;
    if (bad) { if (bad[0] === 'answer' && lang !== 'ru') { lang = 'ru'; editor(); } $('[data-af-error]').textContent = bad[1]; if (bad[0] === 'answer') rich.focus(); else { e.target.elements[bad[0]].setAttribute('aria-invalid', 'true'); e.target.elements[bad[0]].focus(); } return; }
    const id = draft.id || Math.max(0, ...items.map((x) => x.id)) + 1;
    const value = { id, ...Object.fromEntries(FAQ_FIELDS.map((k) => [k, k.startsWith('answer') ? neutralHtml(draft[k]) : draft[k].trim()])) };
    if (save(items.some((x) => x.id === id) ? items.map((x) => x.id === id ? value : x) : [...items, value])) { draft = null; rich = null; location.hash = '#faq'; toast('Вопрос сохранён'); }
  });
  view.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    const filter = get('[data-af-category]');
    if (filter) return openMenu(filter, 'Категория', ['Все категории', ...new Set(items.map((x) => x.categoryRu))], category || 'Все категории', (value) => { category = value === 'Все категории' ? '' : value; page = 1; filter.querySelector('span').textContent = value; rows(); });
    const pagination = get('[data-af-page]'); if (pagination) { page = Number(pagination.dataset.afPage); return rows(); }
    const language = get('[data-af-lang]'); if (language) { capture(); lang = language.dataset.afLang; return editor(); }
    if (get('[data-af-cancel]')) { draft = null; rich = null; location.hash = '#faq'; return; }
    if (get('[data-af-preview]')) {
      capture(); const en = lang === 'en';
      dialog.innerHTML = `<div class="pg-preview af-preview"><header><h2 id="af-dialog-title">Предпросмотр · ${lang.toUpperCase()}</h2><button class="icon-btn icon-btn--plain" type="button" data-af-close aria-label="Закрыть">${icon('close')}</button></header><p class="af-preview-category">${esc(draft[en ? 'categoryEn' : 'categoryRu'])}</p><h3>${esc(draft[en ? 'questionEn' : 'questionRu'] || 'Вопрос не заполнен')}</h3><div class="af-prose">${neutralHtml(draft[en ? 'answerEn' : 'answerRu']) || '<p>Ответ пока не добавлен.</p>'}</div></div>`; dialog.showModal(); return;
    }
    const del = get('[data-af-delete]'); if (!del) return;
    deleting = items.find((x) => x.id === Number(del.dataset.afDelete)); if (!deleting) return;
    dialog.innerHTML = `<form class="pg-dialog-form" data-af-confirm><header><h2 id="af-dialog-title">Удалить вопрос?</h2><button class="icon-btn icon-btn--plain" type="button" data-af-close aria-label="Закрыть">${icon('close')}</button></header><p class="af-delete-question">${esc(deleting.questionRu)}</p><footer><button class="btn lk-btn2" type="button" data-af-close autofocus>Отмена</button><button class="btn hm-danger" type="submit">Удалить</button></footer></form>`; dialog.showModal();
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-af-close]')) dialog.close(); });
  dialog.addEventListener('close', () => { deleting = null; if (mediaDone) { const done = mediaDone; mediaDone = null; done(null); } });
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.matches('[data-af-confirm]')) { if (deleting && save(items.filter((x) => x.id !== deleting.id))) { dialog.close(); rows(); toast('Вопрос удалён'); } return; }
    if (!e.target.matches('[data-af-media]')) return;
    const url = safeUrl(e.target.elements.url.value, e.target.dataset.afMedia === 'image');
    if (!url) { dialog.querySelector('[data-af-media-error]').textContent = 'Укажите корректный адрес.'; return; }
    const done = mediaDone; mediaDone = null; const result = { url, text: e.target.elements.text?.value || '' }; dialog.close(); done?.(result);
  });
  phone.addEventListener('change', () => { if (!root.hidden && $('[data-af-rows]')) rows(); });
  addEventListener('hashchange', () => { if (location.hash.split('/')[0] !== '#faq') { capture(); if (dialog.open) dialog.close(); } });
  return route;
}
