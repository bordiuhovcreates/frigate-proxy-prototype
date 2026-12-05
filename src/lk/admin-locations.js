import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';
import { countryNames } from './admin-countries.js';
import RAW from './admin-locations-data.js';

/* ---------- Локации: список из старой админки; страна в нём не показывалась, определяем по городу ---------- */
const NONE = 'Не указана';
const ALL = 'Все страны';
const TYPES = ['Все типы', 'Элитные', 'Шаред', 'Обычные'];
const CITIES = {
  Казахстан: ['Алматы', 'Семей', 'Усть-Каменогорск', 'Шымкент'], Испания: ['Барселона', 'Валенсия', 'Мадрид'], Германия: ['Берлин'], Киргизия: ['Бишкек'],
  Польша: ['Варшава', 'Познань'], Беларусь: ['Гомель', 'Минск'], США: ['Даллас', 'Лос-Анджелес', 'Лос Анжелес', 'Сан-Диего', 'Сиэтл'], Ирландия: ['Дублин'],
  Украина: ['Киев'], Молдова: ['Кишинев', 'Кишинёв'], Великобритания: ['Лондон'], Словения: ['Любляна'], Италия: ['Милан'], Индия: ['Пуна', 'Тхана'],
  Латвия: ['Рига'], Эстония: ['Таллин'], Грузия: ['Тбилиси'], Финляндия: ['Хельсинки'], Нидерланды: ['Enschede'], [NONE]: ['Multiport', 'Opt_tandem'],
};
const cityOf = (name) => name.replace(/^(\*\s*)?(Элитные\s+|Шаред\s+)?/, '');
const countryOf = (name) => Object.keys(CITIES).find((c) => CITIES[c].some((city) => cityOf(name).startsWith(city))) || 'Россия';

let list = RAW.split('\n').map((line) => {
  const [id, ru, partner, elite] = line.split('|');
  return { id: Number(id), ru, en: id === '539' ? 'Elite Chelyabinsk' : '', partner, elite: !!elite, shared: ru.startsWith('Шаред'), country: countryOf(ru) };
});
const PROPS = [['elite', 'Элитный', 'Элит'], ['shared', 'Шаред', 'Шаред']];

const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>');
const DEL = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const byName = new Intl.Collator('ru', { numeric: true });

function slots(page, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (page >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, page - 1, page, page + 1, 0, all];
}

const phone = matchMedia('(max-width: 767px)');
const wide = matchMedia('(min-width: 1280px)');

