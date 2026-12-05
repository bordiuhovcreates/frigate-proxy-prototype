const DAY = 86400000;

// Предупреждаем в последней четверти оплаченного периода, максимум за три дня.
// Суточная аренда попадает сюда за 6 часов, четырёхчасовая — за час.
export function needsRenewal(proxy, now = Date.now()) {
  const end = new Date(proxy.until).getTime();
  const duration = Number(proxy.rentalDays) * DAY;
  const remaining = end - Number(now);
  return !proxy.auto && Number.isFinite(duration) && duration > 0 &&
    remaining > 0 && remaining <= Math.min(3 * DAY, duration / 4);
}
