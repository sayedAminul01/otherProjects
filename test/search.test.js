const test = require('node:test');
const assert = require('node:assert');
const { search } = require('../www/search.js');

const list = [
  { name: 'Apollo Tyre 90/90-12', category: 'Tyre' },
  { name: 'MRF Zapper Tyre', category: 'Tyre' },
  { name: 'Lakme Face Cream', category: 'Beauty' },
  { name: 'Havells LED Bulb 9W', category: 'Electrical' },
  { name: 'पंखा Regulator', category: '' }
];
const top = (q) => (search(q, list)[0] || {}).name;

test('finds a product from one or two characters', () => {
  assert.strictEqual(top('a'), 'Apollo Tyre 90/90-12');
  assert.strictEqual(top('mr'), 'MRF Zapper Tyre');
  assert.strictEqual(top('bu'), 'Havells LED Bulb 9W');
});
test('middle word, category, initials and size', () => {
  assert.strictEqual(top('cream'), 'Lakme Face Cream');
  assert.strictEqual(top('elect'), 'Havells LED Bulb 9W');
  assert.strictEqual(top('lfc'), 'Lakme Face Cream');
  assert.strictEqual(top('90'), 'Apollo Tyre 90/90-12');
});
test('forgives one typo', () => {
  assert.strictEqual(top('zaper'), 'MRF Zapper Tyre');
  assert.strictEqual(top('havels'), 'Havells LED Bulb 9W');
});
test('non-Latin names', () => {
  assert.strictEqual(top('पं'), 'पंखा Regulator');
});
test('no results for a wrong or empty search', () => {
  assert.deepStrictEqual(search('xyz', list), []);
  assert.deepStrictEqual(search('  ', list), []);
});
