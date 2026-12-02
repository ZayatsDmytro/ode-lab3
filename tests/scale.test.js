const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/plot.js');

test('межі охоплюють усі точки із запасом', () => {
  const b = S.axisBounds([-3, 7, 2], false);
  assert.ok(b.min < -3 && b.max > 7);
});

test('сталі дані, порожній набір і нескінченності дають скінченний додатний діапазон', () => {
  for (const v of [[5, 5], [0, 0], [], [Infinity, NaN], [1, Infinity, 2], [1e300, -1e300]]) {
    const b = S.axisBounds(v, false);
    assert.ok(Number.isFinite(b.min) && Number.isFinite(b.max) && b.max > b.min, String(v));
  }
});

test('логарифмічна вісь: нуль не дає −∞', () => {
  const b = S.axisBounds([1, 0], true);
  assert.ok(b.min >= -19 && b.max > 0);
});

test('крок сітки', () => {
  assert.strictEqual(S.niceStep(10, 5), 2);
  assert.strictEqual(S.niceStep(100, 4), 50);
  assert.strictEqual(S.power10(-12), '10⁻¹²');
});
