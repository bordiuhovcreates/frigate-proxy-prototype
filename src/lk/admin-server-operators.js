import { icon } from '../icons.js';

// Полный список из предоставленного владельцем редактора. Города пока из
// демонстрационного справочника; при интеграции оба списка должен отдать API.
const OPERATORS = ['Мегафон', 'Билайн', 'Vodafone', 'МТС', 'Yota', 'Lifecell', 'Теле2', 'Ростелеком', 'Moldtelecom', 'Теле2 Эстония', 'Wifire', 'Киевстар', 'Bharti Airtel', 'Jio', 'Таттелеком', 'A1', 'Кселл', 'Verizon', 'Билайн Казахстан', 'IDC', 'ATT', 'Play', 'Теле2 / Altel', 'НУР Телеком', 'Megacom', 'T-Mobile Польша', 'Vodafone Испания', 'Orange Молдова', 'Wind Tre', 'Moldcell', 'Yoigo', 'Life', 'МТС_BY', 'Orange Espagne', 'Vodafone Италия', 'Plus', 'MSTN CJSC (статический ip)', 'Three_Ireland', 'Билайн Резидентский', 'Тинькофф', 'A1 Словения', 'Теле2 Латвия', 'O!', 'o2', 'Vodafone Netherlands', 'Magticom', 'Tele2 Eesti AS', 'Elisa Eesti AS', 'Orange S.A.', 'Telia Finland Oyj', 'Wind TRE S.p.A.', 'Tele2 Sverige AB', 'Hutchison 3G Ltd', 'T-Mobile USA', 'Silknet'];
const CITIES = ['Таллин', 'Мадрид', 'Хельсинки', 'Милан', 'Рига', 'Лондон', 'Лос-Анджелес'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function mountServerOperators(root, initial = {}, initialLists = {}) {
  const chosen = { ...initial };
  const ipLists = { ...initialLists };
  const operators = [...new Set([...OPERATORS, ...Object.keys(initial), ...Object.keys(initialLists)])];
  root.innerHTML = '<div class="sf-operator-tools"><label class="px-search sf-operator-search"><span>' + icon('search') + '</span><input class="input" type="search" placeholder="Найти оператора" aria-label="Найти оператора" autocomplete="off" data-op-search /></label></div><ul class="sf-chosen" data-chosen aria-label="Города для списков IP операторов"></ul><p class="sf-operator-empty" data-no-results role="status" hidden>Операторы не найдены.</p><span class="sr-only" data-search-status role="status"></span>';
  const box = root.querySelector('[data-chosen]');
  box.innerHTML = operators.map(operator => {
    const city = chosen[operator] || '';
    const cities = [...new Set([...CITIES, ...(city ? [city] : [])])];
    return '<li class="sf-row' + (city ? ' has-city' : '') + '" data-operator="' + esc(operator) + '"><span class="sf-operator-name">' + esc(operator) + '</span><label class="sf-city-field"><span class="sr-only">Город для списка IP — ' + esc(operator) + '</span><span class="sf-city-control"><select class="input" data-city aria-label="Город для списка IP — ' + esc(operator) + '"><option value="">Укажите город</option>' + cities.map(c => '<option value="' + esc(c) + '"' + (city === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' + icon('chevron') + '</span></label><label class="sf-ip-editor" data-ip-editor' + (city ? '' : ' hidden') + '><span>Список IP</span><textarea class="input sf-ip-input" data-ip-list rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Список IP — ' + esc(operator) + '" placeholder="192.0.2.10&#10;192.0.2.11">' + esc(ipLists[operator] || '') + '</textarea></label></li>';
  }).join('');
  root.querySelector('[data-op-search]').addEventListener('input', event => {
    const query = event.target.value.trim().toLocaleLowerCase('ru');
    let visible = 0;
    [...box.children].forEach(row => {
      row.hidden = !row.dataset.operator.toLocaleLowerCase('ru').includes(query);
      if (!row.hidden) visible++;
    });
    root.querySelector('[data-no-results]').hidden = !!visible;
    root.querySelector('[data-search-status]').textContent = 'Показано ' + visible + ' из ' + operators.length;
  });
  box.addEventListener('change', event => {
    if (!event.target.matches('[data-city]')) return;
    const row = event.target.closest('[data-operator]');
    chosen[row.dataset.operator] = event.target.value;
    row.classList.toggle('has-city', !!event.target.value);
    row.querySelector('[data-ip-editor]').hidden = !event.target.value;
  });
  box.addEventListener('input', event => {
    if (event.target.matches('[data-ip-list]')) ipLists[event.target.closest('[data-operator]').dataset.operator] = event.target.value;
  });
  return {
    value: () => Object.fromEntries(Object.entries(chosen).filter(([, city]) => city)),
    // Скрытый черновик остаётся в форме при переключении, но без города
    // оператор не входит в сохраняемую активную конфигурацию.
    ipLists: () => Object.fromEntries(Object.entries(chosen).filter(([, city]) => city).map(([operator]) => [operator, ipLists[operator] || ''])),
  };
}
