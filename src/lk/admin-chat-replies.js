// «Быстрые ответы» чата: заготовки с названием и текстом, общие для всех операторов.
// Хранятся в этом браузере, пока нет сервера.
import { icon } from '../icons.js';

const EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5-12 12H4v-5L16 3Zm-2 2 5 5"/></svg>';
const KEY = 'frigate-chat-replies';
// Названия — из прежнего чата владельца, тексты черновые
const START = [
  ['Завершение диалога', 'Общие', 'Рады были помочь! Если появятся вопросы, пишите в этот чат.'],
  ['Подтверждение E-mail', 'Аккаунт', 'Откройте «Профиль» в личном кабинете и нажмите «Подтвердить e-mail». Если письма нет, проверьте папку «Спам».'],
  ['Тестовый период', 'Общие', 'Бесплатный тест длится 30 минут. Получить его можно на главной странице, кнопка «Получить бесплатный тест».'],
  ['Авторизация', 'Прокси', 'Проверьте логин и пароль прокси: они указаны в разделе «Мои прокси» личного кабинета. Скопируйте их кнопкой, без пробелов в начале и конце.'],
  ['Большое кол-во посетителей', 'Общие', 'Сейчас много обращений, поэтому отвечаем чуть дольше обычного. Ваш вопрос видим и скоро ответим.'],
  ['Не прошла оплата', 'Оплата и заказы', 'Пришлите, пожалуйста, номер заказа и скриншот оплаты. Проверим платёж.'],
  ['Проблемы в ДЦ', 'Прокси', 'Сейчас есть неполадки в дата-центре, уже занимаемся. Напишем сюда, когда всё заработает.'],
  ['Сделал замену прокси', 'Прокси', 'Заменили прокси. Новые данные для подключения в разделе «Мои прокси». Проверьте, пожалуйста.'],
  ['Смена модема', 'Прокси', 'Перевели ваш прокси на другой модем. Проверьте, пожалуйста, подключение.'],
  ['Восстановление заказа', 'Оплата и заказы', 'Пришлите, пожалуйста, номер заказа. Проверим, можно ли его восстановить.'],
];
const COMMON = 'Общие';
const catsOf = (items) => [...new Set(items.map((r) => r.cat))].sort((a, b) => (b === COMMON) - (a === COMMON) || a.localeCompare(b, 'ru'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    // Заготовки, сохранённые до появления категорий
    if (Array.isArray(saved)) return saved.map((r) => ({ ...r, cat: r.cat || START.find(([title]) => title === r.title)?.[1] || COMMON }));
  } catch {}
  return START.map(([title, cat, text], i) => ({ id: i + 1, title, cat, text }));
}

