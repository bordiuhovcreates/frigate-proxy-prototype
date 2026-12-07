/* Блог: список (темы, поиск, «Показать ещё») и статья (оглавление, прогресс, копирование кода) */
import './page.js';
import { icon } from './icons.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const grid = $('#bl-grid');
if (grid) {
  const STEP = 9;
  const items = [...grid.children];
  const buttons = $$('[data-topic]');
  let topic = '';
  let shown = STEP;
  const render = () => {
    const words = $('#bl-q').value.toLowerCase().replace(/ё/g, 'е').split(/\s+/).filter(Boolean);
    const found = items.filter((li) => (!topic || li.dataset.t === topic) && words.every((w) => li.dataset.s.includes(w)));
    items.forEach((li) => (li.hidden = true));
    found.slice(0, shown).forEach((li) => (li.hidden = false));
    $('#bl-top').hidden = !!(topic || words.length);
    $('#bl-empty').hidden = found.length > 0;
    $('#bl-more').hidden = shown >= found.length;
    return found;
  };
  const pick = (t) => {
    topic = t;
    shown = STEP;
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.topic === t));
    render();
  };
  buttons.forEach((b) => b.addEventListener('click', () => pick(b.dataset.topic)));
  $('#bl-q').addEventListener('input', () => ((shown = STEP), render()));
  $('#bl-more').addEventListener('click', () => {
    const first = shown;
    shown += STEP;
    $('a', render()[first])?.focus({ preventScroll: true });
  });
  const hash = decodeURIComponent(location.hash.slice(1));
  pick(buttons.some((b) => b.dataset.topic === hash) ? hash : '');
}

const content = $('#bl-content');
if (content) {
  const toc = $('#bl-toc');
  const mq = matchMedia('(max-width: 767px)');
  const sync = () => toc && (toc.open = !mq.matches);
  sync();
  mq.addEventListener('change', sync);
  toc?.addEventListener('click', (e) => {
    if (e.target.closest('summary') && !mq.matches) e.preventDefault();
    if (e.target.closest('a') && mq.matches) toc.open = false;
  });

  const links = toc ? $$('a', toc) : [];
  const heads = links.map((a) => document.getElementById(a.hash.slice(1)));
  const onScroll = () => {
    const r = content.getBoundingClientRect();
    $('#bl-bar').style.scale = `${Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))} 1`;
    let now = 0;
    heads.forEach((h, i) => h.getBoundingClientRect().top < innerHeight * 0.3 && (now = i));
    links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  $$('pre', content).forEach((pre) => {
    const box = document.createElement('div');
    box.className = 'bl-code';
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `${icon('copy')}<span>Копировать</span>`;
    pre.replaceWith(box);
    box.append(b, pre);
    pre.tabIndex = 0;
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent);
        b.innerHTML = `${icon('checkCircle')}<span>Скопировано</span>`;
      } catch {
        b.innerHTML = `${icon('exclamation')}<span>Не вышло</span>`;
      }
      setTimeout(() => (b.innerHTML = `${icon('copy')}<span>Копировать</span>`), 2000);
    });
  });
}
