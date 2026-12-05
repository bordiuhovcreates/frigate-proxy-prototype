/* Свой календарь вместо системного — для всех полей type="date" в кабинете и админке.
   Поле остаётся обычным (value, min, max, события input и change): меняется только всплывающее окно */
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const arrow = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (s) => new Date(`${s}T12:00`);
const shift = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};

let box;
let input;
let month; // первое число показанного месяца
const allowed = (s) => (!input.min || s >= input.min) && (!input.max || s <= input.max);

// Вторая дата периода — соседнее поле в той же форме
function pair() {
  for (let el = input.parentElement; el && el !== document.body; el = el.parentElement) {
    const all = el.querySelectorAll('input[type="date"]');
    if (all.length === 2) return [...all];
    if (all.length > 2) break;
  }
  return [input];
}

function draw(focus) {
  const start = new Date(month);
  start.setDate(1 - ((month.getDay() + 6) % 7));
  const [a, b] = pair().map((x) => x.value);
  const today = iso(new Date());
  const active = focus || input.value || today;
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12);
    const s = iso(d);
    const cls = [d.getMonth() !== month.getMonth() && 'is-out', s === today && 'is-today', (s === a || s === b) && 'is-on', a && b && s > a && s < b && 'is-in'].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" data-c-day="${s}" tabindex="${s === active ? 0 : -1}" aria-label="${d.toLocaleDateString('ru-RU')}"${s === input.value ? ' aria-pressed="true"' : ''}${allowed(s) ? '' : ' disabled'}>${d.getDate()}</button>`;
  }).join('');
  box.innerHTML = `<div class="lk-cal__in"><div class="lk-cal__head"><button type="button" class="lk-cal__nav" data-c-nav="-1" aria-label="Предыдущий месяц">${arrow('M15 6l-6 6 6 6')}</button><b aria-live="polite">${MONTHS[month.getMonth()]} ${month.getFullYear()}</b><button type="button" class="lk-cal__nav" data-c-nav="1" aria-label="Следующий месяц">${arrow('M9 6l6 6-6 6')}</button></div>
    <div class="lk-cal__week" aria-hidden="true">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="lk-cal__days">${days}</div>
    <div class="lk-cal__foot"><button type="button" data-c-set="">Очистить</button><button type="button" data-c-set="${today}"${allowed(today) ? '' : ' disabled'}>Сегодня</button></div></div>`;
  if (focus) box.querySelector(`[data-c-day="${focus}"]`)?.focus();
}

function set(value) {
  const el = input;
  box.close();
  if (el.value === value) return;
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function create() {
  box = document.createElement('dialog');
  box.className = 'lk-cal';
  box.setAttribute('aria-label', 'Выбор даты');
  document.body.append(box);
  box.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === box) return box.close();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cNav) {
      const to = b.dataset.cNav;
      month = new Date(month.getFullYear(), month.getMonth() + Number(to), 1, 12);
      draw();
      box.querySelector(`[data-c-nav="${to}"]`).focus();
    } else set(b.dataset.cDay ?? b.dataset.cSet);
  });
  box.addEventListener('keydown', (e) => {
    const day = e.target.dataset.cDay;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!day || !step) return;
    e.preventDefault();
    const to = shift(day, step);
    if (!allowed(to)) return;
    month = parse(`${to.slice(0, 7)}-01`);
    draw(to);
  });
  addEventListener('resize', () => box.open && box.close());
}

function open(el) {
  if (el.disabled) return;
  if (!box) create();
  input = el;
  const now = iso(new Date());
  const base = el.value || (el.max && el.max < now ? el.max : now);
  month = parse(`${base.slice(0, 7)}-01`);
  draw();
  // Окно той же ширины, что и поле
  box.style.setProperty('--width', `${el.getBoundingClientRect().width}px`);
  box.showModal();
  // ПК: под полем, нет места — над ним; на телефоне это шторка снизу
  const r = el.getBoundingClientRect();
  const h = box.offsetHeight;
  const below = r.bottom + 6 + h <= innerHeight - 12;
  box.style.setProperty('--top', `${below ? r.bottom + 6 : Math.max(12, r.top - h - 6)}px`);
  box.style.setProperty('--left', `${Math.max(12, Math.min(r.left, document.documentElement.clientWidth - box.offsetWidth - 12))}px`);
  (box.querySelector('[data-c-day][tabindex="0"]:not(:disabled)') || box.querySelector('button')).focus();
}

const isDate = (e) => e.target.matches?.('input[type="date"]');
// На сенсорном экране системное окно открывается касанием: поле только для выбора в нашем
document.addEventListener('pointerdown', (e) => isDate(e) && matchMedia('(pointer: coarse)').matches && (e.target.readOnly = true), true);
document.addEventListener('click', (e) => {
  if (!isDate(e)) return;
  e.preventDefault();
  open(e.target);
}, true);
document.addEventListener('keydown', (e) => {
  if (!isDate(e) || !(['Enter', ' ', 'F4'].includes(e.key) || (e.altKey && e.key === 'ArrowDown'))) return;
  e.preventDefault();
  open(e.target);
}, true);
