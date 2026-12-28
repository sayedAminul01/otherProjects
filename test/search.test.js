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

test('ek-do akshar se product milta hai', () => {
  assert.strictEqual(top('a'), 'Apollo Tyre 90/90-12');
  assert.strictEqual(top('mr'), 'MRF Zapper Tyre');
  assert.strictEqual(top('bu'), 'Havells LED Bulb 9W');
});
test('beech ka shabd, category, initials aur size', () => {
  assert.strictEqual(top('cream'), 'Lakme Face Cream');
  assert.strictEqual(top('elect'), 'Havells LED Bulb 9W');
  assert.strictEqual(top('lfc'), 'Lakme Face Cream');
  assert.strictEqual(top('90'), 'Apollo Tyre 90/90-12');
});
test('spelling ki ek galti maaf', () => {
  assert.strictEqual(top('zaper'), 'MRF Zapper Tyre');
  assert.strictEqual(top('havels'), 'Havells LED Bulb 9W');
});
test('Hindi naam', () => {
  assert.strictEqual(top('पं'), 'पंखा Regulator');
});
test('galat ya khali search par kuch nahi', () => {
  assert.deepStrictEqual(search('xyz', list), []);
  assert.deepStrictEqual(search('  ', list), []);
});
