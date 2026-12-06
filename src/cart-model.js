import data from './data.json';
import { calc, unitPrice } from './commerce-pricing.js';

export const CART_KEY = 'frigate-cart';
const types = Object.fromEntries(data.types.map(t => [t.id, t]));
const countries = Object.fromEntries(data.countries.map(c => [c.id, c]));
const periods = new Set(data.periods.map(p => p.id));
export const cartStock = (item) => countries[item.country]?.stock[item.type] || 0;
export function repriceCartItem(item, coupon = item.coupon || '') {
  const result = calc({ ...item, coupon });
  Object.assign(item, { subtotal: result.subtotal, discount: result.discount, total: result.total, coupon: result.check.ok ? result.check.promo.code : null });
  return item;
}
export function readCart(storage) {
  let raw;
  try { raw = JSON.parse(storage.getItem(CART_KEY)); } catch { return []; }
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((value) => {
    if (!value || !types[value.type] || !countries[value.country] || !periods.has(value.period)) return [];
    const item = { type: value.type, country: value.country, operator: value.operator ?? null, city: value.city ?? null, period: value.period, coupon: value.coupon || null };
    const validPlace = types[item.type].kind === 'mobile'
      ? countries[item.country].operators?.some(op => op.name === item.operator && op.cities.some(city => city.name === item.city))
      : !item.city;
    const max = cartStock(item);
    if (!validPlace || !max || unitPrice(item.type, item.country, item.period) == null) return [];
    item.qty = Math.min(max, Math.max(1, Math.floor(Number(value.qty)) || 1));
    return [repriceCartItem(item)];
  });
}
export function saveCart(storage, items) {
  try {
    if (!items.length) storage.removeItem(CART_KEY);
    else storage.setItem(CART_KEY, JSON.stringify(items.map(({ type, country, operator, city, period, qty, coupon }) => ({ type, country, operator, city, period, qty, coupon }))));
  } catch { /* Без storage корзина живёт в открытом окне. */ }
}
