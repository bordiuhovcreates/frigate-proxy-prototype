import data from '../data.json';
import { icon } from '../icons.js';
import { mountShell, toast, BALANCE } from './shell.js';

mountShell('farm');

// Значок копирования тот же, что в proxy.js
const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const COPY = svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h.5"/>');

const $ = (s, r = document) => r.querySelector(s);
const rub = (n) => `${new Intl.NumberFormat('ru-RU').format(n)} ₽`;
const modems = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'модем' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'модема' : 'модемов'}`;

/* ---------- Вымышленные лицензии. ?state=empty — нет ни одной, ?state=many — длинный список, ?state=all — ещё действующая и истёкшая (вид вымышлен), ?state=one — только демо,
   n — номер покупки, order — номер заказа (у бесплатного демо его нет). ?state=paid — демо ещё не брали. Версия, SHA-256 и адреса — со старого кабинета ---------- */
const F = data.farm;
const DEMO_MODEMS = 10;
const ADMIN = 'frigate_admin';
const SITE = 'https://frigate-proxy.ru/ru';
const MIN = F.minModems;
const MAX = F.maxModems;
const PANEL = 'https://proxyfarm.local:8080';
const VERSION = '1.12.64-console-r1';
const SHA = '77243967ba0565783955ccb8a653179daa91c27fa39985825d027e7bf1821c72';
const EMAIL = 'user@example.com';
// status: unpaid → activate → wait → active → expired
const ALL = [
  { n: 32, order: 500713, modems: 10, term: '30 дней', at: '04.12.2026, 00:35', sum: 1000, status: 'unpaid' },
  { n: 31, order: 500712, modems: 10, term: '30 дней', at: '04.12.2026, 00:33', sum: 1000, status: 'unpaid' },
  { n: 30, demo: true, modems: 10, term: '7 дней', at: '04.12.2026, 00:10', status: 'activate' },
  { n: 28, order: 500655, modems: 25, term: '30 дней', at: '28.11.2026, 14:32', status: 'active', until: '28.12.2026', left: 'Осталось 24 дня', print: '4e91c07ab25d63f81094be7d52ac86f3', key: 'PF-7K2M-X94D-LQ8T-3VHA-Z6RN' },
  { n: 17, order: 500214, modems: 10, term: '30 дней', at: '02.10.2026, 11:05', status: 'expired', until: '02.11.2026', print: '4e91c07ab25d63f81094be7d52ac86f3', key: 'PF-D81C-PW5E-6JXU-N2GY-K47B' },
];
const state = new URLSearchParams(location.search).get('state');
const items = state === 'many' ? [...ALL, ...Array.from({ length: 9 }, (_, i) => ({ ...ALL[4], n: 16 - i, order: 500213 - i }))] : state === 'empty' ? [] : state === 'one' ? ALL.slice(2, 3) : state === 'paid' ? ALL.slice(3) : state === 'all' ? ALL : ALL.slice(0, 3);
const NOW = new Date(2026, 11, 4);
let balance = BALANCE;
let nextN = 33;
let nextOrder = 500714;
const STATUS = {
  unpaid: ['clock', 'Ожидает оплаты'],
  activate: ['clock', 'Нужна активация'],
  wait: ['clock', 'Ключ готовится'],
  active: ['checkCircle', 'Действует', 'is-ok'],
  expired: ['ban', 'Срок истёк', 'is-off'],
};
const name = (l) => (l.demo ? 'Демо ProxyFarm' : l.of ? 'Продление лицензии' : l.status === 'unpaid' ? 'Новая лицензия ProxyFarm' : 'Лицензия ProxyFarm');
const tileSub = (l) => `Покупка ${l.n}${l.order ? ` · заказ ${l.order}` : ''}`;
const numbers = (l) => `покупка ${l.n}${l.order ? ` · заказ ${l.order}` : ''}`;
const badge = (l) => {
  const [ic, t, cls = ''] = STATUS[l.status];
  return `<span class="lk-badge ${cls}">${icon(ic)}${t}</span>`;
};

/* ---------- Список ---------- */
const phone = matchMedia('(max-width: 767px)');
const opened = () => items.find((l) => String(l.n) === location.hash.slice(1));
const current = () => opened() || (phone.matches ? null : items[0]);
const demoText = `${F.trialDays} дней, до ${DEMO_MODEMS} модемов, один раз на аккаунт`;
function render() {
  const cur = current();
  const none = !items.length;
  $('[data-app]').hidden = none;
  $('[data-start]').hidden = !none;
  $('.fm-top .btn').hidden = none;
  document.body.classList.toggle('is-open', !!opened());
  if (none) {
    renderStart();
    return;
  }
  const group = (title, ...st) => {
    const list = items.filter((l) => st.includes(l.status));
    if (!list.length) return '';
    return `<h2 class="fm-group">${title}<b>${list.length}</b></h2>${list
      .map((l) => `<a class="fm-tile" href="#${l.n}"${l === cur ? ' aria-current="true"' : ''}><b>${l.demo ? name(l) : `${l.of ? 'Продление, ' : ''}${modems(l.modems)}, ${l.term}`}</b><span class="fm-tile__sub">${tileSub(l)}</span>${badge(l)}</a>`)
      .join('')}`;
  };
  const top = $('.fm-scroll')?.scrollTop || 0;
  $('[data-tiles]').innerHTML =
    '<div class="fm-scroll">' +
    group('Оплата и активация', 'unpaid', 'activate', 'wait') +
    group('Мои лицензии', 'active', 'expired') +
    '</div>' +
    (items.some((l) => l.demo)
      ? ''
      : `<div class="fm-demo"><b>Бесплатное демо</b><p>${demoText}</p><button type="button" class="btn lk-btn2" data-demo>Получить демо</button></div>`) +
    '<p class="fm-help">Есть вопросы? <a class="nt-link" href="./support.html">Написать в поддержку</a></p>';
  // Лицензий много: список листается внутри, выбранная остаётся на виду
  const box = $('.fm-scroll');
  box.scrollTop = top;
  const t = $('[aria-current]', box);
  if (t) {
    const [b, r] = [box.getBoundingClientRect(), t.getBoundingClientRect()];
    if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
    else if (r.top < b.top) box.scrollTop -= b.top - r.top;
  }
  $('[data-pane]').innerHTML = cur ? pane(cur) : '';
  if (cur?.status === 'unpaid') payState(cur);
  const el = $('#fm-print');
  if (el) {
    el.value = cur.draft || '';
    $('[data-len]').textContent = `${el.value.length} / 32`;
  }
}

/* ---------- Выбранная лицензия ---------- */
const copyBtn = (text, label) => `<button type="button" class="px-ic" data-copy="${text}" aria-label="Скопировать: ${label}">${COPY}</button>`;
const row = (label, value, act = '') => `<div class="pf-row"><p class="pf-row__label">${label}</p><p class="pf-row__value">${value}</p>${act}</div>`;
const cut = (t) => `<span class="fm-cut">${t}</span>`;
const rows = (...r) => `<div class="pf-rows">${r.join('')}</div>`;
const head = (l) =>
  `<header class="fm-head${l.guide ? ' is-guide' : ''}"><button type="button" class="px-back" data-back aria-label="Назад">${icon('arrowLeft')}</button>
    <div><h2 class="lk-card__title" tabindex="-1">${name(l)}</h2><p>${modems(l.modems)} · ${l.term}${l.status === 'unpaid' ? ` · ${rub(l.sum)}` : ''}<span class="fm-ord">${numbers(l)} от ${l.at} МСК</span></p></div>${badge(l)}</header>`;

const STEPS = ['Установка', 'Подключение', 'Пароль', 'Вход', 'Ключ'];
const link = (href, text) => `<a class="btn btn--primary" href="${href}" target="_blank" rel="noopener">${text}</a>`;
function step(l, i) {
  if (i === 0)
    return {
      t: 'Установите систему на компьютер фермы',
      p: 'Скачайте образ, запишите его на загрузочную флешку и установите систему с неё.',
      b: rows(row('Версия', VERSION), row('SHA-256', cut(SHA), copyBtn(SHA, 'SHA-256'))),
      a: '<button type="button" class="btn btn--primary" data-iso>Скачать установочный ISO</button>',
    };
  if (i === 1)
    return {
      t: 'Подключите коробку к интернету',
      b: '<ol class="fm-ol"><li>Извлеките загрузочную флешку и запустите установленную систему.</li><li>Соедините основной сетевой порт коробки с роутером, где есть интернет.</li><li>Дождитесь первого запуска и регистрации коробки.</li></ol>',
    };
  if (i === 2) {
    const msg = `Аккаунт ${EMAIL}, покупка ${l.n}`;
    return {
      t: 'Получите стартовый пароль панели',
      p: 'Пароль создаётся автоматически для вашей коробки, его передаст администратор. Отправьте ему в Telegram эти данные. Если на экране коробки видно имя вида «proxyfarm-…», пришлите и его.',
      b: rows(row('Сообщение', `<span>${msg}</span>`, copyBtn(msg, 'сообщение')), row('Администратор', `@${ADMIN}`)),
      a: link(`https://t.me/${ADMIN}`, 'Написать в Telegram'),
    };
  }
  if (i === 3)
    return {
      t: 'Войдите в панель коробки',
      p: 'Откройте адрес на компьютере в той же локальной сети. Пароль панели не совпадает с паролем кабинета, после входа смените его на свой.',
      b: rows(row('Адрес', cut(PANEL), copyBtn(PANEL, 'адрес панели')), row('Логин', 'admin', copyBtn('admin', 'логин')), row('Пароль', 'Стартовый, из Telegram')),
      a: link(PANEL, 'Открыть панель'),
    };
  if (l.key)
    return {
      t: 'Активируйте ключ в панели',
      p: 'Если лицензия не подтянулась сама, вставьте ключ в разделе «Помощь» панели коробки.',
      b: rows(row('Ключ', cut(l.key), copyBtn(l.key, 'ключ'))),
    };
  if (l.status === 'wait')
    return {
      t: 'Ключ готовится',
      p: 'Он появится здесь. Скопируйте его и активируйте в разделе «Помощь» панели, если лицензия не подтянется сама.',
      b: rows(row('Отпечаток', cut(l.print), copyBtn(l.print, 'отпечаток')), row('Срок', `${l.term} с выпуска ключа`)),
    };
  return {
    t: 'Запросите ключ для устройства',
    p: `В панели коробки откройте «Помощь», скопируйте «Отпечаток оборудования» и вставьте сюда. Срок (${l.term}) начнётся, когда ключ будет выпущен.`,
    b: `<form class="pf-field fm-print" novalidate data-print><label for="fm-print">Отпечаток оборудования</label>
      <span class="fm-print__in"><input class="input" id="fm-print" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="32 символа" aria-describedby="fm-print-err" /><i aria-hidden="true" data-len></i></span>
      <span class="field__error" id="fm-print-err" role="alert"></span><button type="submit" class="btn btn--primary">Запросить ключ для устройства</button></form>`,
  };
}
const support = '<p>Есть вопросы? <a class="nt-link" href="./support.html">Написать в поддержку</a></p>';
const help = (t) => `<p>${t} <a class="nt-link" href="https://t.me/${ADMIN}" target="_blank" rel="noopener">@${ADMIN}</a></p>`;
function guide(l) {
  l.step ??= l.status === 'wait' ? 4 : 0;
  const i = l.step;
  const s = step(l, i);
  const last = STEPS.length - 1;
  return `<ol class="fm-steps" aria-label="Шаги активации">${STEPS.map(
    (t, k) => `<li><button type="button" data-step="${k}"${k === i ? ' aria-current="step"' : ''} aria-label="Шаг ${k + 1}: ${t}"><i>${k + 1}</i><span>${t}</span></button></li>`
  ).join('')}</ol>
  <div class="fm-step"><p class="fm-step__n">Шаг ${i + 1} из ${STEPS.length}</p><h3>${s.t}</h3>${s.p ? `<p class="lk-text">${s.p}</p>` : ''}${s.b}${s.a ? `<div class="fm-step__act">${s.a}</div>` : ''}</div>
  <footer class="fm-foot">${help('Не получается?')}<div><button type="button" class="btn lk-btn2" data-step="${i - 1}"${i ? '' : ' aria-disabled="true"'}>Назад</button><button type="button" class="btn lk-btn2" data-step="${i + 1}"${i < last ? '' : ' aria-disabled="true"'}>Дальше</button></div></footer>`;
}
function info(l) {
  const on = l.status === 'active';
  const eye = `<span class="px-ics"><button type="button" class="px-ic" data-eye aria-label="${l.show ? 'Скрыть' : 'Показать'} ключ">${icon(l.show ? 'eyeOff' : 'eye')}</button>${copyBtn(l.key, 'ключ')}</span>`;
  return `<div class="pf-rows fm-info">
    ${row('Ключ', cut(l.show ? l.key : '••••••••••••••••'), eye)}
    ${row('Отпечаток', cut(l.print), copyBtn(l.print, 'отпечаток'))}
    ${row('Модемы', l.modems)}
    ${row(on ? 'Действует до' : 'Действовала до', `${l.until}${l.left ? `<small>${l.left}</small>` : ''}`)}
  </div>
  <footer class="fm-foot">${support}<div>${
    on
      ? '<button type="button" class="btn lk-btn2" data-guide>Инструкция и образ</button>'
      : ''
  }<button type="button" class="btn btn--primary" data-renew="${l.n}" aria-haspopup="dialog">Продлить</button></div></footer>`;
}
/* Оплата: с баланса или другим способом. Комиссии и список — со старого кабинета (терминала там нет) */
const FEE = { sbp: 5, card: 5, crypto: 6.5, yoomoney: 5, sberpay: 5, wmt: 10, wmz: 30, volet: 5 };
const feeOf = (id) => FEE[id] ?? 5;
const feeSum = (l, id) => Math.round(l.sum * feeOf(id)) / 100;
const methods = [...data.payments.methods, ...data.payments.extra].filter((m) => m.id !== 'terminal');
const MAIN = 3;
function pay(l) {
  l.method ??= 'balance';
  const tile = (id, inner, i) =>
    `<label class="ba-method${i > MAIN ? ' ba-method--extra' : ''}${i ? '' : ' fm-own'}"><input type="radio" name="method" value="${id}"${id === l.method ? ' checked' : ''} /><span>${inner}</span></label>`;
  const lack = l.sum - balance;
  const way = (m, i) => tile(m.id, `${icon(m.icon)}${m.label || m.full}<small>+${rub(feeSum(l, m.id))}</small>`, i + 1);
  return `${l.of ? '' : `<ol class="fm-way" aria-label="Порядок">${['Оплата', 'Активация', 'Готово'].map((t, i) => `<li${i ? '' : ' aria-current="step"'}><i>${i + 1}</i>${t}</li>`).join('')}</ol>`}
  <form class="fm-pay" novalidate data-pay>
    <fieldset class="ba-set"><legend>Способ оплаты</legend><div class="ba-methods">${tile('balance', `${icon('card')}Баланс ${rub(balance)}<small>${lack > 0 ? `не хватает ${rub(lack)}` : 'без комиссии'}</small>`, 0)}${methods.map(way).join('')}
      <button type="button" class="ba-more" data-more-methods aria-expanded="${!!l.allMethods}">${l.allMethods ? 'Свернуть' : `Ещё ${methods.length - MAIN}`}</button></div></fieldset>
    <div class="fm-sum"><dl class="ba-total px-total"><div><dt>${l.of ? 'Продление' : 'Лицензия'}</dt><dd>${rub(l.sum)}</dd></div><div><dt data-fee-t></dt><dd data-fee></dd></div><div class="ba-total__main"><dt>К оплате</dt><dd data-total></dd></div></dl>
    <label class="pf-consent ba-consent" data-consent><input type="checkbox" data-agree${l.agree ? ' checked' : ''} /><span class="pf-consent__box">${icon('check')}</span><span>Принимаю <a class="nt-link" href="${SITE}/usloviya-ispolzovaniya" target="_blank" rel="noopener">условия использования</a></span></label>
    <button type="submit" class="btn btn--primary" data-pay-btn></button></div></form>`;
}
function payState(l) {
  const own = l.method === 'balance';
  const lack = l.sum - balance;
  const fee = own ? 0 : feeSum(l, l.method);
  $('[data-fee-t]').textContent = own ? (lack > 0 ? 'Не хватает' : 'Останется на балансе') : `Комиссия ${String(feeOf(l.method)).replace('.', ',')} %`;
  $('[data-fee]').textContent = own ? rub(Math.abs(lack)) : rub(fee);
  $('[data-total]').textContent = rub(l.sum + (own ? 0 : fee));
  $('[data-fee]').parentNode.classList.toggle('is-lack', own && lack > 0);
  $('[data-pay-btn]').textContent = own && lack > 0 ? 'Пополнить баланс' : `Оплатить ${$('[data-total]').textContent}`;
}
const pane = (l) => head(l) + (l.status === 'unpaid' ? pay(l) : l.key && !l.guide ? info(l) : guide(l));

