/* Окна на телефоне: если окну тесно в шторке снизу, оно открывается на весь экран (класс is-full).
   Работает для всех окон сайта: .modal (главная, товары) и .ba-dialog (кабинет, админка).
   Короткие окна остаются шторкой. Подключается из theme.js, поэтому действует на всех страницах. */
const phone = matchMedia('(max-width: 767px)');
const FIT = '.modal, .ba-dialog, .lk-menu';

// Сколько высоты нужно окну целиком: его собственная прокрутка плюс прокрутка вложенных блоков
function needed(d) {
  let extra = 0;
  d.querySelectorAll('*').forEach((el) => {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) extra += el.scrollHeight - el.clientHeight;
  });
  return d.scrollHeight + extra;
}
function check(d) {
  // Корзина имеет собственную область списка: количество товаров не растягивает окно.
  if (d.hasAttribute('data-contained-scroll')) return;
  if (!d.open || !phone.matches || d.classList.contains('is-full')) return;
  // Шторка занимает до ~92% высоты экрана: не влезает в неё — открываем на весь экран
  if (needed(d) > innerHeight * 0.9) d.classList.add('is-full');
}

const watch = new MutationObserver((list) => {
  const seen = new Set();
  list.forEach((m) => { const d = m.target.closest?.('dialog'); if (d) seen.add(d); });
  seen.forEach((d) => requestAnimationFrame(() => check(d)));
});

const open = HTMLDialogElement.prototype.showModal;
HTMLDialogElement.prototype.showModal = function showModal() {
  open.call(this);
  if (!this.matches(FIT)) return;
  requestAnimationFrame(() => check(this));
  // Содержимое может смениться прямо в открытом окне (следующий шаг формы) — проверяем ещё раз
  watch.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded', 'hidden'] });
  if (!this.dataset.fitBound) {
    this.dataset.fitBound = '1';
    this.addEventListener('close', () => this.classList.remove('is-full'));
  }
};
