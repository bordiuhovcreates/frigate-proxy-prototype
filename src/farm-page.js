/* Страница ProxyFarm: демо-доступ, вкладки панели */
import './page.js';
import data from './data.json';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const F = data.farm;
const rub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;

$$('[data-farm-price]').forEach((el) => (el.textContent = rub(F.pricePerModem)));
$$('[data-farm-discount]').forEach((el) => (el.textContent = F.yearDiscount));
$$('[data-farm-trial]').forEach((el) => (el.textContent = F.trialDays));

// Уже вошли — кнопки ведут сразу в кабинет
let authed = false;
try {
  authed = !!localStorage.getItem('frigate-auth');
} catch {
  /* без хранилища считаем гостем */
}
if (authed) {
  $('#pf-get').textContent = 'Получить демо';
  $('#pf-get').href = './lk/farm.html#30';
}

const tabs = $$('.pf-tabs [role="tab"]');
function select(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => select(t));
  t.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    const next = tabs[(i + d + tabs.length) % tabs.length];
    select(next);
    next.focus();
  });
});

// «Содержание» появляется, когда оглавление уехало вверх; у конца страницы прячется, чтобы не закрывать контакты
const up = $('.pf-up');
const toc = $('.pf-toc');
const ask = $('.ab-ask');
function syncUp() {
  up.hidden = toc.getBoundingClientRect().bottom > 0 || ask.getBoundingClientRect().top < innerHeight;
}
addEventListener('scroll', syncUp, { passive: true });
addEventListener('resize', syncUp);
syncUp();
