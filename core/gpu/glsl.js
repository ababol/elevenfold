// Turns the game's drawing programs (GLSL ES 3.00, as three.js puts them together) into WGSL, the language WebGPU speaks.
//   translate(vertexSource, fragmentSource) gives {vs, fs, attributes, uniforms, samplers, blocks, usesHeight, points}
//   vs(kinds) and fs() give the finished text. kinds: how each attribute arrives ('f' as numbers, 'u' or 'i' as whole numbers that become numbers here, because WebGPU doesn't do that itself)
// It reads a program properly (macros, then a tree with the type of everything), because WGSL needs the types: it converts nothing by itself, has no ?:, no assignment inside an expression, no functions of the same name and no out parameters.
// Nothing here knows the game. What a program doesn't use is left out.

/* ---------- words ---------- */
const WORD = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|([A-Za-z_]\w*)|((?:\d+\.\d*|\.\d+|\d+(?=[eE]))(?:[eE][+-]?\d+)?[fF]?|0[xX][\da-fA-F]+[uU]?|\d+[uU]?)|(<<=|>>=|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\^\^|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|[-+*\/%<>=!&|^~?:;,.(){}\[\]#])/y;
const words = text => { const out = []; WORD.lastIndex = 0; while (WORD.lastIndex < text.length) { const at = WORD.lastIndex, m = WORD.exec(text); if (!m) throw Error('GLSL: what is this? ' + text.slice(at, at + 40)); const w = m[1] ?? m[2] ?? m[3]; if (w !== undefined) out.push(w); } return out; };
const kept = new Map(), wordsOf = line => { let l = kept.get(line); if (!l) { if (kept.size > 20000) kept.clear(); kept.set(line, l = words(line)); } return l; };
const NAME = /^[A-Za-z_]/;

/* ---------- macros ---------- */
function expand(list, macros, hidden) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const w = list[i], m = NAME.test(w) && !hidden?.has(w) ? macros.get(w) : undefined; if (!m) { out.push(w); continue; }
    const deeper = new Set(hidden); deeper.add(w);
    if (!m.args) { for (const q of expand(m.body, macros, deeper)) out.push(q); continue; }
    if (list[i + 1] !== '(') { out.push(w); continue; }
    const args = [[]]; let depth = 1, j = i + 2; for (; j < list.length && depth; j++) { const q = list[j]; if (q === '(' || q === '[') depth++; else if (q === ')' || q === ']') { depth--; if (!depth) break; } if (q === ',' && depth === 1) args.push([]); else args.at(-1).push(q); }
    const given = args.map(a => expand(a, macros, hidden)), body = []; for (const q of m.body) { const k = m.args.indexOf(q); if (k < 0) body.push(q); else body.push(...given[k] || []); }
    for (const q of expand(body, macros, deeper)) out.push(q); i = j;
  }
  return out;
}
function truth(list, macros) { // the condition of an #if
  const flat = []; for (let i = 0; i < list.length; i++) if (list[i] === 'defined') { const p = list[i + 1] === '(', name = list[i + (p ? 2 : 1)]; flat.push(macros.has(name) ? '1' : '0'); i += p ? 3 : 1; } else flat.push(list[i]);
  const w = expand(flat, macros).map(q => NAME.test(q) ? '0' : q); let i = 0; const LEVELS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  const unary = () => { const q = w[i++]; if (q === '!') return +!unary(); if (q === '-') return -unary(); if (q === '+') return unary(); if (q === '(') { const v = level(0); i++; return v; } return Number(q.replace(/[uU]$/, '')); };
  const level = n => { if (n === LEVELS.length) return unary(); let a = level(n + 1); while (LEVELS[n].includes(w[i])) { const o = w[i++], b = level(n + 1); a = {'||': () => +(!!a || !!b), '&&': () => +(!!a && !!b), '|': () => a | b, '^': () => a ^ b, '&': () => a & b, '==': () => +(a === b), '!=': () => +(a !== b), '<': () => +(a < b), '>': () => +(a > b), '<=': () => +(a <= b), '>=': () => +(a >= b), '<<': () => a << b, '>>': () => a >> b, '+': () => a + b, '-': () => a - b, '*': () => a * b, '/': () => Math.trunc(a / b), '%': () => a % b}[o](); } return a; };
  return !!level(0);
}
function preprocess(text) {
  const macros = new Map([['__VERSION__', {body: ['300']}], ['GL_ES', {body: ['1']}]]), out = [], on = [{now: true, been: true}]; let run = [];
  const flush = () => { if (run.length) { for (const w of expand(run, macros)) out.push(w); run = []; } };
  text = text.replace(/\\\r?\n/g, ' ').replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]+/g, ' '));
  for (const line of text.split('\n')) {
    const m = /^\s*#\s*(\w*)\s*(.*)$/.exec(line); if (!m) { if (on.at(-1).now) for (const w of wordsOf(line)) run.push(w); continue; }
    const [, what, more] = m, above = on.length > 1 ? on.at(-2).now : true; flush();
    if (what === 'ifdef' || what === 'ifndef') { const has = macros.has(more.trim().split(/\W/)[0]), yes = on.at(-1).now && has === (what === 'ifdef'); on.push({now: yes, been: yes}); }
    else if (what === 'if') { const yes = on.at(-1).now && truth(wordsOf(more), macros); on.push({now: yes, been: yes}); }
    else if (what === 'elif') { const o = on.at(-1); o.now = above && !o.been && truth(wordsOf(more), macros); o.been ||= o.now; }
    else if (what === 'else') { const o = on.at(-1); o.now = above && !o.been; o.been = true; }
    else if (what === 'endif') on.pop();
    else if (on.at(-1).now) {
      if (what === 'define') { const d = /^(\w+)(\(([^)]*)\))?\s*(.*)$/.exec(more); macros.set(d[1], {args: d[2] ? d[3].split(',').map(s => s.trim()).filter(Boolean) : null, body: wordsOf(d[4])}); }
      else if (what === 'undef') macros.delete(more.trim()); else if (what === 'error') throw Error('GLSL: ' + more);
    }
  }
  flush(); return out;
}

/* ---------- types ---------- */
const VEC = /^([biu]?)vec([234])$/, MAT = /^mat([234])(?:x([234]))?$/, SAMPLER = /^([iu]?)sampler(2D|3D|Cube|2DArray|2DShadow|CubeShadow|2DArrayShadow)$/;
const SCALAR = {float: 'f32', int: 'i32', uint: 'u32', bool: 'bool'}, OF = {'': 'float', b: 'bool', i: 'int', u: 'uint'}, PRE = {float: '', bool: 'b', int: 'i', uint: 'u'};
const info = new Map(), look = t => { let r = info.get(t); if (!r) { let m; if (SCALAR[t]) r = {k: 'scalar', of: t, n: 1}; else if (m = VEC.exec(t)) r = {k: 'vec', of: OF[m[1]], n: +m[2]}; else if (m = MAT.exec(t)) r = {k: 'mat', of: 'float', c: +m[1], r: +(m[2] || m[1])}; else if (SAMPLER.test(t)) r = {k: 'sampler', shape: SAMPLER.exec(t)[2], of: OF[SAMPLER.exec(t)[1]]}; else if (t.endsWith(']')) { const i = t.lastIndexOf('['); r = {k: 'array', of: t.slice(0, i), n: +t.slice(i + 1, -1)}; } else if (t === 'void') r = {k: 'void'}; else r = {k: 'struct'}; info.set(t, r); } return r; };
const vecOf = (of, n) => n === 1 ? of : PRE[of] + 'vec' + n, matOf = (c, r) => c === r ? 'mat' + c : `mat${c}x${r}`;
const wgsl = t => { const i = look(t); return i.k === 'scalar' ? SCALAR[t] : i.k === 'vec' ? i.of === 'bool' ? `vec${i.n}<bool>` : `vec${i.n}${{float: 'f', int: 'i', uint: 'u'}[i.of]}` : i.k === 'mat' ? `mat${i.c}x${i.r}f` : i.k === 'array' ? `array<${wgsl(i.of)},${i.n}>` : i.k === 'struct' ? 'S_' + t : t; };
const TEXTURE = {'2D': 'texture_2d', '3D': 'texture_3d', Cube: 'texture_cube', '2DArray': 'texture_2d_array'};
const isType = (w, structs) => w in SCALAR || VEC.test(w) || MAT.test(w) || SAMPLER.test(w) || w === 'void' || structs.has(w);

