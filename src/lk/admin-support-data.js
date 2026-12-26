// Демонстрационные обращения для просмотра отчёта. Реальный сервер здесь не подключён.
import { STAFF, ticketSettings, WORKFLOW_KEY } from './admin-chat-workflow.js';
import { HOURS } from '../chat-presence.js';

export const DAY = 86400000;
export const utcDay = (time = Date.now()) => new Date(time).toISOString().slice(0, 10);
export const dayTime = (value) => Date.parse(`${value}T00:00:00Z`);
export const shiftDay = (value, days) => utcDay(dayTime(value) + days * DAY);
export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function readLocal(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
export async function supportStaff() {
  const fallback = STAFF.map((id, i) => ({ id, name: ['Оператор', 'AI агент поддержки', 'Сотрудник поддержки'][i], role: i === 1 ? 'ИИ-агент' : 'Оператор' }));
  if (!import.meta.env.DEV) return fallback;
  try {
    const response = await fetch('/.local/chat-staff.json');
    if (!response.ok) return fallback;
    const data = await response.json();
    return fallback.map(person => ({ ...person, ...data[person.id] }));
  } catch { return fallback; }
}

export function createSupportReportSamples() {
  const topics = ['Прокси не работает', 'Оплата', 'ProxyFarm', 'Замена и возврат', 'Другое', 'Продление'];
  const today = dayTime(utcDay());
  return Array.from({ length: 24 }, (_, i) => {
    const created = Math.min(Date.now() - 2 * 3600000, today - Math.floor(i * 1.15) * DAY + (7 + i % 9) * 3600000);
    const owner = STAFF[i % STAFF.length];
    const events = [{ type: 'created', at: created }];
    const messages = [{ from: 'me', text: ['Здравствуйте! Прокси перестал подключаться. Помогите проверить настройки.', 'Добрый день! Подскажите, пожалуйста, статус оплаты заказа.', 'Как активировать лицензию ProxyFarm на новом устройстве?', 'Хочу поменять локацию действующего прокси. Это возможно?', 'Подскажите, где посмотреть историю заказов?', 'Как продлить выбранные прокси на следующий месяц?'][i % topics.length], at: created }];
    if (i % 5 !== 0) messages.push({ from: 'support', by: owner, text: 'Здравствуйте! Проверяем ваше обращение. Уточните, пожалуйста, номер заказа.', at: created + (8 + i * 5) * 60000 });
    if (i % 4 !== 0) events.push({ type: 'closed', at: created + 4 * 3600000 });
    if (i % 4 === 1) {
      events.push({ type: 'reopened', at: created + 5 * 3600000 });
      messages.push({ from: 'me', text: 'Уточните ещё один момент по этому заказу, пожалуйста.', at: created + 5 * 3600000 });
      if (i % 2) events.push({ type: 'closed', at: created + 6 * 3600000 });
    }
    const closed = events.at(-1).type === 'closed';
    return { id: `report-${i + 1}`, no: 26032 - i, topic: topics[i % topics.length], email: `support.demo${i + 1}@example.com`, owner, order: String(590200 + i), messages, events, closed };
  });
}

// Рабочие часы макета — действующий график поддержки, ежедневно, МСК (UTC+3).
function workingTime(start, end) {
  let duration = 0;
  const offset = 3 * 3600000;
  for (let date = dayTime(utcDay(start + offset)); date <= end + offset; date += DAY) {
    const a = date + HOURS.from * 3600000 - offset;
    const b = date + HOURS.to * 3600000 - offset;
    duration += Math.max(0, Math.min(end, b) - Math.max(start, a));
  }
  return duration;
}
export function supportReport({ from, to, owner = '' }) {
  const start = dayTime(from), end = dayTime(to) + DAY;
  const all = readLocal('frigate-chat-demo-v1', []).filter(c => c.id?.startsWith('report-'));
  const owned = all.filter(c => !owner || reportOwner(c) === owner);
  const within = at => at >= start && at < end;
  const createdAt = c => c.events?.find(e => e.type === 'created')?.at ?? c.messages[0].at;
  const records = owned.filter(c => within(createdAt(c))).sort((a, b) => createdAt(b) - createdAt(a));
  const firstReplies = records.map(c => { const first = c.messages.find(m => m.from === 'support' && !m.auto); return first ? { calendar: first.at - createdAt(c), work: workingTime(createdAt(c), first.at) } : null; }).filter(Boolean);
  const eventCount = type => owned.reduce((count, c) => count + (c.events || []).filter(e => e.type === type && within(e.at)).length, 0);
  const waiting = owned.filter(c => !c.closed && c.messages.filter(m => !m.auto).at(-1)?.from === 'me').length;
  const average = key => firstReplies.length ? firstReplies.reduce((n, r) => n + r[key], 0) / firstReplies.length : null;
  return { records, all, createdAt, new: records.length, closed: eventCount('closed'), reopened: eventCount('reopened'), waiting, calendar: average('calendar'), work: average('work'), load: STAFF.map(id => ({ id, count: all.filter(c => !c.closed && reportOwner(c) === id).length })) };
}
export const reportOwner = chat => Object.hasOwn(readLocal(WORKFLOW_KEY, {}), chat.id) ? ticketSettings(chat.id).owner : chat.owner;
export function durationText(ms) {
  if (ms == null) return '—';
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (!minutes) return '< 1 мин';
  return minutes >= 60 ? `${Math.floor(minutes / 60)} ч${minutes % 60 ? ` ${minutes % 60} мин` : ''}` : `${minutes} мин`;
}