export function createReplies(onPick) {
  const dialog = document.createElement('dialog');
  dialog.className = 'ba-dialog px-dialog sv-dialog acr';
  dialog.setAttribute('aria-labelledby', 'acr-title');
  document.body.append(dialog);
  let query = '';
  let cat = ''; // пусто — все категории

  const save = (items) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      return true;
    } catch {
      return false;
    }
  };
  const head = (title) => `<header class="ba-form__head"><h2 class="lk-card__title" id="acr-title">${title}</h2><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>`;

  function rows() {
    const q = query.trim().toLowerCase();
    const all = load();
    const cats = catsOf(all);
    if (!cats.includes(cat)) cat = '';
    // Поиск идёт по всем категориям
    const items = all.filter((r) => (q ? `${r.title} ${r.text} ${r.cat}`.toLowerCase().includes(q) : !cat || r.cat === cat));
    dialog.querySelector('.acr-cats').innerHTML = ['', ...cats].map((c) =>
      `<button type="button" data-reply-cat="${esc(c)}" aria-pressed="${!q && c === cat}">${esc(c || 'Все')} <span>${c ? all.filter((r) => r.cat === c).length : all.length}</span></button>`).join('');
    const row = (r) => `<li><button type="button" class="acr-pick" data-pick="${r.id}"><b>${esc(r.title)}</b><span>${esc(r.text)}</span></button>
        <button type="button" class="sc-ic" data-edit="${r.id}" title="Изменить" aria-label="Изменить: ${esc(r.title)}">${EDIT}</button></li>`;
    dialog.querySelector('.acr-groups').innerHTML = catsOf(items).map((c) =>
      `<section>${cat && !q ? '' : `<h3>${esc(c)}</h3>`}<ul class="acr-list">${items.filter((r) => r.cat === c).map(row).join('')}</ul></section>`).join('')
      || `<p class="ach-empty">${q ? 'Ничего не найдено' : 'Заготовок пока нет'}</p>`;
  }
  function showList() {
    dialog.innerHTML = `<div class="px-form">${head('Быстрые ответы')}
      <div class="acr-tools"><input class="input" type="search" placeholder="Поиск" aria-label="Поиск по быстрым ответам" value="${esc(query)}"><button type="button" class="btn btn--primary" data-add>Добавить</button></div>
      <div class="ach-filters acr-cats" role="group" aria-label="Категории"></div>
      <div class="acr-groups"></div></div>`;
    rows();
    dialog.querySelector('input').focus();
  }
  function showForm(r) {
    dialog.innerHTML = `<form class="px-form" novalidate data-id="${r?.id || ''}">${head(r?.id ? 'Изменить ответ' : 'Новый ответ')}
      <label class="acr-field"><span>Название</span><input class="input" name="title" maxlength="80" value="${esc(r?.title || '')}" placeholder="Например: Возврат средств"></label>
      <div class="acr-field"><label for="acr-cat">Категория</label><input class="input" id="acr-cat" name="cat" maxlength="40" autocomplete="off" value="${esc(r?.cat || cat || COMMON)}">
        <div class="ach-filters" role="group" aria-label="Готовые категории">${catsOf(load()).map((c) => `<button type="button" data-set-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div><p class="acr-hint">Выберите готовую или впишите новую</p></div>
      <label class="acr-field"><span>Текст ответа</span><textarea class="input" name="text" rows="7">${esc(r?.text || '')}</textarea></label>
      <p class="sc-error" role="alert" hidden></p>
      <footer class="px-form__foot">${r?.id ? `<button type="button" class="btn lk-btn2 acr-del" data-ask="${r.id}">Удалить</button>` : ''}<button type="button" class="btn lk-btn2" data-back>Отмена</button><button type="submit" class="btn btn--primary">Сохранить</button></footer></form>`;
    dialog.querySelector('[name="title"]').focus();
  }
  function showDelete(r) {
    dialog.innerHTML = `<form class="px-form" data-delete="${r.id}">${head('Удалить быстрый ответ?')}<p class="sv-warn">«${esc(r.title)}» пропадёт из заготовок. Вернуть будет нельзя.</p>
      <footer class="px-form__foot"><button type="button" class="btn lk-btn2" data-back autofocus>Отмена</button><button type="submit" class="btn btn--primary sv-danger">Удалить</button></footer></form>`;
    dialog.querySelector('[data-back]').focus();
  }

  dialog.addEventListener('input', (e) => {
    if (e.target.type === 'search') {
      query = e.target.value;
      rows();
    } else {
      e.target.removeAttribute('aria-invalid');
      dialog.querySelector('.sc-error').hidden = true;
    }
  });
  dialog.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    const find = (id) => load().find((r) => r.id === Number(id));
    if (e.target === dialog || get('[data-close]')) return dialog.close();
    if (get('[data-add]')) return showForm();
    if (get('[data-back]')) return showList();
    const byCat = get('[data-reply-cat]');
    if (byCat) {
      cat = byCat.dataset.replyCat;
      query = dialog.querySelector('[type="search"]').value = '';
      rows();
      return dialog.querySelector('.acr-cats [aria-pressed="true"]')?.focus();
    }
    const setCat = get('[data-set-cat]');
    if (setCat) {
      const field = dialog.querySelector('[name="cat"]');
      field.value = setCat.dataset.setCat;
      return field.focus();
    }
    const edit = get('[data-edit]');
    if (edit) return showForm(find(edit.dataset.edit));
    const ask = get('[data-ask]');
    if (ask) return showDelete(find(ask.dataset.ask));
    const pick = get('[data-pick]');
    if (pick) {
      const { text } = find(pick.dataset.pick);
      dialog.close();
      onPick(text);
    }
  });
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const items = load();
    const error = form.querySelector('.sc-error');
    const fail = (message, field) => {
      error.textContent = message;
      error.hidden = false;
      field?.setAttribute('aria-invalid', 'true');
      field?.focus();
    };
    if (form.dataset.delete) {
      save(items.filter((r) => r.id !== Number(form.dataset.delete)));
      return showList();
    }
    const { title, text, cat: group } = form.elements;
    if (!title.value.trim()) return fail('Укажите название.', title);
    if (!text.value.trim()) return fail('Напишите текст ответа.', text);
    // «оплата» и «Оплата» — одна категория
    const name = group.value.trim() || COMMON;
    const next = { title: title.value.trim(), text: text.value.trim(), cat: catsOf(items).find((c) => c.toLowerCase() === name.toLowerCase()) || name };
    const old = items.find((r) => r.id === Number(form.dataset.id));
    if (old) Object.assign(old, next);
    else items.unshift({ id: Math.max(0, ...items.map((r) => r.id)) + 1, ...next });
    if (!save(items)) return fail('Не удалось сохранить. Освободите место в браузере.');
    query = '';
    if (cat) cat = next.cat;
    showList();
  });

  // С текстом открываем сразу форму нового ответа — «Добавить шаблон» из сообщения
  return (draft) => {
    query = '';
    showList();
    dialog.showModal();
    if (draft) showForm({ text: draft });
    else dialog.querySelector('input').focus();
  };
}
