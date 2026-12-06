/* Общий счётчик сохранённой корзины; ЛК и админка открывают её собственным окном. */
export function cartQty() {
  try {
    const list = JSON.parse(localStorage.getItem('frigate-cart'));
    return Array.isArray(list) ? list.reduce((n, it) => n + (Number(it?.qty) || 0), 0) : 0;
  } catch {
    return 0;
  }
}
