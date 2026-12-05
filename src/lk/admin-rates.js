import { icon } from '../icons.js';
import { toast } from './shell.js';

// Названия — со скриншотов. Только RUB и его курсы подтверждены формой.
// Коды остальных валют предварительные; назначение двух курсов уточняется.
const SEED = [['руб.', 'RUB'], ['$', 'USD'], ['BTC', 'BTC'], ['LTC', 'LTC'], ['ETH', 'ETH'], ['USDT', 'USDT'], ['BCH', 'BCH'], ['TRX', 'TRX'], ['BNB', 'BNB'], ['€', 'EUR']];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const decimal = (v) => v.trim().replace(',', '.').replace(/^\./, '0.').replace(/\.$/, '');
// Храним десятичные строки: маленькие курсы не округляются через Number.
const validRate = (v) => !v || (/^\d{1,18}(\.\d{1,18})?$/.test(v) && /[1-9]/.test(v));
const displayRate = (v) => {
  if (!v) return '<span class="ar-muted" aria-label="Курс не задан">—</span>';
  const [whole, fraction] = v.split('.');
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')},${(fraction || '').padEnd(2, '0')}`;
};

export function mountRates(root) {
  let records = SEED.map(([name, code], i) => ({ id: i + 1, name, code, rate1: i === 0 ? '1.00' : '', rate2: i === 0 ? '1.00' : '' }));
  let query = '';
  let nextId = records.length + 1;
  let returnFocus = null;
  let savedId = null;
  root.innerHTML = `<section class="lk-card ar" aria-label="Список валют">
    <div class="ar-tools"><div class="ar-search"><span aria-hidden="true">${icon('search')}</span><input class="input" type="search" placeholder="Поиск по названию или коду" aria-label="Поиск валюты" data-ar-search /><button class="ar-clear" type="button" aria-label="Очистить поиск" data-ar-clear hidden>${icon('close')}</button></div><button class="btn btn--primary ar-add" type="button" data-ar-add><i class="btn-plus" aria-hidden="true"></i>Добавить валюту</button></div>
    <div class="ar-table"><div class="ar-columns" aria-hidden="true"><span>Название на сайте</span><span>Код</span><span>Курс №1</span><span>Курс №2</span><span>Действия</span></div><ul class="ar-rows" data-ar-rows></ul></div>
    <div class="ar-empty" data-ar-empty hidden><p>Валюты не найдены</p><button type="button" class="lic-link ar-reset" data-ar-clear>Сбросить поиск</button></div>
    <p class="ar-count" data-ar-count role="status"></p>
  </section><dialog class="ba-dialog px-dialog sv-dialog ar-dialog" data-ar-dialog aria-labelledby="ar-dialog-title"></dialog>`;
  const $ = (selector) => root.querySelector(selector);
  const dialog = $('[data-ar-dialog]');

  function render() {
    const items = records.filter((r) => `${r.name} ${r.code}`.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')));
    $('[data-ar-rows]').innerHTML = items.map((r) => `<li class="ar-row" data-ar-id="${r.id}">
      <div class="ar-identity"><span class="ar-cell ar-name" data-label="Название на сайте">${esc(r.name)}</span><span class="ar-cell ar-code" data-label="Код">${esc(r.code)}</span></div>
      <div class="ar-rate-pair"><span class="ar-cell ar-rate" data-label="Курс №1">${displayRate(r.rate1)}</span><span class="ar-cell ar-rate" data-label="Курс №2">${displayRate(r.rate2)}</span></div>
      <div class="ar-actions"><button type="button" class="btn lk-btn2 ar-edit" data-ar-edit="${r.id}" aria-label="Редактировать ${esc(r.name)}"><span class="ar-edit-desktop">Редактировать</span><span class="ar-edit-mobile">Изменить</span></button><button type="button" class="sv-act is-del ar-delete" data-ar-delete="${r.id}" aria-label="Удалить ${esc(r.name)}" title="Удалить валюту">${icon('trash')}</button></div>
    </li>`).join('');
    $('[data-ar-empty]').hidden = !!items.length;
    $('[data-ar-empty] p').textContent = records.length ? 'Валюты не найдены' : 'Валют пока нет';
    $('[data-ar-empty] [data-ar-clear]').hidden = !query;
    $('[data-ar-count]').textContent = query.trim() ? `Найдено: ${items.length} из ${records.length}` : `Валют: ${records.length}`;
    $('.ar-clear').hidden = !query;
  }

  const head = (title) => `<header class="ba-form__head"><h2 class="lk-card__title" id="ar-dialog-title">${title}</h2><button class="icon-btn icon-btn--plain" type="button" data-ar-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (label, danger = false) => `<footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-ar-close>Отмена</button><button type="submit" class="btn btn--primary${danger ? ' sv-danger' : ''}">${label}</button></footer>`;
  const field = (name, label, value, attrs = '') => `<label class="op-field ar-field"><span>${label}</span><input class="input" name="${name}" value="${esc(value)}" autocomplete="off" aria-describedby="ar-${name}-error" ${attrs} /><small class="ar-error" id="ar-${name}-error" data-ar-error="${name}"></small></label>`;

  function openForm(entry) {
    dialog.innerHTML = `<form class="px-form" data-ar-form="${entry?.id || ''}" novalidate>${head(entry ? 'Редактирование валюты' : 'Новая валюта')}
      <div class="px-form__body ar-fields">
        ${field('name', 'Название на сайте', entry?.name, 'maxlength="60" required placeholder="Например: руб."')}
        ${field('code', 'Код', entry?.code, 'maxlength="12" required spellcheck="false" autocapitalize="characters" placeholder="Например: RUB"')}
        ${field('rate1', 'Курс №1', entry?.rate1?.replace('.', ','), 'inputmode="decimal" maxlength="37" placeholder="Не задан"')}
        ${field('rate2', 'Курс №2', entry?.rate2?.replace('.', ','), 'inputmode="decimal" maxlength="37" placeholder="Не задан"')}
      </div>${foot('Сохранить')}</form>`;
    dialog.showModal();
    dialog.querySelector('[name="name"]').focus();
  }

  function openDelete(entry) {
    dialog.innerHTML = `<form class="px-form" data-ar-remove="${entry.id}">${head('Удалить валюту?')}<p class="sv-warn">Валюта «${esc(entry.name)}» (${esc(entry.code)}) и оба её курса будут удалены из списка.</p>${foot('Удалить', true)}</form>`;
    dialog.showModal();
    dialog.querySelector('.px-form__foot [data-ar-close]').focus();
  }

  dialog.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    if (form.hasAttribute('data-ar-remove')) {
      records = records.filter((r) => r.id !== Number(form.dataset.arRemove));
      savedId = null;
      dialog.close();
      render();
      toast('Валюта удалена');
      return;
    }
    const values = Object.fromEntries(new FormData(form));
    const entry = { name: values.name.trim(), code: values.code.trim().toUpperCase(), rate1: decimal(values.rate1), rate2: decimal(values.rate2) };
    const id = Number(form.dataset.arForm);
    const errors = {};
    if (!entry.name) errors.name = 'Введите название на сайте';
    if (!/^[A-Z0-9_-]{2,12}$/.test(entry.code)) errors.code = 'От 2 до 12 латинских букв, цифр, «-» или «_»';
    else if (records.some((r) => r.id !== id && r.code === entry.code)) errors.code = 'Валюта с таким кодом уже есть';
    for (const key of ['rate1', 'rate2']) {
      if (!validRate(entry[key])) errors[key] = 'Введите число больше нуля, до 18 знаков до и после запятой';
    }
    form.querySelectorAll('[data-ar-error]').forEach((el) => {
      el.textContent = errors[el.dataset.arError] || '';
      form.elements.namedItem(el.dataset.arError).setAttribute('aria-invalid', String(!!errors[el.dataset.arError]));
    });
    const invalid = Object.keys(errors)[0];
    if (invalid) return form.elements.namedItem(invalid).focus();
    // Нормализуем только ведущие нули, сохраняя точность дробной части.
    for (const key of ['rate1', 'rate2']) entry[key] = entry[key].replace(/^0+(?=\d)/, '');
    const old = records.find((r) => r.id === id);
    savedId = old?.id || nextId++;
    if (old) Object.assign(old, entry);
    else records.push({ id: savedId, ...entry });
    // Сохранённая валюта остаётся видимой, даже если её имя или код изменились.
    if (!`${entry.name} ${entry.code}`.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru'))) {
      query = '';
      $('[data-ar-search]').value = '';
    }
    dialog.close();
    render();
    toast(old ? 'Изменения сохранены' : 'Валюта добавлена');
  });
  dialog.addEventListener('input', (event) => {
    const input = event.target;
    if (!input.name) return;
    input.removeAttribute('aria-invalid');
    dialog.querySelector(`[data-ar-error="${input.name}"]`).textContent = '';
  });
  dialog.addEventListener('close', () => {
    const target = savedId ? $(`[data-ar-edit="${savedId}"]`) : returnFocus;
    (target?.isConnected ? target : $('[data-ar-add]')).focus();
    savedId = null;
  });
  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-ar-close')) return dialog.close();
    if (button.hasAttribute('data-ar-clear')) {
      query = '';
      $('[data-ar-search]').value = '';
      render();
      return $('[data-ar-search]').focus();
    }
    if (button.hasAttribute('data-ar-add')) { returnFocus = button; return openForm(); }
    const id = button.dataset.arEdit || button.dataset.arDelete;
    const entry = records.find((r) => r.id === Number(id));
    if (!entry) return;
    returnFocus = button;
    if (button.hasAttribute('data-ar-edit')) openForm(entry);
    else openDelete(entry);
  });
  $('[data-ar-search]').addEventListener('input', (event) => { query = event.target.value; render(); });
  render();
  return () => {};
}
