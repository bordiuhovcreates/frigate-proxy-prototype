import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';

/* ---------- Telegram-рассылки: список кампаний и мастер из трёх шагов ----------
   Адреса: #mailing, #mailing/new, #mailing/id/8, #mailing/edit/8.
   Мастер показывает один шаг за раз: на ПК — форма слева и закреплённый предпросмотр справа,
   на телефоне — предпросмотр под формой, кнопки шага закреплены внизу. */
const BOTS = {
  robot: { name: '@FrigateProxyRobot', hint: 'Пользователи продающего бота', known: 1058, started: 5 },
  magaz: { name: '@frigate_proxy_magaz_bot', hint: 'Telegram-привязки клиентов сайта', known: 2140, started: 2140 },
};
const MODES = { real: 'Реальная рассылка', sim: 'Симуляция', test: 'Тест администратору' };
const STATES = { draft: 'Черновик', scheduled: 'По расписанию', sending: 'Отправляется', paused: 'На паузе', done: 'Завершена', cancelled: 'Отменена' };
const STATE_FILTER = [['', 'Все состояния'], ['draft', 'Черновики'], ['scheduled', 'По расписанию'], ['sending', 'Отправляются'], ['paused', 'На паузе'], ['done', 'Завершённые'], ['cancelled', 'Отменённые']];
const MODE_FILTER = [['notest', 'Без тестов админу'], ['real', 'Реальные рассылки'], ['sim', 'Симуляции'], ['test', 'Тесты администратору']];
const OPTIONS = {
  basis: ['Все известные пользователи бота', 'Только зафиксированные запуски /start'],
  account: ['С привязкой и без неё', 'Только с подтверждённой привязкой', 'Ещё без личного аккаунта'],
  audience: ['Все доступные', 'С действующими заказами', 'Без покупок', 'Последняя покупка 8–30 дней назад', '31–90 дней назад', 'Более 90 дней назад'],
  lang: ['Любой', 'Русский', 'English'],
  country: ['Любая страна', 'Казахстан', 'Киргизия', 'Беларусь', 'Великобритания', 'Германия', 'Грузия', 'Индия', 'Ирландия', 'Испания', 'Италия', 'Латвия', 'Молдова', 'Нидерланды', 'Польша', 'Россия', 'Словения', 'США', 'Украина', 'Финляндия', 'Эстония'],
  type: ['Любой тип', 'Лицензия ProxyFarm', 'Мобильные приватные прокси', 'Мобильные приватные прокси → Авито', 'Мобильные приватные прокси → полуприват vkontakte (скрытый)', 'Мобильные приватные прокси → Приват', 'Мобильные шаред прокси', 'Мобильные шаред прокси → Шаред', 'Мобильные элитные прокси', 'Мобильные элитные прокси → Авито', 'Мобильные элитные прокси → Элитные', 'Мобильные элитные прокси → Элитные+платёжки (скрытый)', 'Серверные IPv4 для всех сайтов', 'Серверные IPv4 для всех сайтов → Для авито', 'Серверные IPv4 для всех сайтов → Приватные для всех сайтов', 'Серверные IPv4 для всех сайтов → Элитные IPv4 - POF Windows', 'Серверные IPv4 для других сайтов (скрытый)', 'Серверные IPv4 для других сайтов → Другие сайты (скрытый)', 'Серверные IPv4 для социальных сетей', 'Серверные IPv4 для социальных сетей → Telegram (скрытый)', 'Серверные IPv4 для социальных сетей → ВКонтакте', 'Серверные IPv4 для социальных сетей → Одноклассники (скрытый)'],
};
const LABELS = { basis: 'Основание включения', account: 'Аккаунт на сайте', audience: 'Аудитория', lang: 'Язык оплаченных/созданных заказов', country: 'Страна прошлых покупок', type: 'Тип прокси прошлых покупок' };
const TEXT = 'Здравствуйте!\n\nПодберите прокси под вашу задачу: выберите страну, тип и подходящий тариф.\n\nПосмотрите актуальные условия и варианты подключения по кнопке ниже.';
const MAX = 3000;
const MAX_IMG = 833;

