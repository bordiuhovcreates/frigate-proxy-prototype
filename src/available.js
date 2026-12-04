/* «Доступные прокси»: операторы и города из data.json с отбором по типу и стране */
import './page.js';
import data from './data.json';
import { icon } from './icons.js';

const $ = (s) => document.querySelector(s);
const TYPES = [['private', 'Приватные'], ['elite', 'Элитные'], ['shared', 'Shared']];
let type = 'private';
let geo = '';

const inStock = () => data.countries.filter((c) => c.stock[type] > 0);
const button = (attr, value, on, label, n) =>
  `<button type="button" data-${attr}="${value}" aria-pressed="${on}">${label}<span>${n}</span><i aria-hidden="true">${icon('checkCircle')}</i></button>`;
const total = (list, t) => list.reduce((n, c) => n + (c.stock[t] || 0), 0);

function render() {
  const countries = inStock();
  if (!countries.some((c) => c.id === geo)) geo = '';
  const shown = countries.filter((c) => !geo || c.id === geo);
  $('#av-types').innerHTML = TYPES.map(([id, name]) => button('type', id, id === type, name, total(data.countries, id))).join('');
  $('#av-geo').innerHTML = [button('geo', '', !geo, 'Все страны', total(countries, type))]
    .concat(countries.map((c) => button('geo', c.id, c.id === geo, c.name, c.stock[type])))
    .join('');
  $('#av-count').textContent = `В наличии ${total(shown, type)} шт.`;
  $('#av-list').innerHTML = shown
    .map((c) => `<li><div class="av-head"><i style="background:${c.flag}" aria-hidden="true"></i><h3>${c.name}</h3><span>${c.stock[type]} шт.</span></div>
      <dl>${c.operators.map((o) => `<div><dt>${o.name}</dt><dd>${o.cities.map((x) => x.name).join(', ')}</dd></div>`).join('')}</dl>
      <a class="btn btn--lg ab-ask__more" href="./?tariff=${type}&amp;country=${c.id}">Купить<span class="sr-only">: ${c.name}</span></a></li>`)
    .join('');
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-type], [data-geo]');
  if (!b || !b.closest('.av-filter')) return;
  const key = 'type' in b.dataset ? 'type' : 'geo';
  const value = b.dataset[key];
  if (key === 'type') type = value;
  else geo = value;
  render();
  $(`.av-filter [data-${key}="${value}"]`).focus({ preventScroll: true });
});
render();
