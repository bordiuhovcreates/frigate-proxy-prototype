import { icon, hydrateIcons } from '../icons.js';
import data from '../data.json';
import { mountShell } from './shell.js';

mountShell('support');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const link = (href, text) => `<a class="nt-link" href="${href}">${text}</a>`;
const { responseMinutes, email } = data.support;
const { pricePerModem, yearDiscount, trialDays } = data.farm;

/* Вопросы — из FAQ главной, ссылки ведут на страницы кабинета */
const FAQ = [
  ['general', 'Общие', [
    ['Какой тип прокси выбрать?', `Для соцсетей, маркетплейсов и рекламы — мобильные: их реже блокируют. Для парсинга хватит серверных IPv4. Поможет ${link('../#picker', 'подбор по задаче')}.`],
    ['Как подключить прокси?', `Скопируйте домен, порт, логин и пароль на странице ${link('./proxy.html', '«Мои прокси»')} и вставьте их в настройки браузера, антидетекта или софта.`],
    ['Можно ли протестировать перед покупкой?', 'Да. Выберите тип прокси и локацию на главной — доступ на 30 минут появится в личном кабинете.'],
    ['Что делать, если прокси не работает?', 'Напишите нам: проверим прокси и заменим на рабочий. Если заменить нельзя — вернём деньги за оставшийся срок.'],
  ]],
  ['mobile', 'Мобильные', [
    ['Чем они отличаются от серверных?', 'Выходят в интернет через сим-карты операторов, и сайты видят обычного пользователя смартфона. Серверные дешевле и быстрее, но их чаще блокируют.'],
    ['Как часто меняется IP?', 'По таймеру: интервал задаёте сами, от 1 минуты. Можно и вручную, по ссылке из кабинета. Логин и пароль при этом не меняются.'],
    ['Сколько трафика?', `Безлимит в рамках честного использования: около 300 ГБ в месяц. Скорость и число подключений — ${link('../#compare', 'в таблице сравнения')}.`],
    ['Зачем менять TCP-отпечаток?', 'По нему сайт может понять, что запрос идёт не с телефона. Элитные прокси подменяют отпечаток — это важно для рекламы и мультиаккаунтинга.'],
  ]],
  ['server', 'Серверные', [
    ['Для каких задач подойдут?', 'Для парсинга, сбора данных и задач без строгих проверок. Это самый дешёвый вариант. Для соцсетей и рекламы надёжнее мобильные.'],
    ['Меняется ли IP?', 'Нет, адрес остаётся одним и тем же весь срок аренды. Если нужна смена IP, выберите мобильные прокси.'],
    ['Сколько человек пользуется одним адресом?', 'Один адрес выдаётся одному клиенту. Одновременно можно держать до 50 подключений.'],
    ['Есть ли скидка на большой заказ?', `Да, скидка 20% на серверные прокси Россия при покупке от 100 шт. на 30 дней. Код — в блоке ${link('../#promo', '«Акции и предложения»')}.`],
  ]],
  ['pay', 'Оплата', [
    ['Какими способами можно оплатить?', 'СБП, банковской картой, криптовалютой и другими способами. Полный список — в окне оплаты.'],
    ['Когда и где я получу прокси?', `Автоматически после оплаты, обычно в течение 5 минут. Данные появятся на странице ${link('./proxy.html', '«Мои прокси»')}.`],
    ['На какой срок можно арендовать?', `От 4 часов до 30 дней. Доступные сроки зависят от тарифа — они видны ${link('../#quickbuy', 'в форме заказа')}.`],
    ['Как применить купон?', `Скопируйте код в блоке ${link('../#promo', '«Акции и предложения»')} и введите его в окне оплаты.`],
  ]],
  ['partner', 'Партнёрам', [
    ['Сколько можно заработать?', `Процент с каждой оплаты клиентов, которые пришли по вашей ссылке. Условия — на странице ${link('./partners.html', '«Партнёрам»')}.`],
    ['Процент только с первой оплаты?', 'Нет, со всех платежей приглашённого клиента, а не только с первого.'],
    ['Как стать партнёром?', `Возьмите партнёрскую ссылку на странице ${link('./partners.html', '«Партнёрам»')} и делитесь ею со своей аудиторией.`],
    ['Где взять баннеры?', `На вкладке ${link('./partners.html#banners', '«Материалы»')}: готовые баннеры в разных размерах.`],
  ]],
  ['farm', 'ProxyFarm', [
    ['Что такое ProxyFarm?', 'Софт для владельцев модемов: раздавайте мобильные прокси со своих модемов и продавайте их клиентам.'],
    ['Чем отличается от покупки прокси?', `Вы получаете программу и работаете на своих модемах. Если прокси нужны для себя, выберите ${link('../#quickbuy', 'готовый тариф')}.`],
    ['Сколько стоит лицензия?', `${pricePerModem} ₽ за модем в месяц, при оплате за год — скидка ${yearDiscount}%. Купить можно на странице ${link('./farm.html', 'ProxyFarm')}.`],
    ['Можно ли попробовать бесплатно?', `Да, ${trialDays} дней бесплатно. Программа работает на Windows и Linux, настройка занимает один вечер.`],
  ]],
];