let campaigns = [
  { id: 9, name: 'Проверка шаблона', bot: 'robot', mode: 'test', state: 'done', got: 1, total: 1, attn: 0, created: '28.11.2026 10:05', text: TEXT, btnText: 'Открыть бота', btnUrl: 'https://t.me/FrigateProxyRobot' },
  { id: 8, name: 'VPN-конфиги в ЛК — запуск функции', bot: 'magaz', mode: 'real', state: 'done', got: 69, total: 157, attn: 0, revenue: '0,00 ₽', created: '27.11.2026 16:17', text: TEXT, btnText: 'Открыть кабинет', btnUrl: '/ru/lk/' },
  { id: 4, name: 'Копия: Рассылка proksik по всем клиентам', bot: 'magaz', mode: 'real', state: 'done', got: 1326, total: 44836, attn: 576, created: '01.11.2026 17:22', text: TEXT, btnText: 'Открыть бота', btnUrl: 'https://t.me/FrigateProxyRobot' },
  { id: 1, name: 'Рассылка proksik по активным клиентам', bot: 'magaz', mode: 'real', state: 'done', got: 71, total: 144, attn: 3, created: '01.11.2026 15:20', text: TEXT, btnText: 'Открыть бота', btnUrl: 'https://t.me/FrigateProxyRobot' },
];
const posts = [
  { name: 'VPN отключился', at: '27.11.2026 23:55', url: 'https://t.me/frigateproxy' },
  { name: 'VPN-конфиги в ЛК — запуск функции', at: '27.11.2026 16:52', url: 'https://t.me/frigateproxy' },
];

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => n.toLocaleString('ru-RU');
const tgLink = (url) => /^https:\/\/t\.me\//i.test(url);
const now = () => new Date().toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const cell = (label, html, cls = '') => `<span class="lic-cell${cls}" data-l="${label}">${html}</span>`;
const GO = `<span class="lic-go" aria-hidden="true">${icon('chevron')}</span>`;
const chip = (on, attr, name, n) => `<button type="button" class="ba-chip" aria-pressed="${on}" ${attr}>${name}${n === undefined ? '' : `<b>${n}</b>`}</button>`;
const back = (href, text) => `<a class="sf-back" href="${href}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>${text}</a>`;
const badge = (s) => `<span class="lic-st ml-st is-${s}">${STATES[s]}</span>`;

const blank = () => ({
  id: null, name: '', text: TEXT, img: null, btnText: 'Открыть бота', btnUrl: 'https://t.me/FrigateProxyRobot', view: 'dm',
  bot: 'robot', basis: OPTIONS.basis[0], account: OPTIONS.account[0], audience: OPTIONS.audience[0], lang: OPTIONS.lang[0],
  country: OPTIONS.country[0], type: OPTIONS.type[0], inactive: false, interval: 7, calc: null, saved: false, when: 'now', date: '', time: '12:00',
});

