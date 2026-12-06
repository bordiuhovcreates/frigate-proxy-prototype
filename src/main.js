import data from './data.json';
import FAQ from './faq-data.js';
import { bindDigitCode } from './digit-code.js';
import { icon, hydrateIcons, INFO_PATH } from './icons.js';

/* ==========================================================================
   Утилиты
   ========================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const nf = new Intl.NumberFormat('ru-RU');
const rub = (n) => `${nf.format(Math.round(n))} ₽`;
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
const plural = (n, [one, few, many]) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
};
const formatDate = (iso) =>
  new Date(`${iso}T12:00:00`)
    .toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
    .replace(/\s?г\.$/, '');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');
const mqSmall = window.matchMedia('(max-width: 767px)');
const mqNoSidebar = window.matchMedia('(max-width: 767px)');

/* Типограф: короткие предлоги и союзы не остаются в конце строки («по | ссылке» → «по ссылке» вместе),
   число не отрывается от единицы, тире не начинает строку. Работает для всего текста страницы,
   включая тот, что появляется после переключений */
const SHORT_WORDS = /(^|[\s(«"„ ])(в|во|к|ко|с|со|у|о|об|и|а|но|по|на|от|до|из|за|не|ни|для|без|при|про|над|под|или|как)\s+(?=\S)/gi;
// Число не отрывается от следующего слова или единицы: «10 клиентов», «1 мин», «290 ₽»
const NUM_WORD = /(\d)\s+(?=[^\s\d/—–-])/g;
// Латинская аббревиатура с дефисом не рвётся: «TCP-отпечаток», «IP-адрес»
const ABBR_HYPHEN = /([A-Za-z]{2,})-(?=[а-яё])/gi;

function typographText(s) {
  return s
    .replace(SHORT_WORDS, '$1$2 ')
    .replace(SHORT_WORDS, '$1$2 ')
    .replace(NUM_WORD, '$1 ')
    .replace(ABBR_HYPHEN, '$1‑')
    // «Мбит/с», «ГБ/мес» не рвутся на косой черте. Только если невидимого склеивающего знака ещё нет —
    // иначе правило срабатывало бы на собственный результат бесконечно
    .replace(/(\S)\/(?=[^\s⁠])/g, '$1/⁠')
    .replace(/ (?=[—–] )/g, ' ');
}

function typographNode(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest('script, style, textarea, input, [contenteditable]') || !/\s/.test(n.nodeValue)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const next = typographText(n.nodeValue);
    if (next !== n.nodeValue) n.nodeValue = next;
  }
}

/* «Как это работает» на ПК: шаги загораются по очереди, шкала растёт до накопленного времени шага
   (2 → 3 → 8 → 10 мин) с меткой над краем. Наведение на карточку ставит её шаг и паузу.
   Вне экрана и при «уменьшить движение» — не листается */
const STEP_MINUTES = [2, 3, 8, 10];
const STEP_TOTAL = 10;

function bindSteps() {
  const section = $('#how');
  const list = $('.steps', section);
  const items = $$('.steps__item', section);
  const fill = $('.steps-track__fill', section);
  const now = $('.steps-track__now', section);
  let active = -1;
  let timer = 0;
  let hover = false;
  let visible = false;

  const setStep = (i) => {
    active = i;
    const min = i < 0 ? STEP_TOTAL : STEP_MINUTES[i];
    const pct = (min / STEP_TOTAL) * 100;
    fill.style.transform = `scaleX(${min / STEP_TOTAL})`;
    now.style.left = `${pct}%`;
    now.textContent = `${min} мин`;
    now.hidden = i < 0;
    items.forEach((it, k) => {
      it.classList.toggle('is-active', k === i);
      it.classList.toggle('is-done', i < 0 || k <= i);
    });
  };

  const schedule = () => {
    clearTimeout(timer);
    if (hover || !visible || reducedMotion.matches || (!mqDesktop.matches && !mqSmall.matches)) return;
    // Последний шаг держим дольше — шкала заполнена целиком, потом с начала
    timer = setTimeout(() => {
      setStep(active >= items.length - 1 ? 0 : active + 1);
      schedule();
    }, active === items.length - 1 ? 3600 : 2200);
  };

  items.forEach((it, i) => {
    it.addEventListener('pointerenter', () => {
      hover = true;
      setStep(i);
      schedule();
    });
    it.addEventListener('focusin', () => setStep(i));
  });
  list.addEventListener('pointerleave', () => {
    hover = false;
    schedule();
  });

  if (reducedMotion.matches) setStep(-1);
  new IntersectionObserver(
    ([en]) => {
      visible = en.isIntersecting;
      if (visible && active === -1 && !reducedMotion.matches) setStep(0);
      schedule();
    },
    { threshold: 0.4 },
  ).observe(list);
}

function bindTypograph() {
  typographNode(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') {
        const next = typographText(m.target.nodeValue);
        if (next !== m.target.nodeValue) m.target.nodeValue = next;
      } else m.addedNodes.forEach((n) => (n.nodeType === 3 ? typographNode(n.parentNode ?? n) : n.nodeType === 1 && typographNode(n)));
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}

const types = data.types;
const typeById = Object.fromEntries(types.map((t) => [t.id, t]));
const periodById = Object.fromEntries(data.periods.map((p) => [p.id, p]));
const countryById = Object.fromEntries(data.countries.map((c) => [c.id, c]));

/* Подсказка «i» к термину и пометка «вопрос к владельцу» */
const tip = (key) => {
  const text = data.terms[key];
  // «i» — иконкой «Информация» владельца: залитый кружок с вырезанной буквой
  return `<button type="button" class="tip" data-tip="${esc(text)}" aria-label="Подсказка: ${esc(text)}"><svg class="tip__i" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">${INFO_PATH}</svg></button>`;
};
// Ряд из пяти звёзд-иконок: заполненные по оценке, остальные бледные (is-off)
const starsRow = (rating) =>
  Array.from({ length: 5 }, (_, i) => (i < rating ? icon('star') : icon('star').replace('<svg', '<svg class="is-off"'))).join('');

// Вопросы к владельцу на сайте не показываем — они собраны в NOTES.md
const ask = () => '';

const ASK_TEXTS = {
  test: data.test.question,
  refund: 'Условия замены и возврата нерабочего прокси нужно уточнить у владельца.',
};

/* ==========================================================================
   Цены и наличие
   ========================================================================== */
const countriesFor = (typeId) => data.countries.filter((c) => c.stock[typeId] !== undefined);
const stockOf = (country, typeId = state.type) => country?.stock[typeId] ?? 0;
const isMobileType = (typeId = state.type) => typeById[typeId].kind === 'mobile';

function unitPrice(typeId, countryId, periodId) {
  const base = data.prices[typeId]?.[periodId];
  if (base == null) return null;
  const factor = countryById[countryId]?.priceFactor ?? 1;
  return factor === 1 ? base : Math.round((base * factor) / 10) * 10;
}

const priceFrom = (typeId) => Math.min(...Object.values(data.prices[typeId]).filter((v) => v != null));
const kindFrom = (kind) => Math.min(...types.filter((t) => t.kind === kind).map((t) => priceFrom(t.id)));
const recoName = (t) => (t.kind === 'server' ? 'Серверные прокси IPv4' : `${t.tableName} прокси`);

/* ==========================================================================
   Состояние конфигуратора
   ========================================================================== */
const state = {
  type: types.find((t) => t.popular)?.id ?? types[0].id,
  country: null,
  operator: null,
  city: null,
  period: data.defaultPeriod,
  qty: 1,
  coupon: '',
};
const cart = [];

const bestCity = (op) => op.cities.reduce((a, b) => (b.signal > a.signal ? b : a));

function selectCountry(country) {
  state.country = country.id;
  if (isMobileType() && country.operators?.length) {
    const op = country.operators[0];
    state.operator = op.name;
    state.city = bestCity(op).name;
  } else {
    state.operator = null;
    state.city = null;
  }
  state.qty = clamp(state.qty, 1, Math.max(1, stockOf(country)));
}

/* Дефолты по ТЗ: страна с наибольшим наличием, 30 дней, 1 шт. */
function selectType(typeId) {
  state.type = typeId;
  const best = countriesFor(typeId).reduce((a, b) => (stockOf(b, typeId) > stockOf(a, typeId) ? b : a));
  selectCountry(best);
  if (data.prices[typeId][state.period] == null) state.period = data.defaultPeriod;
}

const typesLabel = (list) => {
  const mobile = types.filter((t) => t.kind === 'mobile').map((t) => t.id);
  if (list.length === mobile.length && mobile.every((id) => list.includes(id))) return 'мобильные прокси';
  return list.map((id) => typeById[id].name.replace(/^./, (c) => c.toLowerCase())).join(', ');
};

function checkCoupon(raw, s = state) {
  const code = (raw || '').trim().toUpperCase();
  if (!code) return { ok: false, empty: true };
  const promo = data.promos.find((p) => p.code?.toUpperCase() === code);
  if (!promo) return { ok: false, level: 'error', msg: 'Такого купона нет — проверьте написание.' };
  if (promo.validUntil && new Date(`${promo.validUntil}T23:59:59`) < new Date())
    return { ok: false, level: 'error', msg: 'Срок действия купона истёк.' };
  if (promo.types && !promo.types.includes(s.type))
    return { ok: false, promo, level: 'warn', msg: `Купон ${promo.code} действует только на ${typesLabel(promo.types)}.` };
  if (promo.countries && !promo.countries.includes(s.country))
    return { ok: false, promo, level: 'warn', msg: `Купон ${promo.code} действует только на ${promo.countriesLabel}.` };
  if (promo.periods && !promo.periods.includes(s.period))
    return {
      ok: false,
      promo,
      level: 'warn',
      msg: `Купон ${promo.code} действует при аренде на ${promo.periods.map((p) => periodById[p].label).join(', ')}.`,
    };
  if (promo.minQty && s.qty < promo.minQty)
    return { ok: false, promo, level: 'warn', msg: `Купон ${promo.code} действует от ${promo.minQty} шт.` };
  return { ok: true, promo, level: 'ok', msg: `Купон ${promo.code} применён: −${promo.discount}%` };
}

function calc(s = state) {
  const unit = unitPrice(s.type, s.country, s.period);
  const subtotal = unit * s.qty;
  const check = checkCoupon(s.coupon, s);
  const discount = check.ok ? Math.round((subtotal * check.promo.discount) / 100) : 0;
  return { unit, subtotal, discount, total: subtotal - discount, check };
}

/* ==========================================================================
   Статичные блоки из data.json
   ========================================================================== */
const payIconsHtml = () =>
  `<span class="sr-only">Способы оплаты:</span>` +
  data.payments.methods.map((m) => `<span class="pay-icon">${icon(m.icon)}${esc(m.label)}</span>`).join('') +
  `<span class="pay-icon pay-icon--more">+${data.payments.more} ${plural(data.payments.more, ['способ', 'способа', 'способов'])}</span>`;

const reviewsLabel = data.reviewSummary.label;

function renderStatic() {
  $$('[data-pay-icons]').forEach((el) => (el.innerHTML = payIconsHtml()));
  // Первый экран: оценка над заголовком
  $('#hero-rating').innerHTML = `${esc(reviewsLabel)}`;
  $('#footer-rating').innerHTML = `${esc(reviewsLabel)}`;

  // Полоса доверия
  const { years, clients, sold } = data.stats;
  $('#trust-title').textContent = `Нам доверяют ${nf.format(clients)} ${plural(clients, ['клиент', 'клиента', 'клиентов'])}`;
  $('#trust-list').innerHTML = `
    <li class="trust__item">
      <a class="trust__rating" href="#reviews">${esc(reviewsLabel)}</a>
      ${ask('Средняя оценка по площадкам посчитана по примерным данным.')}
    </li>
    <li class="trust__item"><b>${years} лет</b> на рынке</li>
    <li class="trust__item"><b>${esc(sold)}</b> проданных прокси</li>`;

  // Бегущая строка: площадки отзывов, оплата и совместимый софт — всё, что уже есть на сайте
  const ticker = [
    ...data.reviewPlatforms.map(
      (p) => `<span class="marquee__logo" style="background:${p.color}" aria-hidden="true">${esc(p.letter)}</span>${esc(p.name)}`,
    ),
    ...data.payments.methods.map((m) => `${icon(m.icon)}${esc(m.full)}`),
    ...data.worksWith.map((n) => `${icon('check')}${esc(n)}`),
  ];
  const items = ticker.map((t) => `<li class="marquee__item">${t}</li>`).join('');
  // Второй комплект — для бесшовной прокрутки, скрыт от скринридеров
  $('#works-with').innerHTML = items + items.replace(/<li /g, '<li aria-hidden="true" ');

  // Отзывы — сводка
  $('#reviews-lead').textContent = reviewsLabel + '. Клиенты о качестве прокси и работе поддержки.';
  $('#platforms').innerHTML = data.reviewPlatforms
    .map(
      (p) => `<li><a class="platform" href="${esc(p.reviewUrl || '#reviews')}"${p.reviewUrl ? ' target="_blank" rel="noopener"' : ''}>
        <span class="platform__logo" style="background:${p.color}" aria-hidden="true">${esc(p.letter)}</span>
        <span><span class="platform__name">${esc(p.name)}</span>
        <span class="platform__meta">Отзывы клиентов</span></span>
      </a></li>`,
    )
    .join('');
  $('#review-promo').textContent = data.reviewPromo.text;

  // Оставить отзыв: площадки с полем reviewUrl (пока ссылки нет — заглушка)
  $('#leave-lead').textContent = `За развёрнутый отзыв на Myreviews — скидка ${data.reviewPromo.discount}% на следующий месяц или +${data.reviewPromo.extraDays} дней к текущему тарифу. Для бонуса днями должно оставаться не меньше пяти дней аренды.`;
  $('#leave-list').innerHTML = data.reviewPlatforms
    .filter((p) => p.id === data.reviewPromo.platformId && p.reviewUrl)
    .map(
      (p) => `<li><a class="leave__item" ${p.reviewUrl ? `href="${esc(p.reviewUrl)}" target="_blank" rel="noopener"` : `href="#" data-stub="Отзыв на площадке ${esc(p.name)}"`}>
        <span class="platform__logo" style="background:${p.color}" aria-hidden="true">${esc(p.letter)}</span>
        <span class="leave__name">${esc(p.name)}</span><span class="leave__arrow" aria-hidden="true"></span></a></li>`,
    )
    .join('');

  // ProxyFarm, партнёрка, поддержка
  const f = data.farm;
  $('#farm-list').innerHTML = f.benefits.map((b) => `<li><span data-icon="check"></span><span>${esc(b)}</span></li>`).join('');
  $('#farm-price').innerHTML = `<b>${rub(f.pricePerModem)}</b> за модем в месяц`;
  $('#farm-price-note').textContent = `−${f.yearDiscount}% при оплате за год`;
  $('#farm-trial').textContent = `Попробовать ${f.trialDays} дней бесплатно`;
  $('#partner-text').textContent = `До ${data.partnerProgram.percent}% с каждой оплаты приглашённых клиентов.`;
  $$('[data-farm-price]').forEach((el) => (el.textContent = rub(data.farm.pricePerModem)));
  $$('[data-farm-discount]').forEach((el) => (el.textContent = data.farm.yearDiscount));
  $$('[data-farm-trial]').forEach((el) => (el.textContent = data.farm.trialDays));
  $$('[data-partner-percent]').forEach((el) => (el.textContent = data.partnerProgram.percent));
  renderPartnerCalc();

  const mins = data.support.responseMinutes;
  $('#support-title').innerHTML = `Остались вопросы? Ответим в течение ${mins} ${plural(mins, ['минуты', 'минут', 'минут'])}${ask('Среднее время ответа поддержки.')}`;
  $$('[data-support-minutes]').forEach((el) => (el.textContent = mins));
  $('#support-email').href = `mailto:${data.support.email}`;
  $$('[data-support-email]').forEach((el) => (el.href = `mailto:${data.support.email}`));
  $$('[data-support-email-text]').forEach((el) => (el.textContent = data.support.email));

  $$('[data-term]').forEach((el) => (el.outerHTML = tip(el.dataset.term)));
  $$('[data-ask]').forEach((el) => (el.outerHTML = ask(ASK_TEXTS[el.dataset.ask])));
}

/* ==========================================================================
   4. Подбор по задаче
   ========================================================================== */
function renderTasks() {
  $('#tasks').innerHTML = data.tasks
    .map(
      (t) => `<button type="button" class="task" data-task="${t.id}" aria-pressed="false" aria-controls="reco">
        <span class="task__icon">${icon(t.icon)}</span>
        <span class="task__title">${esc(t.title)}</span>
        <span class="task__mark" aria-hidden="true">${icon('arrowRight')}${icon('checkCircle')}</span>
      </button>`,
    )
    .join('');
  // На телефоне первая задача выбрана сразу: рекомендация видна, высота блока не скачет
  if (mqSmall.matches) queueMicrotask(() => showReco(data.tasks[0].id));
}

function showReco(taskId) {
  const task = data.tasks.find((t) => t.id === taskId);
  const t = typeById[task.type];
  $$('.task').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.task === taskId)));
  const facts = [
    `Скорость до ${t.speed}`,
    `${t.connections} подключений`,
    t.usersPerIp === '1' ? 'IP только у вас' : `${t.usersPerIp} пользователей на IP`,
    t.ipChange === 'Статичный' ? 'Статичный IP' : 'Смена IP по таймеру или ссылке',
  ];
  const alt = task.alt
    ? `<p class="reco__alt">${esc(task.alt.text)} <button type="button" class="linklike" data-open-config="${task.alt.type}">${esc(typeById[task.alt.type].tableName.toLowerCase())}</button>.</p>`
    : '';
  $('#reco').innerHTML = `
    <div class="reco__card">
      <div>
        <p class="reco__eyebrow">Рекомендуем для задачи «${esc(task.title)}»</p>
        <h3 class="reco__title">${esc(recoName(t))}</h3>
        <p class="reco__why">${esc((mqSmall.matches && task.whyShort) || task.why)}${task.term ? tip(task.term) : ''}</p>
        <ul class="reco__facts">${facts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${alt}
      </div>
      <div class="reco__side">
        <p class="reco__price">от <b>${rub(priceFrom(t.id))}</b></p>
        <button type="button" class="btn btn--primary btn--lg btn--block" data-open-config="${t.id}">Выбрать<span class="reco__btn-tail">этот вариант</span><span class="reco__btn-price">от ${rub(priceFrom(t.id))}</span></button>
      </div>
    </div>`;
  syncHeaderCta();
}

