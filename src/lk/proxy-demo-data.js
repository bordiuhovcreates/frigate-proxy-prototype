import data from '../data.json';

// Общие вымышленные выдачи для «Моих прокси» и поиска связанных заказов.
// При подключении API обе страницы должны использовать одну серверную связь order → proxies.
export const DEMO_PROXY_TIME = new Date('2026-12-03T21:00');
const DAY = 864e5;
const TYPES = Object.fromEntries(data.types.map(t => [t.id, t]));
const CITIES = [['Москва', 'Билайн'], ['Санкт-Петербург', 'МТС'], ['Казань', 'МегаФон'], ['Екатеринбург', 'Tele2']];
const COMMENTS = ['Авито, основной', '', '', 'Парсинг цен', '', 'Аккаунт 12'];
const ORDER_TYPES = ['private', 'ipv4', 'elite', 'ipv4', 'shared'];
const ORDER_DAYS = [1, 3, 6, 12, 19, 26];

export function buildDemoProxies() {
  const list = [];
  for (let o = 0; o < 12; o += 1) {
    const type = ORDER_TYPES[o % 5];
    const count = [4, 6, 3, 10, 5, 2][o % 6];
    for (let k = 0; k < count; k += 1) {
      const i = list.length;
      const id = 1400127 - i;
      const mobile = TYPES[type].kind === 'mobile';
      const until = new Date(+DEMO_PROXY_TIME + (ORDER_DAYS[o % 6] + Math.floor(o / 6)) * DAY + (o * 37 + 51) * 6e4);
      list.push({
        id, type, mobile, order: 500707 - o,
        geo: mobile ? CITIES[o % 4].join(', ') : 'Россия',
        host: mobile ? `proxy-${id}.example.com` : `192.0.2.${10 + i}`,
        ip: mobile ? `203.0.113.${10 + i}` : `192.0.2.${10 + i}`,
        port: 30065 + i, login: `user${id % 10000}`, pass: `demo${id % 9973}`,
        until, rentalDays: ORDER_DAYS[o % 6] + Math.floor(o / 6), auto: o % 3 === 2 ? 30 : 0,
        interval: 0, print: 'Android', allow: [], comment: COMMENTS[i % 6],
        status: '', bytes: Array.from({ length: 30 }, (_, d) => Math.round(((d * 53 + i * 31) % 97) * (d % 7 > 4 ? 2 : 5))),
      });
    }
  }
  return list.sort((a, b) => a.until - b.until || b.id - a.id);
}