/* ---------- Покупка ---------- */
const price = (m, p) => Math.round(F.pricePerModem * m * p.months * (1 - (p.discount || 0) / 100));
const buy = { modems: DEMO_MODEMS, plan: F.plans[0].id };
const term = (p) => (p.months === 12 ? '365 дней' : '30 дней'); // названия сроков — как в старом кабинете
const plan = () => F.plans.find((p) => p.id === buy.plan);
const count = () => `<div class="pf-field"><label for="fm-modems">Количество модемов</label><div class="bl-sum"><button type="button" class="btn lk-btn2" data-mod="-1" aria-label="Меньше модемов">−</button><input class="input" id="fm-modems" inputmode="numeric" maxlength="4" autocomplete="off" value="${buy.modems}" data-modems /><button type="button" class="btn lk-btn2" data-mod="1" aria-label="Больше модемов">+</button></div></div>`;
const fields = (l) => `${l ? '' : count()}
  <fieldset class="ba-set"><legend>${l ? 'Продлить на' : 'Срок лицензии'}</legend><div class="px-opts">${F.plans
    .map((p) => `<label class="ba-method"><input type="radio" name="plan" value="${p.id}"${p.id === buy.plan ? ' checked' : ''} /><span>${term(p)}${p.discount ? `<small>−${p.discount} %</small>` : ''}</span></label>`)
    .join('')}</div></fieldset>
  <dl class="ba-total px-total"><div><dt>За модем</dt><dd data-unit></dd></div><div class="ba-total__main"><dt>К оплате</dt><dd data-sum></dd></div></dl>`;