/* ==========================================================================
   5. Сравнение
   ========================================================================== */
const compareRows = [
  ['Для кого', (t) => esc(t.audience)],
  ['Скорость до', (t) => esc(t.speed)],
  ['Подключений', (t) => esc(t.connections)],
  ['Пользователей на IP', (t) => esc(t.usersPerIp)],
  [`Смена IP${tip('rotation')}`, (t) => esc(t.ipChange)],
  [
    `Смена TCP-отпечатка${tip('tcp')}`,
    (t) =>
      t.tcp
        ? '<span class="yes"><span aria-hidden="true">✓</span><span class="sr-only">есть</span></span>'
        : '<span class="no"><span aria-hidden="true">—</span><span class="sr-only">нет</span></span>',
  ],
  ['Трафик', (t) => esc(t.traffic)],
  ['Цена от', (t) => `<span class="compare__price">${rub(priceFrom(t.id))}</span>${t.priceQuestion ? ask(t.priceQuestion) : ''}`],
];

const chooseBtn = (t, extra = '') =>
  `<button type="button" class="btn ${t.popular ? 'btn--primary' : 'btn--outline'} btn--block ${extra}" data-open-config="${t.id}" aria-label="Выбрать: ${esc(t.tableName)}">Выбрать</button>`;
const popularBadge = '<span class="badge badge--primary">Популярный выбор</span>';

function renderCompare() {
  $('#compare-table').style.setProperty('--compare-min-width', `${(220 + types.length * 200) / 16}rem`);
  const pop = (t) => (t.popular ? ' class="is-popular"' : '');
  $('#compare-table').innerHTML = `
    <table class="compare">
      <caption class="sr-only">Сравнение типов прокси</caption>
      <thead><tr>
        <th scope="col"><span class="sr-only">Параметр</span></th>
        ${types.map((t) => `<th scope="col"${pop(t)}>${t.popular ? popularBadge : ''}<span style="display:block">${esc(t.tableName)}</span></th>`).join('')}
      </tr></thead>
      <tbody>
        ${compareRows.map(([label, cell]) => `<tr><th scope="row">${label}</th>${types.map((t) => `<td${pop(t)}>${cell(t)}</td>`).join('')}</tr>`).join('')}
      </tbody>
      <tfoot><tr><td></td>${types.map((t) => `<td${pop(t)}>${chooseBtn(t)}</td>`).join('')}</tr></tfoot>
    </table>`;

  // Mobile: каждая колонка таблицы — вертикальная карточка
  $('#compare-cards').innerHTML = types
    .map(
      (t) => `<article class="ccard${t.popular ? ' is-popular' : ''}" role="listitem">
        <div class="ccard__head">
          <h3 class="ccard__title">${esc(t.tableName)}</h3>
          ${t.popular ? popularBadge : `<span class="badge badge--neutral">от ${rub(priceFrom(t.id))}</span>`}
        </div>
        <dl>${compareRows
          .slice(0, -1)
          .map(([label, cell]) => `<div><dt>${label}</dt><dd>${cell(t)}</dd></div>`)
          .join('')}
          <div><dt>Цена от</dt><dd>${compareRows.at(-1)[1](t)}</dd></div>
        </dl>
        ${chooseBtn(t)}
      </article>`,
    )
    .join('');
}

/* ==========================================================================
   6. Заказ: форма первого экрана
   ========================================================================== */
function updateConfig() {
  renderQuickbuy();
}

/* ==========================================================================
   Выпадающий список: на ПК — панель под полем, на mobile — шторка снизу.
   Паттерн listbox: стрелки, Home/End, Enter/Пробел, Esc.
   ========================================================================== */
const dropdowns = {};

function renderDropdown(field, { id, label, options, value, onChange, searchable = false }) {
  dropdowns[id] = { options, onChange };
  const cur = options.find((o) => o.value === value) ?? options[0] ?? { value: '', label: 'Нет доступных вариантов' };
  const opt = (o) => {
    if (o.group) return `<li class="dd__group" role="presentation">${esc(o.group)}</li>`;
    const sel = o.value === cur.value;
    // Нет в наличии / недоступно — приглушено и с заметной меткой
    const meta = o.disabled
      ? `<span class="dd__meta dd__meta--off">${icon('ban')}${esc(o.meta)}</span>`
      : o.meta
        ? `<span class="dd__meta">${esc(o.meta)}${o.note ? `<span class="dd__benefit">${esc(o.note)}</span>` : ''}</span>`
        : '';
    return `<li class="dd__option" role="option" id="${id}-opt-${o.value}" data-value="${o.value}" aria-selected="${sel}"${o.disabled ? ' aria-disabled="true"' : ''}>
      ${o.flag ? `<span class="flag" style="background:${o.flag}" aria-hidden="true"></span>` : ''}
      <span class="dd__opt-label">${esc(o.label)}</span>
      ${meta}
      ${sel ? `<span class="dd__check" aria-hidden="true">${icon('checkCircle')}</span>` : ''}
    </li>`;
  };
  field.innerHTML = `
    <div class="dd" data-dd="${id}">
      <span class="quickbuy__label" id="${id}-label">${esc(label)}</span>
      <button type="button" class="dd__button" id="${id}-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list" aria-labelledby="${id}-label ${id}-btn">
        ${cur.flag ? `<span class="flag" style="background:${cur.flag}" aria-hidden="true"></span>` : ''}
        <span class="dd__value">${esc(cur.display ?? cur.label)}</span>
        <span class="dd__chevron" aria-hidden="true">${icon('chevron')}</span>
      </button>
      <div class="dd__popup" id="${id}-popup" hidden>
        <div class="dd__sheet-head"><span>${esc(label)}</span>
          <button type="button" class="icon-btn icon-btn--plain dd__close" aria-label="Закрыть">${icon('close')}</button></div>
        ${searchable ? `<input class="input dd__search" type="search" placeholder="Найти тариф" aria-label="Поиск тарифа" aria-controls="${id}-list" autocomplete="off" /><p class="dd__empty" role="status" hidden>Тариф не найден. Измените запрос.</p>` : ''}
        <ul class="dd__list" role="listbox" id="${id}-list" tabindex="-1" aria-labelledby="${id}-label">${options.map(opt).join('')}</ul>
      </div>
    </div>`;
}

let openDd = null;

function ddEnabled(dd) {
  return $$('.dd__option:not([aria-disabled="true"]):not([hidden])', dd);
}

function filterDropdown(dd, query) {
  const words = query.trim().toLocaleLowerCase('ru').replace(/ё/g, 'е').split(/\s+/).filter(Boolean);
  const options = $$('.dd__option', dd);
  options.forEach((li) => {
    const text = li.textContent.toLocaleLowerCase('ru').replace(/ё/g, 'е');
    li.hidden = !words.every((word) => text.includes(word));
  });
  const empty = $('.dd__empty', dd);
  if (empty) empty.hidden = options.some((li) => !li.hidden);
  $('.dd__list', dd).scrollTop = 0;
  $('.dd__list', dd).removeAttribute('aria-activedescendant');
  setActive(dd, ddEnabled(dd)[0]);
}

function setActive(dd, li) {
  const list = $('.dd__list', dd);
  $$('.dd__option.is-active', dd).forEach((x) => x.classList.remove('is-active'));
  if (!li) return;
  li.classList.add('is-active');
  list.setAttribute('aria-activedescendant', li.id);
  // Прокручиваем только сам список — scrollIntoView сдвинул бы и страницу
  const top = li.offsetTop - list.offsetTop;
  if (top < list.scrollTop) list.scrollTop = top;
  else if (top + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + li.offsetHeight - list.clientHeight;
}

function openDropdown(dd) {
  if (openDd && openDd !== dd) closeDropdown(false);
  openDd = dd;
  const popup = $('.dd__popup', dd);
  const search = $('.dd__search', dd);
  if (search) { search.value = ''; filterDropdown(dd, ''); }
  popup.hidden = false;
  $('.dd__button', dd).setAttribute('aria-expanded', 'true');
  if (dd.closest('dialog')) fitModalPopup(dd);
  else if (mqSmall.matches) {
    $('#dd-backdrop').hidden = false;
    document.body.classList.add('dd-open');
  }
  else fitPopup(dd);
  const list = $('.dd__list', dd);
  setActive(dd, $('.dd__option[aria-selected="true"]', dd) || ddEnabled(dd)[0]);
  (search && !mqSmall.matches ? search : list).focus({ preventScroll: true });
}

/* Панель списка не выходит за границы первого экрана:
   открывается туда, где больше места, и при нехватке прокручивается внутри */
function fitPopup(dd) {
  const popup = $('.dd__popup', dd);
  const list = $('.dd__list', dd);
  const bounds = dd.closest('.hero')?.getBoundingClientRect();
  if (!bounds) return;
  popup.classList.remove('dd__popup--up');
  list.style.maxHeight = '';
  const field = dd.closest('.quickbuy__field').getBoundingClientRect();
  const GAP = 12;
  const MARGIN = 16;
  const chrome = popup.offsetHeight - list.clientHeight; // отступы и рамка панели
  const natural = list.scrollHeight + chrome;
  const below = bounds.bottom - field.bottom - GAP - MARGIN;
  const above = field.top - bounds.top - GAP - MARGIN;
  // Вниз — по умолчанию: вверх только когда снизу не помещается даже короткий список
  const MIN_DOWN = 200;
  const up = natural > below && below < MIN_DOWN && above > below;
  popup.classList.toggle('dd__popup--up', up);
  const room = up ? above : below;
  if (natural > room) list.style.maxHeight = `${Math.max(room - chrome, 120)}px`;
}

// В окне список на ПК всегда открывается вниз (не хватает места — прокручивается), на телефоне — шторка снизу
function fitModalPopup(dd) {
  const popup = $('.dd__popup', dd);
  const list = $('.dd__list', dd);
  popup.removeAttribute('style');
  list.style.maxHeight = '';
  // верхний слой: окно не обрезает список и не сбивает его координаты
  popup.popover = 'manual';
  if (!popup.matches(':popover-open')) popup.showPopover();
  if (mqSmall.matches) return;
  const field = dd.parentElement.getBoundingClientRect();
  const top = field.bottom + 8;
  const chrome = popup.offsetHeight - list.offsetHeight;
  list.style.maxHeight = `${Math.max(Math.min(innerHeight - top - 12 - chrome, 360), 132)}px`;
  Object.assign(popup.style, { left: `${field.left}px`, width: `${field.width}px`, top: `${top}px` });
}

function closeDropdown(focusButton = true) {
  if (!openDd) return;
  const dd = openDd;
  openDd = null;
  const popup = $('.dd__popup', dd);
  if (popup.popover && popup.matches(':popover-open')) popup.hidePopover();
  popup.hidden = true;
  $('.dd__button', dd).setAttribute('aria-expanded', 'false');
  $('#dd-backdrop').hidden = true;
  document.body.classList.remove('dd-open');
  if (focusButton) $('.dd__button', dd).focus({ preventScroll: true });
}

// Поле ушло под шапку или за край экрана — список не должен висеть сам по себе (на телефоне это шторка)
window.addEventListener('scroll', () => {
  if (!openDd || !$('#dd-backdrop').hidden && window.innerWidth < 768) return;
  const box = $('.dd__button', openDd).getBoundingClientRect();
  const top = $('.header')?.getBoundingClientRect().bottom ?? 0;
  if (box.top < top - box.height / 2 || box.top > window.innerHeight) closeDropdown(false);
}, { passive: true });

function chooseOption(dd, li) {
  if (!li || li.getAttribute('aria-disabled') === 'true') return;
  const id = dd.dataset.dd;
  closeDropdown(false);
  dropdowns[id].onChange(li.dataset.value);
  // Поле перерисовалось — возвращаем фокус на новую кнопку
  $(`#${id}-btn`)?.focus({ preventScroll: true });
}

function bindDropdowns() {
  document.addEventListener('input', (e) => {
    if (e.target.matches('.dd__search')) filterDropdown(e.target.closest('.dd'), e.target.value);
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.dd__button');
    if (btn) {
      const dd = btn.closest('.dd');
      if (openDd === dd) closeDropdown();
      else openDropdown(dd);
      return;
    }
    const li = e.target.closest('.dd__option');
    if (li) return chooseOption(li.closest('.dd'), li);
    // затемнение над шторкой списка в окне принадлежит самой панели
    if (e.target.closest('.dd__close') || e.target.id === 'dd-backdrop' || e.target.matches('dialog .dd__popup')) return closeDropdown();
    if (openDd && !e.target.closest('.dd')) closeDropdown(false);
  });
  document.addEventListener('keydown', (e) => {
    if (openDd && e.target.matches('.dd__search')) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        $('.dd__list', openDd).focus({ preventScroll: true });
      } else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation(); closeDropdown();
      } else if (e.key === 'Enter') {
        e.preventDefault(); chooseOption(openDd, ddEnabled(openDd)[0]);
      }
      return;
    }
    const btn = e.target.closest?.('.dd__button');
    if (btn && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      openDropdown(btn.closest('.dd'));
      return;
    }
    if (!openDd || !e.target.closest?.('.dd__list')) return;
    const items = ddEnabled(openDd);
    const active = $('.dd__option.is-active', openDd);
    let i = items.indexOf(active);
    if (e.key === 'ArrowDown') i = Math.min(i + 1, items.length - 1);
    else if (e.key === 'ArrowUp') i = Math.max(i - 1, 0);
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = items.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      return chooseOption(openDd, active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return closeDropdown();
    } else if (e.key === 'Tab') return closeDropdown(false);
    else return;
    e.preventDefault();
    setActive(openDd, items[i]);
  });
  mqSmall.addEventListener('change', () => closeDropdown(false));
  window.addEventListener('resize', () => openDd && (openDd.closest('dialog') ? fitModalPopup(openDd) : !mqSmall.matches && fitPopup(openDd)));
}

