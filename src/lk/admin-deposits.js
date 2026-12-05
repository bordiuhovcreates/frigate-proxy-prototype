import { icon } from '../icons.js';
import { LIST as CLIENTS } from './admin-clients.js';
import { curve, ticks } from './admin-analytics.js';

/* ---------- Админка: депозиты (#deposits). Данные вымышленные ---------- */
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => new Intl.NumberFormat('ru-RU').format(Math.round(n));
const rub = (n) => `${num(n)} ₽`;
const short = (n) => (n >= 1000 ? `${(n / 1000).toLocaleString('ru-RU')} тыс.` : num(n));
const DAY = 86400000;
const TODAY = Date.UTC(2026, 11, 5);
const FIRST = TODAY - 30 * DAY;
const NOW = TODAY + 14 * 3600000;
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
const dm = (t) => { const d = new Date(t); return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}`; };

// Тип депозита — как в старой админке; повтор в списке задаёт частоту
const MIX = [...Array(43).fill('Fast payment system'), ...Array(17).fill('Cryptocurrency'), ...Array(28).fill('recalc'), ...Array(3).fill('FKWallet RUB'), ...Array(2).fill('VISA/MasterCard/MIR - RUB'), ...Array(2).fill('Cashless payment'), 'admin_deposit', 'WebMoney WMT', 'WebMoney WMZ', 'Volet', 'refund', 'SberPay', 'ЮMoney'];
let seed = 11;
const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
const PEOPLE = CLIENTS.filter((c) => c.email).filter((_, i) => i % 17 === 0).slice(0, 90);
const LIST = Array.from({ length: 289 }, () => {
  const type = MIX[rnd(MIX.length)];
  const base = [100, 300, 500, 750, 1105, 2462, 4050, 5000][rnd(8)];
  const amount = type === 'Cashless payment' ? 15000 + rnd(40) * 1000 : rnd(14) === 0 ? 10000 + rnd(8) * 2500 : base;
  return { t: FIRST + Math.floor((rnd(100000) / 100000) * (NOW - FIRST)), type, amount, ok: rnd(7) !== 0, client: PEOPLE[Math.floor((rnd(1000) / 1000) ** 2 * PEOPLE.length)] };
}).sort((a, b) => b.t - a.t);
LIST.forEach((o, i) => {
  const d = new Date(o.t);
  Object.assign(o, { id: 10279301 - i * 3 - (i % 2), date: `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`, time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` });
});

const STATUS = [['all', 'Все статусы'], ['ok', 'Оплачен'], ['fail', 'Не оплачен']];
const PER = [10, 20, 30, 50, 100, 500, 1000, 10000].map((n) => [String(n), String(n)]);
const METRICS = [['sum', 'Сумма депозитов', 'var(--c-primary)', rub, 'Общая сумма'], ['count', 'Количество депозитов', '#2f8fd8', num, 'Количество'], ['avg', 'Средний депозит', '#e0a100', rub, 'Средний депозит']];
const CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const slots = (page, all) => (all <= 7 ? Array.from({ length: all }, (_, i) => i + 1) : page <= 4 ? [1, 2, 3, 4, 5, 0, all] : page >= all - 3 ? [1, 0, all - 4, all - 3, all - 2, all - 1, all] : [1, 0, page - 1, page, page + 1, 0, all]);

