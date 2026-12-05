/* Страница сервера: создание и правка. Поля те же, что в старой админке, собраны в блоки */
const OPERATORS = ['Мегафон', 'Билайн', 'Vodafone', 'МТС', 'Yota', 'Lifecell', 'Теле2', 'Ростелеком', 'Moldtelecom', 'Теле2 Эстония', 'Wifire', 'Киевстар', 'Bharti Airtel', 'Jio', 'Таттелеком', 'A1', 'Кселл', 'Verizon', 'Билайн Казахстан', 'IDC', 'ATT', 'Play', 'Теле2 / Altel', 'НУР Телеком', 'Megacom', 'T-Mobile Польша', 'Vodafone Испания', 'Orange Молдова', 'Wind Tre', 'Moldcell', 'Yoigo', 'Life', 'МТС_BY', 'Orange Espagne', 'Vodafone Италия', 'Plus', 'MSTN CJSC (статический ip)', 'Three_Ireland', 'Билайн Резидентский', 'Тинькофф', 'A1 Словения', 'Теле2 Латвия', 'O!', 'o2', 'Vodafone Netherlands', 'Magticom', 'Tele2 Eesti AS', 'Elisa Eesti AS', 'Orange S.A.', 'Telia Finland Oyj', 'Wind TRE S.p.A.', 'Tele2 Sverige AB', 'Hutchison 3G Ltd', 'T-Mobile USA', 'Silknet'];
// Города — как в старой админке, у всех операторов одинаковые
const CITIES = ['Таллин', 'Мадрид', 'Хельсинки', 'Милан', 'Рига', 'Лондон', 'Лос-Анджелес'];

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

  root.innerHTML = `<form class="sf" novalidate>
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
    ${isMobile ? block('Мобильные IP', `<p class="sf-hint">Добавьте нужных операторов и выберите каждому город.</p>
      <div class="sf-pick"><input class="input" type="search" placeholder="Найти и добавить оператора" aria-label="Найти и добавить оператора" autocomplete="off" role="combobox" aria-controls="sf-op-list" aria-expanded="false" data-op-search /><ul class="sf-pick__list" id="sf-op-list" role="listbox" hidden></ul></div>
      <ul class="sf-chosen" data-chosen></ul><p class="sf-none" data-none>Операторы пока не добавлены</p>`) : ''}
    ${block('Свойства', `<div class="sf-props">${check('hidden', 'Скрытый сервер')}${check('adminOnly', 'Прокси для админов')}</div>`)}
    <footer class="sf-foot"><a class="btn lk-btn2" href="#servers">Отмена</a><button type="submit" class="btn btn--primary">${server ? 'Сохранить' : 'Добавить сервер'}</button></footer>
  </form>`;
  const form = root.querySelector('form');
  const $$ = (s) => [...form.querySelectorAll(s)];

  // Операторы: выбранные — строками с городами-кнопками, остальные добавляются через поиск
  const chosen = { ...cities };
  if (isMobile) {
    const search = form.querySelector('[data-op-search]');
    const pick = form.querySelector('.sf-pick__list');
    const box = form.querySelector('[data-chosen]');
    const X = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const drawChosen = () => {
      const names = Object.keys(chosen);
      box.innerHTML = names.map((o) => `<li class="sf-row${chosen[o] ? '' : ' is-empty'}" data-row="${esc(o)}"><b>${esc(o)}</b><div class="sf-cities" role="radiogroup" aria-label="Город для ${esc(o)}">${CITIES.map((c) => `<button type="button" class="sf-city" role="radio" aria-checked="${chosen[o] === c}" data-city="${c}">${c}</button>`).join('')}</div>${chosen[o] ? '' : '<small>Укажите город</small>'}<button type="button" class="sv-act is-del" data-remove aria-label="Убрать оператора ${esc(o)}" title="Убрать">${X}</button></li>`).join('');
      form.querySelector('[data-none]').hidden = !!names.length;
    };
    const drawPick = () => {
      const q = search.value.trim().toLowerCase();
      const list = OPERATORS.filter((o) => !(o in chosen) && o.toLowerCase().includes(q));
      pick.innerHTML = list.length ? list.map((o) => `<li role="option" tabindex="-1" data-add-op="${esc(o)}">${esc(o)}</li>`).join('') : '<li class="is-none">Ничего не нашлось</li>';
      pick.hidden = false;
      search.setAttribute('aria-expanded', 'true');
    };
    const closePick = () => {
      pick.hidden = true;
      search.setAttribute('aria-expanded', 'false');
    };
    const add = (o) => {
      chosen[o] = '';
      search.value = '';
      closePick();
      drawChosen();
      box.querySelector(`[data-row="${CSS.escape(o)}"] .sf-city`)?.focus();
    };
    search.addEventListener('focus', drawPick);
    search.addEventListener('input', drawPick);
    search.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const first = pick.querySelector('[data-add-op]');
        if (first) add(first.dataset.addOp);
      }
      if (e.key === 'Escape') closePick();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        pick.querySelector('[data-add-op]')?.focus();
      }
    });
    pick.addEventListener('keydown', (e) => {
      const li = e.target.closest('[data-add-op]');
      if (!li) return;
      if (e.key === 'Enter') (e.preventDefault(), add(li.dataset.addOp));
      if (e.key === 'ArrowDown') (e.preventDefault(), li.nextElementSibling?.focus());
      if (e.key === 'ArrowUp') (e.preventDefault(), (li.previousElementSibling || search).focus());
      if (e.key === 'Escape') (closePick(), search.focus());
    });
    pick.addEventListener('mousedown', (e) => e.preventDefault()); // клик по пункту не уводит фокус из поиска
    pick.addEventListener('click', (e) => {
      const li = e.target.closest('[data-add-op]');
      if (li) add(li.dataset.addOp);
    });
    form.querySelector('.sf-pick').addEventListener('focusout', (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) closePick();
    });
    box.addEventListener('click', (e) => {
      const row = e.target.closest('[data-row]');
      if (!row) return;
      const o = row.dataset.row;
      const city = e.target.closest('[data-city]');
      if (city) {
        chosen[o] = city.dataset.city;
        drawChosen();
        box.querySelector(`[data-row="${CSS.escape(o)}"] [data-city="${city.dataset.city}"]`).focus();
      }
      if (e.target.closest('[data-remove]')) {
        delete chosen[o];
        drawChosen();
        search.focus();
      }
    });
    drawChosen();
  }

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
    const noCity = Object.keys(chosen).filter((o) => !chosen[o]);
    const opSearch = form.querySelector('[data-op-search]');
    opSearch?.setCustomValidity(noCity.length ? `Укажите город: ${noCity.join(', ')}` : '');
    if (!form.checkValidity()) {
      $$(':is(input, textarea):invalid').forEach((x) => x.setAttribute('aria-invalid', 'true'));
      form.reportValidity();
      return;
    }
    const cfg = {};
    ['parent', 'addr2', 'localIp', 'domain', 'techIp', 'httpFrom', 'httpTo', 'socksFrom', 'socksTo', 'sshPort', 'sshUser', 'ipList', 'eliteList'].forEach((k) => (cfg[k] = el[k] ? el[k].value.trim() : v[k] || ''));
    // Пароли и сами ключи макет не хранит, только имя выбранного файла
    ['pubKey', 'privKey'].forEach((k) => (cfg[k] = el[k].files[0]?.name || (el[`${k}Del`]?.checked ? '' : v[k] || '')));
    cfg.newParent = !!el.newParent?.checked;
    cfg.adminOnly = el.adminOnly.checked;
    cfg.cities = Object.fromEntries(Object.entries(chosen).filter(([, c]) => c));
    onSave({ name: el.name.value.trim(), addr: el.addr.value.trim(), partner: el.partner.value.trim() || 0, hidden: el.hidden.checked, mobile: isMobile, cfg });
  });
  if (focus) form.elements[focus]?.focus();
}
