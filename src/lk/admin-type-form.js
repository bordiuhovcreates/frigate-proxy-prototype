/* Страница типа прокси: создание и правка. Поля те же, что в старой админке, собраны в блоки; RU и EN рядом */
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const svg = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BACK = svg('<path d="M15 6l-6 6 6 6"/>');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const lines = (s) => s.split(/[\s,;]+/).filter(Boolean);

// Кнопки редактора: [команда, подпись, иконка]
const TOOLS = [
  ['bold', 'Жирный', '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7Zm0 7h7a3.5 3.5 0 0 1 0 7H7Z"/>'],
  ['italic', 'Курсив', '<path d="M14 5h-4M14 19h-4M14 5l-4 14"/>'],
  ['underline', 'Подчёркнутый', '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>'],
  null,
  ['insertUnorderedList', 'Маркированный список', '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>'],
  ['insertOrderedList', 'Нумерованный список', '<path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M4 14h3l-3 4h3"/>'],
  null,
  ['createLink', 'Ссылка', '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'],
  ['unlink', 'Убрать ссылку', '<path d="M10 14a4 4 0 0 0 5.7 0l1-1M14 10a4 4 0 0 0-5.7 0l-1 1M4 4l16 16"/>'],
  ['removeFormat', 'Очистить оформление', '<path d="M6 5h12M12 5l-3 14M15 15l5 5M20 15l-5 5"/>'],
];