function recount(form) {
  const sum = price(buy.modems, plan());
  $('[data-unit]', form).textContent = `${rub(price(1, plan()))} за ${term(plan())}`;
  $('[data-sum]', form).textContent = rub(sum);
  $('[data-submit]', form).textContent = renewing ? 'Перейти к оплате' : 'Купить лицензию';
  $('[data-mod="-1"]', form)?.setAttribute('aria-disabled', String(buy.modems <= MIN));
  $('[data-mod="1"]', form)?.setAttribute('aria-disabled', String(buy.modems >= MAX));
}
const dialog = $('[data-dialog]');
const sub = 'Софт для вашей прокси-фермы';
const more = `<p class="fm-more"><a class="lk-link" href="../#farm">Возможности и требования<i></i></a></p>`;
let renewing = null;
function openBuy(l) {
  renewing = l || null;
  buy.modems = l ? l.modems : buy.modems;
  dialog.innerHTML = `<form class="px-form" novalidate data-buy>
    <header class="ba-form__head"><div><h2 class="lk-card__title" id="fm-d-title">${l ? 'Продление лицензии' : 'Новая лицензия ProxyFarm'}</h2><p class="px-form__sub">${l ? `Покупка ${l.n}, ${modems(l.modems)}` : sub}</p></div>
      <button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
    <div class="px-form__body">${fields(l)}${l ? '' : more}</div>
    <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close>Отмена</button><button type="submit" class="btn btn--primary" data-submit>Купить лицензию</button></footer>
  </form>`;
  recount($('form', dialog));
  dialog.showModal();
  if (document.activeElement?.matches('.icon-btn')) {
    const title = dialog.querySelector('h2');
    title.tabIndex = -1;
    title.focus();
  }
}
function renderStart() {
  $('[data-start]').innerHTML = `<form class="lk-card fm-buy" novalidate data-buy><h2 class="lk-card__title">Лицензия ProxyFarm</h2><p class="px-form__sub">${sub}</p>
      <div class="px-form__body">${fields()}</div><button type="submit" class="btn btn--primary" data-submit>Купить лицензию</button></form>
    <section class="lk-card fm-try"><h2 class="lk-card__title">Бесплатное демо</h2><p class="px-form__sub">${demoText}</p>
      <ul>${F.benefits.map((b) => `<li>${icon('check')}<span>${b}</span></li>`).join('')}</ul>${more}
      <button type="button" class="btn lk-btn2" data-demo>Получить демо</button></section>`;
  recount($('[data-start] form'));
}
function add(l) {
  const at = new Date();
  l.n = nextN;
  nextN += 1;
  l.at = `${at.toLocaleDateString('ru-RU')}, ${at.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
  items.unshift(l);
  dialog.close();
  history.pushState(null, '', `#${l.n}`);
  render();
  focusHead();
  scrollTo(0, 0);
}
const focusHead = () => $('.fm-head h2')?.focus({ preventScroll: true });

