/* Страница «Сборка фермы»: схемы в полном размере, возврат к разделам */
import './page.js';

const $ = (s) => document.querySelector(s);

const zoom = $('#zoom');
const body = zoom.querySelector('.fa-zoom__body');
document.querySelectorAll('[data-zoom]').forEach((a) =>
  a.addEventListener('click', (e) => {
    // Ctrl/Cmd-клик открывает файл в новой вкладке, как обычная ссылка
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const img = body.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = a.dataset.zoom;
    $('#zoom-h').textContent = a.dataset.zoom;
    zoom.showModal();
    body.scrollTo(0, 0);
  }),
);
zoom.querySelector('.fa-zoom__close').addEventListener('click', () => zoom.close());
zoom.addEventListener('click', (e) => e.target === zoom && zoom.close());

// «Разделы» появляется, когда ряд разделов уехал вверх; у конца страницы прячется
const up = $('.pf-up');
const toc = $('#toc');
const end = $('#software');
function syncUp() {
  up.hidden = toc.getBoundingClientRect().bottom > 0 || end.getBoundingClientRect().top < innerHeight;
}
addEventListener('scroll', syncUp, { passive: true });
addEventListener('resize', syncUp);
syncUp();

/* ---------- 3D-модель: загружается по нажатию, метки на модели, список деталей ---------- */
import { icon } from './icons.js';

const box = $('.fa-viewer');
const v3 = $('.v3');
const model = $('#v3-model');
const stage = $('.v3__stage');
const status = $('.v3__status');
const pickBtn = $('#v3-pick');
const pop = $('.v3-pick__pop');
const search = pop.querySelector('input');
const list = $('#v3-list');
const none = $('.v3-pick__none');
const card = $('#v3-card');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const HOME = { orbit: model.getAttribute('camera-orbit'), target: model.getAttribute('camera-target') };
// На узком экране башня видна целиком только издалека
const homeOrbit = () => (stage.clientWidth < 600 ? HOME.orbit.replace(/[\d.]+m$/, '1.95m') : HOME.orbit);
// Группы снизу вверх, как устроена башня
const GROUPS = [
  ['Цоколь мини-ПК', /^pedestal/],
  ['База и питание', /^(base|rubber|iec|pwm)/],
  ['Приток воздуха', /^inlet/],
  ['Колонна и пенал', /^(penal|column|wago)/],
  ['Лотки роутеров', /^tray/],
  ['Верхняя крышка', /^(lid|exhaust)/],
];
const groupOf = (p) => GROUPS.find(([, re]) => re.test(p.id))?.[0] || 'Прочее';
let parts = [];
let selected = null;
let loading = null;
const markers = new Map();

function fail() {
  stage.classList.add('is-error');
  status.hidden = false;
  status.querySelector('.v3__status-text').textContent = '3D недоступно. Посмотрите статичное изображение или схемы на странице.';
}

function open() {
  if (loading) return loading;
  box.classList.add('is-3d');
  v3.hidden = false;
  model.setAttribute('camera-orbit', homeOrbit());
  const lib = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.type = 'module';
    s.src = './farm/3d/model-viewer.min.js';
    s.onload = ok;
    s.onerror = no;
    document.head.append(s);
  });
  const deadline = setTimeout(() => !model.loaded && fail(), 30000);
  model.addEventListener('progress', (e) => {
    const p = Math.round(e.detail.totalProgress * 100);
    if (stage.classList.contains('is-error') || p >= 100) return;
    status.querySelector('.v3__status-text').textContent = `Загрузка… ${p}%`;
    status.querySelector('.v3__bar i').style.width = `${p}%`;
  });
  model.addEventListener('load', () => { clearTimeout(deadline); status.hidden = true; stage.classList.add('is-ready'); });
  model.addEventListener('error', fail);
  loading = Promise.all([
    fetch('./farm/3d/annotations.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    lib.then(() => customElements.whenDefined('model-viewer')),
  ]).then(([data]) => { parts = data; build(); }, (err) => { fail(); throw err; });
  return loading;
}

