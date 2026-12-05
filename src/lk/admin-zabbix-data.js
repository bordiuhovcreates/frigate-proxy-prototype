/* Схема групп и состояния хостов — со скриншотов; контакты и Telegram ID вымышлены. */
const REGISTERED = new Set([191, 271, 274, 265, 266, 268, 269, 273, 270, 272]);
const SELECTED = new Set([191, 271, 265, 266, 268, 273]);

export function createZabbixPartners(source) {
  const servers = source.map((s) => ({ ...s }));
  // Есть на скриншоте Zabbix, но пока отсутствует в демонстрационном списке серверов.
  if (servers.some((s) => s.name.startsWith('partner_66_')) && !servers.some((s) => s.id === 274)) servers.push({ id: 274, name: 'partner_66_srv3', partner: 5984 });
  const groups = new Map();
  for (const server of servers) {
    const match = server.name.match(/^partner_(\d+)(?:_|$)/);
    if (!match) continue;
    const number = Number(match[1]);
    if (!groups.has(number)) groups.set(number, { number, ownerId: server.partner, email: `partner${number}@example.com`, accountTelegram: number === 70 ? '' : String(7000000000 + number), servers: [] });
    groups.get(number).servers.push({ ...server, registered: REGISTERED.has(server.id) });
  }
  return [...groups.values()].sort((a, b) => a.number - b.number).map((p) => ({
    ...p,
    servers: p.servers.sort((a, b) => a.id - b.id),
    settings: { enabled: p.number === 18 || p.number === 71, recipients: p.number === 18 ? ['8000000018', '-1000000000018'] : p.number === 71 ? ['8000000071'] : [], selected: p.servers.filter((s) => SELECTED.has(s.id)).map((s) => s.id) },
  }));
}

export function parseTelegramRecipients(text) {
  const ids = text.trim() ? text.trim().split(/[,;\s]+/).filter(Boolean) : [];
  const normalized = ids.map((id) => {
    if (!/^-?\d{1,19}$/.test(id) || BigInt(id) === 0n || BigInt(id) > 9223372036854775807n || BigInt(id) < -9223372036854775808n) throw new Error('Укажите числовые Telegram ID через запятую. ID группы начинается с минуса.');
    return BigInt(id).toString();
  });
  return [...new Set(normalized)];
}

export function validateZabbixSettings(partner, draft) {
  const recipients = parseTelegramRecipients(draft.recipients);
  const selected = [...new Set(draft.selected)];
  const serverError = (message) => { const error = new Error(message); error.field = 'server'; throw error; };
  if (selected.some((id) => !partner.servers.some((s) => s.id === id))) serverError('В списке есть сервер другого партнёра. Обновите выбор.');
  if (draft.enabled && !recipients.length) throw new Error('Для включения уведомлений укажите хотя бы один Telegram ID.');
  if (draft.enabled && !selected.length) serverError('Выберите хотя бы один сервер для уведомлений.');
  return { enabled: !!draft.enabled, recipients, selected };
}

export const zabbixGroupCount = (partner) => partner.servers.filter((s) => s.registered && partner.settings.selected.includes(s.id)).length;
export function zabbixState(partner) {
  const s = partner.settings;
  if (!s.enabled) return 'off';
  return s.recipients.length && s.selected.length && s.selected.every((id) => partner.servers.some((server) => server.id === id && server.registered)) ? 'ready' : 'attention';
}
