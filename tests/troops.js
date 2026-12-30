// How long an archer and a knight on foot live, and what they beat.   node tests/troops.js build/NN [more builds] [games=40] [only=air | portal | night | boss] [tune="TROOPS.kip.hp = 3"]
// alone: one soldier in the open against one monster of each kind. crowd: against three small ones that never die. wall: a night's wave of 16 at the second wall, with 4 archers or 4 knights and nobody else. air: 12 flying ones that take 4 hits, against 5 archers on and behind the second wall. portal: the player stands between the third wall and the open portal for 40 seconds with 4 archers and 2 knights. night: who goes out with the player after dark. boss: whether the army goes back to the last wall.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), O = {games: 40, tune: ''}, DIRS = [];
for (const a of process.argv.slice(2)) { const e = a.indexOf('='); if (e < 0) { DIRS.push(a); continue; } const v = a.slice(e + 1); O[a.slice(0, e)] = v === '' || isNaN(v) ? v : +v; }
const PLAY = `
eval(O.tune || '');
hurtPlayer = () => false; const tick = () => { step(STEP); if (freeze > 0) freeze = 0; };
const field = (lines, hall = 1, wall = hall) => { came = null; reset(); state = 'play'; held.clear(); mobs = []; clock.day = 3; devTown({hall, lines, wall, towers: 0, farms: 1, builders: 0, farmers: 0, free: 0, archers: 0, knights: 0, coins: 0}); chests = []; units = []; Object.assign(clock, {part: 'day', t: 2, raids: 9, queue: []}); };
const add = (kind, n) => { for (let i = 0; i < n; i++) enlist(kind, 0, i % 8); posts(); for (const u of units) u.x = u.post; };
window.alone = (kind, foe, n, forever) => { // in the open, far from any wall and from the player
  field(1); rifts.forEach(r => { r.open = false; }); p.x = -300; const u = enlist(kind, 2300, 0); posts = () => {}; u.post = u.rest = 2300;
  for (let i = 0; i < n; i++) { spawnMob(foe, 2300 + 150 + i * 30, {awake: true, wave: true}); if (forever) mobs.at(-1).hp = 1e6; } clock.part = 'night'; clock.t = -999;
  let t = 0; while (t < 60 && units.includes(u) && mobs.length) { tick(); t += STEP; } return {t, won: !mobs.length, dead: !units.includes(u), left: u.hp};
};
window.wall = kind => { field(2, 1); p.x = -300; add(kind, 4); clock.part = 'night'; clock.t = -999; const kinds = WILD[1]; let t = 0, sent = 0, first = null; while (t < 90 && (sent < 16 || mobs.length) && units.length) { if (sent < 16 && t > sent * 1.2) spawnMob(LETTER[kinds[sent++ % kinds.length]], 2300, {wave: true, awake: true}); tick(); t += STEP; if (first === null && units.length < 4) first = t; }
  return {t, first, dead: 4 - units.length, left: mobs.length + 16 - sent}; };
window.air = () => { if (!Object.values(MOBS).some(m => m.flies)) return null; field(2, 1); p.x = -300; add('kip', 5); clock.part = 'night'; clock.t = -999; const fly = Object.keys(MOBS).filter(k => MOBS[k].flies); let t = 0, sent = 0, hits = 0, low = 0, inside = 0; { const h = hurtUnit; hurtUnit = (u, n) => { if (!(u.hurt > 0)) { hits++; if (!(u.lift > 9)) low++; } h(u, n); }; }
  while (t < 60 && units.length) { if (sent < 12 && t > sent * 2) { spawnMob(fly[sent++ % fly.length], 2200, {wave: true, awake: true}); mobs.at(-1).hp = 4; } tick(); t += STEP; } return {hits, low, dead: 5 - units.length, inside: mobs.filter(m => m.x < front(1)).length, left: mobs.length}; };
window.portal = () => { field(3, 2, 1); add('kip', 4); add('knight', 2); p.x = LINES[2] + 190; stepArmy(); roamers(); const lost = {kip: [], knight: []}; let t = 0, was = [...units]; const k0 = stats.kills; while (t < 40) { p.x = LINES[2] + 190; clock.t = 5; tick(); t += STEP; for (const u of was) if (!units.includes(u)) lost[u.kind].push(t); was = [...units]; }
  return {kip: lost.kip, knight: lost.knight, kills: stats.kills - k0}; };
window.night = (open, left) => { field(3, 2, 1); add('kip', 4); add('knight', 4); if (!open) rifts.forEach(r => { r.open = false; r.hp = 0; }); clock.part = 'night'; clock.t = 1; p.x = edge(1) + 330; roamers(); mobs = []; if (left) spawnMob(LETTER[WILD[0][0]], ARENA - 60, {wave: true, awake: true}); for (let t = 0; t < 7; t += STEP) { p.hp = K.maxHp; clock.t = 1; clock.out = 0; for (const m of mobs) m.x = ARENA - 60; mobs = mobs.filter(m => m.wave); tick(); }
  return {out: units.filter(u => u.x > edge(1) + 170).length, all: units.length}; };
window.stepBack = part => { devJump('boss' + part); if (part === 1) { p.x = LINES[LAST] + 200; devBoss(1); } units = []; ['kip', 'knight'].forEach((k, j) => { for (let i = 0; i < 7; i++) enlist(k, p.x - 40 - i * 12 - j * 6, i); }); stepArmy(); let out = 0; // the player walks beside the boss and never shoots
  for (let t = 0; t < 40; t += STEP) { const x = boss.x - 150, k = p.x < x - 20 ? 'KeyD' : p.x > x + 20 ? 'KeyA' : ''; for (const o of ['KeyA', 'KeyD']) if (o !== k) held.delete(o); else if (!held.has(o)) { press(o); held.add(o); } p.hp = K.maxHp; tick(); if (t > 12) out = Math.max(out, units.filter(u => u.x > front(1) + 10).length); } return {out, dead: 14 - units.length}; };`;
