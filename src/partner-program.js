/* Открытая страница партнёрской программы */
import './page.js';

let authed = false;
try {
  authed = !!localStorage.getItem('frigate-auth');
} catch {
  /* без хранилища считаем гостем */
}
// Уже вошли — сразу в партнёрский кабинет
if (authed) {
  const join = document.getElementById('pp-join');
  join.textContent = 'Открыть партнёрский кабинет';
  join.href = './lk/partners.html';
  document.getElementById('pp-login').remove();
}
