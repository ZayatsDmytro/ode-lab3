const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/methods.js');
require('../js/analysis.js');
const P = { alpha: 1, beta: 0.1, delta: 0.075, gamma: 1.5, prey: 10, predator: 5, T: 30 };
const drift = (key, n) => {
  const m = S.lotkaVolterra(P);
  const r = new S.OdeSolver(S.strategies.get(key)).solve(m.problem, n);
  const v0 = m.invariant(r.ys[0]);
  return Math.max(...r.ys.map((y) => Math.abs(m.invariant(y) - v0)));
};

test('РК4 зберігає інваріант, Ейлер — ні', () => {
  assert.ok(drift('rk4', 3000) < 1e-6);
  assert.ok(drift('euler', 3000) > 1e-2);
});

test('рівновага нерухома', () => {
  const { equilibrium } = S.lotkaVolterra(P);
  const m = S.lotkaVolterra(Object.assign({}, P, { prey: equilibrium[0], predator: equilibrium[1] }));
  const y = new S.OdeSolver(S.strategies.get('rk4')).solve(m.problem, 300).ys.at(-1);
  assert.ok(Math.abs(y[0] - 20) < 1e-9 && Math.abs(y[1] - 10) < 1e-9);
});
