import { distributeColumns } from './table-spacing-model.js';

// Для таблиц и табличных списков: сохраняем ширину содержимого и делим свободное
// место поровну между колонками. Первая начинается у левого, последняя у правого края.
const desktop = matchMedia('(min-width: 768px)');
let frame = 0;
let host;

function measure(table) {
  if (!host) {
    host = document.createElement('div');
    host.className = 'lk-main lk-table-measure';
    host.setAttribute('aria-hidden', 'true');
    host.inert = true;
    document.body.append(host);
  }
  const clone = table.cloneNode(true);
  clone.removeAttribute('id');
  clone.classList.remove('lk-spaced-table');
  clone.querySelectorAll('colgroup,[data-table-spacing]').forEach((el) => el.remove());
  clone.querySelectorAll('[id],[name]').forEach((el) => { el.removeAttribute('id'); el.removeAttribute('name'); });
  clone.querySelectorAll('tr').forEach((row) => { if ([...row.cells].some((cell) => cell.colSpan > 1)) row.remove(); });
  clone.querySelectorAll(':is(th,td)').forEach((cell) => {
    cell.removeAttribute('style');
    cell.style.setProperty('width', 'max-content', 'important');
    cell.style.setProperty('max-width', 'none', 'important');
  });
  host.replaceChildren(clone);
  const count = clone.tHead.rows[0].cells.length;
  const widths = Array.from({ length: count }, (_, i) => Math.max(1, ...[...clone.rows].flatMap((row) => {
    const cell = row.cells[i];
    return cell && cell.colSpan === 1 ? [cell.getBoundingClientRect().width] : [];
  })));
  host.replaceChildren();
  return widths;
}

function align(table) {
  if (!table.offsetWidth || !table.tHead?.rows[0] || table.closest('dialog')) return;
  // CSS Grid/subgrid сам рассчитывает общие колонки. Colgroup становится
  // лишним элементом сетки и может растянуть первую колонку на весь экран.
  if (getComputedStyle(table).display !== 'table') {
    table.querySelector(':scope > colgroup[data-table-spacing]')?.remove();
    table.classList.remove('lk-spaced-table');
    table.querySelectorAll('[style*="--lk-column-"]').forEach((cell) => {
      cell.style.removeProperty('--lk-column-gap');
      cell.style.removeProperty('--lk-column-leading');
    });
    return;
  }
  const headers = [...table.tHead.rows[0].cells];
  if (headers.length < 3 || headers.some((cell) => cell.colSpan !== 1)) return;
  const width = table.getBoundingClientRect().width;
  const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  const natural = measure(table);
  const fixed = {};
  if (headers[0].querySelector('[type="checkbox"]')) fixed[0] = (table.matches('.px-tbl') ? 72 : 44) * scale;
  if (table.matches('.px-tbl')) fixed[headers.length - 1] = 64 * scale;
  const layout = distributeColumns(natural, width, fixed, 32 * scale, 12 * scale);
  let group = table.querySelector(':scope > colgroup[data-table-spacing]');
  if (!group) {
    if (table.querySelector(':scope > colgroup')) return;
    group = document.createElement('colgroup');
    group.dataset.tableSpacing = '';
    headers.forEach(() => group.append(document.createElement('col')));
    table.insertBefore(group, table.tHead);
  }
  [...group.children].forEach((col, i) => col.style.width = `${layout.widths[i] + (i < headers.length - 1 ? layout.gap : 0) + (i === 0 || i === headers.length - 1 ? layout.edge : 0)}px`);
  headers.forEach((cell, i) => {
    if (!cell.title && cell.textContent.trim()) cell.title = cell.textContent.trim();
    cell.style.setProperty('--lk-column-gap', `${i === headers.length - 1 ? layout.edge : layout.gap}px`);
    cell.style.setProperty('--lk-column-leading', `${i === 0 ? layout.edge : 0}px`);
  });
  for (const row of table.tBodies[0]?.rows || []) {
    if (row.cells.length !== headers.length || [...row.cells].some((cell) => cell.colSpan > 1)) continue;
    [...row.cells].forEach((cell, i) => {
      cell.style.setProperty('--lk-column-gap', `${i === headers.length - 1 ? layout.edge : layout.gap}px`);
      cell.style.setProperty('--lk-column-leading', `${i === 0 ? layout.edge : 0}px`);
    });
  }
  table.classList.add('lk-spaced-table');
}

function alignGridLists(root) {
  root.querySelectorAll('[data-even-columns]').forEach((grid) => {
    if (!grid.offsetWidth || grid.closest('dialog')) return;
    const rows = [...grid.children].filter((child) => !child.hidden);
    if (!rows.length) return;
    const count = Number(grid.dataset.evenColumns) || rows[0].children.length;
    if (count < 2 || rows.some((row) => row.children.length !== count)) return;
    const width = grid.clientWidth;
    const values = Array.from({ length: count }, (_, index) => Math.max(...rows.slice(0, 40).map((row) => {
      const cell = row.children[index];
      const style = getComputedStyle(cell);
      return Math.ceil(cell.scrollWidth + parseFloat(style.paddingLeft || 0) + parseFloat(style.paddingRight || 0));
    })));
    const layout = distributeColumns(values, width, {}, 40 * (parseFloat(getComputedStyle(document.documentElement).fontSize) / 16));
    grid.style.setProperty('--lk-even-cols', layout.widths.map((value) => `${value}px`).join(' '));
    grid.style.setProperty('--lk-even-gap', `${layout.gap}px`);
    grid.classList.add('lk-even-columns');
  });
}

function schedule() {
  if (frame || !desktop.matches) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const main = document.querySelector('.lk-main:not(.lk-table-measure)');
    main?.querySelectorAll('table').forEach(align);
    if (main) alignGridLists(main);
  });
}

export function initTableSpacing(main) {
  const observer = new MutationObserver(schedule);
  observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  new ResizeObserver(schedule).observe(main);
  desktop.addEventListener('change', schedule);
  addEventListener('resize', schedule);
  document.fonts?.ready.then(schedule);
  schedule();
}
