/* Каталог прокси: форма покупки по каждому тарифу, как на старой странице /type/all, в общем стиле сайта.
   «Купить» передаёт выбор в конфигуратор главной и сразу открывает оформление; «В корзину» — общая корзина сайта. */
import './page.js';
import data from './data.json';
import { icon } from './icons.js';
import { unitPrice } from './commerce-pricing.js';
import { readCart, saveCart, repriceCartItem } from './cart-model.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rub = (n) => `${Math.round(n).toLocaleString('ru-RU')}&nbsp;₽`;
const BOT = 'https://t.me/FrigateProxyRobot';
const PAGE = { private: './mobile-proxy.html', elite: './mobile-elite.html', shared: './mobile-shared.html', ipv4: './server-proxy.html' };

/* «Для какого сайта нужны прокси» — варианты со старой страницы. В модели заказа сайта пока нет, цены подтянем позже. */
const SITES = {
  private: ['Приват', 'Авито'],
  elite: ['Элитные', 'Авито'],
  shared: ['Шаред'],
  ipv4: ['Приватные для всех сайтов', 'Элитные IPv4 - POF Windows', 'Для авито'],
};
/* Тариф старого каталога, которого нет в общих данных: цены с frigate-proxy.ru/ru/type/all на 09.12.2026. */
const SOCIAL = { id: 'social', name: 'Серверные IPv4 для социальных сетей', sites: ['ВКонтакте'], prices: { '1d': 150, '7d': 250, '30d': 500 } };

const field = (label, control, cls = '') => `<label class="cg-field${cls}"><span class="cg-field__label">${label}</span>${control}</label>`;
const select = (name, options) => `<span class="cg-select-wrap"><select class="cg-select" data-f="${name}">${options.map(([v, t, sel]) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></span>`;
const stepper = (name, value, label) => `<div class="cg-qty" role="group" aria-label="${label}"><button type="button" class="cg-qty__btn" data-step="-1" aria-label="Меньше">−</button><input class="input cg-qty__input" data-f="${name}" inputmode="numeric" autocomplete="off" value="${value}" aria-label="${label}" /><button type="button" class="cg-qty__btn" data-step="1" aria-label="Больше">+</button></div>`;
const periodsFor = (prices) => data.periods.filter((p) => prices[p.id] != null);

/* ---------- Прокси из общих данных ---------- */
function proxyForm(t) {
  const countries = data.countries.filter((c) => c.stock[t.id] > 0).sort((a, b) => b.stock[t.id] - a.stock[t.id]);
  const mobile = t.kind === 'mobile';
  const total = countries.reduce((n, c) => n + c.stock[t.id], 0);
  return `<form class="cg-item" data-type="${t.id}" data-selection-panel novalidate>
    <div class="cg-item__head">
      <h2 class="cg-item__title">${t.fullName.replace('|', ' ')}</h2>
      <p class="cg-item__stock">В наличии <b>${total.toLocaleString('ru-RU')}&nbsp;шт.</b></p>
      <a class="cg-item__more" href="${PAGE[t.id]}">Подробнее о&nbsp;тарифе${icon('chevron')}</a>
    </div>
    <div class="cg-fields${mobile ? '' : ' is-server'}">
      ${field('Страна прокси', select('country', countries.map((c, i) => [c.id, `${c.name} · ${c.stock[t.id]} шт.`, !i])))}
      ${field('Для какого сайта нужны прокси', select('site', SITES[t.id].map((s, i) => [s, s, !i])))}
      ${mobile ? field('Оператор и город', select('place', []), ' cg-field--place') : ''}
      ${field('Количество', stepper('qty', 1, 'Количество, шт.'))}
      ${field('Период', select('period', periodsFor(data.prices[t.id]).map((p) => [p.id, p.label, p.id === data.defaultPeriod])))}
    </div>
    <div class="cg-item__foot">
      <p class="cg-total"><span>Итого</span><b data-total></b><small data-unit></small></p>
      <div class="cg-actions">
        <button type="button" class="btn cg-cart" data-cart>${icon('cart')}<span>В корзину</span></button>
        <button type="submit" class="btn btn--primary">Купить прокси</button>
      </div>
    </div>
  </form>`;
}

