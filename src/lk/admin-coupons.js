import { createPageSize } from './list-page-size.js';
import { icon } from '../icons.js';
import { toast, openMenu, lkIcon } from './shell.js';
import { periodNames } from './admin-periods.js';

/* ---------- Купоны (#coupons). Часть кодов — из старой админки, остальные вымышленные ---------- */
const PRODUCTS = ['Мобильные шаред прокси', 'Мобильные элитные прокси', 'Мобильные приватные прокси', 'Серверные IPv4 для всех сайтов', 'Шаред', 'Элитные', 'Приват', 'Другие сайты', 'ВКонтакте', 'Приватные для всех сайтов', 'полуприват vkontakte', 'Одноклассники', 'Элитные+платёжки', 'Элитные IPv4 - POF Windows', 'Авито', 'Для авито', 'Авито', 'Telegram', 'Серверные IPv4 для социальных сетей', 'Серверные IPv4 для других сайтов', 'Лицензия ProxyFarm'];
const ABC = 'ABCDEFGHJKLNPQRSTUVWXYZ23456789';
const BASE = { off: 5, multi: true, buy: true, renew: true, until: '', period: '', qty: '', cities: '', limit: false, products: [] };
const KNOWN = 'TGAK3RYT5W TGNXAGV6PW TGLRLTKXDY TG5JKBTBA4 TGJLSX9YYS TGLTWPNC9X TGNUX9UVX7 TGGDJ58JUP TGD52CK854 TGYXXQU6JV TGK6SWSKKQ TG76JQFNE4 TGL5E4MAH9 TGWSJVJ83L vanin674 TGP26CJYXM TGQ8NEEL29 TGQZH2QTRW TGQ3PQPX83 TGUADLNBQR TGQA48PJ4H TGP863TZKJ TGWSDJHVY5 TGZ3GTZGW4'.split(' ');
const randomCode = (seed) => {
  let s = '';
  for (let i = 0; i < 8; i++) { seed = (seed * 48271) % 2147483647; s += ABC[seed % ABC.length]; }
  return `TG${s}`;
};
let list = [...KNOWN, ...Array.from({ length: 176 }, (_, i) => randomCode(7919 * (i + 3)))]
  .map((code, i) => ({ ...BASE, id: i + 1, code, off: code === 'vanin674' ? 15 : 5 }));

// Значок товара по названию: из набора владельца, телефон — линейный
const PHONE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/></svg>';
const productIcon = (name) => (/Мобильные/.test(name) ? PHONE
  : /Telegram/.test(name) ? icon('telegram')
  : /ВКонтакте|vkontakte|Одноклассники|социальных/.test(name) ? icon('social')
  : /вито/.test(name) ? icon('marketplaces')
  : /Лицензия/.test(name) ? lkIcon('farm')
  : /Серверные|IPv4/.test(name) ? lkIcon('servers') : lkIcon('proxy'));
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>');
const DEL = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
const CHEV = svg('<path d="m6 9 6 6 6-6"/>');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NONE = '<span class="sv-none">—</span>';
const ANY = 'Любой';
const yes = (v) => (v ? '<span class="cu-yes">Да</span>' : '<span class="sv-none">Нет</span>');
const date = (v) => v.split('-').reverse().join('.');

function slots(page, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (page >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, page - 1, page, page + 1, 0, all];
}

