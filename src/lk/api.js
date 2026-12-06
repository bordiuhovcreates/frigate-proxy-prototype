import { icon, hydrateIcons } from '../icons.js';
import { mountShell, initTabs, toast } from './shell.js';
import { DOCS, HOST } from './api-docs.js';

mountShell('api');

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const COPY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h.5"/></svg>';
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast('Не удалось скопировать', 'error');
  }
}

/* ---------- Ключ и IP. Вид ключа вымышлен; в макете всё живёт до закрытия вкладки. ?state=key — ключ уже есть ---------- */
const STORE = 'frigate-lk-api';
let saved = { key: new URLSearchParams(location.search).get('state') === 'key' ? 'demo0000demo0000demo0000demo0000' : '', ips: [] };
try {
  saved = { ...saved, ...JSON.parse(sessionStorage.getItem(STORE)) };
} catch {
  /* без хранилища — до перезагрузки */
}
function save() {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(saved));
  } catch {
    /* см. выше */
  }
}
let shown = false;
function renderKey() {
  const { key } = saved;
  const text = $('[data-key]');
  text.textContent = !key ? 'Ключ ещё не создан' : shown ? key : '•'.repeat(24);
  text.classList.toggle('is-empty', !key);
  text.setAttribute('aria-label', key && !shown ? 'Ключ скрыт' : text.textContent);
  $$('[data-eye], [data-key-copy]').forEach((b) => b.classList.toggle('is-off', !key));
  const eye = $('[data-eye]');
  eye.innerHTML = icon(shown ? 'eyeOff' : 'eye');
  eye.title = shown ? 'Скрыть' : 'Показать';
  eye.setAttribute('aria-label', `${eye.title} ключ`);
  const step = $('[data-step-key]');
  step.classList.toggle('is-done', !!key);
  $('i', step).innerHTML = key ? icon('check') : '2';
  $('[data-generate]').textContent = key ? 'Сгенерировать новый ключ' : 'Сгенерировать ключ';
}
function generate() {
  saved.key = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');
  shown = true;
  save();
  renderKey();
  toast('Ключ создан');
}
const dialog = $('[data-dialog]');
function askNew() {
  dialog.innerHTML = `<form class="px-form" method="dialog">
    <header class="ba-form__head"><h2 class="lk-card__title" id="ap-d-title">Новый ключ</h2><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
    <div class="px-form__body"><p class="lk-text">Новый ключ заменит текущий. Обновите его во&nbsp;всех своих программах.</p></div>
    <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close>Оставить текущий</button><button type="submit" class="btn btn--primary">Сгенерировать</button></footer></form>`;
  dialog.showModal();
  if (document.activeElement?.matches('.icon-btn')) {
    const title = dialog.querySelector('h2');
    title.tabIndex = -1;
    title.focus();
  }
}
dialog.addEventListener('submit', (e) => {
  e.preventDefault();
  dialog.close();
  generate();
});

const form = $('[data-ips]');
const inputs = $$('.input', form);
inputs.forEach((x, i) => (x.value = saved.ips[i] || ''));
const isIp = (x) => /^(\d{1,3}\.){3}\d{1,3}$/.test(x) && x.split('.').every((n) => n <= 255);
const setError = (x, t) => {
  x.setAttribute('aria-invalid', String(!!t));
  $(`#${x.id}-err`).textContent = t;
};
form.addEventListener('input', (e) => setError(e.target, ''));
// Вставили сразу несколько через запятую или пробел — раскладываем по полям
form.addEventListener('paste', (e) => {
  const list = e.clipboardData.getData('text').split(/[\s,;]+/).filter(Boolean);
  if (list.length < 2) return;
  e.preventDefault();
  inputs.forEach((x, i) => {
    x.value = list[i] || '';
    setError(x, '');
  });
  if (list.length > 3) toast('Можно указать до 3 IP', 'warn');
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const vals = inputs.map((x) => x.value.trim());
  inputs.forEach((x, i) => setError(x, !vals[i] || isIp(vals[i]) ? (vals[i] && vals.indexOf(vals[i]) < i ? 'Уже указан' : '') : 'Проверьте адрес'));
  const bad = inputs.find((x) => x.getAttribute('aria-invalid') === 'true');
  if (bad) return bad.focus();
  saved.ips = vals.filter(Boolean);
  inputs.forEach((x, i) => (x.value = saved.ips[i] || ''));
  save();
  toast(saved.ips.length ? 'IP-адреса сохранены' : 'Доступ открыт с любых IP');
});

