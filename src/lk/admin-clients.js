import { icon } from '../icons.js';
import { clientPage } from './admin-client.js';

/* ---------- Вымышленные клиенты: почты на example.com, номера ненастоящие. Настоящие данные в репозиторий не кладём ---------- */
const NAMES = ['alex', 'maria', 'ivan.petrov', 'olga', 'sergey', 'dmitry', 'anna.k', 'nikita', 'elena', 'pavel', 'artem', 'kate', 'roman', 'victor', 'daria', 'max'];
const SUMS = [0, 0, 0, 945, 0, 18.5, 0, 0, 339.15, 0, 2511.6, 1123.5, 6738.36, 0, 425.25, 0, 204.75, 373.82, 0, 4961.25, 735];
const pad = (n) => String(n).padStart(2, '0');
const START = Date.UTC(2026, 11, 4, 16, 13, 52);
export const LIST = Array.from({ length: 2480 }, (_, i) => {
  const d = new Date(START - i * 12347000 - ((i * 7919) % 3600) * 1000);
  const name = `${NAMES[(i * 7) % NAMES.length]}${(i * 37) % 997}`;
  return {
    id: 8417041 - i,
    email: i % 41 === 12 ? '' : `${name}@example.com`,
    phone: i % 5 === 2 || i % 11 === 5 ? '' : `7900000${String((i * 331) % 10000).padStart(4, '0')}`,
    telegram: i % 6 === 1 ? `@demo_${name.replace('.', '_')}` : '',
    profit: SUMS[(i * 5 + 1) % SUMS.length],
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,
  };
});

const SIZE = 50;
const money = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);

// Номера страниц: первая, последняя и соседи текущей; 0 — многоточие
function slots(page, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (page >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, page - 1, page, page + 1, 0, all];
}