/* ---------- События ---------- */
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.matches('[data-buy]')) {
    add({ of: renewing?.n, order: nextOrder, modems: buy.modems, term: term(plan()), sum: price(buy.modems, plan()), status: 'unpaid' });
    nextOrder += 1;
  }
  if (e.target.matches('[data-pay]')) {
    const l = current();
    if (l.method === 'balance' && l.sum > balance) {
      location.href = './balance.html#topup';
      return;
    }
    if (!l.agree) {
      $('[data-consent]').classList.add('is-error');
      $('[data-agree]').focus();
      toast('Примите условия использования', 'warn');
      return;
    }
    if (l.method !== 'balance') {
      toast('Страница оплаты подключится вместе с сервером', 'warn');
      return;
    }
    balance -= l.sum;
    if (l.of) {
      // Продление оплачено: срок лицензии прибавился, строка покупки больше не нужна
      const base = items.find((x) => x.n === l.of);
      const [d, m, y] = base.until.split('.').map(Number);
      const end = new Date(Math.max(new Date(y, m - 1, d), NOW));
      end.setDate(end.getDate() + parseInt(l.term, 10));
      const days = Math.round((end - NOW) / 864e5);
      Object.assign(base, { until: end.toLocaleDateString('ru-RU'), left: `Осталось ${days} дн.`, status: 'active', term: l.term });
      items.splice(items.indexOf(l), 1);
      history.replaceState(null, '', `#${base.n}`);
      render();
      focusHead();
      scrollTo(0, 0);
      toast(`Лицензия продлена до ${base.until}`);
      return;
    }
    l.status = 'activate';
    render();
    focusHead();
    scrollTo(0, 0);
    toast('Лицензия оплачена, осталось её активировать');
  }
  if (e.target.matches('[data-print]')) {
    const l = current();
    const v = l.draft || '';
    if (!/^[\w-]{32}$/.test(v)) {
      $('#fm-print').setAttribute('aria-invalid', 'true');
      $('#fm-print-err').textContent = !v ? 'Вставьте отпечаток из панели коробки' : v.length !== 32 ? `Нужно 32 символа, сейчас ${v.length}` : 'В отпечатке только латинские буквы и цифры';
      $('#fm-print').focus();
      return;
    }
    l.print = v;
    l.status = 'wait';
    render();
    focusHead();
    toast('Запрос на ключ отправлен');
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'fm-print') {
    const v = e.target.value.replace(/\s/g, '');
    if (v !== e.target.value) e.target.value = v;
    current().draft = v;
    $('[data-len]').textContent = `${v.length} / 32`;
    e.target.removeAttribute('aria-invalid');
    $('#fm-print-err').textContent = '';
  }
  if (e.target.matches('[data-modems]')) {
    const v = e.target.value.replace(/\D/g, '');
    e.target.value = v && Math.min(MAX, Number(v));
    buy.modems = Math.max(MIN, Number(e.target.value)); // меньше минимума поправим, когда поле потеряет фокус
    recount(e.target.form);
  }
  if (e.target.name === 'method') {
    current().method = e.target.value;
    payState(current());
  }
  if (e.target.matches('[data-agree]')) {
    current().agree = e.target.checked;
    $('[data-consent]').classList.remove('is-error');
  }
  if (e.target.name === 'plan') {
    buy.plan = e.target.value;
    recount(e.target.form);
  }
});
document.addEventListener('focusout', (e) => {
  if (e.target.matches('[data-modems]')) e.target.value = buy.modems;
});
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Скопировано');
  } catch {
    toast('Не удалось скопировать', 'error');
  }
}
document.addEventListener('click', (e) => {
  const get = (s) => e.target.closest(s);
  const l = current();
  const st = get('[data-step]');
  if (st && !st.getAttribute('aria-disabled')) {
    const i = [...st.parentNode.children].indexOf(st) + 1;
    const key = st.closest('.fm-steps') ? `.fm-steps [data-step="${st.dataset.step}"]` : `.fm-foot .btn:nth-child(${i})`;
    l.step = Number(st.dataset.step);
    render();
    $(key)?.focus({ preventScroll: true });
    if (phone.matches && !st.closest('.fm-steps')) scrollTo(0, 0);
  }
  if (get('[data-copy]')) copy(get('[data-copy]').dataset.copy);
  if (get('[data-eye]')) {
    l.show = !l.show;
    render();
    $('[data-eye]').focus({ preventScroll: true });
  }
  if (get('[data-guide]')) {
    l.guide = true;
    render();
    focusHead();
  }
  if (get('[data-more-methods]')) {
    l.allMethods = !l.allMethods;
    render();
    $('[data-more-methods]').focus({ preventScroll: true });
  }
  if (get('[data-iso]')) toast('Ссылка на образ подключится вместе с сервером', 'warn');
  if (get('[data-back]')) {
    if (l?.guide) l.guide = false;
    else history.pushState(null, '', location.pathname + location.search);
    render();
    scrollTo(0, 0);
  }
  if (get('[data-new]')) openBuy();
  if (get('[data-renew]')) openBuy(l);
  if (get('[data-demo]')) {
    add({ demo: true, modems: DEMO_MODEMS, term: `${F.trialDays} дней`, status: 'activate' });
    toast('Демо готово, осталось его активировать');
  }
  const mod = get('[data-mod]');
  if (mod) {
    buy.modems = Math.min(MAX, Math.max(MIN, buy.modems + Number(mod.dataset.mod)));
    const form = mod.closest('form');
    $('[data-modems]', form).value = buy.modems;
    recount(form);
  }
  if (e.target === dialog || get('[data-dialog] [data-close]')) dialog.close();
});
function route() {
  items.forEach((l) => {
    l.guide = false;
  });
  const tile = document.activeElement?.closest?.('.fm-tile');
  render();
  if (phone.matches) scrollTo(0, 0);
  if (tile) phone.matches ? focusHead() : $('.fm-tile[aria-current]')?.focus({ preventScroll: true });
}
addEventListener('hashchange', route);
phone.addEventListener('change', route);
route();
