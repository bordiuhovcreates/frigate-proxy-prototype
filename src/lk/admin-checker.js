import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast, lkIcon } from './shell.js';
import { pageRange, pageSlots } from './admin-pages-pagination.js';
import { MAX_PROXIES, CHECK_STATES, parseProxyList, checkerRows, checkerCSV, runProxyChecks } from './proxy-checker-model.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const COLUMNS = [['number', '№'], ['proxy', 'Прокси'], ['city', 'Город'], ['region', 'Регион'], ['country', 'Страна'], ['organization', 'Организация'], ['ip', 'IP'], ['status', 'Статус']];
const FILTERS = [['all', 'Все'], ['working', 'Работают'], ['failed', 'Не работают'], ['invalid', 'Ошибки формата'], ['unverified', 'Не проверены']];
const SIZE = 20;

// Сервер подключается передачей checkProxy в mountChecker.
// Без адаптера доступна валидация; доступность и география не выдумываются.
export function mountChecker(root, { checkProxy = null } = {}) {
  const pageSize = createPageSize(root, 'checker', () => { page = 1; render(); });
  const phone = matchMedia('(max-width: 767px)');
  let rows = [], filter = 'all', page = 1, busy = false, submitted = null;
  let sort = { key: 'city', dir: 1 };
  let controller = null;
  root.innerHTML = `<div class="ck">
    <form class="lk-card ck-form" novalidate>
      <div class="ck-form-head"><label class="lk-card__title" for="ck-proxies">Список прокси</label><span class="ck-limit">До ${MAX_PROXIES} за раз</span></div>
      <p class="ck-hint" id="ck-format"><code>login:pass@ip:port</code> или <code>ip:port</code> — по одному в строку. Вместо IP можно указать домен.</p>
      <textarea class="input ck-input" id="ck-proxies" name="proxies" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="2100000" aria-describedby="ck-format ck-input-error" placeholder="login:pass@192.0.2.10:1080&#10;login:pass@proxy.example.com:1080" data-ck-input></textarea>
      <p class="ck-input-error" id="ck-input-error" role="alert" data-ck-input-error hidden></p>
      <div class="ck-form-foot"><span class="ck-input-count" data-ck-input-count>Добавьте прокси для проверки</span><div class="ck-form-actions"><button class="btn lk-btn2" type="button" data-ck-clear disabled>Очистить</button><button class="btn lk-btn2" type="button" data-ck-stop hidden>Остановить</button><button class="btn btn--primary" type="submit" data-ck-submit>Проверить прокси</button></div></div>
    </form>
    <section class="lk-card ck-results" aria-labelledby="ck-results-title" aria-busy="false">
      <div class="ck-results-head"><h2 class="lk-card__title" id="ck-results-title">Результаты проверки</h2><div class="ck-result-actions"><button class="btn lk-btn2" type="button" data-ck-export disabled>${lkIcon('download')}Скачать CSV</button></div></div>
      <p class="ck-summary" role="status" aria-live="polite" data-ck-summary>Результатов пока нет</p>
      <div class="ck-filters" role="group" aria-label="Фильтр результатов" data-ck-filters hidden></div>
      <div class="ck-progress" data-ck-progress hidden><progress max="1" value="0" aria-label="Ход проверки"></progress><span data-ck-progress-label></span></div>
      <p class="ck-message" role="status" data-ck-message hidden></p>
      <div class="ck-table" role="table" aria-label="Результаты проверки прокси" aria-rowcount="1">
        <div class="ck-cols" role="row" data-ck-columns></div><div class="ck-rows" role="rowgroup" data-ck-rows></div>
      </div>
      <div class="ck-empty" data-ck-empty><span class="ck-empty-icon" aria-hidden="true">${icon('globe')}</span><h3>Здесь появятся результаты</h3><p>Добавьте список и нажмите «Проверить прокси».</p></div>
      <nav class="ba-pager" aria-label="Страницы результатов" data-ck-pager hidden></nav>
    </section>
  </div>`;
  const $ = (selector) => root.querySelector(selector);
  const input = $('[data-ck-input]');
  const counts = () => Object.fromEntries(FILTERS.map(([key]) => [key, checkerRows(rows, key, sort).length]));

  function syncInput() {
    const count = input.value.split(/\r?\n/).filter((line) => line.trim()).length;
    $('[data-ck-input-count]').textContent = count ? `Строк: ${count.toLocaleString('ru-RU')}` : 'Добавьте прокси для проверки';
    $('[data-ck-clear]').disabled = busy || (!input.value && !rows.length);
    $('[data-ck-submit]').disabled = busy;
    $('[data-ck-submit]').textContent = busy ? 'Проверяем…' : 'Проверить прокси';
    $('[data-ck-stop]').hidden = !busy;
    input.readOnly = busy;
  }
  function message(text = '') {
    $('[data-ck-message]').textContent = text;
    $('[data-ck-message]').hidden = !text;
  }
  function render() {
    const count = counts();
    const found = checkerRows(rows, filter, sort);
    const range = pageRange(found.length, page, pageSize.value, phone.matches);
    page = range.page;
    const shown = found.slice(range.from, range.to);
    const completed = rows.filter((row) => !['queued', 'checking'].includes(row.status)).length;
    $('.ck-results').setAttribute('aria-busy', String(busy));
    $('[data-ck-progress]').hidden = !busy;
    $('progress').max = Math.max(1, rows.length);
    $('progress').value = completed;
    $('[data-ck-progress-label]').textContent = `Обработано ${completed} из ${rows.length}`;
    $('[data-ck-summary]').textContent = !rows.length ? 'Результатов пока нет' : busy ? `Проверяем ${rows.length} прокси…` : `Всего: ${rows.length} · Работают: ${count.working} · Не работают: ${count.failed} · Ошибок формата: ${count.invalid} · Не проверены: ${count.unverified}`;
    $('[data-ck-filters]').hidden = !rows.length;
    $('[data-ck-filters]').innerHTML = FILTERS.map(([key, label]) => `<button type="button" class="ba-chip" data-ck-filter="${key}" aria-pressed="${filter === key}">${label}<b>${count[key]}</b></button>`).join('');
    $('[data-ck-columns]').innerHTML = COLUMNS.map(([key, label]) => `<div role="columnheader"${sort.key === key ? ` aria-sort="${sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-ck-sort="${key}" aria-label="Сортировать: ${label}">${label}<span class="ck-sort" aria-hidden="true">${sort.key === key ? sort.dir > 0 ? '↑' : '↓' : ''}</span></button></div>`).join('');
    $('[data-ck-rows]').innerHTML = shown.map((row, index) => {
      const cell = (key, value) => `<span class="ck-cell ck-cell--${key}" role="cell"><span class="ck-label">${COLUMNS.find(([id]) => id === key)[1]}</span>${value}</span>`;
      const value = (text) => text ? esc(text) : '<span class="ck-dash" aria-label="Нет данных">—</span>';
      return `<div class="ck-row" role="row" aria-rowindex="${range.from + index + 2}">
        ${cell('number', `<span class="ck-number">${row.number}</span>`)}
        ${cell('proxy', `<span class="ck-proxy"><span class="ck-address"><code>${esc(row.display)}</code>${row.error ? `<small>${esc(row.error)}</small>` : ''}</span>${row.status !== 'invalid' ? `<button type="button" class="icon-btn icon-btn--plain ck-copy" data-ck-copy="${row.id}" aria-label="Копировать прокси из строки ${row.line}" title="Копировать прокси">${icon('copy')}</button>` : ''}</span>`)}
        ${['city', 'region', 'country', 'organization', 'ip'].map((key) => cell(key, value(row[key]))).join('')}
        ${cell('status', `<span class="ck-state is-${row.status}"><i aria-hidden="true"></i>${CHECK_STATES[row.status]}</span>`)}
      </div>`;
    }).join('');
    $('.ck-table').setAttribute('aria-rowcount', String(found.length + 1));
    $('[data-ck-export]').disabled = busy || !found.length;
    $('[data-ck-empty]').hidden = !!found.length;
    $('[data-ck-empty] h3').textContent = rows.length ? 'Таких результатов нет' : 'Здесь появятся результаты';
    $('[data-ck-empty] p').textContent = rows.length ? 'Выберите другой фильтр, чтобы увидеть остальные прокси.' : 'Добавьте список и нажмите «Проверить прокси».';
    $('[data-ck-pager]').hidden = !found.length;
    const button = (n, text, attrs = '') => `<button type="button" class="ba-page${attrs.includes('aria-label') ? ' ba-page--arrow' : ''}" data-ck-page="${n}" ${attrs}>${text}</button>`;
    $('[data-ck-pager]').innerHTML = `<p class="ba-pager__count">Прокси ${found.length ? range.from + 1 : 0}–${range.to} из ${found.length}</p><div class="ba-pager__pages">${phone.matches
      ? (range.to < found.length ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-ck-page="${page + 1}">Показать ещё ${Math.min(pageSize.value, found.length - range.to)}</button>` : '')
      : range.all > 1 ? button(page - 1, icon('arrowLeft'), `aria-label="Предыдущая страница"${page === 1 ? ' disabled' : ''}`) + pageSlots(page, range.all).map((n) => n ? button(n, n, n === page ? 'aria-current="page"' : '') : '<span class="ck-ellipsis">…</span>').join('') + button(page + 1, icon('arrowRight'), `aria-label="Следующая страница"${page === range.all ? ' disabled' : ''}`) : ''}</div>`;
    syncInput();
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const parsed = parseProxyList(input.value);
    $('[data-ck-input-error]').textContent = parsed.error;
    $('[data-ck-input-error]').hidden = !parsed.error;
    input.setAttribute('aria-invalid', String(!!parsed.error));
    if (parsed.error) { input.focus(); return; }
    rows = parsed.items;
    submitted = input.value;
    filter = 'all'; page = 1;
    message(parsed.duplicates ? `Повторяющихся записей пропущено: ${parsed.duplicates}.` : '');
    if (!checkProxy || !rows.some((row) => row.status !== 'invalid')) { render(); return; }
    controller = new AbortController();
    busy = true;
    render();
    try { await runProxyChecks(rows, checkProxy, { signal: controller.signal, onUpdate: render }); }
    finally { busy = false; controller = null; render(); }
  }
  $('form').addEventListener('submit', submit);
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    $('[data-ck-input-error]').hidden = true;
    message(submitted !== null && submitted !== input.value ? 'Список изменён. Нажмите «Проверить прокси», чтобы обновить результаты.' : '');
    syncInput();
  });
  input.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); $('form').requestSubmit(); }
  });
  root.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-ck-clear') && !busy) {
      input.value = ''; rows = []; submitted = null; filter = 'all'; page = 1;
      input.removeAttribute('aria-invalid'); $('[data-ck-input-error]').hidden = true; message(); render(); input.focus();
    }
    if (button.hasAttribute('data-ck-stop')) controller?.abort();
    if (button.dataset.ckFilter) {
      filter = button.dataset.ckFilter; page = 1; render();
      $(`[data-ck-filter="${filter}"]`).focus({ preventScroll: true });
    }
    if (button.dataset.ckSort) {
      const key = button.dataset.ckSort;
      sort = { key, dir: sort.key === key ? -sort.dir : 1 }; page = 1; render();
      $(`[data-ck-sort="${key}"]`).focus({ preventScroll: true });
    }
    if (button.dataset.ckPage) {
      page = Number(button.dataset.ckPage); render();
      (phone.matches ? $('[data-ck-page]') : $('[data-ck-pager] [aria-current]'))?.focus({ preventScroll: true });
    }
    if (button.dataset.ckCopy) {
      const row = rows.find((item) => item.id === Number(button.dataset.ckCopy));
      if (row) try { await navigator.clipboard.writeText(row.raw); toast('Прокси скопирован'); }
      catch { toast('Не удалось скопировать. Выделите запись в списке прокси.', 'error'); }
    }
    if (button.hasAttribute('data-ck-export') && !busy) {
      const url = URL.createObjectURL(new Blob([checkerCSV(checkerRows(rows, filter, sort))], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'proxy-checker-results.csv';
      link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  });
  phone.addEventListener('change', () => { page = 1; render(); });
  new MutationObserver(() => { if (root.hidden) controller?.abort(); }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  render();
  return () => { syncInput(); };
}
