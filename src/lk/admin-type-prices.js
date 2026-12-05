import { icon } from '../icons.js';
import { toast } from './shell.js';

/* Цены типа: страны слева, таблица «количество × срок» справа. Для лицензии ProxyFarm — свой тариф за модем */
const COUNTRIES = ['Россия', 'Грузия', 'Италия', 'Финляндия', 'Ирландия', 'Словения', 'Латвия', 'Великобритания', 'Германия', 'Нидерланды', 'Испания', 'Киргизия', 'Польша', 'США', 'Казахстан', 'Украина', 'Индия', 'Беларусь', 'Эстония', 'Молдова'];
const TIERS = [1, 5, 25, 50, 150];
const GROUPS = [
  ['Часы', ['30 мин', '1 ч']],
  ['Дни', ['1 дн.', '5 дн.', '7 дн.', '10 дн.', '15 дн.', '20 дн.', '30 дн.']],
  ['ProxyFarm', ['30 дн.', '365 дн.']],
];
const PERIODS = GROUPS.flatMap(([g, ps]) => ps.map((p, i) => ({ g, p, first: !i })));
const CELLS = TIERS.length * PERIODS.length;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const svg = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BACK = svg('<path d="M15 6l-6 6 6 6"/>');
const empty = () => TIERS.map(() => PERIODS.map(() => 0));

// Демо: у первых стран цены есть, у пятой — частично, у остальных пусто, как в старой админке
function demo(type) {
  const base = [60, 90, 450, 1700, 2200, 2900, 3800, 4600, 5900, 5200, 52000].map((x) => x * (type.mobile ? 1 : 0.04) * (type.id % 7 ? 1 : 1.3));
  const out = {};
  COUNTRIES.forEach((c, i) => {
    const k = [1, 0.9, 0.95, 1.1][i];
    out[c] = k ? TIERS.map((_, t) => base.map((b) => Math.max(1, Math.round((b * k * (1 - t * 0.06)) / 5) * 5))) : empty();
  });
  out[COUNTRIES[4]][0] = base.map((b) => Math.round(b / 5) * 5);
  return out;
}

