// Формат и результаты чекера. Доступность/географию возвращает сервер,
// локальная валидация не выдаётся за проверку соединения.
export const MAX_PROXIES = 500;
export const CHECK_STATES = {
  unverified: 'Не проверен', queued: 'В очереди', checking: 'Проверяется',
  working: 'Работает', failed: 'Не работает', invalid: 'Ошибка формата', cancelled: 'Остановлен',
};

export function parseProxy(raw, line = 1) {
  const entry = { id: line, line, raw: raw.trim(), status: 'invalid', display: `Строка ${line}`, error: '' };
  const fail = (error) => ({ ...entry, error });
  if (!entry.raw || entry.raw.length > 4096 || /[\s\u0000-\u001f\u007f]/.test(entry.raw)) return fail('Уберите пробелы и проверьте длину записи.');
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(entry.raw)) return fail('Укажите прокси без http:// или socks5://.');
  const at = entry.raw.lastIndexOf('@');
  let login = '', password = '', address = entry.raw;
  if (at >= 0) {
    const auth = entry.raw.slice(0, at);
    const colon = auth.indexOf(':');
    if (colon <= 0 || colon === auth.length - 1) return fail('Укажите логин и пароль: login:pass@ip:port.');
    login = auth.slice(0, colon);
    password = auth.slice(colon + 1);
    address = entry.raw.slice(at + 1);
  }
  const match = address.match(/^(\[[0-9a-f:.]+\]|[^:@/?#\\]+):(\d{1,5})$/i);
  if (!match) return fail('Укажите адрес и порт: ip:port или login:pass@ip:port.');
  let host = match[1].toLowerCase();
  const port = Number(match[2]);
  if (port < 1 || port > 65535) return fail('Порт должен быть числом от 1 до 65535.');
  if (host.startsWith('[')) {
    try { host = new URL(`http://${host}:${port}`).hostname; }
    catch { return fail('Проверьте IPv6-адрес. Формат: [2001:db8::1]:1080.'); }
  } else if (/^[\d.]+$/.test(host)) {
    const parts = host.split('.');
    if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return fail('Проверьте IPv4-адрес. Например: 192.0.2.10.');
    host = parts.map(Number).join('.');
  } else {
    host = host.replace(/\.$/, '');
    if (host.length > 253 || !host.split('.').every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))) return fail('Проверьте доменное имя прокси.');
  }
  return { ...entry, status: 'unverified', host, port, login, password,
    display: `${login ? `${login}:••••@` : ''}${host}:${port}`,
    key: JSON.stringify([host, port, login, password]) };
}

export function parseProxyList(text) {
  const lines = text.split(/\r?\n/).map((raw, index) => ({ raw, line: index + 1 })).filter(({ raw }) => raw.trim());
  if (lines.length > MAX_PROXIES) return { items: [], duplicates: 0, error: `За один раз можно проверить до ${MAX_PROXIES} прокси. Сейчас в списке ${lines.length}.` };
  const keys = new Set();
  let duplicates = 0;
  const items = [];
  for (const { raw, line } of lines) {
    const item = parseProxy(raw, line);
    if (item.key && keys.has(item.key)) { duplicates++; continue; }
    if (item.key) keys.add(item.key);
    items.push({ ...item, number: items.length + 1 });
  }
  return { items, duplicates, error: lines.length ? '' : 'Добавьте хотя бы один прокси — по одному в строку.' };
}

const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });
export function checkerRows(rows, filter, sort) {
  const filtered = rows.filter((row) => filter === 'all' || (filter === 'unverified' ? ['unverified', 'queued', 'checking', 'cancelled'].includes(row.status) : row.status === filter));
  return [...filtered].sort((a, b) => {
    const value = (r) => sort.key === 'proxy' ? r.display : sort.key === 'status' ? CHECK_STATES[r.status] : r[sort.key];
    const av = value(a), bv = value(b);
    if (!av && bv) return 1;
    if (av && !bv) return -1;
    const cmp = sort.key === 'number' ? av - bv : collator.compare(av || '', bv || '');
    return cmp * sort.dir || a.number - b.number;
  });
}

export function checkerCSV(rows) {
  const cell = (value) => {
    let text = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const columns = ['№', 'Прокси', 'Город', 'Регион', 'Страна', 'Организация', 'IP', 'Статус'];
  return '\ufeff' + [columns, ...rows.map((r) => [r.number, r.display, r.city, r.region, r.country, r.organization, r.ip, CHECK_STATES[r.status]])].map((row) => row.map(cell).join(';')).join('\r\n');
}

// Контракт адаптера: checkProxy({ host, port, login, password }, { signal })
// -> { ok: boolean, city?, region?, country?, organization?, ip? }.
export async function runProxyChecks(rows, checkProxy, { signal, onUpdate, timeout = 15000 } = {}) {
  const pending = rows.filter((row) => row.status !== 'invalid');
  pending.forEach((row) => { row.status = 'queued'; });
  let cursor = 0;
  const worker = async () => {
    while (cursor < pending.length && !signal?.aborted) {
      const row = pending[cursor++];
      row.status = 'checking';
      onUpdate?.();
      const controller = new AbortController();
      const abort = () => controller.abort();
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) controller.abort();
      const timer = setTimeout(() => controller.abort(), timeout);
      try {
        if (controller.signal.aborted) throw new Error('aborted');
        const request = checkProxy({ host: row.host, port: row.port, login: row.login, password: row.password }, { signal: controller.signal });
        const result = await Promise.race([request, new Promise((_, reject) => {
          if (controller.signal.aborted) reject(new Error('aborted'));
          else controller.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
        })]);
        if (signal?.aborted) { row.status = 'cancelled'; continue; }
        if (typeof result?.ok !== 'boolean') throw new Error('Invalid checker response');
        for (const key of ['city', 'region', 'country', 'organization', 'ip']) row[key] = typeof result[key] === 'string' ? result[key].slice(0, 180) : '';
        row.status = result.ok ? 'working' : 'failed';
        row.error = result.ok ? '' : 'Соединение с прокси не установлено.';
      } catch {
        row.status = signal?.aborted ? 'cancelled' : 'unverified';
        row.error = signal?.aborted ? 'Проверка остановлена.' : 'Не удалось получить результат проверки. Повторите позже.';
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        onUpdate?.();
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, pending.length) }, worker));
  if (signal?.aborted) pending.filter((row) => ['queued', 'checking'].includes(row.status)).forEach((row) => { row.status = 'cancelled'; });
}
