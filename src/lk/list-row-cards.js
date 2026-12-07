/* Operational lists share row cards. Reports, pricing matrices, rights and
   the inline proxy detail keep their own data layout. */
const tables = '.or-table, .ba-table, .pa-table, .ps-table:not(.ps-city), .sv-table, .cl-table, .cp-table, .cu-table, .mo-table, .pt-table, .pr-table, .ty-table, .wd-table, .cr-table, .st-table';
const rows = '.ct-row, .hm-row, .pg-row, .af-row, .afp-page-row, .ar-row, .l3-row, .lic-row, .ip-row, .ap-row, .op-item, .cn-item, .lc-item';
export function initListRowCards(main) {
  let frame;
  const update = () => {
    frame = 0;
    main.querySelectorAll(tables).forEach(table => {
      if (table.closest('dialog, .lk-table-measure')) return;
      const native = getComputedStyle(table).display === 'table';
      table.classList.toggle('lk-row-table', native);
      table.classList.toggle('lk-row-grid', !native);
    });
    main.querySelectorAll(rows).forEach(row => {
      if (!row.closest('dialog, .lk-table-measure')) row.classList.add('lk-row-card');
    });
    main.querySelectorAll('button[aria-expanded]:not([aria-haspopup]), button.cp-grp__go').forEach(button => {
      if (!button.textContent.trim() && button.querySelector('svg')) button.classList.add('lk-disclosure');
    });
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  new MutationObserver(schedule).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('resize', schedule);
  schedule();
}
