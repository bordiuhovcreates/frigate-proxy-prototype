import data from './data.json';
const types = data.types;
const typeById = Object.fromEntries(types.map(t => [t.id,t]));
const periodById = Object.fromEntries(data.periods.map(p => [p.id,p]));
const countryById = Object.fromEntries(data.countries.map(c => [c.id,c]));
export function unitPrice(typeId, countryId, periodId) {
  const base = data.prices[typeId]?.[periodId];
  if (base == null) return null;
  const factor = countryById[countryId]?.priceFactor ?? 1;
  return factor === 1 ? base : Math.round((base * factor) / 10) * 10;
}
const typesLabel = (list) => {
  const mobile = types.filter((t) => t.kind === 'mobile').map((t) => t.id);
  if (list.length === mobile.length && mobile.every((id) => list.includes(id))) return 'мобильные прокси';
  return list.map((id) => typeById[id].name.replace(/^./, (c) => c.toLowerCase())).join(', ');
};

export function checkCoupon(raw, s) {
  const code = (raw || '').trim().toUpperCase();
  if (!code) return { ok: false, empty: true };
  const promo = data.promos.find((p) => p.code?.toUpperCase() === code);
  if (!promo) return { ok: false, level: 'error', msg: 'Такого купона нет — проверьте написание.' };
  if (promo.validUntil && new Date(`${promo.validUntil}T23:59:59`) < new Date())
    return { ok: false, level: 'error', msg: 'Срок действия купона истёк.' };
  if (promo.types && !promo.types.includes(s.type))
    return { ok: false, promo, level: 'warn', msg: `Купон ${promo.code} действует только на ${typesLabel(promo.types)}.` };
  if (promo.countries && !promo.countries.includes(s.country))
    return { ok: false, promo, level: 'warn', msg: `Купон ${promo.code} действует только на ${promo.countriesLabel}.` };
  if (promo.periods && !promo.periods.includes(s.period))
    return {
      ok: false,
      promo,
      level: 'warn',
      msg: `Купон ${promo.code} действует при аренде на ${promo.periods.map((p) => periodById[p].label).join(', ')}.`,
    };
  if (promo.minQty && s.qty < promo.minQty)
    return { ok: false, promo, level: 'warn', msg: `Купон ${promo.code} действует от ${promo.minQty} шт.` };
  return { ok: true, promo, level: 'ok', msg: `Купон ${promo.code} применён: −${promo.discount}%` };
}
export function calc(s) {
  const unit = unitPrice(s.type, s.country, s.period);
  const subtotal = unit * s.qty;
  const check = checkCoupon(s.coupon, s);
  const discount = check.ok ? Math.round((subtotal * check.promo.discount) / 100) : 0;
  return { unit, subtotal, discount, total: subtotal - discount, check };
}
