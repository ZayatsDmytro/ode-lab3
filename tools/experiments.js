/* Таблиці для звіту: node tools/experiments.js */
const fs = require('node:fs');
const path = require('node:path');
const S = require('../js/methods.js');
require('../js/analysis.js');
const p = S.variant14();
const keys = [...S.strategies.keys()];
for (let i = 0; i < 2000; i++) keys.forEach((k) => S.runMethod(p, k, 20, false));
const out = { node: process.version, rows: [], order: {}, reference: null, signed: [], stability: {}, lotka: {} };
for (const n of [5, 10, 20]) {
  for (const k of keys) {
    const r = S.runMethod(p, k, n, true);
    out.rows.push({ n, method: r.name, maxError: r.maxError, endError: r.endError, timeUs: r.time * 1000 });
  }
}
const ns = [5, 10, 20, 40, 80, 160, 320];
keys.forEach((k) => { out.order[k] = S.orderTable(p, k, ns); });
out.signed = ns.map((n) => ({ n, end: S.runMethod(p, 'rk4', n).ys[n][0] - p.exact(1) }));
const ref = S.CauchyProblem.scalar({ f: (x, y) => y, x0: 0, x1: 1, y0: 1, exact: Math.exp });
out.reference = S.orderTable(ref, 'rk4', [5, 10, 20, 40, 80]);

class BadRk4 extends S.StepStrategy {
  get key() { return 'bad'; }
  get name() { return 'РК4 з h замість h/2'; }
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
out.bad = S.orderTable(p, 'bad', ns);
S.strategies.delete('bad');
[5, 10, 20].forEach((n) => { out.stability[n] = S.runMethod(S.stiffTest(), 'euler', n).ys.map((y) => y[0]); });
const L = { alpha: 1, beta: 0.1, delta: 0.075, gamma: 1.5, prey: 10, predator: 5, T: 30 };
for (const k of keys) {
  const m = S.lotkaVolterra(L);
  const r = new S.OdeSolver(S.strategies.get(k)).solve(m.problem, 3000);
  const v0 = m.invariant(r.ys[0]);
  out.lotka[k] = Math.max(...r.ys.map((y) => Math.abs(m.invariant(y) - v0)));
}
fs.writeFileSync(path.join(__dirname, '../data/results.json'), JSON.stringify(out, null, 2) + '\n');
console.table(out.rows);
console.log(JSON.stringify(out.bad.map((r) => r.ratioMax)), out.lotka, JSON.stringify(out.reference.map((r) => r.ratio)));
