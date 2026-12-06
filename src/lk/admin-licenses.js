import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';
import { LICENSES, REQUESTS, BOXES } from './admin-licenses-data.js';

/* ---------- Лицензии ProxyFarm: лицензии, заявки (покупки и демо), коробки ----------
   Адреса: #licenses, #licenses/requests, #licenses/boxes, #licenses/new, #licenses/id/14, #licenses/box/<отпечаток> */
let licenses = [...LICENSES];
const requests = REQUESTS.map((r) => ({ ...r }));

const FEATURES = [['socks', 'SOCKS/HTTP'], ['vless', 'VLESS'], ['outline', 'Outline']];
const MODES = { buy: 'Покупка', demo: 'Демо', renew: 'Продление' };
const STATUSES = { pay: 'Ожидает оплаты', ready: 'Готово к установке', issued: 'Ключ выдан' };
const STATES = { active: 'Активна', expiring: 'Истекает', expired: 'Просрочена', draft: 'Черновик', revoked: 'Отозвана' };
// плитки-счётчики: действующие включают истекающие, как в старой админке
const COUNTS = [
  ['active', 'Активные', ['active', 'expiring']],
  ['expiring', 'Истекают ≤ 30 дн', ['expiring']],
  ['expired', 'Просрочены', ['expired']],
  ['draft', 'Черновики', ['draft']],
  ['revoked', 'Отозваны', ['revoked']],
];
// короткие названия для фильтра в карточке списка
const CHIPS = { active: 'Активные', expiring: 'Истекают', expired: 'Просрочены', draft: 'Черновики', revoked: 'Отозваны' };
const PAGE = 15;

const COPY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const short = (fp) => (fp ? `${esc(fp.slice(0, 12))}…` : '—');
const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysLeft = (until) => Math.round((new Date(`${until}T00:00`) - day(new Date())) / 864e5);
const ruDate = (iso) => (iso ? iso.split('-').reverse().join('.') : 'бессрочно');
const stateOf = (l) => {
  if (l.state !== 'signed') return l.state;
  if (!l.until) return 'active';
  const left = daysLeft(l.until);
  return left < 0 ? 'expired' : left <= 30 ? 'expiring' : 'active';
};
const badge = (l) => {
  const s = stateOf(l);
  return `<span class="lic-st is-${s}">${STATES[s]}${s === 'expiring' ? ` · ${daysLeft(l.until)} дн` : ''}</span>`;
};
// длинный адрес переносим перед @
const mail = (s) => (s ? `<span>${esc(s).replace('@', '<wbr>@')}</span>` : '');
const funcs = (l) => (l.features.length ? l.features.join(', ') : 'все');
const byId = (id) => licenses.find((l) => l.id === Number(id));
// лицензия коробки — самая свежая на этот отпечаток
const licenseOf = (fp) => licenses.filter((l) => l.fp === fp && l.state !== 'revoked').sort((a, b) => b.id - a.id)[0];
const cell = (label, html, cls = '') => `<span class="lic-cell${cls}" data-l="${label}">${html}</span>`;
const cols = (...names) => `<div class="lic-cols" aria-hidden="true">${names.map((n) => `<span>${n}</span>`).join('')}</div>`;
const GO = `<span class="lic-go" aria-hidden="true">${icon('chevron')}</span>`;
const search = (value, hint) => `<label class="px-search"><span>${icon('search')}</span><input class="input" type="search" value="${esc(value)}" placeholder="${hint}" aria-label="${hint}" data-q /></label>`;
const select = (kind, text) => `<button type="button" class="op-select" data-filter="${kind}" aria-haspopup="dialog"><span>${text}</span>${icon('chevron')}</button>`;
const chip = (on, attr, name, n) => `<button type="button" class="ba-chip" aria-pressed="${on}" ${attr}>${name}<b>${n}</b></button>`;
const empty = (text) => `<li class="lic-empty">${text}</li>`;

