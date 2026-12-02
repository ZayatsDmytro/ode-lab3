const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/methods.js');
require('../js/analysis.js');

test('CSV: заголовок, рядки, похибки', () => {
  const p = S.variant14();
  const lines = S.toCsv(p, [S.runMethod(p, 'euler', 5), S.runMethod(p, 'rk4', 5)]).trim().split('\n');
  assert.strictEqual(lines[0], 'x,exact,euler,rk4,error_euler,error_rk4');
  assert.strictEqual(lines.length, 7);
  assert.strictEqual(lines[1], '0,1,1,1,0,0');
  assert.ok(lines.every((l) => l.split(',').length === 6));
});

test('CSV без точного розв\'язку', () => {
  const p = S.CauchyProblem.scalar({ f: (x) => x, x0: 0, x1: 1, y0: 0 });
  assert.strictEqual(S.toCsv(p, [S.runMethod(p, 'heun', 2)]).split('\n')[0], 'x,heun');
});
