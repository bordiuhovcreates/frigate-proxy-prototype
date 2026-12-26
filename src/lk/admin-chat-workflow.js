// Настройки обращений в локальном макете. На сервере их хранит служба поддержки.
const KEY = 'frigate-chat-workflow';
export const STAFF = ['Оператор', 'AI агент поддержки', 'Руководитель'];
export const TICKET_STATUSES = {
  work: 'В работе',
  waiting: 'Ожидает клиента',
  closed: 'Закрыто',
};
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};
export const ticketSettings = (id) => ({ owner: '', afterReply: 'work', ...read()[id] });
export function updateTicket(id, values) {
  const all = read();
  all[id] = { ...all[id], ...values };
  localStorage.setItem(KEY, JSON.stringify(all));
}
export const WORKFLOW_KEY = KEY;