/* ---------- Документация ---------- */
const phone = matchMedia('(max-width: 767px)');
const nav = $('[data-nav]');
const doc = $('[data-doc]');
let cur = DOCS.find((d) => d.id === new URLSearchParams(location.search).get('m')) || DOCS[0];
let copies = [];
const copyBtn = (text, label) => `<button type="button" class="px-ic" data-code="${copies.push(text) - 1}" aria-label="${label}" title="Скопировать">${COPY}</button>`;
const marks = (s) => esc(s).replace(/\{[^}]+\}/g, '<i>$&</i>').replace(/[&?](?!lt;|gt;)(?:amp;)?/g, '<wbr>$&');
// Примеры храним одной строкой, показываем с отступами
const pretty = (s) => {
  const v = JSON.parse(s);
  return Object.values(v).some((x) => x && typeof x === 'object') ? JSON.stringify(v, null, 2) : `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(', ')} }`;
};
const color = (s) => esc(s).replace(/("[^"]*")(\s*:)?/g, (m, str, colon) => (colon ? m : `<i>${str}</i>`));
const draw = {
  req: (b) => `<div class="ap-req">${b.label ? `<h3>${b.label}</h3>` : ''}<div class="ap-url">${b.method ? `<b class="${b.method === 'POST' ? 'is-post' : ''}">${b.method}</b>` : ''}<code>${marks(HOST + b.path)}</code>${copyBtn(HOST + b.path, 'Скопировать адрес')}</div>${b.body ? `<div class="ap-url"><b>Тело</b><code>${marks(b.body)}</code>${copyBtn(b.body, 'Скопировать тело запроса')}</div>` : ''}</div>`,
  rows: (b) => `<div><h3>${b.title}</h3><dl class="ap-rows">${b.list.map(([k, t]) => `<div><dt><code>${k}</code></dt><dd>${t}</dd></div>`).join('')}</dl></div>`,
  json: (b) => `<div><h3>${b.title}</h3>${b.list.map((x) => `<div class="ap-code">${copyBtn(pretty(x), 'Скопировать пример')}<pre tabindex="0"><code>${color(pretty(x))}</code></pre></div>`).join('')}</div>`,
  note: (b) => `<p class="ap-note">${b.html}</p>`,
};
const part = (kinds) => cur.items.filter((b) => kinds.includes(b.t)).map((b) => draw[b.t](b)).join('');
// Список по группам, раскрыта одна
const GROUPS = DOCS.reduce((g, d) => (d.group ? [...g, [d]] : (g.at(-1).push(d), g)), []);
nav.innerHTML = GROUPS.map((g, i) => `<li><button type="button" class="ap-nav__group" data-g="${i}" aria-controls="ap-g${i}">${g[0].group}${icon('chevron')}</button><ul id="ap-g${i}">${g.map((d) => `<li><a href="?m=${d.id}#docs" data-m="${d.id}">${d.title}${icon('chevron')}</a></li>`).join('')}</ul></li>`).join('');
const openGroup = (n) => $$('[data-g]', nav).forEach((b, i) => {
  b.setAttribute('aria-expanded', String(i === n));
  b.nextElementSibling.hidden = i !== n;
});
// Телефон: раздел раскрывается под своей строкой, ПК — справа от списка
const home = nav.parentElement;
function place() {
  const li = $(`[data-m="${cur.id}"]`, nav).parentElement;
  $$('.is-closed', nav).forEach((x) => x.classList.remove('is-closed'));
  (phone.matches ? li : home).append(doc);
}
function renderDoc() {
  copies = [];
  const left = part(['rows', 'note']);
  const right = part(['json']);
  doc.innerHTML = `<h2 class="lk-card__title" tabindex="-1">${cur.head || cur.title}</h2><div class="ap-reqs">${part(['req'])}</div>${left || right ? `<div class="ap-cols${left && right ? '' : ' is-one'}">${left ? `<div>${left}</div>` : ''}${right ? `<div>${right}</div>` : ''}</div>` : ''}`;
  doc.scrollTop = 0;
  $$('[data-m]').forEach((a) => (a.dataset.m === cur.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  openGroup(GROUPS.findIndex((g) => g.includes(cur)));
  place();
}
function openDoc(d) {
  cur = d;
  const q = new URLSearchParams(location.search);
  q.set('m', d.id);
  history.replaceState(null, '', `?${q}#docs`);
  renderDoc();
}
document.addEventListener('click', (e) => {
  const get = (s) => e.target.closest(s);
  if (get('[data-generate]')) (saved.key ? askNew : generate)();
  if (get('[data-eye]')) {
    shown = !shown;
    renderKey();
  }
  if (get('[data-key-copy]')) copy(saved.key, 'Ключ скопирован');
  const g = get('[data-g]');
  // Группа сразу открывает свой первый раздел
  if (g && g.getAttribute('aria-expanded') !== 'true') openDoc(GROUPS[g.dataset.g][0]);
  const m = get('[data-m]');
  if (m && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    if (phone.matches && m.dataset.m === cur.id) m.parentElement.classList.toggle('is-closed');
    else openDoc(DOCS.find((d) => d.id === m.dataset.m));
    if (phone.matches && m.getBoundingClientRect().top < 0) m.scrollIntoView();
  }
  const c = get('[data-code]');
  if (c) copy(copies[c.dataset.code], 'Скопировано');
  if (e.target === dialog || get('[data-dialog] [data-close]')) dialog.close();
});

initTabs('main');
hydrateIcons();
renderKey();
renderDoc();
phone.addEventListener('change', place);