/* ==========================================================================
   Быстрый заказ на первом экране.
   Прокси — та же модель состояния, что у конфигуратора; лицензия ProxyFarm — свой мини-расчёт.
   ========================================================================== */
const FARM = 'farm';
// Остаток, с которого наличие показываем как «Осталось N шт.»
const LOW_STOCK = 20;
const farmState = { modems: data.farm.minModems, plan: data.farm.plans[0].id };
let qbMode = 'proxy';

function farmCalc() {
  const plan = data.farm.plans.find((p) => p.id === farmState.plan);
  const subtotal = data.farm.pricePerModem * farmState.modems * plan.months;
  const discount = Math.round((subtotal * (plan.discount ?? 0)) / 100);
  return { plan, subtotal, discount, total: subtotal - discount };
}

function renderQuickbuy() {
  const farm = qbMode === FARM;
  const typeOptions = [
    { group: 'Прокси' },
    ...types.map((x) => ({ value: x.id, label: x.name, meta: `от ${rub(priceFrom(x.id))}` })),
    { group: 'Софт для прокси-ферм' },
    { value: FARM, label: data.farm.name, meta: `${rub(data.farm.pricePerModem)}/модем` },
  ];
  renderDropdown($('#qb-type-field'), {
    id: 'qb-type',
    label: 'Тариф',
    options: typeOptions,
    value: farm ? FARM : state.type,
    onChange: (v) => {
      if (v === FARM) qbMode = FARM;
      else {
        qbMode = 'proxy';
        selectType(v);
        updateConfig();
      }
      renderQuickbuy();
    },
  });

  // У лицензии ProxyFarm два поля — Тариф и Срок, модемы — счётчиком в стоимости (как количество у прокси)
  $('#quickbuy').classList.toggle('is-farm', farm);

  // Второе поле — страна
  const second = $('#qb-second-field');
  if (!farm) {
    renderDropdown(second, {
      id: 'qb-country',
      label: 'Страна',
      options: countriesFor(state.type).map((c) => {
        const st = stockOf(c, state.type);
        return { value: c.id, label: c.name, flag: c.flag, meta: st === 0 ? 'нет в наличии' : `${st} шт.`, disabled: st === 0 };
      }),
      value: state.country,
      onChange: (v) => {
        selectCountry(countryById[v]);
        updateConfig();
      },
    });
  }

  // Оператор и город — отдельное поле; у IPv4 их нет, у лицензии поле скрыто
  const opField = $('#qb-op-field');
  const opCountry = countryById[state.country];
  if (!farm && isMobileType() && opCountry.operators) {
    const opOptions = opCountry.operators.flatMap((o) => [
      { group: o.name },
      ...o.cities.map((c) => ({ value: `${o.name}|${c.name}`, label: c.name, display: `${o.name}, ${c.name}`, meta: `сигнал ${c.signal}%` })),
    ]);
    renderDropdown(opField, {
      id: 'qb-op',
      label: 'Оператор и город',
      options: opOptions,
      value: `${state.operator}|${state.city}`,
      onChange: (v) => {
        const [op, city] = v.split('|');
        state.operator = op;
        state.city = city;
        updateConfig();
      },
    });
  } else if (!farm) {
    opField.innerHTML = `
      <span class="quickbuy__label">Оператор и город</span>
      <span class="qb-static">Не требуется для IPv4</span>`;
  }

  // Срок аренды (для лицензии — срок подписки)
  const periodOptions = farm
    ? data.farm.plans.map((p) => ({
        value: p.id,
        label: p.label,
        meta: rub(data.farm.pricePerModem * p.months * (1 - (p.discount ?? 0) / 100)),
        note: p.discount ? `−${p.discount}%` : '',
      }))
    : data.periods.map((p) => {
        const price = unitPrice(state.type, state.country, p.id);
        return {
          value: p.id,
          label: p.label,
          meta: price == null ? 'недоступно' : rub(price),
          note: price != null && p.best ? 'выгоднее' : '',
          disabled: price == null,
        };
      });
  renderDropdown($('#qb-third-field'), {
    id: 'qb-period',
    label: 'Срок аренды',
    options: periodOptions,
    value: farm ? farmState.plan : state.period,
    onChange: (v) => {
      if (qbMode === FARM) {
        farmState.plan = v;
        renderQuickbuy();
        renderFarmCalc();
      } else {
        state.period = v;
        updateConfig();
      }
    },
  });

  // Общая стоимость: сумма, цена за единицу и количество. Купон вводится при оформлении
  const extra = $('#qb-extra');
  const stock = $('#qb-stock');
  const stockMob = $('#qb-stock-mob');
  $('#qb-total-label').textContent = 'Общая стоимость:';
  if (farm) {
    // У лицензии нет складского остатка — индикатор пустой и скрыт
    stock.textContent = '';
    stockMob.textContent = '';
    const r = farmCalc();
    $('#qb-total').textContent = rub(r.total);
    $('#qb-old').textContent = r.discount ? rub(r.subtotal) : '';
    $('#qb-unit').textContent = `(${rub(data.farm.pricePerModem)} за модем в месяц)`;
    extra.innerHTML = `
      ${stepperHtml('modems', farmState.modems, data.farm.maxModems, null, 'Количество модемов', data.farm.minModems)}
      <span class="qb-qty-unit">${plural(farmState.modems, ['модем', 'модема', 'модемов'])}</span>`;
    $('#qb-buy').textContent = 'Купить лицензию';
  } else {
    const r = calc();
    const max = stockOf(countryById[state.country]);
    const days = periodById[state.period].days;
    // Наличие по выбранному тарифу и стране; мало — «Осталось N шт.» янтарным
    const low = max <= LOW_STOCK;
    stock.classList.toggle('is-low', low);
    stock.innerHTML = `${low ? 'Осталось' : 'В наличии'} <b>${max} шт.</b>`;
    // На телефоне наличие — в углу плашки «Тариф»
    stockMob.className = stock.className;
    stockMob.classList.add('qb-stock--mob');
    stockMob.innerHTML = stock.innerHTML;
    $('#qb-total').textContent = rub(r.total);
    $('#qb-old').textContent = r.discount ? rub(r.subtotal) : '';
    $('#qb-unit').innerHTML =
      [
        state.qty > 1 ? `(${state.qty} × ${rub(r.unit)})` : '',
        days > 1 ? `<span class="qb-desk">≈ ${rub(r.unit / days)} в день</span>` : '',
      ]
        .filter(Boolean)
        .join('<span class="qb-desk"> · </span>');
    extra.innerHTML = `
      ${stepperHtml('qty', state.qty, max, null, 'Количество, шт.')}
      <span class="qb-qty-unit">шт.<span class="qb-mob">${r.check.ok ? ` · купон ${esc(r.check.promo.code)}` : ''}</span></span>
      <span class="qb-desk qb-tools">${qbCouponHtml(r)}<button type="button" class="qb-link" data-qb-cart>${icon('cart')}В корзину</button></span>`;
    $('#qb-buy').textContent = 'Купить прокси';
  }
}

/* Применённый купон (например, из «Акций») с кнопкой «Убрать». Ввод кода — при оформлении заказа */
function qbCouponHtml(r) {
  if (!r.check.ok) return '';
  return `<span class="qb-coupon qb-coupon--ok">${icon('checkCircle')}${esc(r.check.promo.code)} −${r.check.promo.discount}% <button type="button" class="qb-link" data-qb-coupon-clear>Убрать</button></span>`;
}

/* Счётчик − N + для количества прокси и числа модемов */
function stepperHtml(kind, value, max, labelledBy, label, min = 1) {
  const by = labelledBy ? `aria-labelledby="${labelledBy}"` : `aria-label="${label}"`;
  return `<span class="qb-stepper qb-stepper--${kind}" role="group" ${by}>
    <button type="button" data-step="${kind}" data-delta="-1" aria-label="Меньше"${value <= min ? ' disabled' : ''}>−</button>
    <input type="number" data-step-input="${kind}" min="${min}" max="${max}" value="${value}" inputmode="numeric" ${by}>
    <button type="button" data-step="${kind}" data-delta="1" aria-label="Больше"${value >= max ? ' disabled' : ''}>+</button>
  </span>`;
}

function setStep(kind, value) {
  if (kind === 'modems') {
    farmState.modems = clamp(value || 1, data.farm.minModems, data.farm.maxModems);
    renderQuickbuy();
    renderFarmCalc();
  } else {
    state.qty = clamp(value || 1, 1, stockOf(countryById[state.country]));
    updateConfig();
  }
}

function farmItem() {
  const r = farmCalc();
  return { kind: FARM, modems: farmState.modems, plan: r.plan.id, qty: farmState.modems, subtotal: r.subtotal, discount: r.discount, total: r.total };
}

/* Партнёрская программа на ПК: сколько клиентов приведёте → доход в месяц.
   Считаем на реальной цене сайта — приватный мобильный прокси на 30 дней, процент — из партнёрки */
const PARTNER_CLIENTS = [5, 10, 25, 50, 100];
let partnerClients = 10;
const partnerPrice = () => data.prices.private['30d'];
const partnerPerClient = () => (partnerPrice() * data.partnerProgram.percent) / 100;
const renderPartnerSum = () => ($('#pcalc-sum').textContent = `до ${rub(partnerPerClient() * partnerClients)}`);

function renderPartnerCalc() {
  $('#pcalc-chips').innerHTML = PARTNER_CLIENTS.map(
    (n) => `<label class="pcalc__chip">
      <input type="radio" name="pcalc" value="${n}"${n === partnerClients ? ' checked' : ''}>
      <span>${n}</span><span class="pcalc__check" aria-hidden="true">${icon('checkCircle')}</span>
    </label>`,
  ).join('');
  renderPartnerSum();
  $('#pcalc-note').textContent = `Если каждый продлевает приватный мобильный прокси за ${rub(partnerPrice())} в месяц — с одного клиента до ${rub(partnerPerClient())}.`;
}

// Только сумма: список не перерисовываем, чтобы не терять фокус при выборе стрелками
function bindPartnerCalc() {
  $('#pcalc-chips').addEventListener('change', (e) => {
    partnerClients = Number(e.target.value);
    renderPartnerSum();
  });
}

/* ProxyFarm на ПК: калькулятор лицензии — модемы ползунком или счётчиком, срок, итог.
   Состояние общее с формой первого экрана (режим «Лицензия ProxyFarm») */
function renderFarmCalc() {
  const r = farmCalc();
  const n = farmState.modems;
  const { minModems: min, maxModems: max } = data.farm;
  const input = $('#fcalc-input');
  if (document.activeElement !== input) input.value = n;
  const range = $('#fcalc-range');
  range.value = n;
  range.style.setProperty('--p', `${((n - min) / (max - min)) * 100}%`);
  range.setAttribute('aria-valuetext', `${n} ${plural(n, ['модем', 'модема', 'модемов'])}`);
  $('[data-fcalc-step="-1"]').disabled = n <= min;
  $('[data-fcalc-step="1"]').disabled = n >= max;
  $$('[name="fcalc-plan"]').forEach((el) => (el.checked = el.value === r.plan.id));
  $('#fcalc-total-label').textContent = `Итого за ${r.plan.label}`;
  $('#fcalc-total').textContent = rub(r.total);
  $('#fcalc-old').textContent = r.discount ? rub(r.subtotal) : '';
  const perModem = rub(r.total / n / r.plan.months);
  $('#fcalc-unit').textContent = `${perModem} за модем в месяц`;
}