/* ---------- the tree ---------- */
const QUAL = new Set(['const', 'in', 'out', 'inout', 'uniform', 'flat', 'smooth', 'centroid', 'highp', 'mediump', 'lowp', 'invariant', 'precise', 'layout', 'attribute', 'varying', 'readonly']);
const RANK = {'||': 1, '^^': 2, '&&': 3, '|': 4, '^': 5, '&': 6, '==': 7, '!=': 7, '<': 8, '>': 8, '<=': 8, '>=': 8, '<<': 9, '>>': 9, '+': 10, '-': 10, '*': 11, '/': 11, '%': 11}, SET = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
const LIKE_ARG = new Set('radians degrees sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh pow exp log exp2 log2 sqrt inversesqrt abs sign floor trunc round roundEven ceil fract mod min max clamp mix normalize faceforward reflect refract dFdx dFdy fwidth matrixCompMult inverse not'.split(' '));
const COMPARE = {lessThan: '<', lessThanEqual: '<=', greaterThan: '>', greaterThanEqual: '>=', equal: '==', notEqual: '!='};
const BUILT = new Set([...LIKE_ARG, ...Object.keys(COMPARE), ...'step smoothstep length distance dot cross any all transpose determinant outerProduct isnan isinf texture textureLod textureGrad texelFetch textureSize textureProj textureOffset textureLodOffset floatBitsToInt floatBitsToUint intBitsToFloat uintBitsToFloat packHalf2x16 unpackHalf2x16 packUnorm4x8 unpackUnorm4x8 modf'.split(' ')]);
const GIVEN = {gl_Position: 'vec4', gl_PointSize: 'float', gl_VertexID: 'int', gl_InstanceID: 'int', gl_FragCoord: 'vec4', gl_FrontFacing: 'bool', gl_PointCoord: 'vec2', gl_FragDepth: 'float'};

