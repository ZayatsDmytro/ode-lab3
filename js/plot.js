/* plot.js — автомасштаб осей і графіки на Canvas */
(function (root) {
  'use strict';
  const S = root.Ode = root.Ode || {};
  const PAD = 0.06;
  const LOG_FLOOR = 1e-17; // нуль не має логарифма

  /** Межі осі за min і max значень. Для log значення переводяться в десятковий логарифм. */
  function axisBounds(values, log) {
    let lo = Infinity;
    let hi = -Infinity;
    for (const raw of values) {
      if (!Number.isFinite(raw)) continue;
      const v = log ? Math.log10(Math.max(Math.abs(raw), LOG_FLOOR)) : raw;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    if (lo > hi) return { min: 0, max: 1 };
    let span = hi - lo;
    if (!(span > 1e-12 * Math.max(Math.abs(lo), Math.abs(hi)))) span = Math.abs(hi) * 0.2 || 1;
    return { min: lo - PAD * span, max: hi + PAD * span };
  }

  /** «Гарний» крок сітки: 1, 2 або 5 на степінь 10. */
  function niceStep(span, count) {
    const raw = span / count;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }

  /** Підпис поділки: великі й малі числа — у показниковій формі, щоб не обрізалися. */
  function tick(v) {
    const a = Math.abs(v);
    return a !== 0 && (a >= 1e5 || a < 1e-3) ? v.toExponential(1) : String(+v.toPrecision(6));
  }

  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const power10 = (e) => '10' + String(e).split('').map((c) => SUP[c]).join('');

  class Chart {
    constructor(canvas) {
      this.canvas = canvas;
      this.spec = null;
    }

    /**
     * spec: {xLabel, yLabel, log, intX, series: [{label, color, points: [[x, y]], line, marker, dash}], hline}
     */
    draw(spec) {
      this.spec = spec;
      const cv = this.canvas;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      const ratio = root.devicePixelRatio || 1;
      cv.width = Math.round(w * ratio);
      cv.height = Math.round(h * ratio);
      const c = cv.getContext('2d');
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      const css = getComputedStyle(document.documentElement);
      const col = (name) => css.getPropertyValue(name).trim();
      c.clearRect(0, 0, w, h);
      c.font = '12px system-ui, "Segoe UI", sans-serif';

      const xs = [];
      const ys = [];
      spec.series.forEach((s) => s.points.forEach((p) => { xs.push(p[0]); ys.push(p[1]); }));
      spec.series.forEach((s) => (s.segments || []).forEach((g) => g.forEach((p) => { xs.push(p[0]); ys.push(p[1]); })));
      if (spec.hline) ys.push(spec.hline.y);
      const bx = axisBounds(xs, false);
      const by = axisBounds(ys, spec.log);
      const L = 62;
      const R = 12;
      const T = 12;
      const B = 40;
      const ty = (v) => (spec.log ? Math.log10(Math.max(Math.abs(v), LOG_FLOOR)) : v);
      const px = (x) => L + (x - bx.min) / (bx.max - bx.min) * (w - L - R);
      const pt = (v) => h - B - (v - by.min) / (by.max - by.min) * (h - T - B);
      const py = (y) => pt(ty(y));

      c.strokeStyle = col('--grid');
      c.fillStyle = col('--muted');
      c.lineWidth = 1;
      let sx = niceStep(bx.max - bx.min, Math.max(3, w / 90));
      if (spec.intX) sx = Math.max(1, Math.round(sx));
      c.textAlign = 'center';
      c.textBaseline = 'top';
      for (let k = Math.ceil(bx.min / sx); k * sx <= bx.max; k++) {
        const x = k * sx;
        c.beginPath(); c.moveTo(px(x), T); c.lineTo(px(x), h - B); c.stroke();
        c.fillText(String(+x.toPrecision(8)), px(x), h - B + 5);
      }
      let sy = niceStep(by.max - by.min, 6);
      if (spec.log) sy = Math.max(1, Math.round(sy));
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      for (let k = Math.ceil(by.min / sy); k * sy <= by.max; k++) {
        const v = k * sy;
        c.beginPath(); c.moveTo(L, pt(v)); c.lineTo(w - R, pt(v)); c.stroke();
        c.fillText(spec.log ? power10(v) : tick(v), L - 6, pt(v));
      }
      c.strokeStyle = col('--muted');
      c.strokeRect(L, T, w - L - R, h - T - B);
      c.textAlign = 'center';
      c.fillText(spec.xLabel, (L + w - R) / 2, h - 9);
      c.save();
      c.translate(11, (T + h - B) / 2);
      c.rotate(-Math.PI / 2);
      c.fillText(spec.yLabel, 0, 0);
      c.restore();

      c.save();
      c.beginPath();
      c.rect(L, T, w - L - R, h - T - B);
      c.clip();
      if (spec.hline) {
        c.setLineDash([3, 4]);
        c.strokeStyle = col('--muted');
        c.beginPath(); c.moveTo(L, py(spec.hline.y)); c.lineTo(w - R, py(spec.hline.y)); c.stroke();
        c.setLineDash([]);
        c.textAlign = 'right';
        c.fillText(spec.hline.label, w - R - 4, py(spec.hline.y) - 8);
      }
      for (const s of spec.series) {
        const color = col(s.color);
        const pts = s.points.filter((p) => Number.isFinite(p[1]));
        c.strokeStyle = color;
        c.fillStyle = color;
        c.lineWidth = s.width || 2;
        if (s.line) {
          c.setLineDash(s.dash || []);
          c.beginPath();
          pts.forEach((p, i) => (i ? c.lineTo(px(p[0]), py(p[1])) : c.moveTo(px(p[0]), py(p[1]))));
          c.stroke();
          c.setLineDash([]);
        }
        // Відрізки (наприклад, дотичні k₁…k₄): масиви [[x1, y1], [x2, y2]]
        (s.segments || []).forEach(([p, q]) => {
          c.beginPath(); c.moveTo(px(p[0]), py(p[1])); c.lineTo(px(q[0]), py(q[1])); c.stroke();
        });
        if (s.labels) {
          c.textAlign = 'left';
          c.font = '600 15px system-ui, "Segoe UI", sans-serif';
          pts.forEach((p, i) => c.fillText(s.labels[i], px(p[0]) - 6, py(p[1]) + (i === 1 ? 20 : -20)));
        }
        if (s.marker) pts.forEach((p) => marker(c, s.marker, px(p[0]), py(p[1])));
      }
      c.restore();
      this.view = { L, R, T, B, w, h, px, py };
    }
  }

  function marker(c, type, x, y) {
    c.beginPath();
    if (type === 'dot') { c.arc(x, y, 3, 0, 7); c.fill(); }
    if (type === 'ring') { c.arc(x, y, 4.5, 0, 7); c.stroke(); }
    if (type === 'square') c.strokeRect(x - 4, y - 4, 8, 8);
    if (type === 'cross') { c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.moveTo(x + 5, y - 5); c.lineTo(x - 5, y + 5); c.stroke(); }
  }

  Object.assign(S, { axisBounds, niceStep, power10, Chart });
  if (typeof module !== 'undefined') module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
