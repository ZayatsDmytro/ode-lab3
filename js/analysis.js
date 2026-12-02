/* analysis.js — похибки, порядок точності, час, CSV */
(function (root) {
  'use strict';
  const S = root.Ode = root.Ode || {};

  /** Медіана часу (мс) п'яти пачок запусків: один розв'язок триває мікросекунди. */
  function measure(fn) {
    const times = [];
    let batch = 1;
    while (times.length < 5) {
      const t0 = performance.now();
      for (let i = 0; i < batch; i++) fn();
      const dt = performance.now() - t0;
      if (dt < 2 && batch < 8192) { batch *= 2; continue; }
      times.push(dt / batch);
    }
    return times.sort((a, b) => a - b)[2];
  }

  function runMethod(problem, key, n, withTime) {
    const strategy = S.strategies.get(key);
    const solver = new S.OdeSolver(strategy);
    const r = solver.solve(problem, n);
    const errors = problem.exact ? r.xs.map((x, i) => Math.abs(problem.exact(x) - r.ys[i][0])) : null;
    return Object.assign(r, {
      key, name: strategy.name, n, errors,
      maxError: errors && r.failed === null ? Math.max(...errors) : null,
      endError: errors && r.failed === null ? errors[errors.length - 1] : null,
      time: withTime && r.failed === null ? measure(() => solver.solve(problem, n)) : null
    });
  }

  /** Відношення e(h)/e(h/2) для послідовності n з подвоєнням; ratio — за похибкою в кінці, ratioMax — за максимальною.
   *  На варіанті 14 похибка РК4 в точці x = 1 змінює знак при n ≈ 60, тому надійнішою є ratioMax. */
  function orderTable(problem, key, ns) {
    const runs = ns.map((n) => runMethod(problem, key, n, false));
    return runs.map((r, i) => ({
      n: r.n, endError: r.endError, maxError: r.maxError,
      ratio: i ? runs[i - 1].endError / r.endError : null,
      ratioMax: i ? runs[i - 1].maxError / r.maxError : null
    }));
  }

  function toCsv(problem, results) {
    const lines = [['x'].concat(problem.exact ? ['exact'] : [], results.map((r) => r.key),
      problem.exact ? results.map((r) => 'error_' + r.key) : []).join(',')];
    const longest = results.reduce((a, r) => (r.xs.length > a.length ? r.xs : a), []);
    longest.forEach((x, i) => {
      const val = (r, v) => (i < r.xs.length ? v : '');
      lines.push([x].concat(problem.exact ? [problem.exact(x)] : [], results.map((r) => val(r, r.ys[i] && r.ys[i][0])),
        problem.exact ? results.map((r) => val(r, r.errors[i])) : []).join(','));
    });
    return lines.join('\n') + '\n';
  }

  /** Лотка–Вольтерра: x′ = αx − βxy, y′ = δxy − γy. V = δx − γ ln x + βy − α ln y зберігається. */
  function lotkaVolterra(p) {
    const problem = new S.CauchyProblem({
      title: 'Хижак–жертва', x0: 0, x1: p.T, y0: [p.prey, p.predator],
      f: (t, [u, v]) => [p.alpha * u - p.beta * u * v, p.delta * u * v - p.gamma * v]
    });
    const invariant = ([u, v]) => p.delta * u - p.gamma * Math.log(u) + p.beta * v - p.alpha * Math.log(v);
    return { problem, invariant, equilibrium: [p.gamma / p.delta, p.alpha / p.beta] };
  }

  Object.assign(S, { measure, runMethod, orderTable, toCsv, lotkaVolterra });
  if (typeof module !== 'undefined') module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
