import { icon } from '../icons.js';
import { toast } from './shell.js';

const KEY = 'frigate-content-blocks-v1';
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const seeded = [
  ['partner_percent', '% партнёрской программы', '10', 'partner_percent.txt'],
  ['partner_percent_mobile', '% партнёрской программы для моб.', '10', 'partner_percent_mobile.txt'],
  ['email', 'Email администратора', 'support@example.com', 'Адрес для системных писем'],
  ['payment_paid_ru', 'Вывод средств произведён · RU', 'Выплата произведена. Номер кошелька…', 'payment_paid_ru.html'],
  ['payment_withdrawal_ru', 'Заявка на вывод принята · RU', 'Заявка принята. Выплата будет произведена…', 'payment_withdrawal_ru.html'],
  ['partner_description_ru', 'Описание партнёрской программы · RU', 'Партнёрская программа позволяет зарабатывать…', 'partner_description_ru.html'],
  ['paid_3', 'Письмо «3 часа до оплаты»', 'Срок действия заказа истекает через %HOURS…', 'paid_3.html'],
  ['reg_message', 'Письмо «Аккаунт создан»', 'Вы успешно зарегистрировались! Ваш логин…', 'reg_message.html'],
  ['order_message', 'Письмо «Заказ создан»', 'Вы создали заказ: номер %ORDER_ID…', 'order_message.html'],
  ['buy', 'Письмо «Заказ оплачен»', 'Спасибо за покупку! Ваш заказ…', 'buy.html'],
  ['prolong', 'Письмо «Прокси продлены»', 'Прокси успешно продлены', 'prolong.html'],
  ['activate_telegram', 'Письмо «Привязка Telegram»', 'Вы подтвердили свой email, но не привязали…', 'activate_telegram.html'],
  ['paid_0', 'Письмо «Срок аренды истёк»', 'Срок действия заказа истёк. Вы всегда сможете…', 'paid_0.html'],
  ['paid_24', 'Письмо «Сутки до оплаты»', 'Срок действия заказа истекает через %HOURS…', 'paid_24.html'],
  ['mail_ru', 'Шаблон письма · RU', '{BODY} … Вернуться на…', 'mail_ru.html'],
].map(([id, name, value, file], index) => ({ id, name, value, file, multiline: id.includes('description') || id === 'mail_ru', html: id.includes('description') || id === 'mail_ru', tags: '', index }));
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    const removed = new Set(saved.removed || []);
    const merged = new Map(seeded.map((item) => [item.id, item]));
    (saved.blocks || []).forEach((item) => merged.set(item.id, item));
    return [...merged.values()].filter((item) => !removed.has(item.id)).sort((a, b) => a.index - b.index);
  } catch { return [...seeded]; }
}