function bindFarmCalc() {
  const f = data.farm;
  const box = $('.fcalc');
  const input = $('#fcalc-input');
  const range = $('#fcalc-range');
  $('#farm-points').innerHTML = f.benefits
    .map((b, i) => `<li><span class="farm-desk__num">/0${i + 1}</span><span class="farm-desk__full">${esc(b)}</span><span class="farm-desk__short">${esc(f.benefitsShort[i])}</span></li>`)
    .join('');
  $('#fcalc-plans').innerHTML = f.plans
    .map(
      (p) => `<label class="fcalc__plan">
        <input type="radio" name="fcalc-plan" value="${p.id}">
        <span class="fcalc__plan-name">${esc(p.label)}</span>
        ${p.discount ? `<span class="fcalc__plan-badge">−${p.discount}%</span>` : ''}
        <span class="fcalc__plan-check" aria-hidden="true">${icon('checkCircle')}</span>
      </label>`,
    )
    .join('');
  $('#fcalc-trial').textContent = `${f.trialDays} дней бесплатно`;
  $('#fcalc-max').textContent = f.maxModems;
  input.min = range.min = f.minModems;
  $('#fcalc-min').textContent = f.minModems;
  input.max = f.maxModems;
  range.max = f.maxModems;

  const sync = () => {
    renderFarmCalc();
    if (qbMode === FARM) renderQuickbuy();
  };
  const setModems = (v) => {
    farmState.modems = clamp(v || 1, f.minModems, f.maxModems);
    sync();
  };
  const announce = () => srStatus(`Итого ${$('#fcalc-total').textContent}`);

  range.addEventListener('input', () => setModems(Number(range.value)));
  range.addEventListener('change', announce);
  input.addEventListener('input', () => {
    const v = parseInt(input.value, 10);
    if (v >= f.minModems) setModems(v);
  });
  // Пустое или лишнее значение после ввода — приводим к допустимому
  input.addEventListener('change', () => {
    setModems(parseInt(input.value, 10));
    input.value = farmState.modems;
    announce();
  });
  box.addEventListener('click', (e) => {
    const step = e.target.closest('[data-fcalc-step]');
    if (step) {
      setModems(farmState.modems + Number(step.dataset.fcalcStep));
      // Кнопка стала недоступной на краю — фокус не теряется, уходит в поле
      if (step.disabled) input.focus();
      announce();
    }
    if (e.target.closest('[data-fcalc-buy]')) openCheckout([farmItem()], 'farm');
  });
  box.addEventListener('change', (e) => {
    if (e.target.name !== 'fcalc-plan') return;
    farmState.plan = e.target.value;
    sync();
    announce();
  });
  renderFarmCalc();
}

function bindQuickbuy() {
  const form = $('#quickbuy');
  form.addEventListener('change', (e) => {
    const kind = e.target.dataset.stepInput;
    if (kind) setStep(kind, parseInt(e.target.value, 10));
  });
  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-qb-coupon-clear]')) {
      state.coupon = '';
      updateConfig();
      $('#qb-buy').focus({ preventScroll: true });
      return;
    }
    const cartBtn = e.target.closest('[data-qb-cart]');
    if (cartBtn) {
      addToCart();
      // Отклик прямо на кнопке: «✓ Добавлено» на 2 секунды
      cartBtn.classList.add('is-done');
      const iconOnly = cartBtn.classList.contains('qb-cart');
      cartBtn.innerHTML = icon('checkCircle') + (iconOnly ? '' : 'Добавлено');
      clearTimeout(cartBtn._timer);
      cartBtn._timer = setTimeout(() => {
        if (!cartBtn.isConnected) return;
        cartBtn.classList.remove('is-done');
        cartBtn.innerHTML = icon('cart') + (iconOnly ? '' : 'В корзину');
      }, 2000);
      return;
    }
    const b = e.target.closest('[data-step]');
    if (!b) return;
    const kind = b.dataset.step;
    const cur = kind === 'modems' ? farmState.modems : state.qty;
    setStep(kind, cur + Number(b.dataset.delta));
    const again = $(`[data-step="${kind}"][data-delta="${b.dataset.delta}"]`);
    (again && !again.disabled ? again : $(`[data-step-input="${kind}"]`))?.focus({ preventScroll: true });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (qbMode === FARM) openCheckout([farmItem()], 'farm');
    else openCheckout([itemFromState()], 'config');
  });
}

/* Всё ведёт к форме первого экрана, выбор уже подставлен */
function goToQuickbuy() {
  qbMode = 'proxy';
  renderQuickbuy();
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
  const form = $('#quickbuy');
  form.classList.remove('is-flash');
  void form.offsetWidth;
  form.classList.add('is-flash');
  $('#qb-buy').focus({ preventScroll: true });
}

function openConfig(typeId) {
  selectType(typeId);
  updateConfig();
  goToQuickbuy();
}

/* ==========================================================================
   Корзина и оформление
   ========================================================================== */
function itemFromState() {
  const r = calc();
  return {
    type: state.type,
    country: state.country,
    operator: state.operator,
    city: state.city,
    period: state.period,
    qty: state.qty,
    subtotal: r.subtotal,
    discount: r.discount,
    total: r.total,
    coupon: r.check.ok ? r.check.promo.code : null,
  };
}

const itemTitle = (it) => (it.kind === FARM ? data.farm.name : typeById[it.type].name);

