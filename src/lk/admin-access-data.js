// Модули, роли и исходные отметки из скриншотов старой админки.
// Это модель интерфейса. Проверять реальные права должен сервер, не localStorage.
export const ACCESS_KEY = 'frigate-admin-access-v1';
export const ACCESS_ROLES = [
  { id: 'client', name: 'Клиент' },
  { id: 'moderator', name: 'Модератор' },
  { id: 'admin', name: 'Администратор' },
  { id: 'developer', name: 'Разработчик' },
  { id: 'stats', name: 'Только статистика' },
];
// a — администратор, d — разработчик, s — только статистика.
export const ACCESS_MODULES = [
  ['servers', 'Сервера', 'ad'],
  ['clients', 'Клиенты', 'ad'],
  ['mobile_orders', 'Заказы (моб)', 'ad'],
  ['orders', 'Заказы', 'ad'],
  ['deposits', 'Депозиты', 'd'],
  ['partner', 'Заявки на вывод средств', 'd'],
  ['pstats', 'Статистика по партнёрам', 'ad'],
  ['stat', 'Статистика', 'ds'],
  ['analytics', 'Аналитика', 'ad'],
  ['logger2', 'Логгер 2', 'ad'],
  ['logger', 'Логгер', 'ad'],
  ['main_news', 'Важные новости', 'd'],
  ['pages', 'Страницы сайта', 'd'],
  ['content', 'Контент', 'd'],
  ['menu_top', 'Меню в шапке', 'd'],
  ['blacklist', 'Черный список', ''],
  ['proxy_stat', 'Наличие прокси', 'ad'],
  ['menu', 'Другие меню', 'd'],
  ['types', 'Типы прокси', 'ad'],
  ['slider', 'Слайдер', ''],
  ['payment_systems', 'Платежные системы', 'd'],
  ['proxy_checker', 'Прокси чекер', 'ad'],
  ['webmoney', 'Настройка WebMoney', ''],
  ['yandex_money', 'Настройка Яндекс.Деньги', ''],
  ['qiwi', 'Настройка Qiwi', ''],
  ['currencies', 'Курсы валют', 'd'],
  ['coupons', 'Купоны', 'ad'],
  ['backup.php', 'Скачать бэкап', ''],
  ['faq', 'FAQ', 'd'],
  ['min_faq', 'FAQ для страниц', 'd'],
  ['periods', 'Периоды аренды', 'd'],
  ['counters', 'Счетчики', ''],
  ['additional_settings', 'Дополнительные настройки', ''],
  ['access', 'Доступ к настройкам', 'd'],
  ['operators', 'Операторы', 'ad'],
  ['countries', 'Страны', 'd'],
  ['locations', 'Локации', 'ad'],
  ['zabbix_notifications', 'Zabbix уведомления', 'd'],
  ['log_analyzer', 'Логи 3proxy', 'd'],
  ['licenses', 'Лицензии', 'ad'],
  ['service_ips', 'Служебные IP', 'd'],
].map(([id, name, defaults]) => ({ id, name, defaults }));

export const seedAccess = () => Object.fromEntries(ACCESS_MODULES.map((m) => [m.id,
  Object.fromEntries(ACCESS_ROLES.map((r) => [r.id, m.defaults.includes({ admin: 'a', developer: 'd', stats: 's' }[r.id] || '!')]))]));
export const readAccess = (storage) => {
  const defaults = seedAccess();
  try {
    const data = JSON.parse(storage.getItem(ACCESS_KEY));
    if (!data || typeof data !== 'object' || Array.isArray(data)) return defaults;
    for (const m of ACCESS_MODULES) for (const r of ACCESS_ROLES) {
      if (typeof data[m.id]?.[r.id] === 'boolean') defaults[m.id][r.id] = data[m.id][r.id];
    }
  } catch { /* Пустое/повреждённое хранилище: исходная матрица. */ }
  return defaults;
};
export const accessChanges = (saved, draft) => ACCESS_MODULES.flatMap((m) => ACCESS_ROLES
  .filter((r) => saved[m.id][r.id] !== draft[m.id][r.id])
  .map((r) => ({ module: m.id, role: r.id, allowed: draft[m.id][r.id] })));
