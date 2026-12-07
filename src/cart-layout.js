// Нативная полоса остаётся у края панели. Компенсируем её реальную ширину,
// чтобы карточки и итог совпадали с полями заголовка в любом браузере.
let current;
const observer = new ResizeObserver(entries => entries.forEach(({ target }) => {
  const width = Math.max(0, target.offsetWidth - target.clientWidth);
  const value = `${width}px`;
  if (target.style.getPropertyValue('--cart-scrollbar') !== value) target.style.setProperty('--cart-scrollbar', value);
}));
export function alignCartList(list) {
  if (current === list) return;
  if (current) observer.unobserve(current);
  current = list;
  if (list) observer.observe(list);
}
