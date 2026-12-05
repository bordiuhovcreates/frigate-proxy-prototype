/* Страницы типов прокси: наличие по странам и короткий FAQ */
import './page.js';
import data from './data.json';
import faq from './faq-data.js';

const $ = (s) => document.querySelector(s);
const TYPE = document.body.dataset.type || 'private';
const countries = data.countries.filter((c) => c.stock[TYPE] > 0).sort((a, b) => b.stock[TYPE] - a.stock[TYPE]);
const rub = (n) => `${n.toLocaleString('ru-RU')} ₽`;

$('#mp-total').textContent = `${countries.reduce((n, c) => n + c.stock[TYPE], 0)} шт.`;
$('#mp-countries').innerHTML = countries
  .map((c) => `<li><a href="./?tariff=${TYPE}&amp;country=${c.id}"><i style="background:${c.flag}" aria-hidden="true"></i><b>${c.name}</b><span>${c.stock[TYPE]} шт.</span></a></li>`)
  .join('');
$('#mp-buy').textContent = `Купить прокси от ${rub(Math.min(...Object.values(data.prices[TYPE]).filter(Boolean)))}`;
document.querySelectorAll('[data-type-price]').forEach((el) => {
  const price = data.prices[TYPE]?.[el.dataset.typePrice];
  el.textContent = price == null ? 'уточните цену' : rub(price);
});

const QUESTIONS = ['Чем отличаются', 'Какая скорость', 'ограничение по объёму', 'Какие страны', 'отпечаток операционной'];
const all = faq.flatMap(([, , list]) => list);
const link = (s) => s.replace(/\[([^|\]]+)\|([^\]]+)\]/g, (m, text, href) => `<a class="link" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`);
$('#mp-faq-list').innerHTML = QUESTIONS.map((q) => all.find(([title]) => title.includes(q)))
  .filter(Boolean)
  .map(([title, body]) => {
    const html = body.map((p) => (Array.isArray(p) ? `<ul>${p.map((li) => `<li>${link(li)}</li>`).join('')}</ul>` : `<p>${link(p)}</p>`)).join('');
    return `<details name="mp-faq"><summary>${title}</summary><div>${html}</div></details>`;
  })
  .join('');
