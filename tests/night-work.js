// Do builders work through the night once every portal is closed, while farmers go to sleep?   node tests/night-work.js build/NN ...
// Three evenings in every level: all portals closed, one still open, all closed but a monster of the last wave is left. A tree outside the walls waits for two builders.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const PLAY = `
window.evening = (open, left) => {
  came = null; reset(); state = 'play'; held.clear(); clock.day = 4; mobs = []; rifts.forEach((r, i) => { if (!open || i < rifts.length - 1) { r.open = false; r.hp = 0; } });
  devTown({hall: 2, lines: 2, wall: 2, towers: 1, farms: 2, houses: 1, builders: 2, farmers: 4, free: 0, archers: 2, knights: 1, coins: 5, gear: 1}); equipChanged(); posts(); mobs = []; jobs = [];
  Object.assign(clock, {part: 'dusk', t: TUNE.dusk - 0.1, raids: 9, light: 1, red: null, bloody: null, due: null}); p.x = 0; p.y = standAt(0, p);
  const x = edge(1) + 220; order('tree' + x, x, 5, () => {}); jobs.at(-1).tree = {x};
  startNight(); clock.queue = []; NIGHT.calm = 40; TUNE.nightMin = 40; if (left) spawnMob(LETTER[wild()[0]], WORLD.max - 80, {wave: true});
  let out = 0, slept = 0, done = null; const farmersIn = () => folk.filter(f => f.job === 'farmer').every(f => f.inside);
  for (let t = 0; t < 30 && clock.part === 'night'; t += STEP) { mobs = mobs.filter(m => m.wave); for (const m of mobs) { m.x = WORLD.max - 80; m.hp = 99; } p.hp = K.maxHp; step(STEP); if (builders().some(f => f.x > edge(1) + 60)) out += STEP; if (farmersIn()) slept += STEP; if (done === null && !jobs.length) done = t; }
  return {done, out, slept, home: builders().every(f => f.inside), farmers: folk.filter(f => f.job === 'farmer').length};
};`;
let bad = 0;
for (const DIR of process.argv.slice(2)) {
  const page = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), rules = [...page.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => fs.readFileSync(path.join(DIR, m[1]), 'utf8')).join('\n');
  const go = (...a) => {
    let s = 7919; const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const g = {console, Math: M, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
    vm.runInContext(rules + '\n' + PLAY, g); return g.evening(...a);
  };
  const all = go(false, false), one = go(true, false), left = go(false, true);
  const ok = all.done !== null && all.home && all.slept > 5 && all.farmers === 4 && one.done === null && !one.out && left.done === null && !left.out; if (!ok) bad++;
  console.log(`${path.basename(DIR).padEnd(4)} ${ok ? 'ok ' : 'BAD'} all closed: tree cut after ${all.done?.toFixed(0)} s, builders home afterwards ${all.home}, farmers asleep ${all.slept.toFixed(0)} s | one open: ${one.done === null && !one.out ? 'stay in' : 'OUT'} | attacker left: ${left.done === null && !left.out ? 'stay in' : 'OUT'}`);
}
process.exit(bad ? 1 : 0);
