/* Лента обновлений: отбор по метке и показ порциями */
import './page.js';
import { icon } from './icons.js';
import items from './updates-data.js';

const $ = (s) => document.querySelector(s);
const STEP = 8;
let tag = '';
let shown = STEP;

const link = (s) => s.replace(/\[([^|\]]+)\|(https:[^\]]+)\]/g, '<a class="link" href="$2" target="_blank" rel="noopener">$1</a>');
const tags = ['', ...new Set(items.map((i) => i[1]))];

$('#up-filter').innerHTML = tags
  .map((t) => `<button type="button" data-tag="${t}" aria-pressed="${t === tag}">${t || 'Все'}<span>${t ? items.filter((i) => i[1] === t).length : items.length}</span><i aria-hidden="true">${icon('checkCircle')}</i></button>`)
  .join('');

function render() {
  const list = items.filter((i) => !tag || i[1] === tag);
  $('#up-list').innerHTML = list
    .slice(0, shown)
    .map(([date, t, title, text]) => `<li><p class="up-meta"><time>${date}</time><span class="up-tag">${t}</span></p><div tabindex="-1"><h2>${title}</h2><p>${link(text)}</p></div></li>`)
    .join('');
  $('#up-more').hidden = shown >= list.length;
}
$('#up-filter').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tag]');
  if (!b) return;
  tag = b.dataset.tag;
  shown = STEP;
  document.querySelectorAll('[data-tag]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  render();
});
$('#up-more').addEventListener('click', () => {
  const first = shown;
  shown += STEP;
  render();
  $('#up-list').children[first]?.querySelector('div').focus({ preventScroll: true });
});
render();
