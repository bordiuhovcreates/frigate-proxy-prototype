/* Расчёты статистики по оплаченной части демонстрационных заказов. Суммы — в копейках. */
export const STATS_PAYMENTS = ['Личный Кошелёк', 'СБП', 'Криптовалюта', 'Admin', 'VISA/MasterCard/MIR - RUB', 'SberPay', 'WebMoney WMT'];
const DAY = 86400000;
export const orderDay = (order) => {
  const [day, month, year] = order.date.split('.').map(Number);
  return Date.UTC(year, month - 1, day);
};
const monthStart = (t) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };
const nextMonth = (t) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };

export function aggregateStats(orders, { from, to, kind = 'all' }) {
  const monthly = (to - from) / DAY > 180;
  const days = [];
  const buckets = new Map();
  for (let t = monthly ? monthStart(from) : from; t <= to; t = monthly ? nextMonth(t) : t + DAY) {
    const d = { t, from: Math.max(t, from), to: Math.min(to, monthly ? nextMonth(t) - DAY : t), sum: 0, count: 0, avg: 0 };
    days.push(d);
    buckets.set(t, d);
  }
  const payments = new Map(STATS_PAYMENTS.map((name) => [name, { name, sum: 0, count: 0 }]));
  let sum = 0, count = 0;
  for (const order of orders) {
    if (!order.paid) continue;
    const t = orderDay(order);
    if (t < from || t > to) continue;
    const server = order.item.startsWith('Серверные');
    if ((kind === 'mobile' && server) || (kind === 'server' && !server)) continue;
    const cents = Math.round(order.price * 100);
    const day = buckets.get(monthly ? monthStart(t) : t);
    day.sum += cents;
    day.count++;
    const name = order.pay === 'Личный кошелёк' ? 'Личный Кошелёк' : order.pay || 'Не указан';
    if (!payments.has(name)) payments.set(name, { name, sum: 0, count: 0 });
    const payment = payments.get(name);
    payment.sum += cents;
    payment.count++;
    sum += cents;
    count++;
  }
  days.forEach((day) => { day.avg = day.count ? day.sum / day.count : 0; });
  return { days, payments: [...payments.values()], sum, count, avg: count ? sum / count : 0, monthly };
}
