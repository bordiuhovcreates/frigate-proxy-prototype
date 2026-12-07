// Defaults apply only to the first selection. A tariff change never changes
// an existing country, including a temporarily unavailable combination.
export function switchProxyType(current, typeId, catalog) {
  const next = { ...current, type: typeId };
  const supported = catalog.countries.filter(c => c.stock[typeId] !== undefined);
  if (!next.country) {
    next.country = supported.reduce((best, c) =>
      !best || c.stock[typeId] > best.stock[typeId] ? c : best, null)?.id ?? null;
  }
  const country = catalog.countries.find(c => c.id === next.country);
  const mobile = catalog.types.find(t => t.id === typeId)?.kind === 'mobile';
  const operators = mobile ? country?.operators : null;
  const keep = operators?.some(o => o.name === next.operator && o.cities.some(c => c.name === next.city));
  if (!keep) {
    const operator = operators?.find(o => o.cities.length);
    next.operator = operator?.name ?? null;
    next.city = operator?.cities.reduce((best, c) => c.signal > best.signal ? c : best)?.name ?? null;
  }
  const notices = [];
  const stock = country?.stock[typeId] ?? 0;
  if (next.qty != null && stock > 0 && next.qty > stock) {
    next.qty = stock;
    notices.push(`Количество уменьшено до ${stock} шт. — это весь доступный остаток.`);
  }
  if (next.period && catalog.prices[typeId]?.[next.period] == null) {
    const period = catalog.periods.find(p => p.id === catalog.defaultPeriod && catalog.prices[typeId]?.[p.id] != null)
      ?? catalog.periods.find(p => catalog.prices[typeId]?.[p.id] != null);
    next.period = period?.id ?? null;
    if (period) notices.push(`Прежний срок недоступен для этого тарифа. Выбран срок: ${period.label}.`);
  }
  return { selection: next, notice: notices.join(' ') };
}
