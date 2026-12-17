import { icon } from '../icons.js';
import { toast } from './shell.js';

const KEY = 'frigate-header-menu-v1';
const SEED = [
  ['Главная', 'Home', '/', '/en'],
  ['Купить прокси', 'Buy proxies', '/#quickbuy', ''],
  ['Прокси ферма', 'Proxy farm', '/proxy-farm.html', ''],
  ['О компании', 'About us', '/about.html', ''],
  ['FAQ', 'FAQ', '/faq.html', ''],
  ['Контакты', 'Contacts', '/contacts.html', ''],
  ['Блог', 'Blog', '/blog.html', ''],
  ['Партнёры', 'Partners', '/partner-program.html', ''],
].map(([ruName, enName, ruUrl, enUrl], index) => ({ id: index + 1, ruName, enName, ruUrl, enUrl }));
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5-12 12H4v-5L16 3Zm-2 2 5 5"/></svg>';
export const validMenuUrl = (value) => {
  if (!value) return true;
  if (/[\s\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
};
const read = (key, seed) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!Array.isArray(saved) || saved.some((x) => !x || !Number.isSafeInteger(x.id) || !['ruName', 'enName', 'ruUrl', 'enUrl'].every((key) => typeof x[key] === 'string')) || new Set(saved.map((x) => x.id)).size !== saved.length) return seed.map((x) => ({ ...x }));
    return saved;
  } catch { return seed.map((x) => ({ ...x })); }
};