function parse(w) {
  let i = 0; const structs = new Map(), funcs = new Map(), globals = new Map(), scopes = [globals]; let uses = null, returns = null;
  const fail = m => { throw Error(`GLSL: ${m} at "${w.slice(Math.max(0, i - 14), i + 10).join(' ')}"`); }, need = q => { if (w[i++] !== q) { i--; fail(`expected ${q}`); } }, eat = q => w[i] === q && (i++, true);
  const find = name => { for (let k = scopes.length - 1; k >= 0; k--) { const s = scopes[k].get(name); if (s) return s; } if (GIVEN[name]) { const s = {name, t: GIVEN[name], given: true, global: true}; globals.set(name, s); return s; } return null; };
  const qualifiers = () => { const q = new Set(); while (QUAL.has(w[i])) { if (w[i] === 'layout') { i++; let d = 0; do { if (w[i] === '(') d++; if (w[i] === ')') d--; i++; } while (d); q.add('layout'); } else q.add(w[i++]); } return q; };
  const constant = e => { if (e.k === 'num') return parseFloat(e.v); if (e.k === 'id' && e.s.is === 'const' && e.s.init) return constant(e.s.init); if (e.k === 'bin') { const a = constant(e.a), b = constant(e.b); return {'+': a + b, '-': a - b, '*': a * b, '/': e.t === 'int' ? Math.trunc(a / b) : a / b, '%': a % b}[e.o]; } if (e.k === 'un') { const a = constant(e.a); return e.o === '-' ? -a : a; } if (e.k === 'new' && e.args.length === 1 && look(e.t).k === 'scalar') { const v = constant(e.args[0]); return e.t === 'int' || e.t === 'uint' ? Math.trunc(v) : v; } return NaN; };
  const dims = t => { const l = []; while (eat('[')) { if (eat(']')) { l.push(-1); continue; } const n = constant(expr()); if (Number.isNaN(n)) fail('a length that is not constant'); l.push(n); need(']'); } for (const n of l.reverse()) t += `[${n}]`; return t; };
  const primary = () => {
    const q = w[i]; if (q === '(') { i++; const e = comma(); need(')'); return e; } if (/^[\d.]/.test(q)) { i++; const hex = /^0[xX]/.test(q), t = !hex && /[.eE]|[fF]$/.test(q) ? 'float' : /[uU]$/.test(q) ? 'uint' : 'int'; return {k: 'num', v: q.replace(hex ? /[uU]$/ : /[uUfF]$/, ''), t}; }
    if (q === 'true' || q === 'false') { i++; return {k: 'bool', v: q, t: 'bool'}; } if (!NAME.test(q)) fail('an expression'); i++;
    if (isType(q, structs)) { let t = dims(q); need('('); const args = list(); if (t.endsWith('[-1]')) t = t.slice(0, -4) + `[${args.length}]`; return {k: 'new', t, args}; }
    if (w[i] === '(') { i++; return call(q, list()); }
    const s = find(q); if (!s) { i--; fail(`"${q}" is not known`); } if (s.global) uses?.vars.add(s); return {k: 'id', s, t: s.t};
  };
  const list = () => { const a = []; if (eat(')')) return a; if (w[i] === 'void' && w[i + 1] === ')') { i += 2; return a; } do a.push(assign()); while (eat(',')); need(')'); return a; };
  const call = (name, args) => {
    const all = funcs.get(name), sig = args.map(a => a.t); if (all) { const f = all.find(f => f.params.length === args.length && f.params.every((p, k) => p.t === sig[k])); if (f) { uses?.funcs.add(f); return {k: 'call', f, args, t: f.t}; } if (!BUILT.has(name)) fail(`${name}(${sig}) is not known`); }
    if (!BUILT.has(name)) fail(`${name}() is not known`); let t; const a = look(sig[0]);
    if (LIKE_ARG.has(name)) t = name === 'atan' || name === 'pow' ? sig[0] : sig.length > 1 && a.n === 1 && a.k === 'scalar' && look(sig[1]).k === 'vec' ? sig[1] : sig[0]; else if (COMPARE[name]) t = vecOf('bool', a.n);
    else if (name === 'step') t = sig[1]; else if (name === 'smoothstep') t = sig[2]; else if (/^(length|distance|dot|determinant)$/.test(name)) t = 'float'; else if (name === 'cross') t = 'vec3'; else if (name === 'any' || name === 'all') t = 'bool'; else if (name === 'transpose') t = matOf(a.r, a.c); else if (name === 'outerProduct') t = matOf(look(sig[1]).n, a.n);
    else if (name === 'isnan' || name === 'isinf') t = vecOf('bool', a.n); else if (name === 'textureSize') t = a.shape === '2D' || a.shape === 'Cube' ? 'ivec2' : 'ivec3'; else if (/^tex/.test(name)) t = vecOf(a.of, 4); else if (name === 'floatBitsToInt') t = vecOf('int', a.n); else if (name === 'floatBitsToUint') t = vecOf('uint', a.n); else if (/BitsToFloat$/.test(name)) t = vecOf('float', a.n);
    else if (/^pack/.test(name)) t = 'uint'; else if (name === 'unpackHalf2x16') t = 'vec2'; else if (name === 'unpackUnorm4x8') t = 'vec4'; else if (name === 'modf') t = sig[0]; else fail(`${name}() is not known`);
    return {k: 'built', name, args, t};
  };
  const after = () => {
    let e = primary(); for (;;) {
      if (eat('.')) { const f = w[i++], o = look(e.t); if (o.k === 'struct') { const m = structs.get(e.t)?.find(m => m.name === f); if (!m) fail(`no member ${f}`); e = {k: 'dot', a: e, f, t: m.t}; } else if (f === 'length' && o.k === 'array') { need('('); need(')'); e = {k: 'num', v: String(o.n), t: 'int'}; } else { const s = f.replace(/[rgbastpq]/g, c => 'xyzwxyzw'['rgbastpq'.indexOf(c)]); if (o.k === 'scalar') { e = {k: 'new', t: vecOf(o.of, s.length), args: [e]}; } else e = {k: 'swz', a: e, f: s, t: vecOf(o.of, s.length)}; } }
      else if (eat('[')) { const x = comma(); need(']'); const o = look(e.t); e = {k: 'at', a: e, x, t: o.k === 'array' ? o.of : o.k === 'mat' ? vecOf('float', o.r) : o.of, n: constantOr(x)}; }
      else if (w[i] === '++' || w[i] === '--') e = {k: 'post', o: w[i++][0], a: e, t: e.t}; else return e;
    }
  };
  const constantOr = x => { try { return constant(x); } catch { return NaN; } };
  const unary = () => { const q = w[i]; if (q === '-' || q === '+' || q === '!' || q === '~') { i++; const a = unary(); return q === '+' ? a : {k: 'un', o: q, a, t: a.t}; } if (q === '++' || q === '--') { i++; const a = unary(); return {k: 'pre', o: q[0], a, t: a.t}; } return after(); };
  const typeOf = (o, a, b) => { if (RANK[o] < 9 && RANK[o] !== 4 && RANK[o] !== 5 && RANK[o] !== 6) return 'bool'; const A = look(a), B = look(b); if (o === '*') { if (A.k === 'mat' && B.k === 'vec') return vecOf('float', A.r); if (A.k === 'vec' && B.k === 'mat') return vecOf('float', B.c); if (A.k === 'mat' && B.k === 'mat') return matOf(B.c, A.r); } return A.k === 'scalar' ? b : a; };
  const binary = r => { let a = unary(); for (;;) { const o = w[i], k = RANK[o]; if (!k || k < r) return a; i++; const b = binary(k + 1); a = {k: 'bin', o, a, b, t: typeOf(o, a.t, b.t)}; } };
  const assign = () => { const a = binary(1); if (eat('?')) { const b = comma(); need(':'); const c = assign(); return {k: 'if?', a, b, c, t: b.t}; } if (SET.has(w[i])) { const o = w[i++], b = assign(); return {k: 'set', o, a, b, t: a.t}; } return a; };
  const expr = () => assign(), comma = () => { let e = assign(); while (eat(',')) { const b = assign(); e = {k: ',', a: e, b, t: b.t}; } return e; };
  const init = t => { if (w[i] === '{') fail('a list'); return assign(); };
  const variables = (base, is, q) => { const out = []; do { const name = w[i++]; let t = dims(base), e = null; if (eat('=')) e = init(t); if (t.endsWith('[-1]')) t = e.t; const s = {name, t, is, init: e, flat: q?.has('flat'), global: scopes.length === 1, n: scopes.length}; scopes.at(-1).set(name, s); out.push(s); } while (eat(',')); need(';'); return out; };
  const block = () => { scopes.push(new Map()); const l = []; while (!eat('}')) { const s = statement(); if (s) l.push(s); } scopes.pop(); return {k: 'block', l}; };
  const simple = () => { const at = i, q = qualifiers(); if (q.size || isType(w[i], structs) && w[i + 1] !== '(' && !(w[i + 1] === '[' && arrayNew(i))) { const t = dims(w[i++]); return {k: 'var', l: variables(t, q.has('const') ? 'const' : 'local', q)}; } i = at; const e = comma(); need(';'); return {k: 'do', e}; };
  const arrayNew = at => { let d = 0, j = at + 1; do { if (w[j] === '[') d++; if (w[j] === ']') d--; j++; } while (d); return w[j] === '('; };
  const statement = () => {
    const q = w[i]; if (q === ';') { i++; return null; } if (q === '{') { i++; return block(); }
    if (q === 'if') { i++; need('('); const c = comma(); need(')'); const a = inner(); let b = null; if (eat('else')) b = inner(); return {k: 'if', c, a, b}; }
    if (q === 'for') { i++; need('('); scopes.push(new Map()); const a = w[i] === ';' ? (i++, null) : simple(), c = w[i] === ';' ? null : comma(); need(';'); const n = w[i] === ')' ? null : comma(); need(')'); const b = inner(); scopes.pop(); return {k: 'for', a, c, n, b}; }
    if (q === 'while') { i++; need('('); const c = comma(); need(')'); return {k: 'for', a: null, c, n: null, b: inner()}; }
    if (q === 'do') { i++; const b = inner(); need('while'); need('('); const c = comma(); need(')'); need(';'); return {k: 'until', b, c}; }
    if (q === 'return') { i++; const e = w[i] === ';' ? null : comma(); need(';'); return {k: 'return', e}; } if (q === 'break' || q === 'continue' || q === 'discard') { i++; need(';'); return {k: q}; } if (q === 'switch') fail('switch'); return simple();
  };
  const inner = () => { scopes.push(new Map()); const s = statement(); scopes.pop(); return s?.k === 'block' ? s : {k: 'block', l: s ? [s] : []}; };
  const members = () => { const l = []; while (!eat('}')) { qualifiers(); const base = w[i++]; do { const name = w[i++]; l.push({name, t: dims(base)}); } while (eat(',')); need(';'); } return l; };
  const order = [];
  while (i < w.length) {
    if (eat(';')) continue; if (w[i] === 'precision') { while (w[i++] !== ';'); continue; }
    if (w[i] === 'struct') { i++; const name = w[i++]; need('{'); structs.set(name, members()); if (!eat(';')) variables(name, 'global', null); continue; }
    const q = qualifiers(); if (eat(';')) continue; const base = w[i++]; if (w[i] === '{') fail('a block of uniforms'); if (!isType(base, structs)) { i--; fail('a type'); } const t = dims(base);
    if (w[i + 1] === '(') {
      const name = w[i]; i += 2; const params = []; if (!eat(')')) { if (w[i] === 'void' && w[i + 1] === ')') i += 2; else { do { const q2 = qualifiers(), pt = dims(w[i++]), pn = NAME.test(w[i]) ? w[i++] : '_' + params.length; params.push({name: pn, t: dims(pt), is: 'param', way: q2.has('inout') ? 'inout' : q2.has('out') ? 'out' : 'in', n: 1}); } while (eat(',')); need(')'); } }
      let all = funcs.get(name); if (!all) funcs.set(name, all = []); let f = all.find(f => f.params.length === params.length && f.params.every((p, k) => p.t === params[k].t)); if (!f) all.push(f = {name, id: all.length ? `f_${name}_${all.length}` : 'f_' + name, t, params, uses: {vars: new Set(), funcs: new Set()}});
      if (eat(';')) continue; need('{'); f.params = params; uses = f.uses; returns = t; scopes.push(new Map(params.map(p => [p.name, p]))); f.body = {k: 'block', l: []}; while (!eat('}')) { const s = statement(); if (s) f.body.l.push(s); } scopes.pop(); uses = null; order.push(f); continue;
    }
    const is = q.has('uniform') ? 'uniform' : q.has('in') || q.has('attribute') ? 'in' : q.has('out') || q.has('varying') ? 'out' : q.has('const') ? 'const' : 'global', was = uses; uses = {vars: new Set(), funcs: new Set()}; const mine = uses; for (const s of variables(t, is, q)) s.uses = mine; uses = was;
  }
  // What main() reaches, and nothing else
  const main = funcs.get('main')?.[0]; if (!main) throw Error('GLSL: no main()'); const vars = new Set(), reached = new Set(), go = u => { for (const s of u.vars) if (!vars.has(s)) { vars.add(s); if (s.uses) go(s.uses); } for (const f of u.funcs) if (!reached.has(f)) { reached.add(f); go(f.uses); } }; reached.add(main); go(main.uses);
  return {structs, main, funcs: order.filter(f => reached.has(f)), vars: [...globals.values()].filter(s => vars.has(s))};
}

