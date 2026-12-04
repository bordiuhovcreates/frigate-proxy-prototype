/* Политика и оферта: оглавление на ПК всегда открыто, на телефоне сворачивается */
import './page.js';

const box = document.querySelector('.lg-toc details');
const wide = matchMedia('(min-width: 768px)');
const sync = () => (box.open = wide.matches);
sync();
wide.addEventListener('change', sync);
box.addEventListener('click', (e) => {
  if (e.target.closest('summary') && wide.matches) e.preventDefault();
  if (e.target.closest('a') && !wide.matches) box.open = false;
});
