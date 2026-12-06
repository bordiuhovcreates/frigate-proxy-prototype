import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';

/* ---------- Служебные IP: адреса, которые попадают в allow / deny конфигов 3proxy ---------- */
// [ключ, пояснение в выборе набора]
const SETS = [
  ['web', 'только веб-сервер (обычные конфиги клиентов)'],
  ['all', 'служебные машины (базовый набор)'],
  ['mobile', 'дополнительно в мобильных конфигах'],
  ['tech', 'дополнительно в технических конфигах'],
  ['local', 'локальные адреса самого сервера'],
];
const OPTIONS = SETS.map(([k, text]) => `${k} — ${text}`);
// что уходит в конфиги: [наборы, где используется]
const OUTPUT = [
  [['web'], 'Обычные конфиги клиентов'],
  [['all'], 'Базовый набор служебных машин'],
  [['all', 'mobile'], 'Мобильные конфиги'],
  [['all', 'tech'], 'Технические конфиги'],
  [['all', 'mobile', 'local'], 'Мобильные с локальными адресами'],
];

const OLD = '08.09.2026 11:37';
let list = [
  ['45.150.8.130', 'web', 'веб-сервер (origin) — обязателен, без него прокси не пустят сайт'],
  ['45.150.8.130', 'all', 'веб-сервер (origin)'],
  ['95.215.70.20', 'all', 'старый сервер 260 — наследие, проверить нужность'],
  ['95.215.71.191', 'all', 'NAS / ClickHouse / FalkorDB'],
  ['188.120.251.89', 'all', 'Zabbix 7 (fedorov1) — прямой доступ к TG-прокси мимо HAProxy', '08.09.2026 11:38'],
  ['10.8.0.1', 'mobile', 'VPN-адрес мобильных серверов'],
  ['176.16.10.1', 'mobile', 'VPN-адрес мобильных серверов'],
  ['212.109.194.1', 'tech', 'Zabbix 4.4'],
  ['127.0.0.1', 'local', 'localhost самого прокси-сервера'],
].map(([ip, set, note, date = OLD], i) => ({ id: i + 1, ip, set, note, date, on: true }));

const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>');
const DEL = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
const COPY = svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>');
const WARN = svg('<path d="M12 4 2.5 20h19ZM12 10v4.5M12 17.5h.01"/>');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const OCTET = '(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
const IP_RE = new RegExp(`^(${OCTET}\\.){3}${OCTET}(/(3[0-2]|[12]?\\d))?$`);
const num = (ip) => ip.split('/')[0].split('.').reduce((n, o) => n * 256 + Number(o), 0);
const byIp = (a, b) => num(a.ip) - num(b.ip);
const bySet = (a, b) => SETS.findIndex(([k]) => k === a.set) - SETS.findIndex(([k]) => k === b.set) || byIp(a, b);
const lineOf = (sets) => [...new Set(sets.flatMap((s) => list.filter((r) => r.on && r.set === s).sort(byIp).map((r) => r.ip)))];
const now = () => new Date().toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
// единственный включённый адрес веб-сервера нельзя выключить, удалить или увести в другой набор
const isLast = (r) => r.on && r.set === 'web' && list.filter((x) => x.on && x.set === 'web').length === 1;
const LOCKED = 'Это единственный адрес веб-сервера: без него прокси отключатся у всех клиентов. Сначала добавьте другой.';
const LATER = 'Уйдёт на серверы при следующей раскатке конфига';

