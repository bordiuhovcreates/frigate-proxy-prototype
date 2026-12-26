import { icon } from '../icons.js';
import { toast } from './shell.js';

/* ---------- Периоды аренды: список старой админки в её порядке. Свойства и типы (кроме «1 ч.») вымышленные ---------- */
const TYPES = ['Приватные для всех сайтов', 'Элитные IPv4 - POF Windows', 'Для авито', 'ВКонтакте', 'Одноклассники', 'Telegram', 'Другие сайты', 'полуприват vkontakte', 'Приват', 'Авито', 'Элитные', 'Элитные+платёжки', 'Авито', 'Шаред'];
const PROPS = [['def', 'По умолчанию'], ['ipv4', 'IPv4'], ['mobile', 'Мобильные']];
const IP = [0, 1, 2, 3, 4, 5, 6, 7];
const MOB = [8, 9, 10, 11, 12, 13];
// ID | RU | EN | MySQL | свойства | типы
let list = [
  [6, '1 ч.', '1 hour', '1 HOUR', '', []],
  [9, '30 мин.', '30 minutes', '30 MINUTE', 'mobile', MOB],
  [5, '1 дн.', '1 day', '1 DAY', 'mobile', MOB],
  [1, '5 дн.', '5 days', '5 DAY', 'ipv4', IP],
  [8, '7 дн.', '7 days', '7 DAY', 'ipv4 mobile', [...IP, ...MOB]],
  [3, '10 дн.', '10 days', '10 DAY', 'ipv4', IP],
  [7, '15 дн.', '15 days', '15 DAY', 'ipv4 mobile', [...IP, ...MOB]],
  [2, '20 дн.', '20 days', '20 DAY', 'ipv4', IP],
  [4, '30 дн.', '30 days', '30 DAY', 'def ipv4 mobile', [...IP, ...MOB]],
  [11, 'ProxyFarm: 30 дней', 'ProxyFarm: 30 days', '30 DAY', '', []],
  [12, 'ProxyFarm: 365 дней', 'ProxyFarm: 365 days', '365 DAY', '', []],
].map(([id, ru, en, sql, props, types]) => ({ id, ru, en, sql, types, def: props.includes('def'), ipv4: props.includes('ipv4'), mobile: props.includes('mobile') }));

export const periodNames = () => list.map((p) => p.ru);

const SQL = /^[1-9]\d* (MINUTE|HOUR|DAY|WEEK|MONTH|YEAR)$/;
const CHEV = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>');
const DEL = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NONE = '<span class="sv-none">—</span>';

