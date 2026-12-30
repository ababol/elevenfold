// Do two computers keep the same world?   node tests/coop.js build/01 [seconds=20] [seeds=1] [only=night4] [late=60] [loss=0.05] [join=6] [came=9]     came: the second level of a journey, begun on that day with an army and with gear for both (rules/march.js). join: the first plays alone for so many seconds, then the second steps into that game
// Two copies of the rules, each with its own player who presses random keys, joined by a made up connection that is late, loses messages and lets them overtake each other. Both worlds are compared all the time; one difference and the test fails.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), KEYS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyE', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const lucky = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** the rules of one computer. off: how much its sine, power and so on differ from another browser's */
exports.load = (dir, name, time, off = 0) => {
  const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; const other = lucky(name.length * 77 + name.charCodeAt(0)); M.random = other; for (const k of ['sin', 'cos', 'atan2', 'hypot', 'exp', 'tan']) { const f = Math[k]; M[k] = (...a) => f(...a) * (1 + off); }
  const g = {console, Math: M, matchMedia: () => ({matches: false}), setTimeout: () => 0, performance: {now: () => time.now}, navigator: {}, localStorage: {getItem: () => null, setItem() {}}, document: {addEventListener() {}}, heard: [], ended: []};
  g.addEventListener = () => {}; g.panel = (...a) => g.ended.push('panel ' + a[0]); g.won = () => g.ended.push('won'); g.feel = k => g.heard.push('feel ' + k); g.window = g.globalThis = g; vm.createContext(g);
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), files = [...page.matchAll(/<script src="((?:rules|coop)\/[\w-]+\.js)"/g)].map(m => m[1]);
  vm.runInContext(files.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n') + `\n;for (const k of Object.keys(sfx)) { sfx[k] = () => heard.push(k); } globalThis.run_ = c => eval(c); reset(); for (let i = 0; i < 50; i++) step(STEP);`, g, {filename: name}); g.do = c => vm.runInContext(c, g); return g;
};
exports.pair = (dir, {seed, jump = '', late = 0, loss = 0, shake = 0.5, off = 1e-15, fingers, join = 0, came = null}) => {
  const time = {now: 1000}, rnd = lucky(seed * 31), air = [], g = [0, 1].map(i => exports.load(dir, 'AB'[i], time, i ? off : 0)), talk = [];
  g.forEach((q, me) => { q.out = m => { if (rnd() >= loss) air.push({to: 1 - me, at: time.now + late * (1 + rnd() * shake), m: JSON.stringify(m)}); }; q.cfg = {seed, me, jump, fingers, clock: 5, came}; q.drift = t => talk.push(`computer ${me} saw a difference at tick ${t}`); q.do(`${join ? '' : 'two.start(cfg);'} globalThis.sync = createSync({me: cfg.me, send: m => out(m), drift}); ${join ? '' : 'sync.begin(0, 1)'}`); });
  if (join) { // as core/coop/play.js does it: the second gets the whole world of the first
    const [a, b] = g; a.do('two.stop(); reset(); if (cfg.jump) devJump(cfg.jump); state = "play"'); for (let n = 0; n < join * 120 && a.do('state') === 'play'; n++) { if (rnd() < 0.1) { const k = KEYS[Math.floor(rnd() * 10)]; a.do(`if (held.has('${k}')) held.delete('${k}'); else { press('${k}'); held.add('${k}'); }`); } a.do('step(STEP)'); }
    if (/dead|won/.test(a.do('state'))) a.do('reset(); state = "play"'); a.do('held.clear(); two.join(cfg); sync.begin(0, 1); two.stow()'); b.w_ = JSON.stringify(a.do('world.pack()')); b.do('two.start({...cfg, jump: ""}); world.unpack(JSON.parse(w_)); two.show(); sync.begin(0, 1)');
  }
  const frame = (ms = 16.7, skew = [1, 1]) => { time.now += ms; for (const p of air.filter(p => p.at <= time.now)) { g[p.to].got_ = p.m; g[p.to].do('sync.receive(JSON.parse(got_))'); } for (let i = air.length; i--;) if (air[i].at <= time.now) air.splice(i, 1); g.forEach((q, i) => q.do(`sync.frame(${ms * skew[i] / 1000}); sync.talk()`)); };
  return {g, frame, talk, time, key: (i, e) => { g[i].e_ = e; g[i].do('sync.input(e_)'); }, facts: () => g.map(q => q.do('sync.facts'))};
};
/** the first things that differ, at the last moment both have saved */
exports.where = P => {
  const both = P.g.map(q => q.do('sync.saves.map(s => s.tick)')), at = both[0].filter(t => both[1].includes(t) && t <= Math.min(...P.facts().map(f => f.got)) + 1).at(-1); if (at === undefined) return 'no common moment';
  const w = P.g.map(q => q.do(`world.back(sync.saves.find(s => s.tick === ${at}).w), two.show(0), world.pack()`)), out = [], names = P.g[0].do("[...NAMES.lets, ...NAMES.consts, 'kit 0', 'kit 1', 'duo']"), seen = new Set();
  const go = (a, b, p) => { if (out.length > 7) return; if (a && b && typeof a === 'object' && 'r' in a && 'r' in b) { const k = a.r + '/' + b.r; if (seen.has(k)) return; seen.add(k); const [x, y] = [w[0].nodes[a.r], w[1].nodes[b.r]]; if (x[0] === 'o') { const n = new Set([...x[1], ...y[1]]); for (const q of n) go(x[2][x[1].indexOf(q)], y[2][y[1].indexOf(q)], p + '.' + q); } else { if (x[1].length !== y[1].length) out.push(`${p} length ${x[1].length} ${y[1].length}`); x[1].forEach((v, i) => go(v, y[1][i], `${p}[${i}]`)); } } else if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`${p}: ${JSON.stringify(a)} ${JSON.stringify(b)}`); };
  names.forEach((n, i) => go(w[0].roots[i], w[1].roots[i], n)); return `tick ${at}: ` + out.join('\n   ');
};
if (require.main === module) {
  const [dir, ...rest] = process.argv.slice(2), O = {seconds: 20, seeds: 1, only: '', join: 0, late: 60, loss: 0.05, ...Object.fromEntries(rest.map(a => a.split('=')))}, ids = vm.runInContext('JUMPS.map(j => j.id)', exports.load(dir, 'x', {now: 0})), list = ['', ...ids].filter(i => !O.only || O.only.split(',').includes(i || 'new')); let bad = 0;
  for (const jump of list) for (let seed = 1; seed <= +O.seeds; seed++) {
    let line = ''; try {
      const P = exports.pair(dir, {seed, jump, late: +O.late, loss: +O.loss, join: +O.join, came: O.came ? {level: 1, day: +O.came, rider: 2, knight: 9, kip: 9, kit: {gear: {weapon: 1, chest: 3}, more: {hearts: 1, arrows: 0}}, friend: {gear: {weapon: 6, gloves: 7}, more: {hearts: 0, arrows: 1}}} : null}), rnd = lucky(seed * 7 + jump.length), down = [new Set(), new Set()], t0 = Date.now(); let ticks = 0;
      for (let n = 0; n < O.seconds * 60; n++) { for (const i of [0, 1]) if (rnd() < 0.12) { const k = KEYS[Math.floor(rnd() * 10)]; if (down[i].has(k)) { down[i].delete(k); P.key(i, '-' + k); } else { down[i].add(k); P.key(i, '+' + k); } } P.frame(16.7, [1, 1.002]); if (P.talk.length) break; }
      const f = P.facts(), g = P.g[0]; line = `ticks ${f.map(x => x.tick)} played again ${f.map(x => x.again)} waits ${f.map(x => x.waits)} | ${g.do('state')} ${Date.now() - t0} ms ${g.ended} ${P.talk[0] || ''}`; if (P.talk.length) { bad++; line += '\n   ' + exports.where(P); } if (g.do('state') === 'loading' || !g.heard.length) { bad++; line += ' NOTHING HAPPENS'; }
      const h = P.g.map(q => q.heard.length); line += ` sounds ${h}`;
    } catch (e) { bad++; line = 'FAILED ' + e.stack.slice(0, 500); }
    console.log((jump || 'new game').padEnd(9), seed, line);
  }
  console.log(bad ? `${bad} DIFFERENT` : 'BOTH WORLDS THE SAME'); process.exit(bad ? 1 : 0);
}