/* ---------- WGSL ---------- */
const HELP = { // small functions that WGSL doesn't have. Each names the types it is made for
  mod: (t, u) => `fn h_mod_${t}(x:${wgsl(t)},y:${wgsl(t)})->${wgsl(t)}{return x-y*floor(x/y);}`,
  smooth: t => `fn h_smooth_${t}(a:${wgsl(t)},b:${wgsl(t)},x:${wgsl(t)})->${wgsl(t)}{let t=clamp((x-a)/(b-a),${wgsl(t)}(0.0),${wgsl(t)}(1.0));return t*t*(3.0-2.0*t);}`,
  isnan: t => { const n = look(t).n, u = wgsl(vecOf('uint', n)); return `fn h_isnan_${t}(x:${wgsl(t)})->${wgsl(vecOf('bool', n))}{return (bitcast<${u}>(x)&${u}(0x7fffffffu))>${u}(0x7f800000u);}`; },
  isinf: t => { const n = look(t).n, u = wgsl(vecOf('uint', n)); return `fn h_isinf_${t}(x:${wgsl(t)})->${wgsl(vecOf('bool', n))}{return (bitcast<${u}>(x)&${u}(0x7fffffffu))==${u}(0x7f800000u);}`; },
  cut: (from, to) => { const a = look(from), b = look(to), l = []; for (let c = 0; c < b.c; c++) { const parts = []; for (let r = 0; r < b.r; r++) parts.push(c < a.c && r < a.r ? `m[${c}][${r}]` : c === r ? '1.0' : '0.0'); l.push(parts.join()); } return `fn h_cut_${from}_${to}(m:${wgsl(from)})->${wgsl(to)}{return ${wgsl(to)}(${l.join()});}`; },
  diag: t => { const b = look(t), l = []; for (let c = 0; c < b.c; c++) for (let r = 0; r < b.r; r++) l.push(c === r ? 'x' : '0.0'); return `fn h_diag_${t}(x:f32)->${wgsl(t)}{return ${wgsl(t)}(${l});}`; },
  frommat2: () => 'fn h_frommat2_vec4(v:vec4f)->mat2x2f{return mat2x2f(v.x,v.y,v.z,v.w);}',
  outer: (a, b) => { const r = look(a).n, c = look(b).n; return `fn h_outer_${a}_${b}(a:vec${r}f,b:vec${c}f)->mat${c}x${r}f{return mat${c}x${r}f(${'xyzw'.slice(0, c).split('').map(k => `a*b.${k}`)});}`; },
  comp: t => `fn h_comp_${t}(a:${wgsl(t)},b:${wgsl(t)})->${wgsl(t)}{return ${wgsl(t)}(${Array.from({length: look(t).c}, (_, i) => `a[${i}]*b[${i}]`)});}`,
  inverse: t => t === 'mat2' ? 'fn h_inverse_mat2(m:mat2x2f)->mat2x2f{return mat2x2f(m[1][1],-m[0][1],-m[1][0],m[0][0])*(1.0/determinant(m));}' : t === 'mat3' ? 'fn h_inverse_mat3(m:mat3x3f)->mat3x3f{let a=cross(m[1],m[2]);let b=cross(m[2],m[0]);let c=cross(m[0],m[1]);return transpose(mat3x3f(a,b,c))*(1.0/dot(m[0],a));}' :
    'fn h_inverse_mat4(m:mat4x4f)->mat4x4f{let a=m[0];let b=m[1];let c=m[2];let d=m[3];let s=cross(a.xyz,b.xyz);let t=cross(c.xyz,d.xyz);let u=a.xyz*b.w-b.xyz*a.w;let v=c.xyz*d.w-d.xyz*c.w;let k=1.0/(dot(s,v)+dot(t,u));let S=s*k;let T=t*k;let U=u*k;let V=v*k;let r0=cross(b.xyz,V)+T*b.w;let r1=cross(V,a.xyz)-T*a.w;let r2=cross(d.xyz,U)+S*d.w;let r3=cross(U,c.xyz)-S*c.w;return transpose(mat4x4f(vec4f(r0,-dot(b.xyz,T)),vec4f(r1,dot(a.xyz,T)),vec4f(r2,-dot(d.xyz,S)),vec4f(r3,dot(c.xyz,S))));}',
};
const SAME = {inversesqrt: 'inverseSqrt', faceforward: 'faceForward', dFdx: 'dpdx', roundEven: 'round', packHalf2x16: 'pack2x16float', unpackHalf2x16: 'unpack2x16float', packUnorm4x8: 'pack4x8unorm', unpackUnorm4x8: 'unpack4x8unorm'};

// uniforms: where each lies in its block, shared by both halves of the program
const OFTEN = new Set(['modelMatrix', 'modelViewMatrix', 'normalMatrix']); // change with every thing that is drawn: a small block of their own, so that the large one is only sent again when something in it changed
class Layout {
  constructor() { this.blocks = [{list: [], size: 0}, {list: [], size: 0}]; this.at = new Map(); this.samplers = []; this.structs = new Map(); }
  measure(t) { const i = look(t); if (i.k === 'scalar') return [4, 4]; if (i.k === 'vec') return [i.n === 2 ? 8 : 16, i.n * 4]; if (i.k === 'mat') { const c = i.r === 2 ? 8 : 16; return [c, c * i.c]; } if (i.k === 'array') { const [a, s] = this.measure(i.of), step = Math.ceil(s / 16) * 16; return [16, step * i.n, step]; } let at = 0; const m = this.structs.get(t); m.at = {}; for (const f of m) { const [a, s] = this.measure(f.t); at = Math.ceil(at / a) * a; m.at[f.name] = at; at += s; } return [16, Math.ceil(at / 16) * 16]; }
  add(s, structs) {
    const i = look(s.t), base = i.k === 'array' ? i.of : s.t, had = this.at.get(s.name);
    if (look(base).k === 'sampler') { if (!had) { const n = i.k === 'array' ? i.n : 1, k = {name: s.name, t: s.t, shape: look(base).shape, of: look(base).of, n, list: []}; for (let j = 0; j < n; j++) { const one = {name: n > 1 || i.k === 'array' ? `t_${s.name}_${j}` : 't_' + s.name, shape: k.shape, of: k.of, index: this.samplers.length, vs: false, fs: false, size: false}; k.list.push(one); this.samplers.push(one); } this.at.set(s.name, k); } return this.at.get(s.name); }
    if (had) return had; for (const [n, m] of structs) if (!this.structs.has(n)) this.structs.set(n, m.map(f => ({...f}))); if (i.k === 'array' && !i.n) return null;
    const block = OFTEN.has(s.name) ? 0 : 1, b = this.blocks[block], [a, size] = this.measure(s.t); b.size = Math.ceil(b.size / a) * a; const u = {name: s.name, t: s.t, block, at: b.size, i}; b.size += size; b.list.push(u); this.at.set(s.name, u); return u;
  }
}
function memberType(t) { const i = look(t); return i.k === 'array' ? look(i.of).k === 'scalar' ? `array<vec4<${i.of === 'bool' ? 'u32' : SCALAR[i.of]}>,${i.n}>` : i.of.startsWith('vec2') ? `array<vec4f,${i.n}>` : `array<${memberType(i.of)},${i.n}>` : i.k === 'struct' ? 'U_' + t : i.of === 'bool' ? wgsl(vecOf('uint', i.n)) : wgsl(t); }

