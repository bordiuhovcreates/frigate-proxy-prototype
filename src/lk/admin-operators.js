import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';

/* ---------- Операторы: список из старой админки (название и действия), страна — поле формы ---------- */
const COUNTRIES = ['Россия', 'Грузия', 'Италия', 'Финляндия', 'Ирландия', 'Словения', 'Латвия', 'Великобритания', 'Германия', 'Нидерланды', 'Испания', 'Киргизия', 'Польша', 'США', 'Казахстан', 'Украина', 'Индия', 'Беларусь', 'Эстония', 'Молдова'];
const NONE = 'Не указана';
const ALL = 'Все страны';

// «Название ru|Название en|страна»; en пустое — совпадает с ru. Привязка к странам временная, сверить с базой
const RAW = `Silknet||Грузия
Тинькофф|Tinkoff|Россия
Билайн Резидентский|Beeline Residential|Россия
Three_Ireland||Ирландия
Plus||Польша
Vodafone Италия|Vodafone Italy|Италия
Orange Espagne||Испания
МТС_BY|MTS_BY|Беларусь
Life||Беларусь
Yoigo||Испания
Moldcell||Молдова
Wind Tre||Италия
А1 Словения|A1 Slovenia|Словения
Теле2 Латвия|Tele2 Latvia|Латвия
T-Mobile USA||США
Hutchison 3G Ltd||Великобритания
Tele2 Sverige AB||
Wind TRE S.p.A.||Италия
Telia Finland Oyj||Финляндия
Elisa Eesti AS||Эстония
Tele2 Eesti AS||Эстония
Magticom||Грузия
Vodafone Netherlands||Нидерланды
o2||Германия
O!||Киргизия
Orange Молдова|Orange Moldova|Молдова
Vodafone Испания|Vodafone Spain|Испания
T-Mobile Польша|T-Mobile Poland|Польша
Jio||Индия
Bharti Airtel||Индия
Киевстар|Kyivstar|Украина
Теле2 Эстония|Tele2 Estonia|Эстония
Moldtelecom||Молдова
Orange S.A.||
Lifecell||Украина
Vodafone||Великобритания
A1||Беларусь
НУР Телеком|Nur Telecom|Киргизия
Megacom||Киргизия
Verizon||США
Play||Польша
IDC||Молдова
ATT||США
Теле2 / Altel|Tele2 / Altel|Казахстан
Кселл|Kcell|Казахстан
Билайн|Beeline|Россия
Билайн Казахстан|Beeline Kazakhstan|Казахстан
Мегафон|MegaFon|Россия
Yota||Россия
МТС|MTS|Россия
Теле2|Tele2|Россия
Ростелеком|Rostelecom|Россия
Таттелеком|Tattelecom|Россия
Wifire||Россия
MSTN CJSC (статический ip)|MSTN CJSC (static ip)|Россия`;
let list = RAW.split('\n').map((line, i) => {
  const [ru, en, country] = line.split('|');
  return { id: i + 1, ru, en: en || ru, country: country || NONE };
});

const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>');
const DEL = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let country = ALL;
let query = '';

