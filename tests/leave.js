// Nobody leaves a level by mistake: the way out only takes who stands in it and holds E.   node tests/leave.js build/NN [more builds]
// The boss is beaten (scene 'ending' of the developer menu), the player walks to the way out by itself and tries everything that must not be enough.
'use strict';
const {load} = require('./coop.js'); let bad = 0; const ok = (dir, name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok    ' : 'FAILED', dir, name, more); };
const LIB = `var S = (sec, ...keys) => { for (const k of [...held]) if (!keys.includes(k)) held.delete(k); for (const k of keys) if (!held.has(k)) { press(k); held.add(k); } for (let i = 0; i < sec / STEP && state === 'play'; i++) { p.hp = K.maxHp; mobs = []; step(STEP); } };
var goes = () => { const foot = gate.foot - 20; for (let i = 0; i < 200 && Math.abs(p.x - foot) > 6; i++) S(0.05, foot > p.x ? 'KeyD' : 'KeyA'); // from the foot of the stairs, then up step by step
  for (let i = 0; i < 1200 && !atExit(); i++) { const st = (gate.steps || []).filter(s => s.stair && s.y < p.y - 4).sort((a, b) => b.y - a.y)[0], x = st ? st.x + st.w / 2 : gate.x, up = st && Math.abs(x - p.x) < 70 && (p.ground || p.vy > -30 && p.jumps); if (up) held.delete('KeyW'); S(0.05, ...(Math.abs(x - p.x) > 5 ? [x > p.x ? 'KeyD' : 'KeyA'] : []), ...(up || held.has('KeyW') ? ['KeyW'] : [])); } S(0.6); return atExit(); };`;
for (const dir of process.argv.slice(2)) try {
  const g = load(dir, 'A', {now: 1000}); g.do(`state = 'play'; devJump('ending'); state = 'play'`); g.do(LIB); const t = n => ok(dir, ...n);
  g.do(`for (let i = 0; i < 80 && !gate?.open; i++) S(0.5)`); t(['the way out opens', g.do('!!gate?.open')]);
  g.do('bags = []'); t(['she walks into it and is still here', g.do('goes()') && g.do('state') === 'play', g.do('[Math.round(p.x - gate.x), Math.round(p.y - gate.y), state].join()')]);
  g.do('S(6)'); t(['standing there for six seconds is not enough', g.do('state') === 'play']);
  g.do('for (let i = 0; i < 8; i++) { S(0.1, "KeyE"); S(0.1); }'); t(['nor are quick presses', g.do('state') === 'play']);
  g.do('S(TUNE.leave - 0.2, "KeyE")'); t(['the ring fills', g.do('p.leave > 0.5 && state === "play"')]); g.do('S(0.1)'); t(['and is empty again when she lets go', g.do('!p.leave && state === "play"')]);
  g.do('bags.push({x: p.x, y: p.y, vx: 0, vy: 0, slot: SLOTS[1], i: 0, ground: true, wait: 0, age: 0, on: p.on || land.find(l => p.x > l.x && p.x < l.x + l.w)}); S(STEP); bags[0].ground = true; bags[0].y = p.y; S(3, "KeyE")');
  t(['E takes the gear that lies there first, and does not leave with the same press', g.do('state') === 'play' && g.do('run.gear[SLOTS[1]]') === 0, g.do('state')]);
  g.do('S(0.1); bags = []; S(TUNE.leave + 0.1, "KeyE")'); t(['holding E leaves', g.do('state') === 'ending', g.do('state')]);
  g.do('for (let i = 0; i < 90 / STEP && state === "ending"; i++) step(STEP)'); t(['and the level is won', /won|paradise/.test(g.do('state')), g.do('state')]);
} catch (e) { ok(dir, 'runs', false, e.stack.slice(0, 500)); }
console.log(bad ? `${bad} FAILED` : 'NOBODY LEAVES BY MISTAKE'); process.exit(bad ? 1 : 0);
