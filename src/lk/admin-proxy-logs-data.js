/* Справочник перенесён со скриншотов. Значения — подписи интерфейса старой админки. */
export const PROXY_CODES = [
  [0, 'OK', 'Успешные'], [1, 'ACL: запрещено', 'Доступ и лимиты'], [3, 'ACL: нет правила', 'Доступ и лимиты'],
  [4, 'Нет имени пользователя', 'Доступ и лимиты'], [10, 'Лимит трафика', 'Доступ и лимиты'],
  [12, 'bind() — нет интерфейса', 'Сеть и соединение'], [13, 'connect() — сбой подключения', 'Сеть и соединение'],
  [92, 'Таймаут соединения', 'Сеть и соединение'], [94, 'Соединение разорвано', 'Сеть и соединение'],
  [95, 'Клиент «грязно» закрыл соединение', 'Сеть и соединение'], [96, 'Сервер «грязно» закрыл соединение', 'Сеть и соединение'],
  [97, 'Оба «грязно» закрыли соединение', 'Сеть и соединение'], [100, 'Нет интернета на модеме', 'Сеть и соединение'],
  [401, 'SOCKS5: общая ошибка', 'SOCKS5'], [412, 'SOCKS5: обрыв при ротации', 'SOCKS5'],
  [421, 'SOCKS5: неизвестный запрос', 'SOCKS5'], [518, 'HTTP proxy: ошибка', 'HTTP proxy'], [522, 'HTTP proxy: таймаут', 'HTTP proxy'],
].map(([code, label, group]) => ({ code, label, group }));

export const PROXY_LOG_DAY = Date.UTC(2026, 11, 5);
const DOMAIN_POOL = ['api.example.com', 'shop.example.com', 'video.example.net', 'cdn.example.org', 'docs.example.com'];
const CODE_POOL = [0, 0, 0, 13, 0, 92, 0, 3, 4, 10, 0, 1, 100, 95, 96, 97, 94, 12, 401, 412, 421, 518, 522];

export function createProxyLogs(servers, clients) {
  const people = clients.filter((c) => c.email).slice(0, 30);
  if (!servers.length || !people.length) return [];
  return Array.from({ length: 420 }, (_, i) => {
    const client = people[i % people.length], server = servers[i % servers.length];
    const code = CODE_POOL[(i * 7) % CODE_POOL.length];
    return {
      id: i + 1, t: PROXY_LOG_DAY + 12 * 3600000 - i * 23 * 60000 - (i % 11) * 31000,
      serverId: server.id, serverName: server.name, clientId: client.id, email: client.email,
      username: `demo_${i % people.length + 1}`, clientIp: `192.0.2.${i % 240 + 1}`,
      proxyIp: `198.51.100.${(i * 7) % 240 + 1}`, proxyPort: 10000 + i % 200,
      domain: DOMAIN_POOL[(i * 3) % DOMAIN_POOL.length], targetPort: i % 9 ? 443 : 80,
      protocol: i % 3 ? 'SOCKS5' : 'HTTP', code, format: `FP${i % 3 + 1}`,
      duration: code ? 300 + i % 90 * 100 : 120 + i % 180 * 31,
      received: code ? 0 : 2048 + i % 128 * 15360, sent: 1024 + i % 64 * 512,
    };
  });
}

// Принимаем как сам домен, так и ссылку. Поддомены включаются в поиск.
export function proxyLogDomain(value) {
  const text = value.trim().replace(/^\*?\./, '');
  if (!text) return '';
  if (/\s/.test(text)) throw new Error('Укажите домен без пробелов, например example.com');
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) throw new Error();
    return url.hostname.toLowerCase().replace(/\.$/, '');
  } catch { throw new Error('Укажите домен или HTTP(S)-ссылку, например example.com'); }
}

export function filterProxyLogs(logs, filter) {
  const q = filter.q.trim().toLowerCase();
  return logs.filter((log) => log.t >= filter.from && log.t < filter.to + 86400000
    && (filter.serverId === null || log.serverId === filter.serverId)
    && (filter.code === null || log.code === filter.code)
    && (!filter.onlyErrors || log.code !== 0)
    && (!q || [log.email, log.username, log.clientIp, log.proxyIp, `${log.proxyIp}:${log.proxyPort}`].some((v) => v.toLowerCase().includes(q)))
    && (!filter.domain || log.domain === filter.domain || log.domain.endsWith(`.${filter.domain}`)));
}
