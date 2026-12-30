// Can the boss be woken at night once every portal is closed, and only then?   node tests/wake-night.js build/NN ...
// In every level: the last wall stands, she stands beside the Eye with coins. Calm night and calm dusk: she pays with E, the boss wakes, the clock stands still. Also paid a second before dawn. A portal still open, or a monster of the last wave left: the Eye must not go for the boss.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const PLAY = `
window.scene = (part, {open, left, t = 1} = {}) => {
  came = null; reset(); state = 'play'; held.clear(); clock.day = 8; rifts.forEach((r, i) => { if (!open || i < rifts.length - 1) { r.open = false; r.hp = 0; } });
  devTown({hall: 3, lines: LINES.length, wall: 3, towers: 2, farms: 2, houses: 2, builders: 2, farmers: 2, free: 0, archers: 4, knights: 2, coins: 40, gear: 1}); equipChanged(); posts(); mobs = []; jobs = [];
  Object.assign(clock, {part, t, raids: 9, light: part === 'dusk' ? 1 : 2, queue: [], red: null, bloody: null, turn: null, due: null}); run.coins = 40;
  Object.assign(orb, {x: front(1), mode: 'idle', t: 5, on: null, at: null}); p.x = orb.x + EYE.stand; p.y = standAt(p.x, p); p.vx = p.vy = 0; p.face = 1; if (left) spawnMob(LETTER[wild()[0]], WORLD.max - 80, {wave: true});
};
window.pays = (part, more) => {
  scene(part, more); const paid = run.coins; let woke = null, at = null, forBoss = false; const goal = orbGoal(), said = goalText();
  for (let i = 0; i < 12 / STEP && woke === null; i++) { p.hp = K.maxHp; if ([5, 25, 45].includes(i)) press('KeyE'); step(STEP); mobs = mobs.filter(m => m.wave); for (const m of mobs) { m.x = WORLD.max - 80; m.hp = 99; } if (orb.on === 'boss') forBoss = true; if (awake()) { woke = i * STEP; at = [clock.part, clock.t]; } }
  if (woke === null) return {goal, said, woke, forBoss, cost: paid - run.coins};
  for (let i = 0; i < 3 / STEP; i++) { p.hp = K.maxHp; step(STEP); } return {goal, said, woke, forBoss, cost: paid - run.coins, still: at[0] === clock.part && at[1] === clock.t, up: awake(), part: at[0]};
};`;
let bad = 0;
for (const DIR of process.argv.slice(2)) {
  const page = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), rules = [...page.matchAll(/<script src="((?:rules|elf)\/[\w-]+\.js)"/g)].map(m => m[1]).filter(f => /^rules/.test(f)).map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
  const go = (...a) => {
    let s = 7919; const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const g = {console, Math: M, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
    vm.runInContext(rules + '\n' + PLAY, g); return g.pays(...a);
  };
  const good = r => r.goal === 'boss' && r.woke !== null && r.cost === 3 && r.still && r.up, no = r => r.goal !== 'boss' && !r.forBoss && r.woke === null;
  const day = go('day', {t: 6}), night = go('night'), dusk = go('dusk'), dawn = go('night', {t: 11}), open = go('night', {open: true}), left = go('night', {left: true});
  const ok = [day, night, dusk, dawn].every(good) && no(open) && no(left); if (!ok) bad++;
  console.log(`${path.basename(DIR).padEnd(4)} ${ok ? 'ok ' : 'BAD'} woken after: day ${day.woke?.toFixed(1)} s, night ${night.woke?.toFixed(1)}, dusk ${dusk.woke?.toFixed(1)}, just before dawn ${dawn.woke?.toFixed(1)} (${dawn.part}) | portal open: ${no(open) ? 'sleeps on' : 'BAD'} | attacker left: ${no(left) ? 'sleeps on' : 'BAD'} | the goal at night: ${night.said}`); if (!ok) console.log(JSON.stringify({day, night, dusk, dawn, open, left}));
}
process.exit(bad ? 1 : 0);