export function mountOperators(root) {
  root.innerHTML = `<div class="op-bar">
      <label class="op-search">${icon('search')}<input type="search" placeholder="Поиск по названию" aria-label="Поиск оператора" data-search /></label>
      <button type="button" class="op-select" aria-haspopup="dialog" data-country><span data-country-text></span><b data-count aria-live="polite"></b>${icon('chevron')}</button>
      <button type="button" class="btn btn--primary op-add" data-add><i class="btn-plus" aria-hidden="true"></i>Добавить оператора</button>
    </div>
    <ul class="op-grid" aria-label="Операторы" data-rows></ul>
    <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать всех</button></div>
    <dialog class="ba-dialog px-dialog sv-dialog" data-dialog aria-labelledby="op-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');

  const act = (kind, ic, label, o) => `<button type="button" class="sv-act${kind === 'del' ? ' is-del' : ''}" data-act="${kind}" title="${label}" aria-label="${label}: ${esc(o.ru)}">${ic}</button>`;
  const item = (o) => `<li class="op-item" data-id="${o.id}">
    <button type="button" class="op-main" data-act="edit" title="Редактировать: ${esc(o.ru)} / ${esc(o.en)}"><b>${esc(o.ru)}</b><small>${o.country}</small></button>
    <div class="op-acts">${act('edit', EDIT, 'Редактировать', o)}${act('del', DEL, 'Удалить', o)}</div>
  </li>`;

  function render() {
    const q = query.trim().toLowerCase();
    // по алфавиту: в сетке так проще найти глазами
    const rows = list.filter((o) => (country === ALL || o.country === country) && (!q || `${o.ru} ${o.en}`.toLowerCase().includes(q))).sort((a, b) => a.ru.localeCompare(b.ru, 'ru'));
    $('[data-country-text]').textContent = country;
    $('[data-count]').textContent = rows.length;
    const grid = $('[data-rows]');
    grid.style.setProperty('--rows', Math.max(1, Math.ceil(rows.length / 4))); // алфавит идёт сверху вниз по четырём колонкам
    grid.innerHTML = rows.map(item).join('');
    grid.hidden = !rows.length;
    $('[data-empty]').hidden = !!rows.length;
  }

  const head = (title) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="op-d-title">${title}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (ok, cls = '', auto = '') => `<footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close${auto}>Отмена</button><button type="submit" class="btn btn--primary${cls}">${ok}</button></footer>`;
  const field = (name, label, value) => `<label class="op-field"><span>${label}</span><input class="input" name="${name}" value="${esc(value)}" maxlength="60" autocomplete="off" /></label>`;

  function openForm(o) {
    const initial = o?.country || (country === ALL ? COUNTRIES[0] : country);
    dialog.innerHTML = `<form class="px-form" data-form="${o?.id || ''}" novalidate>${head(o ? 'Редактирование' : 'Новый оператор')}
      <div class="px-form__body">
        ${field('ru', 'Название ru', o?.ru)}
        ${field('en', 'Название en', o?.en)}
        <div class="op-field"><span id="op-c-label">Страна</span><button type="button" class="op-select" aria-haspopup="dialog" aria-describedby="op-c-label" data-pick="${initial}"><span>${initial}</span>${icon('chevron')}</button></div>
        <p class="op-error" role="alert" data-error></p>
      </div>${foot('Сохранить')}</form>`;
    dialog.showModal();
    dialog.querySelector('input').focus();
  }
  function openDelete(o) {
    dialog.innerHTML = `<form class="px-form" data-delete="${o.id}">${head('Удалить оператора?')}<p class="sv-warn">«${esc(o.ru)}» пропадёт из списка операторов. Вернуть будет нельзя.</p>${foot('Удалить', ' sv-danger', ' autofocus')}</form>`;
    dialog.showModal();
  }

  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.dataset.delete) {
      list = list.filter((o) => o.id !== Number(form.dataset.delete));
      dialog.close();
      render();
      return toast('Оператор удалён');
    }
    const { ru, en } = form.elements;
    const empty = [ru, en].filter((i) => !i.value.trim());
    [ru, en].forEach((i) => i.setAttribute('aria-invalid', empty.includes(i)));
    if (empty.length) {
      form.querySelector('[data-error]').textContent = 'Заполните оба названия';
      return empty[0].focus();
    }
    const data = { ru: ru.value.trim(), en: en.value.trim(), country: form.querySelector('[data-pick]').dataset.pick };
    const old = list.find((o) => o.id === Number(form.dataset.form));
    if (old) Object.assign(old, data);
    const id = old?.id || Math.max(0, ...list.map((o) => o.id)) + 1;
    if (!old) list.push({ id, ...data });
    dialog.close();
    render();
    $(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
    toast(old ? 'Сохранено' : 'Оператор добавлен');
  });
  dialog.addEventListener('input', (e) => {
    e.target.removeAttribute('aria-invalid');
    const error = dialog.querySelector('[data-error]');
    if (error) error.textContent = '';
  });

  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (e.target === dialog || get('[data-close]')) return dialog.close();
    const pick = get('[data-pick]');
    if (pick) {
      openMenu(pick, 'Страна', COUNTRIES, pick.dataset.pick, (v) => {
        pick.dataset.pick = v;
        pick.firstElementChild.textContent = v;
      }, { fit: true });
    }
    const filter = get('[data-country]');
    if (filter) {
      // в фильтре только страны, где есть операторы
      const used = [...COUNTRIES, NONE].filter((c) => list.some((o) => o.country === c));
      openMenu(filter, 'Страна', [ALL, ...used], country, (v) => {
        country = v;
        render();
      }, { fit: true });
    }
    if (get('[data-add]')) openForm();
    if (get('[data-reset]')) {
      country = ALL;
      query = $('[data-search]').value = '';
      render();
    }
    const what = get('[data-act]')?.dataset.act;
    const o = what && list.find((x) => x.id === Number(get('[data-id]').dataset.id));
    if (what === 'edit') openForm(o);
    if (what === 'del') openDelete(o);
  });
  $('[data-search]').addEventListener('input', (e) => {
    query = e.target.value;
    render();
  });
  return render;
}
