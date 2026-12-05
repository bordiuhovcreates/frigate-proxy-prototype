/* ---------- Наличие прокси: разделы и их подтипы, сколько IP свободно, в продаже и всего ----------
   [ID типа для ссылки, название, скрыт, подтипы [название, доступно, в продаже, всего, скрыт]]. Числа вымышленные */
const DATA = [
  [1, 'Серверные IPv4 для всех сайтов', 0, [['Приватные для всех сайтов', 120, 1240, 1380], ['Элитные IPv4 · POF Windows', 60, 80, 140], ['Для Авито', 930, 430, 1380]]],
  [2, 'Серверные IPv4 для социальных сетей', 0, [['ВКонтакте', 1260, 95, 1380], ['Одноклассники', 1355, 0, 1380, 1], ['Telegram', 1355, 0, 1380, 1]]],
  [3, 'Серверные IPv4 для других сайтов', 1, [['Другие сайты', 1355, 0, 1380, 1]]],
  [52, 'Мобильные приватные прокси', 0, [['Полуприват ВКонтакте', 150, 360, 510, 1], ['Приват', 150, 360, 510], ['Авито', 150, 360, 510]]],
  [74, 'Мобильные элитные прокси', 0, [['Элитные', 0, 350, 350], ['Элитные + платёжки', 0, 350, 350, 1], ['Авито', 0, 350, 350]]],
  [76, 'Мобильные шаред прокси', 0, [['Шаред', 1, 1, 2]]],
  [93, 'Лицензия ProxyFarm', 0, [], [120, 1250, 1390]],
];
const LOW = 100; // меньше стольких свободных IP — строка красная
const num = (n) => new Intl.NumberFormat('ru-RU').format(n);
const FILTERS = [
  ['all', 'Все', () => true],
  ['low', 'Заканчиваются', (r) => !r.hidden && r.n[0] < LOW],
  ['hidden', 'Скрытые', (r) => r.hidden],
];
const GROUPS = DATA.map(([id, name, hidden, kids, own]) => ({ id, name, hidden: !!hidden, n: own, kids: kids.map(([t, a, s, all, h]) => ({ name: t, hidden: !!h, n: [a, s, all] })) }));
const LEAVES = GROUPS.flatMap((g) => (g.n ? [g] : g.kids));
let filter = 'all';

export function mountStock(root) {
  root.innerHTML = `<div class="st-bar"><div class="st-chips" role="group" aria-label="Фильтр наличия" data-filters></div><a class="btn btn--primary st-add" href="#types/new">+ Добавить тип</a></div>
    <section class="lk-card st-card" aria-label="Наличие прокси">
      <table class="st-table"><thead><tr><th scope="col">Тип прокси</th><th scope="col">Доступно IP</th><th scope="col">В продаже</th><th scope="col">Всего IP</th><th scope="col">Статус</th></tr></thead><tbody data-rows></tbody></table>
      <div class="ba-empty" data-empty hidden><p>Таких типов нет</p></div>
    </section>`;
  const $ = (s) => root.querySelector(s);
  const row = (r, g, sub) => {
    const low = r.n && !r.hidden && r.n[0] < LOW;
    const cells = ['Доступно', 'В продаже', 'Всего'].map((t, i) => `<td class="st-n" data-label="${t}">${r.n ? num(r.n[i]) : ''}</td>`).join('');
    return `<tr class="${sub ? 'st-sub' : 'st-group'}${r.n ? '' : ' is-title'}${low ? ' is-low' : ''}${r.hidden ? ' is-hidden' : ''}"><th scope="row"><a href="#types/edit/${g.id}">${r.name}</a></th>${cells}<td class="st-state"><span>${r.hidden ? 'Скрыт' : 'Активен'}</span></td></tr>`;
  };
  function render() {
    const test = FILTERS.find((f) => f[0] === filter)[2];
    $('[data-filters]').innerHTML = FILTERS.map(([id, t, f]) => `<button type="button" class="ba-chip" data-id="${id}" aria-pressed="${filter === id}">${t}<b>${LEAVES.filter(f).length}</b></button>`).join('');
    const html = GROUPS.map((g) => {
      if (g.n) return test(g) ? row(g, g) : '';
      const kids = g.kids.filter(test);
      return kids.length ? row(g, g) + kids.map((k) => row(k, g, true)).join('') : '';
    }).join('');
    $('[data-rows]').innerHTML = html;
    $('.st-table').hidden = !html;
    $('[data-empty]').hidden = !!html;
    fit();
  }
  // ПК: строки делят высоту окна поровну, чтобы список помещался без прокрутки
  function fit() {
    const t = $('.st-table');
    t.style.removeProperty('--st-h');
    if (root.hidden || t.hidden || !matchMedia('(min-width: 768px)').matches) return;
    const k = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    const body = t.tBodies[0];
    const top = body.getBoundingClientRect().top + scrollY;
    const h = (innerHeight - top - 52 * k) / body.rows.length;
    t.style.setProperty('--st-h', `${Math.floor(Math.max(24 * k, Math.min(48 * k, h)) * 10) / 10}px`);
  }
  addEventListener('resize', fit);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (b) {
      filter = b.dataset.id;
      render();
    }
  });
  return render;
}
