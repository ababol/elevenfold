// Does the catapult travel to its place, instead of jumping there (Arnaud, 2026-12-30: "it should walk/be transporeted")?   node tests/road.js build/NN [more builds]
'use strict';
const {load} = require('./coop.js'); let bad = 0; const ok = (dir, name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok    ' : 'FAILED', dir, name, more); };
const LIB = `var clips = [], jump = 0, closed = 0, was = 0, took = 0, quiet = () => { mobs = []; p.hp = K.maxHp; clock.part = 'day'; clock.t = 5; clock.queue = []; };
var S = sec => { for (let t = 0; t < sec && state === 'play'; t += STEP) { quiet(); step(STEP); took += STEP; if (clips.at(-1) !== stand.clip) clips.push(stand.clip); jump = Math.max(jump, Math.abs(stand.x - was)); was = stand.x; for (const w of town.walls) if (w.hp > 0 && stand.road && Math.abs(stand.x - w.x) < 50 && !w.open) closed++; } };
var go = () => { clips = []; jump = closed = took = 0; was = stand.x; }, home = () => { S(3); for (let i = 0; i < 80 && (stand.road || stand.x !== standGoal()); i++) S(0.5); }, there = () => stand.x === standGoal() && !stand.road && jump < 1.6 && !closed;
var at = id => { state = 'play'; devJump(id); state = 'play'; };`;
for (const dir of process.argv.slice(2)) try {
  const g = load(dir, 'A', {now: 1000}); g.do(LIB); const t = (n, code) => ok(dir, n, g.do(code) === true, g.do('JSON.stringify([Math.round(stand.x), standGoal(), clips.join(), Math.round(took), +jump.toFixed(2), closed])'));
  g.do(`at('day3'); stand = null; placeStand(2); go()`); t('it is built at the workshop', `stand.x === workshop().x`); g.do('home()'); t('  and goes to its place from there', `there() && clips.includes('pack') && clips.includes('unpack')`);
  for (let i = g.do('town.walls.length'); i < g.do('LINES.length'); i++) { const from = g.do('stand.x'); g.do(`extendTown(${i}); town.walls.at(-1).raised = 99; go(); home()`); if (g.do('stand.x') !== from) t(`a new wall, number ${i + 1}: it follows, doors open for it`, `there() && clips.includes('roll') && !clips.includes('haul')`); }
  g.do(`var last = town.walls.at(-1), away = stand.x; last.hp = 0; go(); S(7)`); t('the wall falls: it is pulled back', `stand.back && stand.x < away && stand.clip === 'haul'`);
  g.do(`last.hp = 9; S(0.5)`); t('  the wall stands again meanwhile: it turns round', `!stand.back && stand.clip === 'roll'`); g.do(`for (const w of town.walls) w.hp = 0; S(15)`); t('no wall stands: it waits where it was going', `!stand.road && !standOpen() && stand.x === away && jump < 1.6`);
  g.do(`for (const w of town.walls) w.hp = 9; S(1)`); t('  and works again', `standOpen()`);
} catch (e) { ok(dir, 'runs', false, e.stack.slice(0, 500)); }
process.exit(bad ? 1 : 0);