/* Короткие слова и тире не висят в конце строки */
const typo = (s) =>
  s.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, text) =>
    tag || text.replace(/(^|[\s«(])([а-яёА-ЯЁ]{1,2}|для|при|или|это|не) (?=\S)/gi, '$1$2\u00a0').replace(/ —/g, '\u00a0—').replace(/(\d) (?=[а-яёА-ЯЁ₽])/g, '$1\u00a0').replace(/сим-карт/g, 'сим\u2011карт').replace(/TCP-/g, 'TCP\u2011'));

const tabs = $('[data-tabs]');
const list = $('[data-list]');
const phone = matchMedia('(max-width: 767px)');
tabs.innerHTML = FAQ.map(([id, t]) => `<button type="button" role="tab" id="su-tab-${id}" aria-controls="su-list" data-id="${id}">${t}</button>`).join('');

/* ПК: ответы сразу открыты, по два в ряд. Телефон: открыт один */
function show(id) {
  const [cur, , items] = FAQ.find((f) => f[0] === id) || FAQ[0];
  $$('button', tabs).forEach((b) => {
    const on = b.dataset.id === cur;
    b.setAttribute('aria-selected', on);
    b.tabIndex = on ? 0 : -1;
  });
  list.dataset.id = cur;
  list.setAttribute('aria-labelledby', `su-tab-${cur}`);
  list.innerHTML = items
    .map(([q, a]) =>
      phone.matches
        ? `<details name="su-faq"><summary><span>${typo(q)}</span>${icon('chevron')}</summary><p>${typo(a)}</p></details>`
        : `<div><h3>${typo(q)}</h3><p>${typo(a)}</p></div>`,
    )
    .join('');
}
tabs.addEventListener('click', (e) => e.target.dataset.id && show(e.target.dataset.id));
tabs.addEventListener('keydown', (e) => {
  const all = $$('button', tabs);
  const i = all.indexOf(document.activeElement);
  const to = { ArrowRight: (i + 1) % all.length, ArrowLeft: (i + all.length - 1) % all.length, Home: 0, End: all.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  all[to].focus();
  show(all[to].dataset.id);
});
phone.addEventListener('change', () => show(list.dataset.id));
show('general');

/* ---------- Каналы ---------- */
$$('[data-minutes]').forEach((el) => (el.textContent = responseMinutes));
$('[data-email]').href = `mailto:${email}`;
$('[data-email-text]').textContent = email;

/* ---------- Чат (в макете не подключён). support.html#chat открывает его сразу ---------- */
const chat = $('[data-chat]');
const log = $('[data-log]');
const input = $('[data-input]');
function say(text, cls = '') {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = text;
  log.append(p);
  log.scrollTop = log.scrollHeight;
}
const openChat = () => chat.open || chat.showModal();
$('[data-chat-open]').addEventListener('click', openChat);
chat.addEventListener('click', (e) => (e.target === chat || e.target.closest('[data-chat-close]')) && chat.close());
$('[data-form]').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  input.focus();
  if (!text) return;
  input.value = '';
  say(text, 'is-me');
  setTimeout(() => say(`Спасибо! Оператор ответит здесь в течение ${responseMinutes} минут. (В макете чат не подключён.)`), 700);
});
if (location.hash === '#chat') openChat();

hydrateIcons();