export function mountDeposits(root) {
  const phone = matchMedia('(max-width: 767px)');
  const oneScreen = matchMedia('(min-width: 768px) and (max-aspect-ratio: 1920 / 640) and (max-width: 1919.98px), (min-width: 1920px) and (min-height: 640px)');
  let size = 20;
  const filter = { status: 'all', from: '', to: '', per: '10', q: '' };
  let status = 'all'; // выбран в списке, действует после «Применить»
  const state = { page: 1 };
  let days = [];
  let items = [];

  const dd = (name, list, label) => `<div class="cp-dd mo-dd dp-dd--${name}" data-name="${name}"><button type="button" class="cp-dd__btn" aria-haspopup="true" aria-expanded="false" aria-label="${label}" data-dp-dd><span>${list.find(([id]) => id === filter[name])[1]}</span><span class="cp-dd__chev" aria-hidden="true">${CHEV}</span></button>
    <ul class="cp-dd__list mo-list" hidden>${list.map(([id, t]) => `<li><button type="button" class="cp-dd__opt" data-v="${id}" aria-pressed="${id === filter[name]}">${t}</button></li>`).join('')}</ul></div>`;
  const date = (key, text, label) => `<label><span>${text}</span><input class="input" type="date" data-${key} value="${filter[key]}" min="${isoDay(FIRST)}" max="${isoDay(TODAY)}" aria-label="${label}" /></label>`;

  root.innerHTML = `<div class="mo dp">
    <form class="dp-bar" data-period-form>${date('from', 'С', 'Начало периода')}${date('to', 'По', 'Конец периода')}${dd('status', STATUS, 'Статус депозита')}<button type="submit" class="btn btn--primary dp-apply">Применить</button></form>
    ${METRICS.map(([id, t]) => `<section class="lk-card dp-card" aria-label="${t} по дням">
      <header class="dp-head"><h2>${t} по дням</h2></header>
      <div class="an-chart dp-chart" data-chart="${id}" tabindex="0" aria-label="${t} по дням. Стрелками влево и вправо — значения по дням"><svg aria-hidden="true"></svg><div class="an-tip dp-tip" data-tip hidden></div></div>
    </section>`).join('')}
    <div class="dp-two">
      ${[['count', 'количество'], ['sum', 'сумма']].map(([id, t]) => `<section class="lk-card dp-card" aria-label="По категориям: ${t}"><header class="dp-head"><h2>По категориям (${t})</h2></header><ol class="dp-bars" data-cats="${id}"></ol></section>`).join('')}
    </div>
    <section class="lk-card dp-card" aria-label="Топ 10 пользователей"><header class="dp-head"><h2>Топ 10 пользователей по сумме депозитов</h2></header><ol class="dp-bars dp-bars--top" data-top></ol></section>
    <section class="lk-card sv-card mo-card dp-card" aria-label="Список депозитов">
      <form class="mo-tools dp-tools" role="search" data-find>
        <div class="mo-per"><span>Показать по</span>${dd('per', PER, 'Показать по')}</div>
        <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="# депозит или email" aria-label="Номер депозита или email" data-q /></label>
        <button type="submit" class="btn btn--primary dp-apply">Фильтр</button>
      </form>
      <div class="dp-scroll"><table class="mo-table"><thead><tr><th scope="col">ID</th><th scope="col">Тип</th><th scope="col">Дата</th><th scope="col" class="mo-r">Сумма</th><th scope="col">Пользователь</th><th scope="col">Статус</th></tr></thead><tbody data-rows></tbody></table>
        <div class="ba-empty" data-empty hidden><p>Депозитов не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div></div>
      <nav class="ba-pager mo-pager" aria-label="Страницы списка" data-pager></nav>
    </section>
    <section class="lk-card dp-card" aria-live="polite"><header class="dp-head"><h2>Итого за период</h2></header>
      <dl class="dp-total">${METRICS.map(([id, , , , t]) => `<div><dt>${t}</dt><dd data-total="${id}"></dd></div>`).join('')}</dl></section>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const charts = [...root.querySelectorAll('[data-chart]')];
  // Вкладки: фильтр и «Итого» общие, остальное разнесено по адресам #deposits, /days, /top
  const TABS = [['list', 'Список', 'Список', '#deposits'], ['days', 'По дням', 'По дням', '#deposits/days'], ['top', 'Категории и топ-10', 'Топ', '#deposits/top']];
  const nav = Object.assign(document.createElement('nav'), { className: 'an-seg dp-tabs', ariaLabel: 'Вид' });
  nav.innerHTML = TABS.map(([id, long, brief, href]) => `<a href="${href}" data-tab="${id}"><span class="dp-long">${long}</span><span class="dp-brief">${brief}</span></a>`).join('');
  const daily = document.createElement('div');
  daily.className = 'lk-card dp-days';
  daily.dataset.pane = 'days';
  charts[0].closest('section').before(daily);
  charts.forEach(c => daily.append(c.closest('section')));
  $('.dp-two').dataset.pane = 'top';
  $('[data-top]').closest('section').dataset.pane = 'top';
  const ranking = document.createElement('div');
  ranking.className = 'dp-ranking';
  ranking.dataset.pane = 'top';
  ranking.setAttribute('role', 'region');
  ranking.setAttribute('aria-label', 'Графики по категориям и топ-10');
  $('.dp-two').before(ranking);
  const rankingScroll = document.createElement('div');
  rankingScroll.className = 'dp-ranking-scroll';
  rankingScroll.tabIndex = 0;
  rankingScroll.setAttribute('role', 'group');
  rankingScroll.setAttribute('aria-label', 'Прокрутка графиков категорий и топ-10');
  rankingScroll.append($('.dp-two'), $('[data-top]').closest('section'));
  ranking.append(rankingScroll);
  $('.mo-card').dataset.pane = 'list';
  $('[data-period-form]').after($('.dp-total').closest('section'), nav);
  $('.dp-total').closest('section').classList.add('dp-summary');
  const overview = document.createElement('div');
  overview.className = 'dp-overview';
  $('.dp-summary').before(overview);
  overview.append($('.dp-summary'), nav);
  const controls = document.createElement('div');
  controls.className = 'dp-controls';
  $('[data-period-form]').before(controls);
  controls.append($('[data-period-form]'), overview);
  function tab() {
    const now = TABS.find(([, , , href]) => href === location.hash)?.[0] || 'list';
    root.querySelectorAll('[data-pane]').forEach((x) => { x.hidden = x.dataset.pane !== now; });
    nav.querySelectorAll('a').forEach((a) => (a.dataset.tab === now ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    $('.dp').dataset.view = now;
    requestAnimationFrame(() => { fit(); drawBars(); charts.forEach(drawChart); });
  }

  function compute() {
    let a = Date.parse(filter.from) || FIRST;
    let b = Date.parse(filter.to) || TODAY;
    if (a > b) [a, b] = [b, a];
    items = LIST.filter((o) => o.t >= a && o.t < b + DAY && (filter.status === 'all' || o.ok === (filter.status === 'ok')));
    days = Array.from({ length: Math.round((b - a) / DAY) + 1 }, (_, k) => ({ t: a + k * DAY, sum: 0, count: 0, avg: 0 }));
    for (const o of items) { const d = days[Math.floor((o.t - a) / DAY)]; d.sum += o.amount; d.count++; }
    days.forEach((d) => { d.avg = d.count ? d.sum / d.count : 0; });
  }

  function drawTotals() {
    const sum = items.reduce((s, o) => s + o.amount, 0);
    const total = { sum, count: items.length, avg: items.length ? sum / items.length : 0 };
    METRICS.forEach(([id, , , f]) => { $(`[data-total="${id}"]`).textContent = f(total[id]); });
  }

  function group(key) {
    const map = new Map();
    for (const o of items) {
      const k = key(o);
      const g = map.get(k) || { k, sum: 0, count: 0, client: o.client };
      g.sum += o.amount; g.count++;
      map.set(k, g);
    }
    return [...map.values()];
  }
  const bar = (name, value, share, i) => `<li><span class="dp-name">${i ? `<em>${i}</em>` : ''}${name}</span><b>${value}</b><i style="--w:${Math.max(0.5, share * 100)}%" aria-hidden="true"></i></li>`;
  const none = '<li class="dp-none">За этот период депозитов нет</li>';
  function columns(box, groups, by, top10 = false) {
    let chart = box.previousElementSibling;
    if (!chart?.classList.contains('dp-columns')) {
      chart = document.createElement('div');
      chart.className = 'an-chart dp-columns';
      box.before(chart);
    }
    if (phone.matches || !chart.clientWidth) return;
    const W = chart.clientWidth, H = chart.clientHeight, B = 70;
    const { step, top } = ticks(Math.max(0, ...groups.map(g => g[by])));
    const f = by === 'sum' ? short : num;
    const L = 16 + f(top).length * 7, w = W - L - 12, h = H - B - 12;
    const y = v => 12 + h * (1 - v / top);
    let svg = '';
    for (let v = 0; v <= top; v += step) svg += `<line class="an-grid" x1="${L}" x2="${W-12}" y1="${y(v)}" y2="${y(v)}"/><text class="an-ax" x="${L-8}" y="${y(v)+4}" text-anchor="end">${f(v)}</text>`;
    groups.forEach((g, i) => {
      const x = L + w * (i + .5) / groups.length, bw = Math.min(48, w / groups.length * .55);
      const name = top10 ? g.client.email : g.k;
      const label = top10 ? `#${g.client.id}` : name;
      const lines = []; let line = '';
      label.replaceAll('/', '/ ').replaceAll('_', '_ ').split(' ').forEach(word => {
        if (line && (line + word).length > Math.max(9, w / groups.length / 6)) { lines.push(line); line = ''; }
        line += (line ? ' ' : '') + word;
      });
      if (line) lines.push(line);
      const value = (by === 'sum' ? rub : num)(g[by]);
      const body = `<rect class="dp-column" x="${x-bw/2}" y="${y(g[by])}" width="${bw}" height="${Math.max(1,y(0)-y(g[by]))}" rx="3"/><text class="an-ax" x="${x}" y="${H-B+20}" text-anchor="middle">${lines.map((t,k) => `<tspan x="${x}" dy="${k ? 14 : 0}">${esc(t)}</tspan>`).join('')}</text>`;
      svg += top10 ? `<a href="#clients/${g.client.id}" data-column="${i}" aria-label="${esc(name)}, ${value}">${body}</a>` : `<g tabindex="0" data-column="${i}" aria-label="${esc(name)}, ${value}">${body}</g>`;
    });
    chart.innerHTML = groups.length ? `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${svg}</svg><div class="an-tip" hidden></div>` : '<p>За этот период депозитов нет</p>';
    const tip = chart.querySelector('.an-tip');
    const show = el => {
      const g = groups[+el.dataset.column];
      tip.innerHTML = `<b>${esc(top10 ? g.client.email : g.k)}</b><strong>${(by === 'sum' ? rub : num)(g[by])}</strong>`;
      tip.hidden = false;
      tip.style.left = `${Math.max(0, Math.min(W-tip.offsetWidth, L+w*(+el.dataset.column+.5)/groups.length))}px`;
    };
    chart.querySelectorAll('[data-column]').forEach(el => {
      el.addEventListener('pointerenter', () => show(el));
      el.addEventListener('focus', () => show(el));
      el.addEventListener('blur', () => { tip.hidden = true; });
      el.addEventListener('keydown', e => { if (e.key === 'Escape') tip.hidden = true; });
    });
    chart.onpointerleave = () => { if (tip) tip.hidden = true; };
  }
  function drawBars() {
    root.querySelectorAll('[data-cats]').forEach((box) => {
      const by = box.dataset.cats;
      const cats = group((o) => o.type).sort((x, y) => y[by] - x[by]);
      box.innerHTML = cats.length ? cats.map((g) => bar(esc(g.k), (by === 'sum' ? rub : num)(g[by]), g[by] / cats[0][by])).join('') : none;
      columns(box, cats, by);
    });
    const top = group((o) => o.client.id).sort((x, y) => y.sum - x.sum).slice(0, 10);
    $('[data-top]').innerHTML = top.length ? top.map((g, i) => bar(`<a href="#clients/${g.client.id}" title="${esc(g.client.email)}">${esc(g.client.email)}</a>`, rub(g.sum), g.sum / top[0].sum, i + 1)).join('') : none;
    columns($('[data-top]'), top, 'sum', true);
  }

  function geo(chart) {
    const metric = chart.dataset.chart;
    const [, , color] = METRICS.find(([id]) => id === metric);
    const W = chart.clientWidth;
    const H = chart.clientHeight;
    const f = metric === 'count' ? num : short;
    const { step, top } = ticks(Math.max(0, ...days.map((d) => d[metric])));
    const L = 12 + f(top).length * 7;
    const w = W - L - 12;
    const n = days.length;
    const T = oneScreen.matches ? 36 : 12;
    return { metric, color, W, H, f, step, top, L, w, n, x: (i) => (n === 1 ? L + w / 2 : L + (i * w) / (n - 1)), y: (v) => T + (H - T - 30) * (1 - v / top) };
  }
  function drawChart(chart) {
    if (root.hidden || !chart.clientWidth) return;
    const g = geo(chart);
    const every = Math.max(1, Math.ceil(g.n / Math.max(2, Math.floor(g.w / 56))));
    let s = '';
    for (let v = 0; v <= g.top; v += g.step) s += `<line class="an-grid" x1="${g.L}" x2="${g.W - 12}" y1="${g.y(v)}" y2="${g.y(v)}"/><text class="an-ax" x="${g.L - 8}" y="${g.y(v) + 4}" text-anchor="end">${g.f(v)}</text>`;
    days.forEach((d, i) => { if (!((g.n - 1 - i) % every)) s += `<text class="an-ax" x="${g.x(i)}" y="${g.H - 8}" text-anchor="${g.n > 1 && i === g.n - 1 ? 'end' : 'middle'}">${dm(d.t)}</text>`; });
    const p = days.map((d, i) => [g.x(i), g.y(d[g.metric])]);
    if (g.n > 1) { const line = curve(p); s += `<path class="an-area" d="${line}L${g.x(g.n - 1)},${g.y(0)}L${g.x(0)},${g.y(0)}Z" fill="${g.color}"/><path class="an-line" d="${line}" stroke="${g.color}"/>`; }
    if (g.n <= 31) s += p.map(([x, y]) => `<circle class="an-dot" cx="${x}" cy="${y}" r="${phone.matches ? 3 : 4}" fill="${g.color}"/>`).join('');
    const el = chart.querySelector('svg');
    el.setAttribute('viewBox', `0 0 ${g.W} ${g.H}`);
    el.setAttribute('width', g.W);
    el.setAttribute('height', g.H);
    el.innerHTML = `${s}<g data-hover></g>`;
    hover(chart, -1);
  }
  function hover(chart, i) {
    const mark = chart.querySelector('[data-hover]');
    const tip = chart.querySelector('[data-tip]');
    chart.dataset.at = i;
    if (!mark) return;
    if (i < 0) { mark.innerHTML = ''; tip.hidden = true; return; }
    const g = geo(chart);
    const d = days[i];
    const px = g.x(i);
    const [, t, , f] = METRICS.find(([id]) => id === g.metric);
    mark.innerHTML = `<line class="an-guide" x1="${px}" x2="${px}" y1="12" y2="${g.H - 30}"/><circle class="an-dot" cx="${px}" cy="${g.y(d[g.metric])}" r="5.5" fill="${g.color}"/>`;
    tip.innerHTML = `<b>${dm(d.t)}.${new Date(d.t).getUTCFullYear()}</b><span style="--c:${g.color}"><i></i>${t}<strong>${f(d[g.metric])}</strong></span>`;
    tip.hidden = false;
    const tw = tip.offsetWidth;
    tip.style.left = `${Math.max(0, Math.min(g.W - tw, px + 14 + tw > g.W ? px - 14 - tw : px + 14))}px`;
  }

  const row = (o) => `<tr class="${o.ok ? '' : 'is-fail'}${o.type === 'recalc' ? ' dp-recalc' : ''}">
    <td class="mo-id"><b>${o.id}</b><small class="dp-xs">${o.date} ${o.time}</small></td>
    <td class="mo-what">${esc(o.type)}</td>
    <td class="dp-date">${o.date} ${o.time}</td>
    <td class="mo-r mo-amount"><b>${rub(o.amount)}</b></td>
    <td class="mo-client"><a href="#clients/${o.client.id}" title="Открыть карточку клиента">${esc(o.client.email)}</a><small>#${o.client.id}</small></td>
    <td class="mo-st"><span class="mo-pill ${o.ok ? 'is-ok' : 'dp-no'}">${o.ok ? 'Оплачен' : 'Не оплачен'}</span></td>
  </tr>`;
  function drawList() {
    const q = filter.q.trim().toLowerCase().replace(/^#/, '');
    const list = items.filter((o) => !q || String(o.id).includes(q) || o.client.email.toLowerCase().includes(q));
    const per = phone.matches ? 10 : oneScreen.matches ? size : +filter.per;
    const all = Math.max(1, Math.ceil(list.length / per));
    state.page = Math.min(state.page, all);
    const from = phone.matches ? 0 : (state.page - 1) * per;
    const rows = list.slice(from, state.page * per);
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('.mo-table').hidden = !list.length;
    $('[data-empty]').hidden = !!list.length;
    const arrow = (to, label, ic) => `<button type="button" class="ba-page ba-page--arrow" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
    const rest = Math.min(per, list.length - rows.length);
    const count = list.length ? (phone.matches ? `Показано ${num(rows.length)} из ${num(list.length)}` : `Депозиты ${num(from + 1)}–${num(from + rows.length)} из ${num(list.length)}`) : '';
    const pages = all === 1 ? ''
      : phone.matches ? (rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${state.page + 1}">Показать ещё ${rest}</button>` : '')
      : arrow(state.page - 1, 'Предыдущая страница', 'arrowLeft') + slots(state.page, all).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === state.page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('') + arrow(state.page + 1, 'Следующая страница', 'arrowRight');
    $('[data-pager]').innerHTML = `<p class="ba-pager__count" aria-live="polite">${count}</p><div class="ba-pager__pages">${pages}</div>`;
  }
  function fit() {
    if (root.hidden || $('.dp').dataset.view !== 'list') return;
    size = 20;
    drawList();
    const box = $('.dp-scroll');
    const rows = [...box.querySelectorAll('tbody tr')];
    if (!oneScreen.matches || !rows.length || !box.clientHeight) return;
    size = Math.max(1, Math.floor((box.clientHeight - box.querySelector('thead').offsetHeight) / Math.max(...rows.map(r => r.offsetHeight))));
    drawList();
  }
  function draw() { compute(); state.page = 1; drawTotals(); charts.forEach(drawChart); drawBars(); fit(); }

  const closeAll = (but) => root.querySelectorAll('.cp-dd').forEach((d) => {
    if (d === but) return;
    d.querySelector('.cp-dd__list').hidden = true;
    d.querySelector('[data-dp-dd]').setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.dp .cp-dd')) closeAll(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    const btn = get('[data-dp-dd]');
    if (btn) {
      const box = btn.closest('.cp-dd');
      const list = box.querySelector('.cp-dd__list');
      closeAll(box);
      list.hidden = !list.hidden;
      return btn.setAttribute('aria-expanded', String(!list.hidden));
    }
    const opt = get('[data-v]');
    if (opt) {
      const box = opt.closest('.cp-dd');
      const name = box.dataset.name;
      filter[name] = opt.dataset.v;
      box.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === opt));
      box.querySelector('[data-dp-dd] span').textContent = opt.textContent;
      closeAll();
      if (name === 'status') status = opt.dataset.v;
      if (name === 'per') { state.page = 1; drawList(); }
      return;
    }
    const to = get('[data-page]');
    if (to) { if (to.getAttribute('aria-disabled')) return; state.page = +to.dataset.page; return drawList(); }
    if (get('[data-reset]')) { $('[data-q]').value = filter.q = ''; return drawList(); }
  });
  $('[data-period-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    Object.assign(filter, { status, from: $('[data-from]').value, to: $('[data-to]').value });
    draw();
  });
  const find = () => { filter.q = $('[data-q]').value; state.page = 1; drawList(); };
  $('[data-find]').addEventListener('submit', (e) => { e.preventDefault(); find(); });
  $('[data-q]').addEventListener('search', find);
  charts.forEach((chart) => {
    const at = (e) => {
      const g = geo(chart);
      return g.n === 1 ? 0 : Math.max(0, Math.min(g.n - 1, Math.round(((e.clientX - chart.getBoundingClientRect().left - g.L) / g.w) * (g.n - 1))));
    };
    chart.addEventListener('pointermove', (e) => hover(chart, at(e)));
    chart.addEventListener('pointerdown', (e) => hover(chart, at(e)));
    chart.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hover(chart, -1); });
    chart.addEventListener('keydown', (e) => {
      const go = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (e.key === 'Escape') return hover(chart, -1);
      if (!go) return;
      e.preventDefault();
      const now = +chart.dataset.at;
      hover(chart, now < 0 ? (go > 0 ? 0 : days.length - 1) : Math.max(0, Math.min(days.length - 1, now + go)));
    });
  });
  let resizing;
  let width = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (root.hidden || (phone.matches && innerWidth === width)) return;
      width = innerWidth;
      charts.forEach(drawChart); drawBars(); fit();
    }, 150);
  });
  let shown = false;
  charts.forEach(chart => new ResizeObserver(() => drawChart(chart)).observe(chart));
  return function route() {
    tab();
    if (!shown) draw();
    else charts.forEach(drawChart);
    shown = true;
  };
}
