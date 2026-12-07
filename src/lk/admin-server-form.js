/* Страница сервера: создание и правка. Поля те же, что в старой админке, собраны в блоки */
import { mountServerOperators } from './admin-server-operators.js';
import './admin-server-editor.css';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const IP = 'inputmode="decimal" pattern="(\\d{1,3}\\.){3}\\d{1,3}" placeholder="192.0.2.10"';
const PORT = 'type="number" min="1" max="65535" inputmode="numeric"';

export function serverForm(root, { server, mobile, focus, onSave }) {
  const v = { ...server?.cfg, name: server?.name, addr: server?.addr, partner: server?.partner || '' };
  const isMobile = server ? server.mobile : mobile;
  // Демо: у существующего сервера без сохранённых настроек показываем заполненную форму, как в старой админке
  if (server && !server.cfg) {
    const base = server.addr.split('.').slice(0, 3).join('.');
    const ips = Array.from({ length: 10 }, (_, i) => `${base}.${(server.id * 3 + i) % 250 + 2}`);
    Object.assign(v, { sshPort: '22', sshUser: 'root', pubKey: 'id_rsa.pub.txt', privKey: 'id_rsa.txt' });
    if (!isMobile) Object.assign(v, { ipList: ips.join('\n'), eliteList: ips.slice(0, 6).join('\n') });
  }
  const cities = server?.cfg?.cities || {};
  const input = (name, label, attrs = '', cls = '') =>
    `<label class="sv-field ${cls}"><span>${label}</span><input class="input" name="${name}" value="${esc(v[name])}" ${attrs} /></label>`;
  const ports = (id, label) =>
    `<fieldset class="sf-ports"><legend>${label}</legend><input class="input" name="${id}From" value="${esc(v[`${id}From`])}" ${PORT} placeholder="с" aria-label="${label}, начало" /><i aria-hidden="true">—</i><input class="input" name="${id}To" value="${esc(v[`${id}To`])}" ${PORT} placeholder="по" aria-label="${label}, конец" /></fieldset>`;
  const file = (name, label) =>
    `<div class="sv-field"><span>${label}</span>${v[name] ? `<div class="sf-key"><b>Файл загружен</b><em>${esc(v[name])}</em><label class="check"><input type="checkbox" name="${name}Del" /><span>Удалить</span></label></div>` : ''}<label class="sf-file"><input type="file" name="${name}" accept=".txt" class="sr-only" /><b class="btn lk-btn2">Выбрать файл</b><em>Файл не выбран</em></label></div>`;
  const check = (name, label) => `<label class="check"><input type="checkbox" name="${name}"${(name === 'hidden' ? server?.hidden : v[name]) ? ' checked' : ''} /><span>${label}</span></label>`;
  // Список IP: считаем строки и неверные адреса прямо при вводе
  const list = (name, label) =>
    `<label class="sv-field sf-list"><span>${label}</span><textarea class="input" name="${name}" rows="8" spellcheck="false" placeholder="192.0.2.10&#10;192.0.2.11">${esc(v[name])}</textarea><small data-count="${name}"></small></label>`;
  const block = (title, body) => `<section class="lk-card sf-card"><h2 class="lk-card__title">${title}</h2>${body}</section>`;

  root.innerHTML = `<form class="sf sf--server" novalidate>
    <a class="sf-back" href="#servers"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Назад к серверам</a>
    ${isMobile ? block('Основное', `<div class="sf-grid">
      ${input('name', 'Название', 'required')}${input('partner', 'Партнёр: ID, имя или почта (пусто — свой сервер)')}
      ${input('parent', 'Parent-авторизация', '', 'sf-wide')}
      <div class="sf-wide">${check('newParent', 'Новый конфиг Parent')}</div></div>`) : block('Основное', `<div class="sf-grid">
      ${input('name', 'Название', 'required')}${input('addr', 'IP-адрес', `required ${IP}`)}
      ${input('partner', 'Партнёр: ID, имя или почта (пусто — свой сервер)', '', 'sf-wide')}</div>`)}
    ${isMobile ? block('Сеть', `<div class="sf-grid">
      ${input('addr', 'IP-адрес', `required ${IP}`)}${input('addr2', 'IP-адрес 2', IP)}
      ${input('localIp', 'Local IP', IP)}${input('domain', 'Домен', 'placeholder="srv.example.com"')}
      ${input('techIp', 'IP технического прокси', IP)}<div></div>
      ${ports('http', 'HTTP-порты')}${ports('socks', 'SOCKS-порты')}</div>`) : ''}
    ${block('Доступ по SSH', `<div class="sf-grid">
      ${input('sshPort', 'Порт SSH', `${PORT} placeholder="22"`)}${input('sshUser', 'Пользователь SSH', 'autocomplete="off"')}
      ${input('sshPass', server ? 'Пароль (оставьте пустым, если не меняете)' : 'Пароль', `type="password" autocomplete="new-password"${server ? ' placeholder="Новый пароль"' : ''}`)}${input('keyPass', 'Пароль ключа', 'type="password" autocomplete="new-password"')}
      ${file('pubKey', 'Публичный ключ (.txt)')}${file('privKey', 'Приватный ключ (.txt)')}</div>`)}
    ${isMobile ? '' : block('Списки IP', `<p class="sf-hint">По одному IP в строке. Можно вставить список целиком.</p><div class="sf-grid sf-lists">${list('ipList', 'Список IP')}${list('eliteList', 'Список элитных IP')}</div>`)}
    ${block('Мобильные IP', '<div data-server-operators></div>')}
    ${block('Свойства', `<div class="sf-props">${check('hidden', 'Скрытый сервер')}${check('adminOnly', 'Прокси для админов')}</div>`)}
    <footer class="sf-foot"><a class="btn lk-btn2" href="#servers">Отмена</a><button type="submit" class="btn btn--primary">${server ? 'Сохранить' : 'Добавить сервер'}</button></footer>
  </form>`;
  const form = root.querySelector('form');
  const $$ = (s) => [...form.querySelectorAll(s)];

  const operators = mountServerOperators(form.querySelector('[data-server-operators]'), cities, server?.cfg?.mobileIpLists);

  const IP_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  const countIps = (t) => {
    const all = t.value.split(/[\s,;]+/).filter(Boolean);
    const bad = all.filter((x) => !IP_RE.test(x) || x.split('.').some((n) => +n > 255));
    const out = form.querySelector(`[data-count="${t.name}"]`);
    out.textContent = all.length ? `IP: ${all.length}${bad.length ? ` · с ошибкой: ${bad.length} (${bad.slice(0, 3).join(', ')}${bad.length > 3 ? '…' : ''})` : ''}` : 'Пока пусто';
    out.classList.toggle('is-bad', !!bad.length);
    t.setCustomValidity(bad.length ? 'В списке есть неверные IP' : '');
  };
  $$('.sf-list textarea').forEach((t) => {
    countIps(t);
    t.addEventListener('input', () => countIps(t));
  });
  form.addEventListener('change', (e) => {
    if (e.target.type === 'file') e.target.parentElement.querySelector('em').textContent = e.target.files[0]?.name || 'Файл не выбран';
  });
  form.addEventListener('input', (e) => {
    e.target.setCustomValidity?.('');
    e.target.removeAttribute('aria-invalid');
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const el = form.elements;
    ['http', 'socks'].filter((id) => el[`${id}From`]).forEach((id) => {
      const [a, b] = [el[`${id}From`], el[`${id}To`]];
      b.setCustomValidity(a.value && b.value && +b.value < +a.value ? 'Конец диапазона меньше начала' : '');
    });
    if (!form.checkValidity()) {
      $$(':is(input, textarea, select):invalid').forEach((x) => x.setAttribute('aria-invalid', 'true'));
      form.reportValidity();
      return;
    }
    const cfg = {};
    ['parent', 'addr2', 'localIp', 'domain', 'techIp', 'httpFrom', 'httpTo', 'socksFrom', 'socksTo', 'sshPort', 'sshUser', 'ipList', 'eliteList'].forEach((k) => (cfg[k] = el[k] ? el[k].value.trim() : v[k] || ''));
    // Пароли и сами ключи макет не хранит, только имя выбранного файла
    ['pubKey', 'privKey'].forEach((k) => (cfg[k] = el[k].files[0]?.name || (el[`${k}Del`]?.checked ? '' : v[k] || '')));
    cfg.newParent = !!el.newParent?.checked;
    cfg.adminOnly = el.adminOnly.checked;
    cfg.cities = operators.value();
    cfg.mobileIpLists = operators.ipLists();
    onSave({ name: el.name.value.trim(), addr: el.addr.value.trim(), partner: el.partner.value.trim() || 0, hidden: el.hidden.checked, mobile: isMobile, cfg });
  });
  if (focus === 'mobile-ips') {
    requestAnimationFrame(() => {
      form.querySelector('[data-server-operators]').closest('section').scrollIntoView({block:'start',behavior:'instant'});
    });
  } else if (focus) form.elements[focus]?.focus();
}