class Writer {
  constructor(tree, layout, stage) { this.tree = tree; this.layout = layout; this.stage = stage; this.help = new Map(); this.n = 0; this.pre = null; this.structs = new Set(); this.height = false; }
  use(name, ...t) { const key = name + t.join(); if (!this.help.has(key)) this.help.set(key, HELP[name](...t)); return `h_${name}_${t.join('_')}`; }
  temp(t) { return 'x' + this.n++; }
  name(s) { return s.is === 'const' && s.global ? 'c_' + s.name : s.given ? s.name : s.global ? 'g_' + s.name : s.name + '_'; }
  id(s) {
    if (s.is === 'uniform') { const u = this.layout.at.get(s.name); if (!u) throw Error('GLSL: no uniform ' + s.name); if (u.list) { this.touch(u.list[0]); return u.list[0].name; } const i = look(s.t), at = `u${u.block}.${s.name}_`; if (i.of === 'bool' && i.k !== 'array') return `(${at}!=${wgsl(vecOf('uint', i.n))}(0u))`; if (i.k === 'struct') return this.load(s.t, at); if (i.k === 'array' && look(i.of).k === 'scalar' || i.k === 'array' && i.of === 'vec2') return `array<${wgsl(i.of)},${i.n}>(${Array.from({length: i.n}, (_, k) => `${at}[${k}].${i.of === 'vec2' ? 'xy' : 'x'}`)})`; return at; }
    if (s.is === 'param' && look(s.t).k === 'sampler') return s.name + '_'; return s.way === 'out' || s.way === 'inout' ? `(*${s.name}_)` : this.name(s);
  }
  touch(one) { one[this.stage] = true; }
  load(t, at) { return `${wgsl(t)}(${this.layout.structs.get(t).map(f => look(f.t).of === 'bool' ? `${at}.${f.name}_!=0u` : `${at}.${f.name}_`)})`; }
  num(v, t) { if (t !== 'float') return t === 'uint' ? v + 'u' : v; v = v.replace(/^\./, '0.'); return /^\d+$/.test(v) ? v + '.0' : v.replace(/\.(?=$|[eE])/, '.0'); }
  // does working this out do something, or cost something? Then only the branch that counts may run
  heavy(e) { if (!e || typeof e !== 'object') return false; if (e.k === 'call' || e.k === 'set' || e.k === 'pre' || e.k === 'post' || e.k === 'built' && /^tex/.test(e.name)) return true; return this.heavy(e.a) || this.heavy(e.b) || this.heavy(e.c) || this.heavy(e.x) || !!e.args?.some(a => this.heavy(a)); }
  as(x, from, of) { const i = look(from); return i.of === of ? x : `${wgsl(vecOf(of, i.n))}(${x})`; } // the same numbers of another kind
  fill(e, t) { const x = this.x(e); return e.t === t || look(t).k !== 'vec' ? x : `${wgsl(t)}(${x})`; } // a single number where WGSL wants as many as the other side has
  sampler(e) { // [picture, how to read it]
    if (e.k === 'id' && e.s.is === 'param') return [e.s.name + '_', e.s.name + '_s']; if (e.k === 'id') { const n = this.id(e.s); return [n, n + '_s']; }
    if (e.k === 'at' && e.a.k === 'id' && e.a.s.is === 'uniform') { const u = this.layout.at.get(e.a.s.name), one = u.list[e.n]; if (!one) throw Error('GLSL: a list of pictures needs a constant number: ' + e.a.s.name); this.touch(one); return [one.name, one.name + '_s']; } throw Error('GLSL: which picture?');
  }
  x(e) {
    switch (e.k) {
      case 'num': return this.num(e.v, e.t); case 'bool': return e.v; case 'id': return this.id(e.s);
      case 'dot': { const u = this.uniformPlace(e); if (u) return look(e.t).of === 'bool' ? `(${u}!=0u)` : u; return `${this.x(e.a)}.${e.f}_`; }
      case 'swz': return `${this.in(e.a)}.${e.f}`;
      case 'at': { if (e.a.k === 'id' && e.a.s.is === 'uniform') { const i = look(e.a.t), u = this.layout.at.get(e.a.s.name); if (i.k === 'array' && !u.list) { const at = `u${u.block}.${e.a.s.name}_[${this.x(e.x)}]`, o = look(i.of); return o.k === 'scalar' ? i.of === 'bool' ? `(${at}.x!=0u)` : `${at}.x` : i.of === 'vec2' ? `${at}.xy` : o.k === 'struct' ? this.load(i.of, at) : at; } } return `${this.in(e.a)}[${this.x(e.x)}]`; }
      case 'un': return e.o === '-' && look(e.t).k === 'mat' ? `(${this.in(e.a)}*-1.0)` : `(${e.o}${this.in(e.a)})`;
      case 'bin': return this.bin(e); case 'new': return this.make(e); case 'built': return this.built(e); case 'call': return this.call(e);
      case 'if?': return this.choose(e); case ',': this.run(e.a); return this.x(e.b);
      case 'set': this.run(e); return this.x(e.a); case 'pre': this.run(e); return this.x(e.a);
      case 'post': { const t = this.temp(); this.pre.push(`let ${t}=${this.x(e.a)};`); this.run(e); return t; }
    } throw Error('GLSL: ' + e.k);
  }
  in(e) { const s = this.x(e); return e.k === 'num' && s[0] === '-' ? `(${s})` : s; }
  uniformPlace(e) { // lights[i].colour: read just that, not the whole light
    if (e.k !== 'dot') return null; const a = e.a; if (a.k === 'id' && a.s.is === 'uniform') return `u${this.layout.at.get(a.s.name).block}.${a.s.name}_.${e.f}_`;
    if (a.k === 'at' && a.a.k === 'id' && a.a.s.is === 'uniform') return `u${this.layout.at.get(a.a.s.name).block}.${a.a.s.name}_[${this.x(a.x)}].${e.f}_`; const u = this.uniformPlace(a); return u && `${u}.${e.f}_`;
  }
  bin(e) {
    const {o, a, b} = e, A = look(a.t), B = look(b.t);
    if ((o === '&&' || o === '||') && this.heavy(b)) { const t = this.temp(), was = this.pre; was.push(`var ${t}:bool=${this.x(a)};`); this.pre = []; const v = this.x(b); was.push(`if(${o === '&&' ? '' : '!'}${t}){${this.pre.join('')}${t}=${v};}`); this.pre = was; return t; }
    const x = this.x(a), y = this.x(b); if (o === '==' || o === '!=') { if (A.k === 'scalar') return `(${x}${o}${y})`; if (A.k === 'vec') return o === '==' ? `all(${x}==${y})` : `any(${x}!=${y})`; throw Error('GLSL: comparing ' + a.t); }
    if (o === '^^') return `(${x}!=${y})`; if (o === '<<' || o === '>>') return `(${x}${o}${this.as(y, b.t, 'uint')})`; if (o === '/' && A.k === 'mat' && B.k === 'scalar') return `(${x}*(1.0/${y}))`;
    if (A.k === 'mat' && B.k === 'scalar' && (o === '+' || o === '-')) throw Error('GLSL: matrix + number'); return `(${x}${o}${y})`;
  }
  choose(e) { // both sides are worked out by select(), so it is only for what costs nothing
    if (!this.heavy(e.b) && !this.heavy(e.c)) { const i = look(e.t); if (i.k === 'scalar' || i.k === 'vec') return `select(${this.typed(e.c)},${this.typed(e.b)},${this.x(e.a)})`; }
    const t = this.temp(), was = this.pre, c = this.x(e.a); was.push(`var ${t}:${wgsl(e.t)};`); this.pre = []; const b = this.x(e.b), l1 = this.pre; this.pre = []; const d = this.x(e.c), l2 = this.pre; this.pre = was; was.push(`if(${c}){${l1.join('')}${t}=${b};}else{${l2.join('')}${t}=${d};}`); return t;
  }
  typed(e) { return e.k === 'num' ? `${wgsl(e.t)}(${this.x(e)})` : this.x(e); }
  make(e) {
    const i = look(e.t), args = e.args, W = wgsl(e.t), one = args.length === 1 && args[0], o = one && look(one.t);
    if (i.k === 'array') return `${W}(${args.map(a => this.x(a))})`; if (i.k === 'struct') return `${W}(${args.map(a => this.x(a))})`;
    if (i.k === 'scalar') { const x = this.x(one); if (o.k === 'vec') return this.as(`${x}.x`, o.of, i.of); if (o.k === 'mat') return `${x}[0].x`; return one.t === e.t ? x : `${W}(${x})`; }
    if (i.k === 'mat') { if (o) { const x = this.x(one); if (o.k === 'mat') return one.t === e.t ? x : `${this.use('cut', one.t, e.t)}(${x})`; if (o.k === 'scalar') return `${this.use('diag', e.t)}(${this.as(x, one.t, 'float')})`; if (e.t === 'mat2' && one.t === 'vec4') return `${this.use('frommat2', 'vec4').replace(/_vec4_vec4$/, '_vec4')}(${x})`; } if (args.every(a => look(a.t).k === 'vec') && args.some(a => look(a.t).n !== i.r)) { const parts = []; for (const a of args) { const t = this.temp(); this.pre.push(`let ${t}=${this.x(a)};`); for (const c of 'xyzw'.slice(0, look(a.t).n)) parts.push(`${t}.${c}`); } return `${W}(${parts.slice(0, i.c * i.r)})`; } return `${W}(${args.map(a => this.as(this.x(a), a.t, 'float'))})`; }
    if (o) { const x = this.x(one); if (o.k === 'vec') return this.as(o.n > i.n ? `${x}.${'xyzw'.slice(0, i.n)}` : x, vecOf(o.of, i.n), i.of); if (o.k === 'mat') throw Error('GLSL: a vector from a matrix'); return `${W}(${this.as(x, one.t, i.of)})`; }
    let left = i.n; const parts = []; for (const a of args) { if (left <= 0) break; const q = look(a.t); let x = this.x(a), t = a.t; if (q.n > left) { x = `${x}.${'xyzw'.slice(0, left)}`; t = vecOf(q.of, left); } left -= look(t).n; parts.push(this.as(x, t, i.of)); } return `${W}(${parts})`;
  }
  built(e) {
    const {name, args} = e, t0 = args[0].t; if (/^tex/.test(name)) return this.picture(e);
    if (COMPARE[name]) return `(${this.x(args[0])}${COMPARE[name]}${this.x(args[1])})`; if (name === 'not') return `(!${this.x(args[0])})`;
    if (name === 'mod') return `${this.use('mod', e.t)}(${this.fill(args[0], e.t)},${this.fill(args[1], e.t)})`; if (name === 'smoothstep') return `${this.use('smooth', e.t)}(${args.map(a => this.fill(a, e.t))})`;
    if (name === 'isnan' || name === 'isinf') return `${this.use(name, t0)}(${this.x(args[0])})`; if (name === 'atan' && args.length > 1) return `atan2(${args.map(a => this.fill(a, e.t))})`; if (name === 'dFdy') { this.flips = true; return `(dpdy(${this.x(args[0])})*-FLIP)`; }
    if (name === 'mix' && look(args[2].t).of === 'bool') return `select(${args.map(a => this.x(a))})`; if (name === 'mix') return `mix(${this.x(args[0])},${this.x(args[1])},${this.x(args[2])})`; if (name === 'refract') return `refract(${args.map(a => this.x(a))})`;
    if (name === 'matrixCompMult') return `${this.use('comp', t0)}(${args.map(a => this.x(a))})`; if (name === 'outerProduct') return `${this.use('outer', t0, args[1].t)}(${args.map(a => this.x(a))})`; if (name === 'inverse') return `${this.use('inverse', t0)}(${this.x(args[0])})`;
    if (name === 'normalize' && look(t0).n === 1) return `sign(${this.x(args[0])})`; if (name === 'dot' && look(t0).n === 1) return `(${this.x(args[0])}*${this.x(args[1])})`; if (/Bits/.test(name)) return `bitcast<${wgsl(e.t)}>(${this.x(args[0])})`;
    if (name === 'modf') { const r = this.temp(); this.pre.push(`let ${r}=modf(${this.x(args[0])});`); this.put(args[1], `${r}.whole`); return `${r}.fract`; }
    const wide = /^(min|max|clamp|step|pow)$/.test(name) ? e.t : null; return `${SAME[name] || name}(${args.map(a => wide ? this.fill(a, wide) : args.length === 1 && a.k === 'num' ? this.typed(a) : this.x(a))})`;
  }
  picture(e) {
    const {name, args} = e, [t, s] = this.sampler(args[0]), shape = look(args[0].t).shape, list = shape === '2DArray', a = args.slice(1), where = q => { if (!list) return this.x(q); const v = this.temp(); this.pre.push(`let ${v}=${this.x(q)};`); return `${v}.xy,i32(round(${v}.z))`; };
    if (name === 'textureSize') { const lod = a[0] ? this.x(a[0]) : '0'; return list ? `vec3i(vec2i(textureDimensions(${t},${lod})),i32(textureNumLayers(${t})))` : `vec${shape === '3D' ? 3 : 2}i(textureDimensions(${t},${lod}))`; }
    if (name === 'texelFetch') { if (!list) return `textureLoad(${t},${this.x(a[0])},${this.x(a[1])})`; const v = this.temp(); this.pre.push(`let ${v}=${this.x(a[0])};`); return `textureLoad(${t},${v}.xy,${v}.z,${this.x(a[1])})`; }
    if (name === 'textureLod') return `textureSampleLevel(${t},${s},${where(a[0])},${this.x(a[1])})`; if (name === 'textureGrad') return `textureSampleGrad(${t},${s},${where(a[0])},${this.x(a[1])},${this.x(a[2])})`;
    if (name === 'textureProj') { const v = this.temp(), n = look(a[0].t).n; this.pre.push(`let ${v}=${this.x(a[0])};`); return this.stage === 'vs' ? `textureSampleLevel(${t},${s},${v}.xy/${v}.${'xyzw'[n - 1]},0.0)` : `textureSample(${t},${s},${v}.xy/${v}.${'xyzw'[n - 1]})`; }
    if (name !== 'texture') throw Error('GLSL: ' + name); if (this.stage === 'vs') return `textureSampleLevel(${t},${s},${where(a[0])},0.0)`; return a[1] ? `textureSampleBias(${t},${s},${where(a[0])},${this.x(a[1])})` : `textureSample(${t},${s},${where(a[0])})`;
  }
  call(e) {
    const back = [], args = e.args.flatMap((a, k) => { const p = e.f.params[k]; if (look(p.t).k === 'sampler') return this.sampler(a); if (p.way === 'in') return [this.x(a)]; if (a.k === 'id' && !a.s.global && a.s.is !== 'uniform') return [a.s.way && a.s.way !== 'in' ? a.s.name + '_' : `&${this.name(a.s)}`]; const t = this.temp(); this.pre.push(`var ${t}:${wgsl(p.t)}${p.way === 'inout' ? '=' + this.x(a) : ''};`); back.push([a, t]); return [`&${t}`]; });
    const run = `${e.f.id}(${args})`; if (!back.length && !e.f.params.some(p => p.way !== 'in')) return run; let out = ''; if (e.t !== 'void') { out = this.temp(); this.pre.push(`let ${out}=${run};`); } else this.pre.push(run + ';'); for (const [a, t] of back) this.put(a, t); return out;
  }
  // writes v into the place a
  put(a, v) {
    if (a.k !== 'swz') { this.pre.push(`${this.place(a)}=${v};`); return; } if (a.f.length === 1) { this.pre.push(`${this.place(a.a)}.${a.f}=${v};`); return; }
    if (a.a.k === 'swz') { const f = a.f.split('').map(c => a.a.f['xyzw'.indexOf(c)]).join(''); return this.put({k: 'swz', a: a.a.a, f, t: a.t}, v); }
    const t = this.temp(), to = this.place(a.a); this.pre.push(`let ${t}=${v};`); a.f.split('').forEach((c, k) => this.pre.push(`${to}.${c}=${t}.${'xyzw'[k]};`));
  }
  place(a) { if (a.k === 'id') return this.id(a.s); if (a.k === 'swz') return `${this.place(a.a)}.${a.f}`; if (a.k === 'at') return `${this.place(a.a)}[${this.x(a.x)}]`; if (a.k === 'dot') return `${this.place(a.a)}.${a.f}_`; throw Error('GLSL: nothing can be written there'); }
  // an expression for what it does
  run(e) {
    if (e.k === ',') { this.run(e.a); this.run(e.b); return; } if (e.k === 'pre' || e.k === 'post') { this.pre.push(`${this.place(e.a)}=${this.x(e.a)}${e.o}${look(e.t).of === 'float' ? '1.0' : '1'};`); return; }
    if (e.k === 'set') { const v = e.o === '=' ? this.x(e.b) : this.bin({o: e.o.slice(0, -1), a: e.a, b: e.b, t: e.t}); this.put(e.a, v); return; }
    if (e.k === 'if?') { const c = this.x(e.a), was = this.pre; this.pre = []; this.run(e.b); const a = this.pre; this.pre = []; this.run(e.c); const b = this.pre; this.pre = was; was.push(`if(${c}){${a.join('')}}else{${b.join('')}}`); return; }
    if (e.k === 'call') { const r = this.call(e); if (r && /^f_/.test(r)) this.pre.push(e.t === 'void' ? r + ';' : `_=${r};`); return; } if (e.k === 'id' || e.k === 'num') return; const v = this.x(e); if (this.heavy(e)) this.pre.push(`_=${v};`);
  }
  code(s, out) {
    const with_ = f => { const was = this.pre; this.pre = []; const r = f(); out.push(...this.pre); this.pre = was; return r; };
    switch (s.k) {
      case 'block': out.push('{'); for (const q of s.l) this.code(q, out); out.push('}'); break;
      case 'var': for (const v of s.l) { const x = v.init && with_(() => this.x(v.init)); out.push(`var ${this.name(v)}:${wgsl(v.t)}${x ? '=' + x : ''};`); } break;
      case 'do': with_(() => this.run(s.e)); break;
      case 'if': { const c = with_(() => this.x(s.c)); out.push(`if(${c})`); this.code(s.a, out); if (s.b) { out.push('else'); this.code(s.b, out); } break; }
      case 'for': { out.push('{'); if (s.a) this.code(s.a, out); out.push('loop{'); if (s.c) { const c = with_(() => this.x(s.c)); out.push(`if(!(${c})){break;}`); } this.code(s.b, out); if (s.n) { out.push('continuing{'); with_(() => this.run(s.n)); out.push('}'); } out.push('}}'); break; }
      case 'until': { out.push('loop{'); this.code(s.b, out); out.push('continuing{'); const c = with_(() => this.x(s.c)); out.push(`break if !(${c});}}`); break; }
      case 'return': { if (!s.e) { out.push('return;'); break; } const v = with_(() => this.x(s.e)); out.push(`return ${v};`); break; }
      default: out.push(s.k + ';');
    }
  }
  changed(f) { const set = new Set(), root = e => { while (e.k === 'swz' || e.k === 'at' || e.k === 'dot') e = e.a; if (e.k === 'id') set.add(e.s); }, go = e => { if (!e || typeof e !== 'object') return; if (Array.isArray(e)) { e.forEach(go); return; } if (e.k === 'set' || e.k === 'pre' || e.k === 'post') root(e.a); if (e.k === 'call') e.args.forEach((a, k) => { if (e.f.params[k].way !== 'in') root(a); }); if (e.k === 'built' && e.name === 'modf') root(e.args[1]); for (const k of ['a', 'b', 'c', 'x', 'e', 'n', 'l', 'args']) go(e[k]); if (e.k === 'var') e.l.forEach(v => go(v.init)); }; go(f.body); return set; }
  func(f) {
    const written = this.changed(f), out = [], params = f.params.flatMap(p => { const i = look(p.t); if (i.k === 'sampler') return [`${p.name}_:${TEXTURE[i.shape]}<${SCALAR[i.of]}>`, `${p.name}_s:sampler`]; if (p.way !== 'in') return [`${p.name}_:ptr<function,${wgsl(p.t)}>`]; if (written.has(p)) { out.push(`var ${p.name}_:${wgsl(p.t)}=${p.name}_in;`); return [`${p.name}_in:${wgsl(p.t)}`]; } return [`${p.name}_:${wgsl(p.t)}`]; });
    for (const s of f.body.l) this.code(s, out); const ends = s => !!s && (s.k === 'return' || s.k === 'block' && ends(s.l.at(-1)) || s.k === 'if' && !!s.b && ends(s.a) && ends(s.b)); if (f.t !== 'void' && !ends(f.body.l.at(-1))) out.push(`return ${wgsl(f.t)}();`); return `fn ${f.id}(${params})${f.t === 'void' ? '' : '->' + wgsl(f.t)}{${out.join('\n')}}`;
  }
  body() { // everything but the way in
    const consts = [], priv = [], begin = [];
    for (const s of this.tree.vars) { if (s.is === 'uniform') continue; if (s.is === 'const' && s.init) { this.pre = []; const v = this.x(s.init); if (!this.pre.length && !this.calls(s.init)) { consts.push(`const c_${s.name}:${wgsl(s.t)}=${v};`); continue; } priv.push(`var<private> c_${s.name}:${wgsl(s.t)};`); begin.push(...this.pre, `c_${s.name}=${v};`); continue; }
      priv.push(`var<private> ${this.name(s)}:${wgsl(s.t)};`); if (s.init) { this.pre = []; const v = this.x(s.init); begin.push(...this.pre, `g_${s.name}=${v};`); } }
    const funcs = this.tree.funcs.map(f => this.func(f)); return {text: [...consts, ...priv, ...this.help.values(), ...funcs].join('\n'), begin: begin.join('')};
  }
  calls(e) { return !!e && typeof e === 'object' && (e.k === 'call' || e.k === 'id' && e.s.is !== 'const' || [e.a, e.b, e.c, e.x, ...e.args || []].some(q => this.calls(q))); }
}
const slots = s => { const i = look(s.t); return i.k === 'array' ? i.n * slots({t: i.of}) : i.k === 'mat' ? i.c : 1; };
const pieces = s => { const i = look(s.t), n = s.name; if (i.k === 'array') return Array.from({length: i.n}, (_, k) => pieces({name: n, t: i.of}).map(p => ({...p, at: `[${k}]${p.at}`}))).flat(); if (i.k === 'mat') return Array.from({length: i.c}, (_, k) => ({t: vecOf('float', i.r), at: `[${k}]`})); return [{t: s.t, at: ''}]; };