export function mountLocations(root) {
  root.innerHTML = `<div class="op-bar lc-bar">
      <label class="op-search">${icon('search')}<input type="search" placeholder="Название, ID или ID партнёра" aria-label="Поиск локации" data-search /></label>
      <button type="button" class="op-select" aria-haspopup="dialog" data-country><span data-country-text></span>${icon('chevron')}</button>
      <button type="button" class="op-select" aria-haspopup="dialog" data-type><span data-type-text></span>${icon('chevron')}</button>
      <button type="button" class="btn btn--primary op-add" data-add><i class="btn-plus" aria-hidden="true"></i>Добавить локацию</button>
    </div>
    <section class="lk-card lc-panel"><ul class="op-grid cn-grid lc-grid" aria-label="Локации" data-rows></ul>
    <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div>
    <nav class="ba-pager lc-pager" aria-label="Страницы списка"><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav></section>
    <dialog class="ba-dialog px-dialog sv-dialog" data-dialog aria-labelledby="lc-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');
  const grid = $('[data-rows]');
  let country = ALL;
  let type = TYPES[0];
  let query = '';
  let page = 1;
  let rows = 10; // строк на странице ПК — подбираются под высоту экрана
  const cols = () => (wide.matches ? 4 : 2);
  const perPage = () => (phone.matches ? 20 : rows * cols());

  function found() {
    const q = query.trim().toLowerCase();
    return list
      .filter((l) => (country === ALL || l.country === country)
        && (type === TYPES[0] || (type === TYPES[1] ? l.elite : type === TYPES[2] ? l.shared : !l.elite && !l.shared))
        && (!q || `${l.ru} ${l.en}`.toLowerCase().includes(q) || String(l.id) === q || l.partner.startsWith(q)))
      .sort((a, b) => byName.compare(a.ru, b.ru) || a.id - b.id);
  }

  const act = (kind, ic, label, l) => `<button type="button" class="sv-act${kind === 'del' ? ' is-del' : ''}" data-act="${kind}" title="${label}" aria-label="${label}: ${esc(l.ru)}, ID ${l.id}">${ic}</button>`;
  const item = (l) => `<li class="op-item cn-item lc-item" data-id="${l.id}">
    <button type="button" class="op-main lc-main" data-act="edit" title="Редактировать: ${esc(l.ru)}"><span class="lc-text"><b>${esc(l.ru)}</b><small>ID ${l.id} · партнёр ${esc(l.partner)}</small></span><span class="cn-tags">${PROPS.filter(([k]) => l[k]).map(([, , short]) => `<i>${short}</i>`).join('')}</span></button>
    <div class="op-acts">${act('edit', EDIT, 'Редактировать', l)}${act('del', DEL, 'Удалить', l)}</div>
  </li>`;

  function render() {
    const all = found();
    const per = perPage();
    const pages = Math.max(1, Math.ceil(all.length / per));
    page = Math.min(page, pages);
    const from = phone.matches ? 0 : (page - 1) * per;
    const shown = all.slice(from, page * per);
    grid.style.setProperty('--rows4', rows);
    grid.style.setProperty('--rows2', rows);
    grid.innerHTML = shown.map(item).join('');
    grid.hidden = !all.length;
    $('[data-empty]').hidden = !!all.length;
    $('[data-country-text]').textContent = country;
    $('[data-type-text]').textContent = type;
    $('[data-count]').textContent = !all.length ? '' : phone.matches ? `Показано ${shown.length} из ${all.length}` : `Локации ${from + 1}–${from + shown.length} из ${all.length}`;
    const arrow = (to, label, ic) => `<button type="button" class="ba-page ba-page--arrow" data-page="${to}" aria-label="${label}"${to < 1 || to > pages ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
    const rest = Math.min(per, all.length - shown.length);
    $('[data-pages]').innerHTML = pages === 1 ? ''
      : phone.matches ? (rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : '')
      : arrow(page - 1, 'Предыдущая страница', 'arrowLeft')
        + slots(page, pages).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('')
        + arrow(page + 1, 'Следующая страница', 'arrowRight');
  }
  // ПК: на странице столько строк, сколько влезает в экран вместе с листалкой
  function fit() {
    if (root.hidden) return;
    render();
    const tile = grid.querySelector('.lc-item');
    if (phone.matches || !tile) return;
    const gap = parseFloat(getComputedStyle(grid).rowGap) || 0;
    const free = innerHeight - (grid.getBoundingClientRect().top + scrollY) - $('.lc-pager').offsetHeight - 24;
    const next = Math.max(5, Math.floor((free + gap) / (tile.offsetHeight + gap)));
    if (next !== rows) {
      rows = next;
      render();
    }
  }
  const reset = () => { page = 1; render(); };

  const head = (title) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="lc-d-title">${title}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (ok, cls = '', auto = '') => `<footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close${auto}>Отмена</button><button type="submit" class="btn btn--primary${cls}">${ok}</button></footer>`;
  const field = (name, label, value, extra = '') => `<label class="op-field"><span>${label}</span><input class="input" name="${name}" value="${esc(value)}" maxlength="60" autocomplete="off" ${extra}/></label>`;

  function openForm(l) {
    const initial = l?.country || (country === ALL ? countryNames()[0] : country);
    dialog.innerHTML = `<form class="px-form" data-form="${l?.id || ''}" novalidate>${head(l ? 'Редактирование' : 'Новая локация')}
      <div class="px-form__body">
        ${field('ru', 'Название RU', l?.ru)}
        ${field('en', 'Название EN', l?.en)}
        <div class="op-field"><span id="lc-c-label">Страна</span><button type="button" class="op-select" aria-haspopup="dialog" aria-describedby="lc-c-label" data-pick="${initial}"><span>${initial}</span>${icon('chevron')}</button></div>
        ${field('partner', 'ID партнёра', l?.partner, 'inputmode="numeric" ')}
        <fieldset class="ba-set cn-props"><legend>Свойства</legend><div class="px-opts">${PROPS.map(([k, name]) => `<label class="ba-method"><input type="checkbox" name="${k}"${l?.[k] ? ' checked' : ''} /><span>${name}${icon('checkCircle')}</span></label>`).join('')}</div></fieldset>
        <p class="op-error" role="alert" data-error></p>
      </div>${foot('Сохранить')}</form>`;
    dialog.showModal();
    dialog.querySelector('input').focus();
  }
  function openDelete(l) {
    dialog.innerHTML = `<form class="px-form" data-delete="${l.id}">${head('Удалить локацию?')}<p class="sv-warn">«${esc(l.ru)}» (ID ${l.id}) пропадёт из списка локаций. Вернуть будет нельзя.</p>${foot('Удалить', ' sv-danger', ' autofocus')}</form>`;
    dialog.showModal();
  }

  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.dataset.delete) {
      list = list.filter((l) => l.id !== Number(form.dataset.delete));
      dialog.close();
      render();
      return toast('Локация удалена');
    }
    const { ru, en, partner, elite, shared } = form.elements;
    const noName = !ru.value.trim();
    const badId = !/^\d+$/.test(partner.value.trim());
    ru.setAttribute('aria-invalid', noName);
    partner.setAttribute('aria-invalid', badId);
    if (noName || badId) {
      form.querySelector('[data-error]').textContent = noName ? 'Заполните название RU' : 'ID партнёра — только цифры';
      return (noName ? ru : partner).focus();
    }
    const data = { ru: ru.value.trim(), en: en.value.trim(), partner: partner.value.trim(), elite: elite.checked, shared: shared.checked, country: form.querySelector('[data-pick]').dataset.pick };
    const old = list.find((l) => l.id === Number(form.dataset.form));
    const id = old?.id || Math.max(0, ...list.map((l) => l.id)) + 1;
    if (old) Object.assign(old, data);
    else {
      list.push({ id, ...data });
      // новую локацию показываем: сбрасываем фильтры и открываем её страницу
      country = ALL;
      type = TYPES[0];
      query = $('[data-search]').value = '';
      page = Math.ceil((found().findIndex((l) => l.id === id) + 1) / perPage());
    }
    dialog.close();
    render();
    $(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
    toast(old ? 'Сохранено' : 'Локация добавлена');
  });
  dialog.addEventListener('input', (e) => {
    if (e.target.type === 'checkbox') return;
    e.target.removeAttribute('aria-invalid');
    const error = dialog.querySelector('[data-error]');
    if (error) error.textContent = '';
  });

  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (e.target === dialog || get('[data-close]')) return dialog.close();
    const to = get('[data-page]');
    if (to) {
      if (to.getAttribute('aria-disabled') || +to.dataset.page === page) return;
      page = +to.dataset.page;
      render();
      if (!phone.matches) scrollTo(0, 0);
      return;
    }
    const pick = get('[data-pick]');
    if (pick) {
      openMenu(pick, 'Страна', [...countryNames(), NONE], pick.dataset.pick, (v) => {
        pick.dataset.pick = v;
        pick.firstElementChild.textContent = v;
      }, { fit: true });
    }
    const byCountry = get('[data-country]');
    if (byCountry) {
      // в фильтре только страны, где есть локации
      const used = [...countryNames(), NONE].filter((c) => list.some((l) => l.country === c));
      openMenu(byCountry, 'Страна', [ALL, ...used], country, (v) => { country = v; reset(); }, { fit: true });
    }
    const byType = get('[data-type]');
    if (byType) openMenu(byType, 'Тип', TYPES, type, (v) => { type = v; reset(); }, { fit: true });
    if (get('[data-add]')) openForm();
    if (get('[data-reset]')) {
      country = ALL;
      type = TYPES[0];
      query = $('[data-search]').value = '';
      reset();
    }
    const what = get('[data-act]')?.dataset.act;
    const l = what && list.find((x) => x.id === Number(get('[data-id]').dataset.id));
    if (what === 'edit') openForm(l);
    if (what === 'del') openDelete(l);
  });
  $('[data-search]').addEventListener('input', (e) => {
    query = e.target.value;
    reset();
  });
  let resizing;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(fit, 150);
  });
  return fit;
}
