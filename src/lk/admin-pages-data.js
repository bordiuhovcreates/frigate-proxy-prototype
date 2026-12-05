// Старые ID и адреса из скриншотов. Тексты берём из существующих файлов сайта.
const basic = [
  [29, 'API для разработчиков', 'develops', ''],
  [37, 'Купить мобильные прокси', 'kupit-mobilnie-proksi', 'mobile-proxy.html'],
  [35, 'Мобильная прокси ферма купить', 'proxy-farm', 'proxy-farm.html'],
  [30, 'Наши партнёры', 'partners', ''],
  [7, 'О компании', 'o-kompanii', 'about.html'],
  [5, 'Оплата не прошла', 'payment-fail', ''],
  [4, 'Оплата прошла', 'payment-success', ''],
  [36, 'Политика конфиденциальности', 'politic', 'privacy.html'],
  [3, 'Техническая поддержка - Frigate-Proxy', 'support', ''],
  [9, 'Условия использования и договор оферты frigate-proxy.ru', 'usloviya-ispolzovaniya', 'terms.html'],
  [38, 'Политика конфиденциальности', 'privacy-policy', 'privacy.html'],
];
const articles = [
  [54, 'Codex на сервере: ChatGPT на Windows, SSH и настройка прокси на Linux', 'codex-na-servere-chatgpt-windows-ssh-proksi-linux'],
  [50, 'Frigate Proxy Switcher: расширение для Chrome и Firefox', 'frigate-socks5-switcher-obzor-nastrojka-firefox'],
  [40, 'Passive OS Fingerprint в мобильных прокси: как TCP fingerprint влияет на обход антиботов', 'tcp-fingerprint-mobilnye-proksi'],
  [51, 'SOCKS5-прокси: что это, чем отличается от HTTP и как подключить', 'socks5-proksi-chto-eto-kak-podklyuchit'],
  [53, 'Как защитить ChatGPT и Codex от утечки IP при отключении VPN на Windows', 'vpn-dlya-chatgpt-i-codex-na-windows-v2rayn-appguard'],
  [52, 'Как настроить AmneziaWG на своём сервере: пошаговое руководство', 'kak-nastroit-amneziawg-na-svoem-servere'],
  [21, 'Как поднять мобильные прокси на usb хабе', 'kak-podnyat-mobilnye-proksi-na-usb-hub'],
  [23, 'Как поднять мобильные прокси на Windows через USB-модемы: пошаговая инструкция', 'kak-podnyat-samomu-mobilnyj-proksi'],
  [18, 'Как поднять свои мобильные прокси', 'kak-podnyat-mobilnye-proksi'],
  [44, 'Как поднять свой VPN: пошаговая инструкция для новичка', 'kak-podnyat-svoj-vpn'],
  [47, 'Как поднять свой прокси для Telegram: MTProto на своём сервере', 'kak-podnyat-svoj-proksi-dlya-telegram'],
  [26, 'Как проверить прокси на работоспособность', 'kak-proverit-proksi-na-rabotosposobnost'],
  [43, 'Как смотреть Netflix в России в 2026 году: настройка SmartDNS и оплата', 'kak-smotret-netflix-v-rossii'],
  [28, 'Как создать мобильные прокси из Android-телефона своими руками', 'delaem-mobilnye-proksi-iz-telefona'],
  [39, 'Мобильные прокси для Wildberries и Ozon: реальный анализ 90 000 запросов в день', 'mobilnye-proksi-dlya-wildberries'],
  [42, 'Мобильные прокси: что это такое, как работают и где используются', 'chto-takoe-mobilnye-proksi'],
  [48, 'Обзор Proksik: автоматическая настройка прокси и VPN на VPS', 'proksik-obzor-nastrojka-proksi-i-vpn-na-vps'],
  [49, 'Обзор ProxyFarm: как управлять мобильной прокси-фермой', 'obzor-proxyfarm-upravlenie-proksi-fermoj'],
  [24, 'Обзор сервиса по автоматической настройке прокси ipv6', 'kak-podnyat-proksi-ipv6'],
  [27, 'Проверка местоположения прокси серверов', 'proverka-mestopolozheniya-proksi'],
  [41, 'Прокси для Авито: как работает защита и зачем нужны прокси', 'proksi-dlya-avito'],
  [45, 'Прокси для антидетект-браузера: что показали логи 3,4 млрд запросов', 'proksi-dlya-antidetekt-brauzera'],
  [46, 'Прокси для ИИ: как мы подключили Claude Code и ChatGPT', 'proksi-dlya-ii-claude-chatgpt'],
];
export const blankLocale = () => ({ slug: '', h1: '', title: '', description: '', html: '' });
export const blankPage = () => ({ id: null, type: 'page', ru: blankLocale(), en: blankLocale(), cover: '', date: '', badge: '', loaded: true });
export const seedPages = () => [
  ...basic.filter(([id]) => id !== 38).map(([id, h1, slug, source]) => ({ ...blankPage(), id, source, loaded: false, ru: { ...blankLocale(), h1, slug } })),
  ...articles.map(([id, h1, slug]) => ({ ...blankPage(), id, type: 'blog', loaded: false, source: `blog/${slug}.html`, ru: { ...blankLocale(), h1, slug } })),
  ...basic.filter(([id]) => id === 38).map(([id, h1, slug, source]) => ({ ...blankPage(), id, source, loaded: false, ru: { ...blankLocale(), h1, slug } })),
];
const sources = import.meta.glob(['../../blog/*.html', '../../about.html', '../../privacy.html', '../../terms.html', '../../mobile-proxy.html', '../../proxy-farm.html'], { query: '?raw', import: 'default' });

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function safeUrl(value, image = false) {
  const s = String(value || '').trim();
  if (!s || /[\u0000-\u0020<>"\\]/.test(s)) return '';
  if (image && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(s)) return s;
  if (s.startsWith('//')) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^(https?:|mailto:|tel:)/i.test(s)) return '';
  if (image && /^(mailto:|tel:)/i.test(s)) return '';
  return s;
}
// Одинаковая очистка для вставки, HTML-режима, хранилища и предпросмотра.
export function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,input,button,select,textarea,meta,link,base,svg').forEach((e) => e.remove());
  const tags = new Set('P BR DIV SPAN H1 H2 H3 H4 H5 H6 STRONG B EM I U S SUP SUB BLOCKQUOTE PRE CODE UL OL LI A IMG FIGURE FIGCAPTION TABLE THEAD TBODY TFOOT TR TH TD HR VIDEO SOURCE DETAILS SUMMARY SECTION ASIDE'.split(' '));
  for (const el of [...doc.body.querySelectorAll('*')]) {
    if (!tags.has(el.tagName)) { el.replaceWith(...el.childNodes); continue; }
    for (const attr of [...el.attributes]) {
      const key = attr.name.toLowerCase();
      if (['href', 'src', 'poster'].includes(key)) {
        const safe = safeUrl(attr.value, key !== 'href');
        if (safe) el.setAttribute(key, safe); else el.removeAttribute(key);
      } else if (key === 'id') {
        if (/^[a-z][a-z0-9_-]*$/i.test(attr.value)) el.id = `pg-content-${attr.value.replace(/^pg-content-/, '')}`;
        else el.removeAttribute(key);
      } else if (key === 'style') {
        const style = el.style;
        const kept = ['color', 'background-color', 'text-align', 'font-size', 'font-weight', 'font-style', 'text-decoration'].map((k) => [k, style.getPropertyValue(k)]).filter(([, v]) => v && !/url|expression|var\(/i.test(v));
        el.removeAttribute('style');
        kept.forEach(([k, v]) => el.style.setProperty(k, v));
      } else if (!['class', 'alt', 'title', 'colspan', 'rowspan', 'controls', 'open'].includes(key)) el.removeAttribute(key);
    }
    if (el.tagName === 'VIDEO') el.setAttribute('controls', '');
    if (el.tagName === 'A' && /^#[a-z][a-z0-9_-]*$/i.test(el.getAttribute('href') || '')) el.setAttribute('href', `#pg-content-${el.getAttribute('href').slice(1).replace(/^pg-content-/, '')}`);
  }
  return doc.body.innerHTML;
}

export async function loadPage(page) {
  if (page.loaded) return page;
  const loader = sources[`../../${page.source}`];
  if (loader) {
    const doc = new DOMParser().parseFromString(await loader(), 'text/html');
    const content = doc.querySelector('.bl-content') || doc.querySelector('main');
    content?.querySelectorAll('nav,form,button,.bl-rel,.bl-offer').forEach((el) => el.remove());
    if (page.type !== 'blog') content?.querySelector('h1')?.remove();
    content?.querySelectorAll('[src],[href]').forEach((el) => {
      for (const name of ['src', 'href']) {
        const value = el.getAttribute(name);
        if (!value || value.startsWith('#') || /^(?:[a-z]+:|\/)/i.test(value)) continue;
        const url = new URL(value, new URL(page.source, new URL('../', location.href)));
        el.setAttribute(name, `${url.pathname}${url.search}${url.hash}`);
      }
    });
    page.ru.html = cleanHtml(content?.innerHTML || '');
    page.ru.title = doc.title;
    page.ru.description = doc.querySelector('meta[name="description"]')?.content || '';
    page.date = doc.querySelector('time[datetime]')?.getAttribute('datetime') || '';
  } else if (page.id === 29) {
    page.ru.title = 'API для разработчиков — Frigate Proxy';
    page.ru.description = 'REST API Frigate Proxy для автоматизации: управление прокси, смена IP, получение статистики.';
    page.ru.html = '<h2>API для разработчиков (в разработке)</h2><p>Получить ключ и документацию вы можете написав сюда <a href="https://t.me/frigate_admin">https://t.me/frigate_admin</a></p>';
    page.en = { slug: '', h1: 'API for developers', title: 'API for developers', description: 'API for developers', html: '<h2>API for developers (being developed)</h2><p>You can get the key and documentation by writing here <a href="https://t.me/frigate_admin">https://t.me/frigate_admin</a></p>' };
  }
  page.loaded = true;
  return page;
}