const mean = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN, f1 = v => Number.isNaN(v) ? '-' : v.toFixed(1);
for (const DIR of DIRS) {
  const page = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), rules = [...page.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => fs.readFileSync(path.join(DIR, m[1]), 'utf8')).join('\n');
  const run = (name, ...args) => Array.from({length: O.games}, (_, i) => {
    let s = (i + 1) * 7919; const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const g = {console, Math: M, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, O, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
    vm.runInContext(rules + '\n' + PLAY, g); return args[0] === '?' ? {kinds: Object.keys(vm.runInContext('MOBS', g))} : g[name](...args);
  });
  const kinds = (() => { const n = O.games; O.games = 1; const k = run('x', '?')[0].kinds; O.games = n; return k; })();
  console.log(path.basename(DIR));
  for (const kind of O.only ? [] : ['kip', 'knight']) {
    const who = kind === 'kip' ? 'archer' : 'knight';
    for (const foe of kinds) { const l = run('alone', kind, foe, 1), dead = l.filter(o => o.dead); console.log(`  ${who} alone against a ${foe}: wins ${l.filter(o => o.won).length} of ${l.length}, dies in ${dead.length}${dead.length ? ` after ${f1(mean(dead.map(o => o.t)))} s` : ''}`); }
    const c = run('alone', kind, kinds[0], 3, true); console.log(`  ${who} under attack by three ${kinds[0]}s that never die: lives ${f1(mean(c.map(o => o.t)))} s`);
    const w = run('wall', kind); console.log(`  4 ${who}s hold the second wall against 16: ${f1(mean(w.map(o => o.dead)))} die, the first after ${f1(mean(w.filter(o => o.first).map(o => o.first)))} s, all beaten in ${w.filter(o => !o.left).length} of ${w.length}, after ${f1(mean(w.filter(o => !o.left).map(o => o.t)))} s`);
  }
  const y = O.only && O.only !== 'air' ? [] : run('air'); if (y[0]) console.log(`  12 tough flying ones against 5 archers at the second wall: ${f1(mean(y.map(o => o.hits)))} hits, ${f1(mean(y.map(o => o.low)))} of them on archers on the ground, ${f1(mean(y.map(o => o.dead)))} die, ${f1(mean(y.map(o => o.left)))} flyers left, ${f1(mean(y.map(o => o.inside)))} of them inside the wall`);
  if (!O.only || O.only === 'night') console.log(`  at night, the player outside the walls: with an open portal ${f1(mean(run('night', true, false).map(o => o.out)))} of 8 soldiers go along, with every portal closed ${f1(mean(run('night', false, false).map(o => o.out)))}, with one attacker left ${f1(mean(run('night', false, true).map(o => o.out)))}`);
  if (!O.only || O.only === 'boss') console.log(`  the boss is awake, 14 soldiers beside the player: ${[1, 2, 3].map(n => { const l = run('stepBack', n); return `part ${n}: at most ${Math.max(...l.map(o => o.out))} outside the last wall after 12 s, ${f1(mean(l.map(o => o.dead)))} die`; }).join('; ')}`);
  if (['air', 'night', 'boss'].includes(O.only)) continue; const q = run('portal'); console.log(`  40 s beside the open portal: of 4 archers ${f1(mean(q.map(o => o.kip.length)))} die, after ${f1(mean(q.flatMap(o => o.kip)))} s on average; of 2 knights ${f1(mean(q.map(o => o.knight.length)))}, after ${f1(mean(q.flatMap(o => o.knight)))} s; ${f1(mean(q.map(o => o.kills)))} monsters beaten`);
}