const itemMeta = (it) =>
  it.kind === FARM
    ? `${it.modems} ${plural(it.modems, ['модем', 'модема', 'модемов'])} · ${data.farm.plans.find((p) => p.id === it.plan).label}`
    : [
    countryById[it.country].name,
    it.city ? `${it.operator}, ${it.city}` : null,
    periodById[it.period].label,
    `${it.qty} шт.`,
    it.coupon ? `купон ${it.coupon}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

const itemPrice = (it) => `${it.discount ? `<s class="muted">${rub(it.subtotal)}</s><br>` : ''}${rub(it.total)}`;

// Пересчёт позиции после смены количества или купона
function reprice(it, code = it.coupon || '') {
  const r = calc({ ...it, coupon: code });
  Object.assign(it, { subtotal: r.subtotal, discount: r.discount, total: r.total, coupon: r.check.ok ? r.check.promo.code : null });
}

const itemStock = (it) => stockOf(countryById[it.country], it.type);

function addToCart() {
  const item = itemFromState();
  // Такой же прокси уже в корзине — увеличиваем количество, а не плодим строки
  const same = cart.find((it) => ['type', 'country', 'operator', 'city', 'period'].every((k) => it[k] === item[k]));
  if (same) {
    same.qty = Math.min(same.qty + item.qty, itemStock(same));
    reprice(same, item.coupon || same.coupon || '');
  } else cart.push(item);
  updateCartCount(true);
  toast(`Добавлено в корзину: ${typeById[state.type].name}, ${state.qty} шт.`);
}

// Корзина переживает перезагрузку. Храним только выбор, цены считаем заново
const CART_KEY = 'frigate-cart';

function saveCart() {
  try {
    const list = cart.map(({ type, country, operator, city, period, qty, coupon }) => ({ type, country, operator, city, period, qty, coupon }));
    if (list.length) localStorage.setItem(CART_KEY, JSON.stringify(list));
    else localStorage.removeItem(CART_KEY);
  } catch {
    // Хранилище недоступно (приватный режим) — корзина живёт до перезагрузки
  }
}

function restoreCart() {
  let list;
  try {
    list = JSON.parse(localStorage.getItem(CART_KEY));
  } catch {
    list = null;
  }
  if (!Array.isArray(list)) return;
  list.forEach((raw) => {
    const it = raw && { type: raw.type, country: raw.country, operator: raw.operator ?? null, city: raw.city ?? null, period: raw.period, coupon: raw.coupon || null };
    // Чего больше нет в продаже, в корзину не возвращаем
    if (!it || !typeById[it.type] || !countryById[it.country] || !periodById[it.period]) return;
    const ops = countryById[it.country].operators;
    const okPlace = isMobileType(it.type) ? ops?.some((o) => o.name === it.operator && o.cities.some((c) => c.name === it.city)) : !it.city;
    const max = itemStock(it);
    if (!okPlace || !max || unitPrice(it.type, it.country, it.period) == null) return;
    it.qty = clamp(Math.floor(Number(raw.qty)) || 1, 1, max);
    reprice(it);
    cart.push(it);
  });
  updateCartCount();
}

function updateCartCount(bump = false) {
  saveCart();
  const count = $('#cart-count');
  const qty = cart.reduce((s, it) => s + it.qty, 0);
  count.textContent = qty > 99 ? '99+' : qty;
  // Пустую корзину в шапке не показываем — значок появляется с первым товаром
  $('#cart-btn').hidden = !cart.length;
  $('#cart-btn').setAttribute('aria-label', `Корзина, товаров: ${qty}`);
  if (bump) {
    count.classList.remove('is-bump');
    void count.offsetWidth;
    count.classList.add('is-bump');
  }
}

/* Строки «Стоимость / Скидка / К оплате»: первые две — только когда есть скидка */
function totalsHtml(items, label) {
  const sum = (k) => items.reduce((s, it) => s + it[k], 0);
  const discount = sum('discount');
  return `${
    discount
      ? `<div class="totals__row"><span>Стоимость</span><span>${rub(sum('subtotal'))}</span></div>
         <div class="totals__row totals__row--good"><span>Скидка</span><span>−${rub(discount)}</span></div>`
      : ''
  }<div class="totals__row totals__row--main"><span>${label}</span><span>${rub(sum('total'))}</span></div>`;
}

function renderCart() {
  const body = $('#cart-body');
  const scrollTop = $('.cart-list', body)?.scrollTop || 0;
  if (!cart.length) {
    body.innerHTML = `<div class="cart-empty"><span class="cart-empty__icon">${icon('cart')}</span>
      <p class="cart-empty__title">Корзина пуста</p><p>Выберите тариф, страну и срок — прокси появятся здесь.</p></div>
      <button type="button" class="btn btn--primary btn--lg btn--block" data-close data-goto="hero">Выбрать прокси</button>`;
    return;
  }
  body.innerHTML = `
    <ul class="cart-list" tabindex="0" aria-label="Товары в корзине">${cart
      .map(
        (it, i) => `<li class="cart-row">
          <div class="cart-row__info"><b>${esc(itemTitle(it))}</b>
            <span>${esc([countryById[it.country].name, it.city ? `${it.operator}, ${it.city}` : null, periodById[it.period].label].filter(Boolean).join(' · '))}</span>
            ${it.coupon ? `<span class="cart-row__coupon">Купон ${esc(it.coupon)}</span>` : ''}
          </div>
          <button type="button" class="cart-row__remove" data-cart-remove="${i}" aria-label="Удалить: ${esc(itemTitle(it))}">${icon('trash')}</button>
          <div class="cart-step" role="group" aria-label="Количество, шт.">
            <button type="button" data-cart-step="${i}" data-delta="-1" aria-label="Меньше"${it.qty <= 1 ? ' disabled' : ''}>−</button>
            <span aria-live="polite">${it.qty}</span>
            <button type="button" data-cart-step="${i}" data-delta="1" aria-label="Больше"${it.qty >= itemStock(it) ? ' disabled' : ''}>+</button>
          </div>
          <div class="cart-row__price">${it.discount ? `<s>${rub(it.subtotal)}</s>` : ''}<b>${rub(it.total)}</b></div>
        </li>`,
      )
      .join('')}</ul>
    <div class="cart-foot">
      <div class="totals">${totalsHtml(cart, 'Итого')}</div>
      <button type="button" class="btn btn--primary btn--xl btn--block" data-cart-checkout>Перейти к оплате</button>
      <button type="button" class="cart-foot__more" data-close>Добавить ещё прокси</button>
    </div>`;
  $('.cart-list', body).scrollTop = scrollTop;
}

let checkoutSource = null;
let checkoutItems = [];

function renderCheckoutItems() {
  $('#checkout-items').innerHTML = checkoutItems
    .map(
      (it) => `<div class="co__item">
          <div class="co__item-info"><b>${esc(itemTitle(it))}</b><span>${esc(itemMeta({ ...it, coupon: null }))}</span></div>
          <div class="co__item-price">${rub(it.subtotal)}</div></div>`,
    )
    .join('');
  $('#checkout-totals').innerHTML = `<div class="totals">${totalsHtml(checkoutItems, 'К оплате')}</div>`;
  $('#checkout-pay').textContent = `Оплатить ${rub(checkoutItems.reduce((s, it) => s + it.total, 0))}`;
}

// Заказ гостя ждёт входа: оплата доступна только авторизованным
let pendingOrder = null;

function openCheckout(items, source) {
  if (!authUser) {
    pendingOrder = { items, source };
    // Что именно оформляем: из формы — её выбор, из корзины — число позиций
    const sum = rub(items.reduce((t, it) => t + it.total, 0));
    $('#auth-order-title').textContent = source === 'cart' ? `Корзина на ${sum}` : `Вы оформляете заказ на ${sum}`;
    $('#auth-order-text').textContent =
      items.length === 1
        ? `${itemTitle(items[0])}
${itemMeta({ ...items[0], coupon: null })}`
        : `${items.length} ${plural(items.length, ['позиция', 'позиции', 'позиций'])}`;
    return showAuth('register');
  }
  checkoutItems = items;
  checkoutSource = source;
  renderCheckoutItems();
  resetForm('#checkout-form', '#checkout-success');
  // У лицензии ProxyFarm купонов нет
  $('#checkout-coupon-block').hidden = source === 'farm';
  $('#checkout-coupon').open = false;
  const code = source === 'config' ? state.coupon : items.find((it) => it.coupon)?.coupon || '';
  $('#checkout-coupon-input').value = code;
  showCheckoutCoupon(code);
  openDialog($('#checkout-dialog'));
  $('#checkout-dialog').scrollTop = 0;
  // На mobile не открываем клавиатуру сразу — сначала человек видит заказ и сумму
  if (!mqSmall.matches) $('#pay-options input:checked')?.focus();
}

/* Купон: применён — строка с кодом и «Убрать»; иначе поле ввода и, если нужно, причина отказа */
function showCheckoutCoupon(code) {
  const msg = $('#checkout-coupon-msg');
  msg.className = 'coupon__msg';
  msg.textContent = '';
  const applied = checkoutItems.find((it) => it.coupon)?.coupon;
  $('#checkout-coupon').hidden = Boolean(applied);
  $('#checkout-coupon-ok').hidden = !applied;
  if (applied) {
    const promo = data.promos.find((p) => p.code === applied);
    $('#checkout-coupon-code').textContent = `${applied} −${promo.discount}%`;
  } else if (code) {
    const check = checkCoupon(code, checkoutItems[0]);
    $('#checkout-coupon').open = true;
    msg.classList.add(`is-${check.level}`);
    msg.textContent = check.msg;
  }
}

function setCheckoutCoupon(code) {
  if (checkoutSource === 'config') {
    state.coupon = code;
    updateConfig();
    checkoutItems = [itemFromState()];
  } else if (!code || checkoutItems.some((it) => checkCoupon(code, it).ok)) {
    checkoutItems.forEach((it) => reprice(it, code));
    saveCart();
  }
  $('#checkout-coupon-input').value = code;
  renderCheckoutItems();
  showCheckoutCoupon(code);
}

function applyCheckoutCoupon() {
  const code = $('#checkout-coupon-input').value.trim().toUpperCase();
  if (!code) {
    const msg = $('#checkout-coupon-msg');
    msg.className = 'coupon__msg is-error';
    msg.textContent = 'Введите код купона.';
    return $('#checkout-coupon-input').focus();
  }
  setCheckoutCoupon(code);
  if (!$('#checkout-coupon-ok').hidden) $('#checkout-coupon-clear').focus();
}

function renderPayOptions() {
  const { methods, extra } = data.payments;
  const tile = (m, checked, cls = '') => `<label class="pay-option${cls}"><input type="radio" name="pay" value="${m.id}"${checked ? ' checked' : ''}>
        <span class="pay-option__body">${icon(m.icon)}<span class="pay-option__name">${esc(m.full ?? m.label)}</span></span></label>`;
  const box = $('#pay-options');
  // на ПК первые два дополнительных видны сразу (ровные три ряда), на телефоне — только основные
  const PC_EXTRA = 2;
  const more = (n) => `Ещё ${n} ${plural(n, ['способ', 'способа', 'способов'])}`;
  const moreText = `<span class="pay-more__mob">${more(extra.length)}</span><span class="pay-more__pc">${more(extra.length - PC_EXTRA)}</span>`;
  box.innerHTML =
    methods.map((m, i) => tile(m, i === 0)).join('') +
    extra.map((m, i) => tile(m, false, ` pay-option--extra${i < PC_EXTRA ? ' pay-option--pc' : ''}`)).join('') +
    `<button type="button" class="pay-option__body pay-more" aria-expanded="false" aria-controls="pay-options"><span class="pay-more__text">${moreText}</span><span class="pay-more__chev">${icon('chevron')}</span></button>`;
  const btn = $('.pay-more', box);
  btn.addEventListener('click', () => {
    const open = box.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', String(open));
    $('.pay-more__text', btn).innerHTML = open ? 'Свернуть' : moreText;
    // на телефоне подкручиваем, чтобы раскрытый список был виден над кнопкой оплаты
    if (open && mqSmall.matches) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
}

function resetForm(formSel, successSel) {
  const form = $(formSel);
  form.hidden = false;
  $(successSel).hidden = true;
  $$('.field__error', form).forEach((el) => (el.textContent = ''));
  $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
}

function validateEmail(input, err, emptyText = 'Введите e-mail — на него придут доступы.') {
  const v = input.value.trim();
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  input.setAttribute('aria-invalid', String(!ok));
  err.textContent = ok ? '' : v ? 'Похоже, в адресе ошибка. Пример: name@mail.ru' : emptyText;
  return ok;
}

function validateConsent(cb, err) {
  cb.setAttribute('aria-invalid', String(!cb.checked));
  err.textContent = cb.checked ? '' : 'Нужно согласие на обработку данных.';
  return cb.checked;
}

/* ---------- Вход, регистрация и сброс пароля (одно окно) ---------- */
const AUTH_TITLES = { login: 'Вход', code: 'Подтверждение входа', register: 'Регистрация', reset: 'Восстановление пароля', sent: 'Проверьте почту' };
let authUser = null;
let authEmail = ''; // кто проходит второй шаг
let authCodeControl;

function showAuth(view) {
  const d = $('#auth-dialog');
  const current = $('[data-auth-view]:not([hidden]) input[name="email"]', d)?.value.trim();
  const isOpen = d.open;
  const known = (isOpen && current) || '';
  $$('[data-auth-view]', d).forEach((el) => {
    el.hidden = el.dataset.authView !== view;
    $$('.field__error', el).forEach((p) => (p.textContent = ''));
    $$('[aria-invalid]', el).forEach((i) => i.removeAttribute('aria-invalid'));
    $$('[name="password"]', el).forEach((i) => {
      i.value = '';
      setPassVisible(i, false);
    });
  });
  $('#auth-title').textContent = AUTH_TITLES[view];
  if (view === 'code') authCodeControl.reset();
  $('#auth-order').hidden = !pendingOrder || !['login', 'register', 'code'].includes(view);
  const form = $(`[data-auth-view="${view}"]`, d);
  const email = $('input[name="email"]', form);
  // адрес переносится между видами
  if (email && known) email.value = known;
  openDialog(d);
  d.scrollTop = 0;
  if (view === 'code') return authCodeControl.focus();
  if (!mqSmall.matches) (email && !email.value ? email : $('[name="password"], .btn', form) || email)?.focus();
}

function setPassVisible(input, on) {
  input.type = on ? 'text' : 'password';
  const eye = input.parentElement.querySelector('[data-auth-eye]');
  eye.setAttribute('aria-pressed', String(on));
  eye.setAttribute('aria-label', on ? 'Скрыть пароль' : 'Показать пароль');
}

function validatePass(input, err, isNew) {
  const v = input.value;
  const msg = !v ? 'Введите пароль.' : isNew && v.length < 8 ? 'Минимум 8 символов.' : '';
  input.setAttribute('aria-invalid', String(!!msg));
  err.textContent = msg;
  return !msg;
}

// Вход помним в браузере: вернулись из кабинета — вы всё ещё вошли. На сайте это делает сессия сервера
const AUTH_KEY = 'frigate-auth';
const CABINET = './lk/proxy.html';
// Пришли со страницы ProxyFarm: после входа — туда, куда шли
const AUTH_NEXT = { farm: './lk/farm.html#30', partners: './lk/partners.html' };
let authNext = null;

function setAuth(user) {
  authUser = user;
  $('#checkout-account').textContent = user === true ? 'Вход через T-ID' : user;
  $('.header__login-text').textContent = 'Кабинет';
  $('.header__login').setAttribute('aria-label', 'Личный кабинет');
  $('.nav__login').lastChild.textContent = 'Кабинет';
  $$('a[data-auth="login"]').forEach((a) => (a.href = CABINET));
}

function finishAuth(email, msg) {
  setAuth(email || true);
  try {
    localStorage.setItem(AUTH_KEY, email || 't-id');
  } catch {
    /* без хранилища вход живёт до перезагрузки */
  }
  const order = pendingOrder;
  pendingOrder = null;
  $('#auth-dialog').close();
  if (order?.test) showTestReady();
  else if (order) openCheckout(order.items, order.source);
  else return location.assign(authNext || CABINET);
  toast(msg);
}

// Вернулись кнопкой «Назад», а в кабинете за это время вышли (или вошли): сохранённая браузером страница показывала бы старое
addEventListener('pageshow', (e) => {
  try {
    if (e.persisted && !!localStorage.getItem(AUTH_KEY) !== !!authUser) location.reload();
  } catch {
    /* без хранилища нечего сверять */
  }
});

// При входе ровно 5 цифр. Подлинность и одноразовость кода проверяет сервер.
function submitCode() {
  const v = authCodeControl.getValue();
  const msg = /^\d{5}$/.test(v) ? '' : authCodeControl.hasValue() ? 'Введите все 5 цифр кода.' : 'Введите код из 5 цифр.';
  authCodeControl.setInvalid(!!msg);
  $('#auth-code-err').textContent = msg;
  if (msg) return authCodeControl.focus();
  finishAuth(authEmail, 'Вы вошли в аккаунт');
}

function bindAuthCode(d) {
  authCodeControl = bindDigitCode($('.auth__digits', d), $('#auth-code'), $('#auth-code-err'));
  const call = $('#call-dialog');
  const { callNumber, accountPhone } = data.auth;
  const tel = callNumber.replace(/\s/g, '');
  $('#call-number b').textContent = callNumber;
  $('#call-from').textContent = accountPhone;
  $('#call-dial').href = `tel:${tel}`;
  $('#call-number').addEventListener('click', async () => toast((await copyText(tel)) ? 'Номер скопирован' : 'Не удалось скопировать'));
  const resend = $('[data-auth-resend]', d);
  let timer;
  // Повторная отправка — не чаще раза в минуту
  resend.addEventListener('click', () => {
    if (resend.getAttribute('aria-disabled') === 'true') return;
    let left = 60;
    const tick = () => {
      const done = !left;
      $('.auth__row-text', resend).textContent = done ? 'Не пришёл код' : `Отправить ещё раз через ${left--} с`;
      resend.setAttribute('aria-disabled', String(!done));
      if (done) clearInterval(timer);
    };
    clearInterval(timer);
    tick();
    timer = setInterval(tick, 1000);
    $('#auth-code-hint').textContent = 'Код отправлен в Telegram ещё раз';
    srStatus('Код отправлен в Telegram ещё раз');
  });
  $('[data-auth-call]', d).addEventListener('click', () => openDialog(call));
}

function bindAuth() {
  const d = $('#auth-dialog');
  try {
    const saved = localStorage.getItem(AUTH_KEY);
    if (saved) setAuth(saved === 't-id' ? true : saved);
  } catch {
    /* см. выше */
  }
  // Закрыли окно без входа: заказ остаётся в корзине или форме
  d.addEventListener('close', () => {
    pendingOrder = null;
    authNext = null;
  });
  const query = new URLSearchParams(location.search);
  if (query.has('auth')) {
    const next = AUTH_NEXT[query.get('next')];
    if (authUser) location.replace(next || CABINET);
    else
      setTimeout(() => {
        authNext = next;
        showAuth(query.get('auth') === 'login' ? 'login' : 'register');
        history.replaceState(null, '', location.pathname);
      });
  }
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-auth]');
    if (!link) return;
    if (authUser && !d.open) {
      if (link.matches('a')) return; // обычная ссылка на кабинет
      return location.assign(CABINET);
    }
    e.preventDefault();
    showAuth(link.dataset.auth);
  });
  d.addEventListener('click', (e) => {
    const eye = e.target.closest('[data-auth-eye]');
    if (eye) {
      const input = $('input', eye.parentElement);
      setPassVisible(input, input.type === 'password');
    }
    if (e.target.closest('[data-auth-tid]')) finishAuth('', 'Вы вошли через T-ID');
  });
  bindAuthCode(d);
  d.addEventListener('input', (e) => {
    const i = e.target;
    if (i.getAttribute('aria-invalid') !== 'true') return;
    i.removeAttribute('aria-invalid');
    const err = $(`#${i.id}-err`);
    if (err) err.textContent = '';
  });
  d.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const view = form.dataset.authView;
    if (view === 'code') return submitCode();
    const email = $('[name="email"]', form);
    const pass = $('[name="password"]', form);
    const consent = $('[type="checkbox"]', form);
    const bad = [
      !validateEmail(email, $(`#${email.id}-err`), 'Введите e-mail.') && email,
      pass && !validatePass(pass, $(`#${pass.id}-err`), view === 'register') && pass,
      consent && !validateConsent(consent, $(`#${consent.id}-err`)) && consent,
    ].find(Boolean);
    if (bad) return bad.focus();
    const value = email.value.trim();
    if (view === 'reset') {
      $('#auth-sent-text').textContent = `Если аккаунт ${value} существует, мы отправили на него ссылку для нового пароля. Не пришло письмо — проверьте папку «Спам».`;
      return showAuth('sent');
    }
    if (view === 'login') {
      authEmail = value;
      return showAuth('code');
    }
    // Согласие уже дано при регистрации: в оплате второй раз не спрашиваем
    if (view === 'register') $('#checkout-consent').checked = true;
    finishAuth(value, 'Аккаунт создан, вы вошли');
  });
}

function bindCheckout() {
  bindAuth();
  renderPayOptions();
  $('#checkout-coupon-apply').addEventListener('click', applyCheckoutCoupon);
  $('#checkout-coupon-clear').addEventListener('click', () => {
    setCheckoutCoupon('');
    $('#checkout-coupon summary').focus();
  });
  $('#checkout-coupon').addEventListener('toggle', (e) => {
    if (e.target.open && !mqSmall.matches && !$('#checkout-coupon-input').value) $('#checkout-coupon-input').focus();
  });
  // «Изменить»: заказ из корзины — назад в корзину, иначе — к форме
  $('#checkout-edit').addEventListener('click', () => {
    $('#checkout-dialog').close();
    if (checkoutSource === 'cart') {
      renderCart();
      openDialog($('#cart-dialog'));
    }
  });
  // Другой аккаунт: окно входа поверх оплаты, заказ остаётся на месте
  $('#checkout-switch').addEventListener('click', () => showAuth('login'));
  $('#checkout-consent').addEventListener('change', (e) => {
    if (e.target.checked) validateConsent(e.target, $('#checkout-consent-err'));
  });
  $('#checkout-coupon-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyCheckoutCoupon();
    }
  });
  $('#checkout-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const consent = $('#checkout-consent');
    const okConsent = validateConsent(consent, $('#checkout-consent-err'));
    if (!okConsent) return consent.focus();

    const pay = $('#pay-options input:checked');
    const payLabel = pay.closest('label').textContent.trim();
    const qty = checkoutItems.reduce((s, it) => s + it.qty, 0);
    const what = checkoutItems.every((it) => it.kind === FARM) ? 'Ключ лицензии ProxyFarm и инструкция появятся' : `Доступы к ${qty} прокси и инструкции появятся`;
    $('#checkout-success-text').textContent = `${what} в личном кабинете в течение 5 минут после оплаты (${payLabel}).`;
    $('#checkout-form').hidden = true;
    $('#checkout-success').hidden = false;
    $('#checkout-cabinet').focus();
    if (checkoutSource === 'cart') {
      cart.length = 0;
      updateCartCount();
    }
  });

  $('#cart-btn').addEventListener('click', () => {
    renderCart();
    openDialog($('#cart-dialog'));
  });
  $('#cart-body').addEventListener('click', (e) => {
    const rm = e.target.closest('[data-cart-remove]');
    if (rm) {
      cart.splice(Number(rm.dataset.cartRemove), 1);
      updateCartCount();
      renderCart();
      const next = $(`[data-cart-remove="${Math.min(Number(rm.dataset.cartRemove), cart.length - 1)}"]`);
      (next || $('#cart-body button') || $('#cart-dialog [data-close]')).focus({ preventScroll: true });
    }
    const step = e.target.closest('[data-cart-step]');
    if (step) {
      const i = Number(step.dataset.cartStep);
      cart[i].qty += Number(step.dataset.delta);
      reprice(cart[i]);
      updateCartCount();
      renderCart();
      const again = $(`[data-cart-step="${i}"][data-delta="${step.dataset.delta}"]`);
      (again.disabled ? $(`[data-cart-step="${i}"]:not(:disabled)`) : again)?.focus({ preventScroll: true });
    }
    if (e.target.closest('[data-cart-checkout]')) {
      $('#cart-dialog').close();
      openCheckout([...cart], 'cart');
    }
  });
}

/* ==========================================================================
   Модалка теста
   ========================================================================== */
/* Как покупка: сначала выбор (тип и локация), вход — в конце; доступ появляется в личном кабинете */
const test = {};

const testLabel = () => {
  const t = typeById[test.type];
  return `${t.fullName.replace('|', ' ')}
${[countryById[test.country].name, test.op?.replace('|', ', ')].filter(Boolean).join(', ')}`;
};

