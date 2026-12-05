/* ---------- Cron ротации сервера: #servers/cron/ID. Модемы вымышленные, адреса — из частного диапазона ----------
   Статус модема зависит от периода: больше 0 — крон активен, 0 — выключен */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ACTIVE_DEMO = { 0: { 13: 10, 67: 5, 77: 5, 78: 5 } };
const FILTERS = [['all', 'Все', () => true], ['on', 'С кроном', (m) => m.period > 0], ['off', 'Без крона', (m) => !(m.period > 0)]];

function demoModems(s) {
  if (!s.mobile) return [];
  const on = ACTIVE_DEMO[s.id];
  return Array.from({ length: s.ips }, (_, i) => s.id === 0
    ? { ip: '0.0.0.0', port: '', period: on[i] || 0 }
    : { ip: `192.168.${s.id % 200}.${i + 2}`, port: 8001 + i, period: (s.id + i) % 4 ? 0 : [5, 10, 15][i % 3] });
}

export function serverCron(root, { server, onSave }) {
  server.cron ??= { modems: demoModems(server), extra: '' };
  const modems = server.cron.modems.map((m) => ({ ...m }));
  let filter = 'all';
  const status = (m) => (m.period > 0 ? '<b class="cr-badge is-on">Активен</b>' : '<b class="cr-badge">Выкл.</b>');

  root.innerHTML = `<form class="sf cr" novalidate>
    <a class="sf-back" href="#servers"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Назад к серверам</a>
    <dl class="sv-sum cr-sum" data-sum></dl>
    <section class="lk-card sf-card">
      <div class="cr-head"><h2 class="lk-card__title">Модемы</h2>${modems.length ? '<div class="sv-chips" role="group" aria-label="Фильтр модемов" data-filters></div>' : ''}</div>
      ${modems.length ? `<p class="sf-hint">Укажите период в минутах. 0 — крон для модема выключен.</p>
      <table class="cr-table"><thead><tr><th scope="col">#</th><th scope="col">IP модема</th><th scope="col">Порт</th><th scope="col">Период (мин.)</th><th scope="col">Статус</th></tr></thead><tbody>${modems.map((m, i) => `<tr data-row="${i}">
        <td class="cr-n">${i + 1}</td><td class="cr-ip">${esc(m.ip)}</td><td class="cr-port">${m.port ? `<span class="cr-xs">Порт </span>${m.port}` : ''}</td>
        <td class="cr-per"><label><input class="input" type="number" min="0" max="1440" inputmode="numeric" value="${m.period}" aria-label="Период в минутах, модем ${i + 1}" data-period="${i}" /><span>мин.</span></label></td>
        <td class="cr-st" data-st="${i}">${status(m)}</td>
      </tr>`).join('')}</tbody></table>` : '<p class="sf-none">У этого сервера нет модемов</p>'}
    </section>
    <section class="lk-card sf-card">
      <label class="sv-field sf-list"><span>Дополнительные задачи cron (extra)</span><textarea class="input" name="extra" rows="6" spellcheck="false" placeholder="*/30 * * * * команда">${esc(server.cron.extra)}</textarea><small>По одной задаче в строке</small></label>
    </section>
    <footer class="sf-foot"><a class="btn lk-btn2" href="#servers">Отмена</a><button type="submit" class="btn btn--primary">Сохранить</button></footer>
  </form>`;
  const form = root.querySelector('form');
  const sum = () => {
    const active = modems.filter(FILTERS[1][2]).length;
    form.querySelector('[data-sum]').innerHTML = `<div><dt>Всего модемов</dt><dd>${modems.length}</dd></div><div class="${active ? 'is-ok' : ''}"><dt>С активным кроном</dt><dd>${active}</dd></div>`;
    const chips = form.querySelector('[data-filters]');
    if (chips) chips.innerHTML = FILTERS.map(([id, t, f]) => `<button type="button" class="ba-chip" data-filter="${id}" aria-pressed="${filter === id}">${t}<b>${modems.filter(f).length}</b></button>`).join('');
  };
  const apply = () => {
    const f = FILTERS.find(([id]) => id === filter)[2];
    form.querySelectorAll('[data-row]').forEach((tr) => (tr.hidden = !f(modems[+tr.dataset.row])));
  };
  sum();
  form.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    filter = chip.dataset.filter;
    sum();
    apply();
  });
  form.addEventListener('input', (e) => {
    const i = e.target.dataset.period;
    e.target.removeAttribute('aria-invalid');
    if (i === undefined) return;
    modems[+i].period = Math.max(0, +e.target.value || 0);
    form.querySelector(`[data-st="${i}"]`).innerHTML = status(modems[+i]);
    sum();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.querySelectorAll('input:invalid').forEach((x) => x.setAttribute('aria-invalid', 'true'));
      form.reportValidity();
      return;
    }
    server.cron = { modems, extra: form.elements.extra.value.trim() };
    onSave();
  });
}
