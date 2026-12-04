import { icon } from './icons.js';
import FAQ from './faq-data.js';

const $ = (s) => document.querySelector(s);
const tabs = $('[data-tabs]');
const list = $('[data-list]');
const search = $('[data-search]');

/* Короткие слова и тире не висят в конце строки */
const typo = (s) =>
  s.replace(/(^|[\s«(])([а-яёА-ЯЁ]{1,2}|для|при|или|это|не) (?=\S)/gi, '$1$2\u00a0').replace(/ —/g, '\u00a0—').replace(/(\d) (?=[а-яёА-ЯЁ])/g, '$1\u00a0');
const link = (_, text, href) => {
  if (href === '#stub') return `<a class="link" href="./terms.html" target="_blank" rel="noopener">${text}</a>`;
  const out = href.startsWith('http') ? ' target="_blank" rel="noopener"' : '';
  return `<a class="link" href="${href}"${out}>${text}</a>`;
};
const html = (s) => typo(s).replace(/\[([^|\]]+)\|([^\]]+)\]/g, link);
const answer = (blocks) => blocks.map((b) => (Array.isArray(b) ? `<ul>${b.map((i) => `<li>${html(i)}</li>`).join('')}</ul>` : `<p>${html(b)}</p>`)).join('');
const item = ([q, a]) => `<details name="fq"><summary><span>${typo(q)}</span>${icon('chevron')}</summary><div class="fq-a">${answer(a)}</div></details>`;
const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/\u00a0/g, ' ');
const plain = ([q, a]) => norm(`${q} ${a.flat().join(' ')}`.replace(/\|[^\]]+\]/g, ''));

tabs.innerHTML = FAQ.map(([id, t, items]) => `<button type="button" role="tab" id="fq-tab-${id}" aria-controls="fq-list" data-id="${id}">${t} <i>${items.length}</i></button>`).join('');
const buttons = [...tabs.children];
let current = FAQ.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : FAQ[0][0];

function render() {
  const words = norm(search.value).split(/\s+/).filter(Boolean);
  buttons.forEach((b) => {
    const on = !words.length && b.dataset.id === current;
    b.setAttribute('aria-selected', on);
    b.tabIndex = b.dataset.id === current ? 0 : -1;
  });
  if (!words.length) {
    list.setAttribute('aria-labelledby', `fq-tab-${current}`);
    list.innerHTML = FAQ.find(([id]) => id === current)[2].map(item).join('');
    return;
  }
  list.removeAttribute('aria-labelledby');
  const found = FAQ.map(([, t, items]) => [t, items.filter((i) => words.every((w) => plain(i).includes(w)))]).filter(([, items]) => items.length);
  list.innerHTML = found.length
    ? found.map(([t, items]) => `<h2>${t}</h2>${items.map(item).join('')}`).join('')
    : '<p class="fq-empty">Ничего не нашлось. Попробуйте другое слово или напишите нам в чат.</p>';
}
function select(id) {
  current = id;
  search.value = '';
  history.replaceState(null, '', `#${id}`);
  render();
}
tabs.addEventListener('click', (e) => {
  const b = e.target.closest('[data-id]');
  if (b) select(b.dataset.id);
});
tabs.addEventListener('keydown', (e) => {
  const i = buttons.indexOf(document.activeElement);
  const to = { ArrowRight: (i + 1) % buttons.length, ArrowLeft: (i + buttons.length - 1) % buttons.length, Home: 0, End: buttons.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  buttons[to].focus();
  select(buttons[to].dataset.id);
});
search.addEventListener('input', render);
addEventListener('hashchange', () => FAQ.some(([id]) => id === location.hash.slice(1)) && select(location.hash.slice(1)));
render();