export function mountContent(root) {
  let blocks = read();
  let query = '';
  let editorId = null;
  root.innerHTML = '<div class="ct" data-content-view></div><dialog class="ba-dialog ct-dialog" data-content-dialog aria-labelledby="ct-dialog-title"></dialog>';
  const view = root.querySelector('[data-content-view]');
  const dialog = root.querySelector('[data-content-dialog]');
  const persist = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ blocks, removed: seeded.map((item) => item.id).filter((id) => !blocks.some((b) => b.id === id)) })); return true; }
    catch { toast('Не удалось сохранить изменения в браузере', 'error'); return false; }
  };
  const drawList = () => {
    editorId = null;
    const found = blocks.filter((b) => `${b.name} ${b.file} ${b.value}`.toLocaleLowerCase('ru').includes(query.toLocaleLowerCase('ru').trim()));
    view.innerHTML = `<div class="ct-toolbar"><label class="px-search ct-search"><span>${icon('search')}</span><input class="input" type="search" data-query placeholder="Название, содержимое или файл" aria-label="Найти блок контента" value="${esc(query)}"></label><button type="button" class="btn btn--primary ct-add" data-add>${icon('plus')}<span>Новый блок</span></button></div>
      <p class="ct-count" data-count role="status">${found.length} блоков</p>
      <div class="ct-table"><div class="ct-head" aria-hidden="true"><span>Блок</span><span>Содержимое</span><span>Файл</span><span>Действия</span></div><ul class="ct-list" data-list>${found.map((b) => `<li class="ct-row"><strong class="ct-name">${esc(b.name)}</strong><span class="ct-value" title="${esc(b.value)}">${esc(b.value)}</span><code class="ct-file">${esc(b.file || '—')}</code><div class="ct-actions"><button type="button" class="btn lk-btn2" data-edit="${esc(b.id)}">Редактировать</button><button type="button" class="btn lk-btn2" data-settings="${esc(b.id)}">Настроить</button></div></li>`).join('') || '<li class="pg-empty"><b>Блоки не найдены</b><p>Измените запрос или создайте новый блок.</p></li>'}</ul></div>`;
    view.querySelector('[data-query]').addEventListener('input', (event) => { query = event.target.value; drawList(); const input = view.querySelector('[data-query]'); input.focus({ preventScroll: true }); input.setSelectionRange(query.length, query.length); });
  };
  const openEditor = (block = null, mode = 'content') => {
    const fresh = block || { id: `custom_${Date.now()}`, name: '', value: '', file: '', multiline: false, html: false, tags: '', index: blocks.length };
    if (!block) mode = 'new';
    editorId = fresh.id;
    const title = mode === 'new' ? 'Новый блок' : mode === 'settings' ? 'Настройка блока' : 'Редактировать';
    const valueField = mode === 'settings' ? '' : `<label class="pg-field"><span>${mode === 'content' ? esc(fresh.name) : 'Содержимое'}</span><textarea class="input ct-editor" name="value" maxlength="20000" ${fresh.multiline ? '' : 'rows="2"'} required>${esc(fresh.value)}</textarea></label>`;
    const settingsFields = mode === 'content' ? '' : `<label class="pg-field"><span>Название</span><input class="input" name="name" maxlength="120" required value="${esc(fresh.name)}" autocomplete="off"></label>
      <label class="pg-field"><span>Txtid <small>файл блока</small></span><input class="input" name="file" maxlength="160" value="${esc(fresh.file)}" placeholder="Например, welcome_email.html" autocomplete="off"></label>
      <div class="ct-options"><label class="ct-check"><input type="checkbox" name="multiline" ${fresh.multiline ? 'checked' : ''}><span>Многострочный текст</span></label><label class="ct-check"><input type="checkbox" name="html" ${fresh.html ? 'checked' : ''}><span>Содержит HTML</span></label></div>
      <label class="pg-field"><span>Теги <small>по одному на строку</small></span><textarea class="input" name="tags" rows="3" maxlength="1000" placeholder="Например: %LOGIN%">${esc(fresh.tags)}</textarea></label>`;
    dialog.dataset.mode = mode;
    dialog.innerHTML = `<form class="ct-form" data-form><header><h2 id="ct-dialog-title">${title}</h2><button type="button" class="icon-btn icon-btn--plain" data-close aria-label="Закрыть">${icon('close')}</button></header>
      ${mode === 'new' ? settingsFields + valueField : valueField + settingsFields}
      <footer><button type="button" class="btn lk-btn2" data-close>Отмена</button><button type="submit" class="btn btn--primary">Сохранить</button></footer></form>`;
    dialog.showModal();
    (dialog.querySelector('[name="name"]') || dialog.querySelector('[name="value"]')).focus({ preventScroll: true });
  };
  view.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-add')) openEditor();
    if (button.dataset.edit) openEditor(blocks.find((b) => b.id === button.dataset.edit), 'content');
    if (button.dataset.settings) openEditor(blocks.find((b) => b.id === button.dataset.settings), 'settings');
  });
  dialog.addEventListener('click', (event) => { if (event.target === dialog || event.target.closest('[data-close]')) dialog.close(); });
  dialog.addEventListener('change', (event) => { if (event.target.name === 'multiline') { const textarea = dialog.querySelector('[name="value"]'); textarea.rows = event.target.checked ? 10 : 2; } });
  dialog.addEventListener('submit', (event) => {
    if (!event.target.matches('[data-form]')) return;
    event.preventDefault();
    const form = event.target;
    const existing = blocks.find((b) => b.id === editorId);
    const el = form.elements;
    const next = { ...(existing || { id: editorId, name: '', value: '', file: '', multiline: false, html: false, tags: '' }), index: existing?.index ?? blocks.length };
    if (el.value) next.value = el.value.value;
    if (el.name) { next.name = el.name.value.trim(); next.file = el.file.value.trim(); next.multiline = el.multiline.checked; next.html = el.html.checked; next.tags = el.tags.value.trim(); }
    if (!next.name || (el.value && !next.value.trim())) { form.reportValidity(); return; }
    const before = blocks;
    blocks = [...blocks.filter((b) => b.id !== editorId), next].sort((a, b) => a.index - b.index);
    if (persist()) { dialog.close(); drawList(); toast('Блок сохранён'); } else blocks = before;
  });
  drawList();
  return () => {};
}
