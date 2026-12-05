import { icon, hydrateIcons } from '../icons.js';
import data from '../data.json';
import FAQ from '../faq-data.js';
import { mountShell } from './shell.js';

mountShell('support');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { responseMinutes, email } = data.support;

/* Короткие слова и тире не висят в конце строки */
const typo = (s) =>
  s.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, text) =>
    tag || text.replace(/(^|[\s«(])([а-яёА-ЯЁ]{1,2}|для|при|или|это|не) (?=\S)/gi, '$1$2\u00a0').replace(/ —/g, '\u00a0—').replace(/(\d) (?=[а-яёА-ЯЁ₽])/g, '$1\u00a0').replace(/сим-карт/g, 'сим\u2011карт').replace(/TCP-/g, 'TCP\u2011'));

const faqLink = (text) => text.replace(/\[([^|\]]+)\|([^\]]+)\]/g, (_, label, href) => {
  const url = href.startsWith('./lk/') ? './' + href.slice(5) : href.startsWith('./') ? '../' + href.slice(2) : href;
  return '<a class="nt-link" href="' + url + '"' + (url.startsWith('http') ? ' target="_blank" rel="noopener"' : '') + '>' + label + '</a>';
});
const answer = (blocks) => blocks.map((block) => Array.isArray(block)
  ? '<ul>' + block.map((item) => '<li>' + typo(faqLink(item)) + '</li>').join('') + '</ul>'
  : '<p>' + typo(faqLink(block)) + '</p>').join('');

const tabs = $('[data-tabs]');
const list = $('[data-list]');
tabs.innerHTML = FAQ.map(([id, t, items]) => `<button type="button" role="tab" id="su-tab-${id}" aria-controls="su-list" data-id="${id}">${t} <i>${items.length}</i></button>`).join('');

/* Общий формат FAQ на ПК и телефоне: ответы изначально свёрнуты. */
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
    .map(([q, a]) => `<details name="su-faq"><summary><span>${typo(q)}</span>${icon('chevron')}</summary><div class="fq-a"><div class="su-answer">${answer(a)}</div></div></details>`)
    .join('');
}
tabs.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-id]');
  if (tab) show(tab.dataset.id);
});
tabs.addEventListener('keydown', (e) => {
  const all = $$('button', tabs);
  const i = all.indexOf(document.activeElement);
  const to = { ArrowRight: (i + 1) % all.length, ArrowLeft: (i + all.length - 1) % all.length, Home: 0, End: all.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  all[to].focus();
  show(all[to].dataset.id);
});
show(FAQ[0][0]);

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
