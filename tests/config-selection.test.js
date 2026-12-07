import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { switchProxyType } from '../src/config-selection.js';

const data = JSON.parse(readFileSync(new URL('../src/data.json', import.meta.url)));
const choice = { type: 'private', country: 'ee', operator: 'Tele2', city: 'Таллин', period: '7d', qty: 3, coupon: 'DEMO' };

test('a tariff change keeps the selected country, valid location, period, quantity and coupon', () => {
  const country = data.countries.find(c => c.id === 'ee');
  const operator = country.operators.at(-1);
  const current = { ...choice, operator: operator.name, city: operator.cities.at(-1).name };
  const result = switchProxyType(current, 'elite', data);
  assert.deepEqual(result.selection, { ...current, type: 'elite' });
  assert.equal(result.notice, '');
  assert.equal(current.type, 'private');
});

test('unsupported countries and zero stock stay selected, without changing quantity', () => {
  for (const [country, type] of [['ee', 'ipv4'], ['lv', 'elite'], ['de', 'shared']]) {
    const result = switchProxyType({ ...choice, country, qty: 25 }, type, data);
    assert.equal(result.selection.country, country);
    assert.equal(result.selection.qty, 25);
  }
});

test('only the first selection uses the country with most stock', () => {
  assert.equal(switchProxyType({ country: null, qty: 1 }, 'private', data).selection.country, 'ru');
  const catalog = structuredClone(data);
  catalog.countries.forEach(c => { if (c.stock.elite !== undefined) c.stock.elite = 0; });
  assert.equal(switchProxyType(choice, 'elite', catalog).selection.country, 'ee');
  catalog.countries = [];
  assert.equal(switchProxyType({ country: null }, 'elite', catalog).selection.country, null);
});

test('quantity is capped only by positive stock and the adjustment is explained', () => {
  const result = switchProxyType({ ...choice, qty: 25 }, 'elite', data);
  assert.equal(result.selection.qty, 6);
  assert.match(result.notice, /6 шт/);
});

test('a supported period is retained, an unsupported period gets an explained fallback', () => {
  const result = switchProxyType({ ...choice, period: '4h' }, 'shared', data);
  assert.equal(result.selection.period, '30d');
  assert.match(result.notice, /срок/);
  const catalog = structuredClone(data);
  catalog.prices.shared['30d'] = null;
  assert.equal(switchProxyType({ ...choice, period: '4h' }, 'shared', catalog).selection.period, '1d');
});

test('mobile locations are retained only if valid; IPv4 has no operator or city', () => {
  const result = switchProxyType({ ...choice, operator: 'Unknown', city: 'Unknown' }, 'elite', data);
  const country = data.countries.find(c => c.id === choice.country);
  assert.ok(country.operators.some(o => o.name === result.selection.operator && o.cities.some(c => c.name === result.selection.city)));
  const server = switchProxyType(choice, 'ipv4', data).selection;
  assert.equal(server.operator, null);
  assert.equal(server.city, null);
});
