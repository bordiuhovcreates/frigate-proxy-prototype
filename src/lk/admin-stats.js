import { icon } from '../icons.js';
import { openMenu } from './shell.js';
import { ORDERS } from './admin-orders.js';
import { curve, ticks } from './admin-analytics.js';
import { aggregateStats, orderDay } from './admin-stats-data.js';

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const dm = (t) => new Date(t).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const fullDate = (t) => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => Math.round(n).toLocaleString('ru-RU');
const money = (cents) => `${(cents / 100).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽`;
const shortMoney = (cents) => {
  const n = cents / 100;
  return n >= 1e6 ? `${+(n / 1e6).toFixed(1)} млн` : n >= 1000 ? `${+(n / 1000).toFixed(1)} тыс.` : num(n);
};
const KINDS = [['all', 'Все прокси'], ['mobile', 'Мобильные'], ['server', 'Серверные']];
const METRICS = [['sum', 'Выручка', money, 'var(--c-primary)'], ['count', 'Количество заказов', num, '#2f8fd8'], ['avg', 'Средний чек', money, '#c58a00']];

export function mountStats(root) {
  const today = Math.max(...ORDERS.map(orderDay));
  const first = Math.min(...ORDERS.map(orderDay));
  let applied = { from: today - 30 * DAY, to: today, kind: 'all' };
  let draftKind = 'all';
  let data = aggregateStats(ORDERS, applied);
  const metricCard = (id, title) => `<section class="lk-card ast-card ast-card--${id}"><header class="ast-head"><h2>${title}</h2><span class="ast-unit">${id === 'count' ? 'заказы' : '₽'}</span></header><div class="an-chart ast-chart" data-ast-chart="${id}" role="group" tabindex="0" aria-label="${title}. Стрелки влево и вправо — значения, Escape — закрыть подсказку"><svg aria-hidden="true"></svg><div class="ast-chart-empty" hidden>За выбранный период нет оплаченных заказов</div><div class="an-tip ast-tip" data-ast-tip role="status" hidden></div></div></section>`;
  root.innerHTML = `<div class="ast">
    <section class="lk-card ast-controls" aria-label="Фильтры статистики">
      <form class="ast-form" data-ast-form novalidate>
        <label class="op-field"><span>С</span><input class="input" type="date" name="from" aria-label="Начало периода" aria-describedby="ast-error" min="${iso(first)}" max="${iso(today)}" value="${iso(applied.from)}" required /></label>
        <label class="op-field"><span>По</span><input class="input" type="date" name="to" aria-label="Конец периода" aria-describedby="ast-error" min="${iso(first)}" max="${iso(today)}" value="${iso(applied.to)}" required /></label>
        <div class="op-field"><span id="ast-kind-label">Тип прокси</span><button type="button" class="op-select ast-kind" data-ast-kind aria-haspopup="dialog" aria-labelledby="ast-kind-label ast-kind-value"><span id="ast-kind-value">Все прокси</span>${icon('chevron')}</button></div>
        <button type="submit" class="btn btn--primary">Показать</button>
        <p class="ast-error" id="ast-error" role="alert"></p>
      </form>
      <div class="ast-quick" role="group" aria-label="Быстрый выбор периода"><button type="button" class="ba-chip" data-ast-days="1">Сегодня</button><button type="button" class="ba-chip" data-ast-days="7">7 дней</button><button type="button" class="ba-chip" data-ast-days="31">31 день</button></div>
    </section>
    <dl class="ast-summary" aria-label="Сводка за период">${METRICS.map(([id, label]) => `<div class="lk-card"><dt>${label}</dt><dd data-ast-total="${id}"></dd></div>`).join('')}</dl>
    <div class="ast-daily">${metricCard('sum', 'Выручка по дням')}${metricCard('count', 'Количество заказов по дням')}${metricCard('avg', 'Средний чек по дням')}</div>
    <div class="ast-payments">${[['count', 'количество'], ['sum', 'сумма']].map(([id, title]) => `<section class="lk-card ast-card"><header class="ast-head"><h2>По платёжным системам (${title})</h2></header><ol class="ast-bars" data-ast-bars="${id}"></ol></section>`).join('')}</div>
    <section class="lk-card ast-card ast-breakdown"><header class="ast-head"><div class="ast-breakdown-heading"><h2>Итого за период</h2><p class="ast-period" data-ast-period></p></div></header><div class="ast-total-table"><div class="ast-columns" aria-hidden="true"><span>Платёжная система</span><span>Заказы</span><span>Сумма</span><span>Доля дохода</span></div><dl class="ast-totals" data-ast-totals></dl></div></section>
  </div>`;
  const $ = (s) => root.querySelector(s);
  const form = $('[data-ast-form]');
  const charts = [...root.querySelectorAll('[data-ast-chart]')];

  function geo(chart) {
    const [id, label, format, color] = METRICS.find(([id]) => id === chart.dataset.astChart);
    const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    const W = chart.clientWidth / scale, H = chart.clientHeight / scale;
    const { step, top } = ticks(Math.max(0, ...data.days.map((d) => d[id])));
    const axis = id === 'count' ? num : shortMoney;
    const L = Math.max(36, 12 + axis(top).length * 7), R = W - 12, T = 16, B = H - 32;
    const x = (i) => data.days.length < 2 ? (L + R) / 2 : L + (R - L) * i / (data.days.length - 1);
    const y = (v) => T + (B - T) * (1 - v / top);
    return { id, label, format, color, W, H, scale, step, top, axis, L, R, T, B, x, y };
  }

  function highlight(chart, i) {
    const overlay = chart.querySelector('[data-ast-hover]');
    const tip = chart.querySelector('[data-ast-tip]');
    chart.dataset.astAt = i;
    if (!overlay) return;
    if (i < 0 || !data.count) { overlay.innerHTML = ''; tip.hidden = true; return; }
    const g = geo(chart), d = data.days[i], x = g.x(i);
    overlay.innerHTML = `<line class="an-guide" x1="${x}" x2="${x}" y1="${g.T}" y2="${g.B}"/><circle class="an-dot" cx="${x}" cy="${g.y(d[g.id])}" r="5" fill="${g.color}"/>`;
    tip.innerHTML = `<b>${fullDate(d.from)}${d.to !== d.from ? ` — ${fullDate(d.to)}` : ''}</b>${METRICS.map(([id, label, format, color]) => `<span style="--c:${color}"><i></i>${label}<strong>${format(d[id])}</strong></span>`).join('')}`;
    tip.hidden = false;
    const actualX = x * g.scale, width = tip.offsetWidth;
    tip.style.left = `${Math.max(0, Math.min(chart.clientWidth - width, actualX + 12 + width > chart.clientWidth ? actualX - width - 12 : actualX + 12))}px`;
  }

  function drawChart(chart) {
    if (root.hidden || !chart.clientWidth) return;
    const g = geo(chart), svg = chart.querySelector('svg');
    chart.querySelector('.ast-chart-empty').hidden = !!data.count;
    svg.toggleAttribute('hidden', !data.count);
    if (!data.count) { chart.querySelector('[data-ast-tip]').hidden = true; return; }
    let content = '';
    for (let v = 0; v <= g.top; v += g.step) content += `<line class="an-grid" x1="${g.L}" x2="${g.R}" y1="${g.y(v)}" y2="${g.y(v)}"/><text class="an-ax" x="${g.L - 8}" y="${g.y(v) + 4}" text-anchor="end">${g.axis(v)}</text>`;
    const every = Math.max(1, Math.ceil((data.days.length - 1) / Math.max(1, Math.floor((g.R - g.L) / 65))));
    data.days.forEach((d, i) => {
      if (i % every && i !== data.days.length - 1) return;
      // Последняя метка не налезает на предпоследнюю на узком экране.
      if (i !== data.days.length - 1 && i && (data.days.length - 1 - i) < every * .65) return;
      const label = data.monthly ? new Date(d.t).toLocaleDateString('ru-RU', { month: 'short', year: '2-digit', timeZone: 'UTC' }) : dm(d.t);
      content += `<text class="an-ax" x="${g.x(i)}" y="${g.H - 8}" text-anchor="${i === data.days.length - 1 ? 'end' : i ? 'middle' : 'start'}">${label}</text>`;
    });
    const points = data.days.map((d, i) => [g.x(i), g.y(d[g.id])]);
    if (points.length > 1) {
      const path = curve(points);
      content += `<path class="an-area" d="${path}L${g.x(points.length - 1)},${g.B}L${g.x(0)},${g.B}Z" fill="${g.color}"/><path class="an-line" d="${path}" stroke="${g.color}"/>`;
    }
    if (points.length <= 45) content += points.map(([x, y]) => `<circle class="an-dot" cx="${x}" cy="${y}" r="3.5" fill="${g.color}"/>`).join('');
    svg.setAttribute('viewBox', `0 0 ${g.W} ${g.H}`);
    svg.innerHTML = `${content}<g data-ast-hover></g>`;
    highlight(chart, -1);
  }

  function render() {
    data = aggregateStats(ORDERS, applied);
    METRICS.forEach(([id, , format]) => { $(`[data-ast-total="${id}"]`).textContent = format(data[id]); });
    $('[data-ast-period]').textContent = `${dm(applied.from)}.${new Date(applied.from).getUTCFullYear()} — ${dm(applied.to)}.${new Date(applied.to).getUTCFullYear()} · ${KINDS.find(([id]) => id === applied.kind)[1]}`;
    root.querySelectorAll('[data-ast-days]').forEach((b) => b.setAttribute('aria-pressed', String(applied.to === today && applied.from === today - (+b.dataset.astDays - 1) * DAY)));
    root.querySelectorAll('[data-ast-chart]').forEach((c) => {
      const metric = METRICS.find(([id]) => id === c.dataset.astChart);
      c.closest('section').querySelector('h2').textContent = `${metric[1]} по ${data.monthly ? 'месяцам' : 'дням'}`;
    });
    for (const key of ['count', 'sum']) {
      const sorted = [...data.payments].sort((a, b) => b[key] - a[key]);
      const max = Math.max(1, ...sorted.map((p) => p[key]));
      $(`[data-ast-bars="${key}"]`).innerHTML = sorted.map((p) => `<li><span>${esc(p.name)}</span><b>${key === 'count' ? num(p.count) : money(p.sum)}</b><div class="ast-bar-track" aria-hidden="true"><i style="width:${100 * p[key] / max}%"></i></div></li>`).join('');
    }
    $('[data-ast-totals]').innerHTML = [...data.payments].sort((a, b) => b.sum - a.sum).map((p) => `<div class="ast-total-row"><dt>${esc(p.name)}</dt><dd data-label="Заказы">${num(p.count)}</dd><dd data-label="Сумма">${money(p.sum)}</dd><dd data-label="Доля дохода">${data.sum ? (p.sum / data.sum * 100).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) : '0'}%</dd></div>`).join('')
      + `<div class="ast-total-row ast-total-row--sum"><dt>Всего</dt><dd data-label="Заказы">${num(data.count)}</dd><dd data-label="Сумма">${money(data.sum)}</dd><dd data-label="Доля дохода">${data.sum ? '100' : '0'}%</dd></div>`;
    charts.forEach(drawChart);
  }

  function apply() {
    const from = Date.parse(form.elements.from.value), to = Date.parse(form.elements.to.value);
    const invalidFrom = !Number.isFinite(from) || from < first || from > today;
    const invalidTo = !Number.isFinite(to) || to < first || to > today;
    const reversed = !invalidFrom && !invalidTo && from > to;
    form.elements.from.setAttribute('aria-invalid', String(invalidFrom || reversed));
    form.elements.to.setAttribute('aria-invalid', String(invalidTo || reversed));
    $('#ast-error').textContent = invalidFrom || invalidTo ? 'Укажите обе даты в доступном диапазоне' : reversed ? 'Начало периода должно быть не позже конца' : '';
    if (invalidFrom || invalidTo || reversed) return form.elements[invalidFrom || reversed ? 'from' : 'to'].focus();
    applied = { from, to, kind: draftKind };
    render();
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); apply(); });
  form.addEventListener('input', () => {
    $('#ast-error').textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
  });
  $('[data-ast-kind]').addEventListener('click', (e) => {
    openMenu(e.currentTarget, 'Тип прокси', KINDS.map(([, name]) => name), KINDS.find(([id]) => id === draftKind)[1], (name) => {
      draftKind = KINDS.find(([, n]) => n === name)[0];
      $('#ast-kind-value').textContent = name;
    }, { fit: true, compact: true });
  });
  root.addEventListener('click', (e) => {
    const quick = e.target.closest('[data-ast-days]');
    if (!quick) return;
    form.elements.from.value = iso(today - (+quick.dataset.astDays - 1) * DAY);
    form.elements.to.value = iso(today);
    apply();
  });
  charts.forEach((chart) => {
    const at = (event) => {
      if (!data.count) return;
      const g = geo(chart), x = (event.clientX - chart.getBoundingClientRect().left) / g.scale;
      const i = data.days.length < 2 ? 0 : Math.round((x - g.L) / (g.R - g.L) * (data.days.length - 1));
      highlight(chart, Math.max(0, Math.min(data.days.length - 1, i)));
    };
    chart.addEventListener('pointermove', at);
    chart.addEventListener('pointerdown', at);
    chart.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') highlight(chart, -1); });
    chart.addEventListener('blur', () => highlight(chart, -1));
    chart.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return highlight(chart, -1);
      if (!data.count || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const current = +(chart.dataset.astAt ?? -1);
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? data.days.length - 1 : current < 0 ? (e.key === 'ArrowRight' ? 0 : data.days.length - 1) : current + (e.key === 'ArrowRight' ? 1 : -1);
      highlight(chart, Math.max(0, Math.min(data.days.length - 1, next)));
    });
  });
  const observer = new ResizeObserver(() => { if (!root.hidden) charts.forEach(drawChart); });
  charts.forEach((chart) => observer.observe(chart));
  render();
  return () => requestAnimationFrame(() => charts.forEach(drawChart));
}
