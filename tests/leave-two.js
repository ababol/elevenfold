// The way up for two: the boss is beaten, one of them frees the musician and leaves through the gate. Both computers must get to the same end, with the same army for the next floor.   node tests/leave-two.js build/01 [more builds]
// Two copies of the rules with a slow, lossy connection (tests/coop.js). Level 12 has a question at its end and a test of its own: forgive.js
'use strict';
const {pair, where} = require('./coop.js'); let bad = 0; const ok = (dir, who, name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok    ' : 'FAILED', dir, who, name, yes ? '' : more); };
for (const dir of process.argv.slice(2)) for (const me of [0, 1]) try {
  const who = me ? 'friend' : 'host', P = pair(dir, {seed: 5 + me, jump: 'ending', late: 60, loss: 0.05}), g = P.g[me], down = new Set(), say = (name, yes, more) => ok(dir, who, name, yes, more);
  const go = (s, ...keys) => { for (const k of [...down]) if (!keys.includes(k)) { down.delete(k); P.key(me, '-' + k); } for (const k of keys) if (!down.has(k)) { down.add(k); P.key(me, '+' + k); } for (let i = 0; i < Math.max(1, Math.round(s * 60)); i++) P.frame(16.7, [1, 1]); }, is = c => g.do(c), Q = `two.kits[${me}].p`;
  for (let i = 0; i < 120 && !is('!!gate?.open && !!mate'); i++) go(0.5); say('the way out opens', is('!!gate?.open && !!mate'), is('[state, !!gate, !!mate, boss.mode].join()'));
  for (let i = 0; i < 400 && is('mate.free === null'); i++) go(0.05, is(`${Q}.x > mate.x`) ? 'KeyA' : 'KeyD'); go(0.5); say('the musician is free', is('mate.free !== null'), is(`[${Q}.x, mate.x, state].join()`));
  const inside = () => is(`(two.show(${me}), atExit())`); for (let i = 0; i < 500 && Math.abs(is(`${Q}.x - gate.foot + 20`)) > 6; i++) go(0.05, is(`${Q}.x < gate.foot - 20`) ? 'KeyD' : 'KeyA');
  for (let i = 0; i < 1500 && !inside(); i++) { const [x, up] = JSON.parse(is(`(() => { const p = ${Q}, st = (gate.steps || []).filter(s => s.stair && s.y < p.y - 4).sort((a, b) => b.y - a.y)[0], x = st ? Math.min(Math.max(p.x, st.x + Math.min(20, st.w / 2)), st.x + st.w - Math.min(20, st.w / 2)) : gate.x; return JSON.stringify([x - p.x, !!(st && Math.abs(x - p.x) < 70 && (p.ground || p.vy > -30 && p.jumps))]); })()`)), jump = up && !down.has('KeyW') || down.has('KeyW') && !up; go(0.05, ...(Math.abs(x) > 5 ? [x > 0 ? 'KeyD' : 'KeyA'] : []), ...(jump ? ['KeyW'] : [])); }
  go(0.6); say('they stand in the way out', inside(), is(`[${Q}.x - gate.x, ${Q}.y - gate.y, state].join()`));
  for (let i = 0; i < 4 && is('state') === 'play'; i++) { go(is('TUNE.leave') + 0.4, 'KeyE'); go(0.2); } say('holding E leaves', /ending|won/.test(is('state')), is('state'));
  for (let i = 0; i < 180 && !P.g.every(q => q.ended.includes('won')); i++) go(0.5); say('both hear that the floor is won', P.g.every(q => q.ended.join() === 'won'), JSON.stringify(P.g.map(q => [q.do('state'), q.ended.join()])));
  const m = P.g.map(q => q.do('JSON.stringify(march)')); say('the same army goes up with both', m[0] === m[1] && !!JSON.parse(m[0]), m.join(' ')); say('both worlds are the same', !P.talk.length, P.talk[0] ? P.talk[0] + where(P) : '');
} catch (e) { bad++; console.log('FAILED', dir, e.stack.slice(0, 700)); }
console.log(bad ? `${bad} FAILED` : 'BOTH GO UP'); process.exit(bad ? 1 : 0);
