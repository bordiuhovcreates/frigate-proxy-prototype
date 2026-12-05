import { icon } from '../icons.js';
import { LIST as CLIENTS } from './admin-clients.js';

/* ---------- Админка: аналитика регистраций (#analytics — список, #analytics/chart — график). Данные вымышленные ---------- */
const HOUR = 3600000;
const DAY = 24 * HOUR;
const pad = (n) => String(n).padStart(2, '0');
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const rub = (n) => `${num(Math.round(n))} ₽`;
const pct = (a, b) => `${b ? (Math.round((a / b) * 1000) / 10).toLocaleString('ru-RU') : 0}%`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MON = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MON_OF = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTH = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const NETS = ['192.0.2', '198.51.100', '203.0.113']; // адреса из документационных диапазонов — ненастоящие

// Регистрации: клиенты с датой, IP, активацией и подтверждённым телефоном
const REGS = CLIENTS.map((c, i) => ({
  ...c,
  t: Date.parse(`${c.date.replace(' ', 'T')}Z`),
  ip: `${NETS[i % 3]}.${(i * 37) % 254 + 1}`,
  tel: !!c.phone,
  act: !!c.phone || i % 4 === 1,
}));
const NOW = REGS[0].t; // «сейчас» — время последней регистрации
const TODAY = NOW - (NOW % DAY);
const dm = (t) => { const d = new Date(t); return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}`; };
const dayName = (t) => { const d = new Date(t); return `${d.getUTCDate()} ${MON_OF[d.getUTCMonth()]}`; };

const PERIODS = [['day', 'День'], ['week', 'Неделя'], ['month', 'Месяц'], ['quarter', 'Квартал'], ['year', 'Год']];
const SERIES = [['reg', 'Зарегистрировались', 'var(--an-reg)'], ['act', 'Активированные', 'var(--an-act)'], ['tel', 'Подтвердили телефон', 'var(--an-tel)']];

// Точки графика: день — по часам, неделя и месяц — по дням, квартал — по неделям, год — по месяцам
function buckets(period) {
  const days = (n) => Array.from({ length: n }, (_, k) => {
    const s = TODAY - (n - 1 - k) * DAY;
    return { s, e: s + DAY, label: dm(s), title: dayName(s) };
  });
  if (period === 'day') {
    return Array.from({ length: new Date(NOW).getUTCHours() + 1 }, (_, h) => ({ s: TODAY + h * HOUR, e: TODAY + (h + 1) * HOUR, label: `${pad(h)}:00`, title: `${dayName(TODAY)}, ${pad(h)}:00–${pad(h + 1)}:00` }));
  }
  if (period === 'week') return days(7);
  if (period === 'month') return days(30);
  if (period === 'quarter') {
    return Array.from({ length: 13 }, (_, k) => {
      const e = TODAY + DAY - (12 - k) * 7 * DAY;
      return { s: e - 7 * DAY, e, label: dm(e - 7 * DAY), title: `${dayName(e - 7 * DAY)} – ${dayName(e - DAY)}` };
    });
  }
  const d = new Date(NOW);
  return Array.from({ length: 12 }, (_, k) => {
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() - 11 + k;
    const s = Date.UTC(y, m, 1);
    const at = new Date(s);
    return { s, e: Date.UTC(y, m + 1, 1), label: at.getUTCMonth() ? MON[at.getUTCMonth()] : `${MON[0]} ${String(at.getUTCFullYear()).slice(2)}`, title: `${MONTH[at.getUTCMonth()]} ${at.getUTCFullYear()}` };
  });
}

// Монотонная кривая: плавная, но без провалов ниже нуля между точками
export function curve(p) {
  const n = p.length;
  if (n < 2) return '';
  const dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < n - 1; i++) d += `C${p[i][0] + dx[i] / 3},${p[i][1] + (t[i] * dx[i]) / 3} ${p[i + 1][0] - dx[i] / 3},${p[i + 1][1] - (t[i + 1] * dx[i]) / 3} ${p[i + 1][0]},${p[i + 1][1]}`;
  return d;
}
// «Круглый» шаг делений оси: 1, 2, 5, 10, 20…
export function ticks(max) {
  const peak = Math.max(1, max) * 1.15; // запас сверху: пик не упирается в край графика
  const raw = peak / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw));
  return { step, top: Math.ceil(peak / step) * step };
}

export function mountAnalytics(root) {
  const phone = matchMedia('(max-width: 767px)');
  // То же условие, в которое сборка (автоскейл) превращает «@media (min-width: 1280px) and (min-height: 640px)» в CSS
  const oneScreen = matchMedia('(min-width: 768px) and (max-aspect-ratio: 1920 / 640) and (max-width: 1919.98px), (min-width: 768px) and (min-height: 640px) and (min-width: 1920px)');
  const state = { period: 'week', q: '', act: false, tel: false, page: 1, hide: new Set(), at: -1 };
  let view = 'list';
  let size = 20;
  let data = null;

  root.innerHTML = `<div class="an">
    <div class="an-bar">
      <div class="an-seg an-periods" role="group" aria-label="Период">${PERIODS.map(([id, t]) => `<button type="button" data-period="${id}" aria-pressed="${id === state.period}">${t}</button>`).join('')}</div>
      <nav class="an-seg an-views" aria-label="Вид"><a href="#analytics" data-view="list">${LINES}Список</a><a href="#analytics/chart" data-view="chart">${CHART}График</a></nav>
    </div>
    <dl class="sv-sum an-sum" data-sum></dl>
    <section class="lk-card sv-card or-card an-card an-list" aria-label="Регистрации за период" data-list>
      <form class="or-tools an-tools" role="search">
        <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Email, ID, телефон или IP..." aria-label="Поиск по email, ID, телефону или IP" data-q /></label>
        <button type="submit" class="btn btn--primary or-find">Найти</button>
        <div class="an-chips" role="group" aria-label="Фильтры"><button type="button" class="ba-chip" data-flag="act" aria-pressed="false">Активированные</button><button type="button" class="ba-chip" data-flag="tel" aria-pressed="false">Подтвердили телефон</button></div>
      </form>
      <div class="or-scroll" data-scroll><table class="an-table"><thead><tr><th scope="col">ID</th><th scope="col">Email</th><th scope="col">Дата рег.</th><th scope="col">IP</th><th scope="col">Телефон</th><th scope="col">Прибыль</th><th scope="col">Активация</th></tr></thead><tbody data-rows></tbody></table>
        <div class="ba-empty" data-empty hidden><p data-empty-text>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Сбросить фильтры</button></div></div>
      <nav class="ba-pager or-pager" aria-label="Страницы списка" data-pager></nav>
    </section>
    <section class="lk-card an-card an-graph" aria-label="График регистраций" data-graph hidden>
      <div class="an-legend" role="group" aria-label="Показатели на графике">${SERIES.map(([id, t, c]) => `<button type="button" data-series="${id}" aria-pressed="true" style="--c:${c}"><i aria-hidden="true"></i>${t}</button>`).join('')}</div>
      <div class="an-chart" data-chart tabindex="0" aria-label="График по периодам. Стрелками влево и вправо — значения по точкам"><svg aria-hidden="true"></svg><div class="an-tip" data-tip hidden></div></div>
      <p class="an-note" data-note></p>
    </section>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const chart = $('[data-chart]');

  // Всё, что зависит от периода: точки, регистрации в нём и итоги
  function compute() {
    const bs = buckets(state.period);
    const regs = REGS.filter((r) => r.t >= bs[0].s && r.t <= NOW);
    const vals = { reg: bs.map(() => 0), act: bs.map(() => 0), tel: bs.map(() => 0) };
    let k = bs.length - 1;
    for (const r of regs) { // регистрации идут от новых к старым
      while (k > 0 && r.t < bs[k].s) k--;
      vals.reg[k]++;
      if (r.act) vals.act[k]++;
      if (r.tel) vals.tel[k]++;
    }
    const sum = (key) => regs.filter((r) => r[key]).length;
    data = { bs, regs, vals, total: { reg: regs.length, act: sum('act'), tel: sum('tel'), profit: regs.reduce((a, r) => a + r.profit, 0) } };
  }
  function drawSum() {
    const { total } = data;
    $('[data-sum]').innerHTML = SERIES.map(([id, t, c]) => `<div style="--c:${c}"><dt><i aria-hidden="true"></i>${t}</dt><dd>${num(total[id])}</dd><p class="an-pct">${id === 'reg' ? 'за выбранный период' : `${pct(total[id], total.reg)} от регистраций`}</p></div>`).join('')
      + `<div class="is-ok"><dt>Прибыль</dt><dd>${rub(total.profit)}</dd><p class="an-pct">с этих регистраций</p></div>`;
  }

  /* ---------- Список ---------- */
  const found = () => {
    const q = state.q.trim().toLowerCase();
    const digits = /^[+\d\s()-]+$/.test(q) ? q.replace(/\D/g, '') : '';
    return data.regs.filter((r) => (!state.act || r.act) && (!state.tel || r.tel)
      && (!q || r.email.includes(q) || r.ip.includes(q) || (digits && (r.phone.includes(digits) || String(r.id).includes(digits)))));
  };
  const row = (r) => `<tr>
    <td class="an-id"><span class="an-xs">ID </span>${r.id}</td>
    <td class="an-mail">${r.email ? `<a href="#clients/${r.id}" title="Открыть клиента ${esc(r.email)}">${esc(r.email)}</a>` : `<a class="is-none" href="#clients/${r.id}">Без email</a>`}</td>
    <td class="an-date">${r.date.slice(0, 10)}<small>${r.date.slice(11, 16)}</small></td>
    <td class="an-ip"><span class="an-xs">IP</span>${r.ip}</td>
    <td class="an-phone"><span class="an-xs">Телефон</span>${r.phone || '<span class="sv-none">—</span>'}</td>
    <td class="an-profit${r.profit ? '' : ' is-zero'}">${rub(r.profit)}</td>
    <td class="an-act"><span class="an-state${r.act ? ' is-on' : ''}">${r.act ? `${icon('check')}Да` : `${icon('close')}Нет`}</span></td>
  </tr>`;
  const slots = (page, all) => (all <= 7 ? Array.from({ length: all }, (_, i) => i + 1) : page <= 4 ? [1, 2, 3, 4, 5, 0, all] : page >= all - 3 ? [1, 0, all - 4, all - 3, all - 2, all - 1, all] : [1, 0, page - 1, page, page + 1, 0, all]);
  function drawList() {
    const items = found();
    const per = phone.matches ? 10 : size;
    const all = Math.max(1, Math.ceil(items.length / per));
    state.page = Math.min(state.page, all);
    const from = phone.matches ? 0 : (state.page - 1) * per;
    const rows = items.slice(from, state.page * per);
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('.an-table').hidden = !items.length;
    $('[data-empty]').hidden = !!items.length;
    const filtered = state.q || state.act || state.tel;
    $('[data-empty-text]').textContent = data.regs.length ? 'Ничего не нашлось' : 'За этот период регистраций нет';
    $('[data-reset]').hidden = !filtered;
    const rest = Math.min(per, items.length - rows.length);
    const count = items.length ? (phone.matches ? `Показано ${num(rows.length)} из ${num(items.length)}` : `Записи ${num(from + 1)}–${num(from + rows.length)} из ${num(items.length)}`) : '';
    const arrow = (to, label, ic) => `<button type="button" class="ba-page ba-page--arrow" data-page="${to}" aria-label="${label}"${to < 1 || to > all ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
    const pages = all === 1 ? ''
      : phone.matches ? (rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${state.page + 1}">Показать ещё ${rest}</button>` : '')
      : arrow(state.page - 1, 'Предыдущая страница', 'arrowLeft') + slots(state.page, all).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === state.page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('') + arrow(state.page + 1, 'Следующая страница', 'arrowRight');
    $('[data-pager]').innerHTML = `<p class="ba-pager__count" aria-live="polite">${count}</p><div class="ba-pager__pages">${pages}</div>`;
  }
  // На большом ПК строк столько, сколько влезает в экран без прокрутки
  function fit() {
    if (root.hidden || view !== 'list') return;
    size = 20;
    drawList();
    const box = $('[data-scroll]');
    const rows = [...box.querySelectorAll('tbody tr')];
    if (!oneScreen.matches || !rows.length || !box.clientHeight) return;
    const one = Math.max(...rows.map((r) => r.offsetHeight));
    size = Math.max(3, Math.floor((box.clientHeight - box.querySelector('thead').offsetHeight) / one));
    drawList();
  }

  /* ---------- График ---------- */
  function drawChart() {
    if (root.hidden || view !== 'graph') return;
    const W = chart.clientWidth;
    const H = chart.clientHeight;
    if (!W || !H) return;
    const { bs, vals } = data;
    const shown = SERIES.filter(([id]) => !state.hide.has(id));
    const { step, top } = ticks(Math.max(0, ...shown.flatMap(([id]) => vals[id])));
    const L = 8 + String(top).length * 8;
    const R = 12, T = 12, B = 30;
    const w = W - L - R;
    const h = H - T - B;
    const n = bs.length;
    const x = (i) => (n === 1 ? L + w / 2 : L + (i * w) / (n - 1));
    const y = (v) => T + h - (v / top) * h;
    const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(w / (phone.matches ? 52 : 64)))));
    let svg = '';
    for (let v = 0; v <= top; v += step) svg += `<line class="an-grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="an-ax" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`;
    bs.forEach((b, i) => {
      if ((n - 1 - i) % every) return;
      const anchor = n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle';
      svg += `<text class="an-ax" x="${x(i)}" y="${H - 8}" text-anchor="${anchor}">${b.label}</text>`;
    });
    for (const [id, , c] of shown) {
      const p = vals[id].map((v, i) => [x(i), y(v)]);
      if (n > 1) {
        const line = curve(p);
        svg += `<path class="an-area" d="${line}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="${c}"/><path class="an-line" d="${line}" stroke="${c}"/>`;
      }
      if (n <= 31) svg += p.map(([px, py]) => `<circle class="an-dot" cx="${px}" cy="${py}" r="${n === 1 ? 5 : 3.5}" fill="${c}"/>`).join('');
    }
    svg += '<g data-hover></g>';
    const el = chart.querySelector('svg');
    el.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el.setAttribute('width', W);
    el.setAttribute('height', H);
    el.innerHTML = svg;
    chart.dataset.l = L;
    chart.dataset.w = w;
    $('[data-note]').textContent = n === 1 ? 'Пока одна точка: график появится, когда пройдёт больше часа.' : '';
    state.at = Math.min(state.at, n - 1);
    hover(state.at);
  }
  // Подсказка по точке: дата и значения всех показателей
  function hover(i) {
    const tip = $('[data-tip]');
    const g = chart.querySelector('[data-hover]');
    state.at = i;
    if (!g) return;
    if (i < 0) { g.innerHTML = ''; tip.hidden = true; return; }
    const { bs, vals } = data;
    const n = bs.length;
    const L = +chart.dataset.l, w = +chart.dataset.w;
    const H = chart.clientHeight;
    const shown = SERIES.filter(([id]) => !state.hide.has(id));
    const { top } = ticks(Math.max(0, ...shown.flatMap(([id]) => vals[id])));
    const px = n === 1 ? L + w / 2 : L + (i * w) / (n - 1);
    const y = (v) => 12 + (H - 42) - (v / top) * (H - 42);
    g.innerHTML = `<line class="an-guide" x1="${px}" x2="${px}" y1="12" y2="${H - 30}"/>${shown.map(([id, , c]) => `<circle class="an-dot is-on" cx="${px}" cy="${y(vals[id][i])}" r="5.5" fill="${c}"/>`).join('')}`;
    tip.innerHTML = `<b>${bs[i].title}</b>${SERIES.map(([id, t, c]) => `<span class="${state.hide.has(id) ? 'is-off' : ''}" style="--c:${c}"><i></i>${t}<strong>${num(vals[id][i])}${id === 'reg' ? '' : ` <small>${pct(vals[id][i], vals.reg[i])}</small>`}</strong></span>`).join('')}`;
    tip.hidden = false;
    const tw = tip.offsetWidth;
    const left = px + 14 + tw > chart.clientWidth ? px - 14 - tw : px + 14;
    tip.style.left = `${Math.max(0, Math.min(chart.clientWidth - tw, left))}px`;
  }
  const pointAt = (e) => {
    const n = data.bs.length;
    if (n === 1) return 0;
    const r = chart.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - +chart.dataset.l) / +chart.dataset.w) * (n - 1))));
  };
  chart.addEventListener('pointermove', (e) => hover(pointAt(e)));
  chart.addEventListener('pointerdown', (e) => hover(pointAt(e)));
  chart.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hover(-1); });
  chart.addEventListener('keydown', (e) => {
    const n = data.bs.length;
    const go = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Escape') return hover(-1);
    if (!go) return;
    e.preventDefault();
    hover(state.at < 0 ? (go > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, state.at + go)));
  });
  chart.addEventListener('blur', () => hover(-1));
  new ResizeObserver(() => drawChart()).observe(chart);

  /* ---------- События ---------- */
  function redraw() {
    compute();
    drawSum();
    if (view === 'list') fit();
    else drawChart();
  }
  root.addEventListener('click', (e) => {
    const get = (q) => e.target.closest(q);
    const p = get('[data-period]');
    if (p) {
      state.period = p.dataset.period;
      root.querySelectorAll('[data-period]').forEach((b) => b.setAttribute('aria-pressed', b === p));
      state.page = 1;
      state.at = -1;
      return redraw();
    }
    const f = get('[data-flag]');
    if (f) {
      state[f.dataset.flag] = !state[f.dataset.flag];
      f.setAttribute('aria-pressed', state[f.dataset.flag]);
      state.page = 1;
      return fit();
    }
    const s = get('[data-series]');
    if (s) {
      const id = s.dataset.series;
      if (!state.hide.has(id) && state.hide.size === SERIES.length - 1) return; // хотя бы одна линия остаётся
      state.hide.has(id) ? state.hide.delete(id) : state.hide.add(id);
      s.setAttribute('aria-pressed', !state.hide.has(id));
      return drawChart();
    }
    const to = get('[data-page]');
    if (to) {
      if (to.getAttribute('aria-disabled') || +to.dataset.page === state.page) return;
      state.page = +to.dataset.page;
      return drawList();
    }
    if (get('[data-reset]')) {
      state.q = '';
      state.act = state.tel = false;
      $('[data-q]').value = '';
      root.querySelectorAll('[data-flag]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      state.page = 1;
      fit();
    }
  });
  const search = () => { state.q = $('[data-q]').value; state.page = 1; drawList(); };
  $('form').addEventListener('submit', (e) => { e.preventDefault(); search(); });
  $('[data-q]').addEventListener('input', search);
  let resizing;
  let width = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (phone.matches && innerWidth === width) return; // на телефоне меняется только высота
      width = innerWidth;
      state.page = 1;
      fit();
    }, 150);
  });

  compute();
  drawSum();
  // #analytics — список, #analytics/chart — график
  return function route() {
    view = location.hash.split('/')[1] === 'chart' ? 'graph' : 'list';
    $('[data-list]').hidden = view !== 'list';
    $('[data-graph]').hidden = view !== 'graph';
    root.querySelectorAll('[data-view]').forEach((a) => {
      const on = (a.dataset.view === 'chart') === (view === 'graph');
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
    if (view === 'list') fit();
    else drawChart();
  };
}

const LINES = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>';
const CHART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>';
