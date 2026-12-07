// Короткие рабочие фильтры ПК остаются у поля. Конфигуратор покупки,
// вложенный/сложный выбор и телефон используют общую боковую панель.
import { icon } from './icons.js';
const desktop = matchMedia('(min-width: 768px)');
export function selectionAnchor(dialog, anchor, count) {
  dialog.selectionAnchor = anchor;
  dialog.selectionCompact = count <= 8;
}
export function compactSelection(dialog) {
  const anchor = dialog.selectionAnchor;
  return desktop.matches && anchor?.isConnected && dialog.selectionCompact && !anchor.closest('[data-selection-panel], dialog[open]');
}
export function placeSelection(dialog) {
  if (!dialog.open || !dialog.classList.contains('selection-popup')) return;
  const r = dialog.selectionAnchor.getBoundingClientRect();
  const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  const edge = 12, gap = 6 * scale;
  const width = Math.min(innerWidth - edge * 2, r.width);
  const below = innerHeight - r.bottom - gap - edge;
  const above = r.top - gap - edge;
  const down = below >= Math.min(360 * scale, dialog.scrollHeight) || below >= above;
  const available = Math.max(80, down ? below : above);
  dialog.style.setProperty('--selection-width', `${width}px`);
  dialog.style.setProperty('--selection-max-height', `${available}px`);
  dialog.style.setProperty('--selection-left', `${Math.max(edge, Math.min(r.left, innerWidth - width - edge))}px`);
  dialog.style.setProperty('--selection-top', `${down ? r.bottom + gap : Math.max(edge, r.top - gap - Math.min(dialog.scrollHeight, available))}px`);
}
addEventListener('scroll', event => {
  document.querySelectorAll('dialog.selection-popup[open]').forEach(d => {
    if (!d.contains(event.target)) placeSelection(d);
  });
}, true);

// Старые списки сохраняют исходный родитель и обработчики выбора/поиска.
// Меняется только оболочка: top layer защищает их от обрезания таблицами.
let scheduled = false;
function syncLists() {
  scheduled = false;
  document.querySelectorAll('.cp-dd > .cp-dd__list').forEach(list => {
    const owner = list.parentElement;
    const trigger = owner.querySelector(':scope > button');
    if (!trigger) return;
    const d = document.createElement('dialog');
    d.className = 'selection-list';
    const title = trigger.getAttribute('aria-label') || trigger.textContent.trim();
    d.setAttribute('aria-label', title);
    const head = document.createElement('header'); head.className = 'drawer-head selection-list__head';
    head.append(Object.assign(document.createElement('h2'), {textContent: title}));
    const close = Object.assign(document.createElement('button'), {type:'button',className:'icon-btn',innerHTML:icon('close')});
    close.setAttribute('aria-label','Закрыть'); close.onclick=()=>d.close(); head.append(close);
    list.before(d); d.append(head,list);
    d.addEventListener('close',()=>{list.hidden=true;trigger.setAttribute('aria-expanded','false');if(trigger.isConnected)trigger.focus({preventScroll:true})});
    d.addEventListener('click', e=>{if(e.target===d)d.close()});
    d.addEventListener('keydown',e=>{
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||e.target.matches('input'))return;
      const items=[...list.querySelectorAll('button:not(:disabled), [role="option"]')].filter(x=>!x.closest('[hidden]'));
      if(!items.length)return;e.preventDefault();
      const i=items.indexOf(document.activeElement),to=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:items.length-1))%items.length;
      if(!items[to].matches('button'))items[to].tabIndex=-1;items[to].focus();
    });
    d.selectionSource=list;d.selectionTrigger=trigger;
  });
  document.querySelectorAll('dialog.selection-list').forEach(d=>{
    const list=d.selectionSource;
    if(list.hidden){if(d.open)d.close();return}
    if(d.open)return;
    selectionAnchor(d,d.selectionTrigger,list.querySelectorAll('.cp-dd__opt').length);
    d.showModal();
    d.selectionTrigger.setAttribute('aria-expanded','true');
    const first=list.querySelector('input, [aria-pressed="true"], [aria-selected="true"], button, [role="option"]');
    if(first){if(!first.matches('button,input'))first.tabIndex=-1;first.focus({preventScroll:true})}
  });
}
const schedule=()=>{if(!scheduled){scheduled=true;queueMicrotask(syncLists)}};
new MutationObserver(schedule).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
schedule();
