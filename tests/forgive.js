// The end of level 12 for two: the last musician tells their story, both players are led there, and the question at the way out is answered by the one who stands in it.   node tests/forgive.js build/12
// Two computers with a slow, lossy connection (tests/coop.js), and one keyboard for both.
'use strict';
const {pair, where} = require('./coop.js'), DIR = process.argv[2]; let bad = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok    ' : 'FAILED', name, more); };
for (const forgive of [false, true]) for (const asks of [0, 1]) {
  const P = pair(DIR, {seed: 3 + asks, jump: 'ending', late: 60, loss: 0.05}), go = s => { for (let i = 0; i < s * 60; i++) P.frame(16.7, [1, 1]); }, does = c => P.g.map(q => q.do(c)), same = (name, c, want) => { const r = does(c); ok(`${asks ? 'second' : 'first'} player, ${forgive ? 'forgives' : 'leaves her'}: ${name}`, r.every(v => JSON.stringify(v) === JSON.stringify(want)), r.map(v => JSON.stringify(v)).join(' ')); };
  const tap = (i, k) => { P.key(i, '+' + k); go(0.2); P.key(i, '-' + k); go(0.2); };
  go(5); same('both stand beside her while she speaks', 'mate.tale > 0 && two.kits.every((b, i) => Math.abs(b.p.x - mate.x - NERYS.stands[i]) < 9)', true);
  P.key(1 - asks, '+KeyE'); go(1.2); P.key(1 - asks, '-KeyE'); go(0.3); same('either can end the story', 'mate.told', true);
  // up the stairs
  const up = i => { P.key(i, '+KeyD'); for (let n = 0; n < 60 * 9 && P.g[0].do(`two.kits[${i}].p.x < gate.x - 6`); n++) { P.frame(16.7, [1, 1]); if (n % 40 === 0) { P.key(i, '+KeyW'); } if (n % 40 === 12) P.key(i, '-KeyW'); } P.key(i, '-KeyD'); go(0.6); };
  up(asks); P.key(asks, '+KeyE'); go(1.6); P.key(asks, '-KeyE'); go(0.3); same('is asked', 'mate.ask && [mate.ask.who, mate.ask.pick]', [asks, -1]);
  tap(1 - asks, 'KeyA'); tap(1 - asks, 'KeyE'); same('the friend can not answer', 'mate.ask && mate.ask.pick', -1);
  tap(asks, forgive ? 'ArrowRight' : 'KeyA'); same('the choice is seen by both', 'mate.ask?.pick', forgive ? 1 : 0); tap(asks, 'KeyE'); go(1.2); same('and is what happens', '[state, mate.free !== null, !!mate.asked]', ['ending', forgive, true]);
  ok('both worlds are the same', !P.talk.length, P.talk[0] ? P.talk[0] + where(P) : '');
}
console.log(bad ? `${bad} FAILED` : 'BOTH DECIDE THE SAME'); process.exit(bad ? 1 : 0);
