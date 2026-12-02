/* expression.js — розбір формул рекурсивним спуском (без eval).
   expr: term (('+'|'-') term)*; term: unary (('*'|'/') unary)*; unary: ('+'|'-') unary | power;
   power: atom ('^' unary)?; atom: число | x | y | pi | e | функція '(' expr ')' | '(' expr ')' */
(function (root) {
  'use strict';
  const S = root.Ode = root.Ode || {};
  const FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan, exp: Math.exp, ln: Math.log, log: Math.log,
    sqrt: Math.sqrt, abs: Math.abs
  };
  const CONSTS = { pi: Math.PI, e: Math.E };

  function tokenize(text) {
    const tokens = [];
    const re = /\s*(?:(\d+(?:[.,]\d*)?(?:[eE][+-]?\d+)?|[.,]\d+(?:[eE][+-]?\d+)?)|([a-z]+)|([-+*/^()]))/iy;
    const src = text.replace(/\s+$/, '').replace(/[·×]/g, '*').replace(/−/g, '-').replace(/²/g, '^2').replace(/³/g, '^3');
    while (re.lastIndex < src.length) {
      const at = re.lastIndex;
      const m = re.exec(src);
      if (!m) throw new SyntaxError('Незрозумілий символ «' + src.slice(at).trim()[0] + '»');
      if (m[1] !== undefined) tokens.push({ t: 'num', v: Number(m[1].replace(',', '.')) });
      else if (m[2] !== undefined) tokens.push({ t: 'id', v: m[2].toLowerCase() });
      else tokens.push({ t: 'op', v: m[3] });
    }
    return tokens;
  }

  /** @param {string[]} vars дозволені змінні, наприклад ['x', 'y'] */
  function compile(text, vars) {
    const tokens = tokenize(text);
    if (!tokens.length) throw new SyntaxError('Порожня формула');
    let pos = 0;
    const peek = (v) => pos < tokens.length && tokens[pos].t === 'op' && tokens[pos].v === v;
    const expect = (v) => {
      if (!peek(v)) throw new SyntaxError('Очікується «' + v + '»');
      pos++;
    };
    function expr() {
      let a = term();
      while (peek('+') || peek('-')) {
        const plus = tokens[pos++].v === '+';
        const l = a;
        const r = term();
        a = plus ? (s) => l(s) + r(s) : (s) => l(s) - r(s);
      }
      return a;
    }
    function term() {
      let a = unary();
      while (peek('*') || peek('/')) {
        const mul = tokens[pos++].v === '*';
        const l = a;
        const r = unary();
        a = mul ? (s) => l(s) * r(s) : (s) => l(s) / r(s);
      }
      return a;
    }
    function unary() {
      if (peek('-')) { pos++; const a = unary(); return (s) => -a(s); }
      if (peek('+')) { pos++; return unary(); }
      return power();
    }
    function power() {
      const a = atom();
      if (!peek('^')) return a;
      pos++;
      const b = unary(); // правоасоціативно: 2^3^2 = 2^9
      return (s) => Math.pow(a(s), b(s));
    }
    function atom() {
      const tok = tokens[pos++];
      if (!tok) throw new SyntaxError('Формула обірвана');
      if (tok.t === 'num') return () => tok.v;
      if (tok.t === 'id') {
        const i = vars.indexOf(tok.v);
        if (i >= 0) return (s) => s[i];
        if (Object.hasOwn(CONSTS, tok.v)) return () => CONSTS[tok.v];
        if (!Object.hasOwn(FUNCS, tok.v)) throw new SyntaxError('Невідоме ім’я «' + tok.v + '»');
        expect('(');
        const a = expr();
        expect(')');
        return (s) => FUNCS[tok.v](a(s));
      }
      if (tok.v === '(') { const a = expr(); expect(')'); return a; }
      throw new SyntaxError('Несподіваний символ «' + tok.v + '»');
    }
    const fn = expr();
    if (pos < tokens.length) throw new SyntaxError('Зайвий символ «' + tokens[pos].v + '» (множення пишіть через *)');
    return (...args) => fn(args);
  }

  Object.assign(S, { compile });
  if (typeof module !== 'undefined') module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
