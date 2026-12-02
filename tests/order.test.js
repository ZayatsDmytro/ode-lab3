const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/methods.js');
require('../js/analysis.js');

for (const [key, order] of [['euler', 1], ['heun', 2], ['rk4', 4]]) {
  test(`${key}: e(h)/e(h/2) прямує до 2^${order}`, () => {
    const t = S.orderTable(S.variant14(), key, [40, 80, 160]);
    assert.ok(Math.abs(t[2].ratio / 2 ** order - 1) < 0.08, String(t[2].ratio));
    assert.strictEqual(S.strategies.get(key).order, order);
  });
}

test('тест порядку виявляє хибний РК4 (h замість h/2 у k₂ і k₃)', () => {
  class BadRk4 extends S.StepStrategy {
    get key() { return 'bad'; }
    get name() { return 'bad'; }
    step(f, x, y, h) {
      const add = (s, k) => y.map((v, i) => v + s * k[i]);
      const k1 = f(x, y);
      const k2 = f(x + h, add(h, k1));
      const k3 = f(x + h, add(h, k2));
      const k4 = f(x + h, add(h, k3));
      return { y: y.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])), stages: [] };
    }
  }
  S.registerStrategy(new BadRk4());
  try {
    const t = S.orderTable(S.variant14(), 'bad', [40, 80, 160]);
    assert.ok(t[2].ratio < 3, String(t[2].ratio));
  } finally {
    S.strategies.delete('bad');
  }
});
