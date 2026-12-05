const DAY = 86400000;

export function rentalRemaining(end, now = Date.now()) {
  const until = end == null || end === '' ? NaN : new Date(end).getTime();
  if (!Number.isFinite(until) || !Number.isFinite(Number(now))) return { days: null, text: '—', soon: false, expired: false };
  const days = Math.max(0, Math.ceil((until - Number(now)) / DAY));
  const mod100 = days % 100;
  const mod10 = days % 10;
  const unit = mod100 >= 11 && mod100 <= 14 ? 'дней' : mod10 === 1 ? 'день' : mod10 >= 2 && mod10 <= 4 ? 'дня' : 'дней';
  return { days, text: days ? `${days} ${unit}` : 'Истёк', soon: days <= 3, expired: days === 0 };
}
