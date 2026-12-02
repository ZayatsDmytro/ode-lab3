/* methods.js — стратегії одного кроку (патерн Strategy) і розв'язувач задачі Коші.
   Розв'язок завжди вектор, тому ті самі методи працюють і для систем ОДУ. */
(function (root) {
  'use strict';
  const S = root.Ode = root.Ode || {};

  /** v + s·w покомпонентно. */
  const addScaled = (v, s, w) => v.map((a, i) => a + s * w[i]);

  /** Стратегія: робить один крок і повертає {y, stages}, де stages = [{x, y, k}]. */
  class StepStrategy {
    get key() { throw new Error('not implemented'); }
    get name() { throw new Error('not implemented'); }
    get order() { throw new Error('not implemented'); }
    // eslint-disable-next-line no-unused-vars
    step(f, x, y, h) { throw new Error('not implemented'); }
  }

  class EulerStrategy extends StepStrategy {
    get key() { return 'euler'; }
    get name() { return 'Ейлер'; }
    get order() { return 1; }

    step(f, x, y, h) {
      const k1 = f(x, y);
      return { y: addScaled(y, h, k1), stages: [{ x, y, k: k1 }] };
    }
  }

  class HeunStrategy extends StepStrategy {
    get key() { return 'heun'; }
    get name() { return 'Хойн'; }
    get order() { return 2; }

    step(f, x, y, h) {
      const k1 = f(x, y);
      const y2 = addScaled(y, h, k1); // прогноз методом Ейлера
      const k2 = f(x + h, y2);
      return {
        y: y.map((v, i) => v + h / 2 * (k1[i] + k2[i])),
        stages: [{ x, y, k: k1 }, { x: x + h, y: y2, k: k2 }]
      };
    }
  }

  class RungeKutta4Strategy extends StepStrategy {
    get key() { return 'rk4'; }
    get name() { return 'РК4'; }
    get order() { return 4; }

    step(f, x, y, h) {
      const k1 = f(x, y);
      const y2 = addScaled(y, h / 2, k1);
      const k2 = f(x + h / 2, y2);
      const y3 = addScaled(y, h / 2, k2);
      const k3 = f(x + h / 2, y3);
      const y4 = addScaled(y, h, k3);
      const k4 = f(x + h, y4);
      return {
        y: y.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])),
        stages: [{ x, y, k: k1 }, { x: x + h / 2, y: y2, k: k2 }, { x: x + h / 2, y: y3, k: k3 }, { x: x + h, y: y4, k: k4 }]
      };
    }
  }

  /** Реєстр стратегій: інтерфейс будує список методів звідси. */
  const strategies = new Map();
  function registerStrategy(s) { strategies.set(s.key, s); }
  [new EulerStrategy(), new HeunStrategy(), new RungeKutta4Strategy()].forEach(registerStrategy);

  /** Задача Коші y′ = f(x, y), y(x0) = y0 на [x0; x1]. f приймає і повертає вектор. */
  class CauchyProblem {
    constructor(p) {
      if (!(p.x1 > p.x0)) throw new RangeError('Кінець інтервалу має бути більшим за початок');
      this.f = p.f;
      this.x0 = p.x0;
      this.x1 = p.x1;
      this.y0 = p.y0;
      this.exact = p.exact || null; // скалярна функція x
      this.title = p.title || '';
    }

    /** Скалярна задача: f(x, y) — звичайна функція чисел. */
    static scalar(p) {
      return new CauchyProblem(Object.assign({}, p, { f: (x, y) => [p.f(x, y[0])], y0: [p.y0] }));
    }
  }

  class OdeSolver {
    constructor(strategy) { this.setStrategy(strategy); }

    setStrategy(strategy) { this.strategy = strategy; }

    /** @returns {{xs, ys, failed}} failed — вузол, де значення стало нескінченним, або null */
    solve(problem, n, onStep) {
      if (!Number.isInteger(n) || n < 1 || n > 10000) throw new RangeError('n має бути цілим від 1 до 10000');
      const h = (problem.x1 - problem.x0) / n;
      const xs = [problem.x0];
      const ys = [problem.y0.slice()];
      for (let i = 0; i < n; i++) {
        const r = this.strategy.step(problem.f, xs[i], ys[i], h);
        const x = i === n - 1 ? problem.x1 : problem.x0 + (i + 1) * h; // без накопичення похибки x
        if (!r.y.every(Number.isFinite)) return { xs, ys, failed: x };
        if (onStep) onStep({ i, h, stages: r.stages, x, y: r.y });
        xs.push(x);
        ys.push(r.y);
      }
      return { xs, ys, failed: null };
    }
  }

  const variant14 = () => CauchyProblem.scalar({
    title: 'Варіант 14: y′ = x·y², y(0) = 1',
    f: (x, y) => x * y * y, x0: 0, x1: 1, y0: 1, exact: (x) => 2 / (2 - x * x)
  });

  const stiffTest = () => CauchyProblem.scalar({
    title: 'Тест стійкості: y′ = −20y, y(0) = 1',
    f: (x, y) => -20 * y, x0: 0, x1: 1, y0: 1, exact: (x) => Math.exp(-20 * x)
  });

  Object.assign(S, {
    StepStrategy, EulerStrategy, HeunStrategy, RungeKutta4Strategy,
    strategies, registerStrategy, CauchyProblem, OdeSolver, variant14, stiffTest
  });
  if (typeof module !== 'undefined') module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