function build() {
  $('#v3-count').textContent = parts.length;
  for (const [name] of [...GROUPS, ['Прочее']]) {
    const items = parts.filter((p) => groupOf(p) === name);
    if (!items.length) continue;
    const g = document.createElement('li');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.innerHTML = `<span class="v3-pick__group" aria-hidden="true">${name}</span><ul role="presentation">${items
      .map((p) => `<li role="option" id="v3-o-${p.id}" data-id="${p.id}" aria-selected="false"><b>${p.number}</b><span>${p.title}</span>${p.internal ? '<em>внутри</em>' : ''}<i>${icon('check')}</i></li>`)
      .join('')}</ul>`;
    list.append(g);
  }
  for (const p of parts) {
    if (p.internal) continue;
    const m = document.createElement('button');
    m.type = 'button';
    m.className = 'v3-spot';
    m.slot = `hotspot-${p.id}`;
    m.dataset.position = p.position.map((v) => `${v}m`).join(' ');
    m.dataset.normal = p.normal.join(' ');
    m.dataset.visibilityAttribute = 'visible';
    m.setAttribute('aria-label', `${p.number}. ${p.title}`);
    m.setAttribute('aria-pressed', 'false');
    m.innerHTML = `${p.number}<span class="v3-spot__t" aria-hidden="true">${p.title}</span>`;
    m.addEventListener('click', (e) => { e.stopPropagation(); choose(p); });
    markers.set(p.id, m);
    model.append(m);
  }
}

function stopRotate() {
  model.autoRotate = false;
  $('[data-v3="rotate"]').setAttribute('aria-pressed', 'false');
}

function look(p) {
  if (!p || p.internal) return;
  stopRotate();
  const [theta, phi] = p.orbit.split(' ');
  model.resetTurntableRotation?.();
  model.cameraTarget = `0m ${p.position[1].toFixed(3)}m 0m`;
  model.cameraOrbit = `${theta} ${phi} ${stage.clientWidth < 600 ? 1.9 : 1.35}m`;
  if (reduce.matches) model.jumpCameraToGoal?.();
}

function choose(p, turn = false) {
  selected = p;
  $('#v3-pick-val').textContent = p ? `${p.number}. ${p.title}` : 'Выберите деталь или метку';
  pickBtn.classList.toggle('is-set', !!p);
  for (const [id, m] of markers) m.setAttribute('aria-pressed', String(id === p?.id));
  list.querySelectorAll('[role="option"]').forEach((o) => o.setAttribute('aria-selected', String(o.dataset.id === p?.id)));
  v3.querySelectorAll('.v3-quick button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === p?.id)));
  card.querySelector('.v3-card__empty').hidden = !!p;
  card.querySelector('.v3-card__body').hidden = !p;
  card.classList.toggle('is-set', !!p);
  if (!p) return;
  card.querySelector('.v3-card__group').textContent = groupOf(p);
  card.querySelector('.v3-card__title').textContent = `${p.number}. ${p.title}`;
  card.querySelector('.v3-card__text').textContent = p.description;
  const notes = [];
  if (p.internal) notes.push('Внутри корпуса. На собранной модели узел закрыт панелями или другими деталями.');
  if (p.illustrative) notes.push('Покупной компонент показан схематично.');
  const note = card.querySelector('.v3-card__note');
  note.textContent = notes.join(' ');
  note.hidden = !notes.length;
  card.querySelector('.v3-card__look').disabled = p.internal;
  stopRotate();
  if (turn) look(p);
}

const byId = (id) => parts.find((p) => p.id === id);

/* Кнопки «Открыть 3D-модель» и быстрые узлы — на странице и в первом блоке */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-3d-open]');
  if (!btn) return;
  const fromIntro = box.contains(btn);
  open().then(() => {
    const p = byId(btn.dataset['3dOpen']);
    if (p) choose(p, true);
    if (fromIntro) pickBtn.focus({ preventScroll: true });
  }, () => {});
});

