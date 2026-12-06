// Поведение статического прототипа, НЕ проверка подлинности TOTP или пароля.
// Сервер должен проверять секрет, одноразовость, сессии и права. Секреты/пароли не сохраняем.
export const ADMIN_MAX_MS = 24 * 3600e3;
export const ADMIN_IDLE_MS = 2 * 3600e3;
const SESSION_KEY = 'frigate-admin';
const META_KEY = 'frigate-admin-security-v1';
export function createAdminSecurity({ storage, now = Date.now, random = (bytes) => crypto.getRandomValues(bytes) } = {}) {
  let session = null, left = 10, generated = null, setup = null, enrollment = null, configured = false;
  const appUsed = new Set(), backupUsed = new Set();
  try {
    const meta = JSON.parse(storage?.getItem(META_KEY));
    if (Number.isInteger(meta?.remaining) && meta.remaining >= 0 && meta.remaining <= 10) left = meta.remaining;
    configured = meta?.configured === true;
  } catch { /* исходные значения */ }
  const read = () => {
    try { const s = JSON.parse(storage?.getItem(SESSION_KEY)); if (s && Number.isFinite(s.since) && Number.isFinite(s.seen)) return s; } catch { /* память */ }
    return session;
  };
  const write = (value) => { session = value; try { storage?.setItem(SESSION_KEY, JSON.stringify(value)); } catch { /* до перезагрузки */ } };
  const metadata = () => { try { storage?.setItem(META_KEY, JSON.stringify({ remaining: left, configured })); } catch { /* до перезагрузки */ } };
  const normalized = (value) => String(value ?? '').replace(/[\s-]/g, '').toUpperCase();
  const randomText = (length, alphabet) => [...random(new Uint8Array(length))].map((b) => alphabet[b % alphabet.length]).join('');
  const makeCodes = () => {
    const codes = new Set();
    while (codes.size < 10) codes.add(randomText(12, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'));
    return codes;
  };
  const formatCodes = (codes) => [...codes].map((c) => c.match(/.{4}/g).join('-'));
  const api = {
    remaining: () => left,
    isConfigured: () => configured,
    beginEnrollment: () => {
      enrollment = { secret: randomText(32, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'), codes: null };
      return enrollment.secret;
    },
    cancelEnrollment: () => { enrollment = null; },
    finishEnrollment: (raw) => {
      if (!enrollment) return { error: 'Начните настройку заново.' };
      // Здесь проверяется только вид кода для макета. Сервер проверяет TOTP
      // по временному ключу; настройка сама по себе не открывает админскую сессию.
      if (!/^\d{6}$/.test(normalized(raw))) return { error: 'Введите код из 6 цифр.' };
      enrollment.codes ||= makeCodes();
      enrollment.secret = null;
      return { ok: true, codes: formatCodes(enrollment.codes) };
    },
    completeEnrollment: () => {
      if (!enrollment?.codes) return { error: 'Сначала подтвердите код из приложения.' };
      generated = enrollment.codes;
      backupUsed.clear(); left = 10; configured = true;
      enrollment = null; metadata();
      return { ok: true };
    },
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
      generated = makeCodes(); backupUsed.clear(); left = 10; metadata();
      return formatCodes(generated);
    },
    beginSetup: () => { setup = randomText(32, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'); return setup; },
    cancelSetup: () => { setup = null; },
    finishSetup: (code) => {
      if (!setup) return { error: 'Начните настройку нового аутентификатора заново.' };
      const result = api.confirm('app', code); if (!result.ok) return result;
      setup = null; configured = true; return { ok: true, codes: api.issueCodes() };
    },
    exit: () => { session = null; setup = null; enrollment = null; try { storage?.removeItem(SESSION_KEY); } catch { /* память */ } },
  };
  return api;
}
const browserStorage = () => { try { return globalThis.localStorage; } catch { return undefined; } };
export const adminSecurity = createAdminSecurity({ storage: browserStorage() });