function setTestCountry(id) {
  const c = countryById[id];
  test.country = id;
  const op = isMobileType(test.type) && c.operators?.[0];
  test.op = op ? `${op.name}|${bestCity(op).name}` : null;
}

function renderTestLocation() {
  renderDropdown($('#test-country-field'), {
    id: 'tcountry',
    label: 'Страна',
    value: test.country,
    options: countriesFor(test.type).map((c) => {
      const off = stockOf(c, test.type) === 0;
      return { value: c.id, label: c.name, flag: c.flag, disabled: off, meta: off ? 'нет в наличии' : '' };
    }),
    onChange: (v) => {
      setTestCountry(v);
      renderTestLocation();
    },
  });
  $('#tcountry-btn').disabled = !countriesFor(test.type).length;
  const ops = isMobileType(test.type) && countryById[test.country]?.operators;
  renderDropdown($('#test-op-field'), {
    id: 'top',
    label: 'Оператор и город',
    value: ops ? test.op : '',
    options: ops
      ? ops.flatMap((o) => [{ group: o.name }, ...o.cities.map((c) => ({ value: `${o.name}|${c.name}`, label: c.name, display: `${o.name}, ${c.name}` }))])
      : [{ value: '', label: 'Не требуется для IPv4' }],
    onChange: (v) => {
      test.op = v;
      renderTestLocation();
    },
  });
  $('#top-btn').disabled = !ops;
}

function setTestType(id) {
  if (!typeById[id]) id = types[0].id;
  test.type = id;
  const list = countriesFor(id).filter((c) => stockOf(c, id) > 0);
  // Страна остаётся, если в ней есть этот тип, иначе — с наибольшим наличием
  if (!list.some((c) => c.id === test.country)) test.country = list.length ? list.reduce((a, b) => (stockOf(b, id) > stockOf(a, id) ? b : a)).id : countriesFor(id)[0]?.id;
  const ops = countryById[test.country]?.operators;
  const keep = isMobileType(id) && ops?.some((o) => o.cities.some((c) => `${o.name}|${c.name}` === test.op));
  if (!keep && test.country) setTestCountry(test.country);
  if (!test.country) test.op = null;
  renderTestLocation();
  $('#test-submit').disabled = !list.length;
  $('#test-error').textContent = list.length ? '' : 'Для этого тарифа пока нет доступных прокси. Выберите другой тариф.';
}

function renderTestType() {
  renderDropdown($('#test-type-field'), {
    id: 'ttype', label: 'Тариф', value: test.type,
    options: types.map((t) => {
      const available = countriesFor(t.id).some((c) => stockOf(c, t.id) > 0);
      return { value: t.id, label: (t.fullName || t.name).replaceAll('|', ' '), meta: available ? t.audienceShort : 'Нет в наличии', disabled: !available };
    }),
    onChange: (id) => { setTestType(id); renderTestType(); },
  });
}

function openTest(initialType = state.type) {
  $('#test-fine').innerHTML = `${data.test.durationMinutes} минут, без оплаты и привязки карты${ask(data.test.question)}`;
  $('#test-note').textContent = authUser ? 'Доступ появится в личном кабинете' : 'Доступ появится в личном кабинете после входа';
  resetForm('#test-form', '#test-success');
  // Стартуем с того, что выбрано в форме первого экрана
  test.country = state.country;
  test.op = state.operator ? `${state.operator}|${state.city}` : null;
  setTestType(initialType);
  renderTestType();
  openDialog($('#test-dialog'));
  $('#test-dialog').scrollTop = 0;
  $('#ttype-btn').focus();
}

function showTestReady() {
  const place = [countryById[test.country].name, test.op?.replace('|', ', ')].filter(Boolean).join(', ');
  $('#test-done').innerHTML = [['Тип', typeById[test.type].fullName.replace('|', ' ')], ['Локация', place], ['Срок', `${data.test.durationMinutes} минут`]]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
    .join('');
  $('#test-success-text').textContent = 'Домен, порт, логин и пароль — в личном кабинете.';
  $('#test-form').hidden = true;
  $('#test-success').hidden = false;
  openDialog($('#test-dialog'));
  $('#test-cabinet').focus({ preventScroll: true });
}

function bindTest() {
  const dialog = $('#test-dialog');
  dialog.addEventListener('scroll', (e) => !e.target.closest?.('.dd__list') && closeDropdown(false), true);
  dialog.addEventListener('close', () => closeDropdown(false));
  $('#test-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!countriesFor(test.type).some((c) => c.id === test.country && stockOf(c, test.type) > 0)) {
      setTestType(test.type);
      return;
    }
    if (authUser) return showTestReady();
    // Гость: регистрация или вход, затем тест выдаётся сразу
    $('#test-dialog').close();
    pendingOrder = { test: true };
    $('#auth-order-title').textContent = `Тест на ${data.test.durationMinutes} минут`;
    $('#auth-order-text').textContent = testLabel();
    showAuth('register');
  });
}

/* ==========================================================================
   Диалоги, тосты, подсказки
   ========================================================================== */
function openDialog(d) {
  if (!d.open) d.showModal();
  syncHeaderCta();
}

const openDialogEl = () => $$('dialog[open]').at(-1);

/* Тост и подсказка должны быть над модалкой (top layer), поэтому переносим их внутрь открытого диалога */
function hostFor(el) {
  return el?.closest('dialog') || openDialogEl() || document.body;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  const host = hostFor(null);
  if (t.parentElement !== host) host.append(t);
  t.textContent = msg;
  t.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-visible'), 3000);
}

const srStatus = (msg) => {
  $('#sr-status').textContent = '';
  setTimeout(() => ($('#sr-status').textContent = msg), 50);
};

const tipEl = $('#tooltip');
let tipFor = null;

// Телефон: подсказка — окошко по центру экрана (наведения нет), закрывается крестиком, «назад» и тапом мимо
function openTipBox(btn) {
  const d = $('#tip-dialog');
  const [term, ...rest] = btn.dataset.tip.split(/[  ]—[  ]/);
  const text = rest.join(' — ');
  $('#tip-title').textContent = text ? term : 'Подсказка';
  $('#tip-text').textContent = text ? text[0].toUpperCase() + text.slice(1) : term;
  openDialog(d);
}

function showTip(btn) {
  const host = hostFor(btn);
  if (tipEl.parentElement !== host) host.append(tipEl);
  tipFor = btn;
  tipEl.textContent = btn.dataset.tip;
  tipEl.className = `tooltip${btn.classList.contains('ask') ? ' tooltip--ask' : ''}`;
  tipEl.hidden = false;
  const r = btn.getBoundingClientRect();
  const w = tipEl.offsetWidth;
  const h = tipEl.offsetHeight;
  const vw = document.documentElement.clientWidth;
  const left = clamp(r.left + r.width / 2 - w / 2, 8, vw - w - 8);
  let top = r.top - h - 8;
  if (top < 72) top = r.bottom + 8;
  tipEl.style.left = `${left}px`;
  tipEl.style.top = `${top}px`;
}

function hideTip() {
  tipEl.hidden = true;
  tipFor = null;
}

function bindTips() {
  document.addEventListener('mouseover', (e) => {
    const b = e.target.closest('.tip, .ask');
    if (b && b !== tipFor && !mqSmall.matches) showTip(b);
  });
  document.addEventListener('mouseout', (e) => {
    const b = e.target.closest('.tip, .ask');
    if (b && !b.contains(e.relatedTarget) && document.activeElement !== b) hideTip();
  });
  document.addEventListener('focusin', (e) => {
    const b = e.target.closest?.('.tip, .ask');
    if (b) {
      if (!mqSmall.matches) showTip(b);
    } else if (tipFor) hideTip();
  });
  window.addEventListener('scroll', () => tipFor && hideTip(), { passive: true });
}

/* ==========================================================================
   Шапка: меню, «Ещё», язык, основная кнопка
   ========================================================================== */
function setMenu(open) {
  const nav = $('#nav');
  const burger = $('#burger');
  nav.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (open) $('.nav__link', nav).focus();
}

/* Выпадающие списки шапки: открыт только один, без аргумента закрываются все */
function setMore(open) {
  $$('.nav__more-btn').forEach((btn) => {
    btn.setAttribute('aria-expanded', String(btn === open));
    btn.nextElementSibling.hidden = btn !== open;
  });
}

function bindHeader() {
  $('#burger').addEventListener('click', () => setMenu(!$('#nav').classList.contains('is-open')));
  $('#nav').addEventListener('click', (e) => {
    if (e.target.closest('a[href^="#"]:not([data-stub])')) setMenu(false);
  });
  $$('.nav__more-btn').forEach((b) => b.addEventListener('click', () => setMore(b.nextElementSibling.hidden ? b : null)));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav__more-btn')) setMore(null);
  });
  window.matchMedia('(min-width: 768px)').addEventListener('change', (e) => e.matches && setMenu(false));

  $$('[data-lang]').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.lang === 'en') toast('Английская версия в прототипе не переведена');
    }),
  );
}

/* «Купить прокси» в шапке: скрыта, пока видна кнопка формы первого экрана; цвет не меняется */
let ctaRaf = 0;
function syncHeaderCta() {
  cancelAnimationFrame(ctaRaf);
  ctaRaf = requestAnimationFrame(() => {
    const top = $('.header').getBoundingClientRect().bottom;
    // пока кнопка формы на экране, в шапке она не дублируется
    const buy = $('#qb-buy').getBoundingClientRect();
    $('.header').classList.toggle('header--top', buy.bottom > top);
    // ПК: над первым экраном шапка без плашки, дальше — белая полоса
    $('.header').classList.toggle('header--light', $('#hero').getBoundingClientRect().bottom <= top);
    $('.header').classList.toggle('header--moved', scrollY > 8);
  });
}

/* ==========================================================================
   Отзывы: карусель
   ========================================================================== */
function renderReviews() {
  const list = [...data.reviews].sort((a, b) => b.date.localeCompare(a.date));
  $('#review-track').innerHTML = list
    .map(
      (r, i) => `<article class="review" aria-label="Отзыв: ${esc(r.name)}">
        <div class="review__head">
          <span class="review__avatar" aria-hidden="true">${esc(initials(r.name))}</span>
          <div class="review__who"><p class="review__name">${esc(r.name)}</p><p class="review__date"><span class="review__src">${esc(r.source)} · </span>${formatDate(r.date)}</p></div>
          <span class="badge badge--neutral">${esc(r.source)}</span>
        </div>
        ${Number.isFinite(r.rating) ? `<span class="review__stars" role="img" aria-label="Оценка ${r.rating} из 5">${starsRow(r.rating)}</span>` : ''}
        <p class="review__text" id="review-text-${i}">${esc(r.text)}</p>
        <button type="button" class="linklike review__more" aria-expanded="false" aria-controls="review-text-${i}" data-review="${i}" hidden>Читать полностью</button>
      </article>`,
    )
    .join('');
  renderReviewMarquee(list);
}

/* ПК: бегущая лента отзывов в духе proxy-seller — аватар с инициалами, имя, площадка и дата, звёзды, текст.
   Список повторён дважды для бесшовной прокрутки; копия скрыта от скринридеров и клавиатуры */
const initials = (name) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .replace(/[^А-ЯЁA-Z]/gi, '')
    .slice(0, 2)
    .toUpperCase();

function reviewCard(r, i, copy) {
  return `<article class="rcard"${copy ? ' aria-hidden="true" inert' : ''}>
      <div class="rcard__head">
        <span class="rcard__avatar" aria-hidden="true">${esc(initials(r.name))}</span>
        <div class="rcard__who">
          <p class="rcard__name">${esc(r.name)}</p>
          <p class="rcard__meta">${esc(r.source)} · ${formatDate(r.date)}</p>
        </div>
      </div>
      ${Number.isFinite(r.rating) ? `<span class="rcard__stars" role="img" aria-label="Оценка ${r.rating} из 5">${starsRow(r.rating)}</span>` : ''}
      <p class="rcard__text">${esc(r.text)}</p>
      <button type="button" class="rcard__more" data-review="${i}" hidden>Читать полностью</button>
    </article>`;
}

function renderReviewMarquee(list) {
  const cards = list.map((r, i) => reviewCard(r, i, false)).join('');
  const copies = list.map((r, i) => reviewCard(r, i, true)).join('');
  $('#review-marquee-track').innerHTML = cards + copies;
  $('#review-bonus').textContent = ` −${data.reviewPromo.discount}%`;
}

function checkMarqueeClamp() {
  $$('.rcard').forEach((card) => {
    const p = $('.rcard__text', card);
    $('.rcard__more', card).hidden = p.scrollHeight <= p.clientHeight + 1;
  });
}

function bindReviewMarquee() {
  const list = [...data.reviews].sort((a, b) => b.date.localeCompare(a.date));
  $('#reviews').addEventListener('click', (e) => {
    const b = e.target.closest('[data-review]');
    if (!b || (b.matches('.review__more') && !mqSmall.matches)) return;
    const r = list[Number(b.dataset.review)];
    $('#review-dialog-avatar').textContent = initials(r.name);
    $('#review-dialog-title').textContent = r.name;
    $('#review-dialog-meta').textContent = `${r.source} · ${formatDate(r.date)}`;
    $('#review-dialog-body').innerHTML = `
      <div class="rview">
        ${Number.isFinite(r.rating) ? `<span class="rcard__stars rview__stars" role="img" aria-label="Оценка ${r.rating} из 5">${starsRow(r.rating)}</span>` : ''}
        <p class="rview__text">${esc(r.text)}</p>
      </div>`;
    openDialog($('#review-dialog'));
  });
  checkMarqueeClamp();
  document.fonts?.ready.then(checkMarqueeClamp);
}

function checkClamp() {
  $$('.review').forEach((card) => {
    const p = $('.review__text', card);
    const b = $('.review__more', card);
    if (p.classList.contains('is-expanded')) return;
    b.hidden = p.scrollHeight <= p.clientHeight + 1;
  });
}