/* ---------- Тариф без общих данных: покупка через Telegram-бот ---------- */
function socialForm() {
  return `<form class="cg-item" data-type="social" data-selection-panel novalidate>
    <div class="cg-item__head">
      <h2 class="cg-item__title">${SOCIAL.name}</h2>
    </div>
    <div class="cg-fields is-server">
      ${field('Страна прокси', select('country', [['ru', 'Россия', true]]))}
      ${field('Для какого сайта нужны прокси', select('site', SOCIAL.sites.map((s, i) => [s, s, !i])))}
      ${field('Количество', stepper('qty', 1, 'Количество, шт.'))}
      ${field('Период', select('period', periodsFor(SOCIAL.prices).map((p) => [p.id, p.label, p.id === data.defaultPeriod])))}
    </div>
    <div class="cg-item__foot">
      <p class="cg-total"><span>Итого</span><b data-total></b><small data-unit></small></p>
      <div class="cg-actions">
        <a class="btn btn--primary" href="${BOT}" target="_blank" rel="noopener">Купить в&nbsp;Telegram-боте</a>
      </div>
    </div>
  </form>`;
}

/* ---------- Лицензия ProxyFarm ---------- */
function farmForm() {
  const f = data.farm;
  return `<form class="cg-item cg-item--farm" data-type="farm" data-selection-panel novalidate>
    <div class="cg-item__head">
      <h2 class="cg-item__title">${f.name}</h2>
      <p class="cg-item__sub">Софт для вашей прокси-фермы</p>
      <a class="cg-item__more" href="./proxy-farm.html">Возможности и&nbsp;требования${icon('chevron')}</a>
    </div>
    <div class="cg-fields cg-fields--farm">
      ${field('Количество модемов', stepper('modems', f.minModems, 'Количество модемов'))}
      ${field('Срок лицензии', select('plan', [['1m', '30 дней', true], ['12m', `365 дней — ${f.plans.find((p) => p.discount)?.discount ?? 10}% скидка`]]))}
      <div class="cg-demo">
        <p class="cg-demo__title">Бесплатное демо</p>
        <p class="cg-demo__text">${f.trialDays}&nbsp;дней · до&nbsp;10 модемов. Один тест на&nbsp;аккаунт</p>
        <a class="btn cg-cart" href="./proxy-farm.html">Войти и&nbsp;получить демо</a>
      </div>
    </div>
    <div class="cg-item__foot">
      <p class="cg-total"><span>Итого</span><b data-total></b><small data-unit>${rub(f.pricePerModem)} / модем за&nbsp;30&nbsp;дней</small></p>
      <div class="cg-actions">
        <a class="btn btn--primary" href="./?tariff=farm" data-farm-buy>Войти и&nbsp;купить</a>
      </div>
    </div>
  </form>`;
}

const list = $('#cg-list');
list.innerHTML = [...data.types.map(proxyForm), socialForm(), farmForm()].join('');

/* ---------- Состояние формы и пересчёт ---------- */
const countryById = Object.fromEntries(data.countries.map((c) => [c.id, c]));
const val = (form, name) => $(`[data-f="${name}"]`, form)?.value;
function maxQty(form) {
  const type = form.dataset.type;
  if (type === 'farm') return data.farm.maxModems;
  if (type === 'social') return 999;
  return countryById[val(form, 'country')]?.stock[type] || 1;
}
const minQty = (form) => (form.dataset.type === 'farm' ? data.farm.minModems : 1);
function fillPlaces(form) {
  const place = $('[data-f="place"]', form);
  if (!place) return;
  const ops = countryById[val(form, 'country')]?.operators || [];
  place.innerHTML = ops.flatMap((o) => o.cities.map((c) => `<option value="${esc(`${o.name}|${c.name}`)}">${esc(`${o.name}, ${c.name}`)}</option>`)).join('');
  place.disabled = !ops.length;
}
function update(form) {
  const type = form.dataset.type;
  const qtyInput = $('.cg-qty__input', form);
  const qty = Math.min(maxQty(form), Math.max(minQty(form), Math.floor(Number(qtyInput.value)) || minQty(form)));
  qtyInput.value = qty;
  $('[data-step="-1"]', form).disabled = qty <= minQty(form);
  $('[data-step="1"]', form).disabled = qty >= maxQty(form);
  let unit;
  if (type === 'farm') {
    const plan = data.farm.plans.find((p) => p.id === val(form, 'plan'));
    unit = data.farm.pricePerModem * plan.months * (1 - (plan.discount || 0) / 100);
  } else if (type === 'social') unit = SOCIAL.prices[val(form, 'period')];
  else unit = unitPrice(type, val(form, 'country'), val(form, 'period'));
  $('[data-total]', form).innerHTML = rub(unit * qty);
  if (type !== 'farm') $('[data-unit]', form).innerHTML = `${rub(unit)} за&nbsp;1&nbsp;шт.`;
}
list.querySelectorAll('.cg-item').forEach((form) => { fillPlaces(form); update(form); });