export function mountLicenses(root) {
  const pageSize = createPageSize(root, 'license-requests', () => { view.req.shown = pageSize.value; reqList(); });
  const view = { lic: { q: '', state: '' }, req: { q: '', mode: '', status: '', shown: pageSize.value }, box: { q: '' } };
  let preset = null; // что подставить в форму выпуска: из заявки или коробки
  root.innerHTML = `<div class="lic" data-view></div><dialog class="ba-dialog px-dialog sv-dialog" data-dialog aria-labelledby="lic-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const box = $('[data-view]');
  const dialog = $('[data-dialog]');

  /* --- вкладки и списки --- */
  // верх как в «Серверах»: табы слева, главное действие справа
  const tabs = (on) => `<div class="sv-top"><div class="sv-kinds" role="group" aria-label="Разделы лицензий">${[['', 'Лицензии', licenses.length], ['requests', 'Покупки и демо', requests.length], ['boxes', 'Коробки', BOXES.length]]
    .map(([k, name, n]) => chip(k === on, `data-tab="${k}"`, name, n)).join('')}</div><div class="sv-add"><a class="btn btn--primary" href="#licenses/new" data-new>+ Выпустить лицензию</a></div></div>`;
  const total = (group) => licenses.filter((l) => group.includes(stateOf(l))).length;
  const pick = '<button type="button" class="op-select lic-pick" data-states-pick aria-haspopup="dialog"><span></span></button>';
  // [ключ, название, число] для текущей вкладки
  const stateOptions = (tab) => tab === 'requests'
    ? [['', 'Все', requests.length], ...Object.entries(STATUSES).map(([k, name]) => [k, name, requests.filter((r) => r.status === k).length])]
    : [['', 'Все', licenses.length], ...COUNTS.map(([k, , g]) => [k, CHIPS[k], total(g)])];
  function fillPick(tab, current) {
    const [, name, n] = stateOptions(tab).find(([k]) => k === current);
    $('[data-states-pick] span').innerHTML = `${tab === 'requests' ? 'Статус' : 'Состояние'}: <strong>${name}</strong> <b>${n}</b>`;
    $('[data-states-pick]').insertAdjacentHTML('beforeend', $('[data-states-pick] svg') ? '' : icon('chevron'));
  }
  const panel = (bar, names, extra = '', layout = '') => `<section class="lk-card sv-card lic-card"><div class="sv-bar">${bar}</div><div class="lic-tbl${layout ? ` lic-tbl--${layout}` : ''}">${cols(...names)}<ul class="lic-list" data-rows></ul></div>${extra}</section>`;

  function licList() {
    const { q, state } = view.lic;
    const group = COUNTS.find(([k]) => k === state)?.[2];
    const found = licenses.filter((l) => (!group || group.includes(stateOf(l))) && `${l.id} ${l.email} ${l.name} ${l.fp}`.toLowerCase().includes(q)).sort((a, b) => b.id - a.id);
    $('[data-sum]').innerHTML = COUNTS.map(([k, name, g]) => `<div class="${k === 'expired' && total(g) ? 'is-bad' : ''}"><dt>${name}</dt><dd>${total(g)}</dd></div>`).join('');
    fillPick('', state);
    $('[data-states]').innerHTML = chip(!state, 'data-count=""', 'Все', licenses.length) + COUNTS.map(([k, , g]) => chip(state === k, `data-count="${k}"`, CHIPS[k], total(g))).join('');
    $('[data-rows]').innerHTML = found.map((l) => `<li><a class="lic-row lic-row--lic" href="#licenses/id/${l.id}" aria-label="Открыть лицензию ${l.id}: ${esc(l.email)}">
      ${cell('ID', `<b>№${l.id}</b>`)}${cell('Клиент', esc(l.email), ' is-wide')}${cell('Отпечаток', `<code>${short(l.fp)}</code>`)}${cell('Seats', l.seats || '∞')}${cell('Функции', funcs(l))}${cell('Истекает', ruDate(l.until))}${cell('Статус', badge(l) + GO, ' lic-cell--state')}
    </a></li>`).join('') || empty('Лицензии не найдены');
  }

  function reqList() {
    const { q, mode, status, shown } = view.req;
    fillPick('requests', status);
    $('[data-states]').innerHTML = [['', 'Все'], ...Object.entries(STATUSES)].map(([k, name]) => chip(status === k, `data-status="${k}"`, name, requests.filter((r) => !k || r.status === k).length)).join('');
    const found = requests.filter((r) => (!mode || r.mode === mode) && (!status || r.status === status) && `${r.id} ${r.order} ${r.email}`.toLowerCase().includes(q));
    const draftOf = (r) => licenses.find((l) => l.request === r.id && l.state === 'draft');
    const key = (r) => draftOf(r) ? `<a class="lic-link" href="#licenses/id/${draftOf(r).id}">Черновик №${draftOf(r).id}</a>`
      : r.status === 'issued' ? `<a class="lic-link" href="#licenses/id/${r.license}">Лицензия №${r.license}</a>`
      : r.status === 'ready' ? `<button type="button" class="btn lk-btn2 lic-issue" data-issue="${r.id}" aria-label="Выпустить лицензию по заявке ${r.id}">Выпустить</button>`
      : '<span class="lic-muted">После оплаты</span>';
    $('[data-rows]').innerHTML = found.slice(0, shown).map((r) => `<li><div class="lic-row lic-row--req">
      ${cell('Заявка', `<b>#${r.id}</b>${r.order ? `<small>заказ #${r.order}</small>` : ''}`)}${cell('Клиент', esc(r.email), ' is-wide')}${cell('Режим', `${MODES[r.mode]}${r.mode === 'renew' ? ` №${r.license}` : ''}`)}${cell('Модемы / дни', `${r.modems} / ${r.days}`)}${cell('Статус', `<span class="lic-st is-${r.status}">${STATUSES[r.status]}</span>`)}${cell('Ключ', key(r))}
    </div></li>`).join('') || empty('Заявки не найдены');
    const rest = found.length - shown;
    $('[data-more]').innerHTML = rest > 0 ? `<button type="button" class="btn lk-btn2" data-show>Показать ещё ${Math.min(rest, pageSize.value)}</button>` : '';
  }

  function boxList() {
    const found = BOXES.filter((b) => `${b.fp} ${b.host} ${b.email} ${b.lan}`.toLowerCase().includes(view.box.q));
    $('[data-rows]').innerHTML = found.map((b) => {
      const l = licenseOf(b.fp);
      return `<li><a class="lic-row lic-row--box${b.off ? ' is-off' : ''}" href="#licenses/box/${b.fp}" aria-label="Открыть коробку ${b.host}">
      ${cell('Отпечаток', `<code>${short(b.fp)}</code>`)}${cell('Hostname', b.host)}${cell('Клиент', esc(b.email) || '—', ' is-wide')}${cell('Версия', b.version)}${cell('LAN IP', b.lan)}${cell('Устройства', `<span>${b.devices}${b.p ? ` <small>(p: ${b.p})</small>` : ''}</span>`)}${cell('Лицензия', l ? `<span class="lic-pair">№${l.id} ${badge(l)}</span>` : '<span class="lic-muted">нет</span>')}${cell('Последний контакт', `${b.seen}${b.off ? '<small>не следим</small>' : ''}`)}${GO}
    </a></li>`;
    }).join('') || empty('Коробки не найдены');
  }

  const LIST = {
    '': () => `${tabs('')}<dl class="sv-sum lic-sum" data-sum></dl>
      ${panel(`<div class="sv-chips" role="group" aria-label="Состояние" data-states></div>${pick}${search(view.lic.q, 'ID, клиент или отпечаток')}`, ['ID', 'Клиент', 'Отпечаток', 'Seats', 'Функции', 'Истекает', 'Статус'], '', 'licenses')}`,
    requests: () => `${tabs('requests')}${panel(`<div class="sv-chips" role="group" aria-label="Статус заявки" data-states></div>${pick}<div class="lic-find">${select('mode', MODES[view.req.mode] || 'Все режимы')}${search(view.req.q, 'Заявка, заказ или клиент')}</div>`, ['Заявка', 'Клиент', 'Режим', 'Модемы / дни', 'Статус', 'Ключ'], '<div class="lic-more ba-pager" data-more></div>')}`,
    boxes: () => `${tabs('boxes')}${panel(`<h2 class="lic-h">Регистрации коробок</h2>${search(view.box.q, 'Отпечаток, hostname, клиент или IP')}`, ['Отпечаток', 'Hostname', 'Клиент', 'Версия', 'LAN IP', 'Устройства', 'Лицензия', 'Последний контакт', ''])}`,
  };
  const FILL = { '': licList, requests: reqList, boxes: boxList };

  /* --- выпуск --- */
  const back = (href, text) => `<a class="sf-back" href="${href}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>${text}</a>`;
  const field = (name, label, value, hint, extra = '') => `<label class="op-field"><span>${label}</span><input class="input" name="${name}" value="${esc(value)}" placeholder="${hint}" autocomplete="off" spellcheck="false"${extra} /></label>`;
  const stepper = (name, label, value, step, note) => `<div class="op-field"><label for="lic-${name}">${label}</label><div class="lic-step"><button type="button" data-step="-${step}" aria-label="Меньше: ${label}">−</button><input class="input" id="lic-${name}" name="${name}" value="${value}" inputmode="numeric" maxlength="5" autocomplete="off" aria-describedby="lic-${name}-note" /><button type="button" data-step="${step}" aria-label="Больше: ${label}">+</button></div><small id="lic-${name}-note">${note}</small></div>`;
  function formView() {
    const p = preset || {};
    return `${back('#licenses', 'Назад к лицензиям')}<form class="lk-card sf-card lic-form" data-issue-form novalidate>
      <h2 class="lk-card__title">Параметры лицензии</h2>
      ${p.request ? `<p class="lic-from">По заявке #${p.request}</p>` : ''}
      <div class="lic-grid">
        ${field('email', 'Email клиента (аккаунт на сайте)', p.email || '', 'client@example.com', ' type="email" maxlength="120"')}
        ${field('name', 'Имя клиента для лицензии', '', 'По умолчанию — email', ' maxlength="120"')}
        <div class="is-full">${field('fp', 'Отпечаток устройства (из вкладки Help коробки)', p.fp || '', 'Пусто — лицензия без привязки к железу', ' maxlength="128"')}<p class="lic-hint" data-fp-hint aria-live="polite"></p></div>
        ${stepper('seats', 'Seats (макс. модемов)', p.seats ?? 10, 1, 'Минимум 10, 0 — безлимит. Значения 1–9 запрещены.')}
        ${stepper('days', 'Срок (дней)', p.days ?? 365, 1, '0 — бессрочно.')}
        <fieldset class="ba-set cn-props is-full"><legend>Функции (ничего не выбрано — разрешены все)</legend><div class="px-opts lic-feats">${FEATURES.map(([k, name]) => `<label class="ba-method"><input type="checkbox" name="f" value="${k}" /><span>${name}${icon('checkCircle')}</span></label>`).join('')}</div></fieldset>
        <div class="is-full">${field('note', 'Заметка', '', 'Необязательно', ' maxlength="200"')}</div>
      </div>
      <p class="op-error" role="alert" data-error></p>
      <div class="lic-actions"><button type="submit" class="btn btn--primary" value="auto">Выпустить автоматически</button><button type="submit" class="btn lk-btn2" value="draft">Создать черновик</button></div>
      <p class="lic-note"><b>Автоматически</b> — сайт сам подпишет лицензию через локальный подписант, нужен отпечаток.<br /><b>Черновик</b> — для офлайн-подписи: в карточке будут параметры для <code>pfadmin license issue</code> и поле для токена PFLIC.</p>
    </form>`;
  }
  function fpHint() {
    const input = box.querySelector('[name="fp"]');
    if (!input) return;
    const l = input.value.trim() && licenseOf(input.value.trim().toLowerCase());
    box.querySelector('[data-fp-hint]').textContent = l && ['active', 'expiring'].includes(stateOf(l)) ? `На этом устройстве уже действует лицензия №${l.id} до ${ruDate(l.until)}` : '';
  }

  /* --- карточки --- */
  const LONG = ['Клиент', 'Имя в лицензии', 'Отпечаток', 'LAN IP', 'Последний контакт', 'Коробка'];
  const fact = (label, value, cls = '') => `<div class="lic-fact${cls}${LONG.includes(label) ? ' is-long' : ''}"><dt>${label}</dt><dd>${value}</dd></div>`;
  const copyBtn = (text, label) => `<button type="button" class="sv-act" data-copy="${esc(text)}" title="${label}" aria-label="${label}">${COPY}</button>`;
  const params = (l) => [['Клиент', l.name], ['Отпечаток', l.fp || 'без привязки'], ['Seats', l.seats], ['Срок, дней', l.days], ['Функции', funcs(l)]];
  function licView(l) {
    const s = stateOf(l);
    const boxOf = BOXES.find((b) => b.fp === l.fp);
    return `${back('#licenses', 'Назад к лицензиям')}<section class="lk-card sf-card lic-form">
      <div class="lic-title"><h2 class="lk-card__title">Лицензия</h2>${badge(l)}</div>
      <dl class="lic-facts">
        ${fact('Клиент', mail(l.email))}
        ${l.name !== l.email ? fact('Имя в лицензии', esc(l.name)) : ''}
        ${fact('Отпечаток', l.fp ? `<code>${short(l.fp)}</code>${copyBtn(l.fp, 'Скопировать отпечаток')}` : 'Без привязки к железу')}
        ${fact('Seats', l.seats || 'Безлимит')}
        ${fact('Функции', funcs(l))}
        ${fact('Действует до', s === 'draft' ? `${l.days ? `${l.days} дн после подписи` : 'бессрочно'}` : ruDate(l.until))}
        ${boxOf ? fact('Коробка', `<a class="lic-link" href="#licenses/box/${boxOf.fp}">${boxOf.host}</a>`) : ''}
        ${l.note ? fact('Заметка', esc(l.note), ' is-wide') : ''}
      </dl>
      ${s === 'draft' ? `<form class="lic-sign" data-sign="${l.id}" novalidate>
        <h3>Офлайн-подпись</h3>
        <p>Запустите <code>pfadmin license issue</code> с этими параметрами на машине-подписанте (приватный ключ офлайн), затем вставьте полученный токен.</p>
        <div class="lic-params"><code>${params(l).map(([k, v]) => `${k}: ${esc(v)}`).join('\n')}</code>${copyBtn(params(l).map(([k, v]) => `${k}: ${v}`).join('\n'), 'Скопировать параметры')}</div>
        <label class="op-field"><span>Токен PFLIC</span><textarea class="input" name="token" rows="3" placeholder="PFLIC…" spellcheck="false"></textarea></label>
        <p class="op-error" role="alert" data-error></p>
        <div class="lic-actions"><button type="submit" class="btn btn--primary">Сохранить токен</button><button type="button" class="btn lk-btn2" data-revoke="${l.id}">Удалить черновик</button></div>
      </form>` : s === 'revoked' ? '' : `<div class="lic-actions"><button type="button" class="btn btn--primary" data-renew="${l.id}">Выпустить новую на это устройство</button><button type="button" class="btn lk-btn2 lic-danger" data-revoke="${l.id}">Отозвать</button></div>`}
    </section>`;
  }
  function boxView(b) {
    const own = licenses.filter((l) => l.fp === b.fp).sort((a, c) => c.id - a.id);
    return `${back('#licenses/boxes', 'Назад к коробкам')}<section class="lk-card sf-card lic-form">
      <div class="lic-title"><h2 class="lk-card__title">Коробка</h2>${b.off ? '<span class="lic-st is-draft">Не следим</span>' : ''}</div>
      <dl class="lic-facts">
        ${fact('Клиент', mail(b.email) || '—')}
        ${fact('Отпечаток', `<code>${short(b.fp)}</code>${copyBtn(b.fp, 'Скопировать отпечаток')}`)}
        ${fact('LAN IP', `${b.lan}${copyBtn(b.lan, 'Скопировать LAN IP')}`)}
        ${fact('Версия', b.version)}
        ${fact('Устройства', `${b.devices}${b.p ? ` <small>p: ${b.p}</small>` : ''}`)}
        ${fact('Последний контакт', b.seen)}
      </dl>
      <div class="lic-own"><h3>Лицензии этой коробки</h3>
        ${own.length ? `<ul>${own.map((l) => `<li><a href="#licenses/id/${l.id}"><b>№${l.id}</b><span>до ${ruDate(l.until)}</span>${badge(l)}${GO}</a></li>`).join('')}</ul>` : '<p class="lic-muted">Лицензий пока нет</p>'}
      </div>
      <div class="lic-actions"><button type="button" class="btn btn--primary" data-box-issue="${b.fp}">Выпустить лицензию</button></div>
    </section>`;
  }

  function route() {
    const [, page = '', id] = location.hash.split('/');
    const title = (t) => (document.querySelector('[data-admin-title]').textContent = t);
    title('Лицензии');
    if (page === 'new') {
      title('Выпуск лицензии');
      box.innerHTML = formView();
      preset = preset && { ...preset }; // повторный заход по адресу сохраняет подстановку
      return fpHint();
    }
    preset = null;
    if (page === 'id' && byId(id)) {
      title(`Лицензия №${id}`);
      return void (box.innerHTML = licView(byId(id)));
    }
    const found = page === 'box' && BOXES.find((b) => b.fp === id);
    if (found) {
      title(found.host);
      return void (box.innerHTML = boxView(found));
    }
    const tab = page in LIST ? page : '';
    box.innerHTML = LIST[tab]();
    FILL[tab]();
  }
  const issue = (data) => { preset = data; location.hash = '#licenses/new'; };

  /* --- действия --- */
  function submitIssue(form, mode) {
    const f = form.elements;
    const email = f.email.value.trim();
    const fp = f.fp.value.trim().toLowerCase();
    const seats = f.seats.value.trim();
    const days = f.days.value.trim();
    const bad = [
      [f.email, !email ? 'Укажите email клиента' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Email указан с ошибкой' : ''],
      [f.fp, fp && !/^[0-9a-f]{10,128}$/.test(fp) ? 'Отпечаток — не меньше 10 знаков 0–9 и a–f' : !fp && mode === 'auto' ? 'Для автоматического выпуска нужен отпечаток. Без него — только черновик' : ''],
      [f.seats, !/^\d+$/.test(seats) || (Number(seats) > 0 && Number(seats) < 10) ? 'Seats: 10 и больше либо 0 — безлимит' : ''],
      [f.days, !/^\d+$/.test(days) || Number(days) > 36500 ? 'Срок: целое число дней, 0 — бессрочно' : ''],
    ];
    bad.forEach(([i, text]) => i.setAttribute('aria-invalid', !!text));
    const first = bad.find(([, text]) => text);
    form.querySelector('[data-error]').textContent = first?.[1] || '';
    if (first) return first[0].focus();
    const id = Math.max(0, ...licenses.map((l) => l.id)) + 1;
    const license = {
      id, email, name: f.name.value.trim() || email, fp, seats: Number(seats), days: Number(days), note: f.note.value.trim(),
      features: [...form.querySelectorAll('[name="f"]:checked')].map((i) => i.value),
      until: null, state: mode === 'auto' ? 'signed' : 'draft',
      request: preset?.email === email ? preset.request : undefined, // другой клиент — заявку не закрываем
    };
    if (mode === 'auto') activate(license);
    licenses.push(license);
    location.hash = `#licenses/id/${id}`;
    toast(mode === 'auto' ? `Лицензия №${id} выпущена` : `Черновик №${id} создан`);
  }
  // подписанная лицензия: считаем срок и закрываем заявку, из которой она выпущена
  function activate(l) {
    l.state = 'signed';
    if (l.days) {
      const d = day(new Date());
      d.setDate(d.getDate() + l.days);
      l.until = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    const r = requests.find((x) => x.id === l.request);
    if (r) Object.assign(r, { status: 'issued', license: l.id });
  }

  function openRevoke(l) {
    const draft = l.state === 'draft';
    dialog.innerHTML = `<form class="px-form" data-confirm="${l.id}"><header class="ba-form__head"><div><h2 class="lk-card__title" id="lic-d-title">${draft ? 'Удалить черновик?' : 'Отозвать лицензию?'}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
      <p class="sv-warn">${draft ? `Черновик №${l.id} для ${esc(l.email)} будет удалён.` : `Лицензия №${l.id} клиента ${esc(l.email)} перестанет действовать. Вернуть её будет нельзя, только выпустить новую.`}</p>
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close autofocus>Отмена</button><button type="submit" class="btn btn--primary sv-danger">${draft ? 'Удалить' : 'Отозвать'}</button></footer></form>`;
    dialog.showModal();
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('Скопировано');
    } catch {
      toast('Не удалось скопировать: выделите текст вручную', 'error');
    }
  }

  root.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.matches('[data-issue-form]')) return submitIssue(form, e.submitter?.value || 'auto');
    if (form.dataset.sign) {
      const token = form.elements.token;
      const ok = /^PFLIC\S{8,}$/.test(token.value.trim());
      token.setAttribute('aria-invalid', !ok);
      form.querySelector('[data-error]').textContent = ok ? '' : 'Вставьте токен целиком: он начинается с PFLIC';
      if (!ok) return token.focus();
      activate(byId(form.dataset.sign));
      route();
      return toast('Токен сохранён, лицензия активна');
    }
    const l = byId(form.dataset.confirm);
    dialog.close();
    if (l.state === 'draft') {
      licenses = licenses.filter((x) => x !== l);
      location.hash = '#licenses';
      return toast('Черновик удалён');
    }
    l.state = 'revoked';
    route();
    toast(`Лицензия №${l.id} отозвана`);
  });

  root.addEventListener('input', (e) => {
    if (e.target.matches('[data-q]')) {
      const tab = location.hash.split('/')[1] || '';
      const v = view[{ requests: 'req', boxes: 'box' }[tab] || 'lic'];
      v.q = e.target.value.trim().toLowerCase();
      if ('shown' in v) v.shown = pageSize.value;
      return FILL[tab]();
    }
    if (e.target.type === 'checkbox') return;
    e.target.removeAttribute('aria-invalid');
    const error = e.target.closest('form')?.querySelector('[data-error]');
    if (error) error.textContent = '';
    if (e.target.name === 'fp') fpHint();
  });

  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (e.target === dialog || get('[data-close]')) return dialog.close();
    if (get('[data-new]')) preset = null;
    const tab = get('[data-tab]')?.dataset.tab;
    if (tab !== undefined) {
      history.pushState(null, '', `#licenses${tab ? `/${tab}` : ''}`); // без прыжка наверх при переключении
      route();
      return $(`[data-tab="${tab}"]`).focus({ preventScroll: true });
    }
    const count = get('[data-count]')?.dataset.count;
    if (count !== undefined) {
      view.lic.state = count;
      licList();
      return $(`[data-count="${count}"]`).focus({ preventScroll: true });
    }
    const status = get('[data-status]')?.dataset.status;
    if (status !== undefined) {
      Object.assign(view.req, { status, shown: pageSize.value });
      reqList();
      return $(`[data-status="${status}"]`).focus({ preventScroll: true });
    }
    const states = get('[data-states-pick]');
    if (states) {
      const tab = location.hash.split('/')[1] === 'requests' ? 'requests' : '';
      const v = tab ? view.req : view.lic;
      const key = tab ? 'status' : 'state';
      const options = stateOptions(tab).map(([k, name, n]) => [k, `${name} · ${n}`]);
      return openMenu(states, tab ? 'Статус' : 'Состояние', options.map(([, t]) => t), options.find(([k]) => k === v[key])[1], (t) => {
        v[key] = options.find(([, x]) => x === t)[0];
        if (tab) v.shown = pageSize.value;
        FILL[tab]();
      }, { fit: true });
    }
    const filter = get('[data-filter]');
    if (filter) {
      const all = 'Все режимы';
      return openMenu(filter, 'Режим', [all, ...Object.values(MODES)], MODES[view.req.mode] || all, (v) => {
        view.req.mode = Object.keys(MODES).find((k) => MODES[k] === v) || '';
        view.req.shown = pageSize.value;
        filter.querySelector('span').textContent = v;
        reqList();
      }, { fit: true });
    }
    if (get('[data-show]')) { view.req.shown += pageSize.value; return reqList(); }
    const req = get('[data-issue]');
    if (req) {
      const r = requests.find((x) => x.id === Number(req.dataset.issue));
      return issue({ request: r.id, email: r.email, seats: r.modems, days: r.days });
    }
    const step = get('[data-step]');
    if (step) {
      const input = step.parentElement.querySelector('input');
      const d = Number(step.dataset.step);
      let v = Math.max(0, (parseInt(input.value, 10) || 0) + d);
      if (input.name === 'seats' && v > 0 && v < 10) v = d > 0 ? 10 : 0; // 1–9 запрещены
      input.value = v;
      return input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (get('[data-copy]')) return copy(get('[data-copy]').dataset.copy);
    if (get('[data-revoke]')) return openRevoke(byId(get('[data-revoke]').dataset.revoke));
    if (get('[data-renew]')) {
      const l = byId(get('[data-renew]').dataset.renew);
      return issue({ email: l.email, fp: l.fp, seats: l.seats });
    }
    if (get('[data-box-issue]')) {
      const b = BOXES.find((x) => x.fp === get('[data-box-issue]').dataset.boxIssue);
      return issue({ email: b.email, fp: b.fp, seats: licenseOf(b.fp)?.seats });
    }
  });
  addEventListener('popstate', () => !root.hidden && location.hash.startsWith('#licenses') && route());
  return route;
}
