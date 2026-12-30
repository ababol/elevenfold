// Once the catapult is bought, holding E at the siege workshop shows where it stands; at the mounted knight's statue it shows the camp when no villager is free (Arnaud, 2026-12-30).   node tests/where.js build/NN [more builds]
'use strict';
const {load} = require('./coop.js'); let bad = 0; const ok = (dir, name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok    ' : 'FAILED', dir, name, more); };
const LIB = `var S = (sec, ...keys) => { for (const k of [...held]) if (!keys.includes(k)) held.delete(k); for (const k of keys) if (!held.has(k)) { press(k); held.add(k); } for (let i = 0; i < sec / STEP && state === 'play'; i++) { p.hp = K.maxHp; mobs = []; step(STEP); } };
var at = id => { state = 'play'; devJump(id); state = 'play'; p.x = workshop().x; p.y = standAt(p.x); S(0.3); };`;
for (const dir of process.argv.slice(2)) try {
  const g = load(dir, 'A', {now: 1000}); g.do(LIB); const t = (n, code) => ok(dir, n, g.do(code) === true, g.do('JSON.stringify([Math.round(p.x), stand && Math.round(stand.x), spot()?.label, guide?.x])'));
  g.do(`at('day6'); stand = null; run.coins = 20; S(0.1)`); t('not bought yet: the workshop sells it', `!!spot()?.act && spot().cost === SIEGE.cost`);
  g.do(`for (let i = 0; i < SIEGE.cost; i++) { S(0.05, 'KeyE'); S(0.1); } S(1)`); t('E still buys it', `!stand && comingTo(workshop().x) > 0 || !!stand`);
  t('while it is on its way there is nothing to see', `!!stand || !spot()?.lock`); g.do(`for (let i = 0; i < 400 && !stand; i++) S(0.25)`); t('it is built', `!!stand`); g.do(`p.x = workshop().x; p.y = standAt(p.x); S(1.5)`);
  for (const id of ['', 'day4', 'day8', 'ways']) {
    if (id) g.do(`at('${id}')`); const name = id || 'bought'; t(name + ': the workshop offers to show it', `spot()?.lock === 'siege' && !spot().act`); const coins = g.do('run.coins');
    g.do(`S(0.1, 'KeyE'); S(0.1)`); t('  a short press does nothing', `!guide`); g.do(`S(TUNE.hold + 1.2, 'KeyE')`); t('  holding E leads the eye to it', `guide?.what === 'siege' && guide.x === stand.x`);
    g.do(`S(8, 'KeyE')`); t('  for as long as she holds it', `!!guide`); g.do('S(3)'); t('  and then the eye comes back', `!guide && state === 'play' && Math.abs(p.x - workshop().x) < 5`); ok(dir, '  no coin is spent', g.do('run.coins') >= coins);
  }
  g.do(`at('day8'); units = units.filter(u => u.kind !== 'rider'); run.coins = 30; p.x = RIDER.places[1]; p.y = standAt(p.x); S(0.2)`); t('a villager is free: the statue only shows its price', `!!spot()?.act && spot().cost === TROOPS.rider.cost`);
  g.do(`folk = folk.filter(f => f.job !== 'free'); S(0.1)`); t('nobody is free: it says so and takes no coins', `spot()?.lock === 'folk' && !spot().act`); { const had = g.do('run.coins'); g.do(`S(TUNE.hold + 1.2, 'KeyE')`); t('  holding E leads to the camp', `guide?.what === 'folk' && guide.x === camp.x`); g.do('S(5)'); t('  and no coin is spent', `!guide && run.coins >= ${had}`); }
  g.do(`at('day8'); S(TUNE.hold + 1, 'KeyE'); stand.x -= 60; stepGuide(STEP)`); t('it moves meanwhile: the eye goes along', `guide.x === stand.x`);
  g.do(`S(3); for (const w of town.walls) w.hp = 0; S(3)`); t('no wall stands, nor does it: nothing to show', `spot()?.lock !== 'siege'`);
} catch (e) { ok(dir, 'runs', false, e.stack.slice(0, 500)); }
process.exit(bad ? 1 : 0);