export function mountServiceIp(root) {
  root.innerHTML = `<div class="ip-page">
      <section class="lk-card ip-info">
        <p>Эти адреса попадают в <code>allow</code> и <code>deny</code> конфигов 3proxy на всех серверах: по ним прокси пускают наш сайт, мониторинг и служебные машины.</p>
        <p>Изменения применяются <b>не мгновенно</b>, а при следующей раскатке конфига на сервер: оплата, замена локации, действия в админке.</p>
        <p class="ip-alert">${WARN}<span>Без адреса веб-сервера прокси отключатся у всех клиентов. Чтобы временно исключить адрес, выключите его, а не удаляйте.</span></p>
      </section>
      <section class="lk-card ip-card" aria-labelledby="ip-out-title">
        <h2 class="lk-card__title" id="ip-out-title">Что уйдёт в конфиги сейчас</h2>
        <ul class="ip-out" data-out></ul>
      </section>
      <section class="lk-card ip-card" aria-labelledby="ip-list-title">
        <div class="ip-head"><h2 class="lk-card__title" id="ip-list-title">Список адресов</h2><button type="button" class="btn btn--primary op-add" data-add><i class="btn-plus" aria-hidden="true"></i>Добавить адрес</button></div>
        <div class="ip-cols" aria-hidden="true"><span>Адрес</span><span>Набор</span><span>Комментарий</span><span>Изменён</span><span>Включён</span><span></span></div>
        <ul class="ip-list" data-rows></ul>
      </section>
    </div>
    <dialog class="ba-dialog px-dialog sv-dialog" data-dialog aria-labelledby="ip-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');

  const outRow = ([sets, text], i) => {
    const ips = lineOf(sets);
    const name = sets.join(' + ');
    return `<li><div class="ip-out__name"><b>${name}</b><small>${text}</small></div>
      <p class="ip-line">${ips.length ? ips.map((ip, n) => `<span>${ip}${n < ips.length - 1 ? ',' : ''}</span>`).join('<wbr>') : '<em>Пусто</em>'}</p>
      <button type="button" class="sv-act" data-copy="${i}" title="Скопировать строку" aria-label="Скопировать строку ${name}"${ips.length ? '' : ' disabled'}>${COPY}</button></li>`;
  };
  const row = (r) => {
    const lock = isLast(r) ? ` aria-disabled="true" title="${LOCKED}"` : '';
    return `<li class="ip-row${r.on ? '' : ' is-off'}" data-id="${r.id}">
      <b class="ip-addr">${esc(r.ip)}</b>
      <span class="ip-set">${r.set}</span>
      <p class="ip-note">${esc(r.note) || '—'}</p>
      <time class="ip-date"><span>Изменён </span>${r.date}</time>
      <span class="ip-state"><button type="button" class="sv-sw" role="switch" aria-checked="${r.on}" aria-label="Включён: ${esc(r.ip)}, набор ${r.set}" data-toggle${lock}></button><small>${r.on ? 'включён' : 'выключен'}</small></span>
      <span class="ip-acts"><button type="button" class="sv-act" data-edit title="Редактировать" aria-label="Редактировать: ${esc(r.ip)}, набор ${r.set}">${EDIT}</button><button type="button" class="sv-act is-del" data-del title="${isLast(r) ? LOCKED : 'Удалить'}" aria-label="Удалить: ${esc(r.ip)}, набор ${r.set}"${isLast(r) ? ' aria-disabled="true"' : ''}>${DEL}</button></span>
    </li>`;
  };

  function render() {
    list.sort(bySet);
    $('[data-out]').innerHTML = OUTPUT.map(outRow).join('');
    $('[data-rows]').innerHTML = list.map(row).join('');
  }
  const focusIn = (id, sel) => root.querySelector(`[data-id="${id}"] ${sel}`)?.focus();

  /* --- окна --- */
  const head = (title) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="ip-d-title">${title}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (ok, cls = '', auto = '') => `<footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close${auto}>Отмена</button><button type="submit" class="btn btn--primary${cls}">${ok}</button></footer>`;
  const field = (name, label, value, hint, max) => `<label class="op-field"><span>${label}</span><input class="input" name="${name}" value="${esc(value)}" placeholder="${hint}" maxlength="${max}" autocomplete="off" spellcheck="false" /></label>`;

  function openForm(r) {
    const locked = r && isLast(r);
    const set = r?.set || 'web';
    dialog.innerHTML = `<form class="px-form" data-form="${r?.id || ''}" data-set="${set}" novalidate>${head(r ? 'Редактирование адреса' : 'Новый адрес')}
      <div class="px-form__body">
        ${field('ip', 'Адрес (IPv4 или CIDR)', r?.ip, 'Например, 188.120.251.89', 18)}
        <div class="op-field"><span id="ip-set-label">Набор</span><button type="button" class="op-select" data-pick aria-haspopup="dialog" aria-describedby="ip-set-label"${locked ? ' disabled' : ''}><span class="ip-pick">${OPTIONS.find((o) => o.startsWith(`${set} `))}</span>${icon('chevron')}</button></div>
        ${field('note', 'Комментарий', r?.note, 'Например, Zabbix 7 (fedorov1)', 120)}
        <p class="ip-hint">${locked ? 'Это единственный адрес веб-сервера: набор менять нельзя, а ошибка в адресе отключит прокси у всех клиентов.' : r ? `${LATER}.` : 'Адрес с тем же набором не задвоится: существующая запись будет включена и обновлена.'}</p>
        <p class="op-error" role="alert" data-error></p>
      </div>${foot(r ? 'Сохранить' : 'Добавить')}</form>`;
    dialog.showModal();
    dialog.querySelector('input').focus();
  }
  function openDelete(r) {
    dialog.innerHTML = `<form class="px-form" data-delete="${r.id}">${head('Удалить адрес?')}<p class="sv-warn"><b>${esc(r.ip)}</b> из набора «${r.set}» пропадёт из конфигов. ${r.on ? 'Чтобы исключить адрес временно, нажмите «Отмена» и выключите его.' : 'Вернуть запись будет нельзя.'}</p>${foot('Удалить', ' sv-danger', ' autofocus')}</form>`;
    dialog.showModal();
  }

  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.dataset.delete) {
      list = list.filter((r) => r.id !== Number(form.dataset.delete));
      dialog.close();
      render();
      return toast('Адрес удалён');
    }
    const input = form.elements.ip;
    const ip = input.value.trim();
    const set = form.dataset.set;
    const old = list.find((r) => r.id === Number(form.dataset.form));
    const twin = list.find((r) => r !== old && r.ip === ip && r.set === set);
    const error = !ip ? 'Введите адрес'
      : !IP_RE.test(ip) ? 'Нужен IPv4 или CIDR, например 10.8.0.0/24'
      : ip.endsWith('/0') ? 'Маска /0 откроет доступ всему интернету'
      : old && twin ? 'Такой адрес в этом наборе уже есть' : '';
    input.setAttribute('aria-invalid', !!error);
    if (error) {
      form.querySelector('[data-error]').textContent = error;
      return input.focus();
    }
    const note = form.elements.note.value.trim();
    const target = old || twin;
    let id = target?.id;
    if (old) Object.assign(old, { ip, set, note, date: now() });
    else if (twin) Object.assign(twin, { note: note || twin.note, on: true, date: now() });
    else list.push({ id: (id = Math.max(0, ...list.map((r) => r.id)) + 1), ip, set, note, date: now(), on: true });
    dialog.close();
    render();
    root.querySelector(`[data-id="${id}"]`).scrollIntoView({ block: 'nearest' });
    toast(`${old ? 'Сохранено' : twin ? 'Запись включена и обновлена' : 'Адрес добавлен'}. ${LATER}`);
  });
  dialog.addEventListener('input', (e) => {
    e.target.removeAttribute('aria-invalid');
    const error = dialog.querySelector('[data-error]');
    if (error) error.textContent = '';
  });

  async function copy(i) {
    try {
      await navigator.clipboard.writeText(lineOf(OUTPUT[i][0]).join(','));
      toast('Строка скопирована');
    } catch {
      toast('Не удалось скопировать: выделите строку вручную', 'error');
    }
  }

  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (e.target === dialog || get('[data-close]')) return dialog.close();
    if (get('[data-add]')) return openForm();
    if (get('[data-copy]')) return copy(Number(get('[data-copy]').dataset.copy));
    const pick = get('[data-pick]');
    if (pick) {
      const form = pick.closest('form');
      return openMenu(pick, 'Набор', OPTIONS, OPTIONS.find((o) => o.startsWith(`${form.dataset.set} `)), (v) => {
        form.dataset.set = v.split(' ')[0];
        pick.querySelector('.ip-pick').textContent = v;
        const error = form.querySelector('[data-error]');
        error.textContent = '';
        form.elements.ip.removeAttribute('aria-invalid');
      }, { fit: true });
    }
    const r = get('[data-id]') && list.find((x) => x.id === Number(get('[data-id]').dataset.id));
    if (!r) return;
    if (get('[data-edit]')) return openForm(r);
    if ((get('[data-del]') || get('[data-toggle]')) && isLast(r)) return toast(LOCKED, 'warn');
    if (get('[data-del]')) return openDelete(r);
    if (get('[data-toggle]')) {
      r.on = !r.on;
      r.date = now();
      render();
      focusIn(r.id, '[data-toggle]');
      toast(`Адрес ${r.on ? 'включён' : 'выключен'}. ${LATER}`);
    }
  });
  return render;
}
