import { icon } from '../icons.js';
import { toast } from './shell.js';

/* ---------- Страны: список из старой админки в её порядке; порядок меняется перетаскиванием ---------- */
// «Название ru|Название en»; свойства: все мобильные, у России ещё IPv4
const RAW = `Россия|Russia
Грузия|Georgia
Италия|Italy
Финляндия|Finland
Ирландия|Ireland
Словения|Slovenia
Латвия|Latvia
Великобритания|United Kingdom
Германия|Germany
Нидерланды|Netherlands
Испания|Spain
Киргизия|Kyrgyzstan
Польша|Poland
США|USA
Казахстан|Kazakhstan
Украина|Ukraine
Индия|India
Беларусь|Belarus
Эстония|Estonia
Молдова|Moldova`;
let list = RAW.split('\n').map((line, i) => {
  const [ru, en] = line.split('|');
  return { id: i + 1, ru, en, ipv4: i === 0, mobile: true };
});
const PROPS = [['ipv4', 'IPv4', 'IPv4'], ['mobile', 'Мобильный', 'Моб.']];
export const countryNames = () => list.map((c) => c.ru);

const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>');
const DEL = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
const GRIP = svg('<path d="M5 8h14M5 12h14M5 16h14"/>');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function mountCountries(root) {
  root.innerHTML = `<div class="cn-bar">
      <p class="cn-hint" id="cn-hint">Порядок стран меняется перетаскиванием за ≡</p>
      <button type="button" class="btn btn--primary op-add" data-add><i class="btn-plus" aria-hidden="true"></i>Добавить страну</button>
    </div>
    <ol class="op-grid cn-grid" aria-label="Страны" data-rows></ol>
    <div class="ba-empty" data-empty hidden><p>Стран пока нет</p></div>
    <p class="sr-only" aria-live="polite" data-live></p>
    <dialog class="ba-dialog px-dialog sv-dialog" data-dialog aria-labelledby="cn-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');
  const grid = $('[data-rows]');

  const act = (kind, ic, label, c) => `<button type="button" class="sv-act${kind === 'del' ? ' is-del' : ''}" data-act="${kind}" title="${label}" aria-label="${label}: ${esc(c.ru)}">${ic}</button>`;
  const item = (c) => `<li class="op-item cn-item" data-id="${c.id}">
    <button type="button" class="cn-grip" data-grip title="Перетащить" aria-label="Переместить: ${esc(c.ru)}" aria-describedby="cn-hint">${GRIP}</button>
    <button type="button" class="op-main cn-main" data-act="edit" title="Редактировать: ${esc(c.ru)} / ${esc(c.en)}"><b>${esc(c.ru)}</b><span class="cn-tags">${PROPS.filter(([k]) => c[k]).map(([, , short]) => `<i>${short}</i>`).join('')}</span></button>
    <div class="op-acts">${act('edit', EDIT, 'Редактировать', c)}${act('del', DEL, 'Удалить', c)}</div>
  </li>`;

  function render() {
    // порядок идёт сверху вниз по колонкам: на широком экране их четыре, на среднем две
    grid.style.setProperty('--rows4', Math.max(1, Math.ceil(list.length / 4)));
    grid.style.setProperty('--rows2', Math.max(1, Math.ceil(list.length / 2)));
    grid.innerHTML = list.map(item).join('');
    grid.hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
  }

  /* --- порядок: переставляем элементы на месте, без перерисовки — фокус и захват не теряются --- */
  const itemOf = (id) => grid.querySelector(`[data-id="${id}"]`);
  function move(id, to) {
    const from = list.findIndex((c) => c.id === id);
    to = Math.max(0, Math.min(list.length - 1, to));
    if (from < 0 || from === to) return false;
    list.splice(to, 0, ...list.splice(from, 1));
    list.forEach((c) => grid.append(itemOf(c.id))); // фокус на ручке вызывающий возвращает сам
    return true;
  }
  const say = (id) => { const i = list.findIndex((c) => c.id === id); $('[data-live]').textContent = `${list[i].ru}: место ${i + 1} из ${list.length}`; };

  grid.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]');
    if (!grip || e.button) return;
    e.preventDefault();
    grip.focus();
    const id = Number(grip.closest('[data-id]').dataset.id);
    let moved = false;
    grid.classList.add('is-sorting');
    itemOf(id).classList.add('is-drag');
    const drag = (ev) => {
      if (ev.clientY < 90) scrollBy(0, -12);
      else if (ev.clientY > innerHeight - 90) scrollBy(0, 12);
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.cn-item');
      if (!over || !grid.contains(over)) return;
      if (move(id, list.findIndex((c) => c.id === Number(over.dataset.id)))) { moved = true; grip.focus({ preventScroll: true }); }
    };
    const drop = () => {
      removeEventListener('pointermove', drag);
      removeEventListener('pointerup', drop);
      removeEventListener('pointercancel', drop);
      grid.classList.remove('is-sorting');
      itemOf(id)?.classList.remove('is-drag');
      if (moved) { say(id); toast('Порядок сохранён'); }
    };
    addEventListener('pointermove', drag);
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
  });
  grid.addEventListener('keydown', (e) => {
    const grip = e.target.closest('[data-grip]');
    if (!grip) return;
    // влево и вправо — в соседнюю колонку
    const rows = getComputedStyle(grid).gridTemplateRows.split(' ').length;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: cols > 1 ? -rows : 0, ArrowRight: cols > 1 ? rows : 0 }[e.key];
    if (!step) return;
    e.preventDefault();
    const id = Number(grip.closest('[data-id]').dataset.id);
    if (!move(id, list.findIndex((c) => c.id === id) + step)) return;
    grip.focus();
    say(id);
  });

  /* --- окна --- */
  const head = (title) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="cn-d-title">${title}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (ok, cls = '', auto = '') => `<footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close${auto}>Отмена</button><button type="submit" class="btn btn--primary${cls}">${ok}</button></footer>`;
  const field = (name, label, value) => `<label class="op-field"><span>${label}</span><input class="input" name="${name}" value="${esc(value)}" maxlength="60" autocomplete="off" /></label>`;

  function openForm(c) {
    dialog.innerHTML = `<form class="px-form" data-form="${c?.id || ''}" novalidate>${head(c ? 'Редактирование' : 'Новая страна')}
      <div class="px-form__body">
        ${field('ru', 'Название RU', c?.ru)}
        ${field('en', 'Название EN', c?.en)}
        <fieldset class="ba-set cn-props"><legend>Свойства</legend><div class="px-opts">${PROPS.map(([k, name]) => `<label class="ba-method"><input type="checkbox" name="${k}"${c?.[k] ? ' checked' : ''} /><span>${name}${icon('checkCircle')}</span></label>`).join('')}</div></fieldset>
        <p class="op-error" role="alert" data-error></p>
      </div>${foot('Сохранить')}</form>`;
    dialog.showModal();
    dialog.querySelector('input').focus();
  }
  function openDelete(c) {
    dialog.innerHTML = `<form class="px-form" data-delete="${c.id}">${head('Удалить страну?')}<p class="sv-warn">«${esc(c.ru)}» пропадёт из списка стран. Вернуть будет нельзя.</p>${foot('Удалить', ' sv-danger', ' autofocus')}</form>`;
    dialog.showModal();
  }

  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.dataset.delete) {
      list = list.filter((c) => c.id !== Number(form.dataset.delete));
      dialog.close();
      render();
      return toast('Страна удалена');
    }
    const { ru, en, ipv4, mobile } = form.elements;
    const empty = [ru, en].filter((i) => !i.value.trim());
    [ru, en].forEach((i) => i.setAttribute('aria-invalid', empty.includes(i)));
    if (empty.length) {
      form.querySelector('[data-error]').textContent = 'Заполните оба названия';
      return empty[0].focus();
    }
    const data = { ru: ru.value.trim(), en: en.value.trim(), ipv4: ipv4.checked, mobile: mobile.checked };
    const old = list.find((c) => c.id === Number(form.dataset.form));
    const id = old?.id || Math.max(0, ...list.map((c) => c.id)) + 1;
    if (old) Object.assign(old, data);
    else list.push({ id, ...data });
    dialog.close();
    render();
    itemOf(id)?.scrollIntoView({ block: 'nearest' });
    toast(old ? 'Сохранено' : 'Страна добавлена');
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
    if (get('[data-add]')) return openForm();
    const what = get('[data-act]')?.dataset.act;
    const c = what && list.find((x) => x.id === Number(get('[data-id]').dataset.id));
    if (what === 'edit') openForm(c);
    if (what === 'del') openDelete(c);
  });
  return render;
}
