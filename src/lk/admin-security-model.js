// Поведение статического прототипа, НЕ проверка подлинности TOTP или пароля.
// Сервер должен проверять секрет, одноразовость, сессии и права. Секреты/пароли не сохраняем.
export const ADMIN_MAX_MS = 24 * 3600e3;
export const ADMIN_IDLE_MS = 2 * 3600e3;
const SESSION_KEY = 'frigate-admin';
const META_KEY = 'frigate-admin-security-v1';
export function createAdminSecurity({ storage, now = Date.now, random = (bytes) => crypto.getRandomValues(bytes) } = {}) {
  let session = null, left = 10, generated = null, setup = null;
  const appUsed = new Set(), backupUsed = new Set();
  try { const n = JSON.parse(storage?.getItem(META_KEY))?.remaining; if (Number.isInteger(n) && n >= 0 && n <= 10) left = n; } catch { /* исходное число */ }
  const read = () => {
    try { const s = JSON.parse(storage?.getItem(SESSION_KEY)); if (s && Number.isFinite(s.since) && Number.isFinite(s.seen)) return s; } catch { /* память */ }
    return session;
  };
  const write = (value) => { session = value; try { storage?.setItem(SESSION_KEY, JSON.stringify(value)); } catch { /* до перезагрузки */ } };
  const metadata = () => { try { storage?.setItem(META_KEY, JSON.stringify({ remaining: left })); } catch { /* до перезагрузки */ } };
  const normalized = (value) => String(value ?? '').replace(/[\s-]/g, '').toUpperCase();
  const randomText = (length, alphabet) => [...random(new Uint8Array(length))].map((b) => alphabet[b % alphabet.length]).join('');
  const api = {
    remaining: () => left,
    alive: () => { const s = read(), t = now(); return !!s && s.since <= t && s.seen <= t && t - s.since < ADMIN_MAX_MS && t - s.seen < ADMIN_IDLE_MS; },
    touch: () => { if (api.alive()) write({ ...read(), seen: now() }); },
    confirm: (method, raw) => {
      const value = normalized(raw);
      if (!value) return { error: 'Введите код.' };
      if (method === 'app') {
        if (!/^\d{6}$/.test(value)) return { error: 'Код из приложения — 6 цифр.' };
        if (appUsed.has(value)) return { error: 'Этот код уже использован. Дождитесь следующего кода приложения.' };
        appUsed.add(value);
      } else if (method === 'backup') {
        if (!/^[A-Z0-9]{6,32}$/.test(value)) return { error: 'Проверьте резервный код и введите его полностью.' };
        if (!left) return { error: 'Резервные коды закончились. Используйте приложение.' };
        if (backupUsed.has(value)) return { error: 'Этот резервный код уже использован.' };
        if (generated && !generated.has(value)) return { error: 'Резервный код не найден. Используйте код из нового набора.' };
        backupUsed.add(value); generated?.delete(value); left--; metadata();
      } else return { error: 'Выберите способ подтверждения.' };
      write({ since: now(), seen: now() }); return { ok: true };
    },
    issueCodes: () => {
      const codes = new Set();
      while (codes.size < 10) codes.add(randomText(12, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'));
      generated = codes; backupUsed.clear(); left = 10; metadata();
      return [...codes].map((c) => c.match(/.{4}/g).join('-'));
    },
    beginSetup: () => { setup = randomText(32, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'); return setup; },
    cancelSetup: () => { setup = null; },
    finishSetup: (code) => {
      if (!setup) return { error: 'Начните настройку нового аутентификатора заново.' };
      const result = api.confirm('app', code); if (!result.ok) return result;
      setup = null; return { ok: true, codes: api.issueCodes() };
    },
    exit: () => { session = null; setup = null; try { storage?.removeItem(SESSION_KEY); } catch { /* память */ } },
  };
  return api;
}
const browserStorage = () => { try { return globalThis.localStorage; } catch { return undefined; } };
export const adminSecurity = createAdminSecurity({ storage: browserStorage() });