export function translate(vertex, fragment) {
  const V = parse(preprocess(vertex)), F = parse(preprocess(fragment)), layout = new Layout();
  for (const tree of [V, F]) for (const s of tree.vars) if (s.is === 'uniform') layout.add(s, tree.structs);
  const height = F.vars.some(s => s.name === 'gl_FragCoord'); if (height) layout.add({name: 'elf_height', t: 'float'}, new Map());
  const points = F.vars.some(s => s.name === 'gl_PointCoord') || V.vars.some(s => s.name === 'gl_PointSize'); if (points) layout.add({name: 'elf_size', t: 'vec2'}, new Map());
  const vw = new Writer(V, layout, 'vs'), fw = new Writer(F, layout, 'fs'), v = vw.body(), f = fw.body();
  for (const tree of [V, F]) { tree.funcs = []; tree.main = null; for (const s of tree.vars) s.init = s.uses = null; } // the texts are written; vs() and fs() below only need the lists. Kept, the 190 programs of a floor held 25 MB
  // what goes from one half to the other: only what the second half reads
  const outs = new Map(V.vars.filter(s => s.is === 'out').map(s => [s.name, s])), links = []; let at = 0; for (const s of F.vars.filter(s => s.is === 'in')) for (const p of pieces(s)) links.push({name: s.name, ...p, loc: at++, flat: s.flat || look(p.t).of !== 'float', from: outs.get(s.name)});
  const field = l => `@location(${l.loc})${l.flat ? '@interpolate(flat,either)' : ''} v${l.loc}:${wgsl(l.t)}`;
  let loc = 0; const attributes = V.vars.filter(s => s.is === 'in').map(s => { const a = {name: s.name, t: s.t, loc, n: slots(s)}; loc += a.n; return a; });
  const structText = w => { const out = [], seen = new Set(), ofTree = t => { for (const [n, m] of w.tree.structs) if (!seen.has(n)) { seen.add(n); out.push(`struct S_${n}{${m.map(q => `${q.name}_:${wgsl(q.t)}`)}}`); } }; ofTree(); const need = new Set(), go = t => { const i = look(t); if (i.k === 'array') go(i.of); else if (i.k === 'struct' && !need.has(t)) { need.add(t); layout.structs.get(t).forEach(q => go(q.t)); out.push(`struct U_${t}{${layout.structs.get(t).map((q, k) => `${k ? '' : '@align(16) '}${q.name}_:${memberType(q.t)}`)}}`); } }; for (const b of layout.blocks) for (const u of b.list) go(u.t); return out.join('\n'); };
  // three.js gives every struct of a stage its own place in both texts, so S_ follows the stage and U_ the program
  const blockText = layout.blocks.map((b, k) => b.list.length ? `struct B${k}{${b.list.map(u => `@align(${layout.measure(u.t)[0]}) ${u.name}_:${memberType(u.t)}`)}}\n@group(0)@binding(${k}) var<uniform> u${k}:B${k};` : '').join('\n');
  const pictures = stage => layout.samplers.filter(s => s[stage]).map(s => `@group(1)@binding(${s.index * 2}) var ${s.name}:${TEXTURE[s.shape]}<${SCALAR[s.of]}>;\n@group(1)@binding(${s.index * 2 + 1}) var ${s.name}_s:sampler;`).join('\n');
  // FLIP: 1 on the canvas, else -1. Written into the text, because Safari's engine refuses a pipeline that sets a constant the stage does not use
  const head = (w, stage, flip) => `diagnostic(off,derivative_uniformity);\nconst FLIP:f32=${flip}.0;\n${structText(w)}\n${blockText}\n${pictures(stage)}\n`;
  const given = name => V.vars.some(s => s.name === name), fgiven = name => F.vars.some(s => s.name === name);
  const vs = (kinds, flip) => {
    const ins = [], set = []; attributes.forEach((a, k) => pieces(a).forEach((p, j) => { const kind = kinds[a.loc + j] || 'f', o = look(p.t), t = kind === 'f' ? p.t : vecOf(kind === 'u' ? 'uint' : 'int', o.n); ins.push(`@location(${a.loc + j}) a${a.loc + j}:${wgsl(t)}`); set.push(`g_${a.name}${p.at}=${kind === 'f' || o.of !== 'float' && t === p.t ? '' : wgsl(p.t)}(a${a.loc + j});`); }));
    if (points || given('gl_VertexID')) ins.push('@builtin(vertex_index) vid:u32'); if (given('gl_InstanceID') || points && given('gl_VertexID')) ins.push('@builtin(instance_index) iid:u32');
    if (given('gl_VertexID')) set.push(`gl_VertexID=i32(${points ? 'iid' : 'vid'});`); if (given('gl_InstanceID')) set.push('gl_InstanceID=i32(iid);');
    const spread = points ? `let c=vec2f(f32((0x32u>>vid)&1u),f32((0x2cu>>vid)&1u));o.pc=vec2f(c.x,1.0-c.y);p=vec4f(p.xy+(c*2.0-1.0)*gl_PointSize/u1.elf_size_*p.w,p.zw);` : '';
    return `${head(vw, 'vs', flip)}struct O{@builtin(position) pos:vec4f,${points ? '@location(15) pc:vec2f,' : ''}${links.map(field)}}\n${v.text}\n@vertex fn main(${ins})->O{${set.join('')}${v.begin}f_main();var o:O;var p=gl_Position;${spread}o.pos=vec4f(p.x,p.y*FLIP,(p.z+p.w)*0.5,p.w);${links.filter(l => l.from).map(l => `o.v${l.loc}=g_${l.name}${l.at};`).join('')}return o;}`;
  };
  const colours = F.vars.filter(s => s.is === 'out').slice(0, 2), [out, second] = colours, fs = flip => {
    const ins = links.map(field), set = links.map(l => `g_${l.name}${l.at}=v${l.loc};`); if (points) ins.push('@location(15) pc:vec2f'); if (fgiven('gl_PointCoord')) set.push('gl_PointCoord=pc;');
    if (height) { ins.push('@builtin(position) fc:vec4f'); set.push('gl_FragCoord=vec4f(fc.x,select(fc.y,u1.elf_height_-fc.y,FLIP>0.0),fc.zw);'); } if (fgiven('gl_FrontFacing')) { ins.push('@builtin(front_facing) ff:bool'); set.push('gl_FrontFacing=ff;'); }
    const depth = fgiven('gl_FragDepth'); if (second && !depth) return `${head(fw, 'fs', flip)}${f.text}\nstruct R{@location(0) c:vec4f,@location(1) e:vec4f}\n@fragment fn main(${ins})->R{${set.join('')}${f.begin}f_main();return R(g_${out.name},g_${second.name});}`; return `${head(fw, 'fs', flip)}${f.text}\n${depth ? 'struct R{@location(0) c:vec4f,@builtin(frag_depth) d:f32}\n' : ''}@fragment fn main(${ins})->${depth ? 'R' : '@location(0) vec4f'}{${set.join('')}${f.begin}f_main();return ${depth ? `R(${out ? 'g_' + out.name : 'vec4f()'},gl_FragDepth)` : out ? 'g_' + out.name : 'vec4f()'};}`;
  };
  // the uniforms as WebGL lists them, one entry for each member
  const uniforms = [], entry = (name, t, u, at) => { const i = look(t); if (i.k === 'struct') for (const m of layout.structs.get(t)) entry(`${name}.${m.name}`, m.t, u, at + layout.structs.get(t).at[m.name]); else if (i.k === 'array' && look(i.of).k === 'struct') { const step = layout.measure(t)[2]; for (let k = 0; k < i.n; k++) entry(`${name}[${k}]`, i.of, u, at + k * step); } else uniforms.push({name, t: i.k === 'array' ? i.of : t, size: i.k === 'array' ? i.n : 1, list: i.k === 'array', block: u.block, at, step: i.k === 'array' ? layout.measure(t)[2] : 0}); };
  for (const b of layout.blocks) for (const u of b.list) entry(u.name, u.t, u, u.at); for (const u of layout.at.values()) if (u.list) uniforms.push({name: u.name, t: look(u.t).k === 'array' ? look(u.t).of : u.t, size: u.n, list: look(u.t).k === 'array', pictures: u.list.map(s => s.index)});
  return {vs, fs, attributes, uniforms, samplers: layout.samplers, blocks: layout.blocks.map(b => Math.ceil(b.size / 16) * 16), height, points, outs: Math.max(1, colours.length)};
}
export const kind = look;
