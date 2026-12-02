const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/expression.js');
const ev = (t, x, y) => S.compile(t, ['x', 'y'])(x, y);

test('обчислення, пріоритети, асоціативність', () => {
  assert.strictEqual(ev('x*y^2', 2, 3), 18);
  assert.strictEqual(ev('x·y²', 2, 3), 18);
  assert.strictEqual(ev('-x^2', 3, 0), -9);
  assert.strictEqual(ev('2^3^2', 0, 0), 512);
  assert.strictEqual(ev('2^-1', 0, 0), 0.5);
  assert.strictEqual(ev('8/4/2 - 1 - 1', 0, 0), -1);
  assert.strictEqual(ev('1,5 + .5 + 1e1', 0, 0), 12);
  assert.ok(Math.abs(ev('exp(1) - e + sin(pi)', 0, 0)) < 1e-15);
});

test('помилки', () => {
  for (const t of ['', '2x', 'x +', '(x', 'x)', 'foo(x)', 'sin x', 'x # y', 'z', 'constructor', 'alert(1)', 'toString(x)', 'x y']) {
    assert.throws(() => ev(t, 1, 1), SyntaxError, t);
  }
  assert.throws(() => S.compile('y', ['x']), SyntaxError);
});
