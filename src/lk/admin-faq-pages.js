import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';
import { mountPageEditor } from './admin-page-editor.js';
import { safeUrl, esc } from './admin-pages-data.js';
import { EDIT, neutralHtml, hasText } from './admin-faq.js';
import { FAQ_PAGES_KEY, FAQ_PAGE_FIELDS, readFaqPages, freePages, pageName } from './admin-faq-pages-data.js';

export function mountFaqPages(root) {
  let groups = readFaqPages(localStorage), query = '', filter = null, draft = null, rich = null, lang = 'ru', removing = null, picked = '', mediaDone = null;
  root.innerHTML = '<div class="af" data-afp-view></div><dialog class="ba-dialog pg-dialog af-dialog" data-afp-dialog aria-labelledby="afp-dialog-title"></dialog>';
  const view = root.querySelector('[data-afp-view]'), dialog = root.querySelector('[data-afp-dialog]');
  const $ = (s) => view.querySelector(s);
  const save = (next) => {
    try { localStorage.setItem(FAQ_PAGES_KEY, JSON.stringify(next)); groups = next; return true; }
    catch { toast('Не удалось сохранить FAQ в браузере', 'error'); return false; }
  };
  const title = (text) => { document.querySelector('[data-admin-title]').textContent = text; document.title = `${text} — Админка`; };
  const row = (x) => `<li class="af-row"><a class="af-question" href="#faq-pages/edit/${x.id}">${esc(x.questionRu)}</a><span class="af-langs" aria-label="Заполненные ответы"><b${hasText(x.answerRu) ? ' class="is-ready" title="Русский ответ"' : ' title="Русский ответ не заполнен"'}>RU</b><b${x.questionEn && hasText(x.answerEn) ? ' class="is-ready" title="Английский ответ"' : ' title="Английский ответ не заполнен"'}>EN</b></span><div class="af-actions"><a class="sv-act" href="#faq-pages/edit/${x.id}" aria-label="Изменить вопрос ${esc(x.questionRu)}" title="Изменить">${EDIT}<span>Изменить</span></a><button class="sv-act is-del" type="button" data-afp-delete="${x.id}" aria-label="Удалить вопрос ${esc(x.questionRu)}" title="Удалить">${icon('trash')}<span>Удалить</span></button></div></li>`;
  const pageRow = ({ group: g, items }) => `<li class="afp-page-row"><div class="afp-name"><a href="#faq-pages/page/${g.id}">${esc(pageName(g))}</a>${query && !pageName(g).toLocaleLowerCase('ru-RU').includes(query.trim().toLocaleLowerCase('ru-RU')) ? `<small>Совпадений в вопросах: ${items.length}</small>` : ''}</div><span class="afp-page-total">${g.items.length}</span><div class="af-actions afp-page-actions"><a class="btn lk-btn2" href="#faq-pages/page/${g.id}" aria-label="Настроить FAQ страницы ${esc(pageName(g))}">Настроить</a><button class="sv-act is-del" type="button" data-afp-drop="${g.id}" title="Удалить FAQ страницы" aria-label="Удалить FAQ страницы ${esc(pageName(g))}">${icon('trash')}<span>Удалить</span></button></div></li>`;

  function rows() {
    const q = query.trim().toLocaleLowerCase('ru-RU');
    const match = (text) => text.toLocaleLowerCase('ru-RU').includes(q);
    const found = groups.filter((g) => filter === null || g.id === filter)
      .map((g) => ({ group: g, items: !q || match(pageName(g)) ? g.items : g.items.filter((x) => match(`${x.questionRu} ${x.questionEn}`)) }))
      .filter((x) => !q || x.items.length || match(pageName(x.group)));
    const current = groups.find((g) => g.id === filter);
    $('[data-afp-count]').textContent = current ? `Вопросов: ${current.items.length}${q ? ` · найдено: ${found[0]?.items.length || 0}` : ''}` : `Страниц: ${found.length} · вопросов: ${found.reduce((n, x) => n + x.items.length, 0)}`;
    $('[data-afp-groups]').innerHTML = current
      ? found[0]?.items.length ? `<div class="af-table afp-table"><div class="af-columns" aria-hidden="true"><span>Вопрос</span><span>Ответы</span><span>Действия</span></div><ul class="af-rows">${found[0].items.map(row).join('')}</ul></div>` : `<div class="afp-none"><b>${q ? 'Вопросы не найдены' : 'На этой странице пока нет вопросов'}</b><p>${q ? 'Измените поисковый запрос.' : 'Добавьте первый вопрос кнопкой выше.'}</p></div>`
      : found.length ? `<div class="afp-overview"><div class="afp-page-columns" aria-hidden="true"><span>Страница</span><span>Вопросов</span><span>Действия</span></div><ul class="afp-page-rows">${found.map(pageRow).join('')}</ul></div>` : `<div class="af-empty"><b>${groups.length ? 'Страницы не найдены' : 'FAQ для страниц пока нет'}</b><p>${groups.length ? 'Измените поисковый запрос.' : 'Добавьте FAQ на первую страницу.'}</p></div>`;
  }
  function list() {
    title('FAQ для страниц'); rich = null;
    if (!groups.some((g) => g.id === filter)) filter = null;
    const current = groups.find((g) => g.id === filter);
    view.innerHTML = `${current ? `<a class="sf-back" href="#faq-pages">${icon('arrowLeft')}К списку страниц</a><header class="afp-workspace-head"><h2>${esc(pageName(current))}</h2><a class="btn btn--primary af-add" href="#faq-pages/new/${current.id}"><i class="btn-plus" aria-hidden="true"></i>Добавить вопрос</a></header>` : ''}<div class="af-toolbar"><label class="px-search af-search"><span>${icon('search')}</span><input class="input" type="search" data-afp-search value="${esc(query)}" placeholder="${current ? 'Поиск вопроса на этой странице' : 'Страница или вопрос'}" aria-label="Поиск по FAQ для страниц"></label>${current ? '' : '<button class="btn btn--primary af-add" type="button" data-afp-new-page><i class="btn-plus" aria-hidden="true"></i>Добавить FAQ на страницу</button>'}</div><p class="afp-count" data-afp-count role="status"></p><div data-afp-groups></div>`;
    $('[data-afp-search]').addEventListener('input', (e) => { query = e.target.value; rows(); }); rows();
  }
  const answerKey = () => (lang === 'ru' ? 'answerRu' : 'answerEn');
  const capture = () => { if (rich && draft) draft[answerKey()] = neutralHtml(rich.get()); };
  const touched = () => { draft.dirty = true; $('[data-afp-state]').textContent = 'Есть несохранённые изменения'; $('[data-afp-error]').textContent = ''; };
  function askMedia(kind) {
    return new Promise((resolve) => {
      mediaDone = resolve;
      dialog.innerHTML = `<form class="pg-dialog-form" data-afp-media="${kind}" novalidate>${head({ link: 'Ссылка', image: 'Изображение', video: 'Видео' }[kind])}<label class="pg-field"><span>Адрес</span><input class="input" name="url" placeholder="https://…" autocomplete="off" autofocus required></label>${kind === 'video' ? '' : `<label class="pg-field"><span>${kind === 'image' ? 'Описание изображения' : 'Текст ссылки'}</span><input class="input" name="text" maxlength="300"></label>`}<p class="op-error" data-afp-dialog-error role="alert"></p>${foot('<button class="btn btn--primary" type="submit">Добавить</button>')}</form>`;
      dialog.showModal();
    });
  }
  const head = (text) => `<header><h2 id="afp-dialog-title">${text}</h2><button class="icon-btn icon-btn--plain" type="button" data-afp-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (submit) => `<footer><button class="btn lk-btn2" type="button" data-afp-close>Отмена</button>${submit}</footer>`;
  function editor() {
    const group = groups.find((g) => g.id === draft.groupId);
    title(draft.id ? 'Редактирование вопроса' : 'Новый вопрос');
    const field = (key, label, required = false) => `<label class="pg-field"><span>${label}</span><textarea class="input af-question-input" name="${key}" rows="2" maxlength="500"${required ? ' required' : ''}>${esc(draft[key])}</textarea></label>`;
    view.innerHTML = `<div class="af-edit-top"><a class="sf-back" href="#faq-pages/page/${group.id}">${icon('arrowLeft')}К вопросам страницы</a><button class="btn lk-btn2" type="button" data-afp-preview>Предпросмотр</button></div><p class="afp-page">Страница: <b>${esc(pageName(group))}</b></p><form class="af-form" data-afp-form novalidate><section class="lk-card af-fields"><div class="af-field-grid">${field('questionRu', 'Вопрос RU', true)}${field('questionEn', 'Вопрос EN')}</div></section><section class="lk-card af-answer"><header><h2>Ответ</h2><div class="pg-locales" role="group" aria-label="Язык ответа">${['ru', 'en'].map((x) => `<button type="button" data-afp-lang="${x}" aria-pressed="${lang === x}">${x.toUpperCase()}</button>`).join('')}</div></header><div data-afp-rich></div></section><p class="op-error" data-afp-error role="alert"></p><footer class="af-savebar"><span data-afp-state role="status">${draft.dirty ? 'Есть несохранённые изменения' : 'Изменений нет'}</span><div><button class="btn lk-btn2" type="button" data-afp-cancel>Отмена</button><button class="btn btn--primary" type="submit">Сохранить</button></div></footer></form>`;
    rich = mountPageEditor($('[data-afp-rich]'), neutralHtml(draft[answerKey()]), (value) => { draft[answerKey()] = neutralHtml(value); touched(); }, askMedia);
  }
  const leave = () => { const groupId = draft?.groupId; draft = null; rich = null; location.hash = groupId ? `#faq-pages/page/${groupId}` : '#faq-pages'; };
  function route() {
    const [, mode, id] = location.hash.split('/');
    if (!mode) { capture(); filter = null; return list(); }
    if (mode === 'page') {
      capture();
      const current = groups.find((g) => String(g.id) === id);
      if (current) { filter = current.id; return list(); }
      title('FAQ для страниц'); view.innerHTML = `<a class="sf-back" href="#faq-pages">${icon('arrowLeft')}К списку страниц</a><section class="lk-card af-empty"><h2>Страница не найдена</h2></section>`; return;
    }
    const group = groups.find((g) => (mode === 'new' ? String(g.id) === id : g.items.some((x) => String(x.id) === id)));
    if (!group || (mode !== 'new' && mode !== 'edit')) { title('FAQ для страниц'); view.innerHTML = `<a class="sf-back" href="#faq-pages">${icon('arrowLeft')}К FAQ для страниц</a><section class="lk-card af-empty"><h2>${mode === 'new' ? 'Страница не найдена' : 'Вопрос не найден'}</h2></section>`; return; }
    filter = group.id;
    const item = mode === 'edit' ? group.items.find((x) => String(x.id) === id) : null;
    if (!draft || draft.id !== (item?.id || null) || draft.groupId !== group.id) { draft = { ...(item || Object.fromEntries(FAQ_PAGE_FIELDS.map((k) => [k, '']))), id: item?.id || null, groupId: group.id, dirty: false }; lang = 'ru'; }
    editor();
  }
  view.addEventListener('input', (e) => {
    if (!draft || !['questionRu', 'questionEn'].includes(e.target.name)) return;
    draft[e.target.name] = e.target.value; e.target.removeAttribute('aria-invalid'); touched();
  });
  view.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-afp-form]')) return; e.preventDefault(); capture();
    const bad = !draft.questionRu.trim() ? ['questionRu', 'Укажите вопрос RU.'] : !hasText(draft.answerRu) ? ['answer', 'Напишите ответ RU.'] : null;
    if (bad) {
      if (bad[0] === 'answer' && lang !== 'ru') { lang = 'ru'; editor(); }
      $('[data-afp-error]').textContent = bad[1];
      if (bad[0] === 'answer') return rich.focus();
      const input = $(`[name="${bad[0]}"]`); input.setAttribute('aria-invalid', 'true'); return input.focus();
    }
    const id = draft.id || Math.max(0, ...groups.flatMap((g) => g.items.map((x) => x.id))) + 1;
    const value = { id, ...Object.fromEntries(FAQ_PAGE_FIELDS.map((k) => [k, k.startsWith('answer') ? neutralHtml(draft[k]) : draft[k].trim()])) };
    const next = groups.map((g) => g.id !== draft.groupId ? g : { ...g, items: draft.id ? g.items.map((x) => x.id === id ? value : x) : [...g.items, value] });
    if (save(next)) { leave(); toast('Вопрос сохранён'); }
  });
  view.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    const language = get('[data-afp-lang]'); if (language) { capture(); lang = language.dataset.afpLang; return editor(); }
    if (get('[data-afp-cancel]')) return leave();
    if (get('[data-afp-preview]')) {
      capture(); const en = lang === 'en';
      dialog.innerHTML = `<div class="pg-preview af-preview">${head(`Предпросмотр · ${lang.toUpperCase()}`)}<p class="af-preview-category">${esc(pageName(groups.find((g) => g.id === draft.groupId)))}</p><h3>${esc(draft[en ? 'questionEn' : 'questionRu'] || 'Вопрос не заполнен')}</h3><div class="af-prose">${neutralHtml(draft[answerKey()]) || '<p>Ответ пока не добавлен.</p>'}</div></div>`;
      return dialog.showModal();
    }
    if (get('[data-afp-new-page]')) {
      if (!freePages(groups).length) return toast('FAQ уже есть на всех страницах', 'warn');
      picked = '';
      dialog.innerHTML = `<form class="pg-dialog-form" data-afp-page novalidate>${head('FAQ на страницу')}<div class="pg-field afp-pick"><span>Страница</span><button class="op-select" type="button" data-afp-pick aria-haspopup="dialog" autofocus><span>Выберите страницу</span>${icon('chevron')}</button></div><p class="op-error" data-afp-dialog-error role="alert"></p>${foot('<button class="btn btn--primary" type="submit">Добавить</button>')}</form>`;
      return dialog.showModal();
    }
    const drop = get('[data-afp-drop]'), del = get('[data-afp-delete]');
    if (!drop && !del) return;
    const group = groups.find((g) => (drop ? g.id === Number(drop.dataset.afpDrop) : g.items.some((x) => x.id === Number(del.dataset.afpDelete))));
    if (!group) return;
    removing = { groupId: group.id, itemId: del ? Number(del.dataset.afpDelete) : null };
    const text = del ? group.items.find((x) => x.id === removing.itemId).questionRu : `${pageName(group)} — вопросов: ${group.items.length}`;
    dialog.innerHTML = `<form class="pg-dialog-form" data-afp-confirm>${head(del ? 'Удалить вопрос?' : 'Удалить FAQ страницы?')}<p class="af-delete-question">${esc(text)}</p><footer><button class="btn lk-btn2" type="button" data-afp-close autofocus>Отмена</button><button class="btn hm-danger" type="submit">Удалить</button></footer></form>`;
    dialog.showModal();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('[data-afp-close]')) return dialog.close();
    const pick = e.target.closest('[data-afp-pick]');
    if (pick) openMenu(pick, 'Страница', freePages(groups).map(esc), esc(picked), (value) => { picked = value; pick.querySelector('span').textContent = value; dialog.querySelector('[data-afp-dialog-error]').textContent = ''; });
  });
  dialog.addEventListener('close', () => { removing = null; if (mediaDone) { const done = mediaDone; mediaDone = null; done(null); } });
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const error = (text) => { dialog.querySelector('[data-afp-dialog-error]').textContent = text; };
    if (e.target.matches('[data-afp-confirm]')) {
      if (!removing) return;
      const { groupId, itemId } = removing;
      const next = itemId === null ? groups.filter((g) => g.id !== groupId) : groups.map((g) => g.id !== groupId ? g : { ...g, items: g.items.filter((x) => x.id !== itemId) });
      if (save(next)) { dialog.close(); if (itemId === null && filter === groupId) { filter = null; location.hash = '#faq-pages'; } else rows(); toast(itemId === null ? 'FAQ страницы удалён' : 'Вопрос удалён'); }
      return;
    }
    if (e.target.matches('[data-afp-page]')) {
      if (!picked) return error('Выберите страницу.');
      const id = Math.max(0, ...groups.map((g) => g.id)) + 1;
      if (save([...groups, { id, name: picked, items: [] }])) { dialog.close(); query = ''; location.hash = `#faq-pages/page/${id}`; toast('FAQ добавлен на страницу'); }
      return;
    }
    if (!e.target.matches('[data-afp-media]')) return;
    const url = safeUrl(e.target.elements.url.value, e.target.dataset.afpMedia === 'image');
    if (!url) return error('Укажите корректный адрес.');
    const done = mediaDone; mediaDone = null; const result = { url, text: e.target.elements.text?.value || '' }; dialog.close(); done?.(result);
  });
  addEventListener('hashchange', () => { if (location.hash.split('/')[0] !== '#faq-pages') { capture(); if (dialog.open) dialog.close(); } });
  return route;
}
