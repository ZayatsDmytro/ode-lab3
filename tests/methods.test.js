const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/methods.js');
require('../js/analysis.js');

test('точний розв\'язок задовольняє рівняння (чисельна похідна)', () => {
  const p = S.variant14();
  assert.strictEqual(p.exact(0), 1);
  for (let x = 0.05; x < 1; x += 0.05) {
    const d = (p.exact(x + 1e-5) - p.exact(x - 1e-5)) / 2e-5;
    assert.ok(Math.abs(d - x * p.exact(x) ** 2) < 1e-8);
  }
});

test('один крок кожного методу, порахований вручну: y′ = y, h = 1', () => {
  const f = (x, y) => [y[0]];
  const y = (k) => S.strategies.get(k).step(f, 0, [1], 1).y[0];
  assert.strictEqual(y('euler'), 2);
  assert.strictEqual(y('heun'), 2.5);
  assert.ok(Math.abs(y('rk4') - 65 / 24) < 1e-15);
});

for (const [key, limits] of Object.entries({ euler: [0.4, 0.25, 0.15], heun: [0.05, 0.02, 0.005], rk4: [1e-3, 1e-4, 1e-5] })) {
  test(`${key}: похибка на варіанті 14 для n = 5, 10, 20`, () => {
    [5, 10, 20].forEach((n, i) => {
      const r = S.runMethod(S.variant14(), key, n);
      assert.strictEqual(r.xs.length, n + 1);
      assert.strictEqual(r.xs[n], 1);
      assert.ok(r.maxError < limits[i], `n=${n}: ${r.maxError}`);
    });
  });
}

test('Strategy: новий метод додається без зміни розв\'язувача', () => {
  class Midpoint extends S.StepStrategy {
    get key() { return 'midpoint'; }
    get name() { return 'Середня точка'; }
    get order() { return 2; }
    step(f, x, y, h) {
      const k1 = f(x, y);
      const k2 = f(x + h / 2, y.map((v, i) => v + h / 2 * k1[i]));
      return { y: y.map((v, i) => v + h * k2[i]), stages: [] };
    }
  }
  S.registerStrategy(new Midpoint());
  try {
    const t = S.orderTable(S.variant14(), 'midpoint', [80, 160]);
    assert.ok(Math.abs(t[1].ratio - 4) < 0.4);
  } finally {
    S.strategies.delete('midpoint');
  }
});

test('хибні параметри і переповнення', () => {
  const solver = new S.OdeSolver(S.strategies.get('euler'));
  assert.throws(() => solver.solve(S.variant14(), 0), RangeError);
  assert.throws(() => solver.solve(S.variant14(), 2.5), RangeError);
  assert.throws(() => S.CauchyProblem.scalar({ f: () => 0, x0: 1, x1: 1, y0: 0 }), RangeError);
  const blow = S.CauchyProblem.scalar({ f: (x, y) => y * y * 1e100, x0: 0, x1: 1, y0: 1 });
  const r = solver.solve(blow, 10);
  assert.notStrictEqual(r.failed, null);
  assert.ok(r.ys.every((y) => Number.isFinite(y[0])));
});
