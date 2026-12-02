const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/methods.js');
require('../js/analysis.js');
const euler = (n) => S.runMethod(S.stiffTest(), 'euler', n).ys.map((y) => y[0]);
const close = (a, b) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 1e-9), String(a));

test('n = 5: множник 1 − 20h = −3, розв\'язок вибухає', () => close(euler(5), [1, -3, 9, -27, 81, -243]));
test('n = 10: множник −1, незгасні коливання', () => close(euler(10), [1, -1, 1, -1, 1, -1, 1, -1, 1, -1, 1]));
test('n = 20: множник 0, коливань немає', () => {
  const y = euler(20);
  assert.ok(y.slice(1).every((v) => Math.abs(v) < 1e-12));
});