function bindCarousel() {
  const track = $('#review-track');
  const prev = $('#rev-prev');
  const next = $('#rev-next');
  const total = data.reviews.length;
  const metrics = () => {
    const card = $('.review', track);
    const cs = getComputedStyle(track);
    const gap = parseFloat(cs.columnGap) || 16;
    const inner = track.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const step = card.getBoundingClientRect().width + gap;
    return { step, visible: Math.max(1, Math.floor((inner + gap + 1) / step)) };
  };
  const update = () => {
    const { step, visible } = metrics();
    const first = Math.round(track.scrollLeft / step);
    const last = Math.min(total, first + visible);
    $('#rev-status').textContent = visible > 1 ? `${first + 1}–${last} из ${total}` : `${first + 1} из ${total}`;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  };
  // Быстрые нажатия подряд: считаем от цели прокрутки, а не от текущего положения
  let target = null;
  const go = (d) => {
    const { step } = metrics();
    target = clamp((target ?? Math.round(track.scrollLeft / step)) + d, 0, total - 1);
    track.scrollTo({ left: target * step, behavior: scrollBehavior() });
  };
  track.addEventListener('touchstart', () => (target = null), { passive: true });
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  let t;
  track.addEventListener(
    'scroll',
    () => {
      clearTimeout(t);
      t = setTimeout(() => {
        target = null;
        update();
      }, 120);
    },
    { passive: true },
  );
  track.addEventListener('click', (e) => {
    const b = e.target.closest('.review__more');
    if (!b || mqSmall.matches) return; // на телефоне полный отзыв — в окне, карточка не растёт
    const p = $(`#${b.getAttribute('aria-controls')}`);
    const open = p.classList.toggle('is-expanded');
    b.setAttribute('aria-expanded', String(open));
    b.textContent = open ? 'Свернуть' : 'Читать полностью';
  });
  update();
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      update();
      checkClamp();
    }, 120);
  });
}

/* ==========================================================================
   Акции
   ========================================================================== */
function renderPromos() {
  // Код копируется нажатием на плашку; условия и получение кода — на странице акций
  const cards = data.promos.map((p) => {
    const code = p.code
      ? `<button type="button" class="promo__code" data-copy-code="${esc(p.code)}" aria-label="Скопировать купон ${esc(p.code)}"><code>${esc(p.code)}</code>${icon('copy')}</button>`
      : `<div class="promo__code promo__code--personal"><code>${esc(p.codeLabel)}</code></div>`;
    return `<article class="promo">
      <h3 class="promo__title">${esc(p.title)}</h3>
      <p class="promo__cond">${esc(p.condition)}</p>
      <span class="promo__perf" aria-hidden="true"></span>
      ${code}
      <a class="btn btn--block" href="stocks.html#${p.id}">${esc(p.action)}<span class="sr-only">: ${esc(p.title)}</span></a>
    </article>`;
  });
  const pp = data.partnerPromo;
  // На телефоне купоны листаются свайпом, на ПК обёртка не участвует в раскладке (display: contents)
  $('#promos').innerHTML = `<div class="promos__track">${cards.join('')}</div><article class="promo promo--partner">
    <span class="badge badge--partner">Партнёр</span>
    <h3 class="promo__title">${esc(pp.title)}</h3>
    <p class="promo__cond">${esc(pp.text)}</p>
    <a class="btn btn--outline btn--block" href="${esc(pp.url)}" target="_blank" rel="noopener sponsored">${esc(pp.cta)}<span class="sr-only"> (откроется в новой вкладке)</span></a>
  </article>`;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/* ==========================================================================
   Чат
   ========================================================================== */
function setChat(open) {
  const panel = $('#chat-panel');
  panel.hidden = !open;
  $('#chat-fab').setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('chat-open', open);
  if (open) {
    fitChatToViewport();
    $('#chat-input').focus();
  } else {
    $('#chat-fab').focus();
  }
}

/* На mobile чат на весь экран; поле ввода держим над виртуальной клавиатурой */
function fitChatToViewport() {
  const panel = $('#chat-panel');
  const vv = window.visualViewport;
  if (mqSmall.matches && vv) {
    panel.style.height = `${vv.height}px`;
    panel.style.top = `${vv.offsetTop}px`;
  } else {
    panel.style.height = '';
    panel.style.top = '';
  }
}

function bindChat() {
  $('#chat-close').addEventListener('click', () => setChat(false));
  $('#chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#chat-input');
    const text = input.value.trim();
    if (!text) return;
    const log = $('#chat-log');
    log.insertAdjacentHTML('beforeend', `<p class="chat-msg chat-msg--me">${esc(text)}</p>`);
    input.value = '';
    log.scrollTop = log.scrollHeight;
    setTimeout(() => {
      log.insertAdjacentHTML(
        'beforeend',
        `<p class="chat-msg">Спасибо! Оператор ответит здесь в течение ${data.support.responseMinutes} минут. (В прототипе чат не подключён.)</p>`,
      );
      log.scrollTop = log.scrollHeight;
    }, 700);
  });
  window.visualViewport?.addEventListener('resize', () => !$('#chat-panel').hidden && fitChatToViewport());
  window.visualViewport?.addEventListener('scroll', () => !$('#chat-panel').hidden && fitChatToViewport());
  mqSmall.addEventListener('change', fitChatToViewport);
}

/* ==========================================================================
   Глобальные обработчики
   ========================================================================== */
function bindGlobal() {
  document.addEventListener('click', async (e) => {
    const t = e.target;

    const tipBtn = t.closest('.tip, .ask');
    if (tipBtn) {
      e.preventDefault();
      if (mqSmall.matches) openTipBox(tipBtn);
      else showTip(tipBtn);
      return;
    }
    if (tipFor) hideTip();

    // «Купить прокси» и «Выбрать прокси» ведут к форме первого экрана
    if (t.closest('a[href="#quickbuy"]')) {
      e.preventDefault();
      t.closest('dialog')?.close();
      goToQuickbuy();
      return;
    }

    const cfg = t.closest('[data-open-config]');
    if (cfg) {
      e.preventDefault();
      cfg.closest('dialog')?.close();
      openConfig(cfg.dataset.openConfig);
      return;
    }

    if (t.closest('[data-open-test]')) {
      e.preventDefault();
      openTest(t.closest('[data-open-test]').dataset.openTest || state.type);
      return;
    }

    // «Корзина» в футере — то же, что кнопка корзины в шапке
    if (t.closest('[data-open-cart]')) {
      $('#cart-btn').click();
      return;
    }

    const chatBtn = t.closest('[data-open-chat]');
    if (chatBtn) {
      setChat(chatBtn.id === 'chat-fab' ? $('#chat-panel').hidden : true);
      return;
    }

    if (t.closest('[data-open-leave]')) {
      openDialog($('#leave-dialog'));
      return;
    }

    const stub = t.closest('[data-stub]');
    if (stub) {
      e.preventDefault();
      toast(`«${stub.dataset.stub}» — отдельная страница, в прототипе не реализована`);
      return;
    }

    // Ссылки на сравнение сразу раскрывают таблицу
    if (t.closest('a[href="#compare"]')) $('#compare-all').open = true;

    const task = t.closest('[data-task]');
    if (task) {
      showReco(task.dataset.task);
      // Карточка ниже экрана — подтягиваем её вверх, плитки задач остаются на виду
      if (mqSmall.matches) {
        const below = $('#reco').getBoundingClientRect().bottom + 20 - window.innerHeight;
        const room = $('#tasks').getBoundingClientRect().top - $('.header').offsetHeight - 12;
        const by = Math.min(below, room);
        if (by > 0) window.scrollBy({ top: by, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      }
      return;
    }

    const copy = t.closest('[data-copy]');
    if (copy) {
      const code = copy.dataset.copy;
      await copyText(code);
      copy.textContent = 'Скопировано ✓';
      copy.classList.add('is-copied');
      srStatus(`Купон ${code} скопирован`);
      clearTimeout(copy._timer);
      copy._timer = setTimeout(() => {
        copy.textContent = 'Скопировать';
        copy.classList.remove('is-copied');
      }, 2000);
      return;
    }

    const promoCode = t.closest('[data-copy-code]');
    if (promoCode) {
      const code = promoCode.dataset.copyCode;
      if (!(await copyText(code))) return toast('Не удалось скопировать');
      toast(`Купон ${code} скопирован`);
      return;
    }

    if (t.closest('[data-close]')) {
      const d = t.closest('dialog');
      d.close();
      const goto = t.closest('[data-goto]');
      if (goto) $(`#${goto.dataset.goto}`).scrollIntoView({ behavior: scrollBehavior() });
      if (t.closest('[data-goto-buy]')) openConfig(test.type);
    }
  });

  // Клик по подложке закрывает модалку
  $$('dialog').forEach((d) =>
    d.addEventListener('click', (e) => {
      if (e.target === d) d.close();
    }),
  );

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (tipFor) hideTip();
    const drop = $('.nav__more-btn[aria-expanded="true"]');
    if (drop) {
      setMore(null);
      drop.focus();
      return;
    }
    if ($('#nav').classList.contains('is-open')) {
      setMenu(false);
      $('#burger').focus();
    }
    if (!$('#chat-panel').hidden && !openDialogEl()) setChat(false);
  });

  window.addEventListener('scroll', syncHeaderCta, { passive: true });
  window.addEventListener('resize', syncHeaderCta);
}

/* ==========================================================================
   Преимущества: окно из 3 карточек (ПК) — широкая активная и две следующие.
   На mobile — вертикальный аккордеон
   ========================================================================== */
let featIndex = 0;
let featTimer = 0;
let featPaused = false;
let featVisible = false;

function renderFeatures() {
  renderWhy();
  $('#features').innerHTML = data.benefits
    .map(
      (b, i) => `<article class="feature" data-feat="${i}">
        <button type="button" class="feature__head" id="feat-btn-${i}" aria-expanded="false" aria-controls="feat-body-${i}">
          <span class="feature__num">/${String(i + 1).padStart(2, '0')}</span>
          <span class="feature__title feature__title--full">${esc(b.title)}</span>
          <span class="feature__title feature__title--short" aria-hidden="true">${b.short.split('|').map(esc).join('<br>')}</span>
        </button>
        <div class="feature__body" id="feat-body-${i}" role="region" aria-labelledby="feat-btn-${i}">
          <p>${esc(b.text)}</p>
          ${b.cta === 'test' ? '<button type="button" class="feature__link" data-open-test>Получить бесплатный тест</button>' : ''}
        </div>
      </article>`,
    )
    .join('');
  setFeature(0);
}

function setFeature(i) {
  const n = data.benefits.length;
  featIndex = (i + n) % n;
  $$('.feature').forEach((f, k) => {
    const on = k === featIndex;
    f.classList.toggle('is-active', on);
    $('.feature__head', f).setAttribute('aria-expanded', String(on));
  });
  updateWhy();
}

/* Mobile-аккордеон переключается по таймеру; на ПК — по полоске прогресса (см. bindWhy) */
function scheduleFeature() {
  clearTimeout(featTimer);
  if (!mqNoSidebar.matches || reducedMotion.matches || featPaused || !featVisible) return;
  featTimer = setTimeout(() => {
    setFeature(featIndex + 1);
    scheduleFeature();
  }, 6500);
}

function bindFeatures() {
  const box = $('#features');
  box.addEventListener('click', (e) => {
    const head = e.target.closest('.feature__head');
    if (!head) return;
    setFeature(Number(head.closest('.feature').dataset.feat));
    scheduleFeature();
  });
  // Пауза, пока пользователь читает или работает с клавиатуры
  const pause = (v) => () => {
    featPaused = v;
    scheduleFeature();
  };
  box.addEventListener('pointerenter', pause(true));
  box.addEventListener('pointerleave', pause(false));
  box.addEventListener('focusin', pause(true));
  box.addEventListener('focusout', pause(false));
  new IntersectionObserver(([en]) => {
    featVisible = en.isIntersecting;
    scheduleFeature();
  }).observe(box);
}

/* ==========================================================================
   Преимущества на ПК: список всех пунктов слева, панель активного справа.
   Полоска под активным пунктом показывает время до автопереключения
   ========================================================================== */
function renderWhy() {
  $('#why').innerHTML = `
    <div class="why__list" role="tablist" aria-label="Преимущества" aria-orientation="vertical">
      ${data.benefits
        .map(
          (b, i) => `<button type="button" class="why__tab" role="tab" id="why-tab-${i}" data-why="${i}" aria-controls="why-panel" aria-selected="false" tabindex="-1">
            <span class="why__num">/${String(i + 1).padStart(2, '0')}</span>
            <span class="why__title">${esc(b.title)}</span>
            <span class="why__progress" aria-hidden="true"><span></span></span>
          </button>`,
        )
        .join('')}
    </div>
    <div class="why__panel" id="why-panel" role="tabpanel"></div>`;
}

function updateWhy() {
  const panel = $('#why-panel');
  if (!panel) return;
  const b = data.benefits[featIndex];
  const num = String(featIndex + 1).padStart(2, '0');
  $$('.why__tab').forEach((t, k) => {
    const on = k === featIndex;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  panel.setAttribute('aria-labelledby', `why-tab-${featIndex}`);
  panel.innerHTML = `
    <div class="why__panel-inner">
      <span class="why__panel-num">/${num}</span>
      <h3 class="why__panel-title">${esc(b.title)}</h3>
      <div class="why__panel-foot">
        <p class="why__panel-text">${esc(b.text)}</p>
        ${b.cta === 'test' ? '<button type="button" class="why__cta" data-open-test>Получить бесплатный тест</button>' : ''}
      </div>
    </div>`;
}

function bindWhy() {
  const why = $('#why');
  why.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-why]');
    if (tab) setFeature(Number(tab.dataset.why));
  });
  why.addEventListener('keydown', (e) => {
    if (!e.target.closest('.why__tab')) return;
    const n = data.benefits.length;
    let i = featIndex;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') i += 1;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') i -= 1;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = n - 1;
    else return;
    e.preventDefault();
    setFeature(i);
    $(`#why-tab-${featIndex}`).focus();
  });
  // Автопереключение: полоска прогресса активного пункта дошла до конца
  why.addEventListener('animationend', (e) => {
    const tab = e.target.closest('.why__tab');
    if (tab && e.target.parentElement.classList.contains('why__progress') && tab.getAttribute('aria-selected') === 'true') {
      setFeature(featIndex + 1);
    }
  });
  // На телефоне панель листается свайпом; листает человек — автопереключение останавливаем
  let touch = null;
  why.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touch = e.touches.length === 1 && e.target.closest('.why__panel') ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  why.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    why.classList.add('is-manual');
    setFeature(featIndex + (dx < 0 ? 1 : -1));
  }, { passive: true });
  // Пауза: курсор над блоком, фокус внутри или блок вне экрана
  const flag = (cls, v) => () => why.classList.toggle(cls, v);
  why.addEventListener('pointerenter', flag('is-hover', true));
  why.addEventListener('pointerleave', flag('is-hover', false));
  why.addEventListener('focusin', flag('is-focus', true));
  why.addEventListener('focusout', flag('is-focus', false));
  new IntersectionObserver(([en]) => why.classList.toggle('is-offscreen', !en.isIntersecting)).observe(why);
}

/* ==========================================================================
   Типы прокси: вкладки с описанием и цифрами
   ========================================================================== */
let productType = types.find((t) => t.popular)?.id ?? types[0].id;

/* Все тарифы общего каталога + лицензия ProxyFarm, без ограничения числа. */
const productTabs = () => [
  ...types.map((t) => ({ id: t.id, name: t.tableName, price: `от ${rub(priceFrom(t.id))}` })),
  { id: FARM, name: data.farm.name, price: `${rub(data.farm.pricePerModem)} за модем` },
];

