import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';
import { esc } from './admin-pages-data.js';
import { ACCESS_KEY, ACCESS_ROLES, ACCESS_MODULES, readAccess, accessChanges } from './admin-access-data.js';

export function mountAccess(root) {
  let saved = readAccess(localStorage), draft = structuredClone(saved);
  let query = '', role = 'admin', changedOnly = false;
  const phone = matchMedia('(max-width: 767px)');
  root.innerHTML = `<form class="ac" data-ac-form>
    <div class="ac-tools"><label class="px-search ac-search"><span aria-hidden="true">${icon('search')}</span><input class="input" type="search" data-ac-search placeholder="Название модуля или ссылка" aria-label="Поиск модуля" autocomplete="off"><button class="icon-btn icon-btn--plain ac-clear" type="button" data-ac-clear aria-label="Очистить поиск" hidden>${icon('close')}</button></label><label class="ac-filter"><input type="checkbox" data-ac-changed><span class="ac-box" aria-hidden="true">${icon('check')}</span><span>Только изменённые</span></label></div>
    <div class="ac-role"><span id="ac-role-label">Роль</span><button class="op-select" type="button" data-ac-role aria-labelledby="ac-role-label ac-role-name" aria-haspopup="dialog"><span id="ac-role-name" data-ac-role-name>Администратор</span>${icon('chevron')}</button></div>
    <p class="ac-count" data-ac-count role="status"></p>
    <div class="ac-table"><div class="ac-columns" aria-hidden="true"><span>Модуль</span><span>Ссылка</span>${ACCESS_ROLES.map((r) => `<span>${r.name}</span>`).join('')}</div><ul class="ac-rows" data-ac-rows></ul><div class="ac-empty" data-ac-empty hidden><b>Модули не найдены</b><p>Измените запрос или сбросьте фильтры.</p><button class="btn lk-btn2" type="button" data-ac-reset>Сбросить фильтры</button></div></div>
    <p class="op-error" data-ac-error role="alert"></p>
    <footer class="ac-savebar"><span data-ac-state role="status">Изменений нет</span><div><button class="btn lk-btn2" type="button" data-ac-cancel disabled>Отменить</button><button class="btn btn--primary" type="submit" data-ac-save disabled>Сохранить</button></div></footer>
  </form>`;
  const $ = (s) => root.querySelector(s);
  const inputs = () => root.querySelectorAll('[data-ac-permission]');
  const changes = () => accessChanges(saved, draft);
  const moduleChanged = (m) => phone.matches ? saved[m.id][role] !== draft[m.id][role] : ACCESS_ROLES.some((r) => saved[m.id][r.id] !== draft[m.id][r.id]);
  function filterRows() {
    // Раздел создаётся заранее, а строки — только при первом открытии.
    if (!$('[data-ac-module]')) return;
    const q = query.trim().toLocaleLowerCase('ru-RU');
    let visible = 0;
    for (const m of ACCESS_MODULES) {
      const show = `${m.name} ${m.id}`.toLocaleLowerCase('ru-RU').includes(q) && (!changedOnly || moduleChanged(m));
      $(`[data-ac-module="${m.id}"]`).hidden = !show;
      if (show) visible++;
    }
    $('[data-ac-empty]').hidden = visible > 0;
    $('[data-ac-count]').textContent = q || changedOnly ? `Найдено: ${visible} из ${ACCESS_MODULES.length}` : `Модулей: ${ACCESS_MODULES.length}`;
    $('[data-ac-clear]').hidden = !query;
    $('[data-ac-empty] b').textContent = changedOnly && !q ? 'Несохранённых изменений нет' : 'Модули не найдены';
    $('[data-ac-empty] p').textContent = changedOnly && !q ? (phone.matches ? 'Для выбранной роли нет изменений. Выберите другую роль или сбросьте фильтр.' : 'Измените права доступа или сбросьте фильтр.') : 'Измените запрос или сбросьте фильтры.';
  }
  function updateState() {
    const changed = changes();
    $('[data-ac-state]').textContent = changed.length ? `Изменено прав: ${changed.length}` : 'Изменений нет';
    $('[data-ac-save]').disabled = !changed.length;
    $('[data-ac-cancel]').disabled = !changed.length;
    for (const input of inputs()) {
      const dirty = saved[input.dataset.module][input.dataset.role] !== draft[input.dataset.module][input.dataset.role];
      input.closest('.ac-permission').classList.toggle('is-changed', dirty);
    }
    $('[data-ac-error]').textContent = '';
    filterRows();
  }
  function render() {
    $('[data-ac-rows]').innerHTML = ACCESS_MODULES.map((m) => `<li class="ac-row" data-ac-module="${m.id}"><span class="ac-name">${esc(m.name)}</span><code class="ac-code">${esc(m.id)}</code>${ACCESS_ROLES.map((r) => `<label class="ac-permission${r.id === role ? ' is-mobile-role' : ''}"><input type="checkbox" data-ac-permission data-module="${m.id}" data-role="${r.id}" aria-label="${esc(r.name)}: ${esc(m.name)}"${draft[m.id][r.id] ? ' checked' : ''}><span class="ac-box" aria-hidden="true">${icon('check')}</span></label>`).join('')}</li>`).join('');
    updateState();
  }
  $('[data-ac-search]').addEventListener('input', (e) => { query = e.target.value; filterRows(); });
  root.addEventListener('change', (e) => {
    const input = e.target;
    if (input.matches('[data-ac-changed]')) { changedOnly = input.checked; return filterRows(); }
    if (!input.matches('[data-ac-permission]')) return;
    draft[input.dataset.module][input.dataset.role] = input.checked;
    updateState();
  });
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-ac-clear], [data-ac-reset]')) {
      query = ''; $('[data-ac-search]').value = '';
      if (e.target.closest('[data-ac-reset]')) { changedOnly = false; $('[data-ac-changed]').checked = false; }
      filterRows(); return $('[data-ac-search]').focus({ preventScroll: true });
    }
    if (e.target.closest('[data-ac-cancel]')) { draft = structuredClone(saved); return render(); }
    const picker = e.target.closest('[data-ac-role]');
    if (picker) openMenu(picker, 'Роль', ACCESS_ROLES.map((r) => r.name), ACCESS_ROLES.find((r) => r.id === role).name, (name) => {
      role = ACCESS_ROLES.find((r) => r.name === name).id;
      $('[data-ac-role-name]').textContent = name;
      for (const input of inputs()) input.closest('.ac-permission').classList.toggle('is-mobile-role', input.dataset.role === role);
      filterRows();
    });
  });
  $('[data-ac-form]').addEventListener('submit', (e) => {
    e.preventDefault(); if (!changes().length) return;
    try { localStorage.setItem(ACCESS_KEY, JSON.stringify(draft)); }
    catch { $('[data-ac-error]').textContent = 'Не удалось сохранить изменения. Попробуйте ещё раз.'; return; }
    saved = structuredClone(draft); updateState(); toast('Права доступа сохранены');
  });
  addEventListener('beforeunload', (e) => { if (changes().length) { e.preventDefault(); e.returnValue = ''; } });
  phone.addEventListener('change', filterRows);
  return render;
}