export function mountClients(root) {
  root.innerHTML = `<div data-list><section class="lk-card sv-card cl-card" aria-label="Список клиентов">
    <form class="cl-search" role="search">
      <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Поиск по email, телефону или Telegram..." aria-label="Поиск по email, телефону или Telegram" data-q /></label>
      <button type="submit" class="btn btn--primary">Найти</button>
    </form>
    <div class="cl-scroll" data-scroll><table class="cl-table"><thead><tr><th scope="col">ID</th><th scope="col">Email</th><th scope="col">Телефон</th><th scope="col">Прибыль</th><th scope="col">Дата регистрации</th><th scope="col">Профиль</th></tr></thead><tbody data-rows></tbody></table>
    <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать всех</button></div></div>
    <nav class="ba-pager" aria-label="Страницы списка" data-pager><p class="ba-pager__count" aria-live="polite" data-count></p><div class="ba-pager__pages" data-pages></div></nav>
  </section></div><div data-client hidden></div>`;
  const $ = (s) => root.querySelector(s);
  const phone = matchMedia('(max-width: 767px)');
  let query = '';
  let page = 1;

  const found = () => {
    const q = query.trim().toLowerCase();
    if (!q) return LIST;
    const digits = /^[+\d\s()-]+$/.test(q) ? q.replace(/\D/g, '') : '';
    return LIST.filter((c) => c.email.includes(q) || c.telegram.toLowerCase().includes(q) || (digits && (c.phone.includes(digits) || String(c.id).includes(digits))));
  };
  const row = (c) => `<tr data-id="${c.id}">
    <td class="cl-id">${c.id}</td>
    <td class="cl-mail">${c.email ? `<button type="button" class="cl-link" data-profile title="${c.email}">${c.email}</button>` : '<span class="sv-none">Без email</span>'}${c.telegram ? `<small>${c.telegram}</small>` : ''}</td>
    <td class="cl-phone">${c.phone || '<span class="sv-none">—</span>'}</td>
    <td class="cl-sum${c.profit ? '' : ' is-zero'}"><span class="cl-xs">Прибыль </span>${money(c.profit)}</td>
    <td class="cl-date">${c.date}</td>
    <td class="cl-act"><button type="button" class="btn lk-btn2" data-profile aria-label="Профиль клиента ${c.id}">Профиль</button></td>
  </tr>`;

  // Большой ПК: на странице столько клиентов, сколько влезает в экран без прокрутки
  const oneScreen = matchMedia('(min-width: 1024px) and (min-height: 640px)');
  let size = SIZE;
  function fit() {
    const first = (page - 1) * size;
    page = 1;
    size = SIZE;
    render();
    const box = $('[data-scroll]');
    const rows = [...box.querySelectorAll('tbody tr')];
    if (oneScreen.matches && rows.length && box.clientHeight) {
      const row1 = Math.max(...rows.map((r) => r.offsetHeight));
      size = Math.max(3, Math.floor((box.clientHeight - box.querySelector('thead').offsetHeight) / row1));
    }
    page = Math.floor(first / size) + 1;
    render();
  }

  function render() {
    const list = found();
    const all = Math.max(1, Math.ceil(list.length / size));
    page = Math.min(page, all);
    const per = phone.matches ? SIZE : size;
    const from = phone.matches ? 0 : (page - 1) * per;
    const rows = list.slice(from, page * per);
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('.cl-table').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    $('[data-count]').textContent = list.length ? (phone.matches ? `Показано ${num(rows.length)} из ${num(list.length)}` : `Клиенты ${num(from + 1)}–${num(from + rows.length)} из ${num(list.length)}`) : '';
    const arrow = (to, label, ic) => `<button type="button" class="ba-page ba-page--arrow" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
    const rest = Math.min(per, list.length - rows.length);
    $('[data-pages]').innerHTML = all === 1 ? ''
      : phone.matches ? (rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : '')
      : arrow(page - 1, 'Предыдущая страница', 'arrowLeft') +
        slots(page, all).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('') +
        arrow(page + 1, 'Следующая страница', 'arrowRight');
  }
  const search = (value) => {
    query = value;
    page = 1;
    render();
  };

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    search($('[data-q]').value);
  });
  $('[data-q]').addEventListener('input', (e) => search(e.target.value));
  root.addEventListener('click', (e) => {
    const to = e.target.closest('[data-page]');
    if (to) {
      if (to.getAttribute('aria-disabled') || +to.dataset.page === page) return;
      page = +to.dataset.page;
      render();
      if (!phone.matches) scrollTo(0, 0);
      return;
    }
    if (e.target.closest('[data-reset]')) {
      $('[data-q]').value = '';
      search('');
    }
    const pr = e.target.closest('[data-profile]');
    if (pr) location.hash = `#clients/${pr.closest('[data-id]').dataset.id}`;
  });
  phone.addEventListener('change', () => { if (!$('[data-list]').hidden) render(); });
  let resizing;
  let width = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (root.hidden || $('[data-list]').hidden || (phone.matches && innerWidth === width)) return;
      width = innerWidth;
      fit();
    }, 150);
  });
  render();
  let fitted = '';

  // #clients — список, #clients/ID[/вкладка] — карточка клиента
  let listY = 0;
  return function route() {
    const [, id, tab] = location.hash.split('/');
    const c = id && LIST.find((x) => x.id === +id);
    const box = $('[data-client]');
    if (!c) {
      const wasOpen = !box.hidden;
      box.hidden = true;
      box.innerHTML = '';
      $('[data-list]').hidden = false;
      if (fitted !== `${innerWidth}x${innerHeight}`) { fitted = `${innerWidth}x${innerHeight}`; fit(); }
      if (wasOpen) requestAnimationFrame(() => scrollTo(0, listY));
      return;
    }
    if ($('[data-list]').hidden === false) listY = scrollY;
    $('[data-list]').hidden = true;
    box.hidden = false;
    clientPage(box, c, tab, () => (location.hash = '#clients'));
    document.querySelector('[data-admin-title]').textContent = 'Клиент';
    document.title = `Клиент ${c.id} — Админка`;
  };
}