function renderFarmProduct(panel) {
  const f = data.farm;
  const stats = [
    ['Цена', `${rub(f.pricePerModem)} за модем в месяц`],
    ['При оплате за год', `−${f.yearDiscount}%`],
    ['Пробный период', `${f.trialDays} дней бесплатно`],
    ['Модемов', `от ${f.minModems} до ${f.maxModems}`],
  ];
  panel.innerHTML = `
    <div class="product__main">
      <span class="badge badge--neutral">Софт для прокси-ферм</span>
      <h3 class="product__title">${esc(f.name)}</h3>
      <p class="product__desc">${esc(f.desc)}</p>
      <p class="product__best-title">Что даёт:</p>
      <ul class="product__best">${f.benefits.map((b) => `<li>${icon('check')}${esc(b)}</li>`).join('')}</ul>
      <div class="product__actions">
        <button type="button" class="btn btn--primary btn--xl" data-buy-farm>Купить лицензию</button>
        <a class="btn btn--outline btn--xl" href="#" data-stub="Регистрация в ProxyFarm">Попробовать ${f.trialDays} дней бесплатно</a>
      </div>
    </div>
    <ul class="product__stats">
      ${stats.map(([k, v]) => `<li class="stat"><span class="stat__label">${k}</span><span class="stat__value">${v}</span></li>`).join('')}
    </ul>`;
}

/* «Купить лицензию» из типов — переключает форму первого экрана на ProxyFarm */
function openFarmBuy() {
  qbMode = FARM;
  renderQuickbuy();
  $('#hero').scrollIntoView({ behavior: scrollBehavior() });
  $('#qb-buy').focus({ preventScroll: true });
}

function renderProduct() {
  const count = productTabs().length;
  $('#product-tabs').style.setProperty('--product-columns', Math.min(5, count > 5 ? Math.ceil(count / Math.ceil(count / 5)) : count));
  $('#product-tabs').innerHTML = productTabs()
    .map((t) => {
      const sel = t.id === productType;
      return `<button type="button" class="ptab" role="tab" id="ptab-${t.id}" data-ptype="${t.id}" aria-selected="${sel}" aria-controls="product-panel" tabindex="${sel ? 0 : -1}">
        <span class="ptab__name">${esc(t.name).replace(/[ \u00a0]мобильные$|^Лицензия[ \u00a0]/, '<span class="ptab__cut">$&</span>')}</span><span class="ptab__price">${t.price}</span></button>`;
    })
    .join('');
  const panel = $('#product-panel');
  panel.setAttribute('aria-labelledby', `ptab-${productType}`);
  if (productType === FARM) {
    renderFarmProduct(panel);
    syncHeaderCta();
    return;
  }
  const t = typeById[productType];
  const stats = [
    ['Скорость до', esc(t.speed) + (t.speedQuestion ? ask(t.speedQuestion) : '')],
    ['Подключений', esc(t.connections)],
    ['Пользователей на IP', esc(t.usersPerIp)],
    ['Трафик', esc(t.traffic)],
    [`Смена IP${tip('rotation')}`, esc(t.ipChange)],
    [`TCP-отпечаток${tip('tcp')}`, t.tcp ? 'Меняется' : 'Не меняется'],
  ];
  panel.innerHTML = `
    <div class="product__main">
      ${t.popular ? '<span class="badge badge--primary">Популярный выбор</span>' : ''}
      <h3 class="product__title">${esc(recoName(t))}</h3>
      <p class="product__desc">${esc(t.desc)}</p>
      <p class="product__best-title">Лучше всего для:</p>
      <ul class="product__best">${t.bestFor.map((b) => `<li>${icon('check')}${esc(b)}</li>`).join('')}</ul>
      <div class="product__actions">
        <button type="button" class="btn btn--primary btn--xl" data-open-config="${t.id}">Купить от ${rub(priceFrom(t.id))}</button>
        <button type="button" class="btn btn--outline btn--xl" data-open-test="${t.id}">Бесплатный тест</button>
      </div>
    </div>
    <ul class="product__stats">
      ${stats.map(([k, v]) => `<li class="stat"><span class="stat__label">${k}</span><span class="stat__value">${v}</span></li>`).join('')}
    </ul>`;
  syncHeaderCta();
}

/* Карточка типа всегда высотой с самую высокую вкладку — при переключении блок не прыгает */
const mqDesktop = window.matchMedia('(min-width: 768px)');

// Высоту самой высокой вкладки отдаём в CSS-переменную: CSS сам решает, не нужно ли карточке быть ещё выше под экран
function lockProductHeight() {
  const panel = $('#product-panel');
  panel.style.removeProperty('--lock-h');
  const current = productType;
  let max = 0;
  for (const t of productTabs()) {
    productType = t.id;
    renderProduct();
    max = Math.max(max, panel.offsetHeight);
  }
  productType = current;
  renderProduct();
  panel.style.setProperty('--lock-h', `${max}px`);
}

function bindProduct() {
  // Пересчёт при смене ширины контейнера (окно, масштаб) и после загрузки шрифтов
  let lockedWidth = 0;
  let resizeTimer = 0;
  new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width);
    if (w === lockedWidth) return;
    lockedWidth = w;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(lockProductHeight, 100);
  }).observe($('#compare .container'));
  document.fonts?.ready.then(lockProductHeight);
  const tabs = $('#product-tabs');
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ptype]');
    if (!b) return;
    productType = b.dataset.ptype;
    renderProduct();
  });
  $('#product-panel').addEventListener('click', (e) => {
    if (e.target.closest('[data-buy-farm]')) openFarmBuy();
  });
  // Телефон: карточка листается свайпом
  const panelEl = $('#product-panel');
  let touch = null;
  panelEl.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touch = e.touches.length === 1 && !mqDesktop.matches ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  panelEl.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const ids = productTabs().map((t) => t.id);
    productType = ids[(ids.indexOf(productType) + (dx < 0 ? 1 : -1) + ids.length) % ids.length];
    renderProduct();
  }, { passive: true });
  tabs.addEventListener('keydown', (e) => {
    const ids = productTabs().map((t) => t.id);
    let i = ids.indexOf(productType);
    if (e.key === 'ArrowRight') i = (i + 1) % ids.length;
    else if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = ids.length - 1;
    else return;
    e.preventDefault();
    productType = ids[i];
    renderProduct();
    $(`#ptab-${productType}`).focus();
  });
}

/* ==========================================================================
   Первый экран: интерактивная сетка — «пакеты» бегут по линиям, узлы подсвечиваются у курсора
   ========================================================================== */
function initHeroCanvas() {
  const hero = $('#hero');
  const canvas = $('#hero-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const GAP = 56;
  const PACKETS = 9;
  let w = 0;
  let h = 0;
  let cols = 0;
  let rows = 0;
  let packets = [];
  const pointer = { x: -9999, y: -9999 };
  let raf = 0;
  let last = 0;
  let visible = true;

  const spawn = () => {
    const horiz = Math.random() < 0.5;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const len = horiz ? w : h;
    return {
      horiz,
      lane: Math.floor(Math.random() * (horiz ? rows : cols)),
      dir,
      pos: dir > 0 ? -Math.random() * 200 : len + Math.random() * 200,
      speed: 70 + Math.random() * 110,
      len,
    };
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / GAP) + 1;
    rows = Math.ceil(h / GAP) + 1;
    packets = reducedMotion.matches ? [] : Array.from({ length: PACKETS }, spawn);
    draw(0);
  }

  function draw(dt) {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < cols; i++) {
      ctx.moveTo(i * GAP + 0.5, 0);
      ctx.lineTo(i * GAP + 0.5, h);
    }
    for (let j = 0; j < rows; j++) {
      ctx.moveTo(0, j * GAP + 0.5);
      ctx.lineTo(w, j * GAP + 0.5);
    }
    ctx.stroke();

    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = i * GAP;
        const y = j * GAP;
        const d = Math.hypot(x - pointer.x, y - pointer.y);
        const a = d < 200 ? 1 - d / 200 : 0;
        if (a > 0) {
          ctx.fillStyle = `rgba(140,220,100,${0.12 + a * 0.7})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.5 + a * 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.09)';
          ctx.fillRect(x - 1, y - 1, 2, 2);
        }
      }
    }

    for (const p of packets) {
      p.pos += p.dir * p.speed * dt;
      const x = p.horiz ? p.pos : p.lane * GAP;
      const y = p.horiz ? p.lane * GAP : p.pos;
      const tx = p.horiz ? x - p.dir * 70 : x;
      const ty = p.horiz ? y : y - p.dir * 70;
      const g = ctx.createLinearGradient(tx, ty, x, y);
      g.addColorStop(0, 'rgba(110,200,70,0)');
      g.addColorStop(1, 'rgba(150,235,105,0.85)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx + 0.5, ty + 0.5);
      ctx.lineTo(x + 0.5, y + 0.5);
      ctx.stroke();
    }
    packets = packets.filter((p) => p.pos > -260 && p.pos < p.len + 260);
    while (!reducedMotion.matches && packets.length < PACKETS) packets.push(spawn());
  }

  function frame(t) {
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  function sync() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !document.hidden && !reducedMotion.matches) raf = requestAnimationFrame(frame);
    else draw(0);
  }

  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    if (reducedMotion.matches) draw(0);
  });
  hero.addEventListener('pointerleave', () => {
    pointer.x = pointer.y = -9999;
    if (reducedMotion.matches) draw(0);
  });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    sync();
  }).observe(hero);
  // Пока низ первого экрана на виду — кнопка чата на mobile уезжает, чтобы не закрывать ссылки
  new IntersectionObserver(([en]) => document.body.classList.toggle('hero-in-view', en.isIntersecting)).observe($('.hero__bottom'));
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', () => {
    resize();
    sync();
  });
  resize();
  sync();
}

/* ==========================================================================
   Старт
   ========================================================================== */
hydrateIcons();
renderStatic();
renderTasks();
// ПК: первая задача выбрана сразу — видно, как работает подбор; дальше клиент переключает сам
if (window.matchMedia('(min-width: 768px)').matches) showReco(data.tasks[0].id);
renderCompare();
renderReviews();
renderPromos();
renderFeatures();
renderProduct();
selectType(state.type);
updateConfig();
hydrateIcons();

restoreCart();
bindHeader();
bindQuickbuy();
// Логотип: плавно к первому экрану (шапка закреплена, поэтому якорь #top сам не прокручивает)
$('.header .logo').addEventListener('click', (e) => {
  e.preventDefault();
  setMenu(false);
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
  history.replaceState(null, '', location.pathname);
});
// Пришли с внутренней страницы (./?tariff=…&country=…): форма первого экрана сразу с этим выбором
const deepLink = new URLSearchParams(location.search);
const linkTariff = deepLink.get('tariff');
if (linkTariff === 'farm') openFarmBuy();
else if (typeById[linkTariff]) {
  selectType(linkTariff);
  const country = countryById[deepLink.get('country')];
  if (country && stockOf(country)) selectCountry(country);
  updateConfig();
}
if (linkTariff) history.replaceState(null, '', location.pathname);
bindFarmCalc();
bindPartnerCalc();
bindDropdowns();
bindFeatures();
bindWhy();
bindProduct();
initHeroCanvas();
bindCheckout();
// Значок корзины на внутренних страницах ведёт сюда: ./?cart=1
if (deepLink.has('cart')) {
  $('#cart-btn').click();
  history.replaceState(null, '', location.pathname);
}
bindTest();
bindTips();
bindChat();
bindCarousel();
bindGlobal();
bindTypograph();
bindSteps();
bindReviewMarquee();
// Главная, отдельный FAQ, страницы типов и поддержка используют один источник ответов.
function renderMainFaq() {
  const tabs = $('#faq .faq-tabs');
  const list = $('#faq .faq');
  const inline = (text) => esc(text).replace(/\[([^|\]]+)\|([^\]]+)\]/g, (_, label, href) => `<a class="link" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`);
  const answer = (blocks) => blocks.map((part) => Array.isArray(part)
    ? `<ul>${part.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`
    : `<p>${inline(part)}</p>`).join('');
  tabs.innerHTML = FAQ.map(([id, title, questions], i) => `<button type="button" class="faq-tab" role="tab" id="faq-tab-${id}" aria-controls="faq-${id}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${esc(title)} <span class="faq-tab__count">${questions.length}</span></button>`).join('');
  list.innerHTML = FAQ.map(([id, , questions], i) => `<div class="faq__group" role="tabpanel" id="faq-${id}" aria-labelledby="faq-tab-${id}"${i ? ' hidden' : ''}>${questions.map(([title, blocks]) => `<details class="faq__item" name="faq"><summary>${esc(title)}</summary><div class="faq__body">${answer(blocks)}</div></details>`).join('')}</div>`).join('');
}
renderMainFaq();
// FAQ: вкладки-категории; открыт один вопрос за раз (родной аккордеон <details name>)
const bindFaq = () => {
  const tabs = $$('.faq-tab');
  $$('.faq__item').forEach((d) => d.setAttribute('name', 'faq'));
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    $$('.faq__item[open]').forEach((d) => (d.open = false));
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => t.getAttribute('aria-selected') === 'true' || select(t));
    t.addEventListener('keydown', (ev) => {
      const n = tabs.length;
      const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[ev.key];
      if (to === undefined) return;
      ev.preventDefault();
      select(tabs[to], true);
    });
  });
};
bindFaq();
// Футер на телефоне: колонки ссылок раскрываются по нажатию на заголовок; на ПК кнопка выключена
const bindFooter = () => {
  const mq = window.matchMedia('(max-width: 767px)');
  const navs = $$('.fdesk__cols > nav');
  navs.forEach((nav, i) => {
    const title = $('.fdesk__title', nav);
    const list = $('ul', nav);
    list.id = `fdesk-list-${i}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fdesk__toggle';
    btn.setAttribute('aria-controls', list.id);
    btn.append(...title.childNodes);
    title.append(btn);
    btn.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      navs.forEach((n) => {
        n.classList.toggle('is-open', n === nav && open);
        $('.fdesk__toggle', n).setAttribute('aria-expanded', n === nav && open);
      });
    });
  });
  const sync = () =>
    $$('.fdesk__toggle').forEach((b) => {
      b.disabled = !mq.matches;
      if (mq.matches) b.setAttribute('aria-expanded', b.closest('nav').classList.contains('is-open'));
      else b.removeAttribute('aria-expanded');
    });
  sync();
  mq.addEventListener('change', sync);
};
bindFooter();
syncHeaderCta();
checkClamp();
document.fonts?.ready.then(checkClamp);

/* Клик мышью не оставляет фокус в подвале (иначе рамка всплывает при нажатии клавиш); клавиатура работает как была */
document.querySelector('.footer')?.addEventListener('mousedown', (e) => e.target.closest('a, button') && e.preventDefault());
