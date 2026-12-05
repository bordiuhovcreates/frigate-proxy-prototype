import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';

const MODULES = ['PSUnitPay', 'PSCryponator', 'PSFreeKassa', 'PSPokupo', 'PSWebMoney', 'PSYandexMoney', 'PSQiwi', 'PSYandexMoneyCards', 'PSWebmoneyAuto', 'PSInterKassa', 'PrivateWallet', 'PSDigiseller', 'PSTinkoff', 'PSTinkoffApi', 'PSHeleket', 'PSVolet'];
const SEED = [
  ['Личный Кошелёк', 'Private Wallet', 'PrivateWallet', 0, ''], ['СБП', 'Fast payment system', 'PSTinkoff', 5, 'lk'], ['СБП', 'Fast payment system', 'PSFreeKassa', 10, ''], ['VISA/MasterCard/MIR - RUB', 'VISA/MasterCard/MIR - RUB', 'PSTinkoff', 5, 'lk'], ['Безналичный расчёт', 'Cashless payment', 'PSTinkoffApi', 6, 'lk'], ['Криптовалюта', 'Cryptocurrency', 'PSHeleket', 6.5, ''], ['Криптовалюта', 'Cryptocurrency', 'PSFreeKassa', 6.5, 'lk'], ['ЮMoney', 'ЮMoney', 'PSYandexMoney', 5, 'lk'], ['SberPay', 'SberPay', 'PSYandexMoney', 5, 'lk'], ['WebMoney WMT', 'WebMoney WMT', 'PSWebmoneyAuto', 10, 'lk'], ['WebMoney WMZ', 'WebMoney WMZ', 'PSWebmoneyAuto', 30, 'lk'], ['FKWallet RUB', 'FKWallet RUB', 'PSFreeKassa', 5, 'lk'], ['FKWallet USD', 'FKWallet USD', 'PSFreeKassa', 5, 'lk'], ['Volet', 'Volet', 'PSVolet', 5, 'lk'], ['Oplata.info (+10 способов оплаты)', 'Oplata.info (+10 payment methods)', 'PSDigiseller', 0, ''], ['Личный Кошелёк (email)', 'Private Wallet (email)', 'PrivateWallet', 0, 'partner'], ['Безналичный расчёт (ИНН)', 'Cashless payment (TIN)', 'PSUnitPay', 0, 'partner'], ['USDT TRC20 — комиссия 3 USDT', 'USDT TRC20 — 3 USDT fee', 'PSUnitPay', 0, 'partner'], ['СБП (банк и номер тел.)', 'Fast payment system', 'PSUnitPay', 5, 'partner'], ['VISA/MasterCard/MIR (номер карты) - RUB', 'VISA/MasterCard/MIR (card number) - RUB', 'PSUnitPay', 5, 'partner'], ['Система Быстрых Платежей', 'Fast payment system', 'PSDigiseller', 0, ''], ['Qiwi (номер тел.)', 'Qiwi (phone number)', 'PSUnitPay', 4, ''], ['Perfect Money (oplata.info)', 'Perfect Money (oplata.info)', 'PSDigiseller', 0, ''], ['Qiwi (robokassa.ru)', 'Qiwi (robokassa.ru)', 'PSDigiseller', 0, ''], ['AdvCash (oplata.info)', 'AdvCash (oplata.info)', 'PSDigiseller', 0, ''], ['Payeer (oplata.info)', 'Payeer (oplata.info)', 'PSDigiseller', 0, ''], ['Ethereum (freekassa.ru)', 'Ethereum (freekassa.ru)', 'PSFreeKassa', 0, ''], ['Litecoin (freekassa.ru)', 'Litecoin (freekassa.ru)', 'PSFreeKassa', 0, ''], ['Bitcoin Cash (freekassa.ru)', 'Bitcoin Cash (freekassa.ru)', 'PSFreeKassa', 0, ''], ['Bitcoin (freekassa.ru)', 'Bitcoin (freekassa.ru)', 'PSFreeKassa', 0, ''], ['TRX (freekassa.ru)', 'TRX (freekassa.ru)', 'PSFreeKassa', 0, ''], ['Tron (oplata.info)', 'Tron (oplata.info)', 'PSDigiseller', 0, ''], ['USDT TRC20 (freekassa.ru)', 'USDT TRC20 (freekassa.ru)', 'PSFreeKassa', 0, ''], ['Криптовалюта', 'Cryptocurrency', 'PSHeleket', 0, ''], ['Binance (freekassa.ru)', 'Binance (freekassa.ru)', 'PSFreeKassa', 0, ''],
];
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const FILTERS = [['all', 'Все'], ['site', 'На сайте'], ['client', 'В кабинете'], ['partner', 'Партнёрам']];
let records = SEED.map(([ru, en, module, fee, flags], i) => ({ id: i + 1, ru, en, module, fee, code: '', icon: '', ruOn: i < 15, enOn: i < 15, client: flags.includes('lk'), partner: flags.includes('partner') }));
let filter = 'all'; let query = '';

