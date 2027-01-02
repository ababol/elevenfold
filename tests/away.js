// What happens to a boss fight when the player steps away?   node tests/away.js build/NN [seconds=90] [seeds=4]
// In the rules, without a picture. wall: Sella only stands beside the last wall, on either side of it, and can't be hurt. The boss must not lie down there, because the player never left. home: one hit into each part she goes home until the boss lies down, then the Eye wakes it. Printed: the part and the hits before, and what is left of them once the boss is up again.
// Level 11 keeps both (Arnaud, 2026-12-31), so there anything lost is an error. On every floor it is one if the boss lies down while she stands right by the wall, on 05, 07 and 11 also 300 px behind it; what is lost at home it only tells.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), [, , DIR, ...rest] = process.argv, O = Object.fromEntries(rest.map(a => a.split('='))), read = f => fs.readFileSync(path.join(DIR, f), 'utf8'), id = path.basename(path.resolve(DIR));
const rules = [...read('index.html').matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m => read(m[1])).join('\n');
let seed = 1; const M = Object.create(null); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const g = {console, Math: M, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window = g.globalThis = g; vm.createContext(g);
vm.runInContext(`${rules}\nreset(); state = 'play'; {
  const wake = () => { boss.lit = 1; wakeBoss(); }, hold = x => { p.x = x; p.vx = 0; p.hp = K.maxHp; p.safe = 1; for (const w of town.walls) w.hp = w.max; town.hall.hp = town.hall.max ?? town.hall.hp; mobs = []; };
  const start = part => { devJump('boss' + part); if (boss.mode === 'roam') wake(); units = []; };
  window.wall = (part, side, sec) => { start(part); let far = 0, t = 0; for (; t < sec; t += STEP) { hold(LINES[LAST] + side); step(STEP); if (boss.mode === 'roam') return {lost: +t.toFixed(0), far: Math.round(far)}; far = Math.max(far, Math.abs(boss.x - p.x)); } return {far: Math.round(far)}; };
  window.home = part => { start(part); for (let t = 0; t < 4; t += STEP) { hold(boss.x - 300); step(STEP); } boss.hits = 1; const before = [boss.phase, boss.hits]; let t = 0; for (; t < 60 && boss.mode !== 'roam'; t += STEP) { hold(0); step(STEP); } if (boss.mode !== 'roam') return {before, stays: true};
    for (let u = 0; u < 3; u += STEP) { hold(LINES[LAST]); step(STEP); } const x = boss.x; wake(); boss.woke = 0; const seen = []; for (let u = 0; u < 12; u += STEP) { hold(LINES[LAST] + 60); step(STEP); if (seen.at(-1) !== boss.mode) seen.push(boss.mode); } return {before, after: [boss.phase, boss.hits], t: +t.toFixed(1), seen, form: boss.form}; };
}`, g);
let bad = 0; const must = id === '11', firm = ['05', '07', '11'].includes(id);
for (const part of [1, 2, 3]) {
  for (const side of [-300, -60, 60]) { const all = []; for (let s = 1; s <= (+O.seeds || 4); s++) { seed = s * 7919; all.push(g.wall(part, side, +(O.seconds || 90))); } const lost = all.filter(r => r.lost !== undefined); if (lost.length && (side > -100 || firm)) bad++; console.log(`part ${part}, ${Math.abs(side)} px ${side < 0 ? 'behind' : 'before'} the last wall: ${lost.length ? `LIES DOWN in ${lost.length} of ${all.length}, after ${lost.map(r => r.lost).join(', ')} s` : 'stays awake'}, at most ${Math.max(...all.map(r => r.far))} px away`); }
  seed = part; const h = g.home(part), kept = h.stays || h.before.join() === h.after.join(); if (!kept && must) bad++; console.log(`part ${part}, gone home: ${h.stays ? 'never lies down' : `lies down after ${h.t} s; part and hits ${h.before.join('/')}, then ${h.after.join('/')} ${kept ? '(kept)' : '(LOST)'}   ${h.seen.join(' ')}`}`);
}
process.exit(bad ? 1 : 0);
