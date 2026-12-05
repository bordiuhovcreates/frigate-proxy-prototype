import { icon } from '../icons.js';
import { toast } from './shell.js';
import { typeForm } from './admin-type-form.js';
import { typePrices } from './admin-type-prices.js';

/* ---------- Типы товаров: список как в старой админке — ID, название, txtid, скрыт, действия ----------
   Флаги: h — скрыт, m — мобильный, l — лицензия ПО */
const RAW = [
  [52, 'Мобильные приватные прокси', 'Mobile private proxy', 'mobile', 'm'],
  [74, 'Мобильные элитные прокси', 'Mobile elite proxy', 'mobile_elite', 'm'],
  [76, 'Мобильные шаред прокси', 'Mobile shared proxy', 'mobile_shared', 'm'],
  [1, 'Серверные IPv4 для всех сайтов', 'Server IPv4 for all sites', 'srv'],
  [2, 'Серверные IPv4 для социальных сетей', 'Server IPv4 for social networks', 'soc'],
  [3, 'Серверные IPv4 для других сайтов', 'Server IPv4 for other sites', 'games', 'h'],
  [93, 'Лицензия ProxyFarm', 'ProxyFarm license', 'proxyfarm-license', 'l'],
];
let list = RAW.map(([id, ru, en, txtid, f = '']) => ({
  id, txtid,
  kind: f.includes('l') ? 'license' : 'proxy',
  hidden: f.includes('h'), mobile: f.includes('m'), ipAuth: !f.includes('m') && !f.includes('l'), ipLink: false, useWhite: f.includes('m'),
  nameRu: ru, nameEn: en,
  titleRu: `Купить ${ru.toLowerCase()} | Frigate Proxy`, titleEn: `Buy ${en.toLowerCase()} | Frigate Proxy`,
  keysRu: `${ru.toLowerCase()}, купить ${ru.toLowerCase()}`, keysEn: `${en.toLowerCase()}, buy ${en.toLowerCase()}`,
  metaRu: `${ru} с выделенным IP: быстрая выдача, поддержка 24/7, замена при блокировке.`, metaEn: `${en} with a dedicated IP: instant delivery, 24/7 support, replacement on block.`,
  descRu: `<h2>${ru}</h2><p>Выделенный IP только для вас. Выдача сразу после оплаты, поддержка 24/7.</p><ul><li>HTTP и SOCKS5</li><li>Авторизация по логину или IP</li></ul>`,
  descEn: `<h2>${en}</h2><p>A dedicated IP just for you. Delivered right after payment, 24/7 support.</p><ul><li>HTTP and SOCKS5</li><li>Login or IP authorization</li></ul>`,
  seoRu: `<h2>Зачем покупать ${ru.toLowerCase()}</h2><p>Собственный адрес не делится с другими клиентами, поэтому сайты доверяют ему больше.</p>`,
  seoEn: '',
  image: '', min: 1, step: 1, black: '', white: '',
}));

const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16ZM13.5 6.5l4 4"/>');
const DEL = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kindOf = (t) => (t.kind === 'license' ? 'Лицензия ПО' : t.mobile ? 'Мобильные' : 'Серверные');

const FILTERS = [
  ['all', 'Все', () => true],
  ['on', 'Активные', (t) => !t.hidden],
  ['hidden', 'Скрытые', (t) => t.hidden],
];
let filter = 'all';
let query = '';

