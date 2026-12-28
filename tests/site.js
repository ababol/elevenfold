// Can a wall be built close to an open portal? In every level the third and the fourth wall stand 340 to 420 px before one.   node tests/site.js build/NN [games=24] [tune="TUNE.riftSees=340"]
// Each game is a morning like Arnaud's of 2026-12-28 on Aurora Works ("mob are constantly attacking so my builder flee and dont build"): two builders, a few soldiers, the wall is paid for, and the player stands beside it and shoots what comes.
// It says how many walls stood before the evening, after how many seconds, how many monsters the portal sent, and what it cost: builders sent back to the camp, soldiers and hearts.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), O = {games: 24, heavy: 1, skill: 0.5, stand: 23, every: 0.7, least: 0.8, tune: ''}, DIRS = [];
for (const a of process.argv.slice(2)) { const e = a.indexOf('='); if (e < 0) { DIRS.push(a); continue; } const v = a.slice(e + 1); O[a.slice(0, e)] = v === '' || isNaN(v) ? v : +v; }
const PLAY = `
eval(O.tune || '');
const real = hurtPlayer; hurtPlayer = (from, by) => { if (p.safe <= 0 && p.hurt <= 0 && Math.random() < O.skill) { p.safe = 0.5; return false; } return real(from, by); }; // dodges this part of all blows
let sent = 0; { const s = spawnMob; spawnMob = (kind, x, more) => { if (clock.part === 'day' && more?.hunts) { sent++; if (O.heavy) kind = LEVEL.heavy[sent % LEVEL.heavy.length]; } return s(kind, x, more); }; }
window.morning = n => { // n: which wall, counted from 0
  came = null; reset(); state = 'play'; held.clear(); clock.day = n + 1; mobs = []; const portal = n - 2; rifts.forEach((r, i) => { if (i < portal) { r.open = false; r.hp = 0; } });
  devTown({hall: n - 1, lines: n, wall: n - 2, towers: n - 1, farms: n, builders: 2, farmers: 4, free: 2, archers: 2 * n, knights: n - 2, coins: 20, gear: 2}); equipChanged(); p.hp = K.maxHp; p.arrows = K.quiver;
  Object.assign(clock, {part: 'day', t: 2, raids: 0, light: 0}); posts(); town.out = false; stepArmy(); roamers(); posts(); for (const u of units) u.x = u.follow ? Math.min(p.x, edge(1)) : u.post;
  const x = LINES[n], full = p.hp; p.x = edge(1) - 60; p.y = standAt(p.x, p); order('line' + n, x, 9, () => extendTown(n)); jobs.at(-1).wide = 0;
  const were = [builders().length, units.length]; let shotAt = -9, i = 0, hurt = 0, hp = p.hp, near = 0; sent = 0;
  while (state === 'play' && clock.part === 'day' && jobAt('line' + n)) {
    if (i++ % 6 === 0) {
      p.tapKey = ''; for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp']) held.delete(k);
      const f = mobs.filter(m => Math.abs(m.x - p.x) < 240).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0], loose = arrows.find(a => a.mode === 'stuck' && a.y > 285 && Math.abs(a.x - p.x) < 200 && !f && p.arrows < 3);
      if (f && now - shotAt > O.every && p.arrows) { const dx = f.x - p.x, dy = middle(f) - (p.y - 20); shotAt = now; press(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); if (dy < -Math.abs(dx) * 0.4) press('ArrowUp'); }
      const to = loose ? loose.x : x + O.stand, d = to - p.x; held.delete('KeyA'); held.delete('KeyD'); if (Math.abs(d) > 8) held.add(d > 0 ? 'KeyD' : 'KeyA');
    }
    if (O.V && i % 90 === 0) console.log(clock.t.toFixed(0), 'p' + Math.round(p.x), 'arrows', p.arrows, 'left', jobAt('line' + n).left.toFixed(1), builders().map(b => Math.round(b.x) + b.mode).join(' '), '|', mobs.filter(m => m.x < x + 600).map(m => m.kind + Math.round(m.x) + (m.hunts ? 'H' : '')).join(' '), '|', units.filter(u => u.x > edge(1)).map(u => u.kind + Math.round(u.x) + (u.duty ? 'd' : '')).join(' '));
    step(STEP); if (freeze > 0) freeze = Math.max(0, freeze - STEP); if (p.hp < hp) hurt += hp - p.hp; hp = p.hp;
  }
  return {done: !jobAt('line' + n) && state === 'play', t: clock.t, sent, builders: were[0] - builders().length, soldiers: were[1] - units.length, hurt, dead: state === 'dead'};
};`;
let bad = 0;
for (const DIR of DIRS) {
  const page = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), rules = [...page.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => fs.readFileSync(path.join(DIR, m[1]), 'utf8')).join('\n');
  for (const n of [2, 3]) {
    const all = [];
    for (let i = 1; i <= O.games; i++) {
      let s = i * 7919; const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      const g = {console, Math: M, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, O, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
      vm.runInContext(rules + '\n' + PLAY, g); all.push(g.morning(n));
    }
    const won = all.filter(a => a.done).map(a => a.t).sort((a, b) => a - b), sum = k => (all.reduce((q, a) => q + a[k], 0) / all.length).toFixed(1); if (won.length < O.games * O.least) bad++;
    console.log(`${path.basename(DIR).padEnd(4)} wall ${n + 1}: built ${won.length} of ${O.games}${won.length ? `, half of them by second ${Math.round(won[won.length >> 1])}, the last by ${Math.round(won.at(-1))}` : ''} | each morning: ${sum('sent')} sent by the portal, ${sum('builders')} builders, ${sum('soldiers')} soldiers and ${sum('hurt')} hearts lost, ${all.filter(a => a.dead).length} died`);
  }
}
process.exit(bad ? 1 : 0);
