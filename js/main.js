/* main.js — стан, події, таблиці та графіки */
(function () {
  'use strict';
  const S = window.Ode;
  const $ = (id) => document.getElementById(id);
  const SIZES = [5, 10, 20];
  const COLORS = { euler: '--c-euler', heun: '--c-heun', rk4: '--c-rk4' };
  const MARKERS = { euler: 'square', heun: 'ring', rk4: 'cross' };
  const color = (k) => COLORS[k] || '--c-extra';
  const mark = (k) => MARKERS[k] || 'dot';
  const keys = [...S.strategies.keys()];
  const state = { n: 5, problem: S.variant14(), methods: new Set(keys), tab: 'task' };
  const charts = {};

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sci = (v) => (v === null || v === undefined ? '—' : v === 0 ? '0' : v.toExponential(3).replace('.', ',').replace('-', '−'));
  const num = (v, k) => (v === null || v === undefined ? '—' : v.toFixed(k).replace('.', ','));
  const us = (v) => (v === null ? '—' : num(v * 1000, 2) + ' мкс');
  const active = () => keys.filter((k) => state.methods.has(k));

  function draw(id, spec) {
    if (!charts[id]) charts[id] = new S.Chart($(id));
    charts[id].draw(spec);
  }

  function exactSeries(problem) {
    if (!problem.exact) return [];
    const pts = [];
    for (let i = 0; i <= 200; i++) {
      const x = problem.x0 + (problem.x1 - problem.x0) * i / 200;
      pts.push([x, problem.exact(x)]);
    }
    return [{ color: '--c-exact', line: true, points: pts }];
  }

  function solutionSpec(problem, results) {
    return {
      xLabel: 'x', yLabel: 'y',
      series: exactSeries(problem).concat(results.map((r) => ({
        color: color(r.key), line: true, width: 1.5, marker: r.n <= 40 ? mark(r.key) : null, points: r.xs.map((x, i) => [x, r.ys[i][0]])
      })))
    };
  }

  /** Нульові похибки (зокрема в x₀) на логарифмічну вісь не потрапляють. */
  function errorSpec(results) {
    return {
      xLabel: 'x', yLabel: '|y(xᵢ) − yᵢ|', log: true,
      series: results.filter((r) => r.errors).map((r) => ({
        color: color(r.key), line: true, marker: r.n <= 40 ? mark(r.key) : null,
        points: r.xs.map((x, i) => [x, r.errors[i]]).filter((p) => p[1] > 0)
      }))
    };
  }

  function legend(id, list, exact) {
    $(id).innerHTML = (exact ? ['<span><i class="sw dot" style="--c:var(--c-exact)"></i>Точний розв’язок</span>'] : [])
      .concat(list.map((k) => '<span><i class="sw ' + mark(k) + '" style="--c:var(' + color(k) + ')"></i>' + esc(S.strategies.get(k).name) + '</span>')).join('');
  }

  const failText = (r) => '<td colspan="3" class="err">Переповнення біля x = ' + num(r.failed, 4) + '</td>';
  const metricCells = (r) => (r.failed !== null ? failText(r) : '<td>' + sci(r.maxError) + '</td><td>' + sci(r.endError) + '</td><td>' + us(r.time) + '</td>');

  /* ---------- Задача ---------- */
  function renderTask() {
    const p = state.problem;
    const results = active().map((k) => S.runMethod(p, k, state.n, true));
    $('title-task').textContent = p.title + '; n = ' + state.n + ', h = ' + String(+((p.x1 - p.x0) / state.n).toPrecision(6)).replace('.', ',');
    $('table-task').innerHTML = '<thead><tr><th>Метод</th><th>Макс. похибка</th><th>Похибка в кінці</th><th>Час</th></tr></thead><tbody>' +
      results.map((r) => '<tr><td>' + esc(r.name) + '</td>' + metricCells(r) + '</tr>').join('') + '</tbody>';
    draw('chart-sol', solutionSpec(p, results));
    legend('legend-task', active(), !!p.exact);
    $('err-panel').hidden = !p.exact;
    if (p.exact) draw('chart-err', errorSpec(results));
    const shown = results.filter((r) => r.n <= 200);
    const xs = shown.reduce((a, r) => (r.xs.length > a.length ? r.xs : a), []);
    $('table-nodes').innerHTML = '<thead><tr><th>x</th>' + (p.exact ? '<th>Точний</th>' : '') + shown.map((r) => '<th>' + esc(r.name) + '</th>').join('') + '</tr></thead><tbody>' +
      xs.map((x, i) => '<tr><td>' + num(x, 4) + '</td>' + (p.exact ? '<td>' + num(p.exact(x), 8) + '</td>' : '') +
        shown.map((r) => '<td>' + (r.ys[i] ? (Math.abs(r.ys[i][0]) < 1e6 ? num(r.ys[i][0], 8) : sci(r.ys[i][0])) : '—') + '</td>').join('') + '</tr>').join('') + '</tbody>';
  }

  /* ---------- 6 графіків ---------- */
  function renderAll() {
    const p = state.problem;
    const rows = [];
    SIZES.forEach((n) => {
      const results = active().map((k) => S.runMethod(p, k, n, true));
      draw('sol-' + n, solutionSpec(p, results));
      draw('err-' + n, errorSpec(results));
      results.forEach((r) => rows.push('<tr><td>' + n + '</td><td>' + esc(r.name) + '</td>' + metricCells(r) + '</tr>'));
    });
    $('title-all').textContent = p.title;
    legend('legend-all', active(), !!p.exact);
    $('table-all').innerHTML = '<thead><tr><th>n</th><th>Метод</th><th>Макс. похибка</th><th>Похибка в кінці</th><th>Час</th></tr></thead><tbody>' + rows.join('') + '</tbody>';
  }

  /* ---------- Порядок точності ---------- */
  function renderOrder() {
    const p = state.problem;
    const ns = [5, 10, 20, 40, 80, 160, 320];
    const list = active();
    $('order-note').hidden = !!p.exact;
    $('table-order').hidden = !p.exact;
    $('order-chart').hidden = !p.exact;
    if (!p.exact) return;
    const rows = [];
    const series = list.map((k) => {
      const t = S.orderTable(p, k, ns);
      t.forEach((r) => rows.push('<tr><td>' + esc(S.strategies.get(k).name) + '</td><td>' + r.n + '</td><td>' + sci(r.maxError) + '</td><td>' + num(r.ratioMax, 2) +
        '</td><td>' + sci(r.endError) + '</td><td>' + num(r.ratio, 2) + '</td><td>' + (r.ratio === null ? '' : 2 ** S.strategies.get(k).order) + '</td></tr>'));
      return { color: color(k), line: true, marker: mark(k), points: t.filter((r) => r.maxError > 0).map((r) => [Math.log2(r.n), r.maxError]) };
    });
    $('table-order').innerHTML = '<thead><tr><th>Метод</th><th>n</th><th>Макс. похибка</th><th>e(h)/e(h/2)</th><th>Похибка в кінці</th><th>e(h)/e(h/2)</th><th>Теорія</th></tr></thead><tbody>' + rows.join('') + '</tbody>';
    draw('chart-order', { xLabel: 'log₂ n', yLabel: 'макс. похибка', log: true, series });
    legend('legend-order', list, false);
  }

  /* ---------- Стійкість ---------- */
  function renderStability() {
    const p = S.stiffTest();
    SIZES.forEach((n) => draw('stab-' + n, solutionSpec(p, [S.runMethod(p, 'euler', n)])));
  }

  /* ---------- Лотка–Вольтерра ---------- */
  function renderLotka() {
    const read = (id) => Number($(id).value.replace(',', '.'));
    const p = { alpha: read('lv-a'), beta: read('lv-b'), delta: read('lv-d'), gamma: read('lv-g'), prey: read('lv-x'), predator: read('lv-y'), T: read('lv-t') };
    const n = read('lv-n');
    const bad = Object.values(p).some((v) => !(v > 0 && Number.isFinite(v))) || !Number.isInteger(n) || n < 1 || n > 10000;
    $('lv-msg').textContent = bad ? 'Усі параметри мають бути додатними, n — цілим від 1 до 10000.' : '';
    $('lv-msg').className = 'err';
    if (bad) return;
    const m = S.lotkaVolterra(p);
    const r = new S.OdeSolver(S.strategies.get('rk4')).solve(m.problem, n);
    const curve = (i) => r.xs.map((x, j) => [x, r.ys[j][i]]);
    draw('lv-time', { xLabel: 't', yLabel: 'чисельність', series: [{ color: '--c-rk4', line: true, points: curve(0) }, { color: '--c-euler', line: true, points: curve(1) }] });
    draw('lv-phase', {
      xLabel: 'жертви', yLabel: 'хижаки', series: [
        { color: '--c-heun', line: true, points: r.ys.map((y) => [y[0], y[1]]) },
        { color: '--c-exact', marker: 'cross', points: [m.equilibrium] },
        { color: '--c-extra', marker: 'dot', points: [r.ys[0]] }]
    });
    if (r.failed !== null) { $('lv-msg').textContent = 'Переповнення біля t = ' + num(r.failed, 3); return; }
    const v0 = m.invariant(r.ys[0]);
    const drift = Math.max(...r.ys.map((y) => Math.abs(m.invariant(y) - v0)));
    $('lv-msg').className = 'muted';
    $('lv-msg').textContent = Number.isFinite(drift)
      ? 'Рівновага: (' + num(m.equilibrium[0], 2) + '; ' + num(m.equilibrium[1], 2) + '). Найбільша зміна інваріанта V: ' + sci(drift) + '.'
      : 'Чисельність стала від’ємною: збільште n.';
  }

  /* ---------- Анімація ---------- */
  const anim = { frames: [], problem: null, key: 'rk4' };
  const player = new S.Player(showFrame);
  player.onState = () => {
    $('btn-play').textContent = player.timer ? 'Пауза' : 'Старт';
    $('anim-pos').max = Math.max(0, player.count - 1);
    $('anim-pos').value = player.index;
    $('anim-step').textContent = player.count ? 'Кадр ' + (player.index + 1) + ' з ' + player.count : '';
  };

  function loadAnimation() {
    const n = Math.min(state.n, 200);
    anim.key = $('anim-method').value;
    anim.problem = state.problem;
    const pts = [[state.problem.x0, state.problem.y0[0]]];
    const frames = [{ done: 1, stages: [], text: 'Початкова умова: y(' + num(state.problem.x0, 3) + ') = ' + num(pts[0][1], 4) }];
    const r = new S.OdeSolver(S.strategies.get(anim.key)).solve(state.problem, n, (s) => {
      for (let j = 1; j <= s.stages.length; j++) {
        frames.push({ done: pts.length, stages: s.stages.slice(0, j), h: s.h, text: 'Крок ' + (s.i + 1) + ': k' + j + ' = ' + num(s.stages[j - 1].k[0], 6) });
      }
      pts.push([s.x, s.y[0]]);
      frames.push({ done: pts.length, stages: [], text: 'Крок ' + (s.i + 1) + ': y(' + num(s.x, 4) + ') = ' + num(s.y[0], 6) });
    });
    if (r.failed !== null) frames[frames.length - 1].text += '. Далі переповнення біля x = ' + num(r.failed, 4);
    anim.frames = frames;
    anim.points = pts;
    $('anim-note').textContent = state.n > 200 ? 'Для анімації взято n = 200.' : '';
    legend('legend-anim', [anim.key], !!state.problem.exact);
    player.load(frames.length);
  }

  function showFrame(i) {
    const f = anim.frames[i];
    // Точна крива лише до поточної точки: межі осей перераховуються на кожному кадрі
    const last = anim.points[f.done - 1];
    const upto = Math.max(last[0], ...f.stages.map((s) => s.x));
    const exact = exactSeries(anim.problem).map((s) => Object.assign(s, { points: s.points.filter((p) => p[0] <= upto + 1e-12) }));
    const series = exact.concat([{ color: color(anim.key), line: true, marker: 'dot', points: anim.points.slice(0, f.done) }]);
    if (f.stages.length) {
      series.push({
        color: '--c-extra', marker: 'ring', labels: f.stages.map((_, j) => 'k' + '₁₂₃₄'[j]),
        points: f.stages.map((s) => [s.x, s.y[0]]),
        segments: f.stages.map((s) => [[s.x - f.h * 0.15, s.y[0] - s.k[0] * f.h * 0.15], [s.x + f.h * 0.15, s.y[0] + s.k[0] * f.h * 0.15]])
      });
    }
    draw('anim-chart', { xLabel: 'x', yLabel: 'y', series });
    $('anim-text').textContent = f.text;
  }

  /* ---------- Події ---------- */
  const RENDER = { task: renderTask, all: renderAll, anim: loadAnimation, order: renderOrder, stab: renderStability, lotka: renderLotka };

  function sync() {
    document.querySelectorAll('#seg-n button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === state.n)));
    document.querySelectorAll('[role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === state.tab)));
    Object.keys(RENDER).forEach((t) => { $('tab-' + t).hidden = t !== state.tab; });
    $('controls').hidden = state.tab === 'stab' || state.tab === 'lotka';
  }
  const render = () => RENDER[state.tab]();

  $('methods').innerHTML = keys.map((k) => '<label><input type="checkbox" data-method="' + k + '" checked> ' + esc(S.strategies.get(k).name) + '</label>').join('');
  $('anim-method').innerHTML = keys.map((k) => '<option value="' + k + '">' + esc(S.strategies.get(k).name) + '</option>').join('');
  $('anim-method').value = 'rk4';
  document.querySelectorAll('[data-method]').forEach((b) => b.addEventListener('change', () => {
    if (b.checked) state.methods.add(b.dataset.method); else state.methods.delete(b.dataset.method);
    render();
  }));
  $('seg-n').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.n = Number(b.dataset.v);
    $('in-n').value = state.n;
    sync();
    render();
  });
  document.querySelectorAll('[role=tab]').forEach((b) => b.addEventListener('click', () => {
    player.pause();
    state.tab = b.dataset.tab;
    sync();
    render();
  }));

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = $('form-msg');
    try {
      const field = (id, name) => {
        const raw = $(id).value.trim();
        let v;
        try { v = S.compile(raw, [])(); } catch (err) { throw new SyntaxError(name + ': ' + err.message); }
        if (!Number.isFinite(v)) throw new RangeError(name + ' має бути скінченним числом');
        return v;
      };
      const f = S.compile($('in-f').value, ['x', 'y']);
      const exactText = $('in-exact').value.trim();
      const exact = exactText ? S.compile(exactText, ['x']) : null;
      const x0 = field('in-x0', 'x₀');
      const y0 = field('in-y0', 'y₀');
      const x1 = field('in-x1', 'Кінець');
      const n = Number($('in-n').value);
      if (!Number.isInteger(n) || n < 1 || n > 10000) throw new RangeError('n має бути цілим від 1 до 10000');
      if (!Number.isFinite(f(x0, y0))) throw new RangeError('f(x₀, y₀) не визначено');
      if (exact && Math.abs(exact(x0) - y0) > 1e-9 * Math.max(1, Math.abs(y0))) throw new RangeError('Точний розв’язок не задовольняє початкову умову');
      state.problem = S.CauchyProblem.scalar({ title: 'y′ = ' + $('in-f').value.trim() + ', y(' + $('in-x0').value.trim() + ') = ' + $('in-y0').value.trim(), f, exact, x0, x1, y0 });
      state.n = n;
      msg.textContent = '';
      sync();
      render();
    } catch (err) {
      msg.textContent = err.message;
    }
  });
  $('btn-variant').addEventListener('click', () => {
    Object.entries({ 'in-f': 'x*y^2', 'in-exact': '2/(2-x^2)', 'in-x0': '0', 'in-y0': '1', 'in-x1': '1' }).forEach(([id, v]) => { $(id).value = v; });
    state.problem = S.variant14();
    $('form-msg').textContent = '';
    render();
  });
  $('btn-csv').addEventListener('click', () => {
    const csv = S.toCsv(state.problem, active().map((k) => S.runMethod(state.problem, k, state.n, false)));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = 'ode_n' + state.n + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('lv-form').addEventListener('submit', (e) => { e.preventDefault(); renderLotka(); });
  $('anim-method').addEventListener('change', loadAnimation);
  $('btn-play').addEventListener('click', () => (player.timer ? player.pause() : player.play()));
  $('btn-prev').addEventListener('click', () => { player.pause(); player.seek(player.index - 1); });
  $('btn-next').addEventListener('click', () => { player.pause(); player.seek(player.index + 1); });
  $('btn-reset').addEventListener('click', () => { player.pause(); player.seek(0); });
  $('anim-pos').addEventListener('input', () => {
    const target = Number($('anim-pos').value); // pause() перезаписує повзунок
    player.pause();
    player.seek(target);
  });
  const speed = () => { player.delay = 1000 / Number($('anim-speed').value); };
  $('anim-speed').addEventListener('input', speed);
  const redraw = () => Object.values(charts).forEach((c) => { if (c.spec) c.draw(c.spec); });
  window.addEventListener('resize', redraw);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
  speed();
  sync();
  render();
})();
