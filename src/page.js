import { icon, hydrateIcons } from './icons.js';
import data from './data.json';
import { cartQty } from './cart-count.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
hydrateIcons();
$$('[data-support-minutes]').forEach((el) => (el.textContent = data.support.responseMinutes));

const total = data.reviewPlatforms.reduce((n, p) => n + p.count, 0);
const rating = data.reviewPlatforms.reduce((n, p) => n + p.rating * p.count, 0) / total;
$('#footer-rating').innerHTML = `<span class="star" aria-hidden="true">${icon('star').repeat(5)}</span> <b>${rating.toFixed(1).replace('.', ',')}</b> · ${Math.floor(total / 1000) * 1000}+ отзывов`;

let timer;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('is-visible');
  clearTimeout(timer);
  timer = setTimeout(() => t.classList.remove('is-visible'), 3000);
}

/* ---------- Шапка ---------- */
const nav = $('#nav');
const burger = $('#burger');
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
function setMore(open) {
  $$('.nav__more-btn').forEach((b) => {
    b.setAttribute('aria-expanded', b === open);
    b.nextElementSibling.hidden = b !== open;
  });
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
matchMedia('(min-width: 768px)').addEventListener('change', (e) => e.matches && setMenu(false));

/* ---------- Корзина: значок виден только с товаром ---------- */
const cartBtn = $('#cart-btn');
function syncCart() {
  const n = cartQty();
  if (!cartBtn) return;
  cartBtn.hidden = !n;
  cartBtn.setAttribute('aria-label', `Корзина, товаров: ${n}`);
  $('#cart-count').textContent = n > 99 ? '99+' : n;
}
syncCart();
addEventListener('pageshow', syncCart);
addEventListener('storage', syncCart);
cartBtn?.addEventListener('click', () => location.assign(location.pathname.includes('/blog/') ? '../?cart=1' : './?cart=1'));

/* ---------- Чат (в прототипе не подключён) ---------- */
const chat = $('#chat-panel');
function setChat(open) {
  chat.hidden = !open;
  $(open ? '#chat-input' : '[data-chat-open]').focus();
}
$('#chat-close').addEventListener('click', () => setChat(false));
$('#chat-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('#chat-input').value.trim();
  if (!text) return;
  $('#chat-input').value = '';
  const say = (t, cls) => {
    const p = document.createElement('p');
    p.className = `chat-msg ${cls}`;
    p.textContent = t;
    $('#chat-log').append(p);
    p.scrollIntoView({ block: 'nearest' });
  };
  say(text, 'chat-msg--me');
  setTimeout(() => say(`Спасибо! Оператор ответит здесь в течение ${data.support.responseMinutes} минут. (В прототипе чат не подключён.)`, ''), 700);
});

document.addEventListener('click', (e) => {
  const drop = e.target.closest('.nav__more-btn');
  setMore(drop && drop.nextElementSibling.hidden ? drop : null);
  if (e.target.closest('[data-chat-open]')) setChat(true);
  const stub = e.target.closest('[data-stub]');
  if (stub) {
    e.preventDefault();
    toast(stub.dataset.stubText || `${stub.dataset.stub}: страница появится позже`);
  }
  if (e.target.closest('[data-lang="en"]')) toast('Английская версия в прототипе не переведена');
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!chat.hidden) setChat(false);
  setMore(null);
  setMenu(false);
});

/* ---------- Форма (в прототипе не отправляется) ---------- */
if ($('[data-form]')) {
  const RULES = {
    'ct-name': (el) => (el.value.trim() ? '' : 'Укажите имя'),
    'ct-email': (el) => (/^\S+@\S+\.\S+$/.test(el.value.trim()) ? '' : 'Проверьте e-mail'),
    'ct-text': (el) => (el.value.trim() ? '' : 'Напишите сообщение'),
    'ct-ok': (el) => (el.checked ? '' : 'Нужно согласие'),
  };
  function check(id) {
    const el = $(`#${id}`);
    const err = RULES[id](el);
    $(`#${id}-err`).textContent = err;
    el.setAttribute('aria-invalid', !!err);
    return !err;
  }
  $('[data-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = Object.keys(RULES).filter((id) => !check(id));
    if (bad.length) return $(`#${bad[0]}`).focus();
    e.target.reset();
    toast('Сообщение принято (в прототипе не отправляется)');
  });
  $('[data-form]').addEventListener('input', (e) => e.target.getAttribute('aria-invalid') === 'true' && check(e.target.id));
}

/* ---------- Футер: как на главной ---------- */
const bindFooter = () => {
  const mq = window.matchMedia('(max-width: 767px)');
  const navs = $$('.fdesk__cols > nav');
  navs.forEach((nav, i) => {
    const title = $('.fdesk__title', nav);
    const list = $('ul', nav);
    list.id = `fdesk-list-${i}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fdesk__toggle';
    btn.setAttribute('aria-controls', list.id);
    btn.append(...title.childNodes);
    title.append(btn);
    btn.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      navs.forEach((n) => {
        n.classList.toggle('is-open', n === nav && open);
        $('.fdesk__toggle', n).setAttribute('aria-expanded', n === nav && open);
      });
    });
  });
  const sync = () =>
    $$('.fdesk__toggle').forEach((b) => {
      b.disabled = !mq.matches;
      if (mq.matches) b.setAttribute('aria-expanded', b.closest('nav').classList.contains('is-open'));
      else b.removeAttribute('aria-expanded');
    });
  sync();
  mq.addEventListener('change', sync);
};
bindFooter();

/* Клик мышью не оставляет фокус в подвале (иначе рамка всплывает при нажатии клавиш); клавиатура работает как была */
$('.footer')?.addEventListener('mousedown', (e) => e.target.closest('a, button') && e.preventDefault());