export function mountMailing(root) {
  const view = { q: '', state: '', mode: 'notest' };
  let d = blank(); // кампания в мастере
  let step = 1;
  let handled = now();
  const posted = new Set(); // тексты уже опубликованных постов — повтор не отправляем
  root.innerHTML = `<div class="ml" data-view></div><dialog class="ba-dialog px-dialog sv-dialog" data-dialog aria-labelledby="ml-d-title"></dialog>`;
  const $ = (s) => root.querySelector(s);
  const box = $('[data-view]');
  const dialog = $('[data-dialog]');
  const title = (t) => (document.querySelector('[data-admin-title]').textContent = t);

  /* --- список кампаний --- */
  const listView = () => `<div class="sv-top"><div class="ml-list-heading"><div class="ml-found"><h2 class="lic-h">Кампании</h2><small data-found></small></div><p class="ml-lead">Сообщения пользователям бота и клиентам сайта</p></div><div class="sv-add ml-list-actions"><button type="button" class="btn lk-btn2 ml-reset" data-reset hidden>Сбросить фильтры</button><a class="btn btn--primary ml-add" href="#mailing/new" data-new><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Новая кампания</a></div></div>
    <section class="lk-card sv-card lic-card ml-card">
      <div class="sv-bar"><div class="sv-chips" role="group" aria-label="Режим кампании" data-modes></div>
        <div class="lic-find"><button type="button" class="op-select" data-state-pick aria-haspopup="dialog"><span></span>${icon('chevron')}</button>
        <label class="px-search"><span>${icon('search')}</span><input class="input" type="search" value="${esc(view.q)}" placeholder="Поиск по названию" aria-label="Название кампании" data-q /></label></div></div>
      <div class="lic-tbl"><div class="lic-cols" aria-hidden="true"><span>Кампания</span><span>Состояние</span><span>Принято / всего</span><span>Выручка</span><span>Создана</span></div><ul class="lic-list" data-rows></ul></div>
    </section>`;
  const byMode = (c, m) => (m === 'notest' ? c.mode !== 'test' : c.mode === m);
  function fillList() {
    $('[data-modes]').innerHTML = MODE_FILTER.map(([k, name]) => chip(view.mode === k, `data-mode="${k}"`, name, campaigns.filter((c) => byMode(c, k)).length)).join('');
    $('[data-state-pick] span').innerHTML = `Состояние: <strong>${STATE_FILTER.find(([k]) => k === view.state)[1]}</strong>`;
    const found = campaigns.filter((c) => byMode(c, view.mode) && (!view.state || c.state === view.state) && c.name.toLowerCase().includes(view.q)).sort((a, b) => b.id - a.id);
    $('[data-found]').textContent = `Найдено: ${found.length}`;
    $('[data-reset]').hidden = !view.q && !view.state && view.mode === 'notest';
    $('[data-rows]').innerHTML = found.map((c) => `<li><a class="lic-row ml-row" href="#mailing/id/${c.id}" aria-label="Открыть кампанию: ${esc(c.name)}">
      ${cell('Кампания', `<b>${esc(c.name)}</b><small>${BOTS[c.bot].name} · ${MODES[c.mode]} · №${c.id}</small>`, ' is-wide')}
      ${cell('Состояние', `${badge(c.state)}${c.attn ? `<small class="ml-attn">Требуют внимания: ${num(c.attn)}</small>` : ''}`)}
      ${cell('Принято / всего', `<span><b>${num(c.got)}</b> / ${num(c.total)}</span>`)}
      ${cell('Выручка', tgLink(c.btnUrl) ? '<span>Не учитывается</span><small>Ссылка в Telegram</small>' : `<span>${esc(c.revenue || '0,00 ₽')}</span>`)}
      ${cell('Создана', `<span class="ml-created"><span>${esc(c.created.split(' ')[0])}</span><small>${esc(c.created.split(' ')[1])}</small></span>${GO}`, ' ml-created-cell')}</a></li>`).join('') || '<li class="lic-empty">Кампании не найдены</li>';
  }

  /* --- карточка кампании --- */
  const fact = (label, value) => `<div class="lic-fact"><dt>${label}</dt><dd>${value}</dd></div>`;
  function campaignView(c) {
    const acts = {
      draft: `<a class="btn btn--primary" href="#mailing/edit/${c.id}">Продолжить настройку</a>`,
      scheduled: `<button type="button" class="btn lk-btn2 lic-danger" data-set="cancelled">Отменить</button>`,
      sending: `<button type="button" class="btn lk-btn2" data-set="paused">Поставить на паузу</button><button type="button" class="btn lk-btn2 lic-danger" data-set="cancelled">Отменить</button>`,
      paused: `<button type="button" class="btn btn--primary" data-set="sending">Продолжить отправку</button><button type="button" class="btn lk-btn2 lic-danger" data-set="cancelled">Отменить</button>`,
    }[c.state] || '';
    return `${back('#mailing', 'К списку кампаний')}<div class="ml-split">
      <section class="lk-card sf-card lic-form" data-camp="${c.id}">
        <div class="lic-title"><h2 class="lk-card__title">${esc(c.name)}</h2>${badge(c.state)}</div>
        <dl class="lic-facts">
          ${fact('Отправитель', BOTS[c.bot].name)}${fact('Режим', MODES[c.mode])}${fact('Создана', c.created)}
          ${fact('Принято Telegram', `${num(c.got)} из ${num(c.total)}`)}${fact('Требуют внимания', c.attn ? `<span class="ml-attn">${num(c.attn)}</span>` : '0')}
          ${fact('Выручка', tgLink(c.btnUrl) ? '— <small>прямая ссылка в Telegram</small>' : esc(c.revenue || '0,00 ₽'))}
        </dl>
        <div class="lic-actions">${acts}<button type="button" class="btn lk-btn2" data-copy-camp>Сделать копию</button></div>
      </section>
      <aside class="ml-aside"><h3 class="ml-h3">Сообщение</h3>${bubble({ ...c, view: 'dm' })}</aside></div>`;
  }

  /* --- предпросмотр Telegram --- */
  const html = (t) => esc(t).replace(/\n/g, '<br />');
  function bubble(m) {
    const dm = m.view === 'dm';
    return `<div class="ml-tg" aria-label="Пример сообщения в Telegram">
      <div class="ml-msg">${m.img ? `<img src="${m.img.src}" alt="" />` : ''}<div class="ml-msg__body">
        ${dm ? '<div class="ml-msg__head"><b>Frigate Proxy</b><span>https://frigate-proxy.ru</span></div>' : ''}
        <p class="ml-msg__text">${html(m.text) || '<span class="ml-muted">Текст сообщения</span>'}</p>
        ${dm ? '<div class="ml-msg__srv"><p>Рассылка Telegram-бота Frigate Proxy. Отписаться можно кнопкой ниже.</p><p>Для отписки нажмите кнопку ниже или ответьте «Стоп».</p></div>' : ''}
      </div></div>
      ${m.btnText || dm ? `<div class="ml-kb">${m.btnText ? `<span>${esc(m.btnText)}</span>` : ''}${dm ? '<span class="is-sub">Отписаться</span>' : ''}</div>` : ''}</div>`;
  }

  /* --- мастер --- */
  const STEPS = ['Сообщение', 'Получатели', 'Проверка и запуск'];
  const stepsNav = () => `<ol class="ml-steps" role="list">${STEPS.map((s, i) => {
    const n = i + 1;
    return `<li><button type="button" class="ml-step${n === step ? ' is-current' : ''}${n < step ? ' is-done' : ''}" data-step-go="${n}"${n === step ? ' aria-current="step"' : ''}><i>${n < step ? icon('checkCircle') : n}</i><span>${s}</span></button></li>`;
  }).join('')}</ol>`;
  const field = (name, label, value, hint, extra = '', note = '') => `<div class="op-field"><label for="ml-${name}">${label}</label><input class="input" id="ml-${name}" name="${name}" value="${esc(value)}" placeholder="${hint}" autocomplete="off"${extra}${note ? ` aria-describedby="ml-${name}-note"` : ''} />${note ? `<small id="ml-${name}-note">${note}</small>` : ''}</div>`;
  const sel = (key) => `<div class="op-field"><span class="ml-label" id="ml-l-${key}">${LABELS[key]}</span><button type="button" class="op-select ml-sel" data-sel="${key}" aria-haspopup="dialog" aria-labelledby="ml-l-${key} ml-v-${key}"><span id="ml-v-${key}">${esc(d[key])}</span>${icon('chevron')}</button></div>`;
  const limit = () => (d.img ? MAX_IMG : MAX);

  function step1() {
    return `<div class="ml-split">
      <section class="lk-card sf-card ml-pane"><header class="ml-head"><h2 class="lk-card__title">1. Сообщение</h2><p>Подготовьте текст и кнопку. <span class="ml-pc">Справа</span><span class="ml-ph">Ниже</span> — пример сообщения получателю.</p></header>
        ${field('name', 'Название', d.name, 'Например, предложение на ноябрь', ' maxlength="120"', 'Внутреннее название — получатели его не увидят.')}
        <div class="op-field"><label for="ml-text">Текст сообщения (обычный текст)</label><textarea class="input ml-text" id="ml-text" name="text" rows="7" aria-describedby="ml-text-note ml-count">${esc(d.text)}</textarea>
          <small id="ml-text-note">Замените начальный текст на конкретное предложение: что получит клиент, для какой задачи, цена и срок действия — если применимо. Название Frigate Proxy, сайт, причина получения и отписка добавляются автоматически.</small>
          <small class="ml-count" id="ml-count" aria-live="polite" data-count></small></div>
        <div class="op-field"><span class="ml-label">Прикрепить изображение</span>
          <div class="ml-file"><label class="btn lk-btn2 ml-file__pick"><input class="sr-only" type="file" accept="image/jpeg,image/png,image/webp" data-file />${d.img ? 'Заменить' : 'Выберите файл'}</label><span class="ml-file__name">${d.img ? esc(d.img.name) : 'Файл не выбран'}</span>${d.img ? `<button type="button" class="icon-btn icon-btn--plain" data-unfile aria-label="Убрать изображение">${icon('close')}</button>` : ''}</div>
          <small>JPG, PNG или WebP с компьютера, до 2 МБ. Текст предложения с изображением — до ${MAX_IMG} символов; место для автоматического шаблона уже учтено.</small></div>
        <div class="ml-pair">${field('btnText', 'Текст кнопки', d.btnText, 'Открыть бота', ' maxlength="40"')}
        ${field('btnUrl', 'Адрес кнопки (/ru/…, /en/… или HTTPS-ссылка)', d.btnUrl, 'https://…', ' inputmode="url" spellcheck="false"')}</div>
        <small class="ml-note">Можно указать внешнюю HTTPS-ссылку, например youtu.be, youtube.com или vk.com. Ссылка на Telegram-бота открывается в приложении; для такой кнопки клики и CTR не отслеживаются.</small>
        <p class="op-error" role="alert" data-error></p>
      </section>
      <aside class="ml-aside"><div class="ml-aside__head"><h3 class="ml-h3">Предпросмотр сообщения</h3>
        <div class="sv-chips ml-seg" role="group" aria-label="Вариант сообщения">${chip(d.view === 'dm', 'data-pv="dm"', 'Личная рассылка')}${chip(d.view === 'post', 'data-pv="post"', 'Пост в @frigateproxy')}</div></div>
        <div data-preview>${bubble(d)}</div>
        <p class="ml-note">Пример отображения в Telegram. Проверьте точный вид тестом администратору.</p>
        <p class="ml-note">При личной рассылке добавляются постоянные части шаблона. Привязка Telegram не подтверждает согласие на рекламу. В тесте админу причина получения заменяется пояснением о тесте.</p></aside></div>`;
  }

  function step2() {
    const b = BOTS[d.bot];
    return `<section class="lk-card sf-card ml-pane ml-pane--wide"><header class="ml-head"><h2 class="lk-card__title">2. Получатели</h2><p>Сначала выберите бота-отправителя, затем уточните аудиторию.</p></header>
      <fieldset class="ba-set"><legend>От кого отправить сообщение</legend><div class="ml-bots">${Object.entries(BOTS).map(([k, x]) => `<label class="ba-method"><input type="radio" name="bot" value="${k}"${k === d.bot ? ' checked' : ''} /><span><b>${x.name}</b><small>${x.hint}</small>${icon('checkCircle')}</span></label>`).join('')}</div>
        <small class="ml-note">Получатели, отписки и блокировки учитываются отдельно для каждого бота.</small></fieldset>
      ${d.bot === 'robot' ? `<div class="ml-info"><p>Известных пользователей бота: <b>${num(b.known)}</b>. Зафиксирован запуск /start: <b>${num(b.started)}</b>.</p><small>Записи старой базы не доказывают запуск /start и доступность доставки. Новые обращения учитываются после обновления бота.</small></div>
      <div class="ml-pair">${sel('basis')}${sel('account')}</div>
      <small class="ml-note">Фильтры покупок ниже работают только для подтверждённого личного аккаунта. Заказы старого режима на административном аккаунте не считаются покупками конкретного клиента.</small>` : ''}
      <details class="ml-more"${d.audience !== OPTIONS.audience[0] || d.lang !== OPTIONS.lang[0] || d.country !== OPTIONS.country[0] || d.type !== OPTIONS.type[0] || d.inactive ? ' open' : ''}><summary>Дополнительные фильтры по аккаунту и покупкам${icon('chevron')}</summary>
        <div class="ml-more__body"><small class="ml-note">Фильтры работают вместе. При выборе страны или типа учитываются прошлые оплаченные покупки.</small>
          <div class="ml-pair">${sel('audience')}${sel('lang')}${sel('country')}${sel('type')}</div>
          <label class="ml-check"><input type="checkbox" name="inactive"${d.inactive ? ' checked' : ''} /><span>Включать неактивированные аккаунты с Telegram<small>Добавляет аккаунты со статусом активации 0. Отписки, дубли и ограничения частоты по-прежнему исключаются.</small></span></label></div></details>
      <div class="ml-interval"><div class="op-field"><label for="ml-interval">Интервал маркетинговых сообщений, дней</label><div class="lic-step"><button type="button" data-days="-1" aria-label="Меньше дней">−</button><input class="input" id="ml-interval" name="interval" value="${d.interval}" inputmode="numeric" maxlength="3" autocomplete="off" /><button type="button" data-days="1" aria-label="Больше дней">+</button></div></div>
        <small class="ml-note">Минимальный перерыв между маркетинговыми сообщениями одному клиенту. Например, при значении 7 исключаются те, кому этот модуль уже отправлял рассылку за последние 7 суток. Сервисные уведомления и тесты админу не учитываются. Повторная рассылка автоматически не запускается.</small></div>
      <div class="ml-calc"><div class="ml-calc__row"><button type="button" class="btn lk-btn2" data-calc>Рассчитать аудиторию</button><small>Расчёт не запускает рассылку.</small></div>
        <div class="ml-result" data-result aria-live="polite">${result()}</div></div>
    </section>`;
  }
  // В макете число получателей считается из базы бота и фильтров; на сайте — сервер
  function audience() {
    const b = BOTS[d.bot];
    let base = d.bot === 'robot' && d.basis === OPTIONS.basis[1] ? b.started : b.known;
    const k = { account: [1, 0.42, 0.58], audience: [1, 0.18, 0.47, 0.09, 0.12, 0.2], lang: [1, 0.86, 0.14] };
    if (d.bot === 'robot') base *= k.account[OPTIONS.account.indexOf(d.account)];
    base *= k.audience[OPTIONS.audience.indexOf(d.audience)] * k.lang[OPTIONS.lang.indexOf(d.lang)];
    if (d.country !== OPTIONS.country[0]) base *= d.country === 'Россия' ? 0.6 : 0.03;
    if (d.type !== OPTIONS.type[0]) base *= 0.08;
    if (d.inactive) base *= 1.07;
    const total = Math.round(base);
    const out = [['Отписались', Math.round(total * 0.04)], ['Заблокировали бота', Math.round(total * 0.06)], ['Дубли аккаунтов', Math.round(total * 0.01)], [`Получали рассылку за ${d.interval} дн.`, d.interval ? Math.round(total * Math.min(0.3, d.interval * 0.01)) : 0]];
    return { total, out, got: total - out.reduce((s, [, n]) => s + n, 0) };
  }
  function result() {
    if (!d.calc) return '<h3 class="ml-h3">Состав аудитории</h3><p class="ml-note">Нажмите «Рассчитать аудиторию»: здесь появятся число получателей и причины исключения остальных аккаунтов.</p>';
    const { total, out, got } = d.calc;
    return `<h3 class="ml-h3">Состав аудитории</h3><dl class="ml-sum"><div class="is-main"><dt>Получат сообщение</dt><dd>${num(got)}</dd></div><div><dt>Подходят под фильтры</dt><dd>${num(total)}</dd></div>${out.map(([t, n]) => `<div><dt>${t}</dt><dd>${num(n)}</dd></div>`).join('')}</dl>`;
  }

  function step3() {
    const same = posted.has(d.text.trim());
    return `<section class="lk-card sf-card ml-pane ml-pane--wide"><header class="ml-head"><h2 class="lk-card__title">3. Проверка и запуск</h2><p>Проверьте сообщение на себе. Отправка клиентам запускается отдельно.</p></header>
      <dl class="lic-facts">${fact('Отправитель', BOTS[d.bot].name)}${fact('Название', esc(d.name) || '<span class="ml-muted">не указано</span>')}${fact('Получатели', d.calc ? num(d.calc.got) : '<button type="button" class="lic-link ml-linkbtn" data-step-go="2">рассчитать</button>')}</dl>
      <div class="lic-actions"><button type="button" class="btn btn--primary" data-save>${d.saved && !d.dirty ? 'Сохранено' : 'Сохранить'}</button><button type="button" class="btn lk-btn2" data-test>Отправить тест админу в Telegram</button></div>
      <small class="ml-note">Тест отправляет одно настоящее сообщение только администратору: текущий текст, кнопку и выбранное изображение. Сохранение черновика для теста не нужно.</small>
      ${d.saved ? `<fieldset class="ba-set ml-when"><legend>Когда отправить</legend><div class="ml-bots">${[['now', 'Сразу после запуска'], ['later', 'По расписанию']].map(([k, t]) => `<label class="ba-method"><input type="radio" name="when" value="${k}"${d.when === k ? ' checked' : ''} /><span><b>${t}</b>${icon('checkCircle')}</span></label>`).join('')}</div>
        ${d.when === 'later' ? `<div class="ml-pair"><div class="op-field"><label for="ml-date">Дата</label><input class="input" type="date" id="ml-date" name="date" value="${d.date}" /></div><div class="op-field"><label for="ml-time">Время</label><input class="input" type="time" id="ml-time" name="time" value="${d.time}" /></div></div>` : ''}
        <div class="lic-actions"><button type="button" class="btn lk-btn2" data-launch="sim">Запустить симуляцию</button><button type="button" class="btn btn--primary" data-launch="real">Запустить рассылку</button></div>
        <small class="ml-note">Симуляция проходит всю аудиторию без отправки сообщений и показывает, сколько получателей дошло бы.</small></fieldset>`
      : '<small class="ml-note">После сохранения появятся выбор времени и запуск симуляции.</small>'}
      <p class="op-error" role="alert" data-error></p>
    </section>
    <section class="lk-card sf-card ml-pane ml-pane--wide"><header class="ml-head"><h2 class="lk-card__title">Публикация в @frigateproxy</h2><p>Отправляет один пост в <a class="lic-link" href="https://t.me/frigateproxy" target="_blank" rel="noopener">@frigateproxy</a>: текущий текст, изображение и основную кнопку. Служебный текст и отписка для личной рассылки в пост не добавляются.</p></header>
      <div class="ml-calc__row"><button type="button" class="btn lk-btn2" data-access>Проверить доступ бота</button><small>Добавьте @frigate_proxy_magaz_bot администратором с правом публикации сообщений. Выберите «Пост в @frigateproxy» в предпросмотре, чтобы проверить оформление.</small></div>
      <label class="ml-check"><input type="checkbox" name="confirmPost" /><span>Подтверждаю публикацию текущего сообщения в @frigateproxy</span></label>
      <div class="lic-actions"><button type="button" class="btn btn--primary" data-post${same ? ' disabled' : ''}>Опубликовать в @frigateproxy</button></div>
      <small class="ml-note" data-post-note>${same ? 'Этот текст уже опубликован — одинаковый пост повторно не отправляется.' : 'Кнопка сразу публикует пост. Одинаковый пост повторно не отправляется; результат и ссылка появятся в журнале.'}</small>
      <div><h3 class="ml-h3">Последние публикации</h3><ul class="ml-posts">${posts.map((p) => `<li><b>${esc(p.name)}</b><span>${p.at}. Пост опубликован в @frigateproxy.</span><a class="lic-link" href="${p.url}" target="_blank" rel="noopener">Открыть пост</a></li>`).join('')}</ul></div>
    </section>
    <details class="lk-card ml-more ml-service"><summary>Обработчик и служебные действия${icon('chevron')}</summary>
      <div class="ml-more__body"><dl class="lic-facts">${fact('Обработчик очереди', '<span class="lic-st is-active">Работает</span>')}${fact('Последний запуск', handled)}${fact('В очереди', '0 сообщений')}</dl>
        <div class="ml-calc__row"><button type="button" class="btn lk-btn2" data-handler>Запустить обработчик сейчас</button><small>Обработчик отправляет запланированные кампании и продолжает прерванные. Повторно уже принятые сообщения не отправляет.</small></div></div></details>`;
  }

  function wizardView() {
    const nav = step === 1 ? '<button type="button" class="btn btn--primary" data-step-go="2">Далее: получатели</button>'
      : step === 2 ? '<button type="button" class="btn lk-btn2" data-step-go="1">Назад</button><button type="button" class="btn btn--primary" data-step-go="3">Далее: проверка</button>'
      : '<button type="button" class="btn lk-btn2" data-step-go="2">Назад</button>';
    return `<div class="ml-top">${back('#mailing', 'К списку кампаний')}${d.id ? '<a class="btn lk-btn2" href="#mailing/new" data-new>Новая кампания</a>' : ''}</div><p class="ml-lead">Подготовьте сообщение, выберите получателей и проверьте результат. Симуляция работает без отправки сообщений.</p>${stepsNav()}<div class="ml-stepbox" data-stepbox>${[step1, step2, step3][step - 1]()}</div><div class="ml-nav">${nav}</div>`;
  }

  /* --- проверки --- */
  function check(form = box) {
    const len = d.text.length;
    const errs = [
      ['name', !d.name.trim() ? 'Укажите название кампании' : ''],
      ['text', !d.text.trim() ? 'Напишите текст сообщения' : len > limit() ? `Текст длиннее ${limit()} символов${d.img ? ' (с изображением)' : ''}` : ''],
      ['btnText', d.btnUrl.trim() && !d.btnText.trim() ? 'Укажите текст кнопки' : ''],
      ['btnUrl', d.btnText.trim() && !/^(\/(ru|en)\/\S*|https:\/\/[^\s/]+\.[^\s]+)$/i.test(d.btnUrl.trim()) ? 'Адрес кнопки: /ru/…, /en/… или ссылка с https://' : ''],
    ];
    errs.forEach(([n, t]) => form.querySelector(`[name="${n}"]`)?.setAttribute('aria-invalid', !!t));
    return errs.find(([, t]) => t);
  }
  function counter() {
    const el = $('[data-count]');
    if (!el) return;
    const over = d.text.length > limit();
    el.textContent = `${num(d.text.length)} / ${num(limit())} символов предложения. Эмодзи могут занимать два символа.`;
    el.classList.toggle('is-bad', over);
  }
  const preview = () => { const p = $('[data-preview]'); if (p) p.innerHTML = bubble(d); counter(); };

  function go(n) {
    if (n > 1 && step === 1) {
      const bad = check();
      if (bad) {
        $('[data-error]').textContent = bad[1];
        return $(`[name="${bad[0]}"]`).focus();
      }
    }
    step = n;
    box.innerHTML = wizardView();
    counter();
    const top = $('.ml-steps');
    if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('.ml-step.is-current').focus({ preventScroll: true });
  }
  const rerender = () => { const y = scrollY; box.innerHTML = wizardView(); counter(); scrollTo(0, y); };

  function route() {
    const [, page = '', id] = location.hash.split('/');
    title('Telegram-рассылки');
    const c = campaigns.find((x) => x.id === Number(id));
    if (page === 'new' || (page === 'edit' && c)) {
      if (page === 'edit' && d.id !== c.id) { d = { ...blank(), ...c, saved: true, img: null }; step = 1; }
      if (page === 'new' && d.id) { d = blank(); step = 1; }
      title(page === 'new' ? 'Новая кампания' : c.name);
      box.innerHTML = wizardView();
      return counter();
    }
    if (page === 'id' && c) {
      title('Кампания');
      return void (box.innerHTML = campaignView(c));
    }
    box.innerHTML = listView();
    fillList();
  }

  /* --- действия --- */
  function save() {
    const bad = check(document.createElement('form'));
    if (bad) {
      go(1);
      $('[data-error]').textContent = bad[1];
      return $(`[name="${bad[0]}"]`)?.focus();
    }
    const row = { name: d.name.trim(), bot: d.bot, text: d.text, btnText: d.btnText.trim(), btnUrl: d.btnUrl.trim() };
    if (d.id) Object.assign(campaigns.find((x) => x.id === d.id), row);
    else {
      d.id = Math.max(0, ...campaigns.map((x) => x.id)) + 1;
      campaigns.push({ ...row, id: d.id, mode: 'real', state: 'draft', got: 0, total: d.calc?.got || 0, attn: 0, created: now() });
      history.replaceState(null, '', `#mailing/edit/${d.id}`);
    }
    d.saved = true;
    d.dirty = false;
    title(row.name);
    rerender();
    toast('Черновик сохранён');
  }
  function launch(kind) {
    if (d.dirty) save(); // запускаем то, что видно на экране
    if (!d.calc) return void (go(2), toast('Сначала рассчитайте аудиторию', 'warn'));
    if (d.when === 'later' && (!d.date || !d.time)) {
      $('[data-error]').textContent = 'Укажите дату и время отправки';
      return $(d.date ? '[name="time"]' : '[name="date"]').focus();
    }
    if (kind === 'sim') return finish('sim');
    dialog.innerHTML = `<form class="px-form" data-confirm><header class="ba-form__head"><div><h2 class="lk-card__title" id="ml-d-title">Запустить рассылку?</h2></div><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
      <p class="sv-warn">«${esc(d.name)}» получат ${num(d.calc.got)} чел. от ${BOTS[d.bot].name}${d.when === 'later' ? ` ${d.date.split('-').reverse().join('.')} в ${d.time}` : ' сразу'}. Отправленные сообщения отозвать нельзя.</p>
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-close autofocus>Отмена</button><button type="submit" class="btn btn--primary">Запустить</button></footer></form>`;
    dialog.showModal();
  }
  function finish(kind) {
    const c = campaigns.find((x) => x.id === d.id);
    const sim = kind === 'sim';
    const id = sim ? Math.max(...campaigns.map((x) => x.id)) + 1 : c.id;
    if (sim) campaigns.push({ ...c, id, mode: 'sim', state: 'done', got: d.calc.got, total: d.calc.total, attn: 0, created: now() });
    else Object.assign(c, { mode: 'real', state: d.when === 'later' ? 'scheduled' : 'sending', total: d.calc.got });
    d = blank();
    step = 1;
    location.hash = `#mailing/id/${id}`;
    toast(sim ? 'Симуляция завершена: сообщения не отправлялись' : 'Рассылка запущена');
  }

  root.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.matches('[data-confirm]')) { dialog.close(); finish('real'); }
  });

  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-q]')) { view.q = t.value.trim().toLowerCase(); return fillList(); }
    if (['name', 'text', 'btnText', 'btnUrl', 'date', 'time'].includes(t.name)) {
      d[t.name] = t.value;
      d.dirty = true;
      t.removeAttribute('aria-invalid');
      const err = $('[data-error]');
      if (err) err.textContent = '';
      if (t.name !== 'name') preview();
    }
    if (t.name === 'interval') { d.interval = Math.min(365, parseInt(t.value, 10) || 0); d.calc = null; }
  });

  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'bot') { d.bot = t.value; d.calc = null; return rerender(); }
    if (t.name === 'when') { d.when = t.value; return rerender(); }
    if (t.name === 'inactive') { d.inactive = t.checked; d.calc = null; $('[data-result]').innerHTML = result(); }
    if (t.matches('[data-file]')) {
      const f = t.files[0];
      if (!f) return;
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return toast('Подойдут только JPG, PNG или WebP', 'warn');
      if (f.size > 2 * 1024 * 1024) return toast('Файл больше 2 МБ', 'warn');
      d.img = { name: f.name, src: URL.createObjectURL(f) };
      rerender();
    }
  });

  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    if (e.target === dialog || get('[data-close]')) return dialog.close();
    if (get('[data-new]')) { d = blank(); step = 1; }
    const mode = get('[data-mode]')?.dataset.mode;
    if (mode) { view.mode = mode; fillList(); return $(`[data-mode="${mode}"]`).focus({ preventScroll: true }); }
    const sp = get('[data-state-pick]');
    if (sp) {
      return openMenu(sp, 'Состояние', STATE_FILTER.map(([, t]) => t), STATE_FILTER.find(([k]) => k === view.state)[1], (t) => {
        view.state = STATE_FILTER.find(([, x]) => x === t)[0];
        fillList();
      }, { fit: true });
    }
    const s = get('[data-sel]');
    if (s) {
      const key = s.dataset.sel;
      return openMenu(s, LABELS[key], OPTIONS[key], d[key], (v) => {
        d[key] = v;
        d.calc = null;
        s.querySelector('span').textContent = v;
        $('[data-result]').innerHTML = result();
      }, { fit: true });
    }
    const n = get('[data-step-go]');
    if (n) return go(Number(n.dataset.stepGo));
    const pv = get('[data-pv]');
    if (pv) { d.view = pv.dataset.pv; $('.ml-seg').querySelectorAll('[data-pv]').forEach((b) => b.setAttribute('aria-pressed', b === pv)); return preview(); }
    if (get('[data-unfile]')) { d.img = null; return rerender(); }
    const days = get('[data-days]');
    if (days) {
      const input = $('[name="interval"]');
      input.value = Math.min(365, Math.max(0, (parseInt(input.value, 10) || 0) + Number(days.dataset.days)));
      return input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (get('[data-calc]')) {
      d.calc = audience();
      return void ($('[data-result]').innerHTML = result());
    }
    if (get('[data-save]')) return save();
    if (get('[data-test]')) {
      const bad = check(document.createElement('form'));
      return bad && bad[0] !== 'name' ? toast(bad[1], 'warn') : toast('Тест отправлен администратору в Telegram');
    }
    const l = get('[data-launch]');
    if (l) return launch(l.dataset.launch);
    if (get('[data-reset]')) { Object.assign(view, { q: '', state: '', mode: 'notest' }); $('[data-q]').value = ''; return fillList(); }
    if (get('[data-handler]')) { handled = now(); rerender(); return toast('Обработчик запущен: очередь пуста'); }
    if (get('[data-access]')) return toast('Бот может публиковать в @frigateproxy');
    if (get('[data-post]')) {
      const ok = $('[name="confirmPost"]');
      if (!ok.checked) { toast('Отметьте подтверждение публикации', 'warn'); return ok.focus(); }
      posted.add(d.text.trim());
      posts.unshift({ name: d.name.trim() || 'Без названия', at: now(), url: 'https://t.me/frigateproxy' });
      rerender();
      return toast('Пост опубликован в @frigateproxy');
    }
    const set = get('[data-set]');
    if (set) {
      const c = campaigns.find((x) => x.id === Number(get('[data-camp]').dataset.camp));
      c.state = set.dataset.set;
      route();
      return toast({ paused: 'Рассылка на паузе', sending: 'Отправка продолжена', cancelled: 'Рассылка отменена' }[c.state]);
    }
    if (get('[data-copy-camp]')) {
      const c = campaigns.find((x) => x.id === Number(get('[data-camp]').dataset.camp));
      d = { ...blank(), name: `Копия: ${c.name}`, bot: c.bot, text: c.text, btnText: c.btnText, btnUrl: c.btnUrl };
      step = 1;
      location.hash = '#mailing/new';
    }
  });
  return route;
}
