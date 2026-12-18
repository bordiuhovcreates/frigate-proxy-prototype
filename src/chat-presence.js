// Статус поддержки «в сети / отошёл / не в сети»: его ставит оператор, видит клиент в окне чата.
// Пока хранится в браузере (демо), сервер должен отдавать то же самое всем клиентам.
const KEY = 'frigate-support-status';
export const STATUSES = {
  online: { label: 'В сети', hint: 'Отвечаем сразу' },
  away: { label: 'Отошёл', hint: 'Ответим, как только вернёмся' },
  offline: { label: 'Не в сети', hint: 'Напишите, мы ответим позже' },
};
export const getStatus = () => {
  const v = localStorage.getItem(KEY);
  return STATUSES[v] ? v : 'online';
};
export const setStatus = (value) => { if (STATUSES[value]) localStorage.setItem(KEY, value); };
export const onStatus = (fn) => addEventListener('storage', (e) => { if (e.key === KEY) fn(getStatus()); });
// Рабочие часы поддержки (по времени устройства; на сервере считать по московскому)
export const HOURS = { from: 9, to: 24 };
const hoursText = `${HOURS.from}:00 до ${HOURS.to}:00`;
// Подпись под названием чата у клиента
export const statusLine = (status, minutes) => ({
  online: `Обычно отвечаем за\u00a0${minutes}\u00a0мин`,
  away: 'Скоро вернёмся, оставьте сообщение',
  offline: `Не в\u00a0сети. Работаем с\u00a0${hoursText}`,
})[status];
// Короткая подсказка над полем ввода, пока мы не в сети
export const noticeLine = (status) => ({
  away: 'Мы отошли, ответим сразу, как вернёмся',
  offline: `Мы не в\u00a0сети, ответим с\u00a0${HOURS.from}:00`,
})[status] || '';
// Автоответ клиенту, если он пишет, пока мы отошли или не в сети
export const AUTOREPLY = {
  away: 'Сейчас мы отошли и скоро вернёмся. Ваше сообщение получено, ответим сразу, как вернёмся.',
  offline: `Сейчас мы не в сети. Работаем ежедневно с ${hoursText}. Ваше сообщение получено, ответим, как только начнём.`,
};
// По расписанию: в 9:00 статус сам «В сети», в 24:00 сам «Не в сети». Между этими моментами оператор меняет его вручную.
const SCHEDULE = 'frigate-support-sched';
export function applySchedule(now = new Date()) {
  const inside = now.getHours() >= HOURS.from && now.getHours() < HOURS.to;
  if (localStorage.getItem(SCHEDULE) === String(inside)) return;
  localStorage.setItem(SCHEDULE, String(inside));
  setStatus(inside ? 'online' : 'offline');
}
// Оператор забыл выйти: после 15 минут без действий «в сети» превращается в «отошёл»
export function autoAway(minutes = 15) {
  let last = Date.now();
  const touch = () => { last = Date.now(); };
  ['pointerdown', 'keydown', 'scroll'].forEach((t) => addEventListener(t, touch, { passive: true, capture: true }));
  applySchedule();
  setInterval(() => { applySchedule(); if (getStatus() === 'online' && Date.now() - last > minutes * 60000) setStatus('away'); }, 30000);
}