/* Список деталей: поиск, группы, клавиатура */
const visible = () => [...list.querySelectorAll('[role="option"]:not([hidden])')];
let active = null;
function setActive(o) {
  list.querySelectorAll('.is-active').forEach((x) => x.classList.remove('is-active'));
  active = o;
  if (!o) return search.removeAttribute('aria-activedescendant');
  o.classList.add('is-active');
  search.setAttribute('aria-activedescendant', o.id);
  o.scrollIntoView({ block: 'nearest' });
}
function filter() {
  const q = search.value.trim().toLowerCase();
  list.querySelectorAll('[role="option"]').forEach((o) => {
    const p = byId(o.dataset.id);
    o.hidden = q && !`${p.number}. ${p.title}`.toLowerCase().includes(q) && String(p.number) !== q;
  });
  list.querySelectorAll('[role="group"]').forEach((g) => (g.hidden = !g.querySelector('[role="option"]:not([hidden])')));
  const v = visible();
  none.hidden = v.length > 0;
  setActive(v.includes(active) ? active : v[0] || null);
}
function setPop(show, focusBtn) {
  pop.hidden = !show;
  pickBtn.setAttribute('aria-expanded', String(show));
  if (show) {
    search.value = '';
    filter();
    setActive(selected ? $(`#v3-o-${selected.id}`) : visible()[0]);
    search.focus({ preventScroll: true });
  } else if (focusBtn) pickBtn.focus({ preventScroll: true });
}
pickBtn.addEventListener('click', () => setPop(pop.hidden));
search.addEventListener('input', filter);
search.addEventListener('keydown', (e) => {
  const v = visible();
  const i = v.indexOf(active);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    setActive(v[(i + (e.key === 'ArrowDown' ? 1 : -1) + v.length) % v.length]);
  } else if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault();
    setActive(e.key === 'Home' ? v[0] : v.at(-1));
  } else if (e.key === 'Enter' && active) {
    e.preventDefault();
    choose(byId(active.dataset.id), true);
    setPop(false, true);
  } else if (e.key === 'Escape') {
    e.stopPropagation();
    setPop(false, true);
  } else if (e.key === 'Tab') setPop(false);
});
list.addEventListener('mousemove', (e) => {
  const o = e.target.closest('[role="option"]');
  if (o && o !== active) setActive(o);
});
list.addEventListener('click', (e) => {
  const o = e.target.closest('[role="option"]');
  if (!o) return;
  choose(byId(o.dataset.id), true);
  setPop(false, true);
});
document.addEventListener('pointerdown', (e) => {
  if (!pop.hidden && !e.target.closest('.v3-pick')) setPop(false);
});

/* Карточка детали и быстрый выбор */
v3.querySelector('.v3-quick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-part]');
  if (b) choose(byId(b.dataset.part), true);
});
card.querySelector('.v3-card__look').addEventListener('click', () => look(selected));
card.querySelectorAll('[data-step]').forEach((b) =>
  b.addEventListener('click', () => {
    const sorted = [...parts].sort((a, c) => a.number - c.number);
    const i = selected ? sorted.indexOf(selected) : -1;
    const n = (i + +b.dataset.step + sorted.length) % sorted.length;
    choose(sorted[i < 0 && +b.dataset.step < 0 ? sorted.length - 1 : n], true);
  }),
);
v3.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && selected && pop.hidden && !document.fullscreenElement) choose(null);
});

/* Управление моделью */
const zoomBy = (k) => {
  const o = model.getCameraOrbit();
  model.cameraOrbit = `${o.theta}rad ${o.phi}rad ${Math.max(0.28, Math.min(2.4, o.radius * k))}m`;
};
v3.querySelector('.v3__ctrl').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-v3]');
  if (!b || !customElements.get('model-viewer')) return;
  const act = b.dataset.v3;
  if (act === "in") zoomBy(0.82);
  if (act === "out") zoomBy(1 / 0.82);
  if (act === 'reset') {
    stopRotate();
    model.resetTurntableRotation();
    model.cameraOrbit = homeOrbit();
    model.cameraTarget = HOME.target;
    await model.updateComplete;
    model.jumpCameraToGoal();
  }
  if (act === 'rotate') {
    model.autoRotate = !model.autoRotate;
    b.setAttribute('aria-pressed', String(model.autoRotate));
  }
  if (act === 'labels') {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Скрыть подписи' : 'Показать подписи');
    b.title = b.getAttribute('aria-label');
    stage.classList.toggle('no-labels', !on);
  }
  if (act === 'full') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await v3.requestFullscreen();
    } catch { /* полный экран недоступен — остальное управление работает */ }
  }
});
if (!document.fullscreenEnabled) $('[data-v3="full"]').hidden = true;
document.addEventListener('fullscreenchange', () => {
  const b = $('[data-v3="full"]');
  const on = document.fullscreenElement === v3;
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? 'Выйти из полного экрана' : 'Полный экран');
  b.title = b.getAttribute('aria-label');
});
reduce.addEventListener('change', (e) => e.matches && stopRotate());
document.addEventListener('visibilitychange', () => document.hidden && stopRotate());