list.addEventListener('change', (e) => {
  const form = e.target.closest('.cg-item');
  if (!form) return;
  if (e.target.dataset.f === 'country') fillPlaces(form);
  update(form);
});
list.addEventListener('input', (e) => {
  if (e.target.classList.contains('cg-qty__input')) e.target.value = e.target.value.replace(/\D/g, '').slice(0, 3);
});
list.addEventListener('focusout', (e) => {
  if (e.target.classList.contains('cg-qty__input')) update(e.target.closest('.cg-item'));
});

/* Выбор формы в адрес конфигуратора главной */
function selection(form) {
  const [op, city] = (val(form, 'place') || '').split('|');
  return { type: form.dataset.type, country: val(form, 'country'), operator: op || null, city: city || null, period: val(form, 'period'), qty: Number($('.cg-qty__input', form).value) };
}
list.addEventListener('click', (e) => {
  const step = e.target.closest('[data-step]');
  if (step) {
    const form = step.closest('.cg-item');
    const input = $('.cg-qty__input', form);
    input.value = Number(input.value) + Number(step.dataset.step);
    update(form);
    return;
  }
  const farmBuy = e.target.closest('[data-farm-buy]');
  if (farmBuy) {
    const form = farmBuy.closest('.cg-item');
    farmBuy.href = `./?tariff=farm&modems=${$('.cg-qty__input', form).value}&plan=${val(form, 'plan')}`;
    return;
  }
  const cartBtn = e.target.closest('[data-cart]');
  if (!cartBtn) return;
  const s = selection(cartBtn.closest('.cg-item'));
  const items = readCart(localStorage);
  const same = items.find((it) => it.type === s.type && it.country === s.country && it.operator === s.operator && it.city === s.city && it.period === s.period);
  const max = countryById[s.country]?.stock[s.type] || 0;
  if (same) same.qty = Math.min(max, same.qty + s.qty);
  else items.push(repriceCartItem({ ...s, coupon: null }));
  if (same) repriceCartItem(same);
  saveCart(localStorage, items);
  dispatchEvent(new Event('pageshow')); // счётчик корзины в шапке
  cartBtn.classList.add('is-done');
  $('span', cartBtn).textContent = 'Добавлено';
  clearTimeout(cartBtn._t);
  cartBtn._t = setTimeout(() => { cartBtn.classList.remove('is-done'); $('span', cartBtn).textContent = 'В корзину'; }, 2000);
});
list.addEventListener('submit', (e) => {
  e.preventDefault();
  const s = selection(e.target);
  const q = new URLSearchParams({ tariff: s.type, country: s.country, period: s.period, qty: s.qty, buy: '1' });
  if (s.operator) { q.set('op', s.operator); q.set('city', s.city); }
  location.assign(`./?${q}`);
});

// «Как выбрать тип прокси» — формулировки старой страницы; строка ведёт к форме тарифа на этой странице
const CHOOSE = [
  ['Арбитраж трафика, фарминг, высокое доверие сайтов', 'мобильные приватные', 'private'],
  ['Максимальная скорость, рекламные кабинеты', 'мобильные элитные', 'elite'],
  ['Бюджетный вариант с мобильным IP', 'мобильные шаред', 'shared'],
  ['Парсинг, SEO-задачи, автоматизация', 'серверные IPv4', 'ipv4'],
  ['Работа с соцсетями без блокировок', 'прокси для соцсетей', 'social'],
];
list.querySelectorAll('.cg-item').forEach((f) => { f.id = `cg-${f.dataset.type}`; });
$('#cg-choose-list').innerHTML = CHOOSE.map(([task, type, id]) =>
  `<li><a href="#cg-${id}"><span class="cg-choose__task">${task}</span>${icon('arrowRight')}<b>${type}</b></a></li>`,
).join('');
