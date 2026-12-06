import { toast } from './shell.js';

const KEY = 'frigate-important-news';
const EMPTY = { ru: '', en: '' };
const read = () => {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...EMPTY };
  }
};

export function mountNews(root) {
  root.innerHTML = `<form class="lk-card nw-card" data-form aria-label="Редактирование важных новостей">
    <div class="nw-fields">
      <label class="nw-field" for="nw-ru"><span>На русском <small>RU</small></span><textarea class="input" id="nw-ru" name="ru" rows="6" maxlength="500" autocomplete="off" lang="ru"></textarea></label>
      <label class="nw-field" for="nw-en"><span>На английском <small>EN</small></span><textarea class="input" id="nw-en" name="en" rows="6" maxlength="500" autocomplete="off" lang="en"></textarea></label>
    </div>
    <div class="nw-foot"><button class="btn btn--primary" type="submit">Сохранить</button><span class="nw-status" data-status role="status" aria-live="polite"></span></div>
  </form>`;

  const form = root.querySelector('[data-form]');
  const status = root.querySelector('[data-status]');
  const saved = read();
  form.elements.ru.value = saved.ru;
  form.elements.en.value = saved.en;
  form.addEventListener('input', () => {
    status.textContent = form.elements.ru.value !== saved.ru || form.elements.en.value !== saved.en ? 'Есть изменения' : '';
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const next = { ru: form.elements.ru.value.trim(), en: form.elements.en.value.trim() };
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      Object.assign(saved, next);
      form.elements.ru.value = next.ru;
      form.elements.en.value = next.en;
      status.textContent = 'Сохранено';
    } catch {
      status.textContent = 'Не удалось сохранить';
      toast('Браузер не разрешил сохранить изменения', 'error');
    }
  });
  return () => {};
}