export function typePrices(root, opts) {
  if (opts.type.kind === 'license') return license(root, opts);
  const { type, onSave } = opts;
  const draft = structuredClone(type.prices || demo(type));
  const changed = new Set();
  let cur = COUNTRIES[0];
  const phone = matchMedia('(max-width: 767px)');
  const filled = (c) => draft[c].flat().filter((x) => x > 0).length;
  const status = (c) => {
    const n = filled(c);
    return n === CELLS ? ['Заполнены', 'is-full'] : n ? [`Заполнено ${n} из ${CELLS}`, 'is-part'] : ['Не заданы', ''];
  };

  root.innerHTML = `<div class="sf tp">
    <a class="sf-back" href="#types" data-leave>${BACK}Назад к типам</a>
    <div class="tp-wrap">
      <section class="lk-card tp-card">
        <header class="tp-head">
          <div class="tp-where"><h2 class="lk-card__title" data-cur></h2><small>Локация: основной · <span data-cur-status></span></small></div>
          <button type="button" class="tp-select" aria-haspopup="dialog" data-pick><i aria-hidden="true"></i><b data-pick-name></b><small data-pick-status></small>${svg('<path d="M6 9l6 6 6-6"/>')}</button>
          <div class="tp-tools"><button type="button" class="btn lk-btn2" data-copy title="Скопировать в другие страны">Копировать цены</button><button type="button" class="btn lk-btn2" data-clear>Очистить</button></div>
        </header>
        <div class="tp-countries" role="group" aria-label="Страна" data-nav></div>
        <p class="tp-legend"><span class="is-full">заполнены</span><span class="is-part">частично</span><span>не заданы</span><span class="is-dirty">не сохранено</span></p>
        <p class="sf-hint tp-hint">Цена за 1 прокси, ₽. Пустая ячейка — срок не продаётся. Можно вставить блок из Excel или Google Таблиц; стрелки и Enter двигают по ячейкам.</p>
        <div class="tp-scroll"><table class="tp-table" data-table></table></div>
      </section>
    </div>
    <footer class="sf-foot"><span class="tp-changed" data-changed></span><a class="btn lk-btn2" href="#types" data-leave>Отмена</a><button type="button" class="btn btn--primary" data-save>Сохранить</button></footer>
    <dialog class="ba-dialog px-dialog sv-dialog tp-dialog" data-dialog aria-labelledby="tp-d-title"></dialog>
  </div>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');

  // Ячейка: на ПК строки — количество, столбцы — срок; на телефоне наоборот, чтобы таблица влезла по ширине
  const cell = (t, p) => {
    const x = draft[cur][t][p];
    return `<td><input class="tp-in" data-t="${t}" data-p="${p}" value="${x || ''}" placeholder="—" inputmode="decimal" autocomplete="off" aria-label="${cur}, от ${TIERS[t]} шт., ${PERIODS[p].g === 'ProxyFarm' ? 'ProxyFarm ' : ''}${PERIODS[p].p}" /></td>`;
  };
  function table() {
    const t = $('[data-table]');
    if (phone.matches) {
      t.innerHTML = `<thead><tr><th scope="col">Срок</th>${TIERS.map((n) => `<th scope="col">от ${n}</th>`).join('')}</tr></thead><tbody>${PERIODS.map((p, i) => `${p.first ? `<tr class="tp-grp"><th colspan="${TIERS.length + 1}" scope="rowgroup">${p.g}</th></tr>` : ''}<tr><th scope="row">${p.p}</th>${TIERS.map((_, ti) => cell(ti, i)).join('')}</tr>`).join('')}</tbody>`;
    } else {
      t.innerHTML = `<thead><tr><th rowspan="2" scope="col">Кол-во</th>${GROUPS.map(([g, ps]) => `<th colspan="${ps.length}" scope="colgroup" class="tp-g tp-first"><span>${g}</span></th>`).join('')}</tr><tr>${PERIODS.map((p) => `<th scope="col"${p.first ? ' class="tp-first"' : ''}>${p.p}</th>`).join('')}</tr></thead>
        <tbody>${TIERS.map((n, ti) => `<tr><th scope="row">от ${n}</th>${PERIODS.map((_, pi) => cell(ti, pi).replace('<td>', PERIODS[pi].first ? '<td class="tp-first">' : '<td>')).join('')}</tr>`).join('')}</tbody>`;
    }
    warns();
  }
  // Подсказка: при большем количестве цена за штуку обычно не выше, чем при меньшем
  function warns() {
    root.querySelectorAll('.tp-in').forEach((x) => {
      const [t, p] = [+x.dataset.t, +x.dataset.p];
      const v = draft[cur][t][p];
      let prev = 0;
      for (let i = t - 1; i >= 0 && !prev; i--) prev = draft[cur][i][p];
      const bad = v > 0 && prev > 0 && v > prev;
      x.classList.toggle('is-warn', bad);
      x.title = bad ? `Дороже, чем от ${TIERS[t - 1]} шт. (${num(prev)} ₽)` : '';
    });
  }
  function nav() {
    $('[data-nav]').innerHTML = COUNTRIES.map((c) => {
      const [t, cls] = status(c);
      return `<button type="button" class="tp-country ${cls}${changed.has(c) ? ' is-dirty' : ''}" data-country="${c}" aria-pressed="${c === cur}" title="${t}${changed.has(c) ? ', не сохранено' : ''}">${c}</button>`;
    }).join('');
    $('[data-cur]').textContent = cur;
    $('[data-cur-status]').textContent = status(cur)[0].toLowerCase();
    $('[data-pick]').className = `tp-select ${status(cur)[1]}`;
    $('[data-pick-name]').textContent = cur;
    $('[data-pick-status]').textContent = status(cur)[0];
    $('[data-changed]').textContent = changed.size ? `Не сохранено: ${changed.size} ${changed.size === 1 ? 'страна' : changed.size < 5 ? 'страны' : 'стран'}` : '';
  }
  const show = (c) => {
    cur = c;
    nav();
    table();
  };
  const touch = (c) => {
    changed.add(c);
    nav();
  };
  const parse = (s) => {
    const n = parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
    return n > 0 ? Math.round(n * 100) / 100 : 0;
  };

  // Ввод, вставка блока и движение стрелками
  const at = (r, c) => {
    const [t, p] = phone.matches ? [c, r] : [r, c];
    return root.querySelector(`.tp-in[data-t="${t}"][data-p="${p}"]`);
  };
  const pos = (x) => (phone.matches ? [+x.dataset.p, +x.dataset.t] : [+x.dataset.t, +x.dataset.p]);
  root.addEventListener('input', (e) => {
    const x = e.target.closest('.tp-in');
    if (!x) return;
    x.value = x.value.replace(/[^\d.,\s]/g, '');
    draft[cur][+x.dataset.t][+x.dataset.p] = parse(x.value);
    touch(cur);
    warns();
  });
  root.addEventListener('paste', (e) => {
    const x = e.target.closest('.tp-in');
    const text = e.clipboardData?.getData('text') || '';
    if (!x || !/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    const [r0, c0] = pos(x);
    let n = 0;
    text.replace(/\r/g, '').trim().split('\n').forEach((row, i) => row.split('\t').forEach((v, j) => {
      const y = at(r0 + i, c0 + j);
      if (!y) return;
      draft[cur][+y.dataset.t][+y.dataset.p] = parse(v);
      y.value = parse(v) || '';
      n++;
    }));
    touch(cur);
    warns();
    toast(`Вставлено ячеек: ${n}`);
  });
  root.addEventListener('keydown', (e) => {
    const x = e.target.closest('.tp-in');
    if (!x) return;
    const [r, c] = pos(x);
    const edge = (end) => x.selectionStart === x.selectionEnd && x.selectionStart === (end ? x.value.length : 0);
    const go = { ArrowUp: [r - 1, c], ArrowDown: [r + 1, c], Enter: [r + 1, c], ArrowLeft: edge(false) && [r, c - 1], ArrowRight: edge(true) && [r, c + 1] }[e.key];
    const y = go && at(...go);
    if (y) {
      e.preventDefault();
      y.focus();
      y.select();
    }
  });
  root.addEventListener('focusin', (e) => e.target.closest('.tp-in')?.select());

  // Телефон: выбор страны — своим окном вместо системного списка
  function openPick() {
    dialog.innerHTML = `<div class="px-form"><header class="ba-form__head"><div><h2 class="lk-card__title" id="tp-d-title">Страна</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
      <div class="tp-picks">${COUNTRIES.map((c) => `<button type="button" class="tp-pick ${status(c)[1]}" data-country="${c}" aria-pressed="${c === cur}"><i aria-hidden="true"></i><b>${c}</b><small>${status(c)[0]}${changed.has(c) ? ' · не сохранено' : ''}</small></button>`).join('')}</div></div>`;
    dialog.classList.add('is-full');
    dialog.showModal();
    dialog.querySelector('[aria-pressed="true"]').focus();
  }
  function openCopy() {
    dialog.classList.remove('is-full');
    const others = COUNTRIES.filter((c) => c !== cur);
    dialog.innerHTML = `<form class="px-form" data-copy-form><header class="ba-form__head"><div><h2 class="lk-card__title" id="tp-d-title">Скопировать цены</h2><p class="tp-d-sub">Цены страны «${cur}» заменят цены выбранных стран.</p></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
      <label class="check tp-all"><input type="checkbox" data-all /><span>Все страны</span></label>
      <div class="tp-list">${others.map((c) => `<label class="check"><input type="checkbox" name="to" value="${c}" /><span>${c}<small>${status(c)[0]}</small></span></label>`).join('')}</div>
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close>Отмена</button><button type="submit" class="btn btn--primary" data-go disabled>Скопировать</button></footer></form>`;
    dialog.showModal();
  }
  dialog.addEventListener('change', (e) => {
    const boxes = [...dialog.querySelectorAll('[name="to"]')];
    if (e.target.matches('[data-all]')) boxes.forEach((b) => (b.checked = e.target.checked));
    const n = boxes.filter((b) => b.checked).length;
    dialog.querySelector('[data-all]').checked = n === boxes.length;
    dialog.querySelector('[data-all]').indeterminate = n > 0 && n < boxes.length;
    const go = dialog.querySelector('[data-go]');
    go.disabled = !n;
    go.textContent = n ? `Скопировать в ${n}` : 'Скопировать';
  });
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const to = [...dialog.querySelectorAll('[name="to"]:checked')].map((b) => b.value);
    to.forEach((c) => {
      draft[c] = structuredClone(draft[cur]);
      changed.add(c);
    });
    dialog.close();
    nav();
    toast(`Цены скопированы: ${to.length}`);
  });

  const dirty = () => changed.size && !confirm('Цены не сохранены. Уйти без сохранения?');
  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (get('[data-leave]') && dirty()) e.preventDefault();
    if (get('[data-country]')) {
      show(get('[data-country]').dataset.country);
      dialog.close();
    }
    if (get('[data-pick]')) openPick();
    if (e.target === dialog || get('[data-close]')) dialog.close();
    if (get('[data-copy]')) openCopy();
    if (get('[data-clear]')) {
      if (!filled(cur)) return toast('Цены уже пустые');
      draft[cur] = empty();
      touch(cur);
      table();
      toast(`Цены «${cur}» очищены. Отмена — без сохранения`);
    }
    if (get('[data-save]')) onSave({ prices: draft });
  });
  phone.addEventListener('change', () => root.isConnected && table());
  show(cur);
}

/* ---------- Тариф лицензии ProxyFarm: цена за модем, минимум, скидка за год ---------- */
function license(root, { type, onSave }) {
  const v = { price: 100, min: 10, discount: 10, grace: 7, demo: 3, ...type.license };
  const rub = (n) => `${num(Math.round(n))} ₽`;
  const field = (name, label, unit, attrs = '') =>
    `<label class="sv-field"><span>${label}</span><span class="tp-unit"><input class="input" name="${name}" type="number" inputmode="numeric" min="0" step="1" value="${v[name]}" required ${attrs} /><i>${unit}</i></span></label>`;
  root.innerHTML = `<form class="sf tp-lic" novalidate>
    <a class="sf-back" href="#types">${BACK}Назад к типам</a>
    <section class="lk-card sf-card"><h2 class="lk-card__title">Стоимость лицензии</h2><p class="sf-hint">Место в лицензии — один модем, сколько бы прокси на нём ни было.</p>
      <div class="sf-grid">
        ${field('price', 'Цена за модем на 30 дней', '₽', 'min="1"')}${field('min', 'Минимум модемов в заказе', 'шт.', 'min="1"')}
        ${field('discount', 'Скидка при оплате за 365 дней', '%', 'max="90"')}${field('grace', 'Льготный период после окончания', 'дн.')}
        ${field('demo', 'Демо-доступ', 'дн.')}
      </div>
    </section>
    <section class="lk-card sf-card"><h2 class="lk-card__title">Как увидит клиент</h2><p class="sf-hint">Пересчитывается сразу при вводе.</p>
      <div class="tp-scroll"><table class="tp-prev"><thead><tr><th scope="col">Ферма</th><th scope="col">30 дней</th><th scope="col">365 дней со скидкой</th><th scope="col">365 дней без скидки</th></tr></thead><tbody data-prev></tbody></table></div>
    </section>
    <footer class="sf-foot"><a class="btn lk-btn2" href="#types">Отмена</a><button type="submit" class="btn btn--primary">Сохранить</button></footer>
  </form>`;
  const form = root.querySelector('form');
  const el = form.elements;
  const prev = () => {
    const [p, m, d] = [+el.price.value || 0, Math.max(1, +el.min.value || 1), Math.min(90, +el.discount.value || 0)];
    form.querySelector('[data-prev]').innerHTML = [m, m * 2, m * 4].map((n) => `<tr><th scope="row">${n} ${n % 10 === 1 && n % 100 !== 11 ? 'модем' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'модема' : 'модемов'}</th><td>${rub(p * n)}</td><td><b>${rub(p * n * 12 * (1 - d / 100))}</b></td><td>${rub(p * n * 12)}</td></tr>`).join('');
  };
  form.addEventListener('input', (e) => {
    e.target.setCustomValidity?.('');
    e.target.removeAttribute('aria-invalid');
    prev();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      [...form.querySelectorAll('input:invalid')].forEach((x) => x.setAttribute('aria-invalid', 'true'));
      form.reportValidity();
      return;
    }
    onSave({ license: Object.fromEntries(['price', 'min', 'discount', 'grace', 'demo'].map((k) => [k, +el[k].value])) });
  });
  prev();
}
