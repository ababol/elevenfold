// Do two builds of a level play exactly the same?   node tests/same.js OLD NEW [seeds=3] [seconds=40] [games=2] [part=0 of=1]
// Both get the same random numbers and the same key presses in every scene of the developer menu, then a computer player plays whole games. Everything the rules hold, every sound and every buzz is compared once a second.
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const [OLD, NEW] = process.argv.slice(2, 4), O = {seeds: 3, seconds: 40, games: 2, part: 0, of: 1}; for (const a of process.argv.slice(4)) { const [k, v] = a.split('='); O[k] = +v; }
const rulesOf = dir => [...fs.readFileSync(path.join(dir, 'index.html'), 'utf8').matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => m[1]);
function load(dir, brain, names) {
  let s = 1; const random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const M = Object.create(Math, {}); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = random; const heard = [], keys = {};
  const g = {console, Math: M, matchMedia: () => ({matches: false}), setTimeout: f => 0, performance: {now: () => 0}, Date: {now: () => 0}, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}},
    addEventListener: (n, f) => (keys[n] ||= []).push(f), keyName: k => k, heard, O: {army: 1, eye: 1, V: 0, skill: 0.5, minutes: 30, tune: ''}, WeakMap, Map, Set, seed: n => { s = n; heard.length = 0; }};
  g.panel = (...a) => heard.push('panel ' + a.join('|')); g.won = () => heard.push('won'); g.feel = k => heard.push('feel ' + k); g.throughPortal = () => heard.push('portal'); g.window = g.globalThis = g; vm.createContext(g);
  const src = rulesOf(dir).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  names ||= [...src.matchAll(/^let ([^;]+);/gm)].flatMap(m => { let d = 0, out = [], w = ''; for (const c of m[1] + ',') { if ('([{'.includes(c)) d++; if (')]}'.includes(c)) d--; if (c === ',' && !d) { out.push(w.trim().match(/^\w+/)?.[0]); w = ''; } else w += c; } return out; }).filter(n => n && !['audio', 'songs'].includes(n));
  vm.runInContext(src + `\n;for (const k of Object.keys(sfx)) { const f = sfx[k]; sfx[k] = (...a) => { heard.push(k); return f(...a); }; }
  globalThis.api = {names: ${JSON.stringify(names)}, jumps: JUMPS.map(j => j.id), jump: id => { devJump(id); }, step: () => step(STEP), press: c => { press(c); held.add(c); }, up: c => held.delete(c), over: () => state !== 'play' && state !== 'ending', all: () => [${names.map(n => `typeof ${n} === 'undefined' ? null : typeof ${n} === 'function' ? 0 : ${n}`).join(', ')}, [...held]]};\n` + (brain || ''), g);
  g.keys = keys; return g;
}
const write = v => { const seen = new Map(), go = v => { if (v === null || v === undefined) return '~'; if (typeof v === 'function') return 'f'; if (typeof v !== 'object') return String(v); if (seen.has(v)) return '#' + seen.get(v); seen.set(v, seen.size); if (Array.isArray(v)) return '[' + v.map(go).join() + ']'; if (v[Symbol.iterator]) return '(' + [...v].map(go).join() + ')'; return '{' + Object.keys(v).sort().map(k => k + ':' + go(v[k])).join() + '}'; }; return go(v); };
const hash = s => crypto.createHash('md5').update(s).digest('hex').slice(0, 12), KEYS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyE', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
let names; const A = load(OLD, '', null); names = vm.runInContext('api.names', A); const B = load(NEW, '', names); let bad = 0, checks = 0, seen = new Set();
function compare(where) { checks++; const [a, b] = [A, B].map(g => vm.runInContext('api.all()', g)), x = a.map(write), y = b.map(write); const ha = A.heard.join(), hb = B.heard.join(); for (const h of A.heard) seen.add(h.split('|')[0]); A.heard.length = B.heard.length = 0; const off = x.findIndex((v, i) => v !== y[i]); if (off < 0 && ha === hb) return true;
  bad++; if (bad <= 8) { let i = 0; const [u, v] = off < 0 ? [ha, hb] : [x[off], y[off]]; while (u[i] === v[i]) i++; console.log('DIFFERENT', where, off < 0 ? 'heard' : names[off] || 'held', '\n   old', u.slice(Math.max(0, i - 60), i + 60), '\n   new', v.slice(Math.max(0, i - 60), i + 60)); } return false; }
const jumps = vm.runInContext('api.jumps', A), jumps2 = vm.runInContext('api.jumps', B); if (jumps.join() !== jumps2.join()) { console.log('other scenes', jumps.join(), jumps2.join()); bad++; }
for (const id of jumps.filter((_, i) => i % O.of === O.part)) for (let s = 1; s <= O.seeds; s++) {
  let r = s * 7919 + id.length; const rnd = () => (r = Math.imul(r, 48271) >>> 0 || 1) / 4294967296, plan = []; for (let i = 0; i < O.seconds * 10; i++) plan.push(rnd() < 0.55 ? [rnd() < 0.62 ? 'press' : 'up', KEYS[Math.floor(rnd() * KEYS.length)]] : null);
  for (const g of [A, B]) { g.seed(s); g.api.jump(id); } if (!compare(`${id} seed ${s} at the start`)) continue; let ok = true;
  for (let i = 0; ok && i < plan.length; i++) { for (const g of [A, B]) { if (plan[i]) { g.api[plan[i][0]](plan[i][1]); if (plan[i][0] === 'press') for (const f of g.keys.keydown || []) f({code: plan[i][1]}); } for (let n = 0; n < 12; n++) g.api.step(); } if (i % 10 === 9) ok = compare(`${id} seed ${s} second ${(i + 1) / 10}`); if (A.api.over()) break; }
}
console.log(`${jumps.length} scenes x ${O.seeds}: ${checks} comparisons, ${bad} different`);
if (O.games) { const brain = fs.readFileSync(path.join(__dirname, 'brain.js'), 'utf8').replace(/^eval\(O\.tune.*$/m, '');
  for (let s = 1 + O.part * 100; s <= O.games + O.part * 100; s++) { const r = [OLD, NEW].map(d => { const g = load(d, brain, names); g.seed(s); const line = String(g.game()); return line + ' #' + hash(write(vm.runInContext('api.all()', g)) + g.heard.join()); }); if (r[0] !== r[1]) bad++; console.log(r[0] === r[1] ? 'same' : 'DIFFERENT', 'whole game', s, r[0], r[0] === r[1] ? '' : '\n   ' + r[1]); } }
console.log('heard:', [...seen].sort().join(' ').slice(0, 900)); console.log(bad ? 'NOT THE SAME' : 'EXACTLY THE SAME'); process.exit(bad ? 1 : 0);