export function typeForm(root, { type, list, onSave }) {
  const v = type ? { ...type } : { kind: 'proxy', min: 1, step: 1, ipAuth: true };

  const input = (name, label, attrs = '', cls = '', max = 0) =>
    `<label class="sv-field ${cls}"><span>${label}</span><input class="input" name="${name}" value="${esc(v[name])}" ${attrs} />${max ? `<small class="tf-count" data-max="${max}" data-for="${name}"></small>` : ''}</label>`;
  const area = (name, label, max, rows = 3) =>
    `<label class="sv-field"><span>${label}</span><textarea class="input tf-text" name="${name}" rows="${rows}">${esc(v[name])}</textarea>${max ? `<small class="tf-count" data-max="${max}" data-for="${name}"></small>` : ''}</label>`;
  const check = (name, label, attrs = '') => `<label class="check"${attrs}><input type="checkbox" name="${name}"${v[name] ? ' checked' : ''} /><span>${label}</span></label>`;
  const block = (title, body, attrs = '') => `<section class="lk-card sf-card"${attrs}><h2 class="lk-card__title">${title}</h2>${body}</section>`;
  const sites = (name, label) =>
    `<label class="sv-field sf-list"><span>${label}</span><textarea class="input" name="${name}" rows="6" spellcheck="false" placeholder="example.com&#10;example.org">${esc(v[name])}</textarea><small data-sites="${name}"></small></label>`;
  // Редактор текста: вкладки RU/EN над одним полем, панель инструментов, режим HTML
  const rte = (key, title, hint) => `<section class="lk-card sf-card tf-rte" data-rte="${key}">
    <div class="tf-rte__head"><h2 class="lk-card__title">${title}</h2>
      <div class="tf-lang" role="tablist" aria-label="Язык">${['ru', 'en'].map((l, i) => `<button type="button" role="tab" aria-selected="${!i}" data-lang="${l}">${l.toUpperCase()}<i data-empty-mark hidden>пусто</i></button>`).join('')}</div></div>
    <p class="sf-hint">${hint}</p>
    <div class="tf-box">
      <div class="tf-tools" role="toolbar" aria-label="Оформление текста">
        <select class="tf-block" aria-label="Стиль текста" data-block><option value="p">Абзац</option><option value="h2">Заголовок 2</option><option value="h3">Заголовок 3</option></select>
        ${TOOLS.map((t) => (t ? `<button type="button" class="tf-tool" data-cmd="${t[0]}" title="${t[1]}" aria-label="${t[1]}" aria-pressed="false">${svg(t[2])}</button>` : '<i class="tf-sep" aria-hidden="true"></i>')).join('')}
        <button type="button" class="tf-tool tf-code-btn" data-code aria-pressed="false" title="Править HTML-код">&lt;/&gt;<span>HTML</span></button>
      </div>
      ${['ru', 'en'].map((l, i) => `<div class="tf-area" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${title}, ${l.toUpperCase()}" data-area="${l}"${i ? ' hidden' : ''}>${v[key + (l === 'ru' ? 'Ru' : 'En')] || ''}</div>`).join('')}
      <textarea class="tf-html" spellcheck="false" aria-label="HTML-код" hidden></textarea>
    </div>
  </section>`;

  root.innerHTML = `<form class="sf tf" novalidate>
    <a class="sf-back" href="#types">${BACK}Назад к типам</a>
    ${block('Основное', `<div class="sf-grid">
      ${input('nameRu', 'Название RU', 'required')}${input('nameEn', 'Название EN')}
      <label class="sv-field"><span>Txtid — адрес страницы</span><input class="input" name="txtid" value="${esc(v.txtid)}" required pattern="[a-z0-9_-]+" spellcheck="false" autocomplete="off" placeholder="mobile-private" /><small class="tf-note" data-url></small></label>
      <div class="sv-field sf-wide"><span>Вид товара</span><div class="tf-kind" role="radiogroup" aria-label="Вид товара">${[['proxy', 'Прокси'], ['license', 'Лицензия ПО ProxyFarm']].map(([k, t]) => `<button type="button" class="ba-chip" role="radio" aria-checked="${v.kind === k}" data-kind="${k}">${t}</button>`).join('')}</div></div>
    </div>`)}
    ${block('SEO: заголовок и мета-теги', `<p class="sf-hint">Так страницу видят поисковики. Заголовок — до 60 знаков, описание — до 160, длиннее Google обрежет.</p><div class="sf-grid">
      ${input('titleRu', 'Title RU', '', '', 60)}${input('titleEn', 'Title EN', '', '', 60)}
      ${input('keysRu', 'Meta keywords RU')}${input('keysEn', 'Meta keywords EN')}
      ${area('metaRu', 'Meta description RU', 160)}${area('metaEn', 'Meta description EN', 160)}
    </div>`)}
    ${rte('desc', 'Описание', 'Первый экран страницы типа.')}
    ${rte('seo', 'SEO-текст', 'Текст внизу страницы для поисковиков.')}
    ${block('Заказ', `<div class="sf-grid">
      <div class="sv-field sf-wide"><span>Картинка</span><div class="tf-img"><div class="tf-img__pic" data-pic>${v.image ? `<b>${esc(v.image)}</b>` : '<em>Нет картинки</em>'}</div><label class="sf-file"><input type="file" name="image" accept="image/*" class="sr-only" /><b class="btn lk-btn2">${v.image ? 'Заменить' : 'Выбрать файл'}</b></label><button type="button" class="btn lk-btn2" data-pic-del${v.image ? '' : ' hidden'}>Убрать</button></div></div>
      ${input('min', 'Минимальный заказ, шт.', 'type="number" min="1" step="1" inputmode="numeric" required')}${input('step', 'Кратность заказа, шт.', 'type="number" min="1" step="1" inputmode="numeric" required')}
      <p class="tf-note sf-wide" data-order></p>
    </div>`)}
    ${block('Списки сайтов', `<p class="sf-hint">По одному домену в строке. С белым списком прокси открывают только сайты из него, чёрный список блокируется всегда.</p>
      <div class="sf-grid sf-lists">${sites('black', 'Чёрный список')}${sites('white', 'Белый список')}</div>
      <div class="tf-white">${check('useWhite', 'Использовать белый список')}</div>`, ' data-proxy-only')}
    ${block('Свойства', `<div class="sf-props">${check('hidden', 'Скрытый — нет в каталоге')}<span data-proxy-only>${check('ipAuth', 'Разрешить авторизацию по IP')}</span><span data-proxy-only>${check('mobile', 'Мобильный')}</span><span data-proxy-only data-mobile-only>${check('ipLink', 'Смена IP по ссылке')}</span></div>`)}
    <footer class="sf-foot"><a class="btn lk-btn2" href="#types">Отмена</a><button type="submit" class="btn btn--primary">${type ? 'Сохранить' : 'Добавить тип'}</button></footer>
  </form>`;
  const form = root.querySelector('form');
  const el = form.elements;
  const $$ = (s) => [...form.querySelectorAll(s)];
  let kind = v.kind;
  let pic = v.image || '';

  // Вид товара и «Мобильный» прячут лишние поля
  const sync = () => {
    $$('[data-proxy-only]').forEach((x) => (x.hidden = kind !== 'proxy'));
    form.querySelector('[data-mobile-only]').hidden = kind !== 'proxy' || !el.mobile.checked;
    $$('[data-kind]').forEach((b) => b.setAttribute('aria-checked', b.dataset.kind === kind));
    el.black.closest('.sf-grid').classList.toggle('is-white', el.useWhite.checked);
  };
  const counter = (x) => {
    const max = +x.dataset.max;
    const n = el[x.dataset.for].value.length;
    x.textContent = `${n} / ${max}`;
    x.classList.toggle('is-bad', n > max);
  };
  const siteCount = (t) => {
    const n = lines(t.value).length;
    form.querySelector(`[data-sites="${t.name}"]`).textContent = n ? `Сайтов: ${n}` : 'Пусто';
  };
  const urlNote = () => (form.querySelector('[data-url]').textContent = el.txtid.value ? `Адрес страницы: /${el.txtid.value}` : 'Латиница, цифры, дефис и _');
  const orderNote = () => {
    const [m, s] = [+el.min.value || 1, +el.step.value || 1];
    form.querySelector('[data-order]').textContent = `Клиент сможет заказать: ${[0, 1, 2].map((i) => m + s * i).join(', ')}… шт.`;
  };
  $$('.tf-count').forEach(counter);
  $$('.sf-list textarea').forEach(siteCount);
  urlNote();
  orderNote();
  sync();

  let slugTouched = !!type;
  form.addEventListener('input', (e) => {
    const t = e.target;
    t.setCustomValidity?.('');
    t.removeAttribute('aria-invalid');
    if (t.name === 'txtid') {
      slugTouched = true;
      urlNote();
    }
    if (t.name === 'nameEn' && !slugTouched) {
      el.txtid.value = slug(t.value);
      urlNote();
    }
    if (t.name === 'min' || t.name === 'step') orderNote();
    const c = form.querySelector(`.tf-count[data-for="${t.name}"]`);
    if (c) counter(c);
    if (t.closest('.sf-list')) siteCount(t);
  });
  form.addEventListener('change', (e) => {
    if (['mobile', 'useWhite'].includes(e.target.name)) sync();
    if (e.target.name === 'image' && e.target.files[0]) {
      const f = e.target.files[0];
      pic = f.name;
      form.querySelector('[data-pic]').innerHTML = `<img src="${URL.createObjectURL(f)}" alt="" /><b>${esc(f.name)}</b>`;
      form.querySelector('[data-pic-del]').hidden = false;
      e.target.nextElementSibling.textContent = 'Заменить';
    }
  });
  form.addEventListener('click', (e) => {
    const k = e.target.closest('[data-kind]');
    if (k) {
      kind = k.dataset.kind;
      sync();
    }
    if (e.target.closest('[data-pic-del]')) {
      pic = '';
      el.image.value = '';
      form.querySelector('[data-pic]').innerHTML = '<em>Нет картинки</em>';
      e.target.closest('[data-pic-del]').hidden = true;
      el.image.nextElementSibling.textContent = 'Выбрать файл';
    }
  });

  // ---------- Редакторы ----------
  $$('[data-rte]').forEach((box) => {
    const key = box.dataset.rte;
    const areas = Object.fromEntries([...box.querySelectorAll('[data-area]')].map((a) => [a.dataset.area, a]));
    const html = box.querySelector('.tf-html');
    let lang = 'ru';
    let code = false;
    const cur = () => areas[lang];
    const marks = () => box.querySelectorAll('[data-lang]').forEach((b) => (b.querySelector('[data-empty-mark]').hidden = !!areas[b.dataset.lang].textContent.trim()));
    const tools = () => {
      box.querySelectorAll('[data-cmd]').forEach((b) => {
        b.disabled = code;
        if (!code && document.activeElement === cur()) b.setAttribute('aria-pressed', document.queryCommandState(b.dataset.cmd));
      });
      box.querySelector('[data-block]').disabled = code;
    };
    const setCode = (on) => {
      if (code && !on) cur().innerHTML = html.value;
      code = on;
      if (on) html.value = cur().innerHTML.replace(/></g, '>\n<');
      html.hidden = !on;
      cur().hidden = on;
      box.querySelector('[data-code]').setAttribute('aria-pressed', on);
      tools();
      marks();
    };
    box.addEventListener('mousedown', (e) => {
      if (e.target.closest('[data-cmd]')) e.preventDefault(); // выделение в тексте не сбрасывается
    });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cmd], [data-lang], [data-code]');
      if (!b) return;
      if (b.dataset.cmd) {
        if (b.dataset.cmd === 'createLink') {
          const url = prompt('Адрес ссылки', 'https://');
          if (url && url !== 'https://') document.execCommand('createLink', false, url);
        } else document.execCommand(b.dataset.cmd);
        cur().focus();
        tools();
      }
      if (b.dataset.lang && b.dataset.lang !== lang) {
        const wasCode = code;
        if (code) setCode(false);
        cur().hidden = true;
        lang = b.dataset.lang;
        cur().hidden = false;
        box.querySelectorAll('[data-lang]').forEach((x) => x.setAttribute('aria-selected', x === b));
        if (wasCode) setCode(true);
      }
      if (b.hasAttribute('data-code')) setCode(!code);
    });
    box.querySelector('[data-block]').addEventListener('change', (e) => {
      cur().focus();
      document.execCommand('formatBlock', false, `<${e.target.value}>`);
    });
    box.addEventListener('input', marks);
    document.addEventListener('selectionchange', () => {
      if (!box.isConnected || code || document.activeElement !== cur()) return;
      tools();
      const blockEl = getSelection().anchorNode?.parentElement?.closest('h2, h3, p, li');
      box.querySelector('[data-block]').value = ['H2', 'H3'].includes(blockEl?.tagName) ? blockEl.tagName.toLowerCase() : 'p';
    });
    marks();
    box.collect = () => {
      if (code) cur().innerHTML = html.value;
      return { [`${key}Ru`]: areas.ru.innerHTML.trim(), [`${key}En`]: areas.en.innerHTML.trim() };
    };
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = el.txtid.value.trim();
    el.txtid.setCustomValidity(list.some((t) => t.txtid === id && t.id !== type?.id) ? 'Такой txtid уже есть у другого типа' : '');
    if (!form.checkValidity()) {
      $$(':is(input, textarea):invalid').forEach((x) => x.setAttribute('aria-invalid', 'true'));
      form.reportValidity();
      return;
    }
    const data = { kind, txtid: id, image: pic, min: +el.min.value, step: +el.step.value };
    ['nameRu', 'nameEn', 'titleRu', 'titleEn', 'keysRu', 'keysEn', 'metaRu', 'metaEn', 'black', 'white'].forEach((k) => (data[k] = el[k].value.trim()));
    ['hidden', 'ipAuth', 'mobile', 'ipLink', 'useWhite'].forEach((k) => (data[k] = el[k].checked));
    if (kind !== 'proxy') Object.assign(data, { ipAuth: false, mobile: false, ipLink: false });
    if (!data.mobile) data.ipLink = false;
    $$('[data-rte]').forEach((b) => Object.assign(data, b.collect()));
    onSave(data);
  });
}