export function mountPayments(root) {
  root.innerHTML = `<div class="ap lk-card" data-list>

    <div class="ap-tools"><div class="ap-search"><span>${icon('search')}</span><input class="input" type="search" placeholder="Поиск по названию или классу" aria-label="Поиск платёжной системы" data-search><button type="button" class="ap-clear" data-clear aria-label="Очистить поиск" hidden>${icon('close')}</button></div><button class="btn btn--primary ap-add" type="button" data-add><i class="btn-plus" aria-hidden="true"></i> Добавить систему</button></div>
    <div class="ap-filterbar"><div class="ap-filters" role="group" aria-label="Фильтр платёжных систем" data-filters></div></div>
    <section class="ap-list" aria-label="Платёжные системы"><div class="ap-columns" aria-hidden="true"><span>Название RU / EN</span><span>Класс системы</span><span>Надбавка</span><span>Где показывается</span><span>Действия</span></div><div data-rows></div><div class="ap-empty" data-empty hidden>Ничего не найдено. Измените запрос или фильтр.</div></section><nav class="ba-pager ap-pager" aria-label="Страницы платёжных систем" data-pager></nav>
  </div><section class="ap-form-view" data-form hidden></section>
  `;
  const $ = (s) => root.querySelector(s);
  let page = 1;
  let perPage = 8;
  const phone = matchMedia('(max-width: 767px)');
  function fit() {
    if (root.hidden || $('[data-list]').hidden) return;
    const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    const available = Math.min(innerHeight, $('[data-list]').getBoundingClientRect().bottom) - $('.ap-columns').getBoundingClientRect().bottom - 100 * scale;
    const next = phone.matches ? 8 : Math.max(1, Math.floor(available / (84 * scale)));
    if (next !== perPage) { perPage = next; render(); }
  }
  addEventListener('resize', fit);
  const visible = () => records.filter((x) => filter === 'all' || (filter === 'site' ? x.ruOn || x.enOn : filter === 'client' ? x.client : x.partner)).filter((x) => !query || `${x.ru} ${x.en} ${x.module} ${x.code}`.toLowerCase().includes(query.trim().toLowerCase()));
  const card = (x) => `<article class="ap-row"><div class="ap-row__main"><div class="ap-name">${esc(x.ru)}</div>${x.en ? `<div class="ap-en">${esc(x.en)}</div>` : ''}</div><div class="ap-meta"><span class="ap-meta__label">Класс системы</span><code>${esc(x.module)}</code></div><div class="ap-fee"><span class="ap-meta__label">Надбавка</span><strong>${Number(x.fee).toLocaleString('ru-RU', { maximumFractionDigits: 2 })}%</strong></div><div class="ap-tags"><span class="ap-meta__label">Где показывается</span>${x.ruOn || x.enOn ? `<span class="ap-visibility">Сайт · ${[x.ruOn && 'RU', x.enOn && 'EN'].filter(Boolean).join(' / ')}</span>` : ''}${x.client ? '<span class="ap-tag">Кабинет</span>' : ''}${x.partner ? '<span class="ap-tag">Выплаты партнёрам</span>' : ''}${!x.ruOn && !x.enOn && !x.client && !x.partner ? '<span class="ap-visibility--off">Не показывается</span>' : ''}</div><button type="button" class="btn lk-btn2 ap-edit" data-edit="${x.id}" aria-label="Изменить: ${esc(x.ru)}">Изменить</button></article>`;
  function render() {
    $('[data-filters]').innerHTML = FILTERS.map(([id, label]) => `<button type="button" class="ap-filter" data-filter="${id}" aria-pressed="${filter === id}">${label}<b>${records.filter((x) => id === 'all' || (id === 'site' ? x.ruOn || x.enOn : id === 'client' ? x.client : x.partner)).length}</b></button>`).join('');
    const items = visible();
    const pages = Math.max(1, Math.ceil(items.length / perPage));
    page = Math.min(page, pages);
    $('[data-rows]').innerHTML = items.slice((page - 1) * perPage, page * perPage).map(card).join('');
    const slots = pages <= 7 ? Array.from({length:pages}, (_,i) => i+1) : [...new Set([1, ...Array.from({length:5}, (_,i) => Math.max(2, Math.min(pages-5, page-2))+i), pages])];
    const pageButton = (n, label, content) => '<button type="button" class="ba-page' + (typeof content === 'number' ? '' : ' ba-page--arrow') + '" data-ap-page="' + n + '" aria-label="' + label + '"' + (n < 1 || n > pages ? ' disabled aria-disabled="true"' : '') + (typeof content === 'number' && n === page ? ' aria-current="page"' : '') + '>' + content + '</button>';
    $('[data-pager]').innerHTML = '<p class="ba-pager__count" aria-live="polite">' + (items.length ? 'Способы ' + ((page - 1) * perPage + 1) + '–' + Math.min(page * perPage, items.length) + ' из ' + items.length : 'Нет способов') + '</p><div class="ba-pager__pages">' + (pages > 1 ? pageButton(page-1, 'Предыдущая страница', icon('arrowLeft')) + slots.map((n,i) => (i && n - slots[i-1] > 1 ? '<span class="ba-page" aria-hidden="true">…</span>' : '') + pageButton(n, 'Страница ' + n, n)).join('') + pageButton(page+1, 'Следующая страница', icon('arrowRight')) : '') + '</div>'; $('[data-empty]').hidden = !!items.length; $('[data-rows]').hidden = !items.length;
    $('[data-filters]').querySelectorAll('[data-filter]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  }
  const field = (label, name, val, type = 'text', hint = '') => `<label class="ap-field"><span>${label}</span><input class="input" name="${name}" type="${type}" value="${esc(val)}" ${hint ? `placeholder="${hint}"` : ''} ${name === 'fee' ? 'step="0.01" min="0"' : ''}></label>`;
  function form(x = null) {
    const entry = x || { ru: '', en: '', fee: 0, module: '', code: '', icon: '', ruOn: false, enOn: false, client: false, partner: false };
    $('[data-list]').hidden = true; const view = $('[data-form]'); view.hidden = false;
    const toggle = (key, title, desc) => `<label class="ap-toggle"><input type="checkbox" name="${key}" ${entry[key] ? 'checked' : ''}><span class="ap-toggle__mark" aria-hidden="true">${icon('check')}</span><span><b>${title}</b></span></label>`;
    view.innerHTML = `<button class="ap-back" type="button" data-back>${icon('arrowLeft')}<span>К списку систем</span></button><div class="ap-form-head"><h2>${x ? 'Редактирование системы' : 'Новая платёжная система'}</h2></div><form class="ap-form" data-save>
      <section class="ap-section"><h3>Названия и параметры</h3><div class="ap-fields">${field('Название на русском', 'ru', entry.ru)}${field('Название на английском', 'en', entry.en)}${field('Надбавка, %', 'fee', entry.fee, 'number')}<div class="ap-field"><span id="ap-module-label">Класс платёжной системы</span><input type="hidden" name="module" value="${esc(entry.module)}"><button type="button" class="input ap-module" data-module aria-labelledby="ap-module-label ap-module-value" aria-haspopup="dialog"><span id="ap-module-value">${esc(entry.module) || 'Выберите класс'}</span>${icon('chevron')}</button></div>${field('Код системы', 'code', entry.code, 'text', 'Например: tinkoff')}${field('Файл иконки', 'icon', entry.icon, 'text', 'Например: payment-img-1.svg')}</div></section>
      <section class="ap-section"><h3>Где показывать</h3><div class="ap-toggles">${toggle('ruOn', 'Русская версия', 'Показывать способ оплаты на русском')}${toggle('enOn', 'Английская версия', 'Показывать способ оплаты на английском')}${toggle('client', 'Личный кабинет клиента', 'Доступен для пополнения баланса')}${toggle('partner', 'Выплаты партнёрам', 'Доступен в форме выплаты партнёру')}</div></section>
      <footer class="ap-form-actions"><button class="btn lk-btn2" type="button" data-back>Отмена</button><button class="btn btn--primary" type="submit">Сохранить систему</button></footer></form>`;
    view.querySelector('[data-module]').addEventListener('click', (e) => {
      const button = e.currentTarget;
      openMenu(button, 'Класс платёжной системы', MODULES, view.querySelector('[name="module"]').value, (value) => {
        view.querySelector('[name="module"]').value = value;
        view.querySelector('#ap-module-value').textContent = value;
      }, { fit: true });
    });
    view.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', back)); view.querySelector('[data-save]').addEventListener('submit', (e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const saved = { ...entry, ru: fd.get('ru').trim(), en: fd.get('en').trim(), fee: Number(fd.get('fee')) || 0, module: fd.get('module'), code: fd.get('code').trim(), icon: fd.get('icon').trim(), ruOn: fd.has('ruOn'), enOn: fd.has('enOn'), client: fd.has('client'), partner: fd.has('partner') }; if (!saved.ru || !saved.module) { toast('Укажите название и класс системы'); return; } if (x) Object.assign(x, saved); else records.unshift({ ...saved, id: Math.max(0, ...records.map((r) => r.id)) + 1 }); back(); toast(x ? 'Изменения сохранены' : 'Система добавлена'); });
    view.querySelectorAll('.ap-toggle input').forEach((el) => el.addEventListener('change', () => el.closest('.ap-toggle').classList.toggle('is-on', el.checked)));
    view.querySelectorAll('.ap-toggle input:checked').forEach((el) => el.closest('.ap-toggle').classList.add('is-on')); view.querySelector('input[name="ru"]')?.focus();
  }
  function back() { $('[data-form]').hidden = true; $('[data-list]').hidden = false; render(); requestAnimationFrame(fit); }
  root.addEventListener('click', (e) => { if (e.target.closest('[data-clear]')) { query = ''; page = 1; $('[data-search]').value = ''; $('[data-clear]').hidden = true; render(); $('[data-search]').focus(); } const pg = e.target.closest('[data-ap-page]'); if (pg) { page = Number(pg.dataset.apPage); render(); } const f = e.target.closest('[data-filter]'); if (f) { filter = f.dataset.filter; page = 1; render(); } const edit = e.target.closest('[data-edit]'); if (edit) form(records.find((r) => r.id === Number(edit.dataset.edit))); if (e.target.closest('[data-add]')) form(); });
  $('[data-search]').addEventListener('input', (e) => { query = e.target.value; page = 1; $('[data-clear]').hidden = !query; render(); });
  render();
  return () => requestAnimationFrame(fit);
}
