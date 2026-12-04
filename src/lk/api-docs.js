/* Документация API: тексты и примеры со страницы frigate-proxy.ru/ru/api (2026-12-04).
   Адрес, логин и пароль прокси в примерах — учебные. Блоки: req — запрос, rows — таблица, json — ответ, note — текст */
export const HOST = 'https://frigate-proxy.ru/';
const req = (path, label = '', body = '') => ({ t: 'req', method: body ? 'POST' : 'GET', path: `ru/api/${path}`, label, body });
const rows = (title, list) => ({ t: 'rows', title, list });
const params = (...list) => rows('Параметры', list);
const fields = (...list) => rows('Поля ответа', list);
const json = (title, ...list) => ({ t: 'json', title, list });
const ok = (text) => json('Пример ответа', text);
const errors = (...list) => json('Ошибки', ...list);
const note = (html) => ({ t: 'note', html });
const KEY = 'api_key={api_key}';
const link = (href, t) => `<a class="nt-link" href="${href}" target="_blank" rel="noopener">${t}</a>`;

export const DOCS = [
  { group: 'Начало', id: 'overview', title: 'Обзор', items: [
    { t: 'req', method: '', path: `{lang}/api/{method}?${KEY}&{params}`, label: 'Адрес для всех запросов', body: '' },
    params(['lang', 'Язык ответа: ru или en'], ['api_key', 'Секретный ключ со вкладки «Доступ»'], ['method', 'Название метода из документации'], ['params', 'Дополнительные параметры, зависят от метода']),
    note('Все расходы списываются с баланса личного кабинета.'),
    note(`Спецификация всех методов: ${link('https://frigate-proxy.ru/docs/openapi.yaml', 'OpenAPI 3.0 (swagger)')}. Её можно открыть в Swagger UI или Postman либо сгенерировать по ней клиент.`),
  ] },
  { id: 'balance', title: 'Баланс', head: 'Запрос баланса', items: [
    req(`balance?${KEY}`),
    fields(['balance', 'Текущий баланс в рублях']),
    ok('{"code":0,"balance":"1500.00"}'),
  ] },
  { group: 'Справочники', id: 'types', title: 'Категории прокси', items: [
    req(`types?${KEY}`),
    ok('{"code":0,"types":[{"id":"61","name":"Приват для всех сайтов"}]}'),
  ] },
  { id: 'prices', title: 'Цены', head: 'Цены на прокси', items: [req(`prices?${KEY}`)] },
  { id: 'geo', title: 'Страны, операторы, города', items: [
    req(`countries?${KEY}`, 'Страны'), req(`operators?${KEY}`, 'Операторы'), req(`cities?${KEY}`, 'Города'),
  ] },
  { id: 'periods', title: 'Периоды аренды', items: [
    req(`periods?${KEY}`, 'Все периоды'), req(`periods_for_types?${KEY}&type={type}`, 'Периоды для категории'),
    fields(['id', 'ID периода, нужен в методе buy'], ['period', 'SQL-интервал периода']),
    ok('{"code":0,"periods":[{"id":"5","name_ru":"1 день","name_en":"1 day","period":"1 DAY"},{"id":"1","name_ru":"5 дней","name_en":"5 day","period":"5 DAY"},{"id":"3","name_ru":"10 дней","name_en":"10 day","period":"10 DAY"},{"id":"2","name_ru":"20 дней","name_en":"20 day","period":"20 DAY"},{"id":"4","name_ru":"30 дней","name_en":"30 day","period":"30 DAY"}]}'),
  ] },
  { id: 'available', title: 'Доступные прокси', head: 'Доступные мобильные прокси', items: [
    req(`available_mobile_proxy?${KEY}&type={type}`, 'По категории'), req(`all_available_mobile_proxy?${KEY}`, 'По всем категориям'),
    fields(['type', 'ID категории, например 61 — приват для всех сайтов'], ['operator', 'ID оператора'], ['city', 'ID города'], ['country', 'ID страны'], ['num', 'Количество на момент проверки']),
    note('Для собственных индивидуальных и элитных прокси учитываются текущие аренды. Последняя доступная единица показывается, если её можно заказать. Проверка наличия не резервирует прокси.'),
    ok('{"code":0,"type":61,"available":[{"operator":"2","city":"37","country":"1","num":"2"}]}'),
  ] },
  { group: 'Заказ', id: 'buy', title: 'Оформление заказа', items: [
    req(`buy?${KEY}&site={type}&country={country}&operator={operator}&city={city}&qty={qty}&period={period}`),
    params(['site', 'ID категории прокси (для какого сайта)'], ['country', 'ID страны прокси'], ['operator', 'ID оператора'], ['city', 'Для собственных мобильных прокси необязателен и не ограничивает подбор, для внешнего поставщика обязателен'], ['qty', 'Количество прокси'], ['period', 'ID периода аренды']),
    note('Собственные мобильные прокси подбираются по тарифу, стране и оператору. Город может отличаться, в одном заказе может быть несколько городов. Фактический город каждой позиции возвращают proxy и proxys. Наличие повторно проверяется при оплате, при нехватке ресурсов списания не будет.'),
    ok('{"code":0,"order_id":146073,"cost_total":1200}'),
    errors('{"code":1,"message":"Site not found"}', '{"code":1,"message":"Период не найден"}'),
  ] },
  { id: 'coupon', title: 'Применение купона', items: [
    req(`coupon?${KEY}&order_id={order_id}&coupon={coupon}`),
    ok('{"code":0,"order_id":534324,"cost_total":"180"}'),
  ] },
  { id: 'pay', title: 'Оплата заказа', items: [
    req(`pay?${KEY}&order_id={order_id}&coupon={coupon}`),
    params(['order_id', 'ID заказа, полученный при оформлении'], ['coupon', 'Купон на скидку, необязательно']),
    ok('{"code":0,"msg":"Заказ успешно оплачен."}'),
    errors('{"code":1,"message":"Недостаточно средств на балансе"}', '{"code":1,"message":"Order not found"}', '{"code":1,"message":"Coupon not found"}'),
  ] },
  { id: 'order', title: 'Прокси из заказа', items: [
    req(`order?${KEY}&id={order_id}`),
    fields(['id', 'ID прокси, нужен в методе proxy'], ['valid_till', 'Дата и время окончания действия прокси']),
    ok('{"code":0,"order_id":140074,"proxies":[{"id":"440664","valid_till":"2021-03-09 23:58:36"}]}'),
  ] },
  { group: 'Управление прокси', id: 'proxy', title: 'Информация о прокси', items: [
    req(`proxy?${KEY}&ids[]={id}&ids[]={id}`),
    fields(['ip', 'IP-адрес прокси'], ['http_port', 'HTTP порт'], ['socks_port', 'SOCKS порт'], ['username', 'Логин'], ['password', 'Пароль'], ['valid_till', 'Срок действия'], ['ip_auth', 'IP-адреса для авторизации, если установлены'], ['auto_prolong', '1 — автопродление включено'], ['change_ip_link', 'Ссылка для смены IP, только на приватных каналах'], ['period_in_min', 'Время авторотации IP в минутах']),
    ok('{"code":0,"proxy":{"id":"440664","cat_id":"61","ip":"203.0.113.10","http_port":"44643","socks_port":"45216","valid_till":"2021-03-09 23:58:36","username":"user","password":"pass","operator_id":"4","city_id":"1","country_id":"1","ip_auth":"","auto_prolong":"0","comment":"","change_ip_link":"https://frigate-proxy.ru/en/change_ip/.../440664","period_in_min":"10"}}'),
  ] },
  { id: 'proxys', title: 'Все прокси кабинета', head: 'Все прокси личного кабинета', items: [
    req(`proxys?${KEY}`),
    note('Возвращает список всех активных прокси из личного кабинета.'),
  ] },
  { id: 'prolong', title: 'Продление', head: 'Продление прокси', items: [
    req(`prolong?ids[]={id}&ids[]={id}&period={period}&coupon={coupon}&${KEY}`),
    params(['ids[]', 'ID прокси для продления, можно несколько'], ['period', 'ID периода аренды'], ['coupon', 'Купон на скидку, необязательно']),
    note('Сумма заказа приходит в поле cost_tital: так оно называется исторически.'),
    note('После оформления продления оплатите заказ методом pay.'),
    ok('{"code":0,"order_id":536988,"cost_tital":5600}'),
    errors('{"code":1,"message":"Items not found"}'),
  ] },
  { id: 'ip_auth', title: 'Авторизация по IP', items: [
    req(`ip_auth?${KEY}&ids={id}&ip_auth={ip1,ip2,ip3}`, 'Установить'), req(`ip_auth?${KEY}&ids={id}`, 'Удалить'),
    params(['ids', 'ID прокси'], ['ip_auth', 'До 3 IP через запятую']),
  ] },
  { id: 'rotation', title: 'Смена ротации', head: 'Смена времени ротации IP', items: [
    req(`period_for_mobile_proxy?${KEY}&proxy_id={proxy_id}&period={period}`),
    params(['proxy_id', 'ID прокси'], ['period', 'Время ротации в минутах']),
  ] },
  { id: 'replace', title: 'Замена локации', head: 'Замена локации мобильного прокси', items: [
    req(`replace_options?${KEY}&proxy_id={proxy_id}`, 'Шаг 1. Варианты замены'),
    req('replace', 'Шаг 2. Выполнить замену', `${KEY}&proxy_id={proxy_id}&msi_id={msi_id}&server_id={server_id}&confirm_money={0|1}`),
    fields(['group', '0 — тот же сервер; 1 — другой сервер, порты сохранятся; 2 — порты сменятся, перекачайте прокси после замены'], ['money_move', 'Замена на локацию другого партнёра с перерасчётом. Доступна ключам с правом api_replace_money (выдаёт поддержка) и требует confirm_money=1'], ['allowed_for_this_key', 'Может ли текущий ключ выполнить этот вариант']),
    note('Хост, логин и пароль при замене не меняются. При rollout_warning=true замена уже выполнена: не повторяйте запрос, обратитесь в поддержку. При таймауте проверьте позицию методом proxys, прежде чем повторять.'),
    note('Денежная замена (money_move) переносит прокси в новый заказ: обновите сохранённый order_id на money.new_order_id из ответа. Обычная замена номер заказа не меняет.'),
    note(`Полная спецификация: ${link('https://frigate-proxy.ru/docs/openapi-replace.yaml', 'OpenAPI (swagger)')}`),
    json('Ответ на шаг 1', '{"code":0,"proxy_id":440664,"money_allowed":false,"options":[{"type":"modem","msi_id":33885,"server_id":102,"server_name":"srv1","operator":"МТС","city":"Новосибирск","group":1,"uptime":99.3,"avg_speed_mbit":7.9,"ip_check":true,"port_changes":false,"money_move":false,"allowed_for_this_key":true}]}'),
    json('Ответ на шаг 2', '{"code":0,"replaced":true,"proxy":{"id":440664,"host":"proxy-440664.frigate-proxy.com","http_port":40020,"socks_port":41569,"port_changed":false,"username":"user","password":"pass","city":"Новосибирск","operator":"МТС"},"money":null,"rollout_warning":false}'),
  ] },
];