export function mountPeriods(root) {
  root.innerHTML = `<section class="lk-card pr-card" aria-label="Периоды аренды">
      <div class="pr-bar"><button type="button" class="btn btn--primary op-add" data-add><i class="btn-plus" aria-hidden="true"></i>Добавить период</button></div>
      <table class="pr-table"><thead><tr><th scope="col">ID</th><th scope="col">Название</th><th scope="col">Период MySQL</th><th scope="col">Свойства</th><th scope="col">Типы серверов</th><th scope="col">Действия</th></tr></thead><tbody data-rows></tbody></table>
      <div class="ba-empty" data-empty hidden><p>Периодов пока нет</p></div>
    </section>
    <dialog class="ba-dialog px-dialog sv-dialog pr-dialog" data-dialog aria-labelledby="pr-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');

  const act = (kind, ic, label, p) => `<button type="button" class="sv-act${kind === 'del' ? ' is-del' : ''}" data-act="${kind}" title="${label}" aria-label="${label}: ${esc(p.ru)}">${ic}</button>`;
  const typesText = (p) => {
    if (!p.types.length) return NONE;
    if (p.types.length === TYPES.length) return 'Все типы';
    const names = p.types.map((i) => TYPES[i]);
    return `<span title="${esc(names.join(', '))}">${esc(names.slice(0, 2).join(', '))}${names.length > 2 ? ` <em>+${names.length - 2}</em>` : ''}</span>`;
  };
  const row = (p) => `<tr data-id="${p.id}">
    <td class="pr-id">${p.id}</td>
    <td class="pr-name"><b>${esc(p.ru)}</b><small>${esc(p.en)}</small></td>
    <td class="pr-sql"><code>${esc(p.sql)}</code></td>
    <td class="pr-props">${PROPS.filter(([k]) => p[k]).map(([, name]) => `<i>${name}</i>`).join('') || NONE}</td>
    <td class="pr-types">${typesText(p)}</td>
    <td class="pr-acts"><div>${act('edit', EDIT, 'Редактировать', p)}${act('del', DEL, 'Удалить', p)}</div></td>
  </tr>`;

  function render() {
    $('[data-rows]').innerHTML = list.map(row).join('');
    $('.pr-table').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
  }

  const head = (title) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="pr-d-title">${title}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (ok, cls = '', auto = '') => `<footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close${auto}>Отмена</button><button type="submit" class="btn btn--primary${cls}">${ok}</button></footer>`;
  const field = (name, label, value, extra = '') => `<label class="op-field"><span>${label}</span><input class="input" name="${name}" value="${esc(value)}" maxlength="60" autocomplete="off"${extra} /></label>`;
  const check = (name, value, text, on) => `<label class="ba-method"><input type="checkbox" name="${name}" value="${value}"${on ? ' checked' : ''} /><span>${esc(text)}${icon('checkCircle')}</span></label>`;
  const set = (title, cls, items) => `<fieldset class="ba-set cn-props ${cls}"><legend>${title}</legend><div class="px-opts">${items}</div></fieldset>`;

  function openForm(p) {
    dialog.innerHTML = `<form class="px-form" data-form="${p?.id || ''}" novalidate>${head(p ? 'Редактирование' : 'Новый период')}
      <div class="px-form__body">
        <div class="pr-two">${field('ru', 'Название RU', p?.ru)}${field('en', 'Название EN', p?.en)}</div>
        <div class="pr-period">${field('sql', 'Период в формате MySQL', p?.sql, ' aria-describedby="pr-hint" spellcheck="false"')}
          <p class="pr-hint" id="pr-hint">Формат: число пробел тип. Доступные типы: MINUTE, HOUR, DAY, WEEK, MONTH, YEAR.</p>
          <p class="pr-hint">Примеры: ${['12 HOUR', '1 MONTH'].map((x) => `<button type="button" class="pr-example" data-example="${x}">${x}</button>`).join('')}</p></div>
        ${set('Свойства', 'pr-flags', PROPS.map(([k, name]) => check(k, 1, name, p?.[k])).join(''))}
        <div class="op-field"><span>Типы серверов</span><button type="button" class="op-select pr-kinds-btn" data-kinds aria-haspopup="dialog"><span data-kinds-text></span>${CHEV}</button></div>
        <p class="op-error" role="alert" data-error></p>
      </div>${foot('Сохранить')}
      <dialog class="pr-kinds-dialog" data-kinds-dialog aria-labelledby="pr-k-title"><section class="px-form">
        <header class="ba-form__head"><h2 class="lk-card__title" id="pr-k-title">Типы серверов</h2><button type="button" class="icon-btn icon-btn--plain" data-kinds-close aria-label="Закрыть">${icon('close')}</button></header>
        <div class="px-form__body">${set('Типы серверов', 'pr-kinds', `<div class="pr-kinds__head"><span data-kinds-count></span><button type="button" class="pr-all" data-all></button></div>` + TYPES.map((name, i) => check('type', i, name, p?.types.includes(i))).join(''))}</div>
        <footer class="px-form__foot"><button type="button" class="btn btn--primary" data-kinds-close>Готово</button></footer>
      </section></dialog></form>`;
    syncKinds();
    dialog.showModal();
    dialog.querySelector('input').focus();
    dialog.querySelector('.px-form__body').scrollTop = 0;
  }
  function openDelete(p) {
    dialog.innerHTML = `<form class="px-form" data-delete="${p.id}">${head('Удалить период?')}<p class="sv-warn">«${esc(p.ru)}» пропадёт из списка периодов. Вернуть будет нельзя.</p>${foot('Удалить', ' sv-danger', ' autofocus')}</form>`;
    dialog.showModal();
  }

  const clearError = () => { const error = dialog.querySelector('[data-error]'); if (error) error.textContent = ''; };
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.dataset.delete) {
      list = list.filter((p) => p.id !== Number(form.dataset.delete));
      dialog.close();
      render();
      return toast('Период удалён');
    }
    const { ru, en, sql } = form.elements;
    sql.value = sql.value.trim().replace(/\s+/g, ' ').toUpperCase();
    const empty = [ru, en, sql].filter((i) => !i.value.trim());
    const wrong = empty.length ? empty : SQL.test(sql.value) ? [] : [sql];
    [ru, en, sql].forEach((i) => i.setAttribute('aria-invalid', wrong.includes(i)));
    if (wrong.length) {
      form.querySelector('[data-error]').textContent = empty.length ? 'Заполните названия и период' : 'Период не по формату, например 12 HOUR';
      return wrong[0].focus();
    }
    const data = { ru: ru.value.trim(), en: en.value.trim(), sql: sql.value, types: [...dialog.querySelectorAll('[name="type"]:checked')].map((i) => +i.value) };
    PROPS.forEach(([k]) => { data[k] = form.elements[k].checked; });
    const old = list.find((p) => p.id === Number(form.dataset.form));
    const id = old?.id || Math.max(0, ...list.map((p) => p.id)) + 1;
    if (old) Object.assign(old, data);
    else list.push({ id, ...data });
    dialog.close();
    render();
    $(`[data-rows] [data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
    toast(old ? 'Сохранено' : 'Период добавлен');
  });
  /* Типы серверов: счётчик выбранных и «Выбрать все / Снять все» */
  function syncKinds() {
    const boxes = [...dialog.querySelectorAll('[name="type"]')];
    const on = boxes.filter((i) => i.checked).length;
    const count = dialog.querySelector('[data-kinds-count]');
    if (!count) return;
    count.textContent = `Выбрано ${on} из ${boxes.length}`;
    dialog.querySelector('[data-all]').textContent = on === boxes.length ? 'Снять все' : 'Выбрать все';
    const names = boxes.filter((i) => i.checked).map((i) => TYPES[+i.value]);
    dialog.querySelector('[data-kinds-text]').textContent = !on ? 'Не выбраны' : on < 4 ? names.join(', ') : `Выбрано: ${on} из ${boxes.length}`;
  }
  dialog.addEventListener('click', (e) => {
    const kinds = dialog.querySelector('[data-kinds-dialog]');
    if (kinds && e.target.closest('[data-kinds]')) return kinds.showModal();
    if (kinds && (e.target === kinds || e.target.closest('[data-kinds-close]'))) { e.stopPropagation(); return kinds.close(); }
    if (!e.target.closest('[data-all]')) return;
    const boxes = [...dialog.querySelectorAll('[name="type"]')];
    const all = boxes.every((i) => i.checked);
    boxes.forEach((i) => { i.checked = !all; });
    syncKinds();
  });
  dialog.addEventListener('input', (e) => {
    if (e.target.name === 'type') return syncKinds();
    if (e.target.type === 'checkbox') return;
    e.target.removeAttribute('aria-invalid');
    clearError();
  });

  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (e.target === dialog || get('[data-close]')) return dialog.close();
    if (get('[data-add]')) return openForm();
    const example = get('[data-example]');
    if (example) {
      const input = dialog.querySelector('[name="sql"]');
      input.value = example.dataset.example;
      input.removeAttribute('aria-invalid');
      return clearError();
    }
    const what = get('[data-act]')?.dataset.act;
    const p = what && list.find((x) => x.id === Number(get('[data-id]').dataset.id));
    if (what === 'edit') openForm(p);
    if (what === 'del') openDelete(p);
  });
  return render;
}
