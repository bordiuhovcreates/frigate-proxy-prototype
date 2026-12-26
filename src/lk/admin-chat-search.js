/* Поиск по переписке за период и фильтр обращений для чата операторов */
import './admin-chat-search.css';
import { emojiHtml } from '../chat-emoji-assets.js';

export const PERIODS = [['', 'Всё время'], ['today', 'Сегодня'], ['yesterday', 'Вчера'], ['7', '7 дней'], ['30', '30 дней'], ['custom', 'Свой период']];
export const STATES = [['', 'Открытые, при поиске все'], ['open', 'Открытые'], ['closed', 'Закрытые'], ['all', 'Все']];
export const emptyFilter = () => ({ period: '', from: '', to: '', state: '', topic: '' });

// Границы периода в миллисекундах; без периода — null
export function bounds(f) {
  const day = (shift) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - shift); return d.getTime(); };
  if (f.period === 'today') return [day(0), Infinity];
  if (f.period === 'yesterday') return [day(1), day(0) - 1];
  if (f.period === '7' || f.period === '30') return [day(f.period - 1), Infinity];
  if (f.period === 'custom' && (f.from || f.to)) return [f.from ? new Date(`${f.from}T00:00`).getTime() : 0, f.to ? new Date(`${f.to}T23:59:59.999`).getTime() : Infinity];
  return null;
}

// Сообщение, по которому обращение попало в результат: последнее со словом внутри периода
export function findHit(chat, q, range, text) {
  const inRange = chat.messages.filter((m) => !range || (m.at >= range[0] && m.at <= range[1]));
  if (!q) return inRange.at(-1);
  const meta = [chat.email, chat.order, chat.topic, `№${chat.no}`].join(' ').toLowerCase();
  return inRange.findLast((m) => String(text(m)).toLowerCase().includes(q)) || (meta.includes(q) ? inRange.at(-1) : undefined);
}

// Кусок сообщения вокруг найденного слова
export function snippet(text, q) {
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return emojiHtml(text);
  const start = Math.max(0, i - 24);
  return `${start ? '…' : ''}${emojiHtml(text.slice(start, i))}<mark>${emojiHtml(text.slice(i, i + q.length))}</mark>${emojiHtml(text.slice(i + q.length))}`;
}

export const stamp = (at) => new Date(at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const short = (iso) => (iso ? iso.split('-').reverse().slice(0, 2).join('.') : '…');
export function filterText(f) {
  const period = f.period === 'custom' ? (f.from || f.to ? `${short(f.from)} – ${short(f.to)}` : '') : f.period && PERIODS.find(([id]) => id === f.period)[1];
  return [period, f.state && STATES.find(([id]) => id === f.state)[1], f.topic].filter(Boolean).join(' · ');
}

export const FILTER_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="m14 24a1 1 0 0 1 -.6-.2l-4-3a1 1 0 0 1 -.4-.8v-5.62l-7.016-7.893a3.9 3.9 0 0 1 2.916-6.487h14.2a3.9 3.9 0 0 1 2.913 6.488l-7.013 7.892v8.62a1 1 0 0 1 -1 1z"/></svg>';