export function mountHeaderMenu(root, { storageKey = KEY, seed = SEED, base = '#menu-top', backLabel = 'К меню в шапке', listTitle = '', parentHref = '', parentLabel = '' } = {}) {
  let items = read(storageKey, seed), query = '', deleting = null;
  const dialogTitle = storageKey + '-dialog-title';
  root.innerHTML = `<div class="hm" data-hm-view></div><dialog class="ba-dialog hm-dialog" data-hm-dialog aria-labelledby="${dialogTitle}"></dialog>`;
  const view = root.querySelector('[data-hm-view]'), dialog = root.querySelector('[data-hm-dialog]');
  const $ = (selector) => view.querySelector(selector);
  const persist = (next) => {
    try { localStorage.setItem(storageKey, JSON.stringify(next)); items = next; return true; }
    catch { toast('Не удалось сохранить изменения в браузере', 'error'); return false; }
  };
  const drawRows = () => {
    const q = query.trim().toLocaleLowerCase('ru-RU');
    const found = items.filter((x) => `${x.ruName} ${x.enName} ${x.ruUrl} ${x.enUrl}`.toLocaleLowerCase('ru-RU').includes(q));
    $('[data-hm-count]').textContent = `Разделов: ${found.length}${q ? ` из ${items.length}` : ''}`;
    $('[data-hm-rows]').innerHTML = found.map((x) => `<li class="hm-row"><div class="hm-name"><a href="${base}/edit/${x.id}">${esc(x.ruName)}</a><small lang="en">${esc(x.enName || '—')}</small></div><code class="hm-url" data-label="Ссылка RU" title="${esc(x.ruUrl)}">${esc(x.ruUrl)}</code><code class="hm-url" data-label="Ссылка EN" title="${esc(x.enUrl)}">${esc(x.enUrl || '—')}</code><div class="hm-actions"><a class="sv-act" href="${base}/edit/${x.id}" aria-label="Изменить раздел ${esc(x.ruName)}" title="Изменить">${EDIT}<span>Изменить</span></a><button type="button" class="sv-act is-del" data-hm-delete="${x.id}" aria-label="Удалить раздел ${esc(x.ruName)}" title="Удалить">${icon('trash')}<span>Удалить</span></button></div></li>`).join('') || '<li class="hm-empty"><b>Разделы не найдены</b><p>Измените запрос или добавьте новый раздел.</p></li>';
  };
  function list() {
    view.innerHTML = `${parentHref ? `<a class="sf-back" href="${esc(parentHref)}">${icon('arrowLeft')}${esc(parentLabel)}</a>` : ''}${listTitle ? `<header class="hm-context"><h2>${esc(listTitle)}</h2></header>` : ''}<div class="hm-toolbar"><label class="px-search hm-search"><span>${icon('search')}</span><input class="input" type="search" data-hm-search aria-label="Поиск раздела меню" placeholder="Название или ссылка" value="${esc(query)}"></label><a class="btn btn--primary hm-add" href="${base}/new"><i class="btn-plus" aria-hidden="true"></i>Добавить раздел</a></div><p class="hm-count" data-hm-count role="status"></p><div class="hm-table"><div class="hm-columns" aria-hidden="true"><span>Название RU / EN</span><span>Ссылка RU</span><span>Ссылка EN</span><span>Действия</span></div><ul class="hm-rows" data-hm-rows></ul></div>`;
    $('[data-hm-search]').addEventListener('input', (event) => { query = event.target.value; drawRows(); });
    drawRows();
  }
  function editor(item = null) {
    const x = item || { ruName: '', enName: '', ruUrl: '', enUrl: '' };
    const field = (key, label, placeholder, required = false) => `<label class="hm-field"><span>${label}</span><input class="input" name="${key}" value="${esc(x[key])}" placeholder="${placeholder}" maxlength="${key.endsWith('Url') ? 1000 : 120}"${required ? ' required' : ''}${key.endsWith('Url') ? ' spellcheck="false" inputmode="url"' : ''} autocomplete="off"></label>`;
    dialog.dataset.kind = 'editor';
    dialog.innerHTML = `<form class="hm-edit" data-hm-form data-id="${item?.id || ''}" novalidate><header><h2 id="${dialogTitle}">${item ? 'Редактирование раздела' : 'Новый раздел'}</h2><button type="button" class="icon-btn icon-btn--plain" data-hm-close aria-label="Закрыть">${icon('close')}</button></header><div class="hm-fields">${field('ruName', 'Название RU', 'Например, Главная', true)}${field('enName', 'Название EN', 'Например, Home')}${field('ruUrl', 'Ссылка RU', '/ или https://…', true)}${field('enUrl', 'Ссылка EN', 'Например, /en')}</div><p class="op-error" data-hm-error role="alert"></p><p class="hm-hint">Ссылка — путь от корня сайта или полный адрес с https://. Поля EN можно оставить пустыми.</p><footer><button class="btn lk-btn2" type="button" data-hm-close>Отмена</button><button class="btn btn--primary" type="submit">Сохранить</button></footer></form>`;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[name="ruName"]').focus({ preventScroll: true });
  }
  function route() {
    const [mode, id] = location.hash.split('/').slice(base.split('/').length);
    if (!view.querySelector('[data-hm-rows]')) list();
    if (!mode) { if (dialog.open && dialog.dataset.kind === 'editor') dialog.close(); return; }
    if (mode === 'new' && !id) return editor();
    const item = items.find((x) => String(x.id) === id);
    if (mode === 'edit' && item) return editor(item);
    toast('Раздел не найден: возможно, он был удалён', 'error');
    location.hash = base;
  }
  dialog.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-hm-form]');
    if (!form) return;
    event.preventDefault();
    const data = Object.fromEntries(['ruName', 'enName', 'ruUrl', 'enUrl'].map((key) => [key, form.elements[key].value.trim()]));
    const bad = !data.ruName ? ['ruName', 'Укажите название RU.'] : !data.ruUrl ? ['ruUrl', 'Укажите ссылку RU.'] : !validMenuUrl(data.ruUrl) ? ['ruUrl', 'Укажите путь от корня сайта или HTTPS-ссылку.'] : !validMenuUrl(data.enUrl) ? ['enUrl', 'Укажите путь от корня сайта или HTTPS-ссылку.'] : null;
    if (bad) { dialog.querySelector('[data-hm-error]').textContent = bad[1]; form.elements[bad[0]].setAttribute('aria-invalid', 'true'); form.elements[bad[0]].focus({ preventScroll: true }); return; }
    const id = Number(form.dataset.id) || Math.max(0, ...items.map((x) => x.id)) + 1;
    const exists = items.some((x) => x.id === id);
    if (persist(exists ? items.map((x) => x.id === id ? { id, ...data } : x) : [...items, { id, ...data }])) { if (dialog.open) dialog.close(); location.hash = base; list(); toast(exists ? 'Раздел сохранён' : 'Раздел добавлен'); }
  });
  dialog.addEventListener('input', (event) => {
    if (!event.target.closest('[data-hm-form]')) return;
    event.target.removeAttribute('aria-invalid');
    dialog.querySelector('[data-hm-error]').textContent = '';
  });
  view.addEventListener('click', (event) => {
    const button = event.target.closest('[data-hm-delete]');
    if (!button) return;
    deleting = items.find((x) => x.id === Number(button.dataset.hmDelete));
    if (!deleting) return;
    dialog.dataset.kind = 'confirm';
    dialog.innerHTML = `<form class="hm-confirm" data-hm-confirm><header><h2 id="${dialogTitle}">Удалить раздел?</h2><button type="button" class="icon-btn icon-btn--plain" data-hm-close aria-label="Закрыть">${icon('close')}</button></header><p>«${esc(deleting.ruName)}» будет удалён из списка меню.</p><footer><button class="btn lk-btn2" type="button" data-hm-close autofocus>Отмена</button><button class="btn hm-danger" type="submit">Удалить</button></footer></form>`;
    dialog.showModal();
  });
  dialog.addEventListener('click', (event) => { if (event.target === dialog || event.target.closest('[data-hm-close]')) dialog.close(); });
  dialog.addEventListener('submit', (event) => {
    if (!event.target.matches('[data-hm-confirm]')) return;
    event.preventDefault();
    if (deleting && persist(items.filter((x) => x.id !== deleting.id))) { dialog.close(); list(); toast('Раздел удалён'); }
  });
  dialog.addEventListener('close', () => { deleting = null; if (dialog.dataset.kind === 'editor' && /\/(edit|new)/.test(location.hash.slice(base.length))) location.hash = base; });
  addEventListener('hashchange', () => { if (dialog.open && !/\/(edit|new)/.test(location.hash.slice(base.length))) dialog.close(); });
  return route;
}