export function mountTypes(root) {
  root.innerHTML = `<div data-list>
    <div class="ty-bar">
      <div class="ty-chips" role="group" aria-label="Фильтр типов" data-filters></div>
      <label class="px-search ty-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Название, txtid или ID" aria-label="Поиск типа" data-search /></label>
      <button type="button" class="btn btn--primary ty-add" data-add><i class="btn-plus" aria-hidden="true"></i>Добавить тип</button>
    </div>
    <section class="lk-card ty-card" aria-label="Типы товаров">
      <table class="ty-table"><thead><tr><th scope="col">ID</th><th scope="col">Название</th><th scope="col">Txtid</th><th scope="col">Активен</th><th scope="col"><span class="sr-only">Действия</span></th></tr></thead><tbody data-rows></tbody></table>
      <div class="ba-empty" data-empty hidden><p>Ничего не нашлось</p><button type="button" class="btn lk-btn2" data-reset>Показать все</button></div>
    </section>
  </div>
  <div data-page hidden></div>
  <dialog class="ba-dialog px-dialog sv-dialog" data-dialog aria-labelledby="ty-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-dialog]');

  const found = () => {
    const q = query.trim().toLowerCase();
    return list.filter((t) => FILTERS.find((f) => f[0] === filter)[2](t) && (!q || `${t.id} ${t.nameRu} ${t.nameEn} ${t.txtid}`.toLowerCase().includes(q)));
  };
  const act = (kind, ic, label, t) => `<button type="button" class="sv-act${kind === 'del' ? ' is-del' : ''}" data-act="${kind}" title="${label}" aria-label="${label}: ${esc(t.nameRu)}">${ic}</button>`;
  const row = (t) => `<tr data-id="${t.id}"${t.hidden ? ' class="is-hidden"' : ''}>
    <td class="ty-id">${t.id}</td>
    <td class="ty-name"><a href="#types/edit/${t.id}" title="${esc(t.nameRu)}">${esc(t.nameRu)}</a><small class="ty-kind${t.kind === 'license' ? ' is-lic' : ''}">${kindOf(t)}${t.hidden ? ' · скрыт' : ''}</small></td>
    <td class="ty-txt"><code>${esc(t.txtid)}</code></td>
    <td class="ty-sw"><button type="button" class="sv-sw" role="switch" aria-checked="${!t.hidden}" aria-label="Активен: ${esc(t.nameRu)}" title="${t.hidden ? 'Скрыт — показать в каталоге' : 'Активен — скрыть'}" data-toggle></button></td>
    <td class="ty-acts"><div><a class="ty-price" href="#types/prices/${t.id}">${t.kind === 'license' ? 'Тариф' : 'Цены'}</a>${act('edit', EDIT, 'Изменить', t)}${act('del', DEL, 'Удалить', t)}</div></td>
  </tr>`;

  function render() {
    $('[data-filters]').innerHTML = FILTERS.map(([id, t, f]) => `<button type="button" class="ba-chip" data-filter-id="${id}" aria-pressed="${filter === id}">${t}<b>${list.filter(f).length}</b></button>`).join('');
    const rows = found();
    $('[data-rows]').innerHTML = rows.map(row).join('');
    $('.ty-table').hidden = !rows.length;
    $('[data-empty]').hidden = !!rows.length;
  }

  const head = (title) => `<header class="ba-form__head"><div><h2 class="lk-card__title" id="ty-d-title">${title}</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;
  function openDelete(t) {
    dialog.innerHTML = `<form class="px-form" data-delete="${t.id}">${head('Удалить тип?')}<p class="sv-warn">«${esc(t.nameRu)}» пропадёт из каталога вместе с ценами. Вернуть будет нельзя. Если тип нужен позже — лучше скройте его.</p>
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close autofocus>Отмена</button><button type="submit" class="btn btn--primary sv-danger">Удалить</button></footer></form>`;
    dialog.showModal();
  }
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    list = list.filter((t) => t.id !== Number(e.target.dataset.delete));
    dialog.close();
    render();
    toast('Тип удалён');
  });

  // #types — список, #types/new, #types/edit/ID, #types/prices/ID
  function route() {
    const [, mode, id] = location.hash.split('/');
    const type = mode === 'edit' || mode === 'prices' ? list.find((t) => t.id === Number(id)) : null;
    const open = !!type || mode === 'new';
    $('[data-list]').hidden = open;
    $('[data-page]').hidden = !open;
    const title = document.querySelector('[data-admin-title]');
    if (!open) {
      $('[data-page]').innerHTML = '';
      render();
      return;
    }
    if (mode === 'prices') {
      typePrices($('[data-page]'), {
        type,
        onSave(data) {
          Object.assign(type, data);
          location.hash = '#types';
          toast('Цены сохранены');
        },
      });
      title.textContent = `${type.kind === 'license' ? 'Тариф' : 'Цены'} — ${type.nameRu}`;
    } else {
      typeForm($('[data-page]'), {
        type,
        list,
        onSave(data) {
          if (type) Object.assign(type, data);
          else list.push({ id: Math.max(...list.map((t) => t.id)) + 1, ...data });
          location.hash = '#types';
          toast(type ? 'Сохранено' : 'Тип добавлен');
        },
      });
      title.textContent = type ? type.nameRu : 'Новый тип';
    }
    document.title = `${title.textContent} — Админка`;
    scrollTo(0, 0);
  }

  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    const t = list.find((x) => x.id === Number(get('tr[data-id]')?.dataset.id));
    if (get('[data-add]')) location.hash = '#types/new';
    if (e.target === dialog || get('[data-close]')) dialog.close();
    if (get('[data-filter-id]')) {
      filter = get('[data-filter-id]').dataset.filterId;
      render();
    }
    if (get('[data-reset]')) {
      filter = 'all';
      query = $('[data-search]').value = '';
      render();
    }
    const sw = get('[data-toggle]');
    if (sw) {
      t.hidden = !t.hidden;
      sw.setAttribute('aria-checked', !t.hidden); // строку не перерисовываем: она не должна убегать из-под курсора
      sw.closest('tr').classList.toggle('is-hidden', t.hidden);
      sw.closest('tr').querySelector('.ty-kind').textContent = `${kindOf(t)}${t.hidden ? ' · скрыт' : ''}`;
      $('[data-filters]').querySelectorAll('b').forEach((b, i) => (b.textContent = list.filter(FILTERS[i][2]).length));
      toast(t.hidden ? `«${t.nameRu}» скрыт` : `«${t.nameRu}» снова в каталоге`);
    }
    const what = get('[data-act]')?.dataset.act;
    if (what === 'edit') location.hash = `#types/edit/${t.id}`;
    if (what === 'del') openDelete(t);
  });
  $('[data-search]').addEventListener('input', (e) => {
    query = e.target.value;
    render();
  });
  return route;
}