export function mountCoupons(root) {
  const pageSize = createPageSize(root, "coupons", () => { page = 1; fit(); });
  root.innerHTML = `<div class="cu"><section class="lk-card cu-card" aria-label="Купоны">
      <div class="cu-bar">
        <label class="px-search cu-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Поиск по коду купона..." aria-label="Поиск по коду купона" data-q /></label>
        <button type="button" class="btn btn--primary op-add" data-add><i class="btn-plus" aria-hidden="true"></i>Создать купоны</button>
      </div>
      <div class="cu-scroll" data-scroll><table class="cu-table"><thead><tr><th scope="col"><input type="checkbox" data-all aria-label="Выбрать все на странице" /></th><th scope="col">Товары</th><th scope="col">Скидка</th><th scope="col">Много&shy;разовый</th><th scope="col">Новая покупка</th><th scope="col">Продление</th><th scope="col">До</th><th scope="col">Код купона</th><th scope="col">Города</th><th scope="col">Огр. юзер</th><th scope="col">Действия</th></tr></thead><tbody data-rows></tbody></table>
        <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p></div></div>
      <div class="cu-foot ba-pager">
        <label class="cu-allm"><input type="checkbox" data-all /><span>Выбрать все</span></label>
        <button type="button" class="btn lk-btn2 cu-bulk" data-bulk>Удалить выбранные</button>
        <p class="ba-pager__count" aria-live="polite" data-count></p>
        <nav class="ba-pager__pages" aria-label="Страницы списка" data-pages></nav>
      </div>
    </section>
    <dialog class="ba-dialog px-dialog sv-dialog cu-dialog" data-dialog aria-labelledby="cu-d-title"></dialog></div>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');
  const phone = matchMedia('(max-width: 767px)');
  const oneScreen = matchMedia('(min-width: 1280px) and (min-height: 640px)');
  const picked = new Set();
  let query = '';
  let page = 1;
  let size = pageSize.value;
  let shownRows = [];

  const found = () => list.filter((c) => c.code.toLowerCase().includes(query.trim().toLowerCase()));
  const act = (kind, ic, label, c) => `<button type="button" class="sv-act${kind === 'del' ? ' is-del' : ''}" data-act="${kind}" title="${label}" aria-label="${label}: ${esc(c.code)}">${ic}</button>`;
  const productsText = (c) => {
    const names = c.products.map((i) => PRODUCTS[i]);
    const main = names.length ? `<span title="${esc(names.join(', '))}">${esc(names[0])}${names.length > 1 ? ` <em>+${names.length - 1}</em>` : ''}</span>` : '<span class="cu-every">Все</span>';
    const extra = [c.period, c.qty && `${c.qty} прокси`].filter(Boolean).join(' · ');
    return `${main}${extra ? `<small>${esc(extra)}</small>` : ''}`;
  };
  const row = (c) => `<tr data-id="${c.id}">
    <td class="cu-pick"><input type="checkbox" data-pick${picked.has(c.id) ? ' checked' : ''} aria-label="Выбрать купон ${esc(c.code)}" /></td>
    <td class="cu-prod">${productsText(c)}</td>
    <td class="cu-off"><b>${c.off}%</b></td>
    <td class="cu-flag" data-label="Многоразовый">${yes(c.multi)}</td>
    <td class="cu-flag" data-label="Новая покупка">${yes(c.buy)}</td>
    <td class="cu-flag" data-label="Продление">${yes(c.renew)}</td>
    <td class="cu-until" data-label="До">${c.until ? date(c.until) : NONE}</td>
    <td class="cu-code"><button type="button" data-copy="${esc(c.code)}" title="Скопировать код">${icon('copy')}<span>${esc(c.code)}</span></button></td>
    <td class="cu-flag" data-label="Города">${c.cities ? esc(c.cities) : NONE}</td>
    <td class="cu-flag" data-label="Огр. юзер">${c.limit ? '<span class="cu-yes">Да</span>' : NONE}</td>
    <td class="cu-acts"><div>${act('edit', EDIT, 'Редактировать', c)}${act('del', DEL, 'Удалить', c)}</div></td>
  </tr>`;

  function marks() {
    const on = shownRows.filter((c) => picked.has(c.id)).length;
    root.querySelectorAll('[data-all]').forEach((x) => {
      x.checked = !!on && on === shownRows.length;
      x.indeterminate = on > 0 && on < shownRows.length;
    });
    const bulk = $('[data-bulk]');
    bulk.setAttribute('aria-disabled', !picked.size);
    bulk.textContent = picked.size ? `Удалить выбранные (${num(picked.size)})` : 'Удалить выбранные';
  }
  function draw() {
    const all = found();
    const per = pageSize.value;
    const pages = Math.max(1, Math.ceil(all.length / per));
    page = Math.min(page, pages);
    const from = phone.matches ? 0 : (page - 1) * per;
    shownRows = all.slice(from, page * per);
    $('[data-rows]').innerHTML = shownRows.map(row).join('');
    $('.cu-table').hidden = !all.length;
    $('[data-empty]').hidden = !!all.length;
    $('[data-count]').textContent = all.length ? (phone.matches ? `Показано ${num(shownRows.length)} из ${num(all.length)}` : `Купоны ${num(from + 1)}–${num(from + shownRows.length)} из ${num(all.length)}`) : '';
    const arrow = (to, label, ic) => `<button type="button" class="ba-page ba-page--arrow" data-page="${to}" aria-label="${label}"${to < 1 || to > pages ? ' aria-disabled="true"' : ''}>${icon(ic)}</button>`;
    const rest = Math.min(per, all.length - shownRows.length);
    $('[data-pages]').innerHTML = pages === 1 ? ''
      : phone.matches ? (rest ? `<button type="button" class="btn lk-btn2 ba-more-rows" data-page="${page + 1}">Показать ещё ${rest}</button>` : '')
      : arrow(page - 1, 'Предыдущая страница', 'arrowLeft') + slots(page, pages).map((n) => (n ? `<button type="button" class="ba-page ba-page--num" data-page="${n}" aria-label="Страница ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>` : '<span class="ba-page ba-page--num" aria-hidden="true">…</span>')).join('') + arrow(page + 1, 'Следующая страница', 'arrowRight');
    marks();
  }
  // На большом ПК столько строк, сколько влезает без прокрутки
  function fit() {
    if (root.hidden) return; size = pageSize.value; draw();
  }

  /* --- окна --- */
  const head = (title) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="cu-d-title">${title}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (ok, cls = '', auto = '') => `<footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close${auto}>Отмена</button><button type="submit" class="btn btn--primary${cls}">${ok}</button></footer>`;
  const field = (name, label, value, extra = '') => `<label class="op-field"><span>${label}</span><input class="input" name="${name}" value="${esc(value)}" autocomplete="off"${extra} /></label>`;
  const check = (name, text, on) => `<label class="ba-method"><input type="checkbox" name="${name}"${on ? ' checked' : ''} /><span>${text}${icon('checkCircle')}</span></label>`;
  const set = (title, items) => `<fieldset class="ba-set cn-props cu-set"><legend>${title}</legend><div class="px-opts">${items}</div></fieldset>`;

  // Пустой выбор — купон действует на все товары
  const ALL = 'Все товары';
  const pickedText = (ids) => (!ids.length ? ALL : ids.length < 4 ? ids.map((i) => PRODUCTS[i]).join(', ') : `Выбрано: ${ids.length} из ${PRODUCTS.length}`);
  const pickedIds = () => [...dialog.querySelectorAll('[name="product"]:checked')].map((i) => +i.value);
  const item = (attrs, ic, name) => `<label class="cu-item"><input type="checkbox" ${attrs} /><span><i aria-hidden="true">${ic}</i><b>${esc(name)}</b><em aria-hidden="true">${icon('checkCircle')}</em></span></label>`;
  function showPicked() {
    const ids = pickedIds();
    dialog.querySelector('[data-goods] span').textContent = pickedText(ids);
    dialog.querySelector('[data-every]').checked = !ids.length;
  }
  function openForm(c) {
    const v = c || { ...BASE, off: '', multi: false, buy: false, renew: false };
    dialog.innerHTML = `<form class="px-form" data-form="${c?.id || ''}" novalidate>${head(c ? 'Редактирование купона' : 'Создать купоны')}
      <div class="px-form__body">
        ${c ? field('code', 'Код купона', c.code, ' maxlength="40"')
    : `<div class="cu-two cu-source">${field('count', 'Сгенерировать N купонов', '', ' inputmode="numeric" maxlength="4" placeholder="Количество шт."')}
        <label class="op-field"><span>Или укажите коды вручную</span><textarea class="input cu-codes" name="codes" rows="2" placeholder="По одному на строку" spellcheck="false"></textarea></label></div>`}
        <div class="cu-three">
          ${field('off', 'Скидка, %', v.off, ' inputmode="numeric" maxlength="3" placeholder="Например: 20"')}
          <label class="op-field"><span>Действует до</span><input class="input" type="date" name="until" value="${v.until}" /></label>
          <div class="op-field"><span>Период</span><button type="button" class="op-select" data-period data-v="${esc(v.period)}" aria-haspopup="listbox"><span>${esc(v.period || ANY)}</span>${CHEV}</button></div>
        </div>
        <div class="cu-two">
          ${field('qty', 'Количество прокси', v.qty, ' inputmode="numeric" maxlength="5" placeholder="Оставьте пустым для любого"')}
          ${field('cities', 'Id городов (через запятую)', v.cities, ' placeholder="Например: 1,2,3"')}
        </div>
        <div class="op-field"><span>Товары</span><button type="button" class="op-select cu-goods" data-goods aria-haspopup="dialog"><span>${esc(pickedText(v.products))}</span>${CHEV}</button></div>
        <div class="cu-two cu-options">
          ${set('Где можно использовать', check('buy', 'Новая покупка', v.buy) + check('renew', 'Продление', v.renew))}
          ${set('Опции', check('multi', 'Купон многоразовый', v.multi) + check('limit', 'Ограничить по пользователю', v.limit))}
        </div>
        <p class="op-error" role="alert" data-error></p>
      </div>${foot(c ? 'Сохранить' : 'Создать купоны')}
      <dialog class="cu-goods-dialog" data-goods-dialog aria-labelledby="cu-g-title"><section class="px-form">
        <header class="ba-form__head"><h2 class="lk-card__title" id="cu-g-title">Товары</h2><button type="button" class="icon-btn icon-btn--plain" data-goods-close aria-label="Закрыть">${icon('close')}</button></header>
        <div class="px-form__body"><div class="cu-products" role="group" aria-labelledby="cu-g-title">${item(`data-every${v.products.length ? '' : ' checked'}`, lkIcon('proxy'), ALL)}${PRODUCTS.map((name, i) => item(`name="product" value="${i}"${v.products.includes(i) ? ' checked' : ''}`, productIcon(name), name)).join('')}</div></div>
        <footer class="px-form__foot"><button type="button" class="btn btn--primary" data-goods-close>Готово</button></footer>
      </section></dialog></form>`;
    dialog.showModal();
    dialog.querySelector('input').focus();
    dialog.querySelector('.px-form__body').scrollTop = 0;
  }
  function openDelete(ids) {
    const one = ids.length === 1 && list.find((c) => c.id === ids[0]);
    dialog.innerHTML = `<form class="px-form" data-delete="${ids.join(',')}">${head(one ? 'Удалить купон?' : 'Удалить купоны?')}<p class="sv-warn">${one ? `«${esc(one.code)}» перестанет действовать.` : `Выбрано купонов: ${num(ids.length)}. Они перестанут действовать.`} Вернуть будет нельзя.</p>${foot('Удалить', ' sv-danger', ' autofocus')}</form>`;
    dialog.showModal();
  }

  function save(form) {
    const f = form.elements;
    const old = list.find((c) => c.id === Number(form.dataset.form));
    const fail = (input, text) => {
      input?.setAttribute('aria-invalid', 'true');
      form.querySelector('[data-error]').textContent = text;
      input?.focus();
    };
    form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
    let codes;
    if (old) codes = [f.code.value.trim()];
    else {
      codes = f.codes.value.split('\n').map((s) => s.trim()).filter(Boolean);
      const count = f.count.value.trim();
      if (!codes.length && !/^\d+$/.test(count)) return fail(f.count, 'Укажите количество или впишите коды');
      if (!codes.length && (+count < 1 || +count > 1000)) return fail(f.count, 'Количество — от 1 до 1000');
      if (codes.length && count) return fail(f.count, 'Заполните что-то одно: количество или коды');
      if (!codes.length) {
        const used = new Set(list.map((c) => c.code));
        for (let seed = Date.now() % 2147483646 || 1; codes.length < +count; seed = (seed * 16807) % 2147483647) {
          const code = randomCode(seed);
          if (!used.has(code)) { used.add(code); codes.push(code); }
        }
      }
    }
    const codeInput = old ? f.code : f.codes;
    if (codes.some((s) => !/^\S{3,40}$/.test(s))) return fail(codeInput, 'Код — от 3 до 40 символов без пробелов');
    const taken = codes.find((s, i) => codes.indexOf(s) !== i || list.some((c) => c !== old && c.code === s));
    if (taken) return fail(codeInput, `Код ${taken} уже есть`);
    const off = f.off.value.trim();
    if (!/^\d+$/.test(off) || +off < 1 || +off > 100) return fail(f.off, 'Скидка — целое число от 1 до 100');
    const qty = f.qty.value.trim();
    if (qty && !/^[1-9]\d*$/.test(qty)) return fail(f.qty, 'Количество прокси — целое число');
    const cities = f.cities.value.replace(/\s/g, '');
    if (cities && !/^\d+(,\d+)*$/.test(cities)) return fail(f.cities, 'Id городов — числа через запятую');
    if (!f.buy.checked && !f.renew.checked) return fail(f.buy, 'Отметьте, где можно использовать купон');
    const data = {
      off: +off, qty, cities, until: f.until.value, period: form.querySelector('[data-period]').dataset.v,
      multi: f.multi.checked, buy: f.buy.checked, renew: f.renew.checked, limit: f.limit.checked,
      products: pickedIds(),
    };
    if (old) Object.assign(old, data, { code: codes[0] });
    else {
      const next = Math.max(0, ...list.map((c) => c.id)) + 1;
      list.unshift(...codes.map((code, i) => ({ ...data, id: next + i, code })));
      page = 1;
      query = $('[data-q]').value = '';
    }
    dialog.close();
    draw();
    toast(old ? 'Сохранено' : `Создано купонов: ${codes.length}`);
  }

  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    if (!form.dataset.delete) return save(form);
    const ids = new Set(form.dataset.delete.split(',').map(Number));
    list = list.filter((c) => !ids.has(c.id));
    ids.forEach((id) => picked.delete(id));
    dialog.close();
    draw();
    toast(ids.size === 1 ? 'Купон удалён' : `Удалено купонов: ${ids.size}`);
  });
  // Enter в списке товаров не должен отправлять форму купона
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('.cu-item input')) { e.preventDefault(); e.target.click(); }
  });
  dialog.addEventListener('input', (e) => {
    e.target.removeAttribute('aria-invalid');
    const error = dialog.querySelector('[data-error]');
    if (error) error.textContent = '';
  });

  root.addEventListener('change', (e) => {
    if (e.target.name === 'product') return showPicked();
    if (e.target.matches('[data-every]')) {
      dialog.querySelectorAll('[name="product"]').forEach((i) => { i.checked = false; });
      return showPicked();
    }
    if (e.target.matches('[data-pick]')) {
      const id = Number(e.target.closest('[data-id]').dataset.id);
      picked[e.target.checked ? 'add' : 'delete'](id);
      marks();
    } else if (e.target.matches('[data-all]')) {
      shownRows.forEach((c) => picked[e.target.checked ? 'add' : 'delete'](c.id));
      draw();
    }
  });
  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (e.target === dialog || get('[data-close]')) return dialog.close();
    if (get('[data-add]')) return openForm();
    if (get('[data-goods]')) return dialog.querySelector('[data-goods-dialog]').showModal();
    if (e.target.matches('[data-goods-dialog]') || get('[data-goods-close]')) return dialog.querySelector('[data-goods-dialog]').close();
    const period = get('[data-period]');
    if (period) return openMenu(period, 'Период', [ANY, ...periodNames()], period.dataset.v || ANY, (v) => {
      period.dataset.v = v === ANY ? '' : v;
      period.querySelector('span').textContent = v;
    }, { fit: true });
    const copy = get('[data-copy]');
    if (copy) return navigator.clipboard?.writeText(copy.dataset.copy).then(() => toast('Код скопирован'), () => toast('Не удалось скопировать', 'error'));
    if (get('[data-bulk]')) return picked.size ? openDelete([...picked]) : toast('Сначала отметьте купоны');
    const to = get('[data-page]');
    if (to) {
      if (to.getAttribute('aria-disabled') || +to.dataset.page === page) return;
      page = +to.dataset.page;
      return draw();
    }
    const what = get('[data-act]')?.dataset.act;
    const c = what && list.find((x) => x.id === Number(get('[data-id]').dataset.id));
    if (what === 'edit') openForm(c);
    if (what === 'del') openDelete([c.id]);
  });
  $('[data-q]').addEventListener('input', (e) => { query = e.target.value; page = 1; picked.clear(); draw(); });
  let resizing;
  let width = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (phone.matches && innerWidth === width) return;
      width = innerWidth;
      page = 1;
      fit();
    }, 150);
  });
  return fit;
}
