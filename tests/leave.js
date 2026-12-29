// Nobody leaves a level by mistake: the way out only takes who stands in it and holds E, and nobody before the musician of the level is free, who then comes along.   node tests/leave.js build/NN [more builds]
// The boss is beaten (scene 'ending' of the developer menu), the player walks to the way out by itself and tries everything that must not be enough.
'use strict';
const {load} = require('./coop.js'); let bad = 0; const JOIN_LATE = 4.5; const ok = (dir, name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok    ' : 'FAILED', dir, name, more); };
const LIB = `var S = (sec, ...keys) => { for (const k of [...held]) if (!keys.includes(k)) held.delete(k); for (const k of keys) if (!held.has(k)) { press(k); held.add(k); } for (let i = 0; i < sec / STEP && state === 'play'; i++) { p.hp = K.maxHp; mobs = []; step(STEP); } };
var goes = () => { const foot = gate.foot - 20; for (let i = 0; i < 200 && Math.abs(p.x - foot) > 6; i++) S(0.05, foot > p.x ? 'KeyD' : 'KeyA'); // from the foot of the stairs, then up step by step
  for (let i = 0; i < 1200 && !atExit(); i++) { const st = (gate.steps || []).filter(s => s.stair && s.y < p.y - 4).sort((a, b) => b.y - a.y)[0], x = st ? Math.min(Math.max(p.x, st.x + Math.min(20, st.w / 2)), st.x + st.w - Math.min(20, st.w / 2)) : gate.x, up = st && Math.abs(x - p.x) < 70 && (p.ground || p.vy > -30 && p.jumps); if (up) held.delete('KeyW'); S(0.05, ...(Math.abs(x - p.x) > 5 ? [x > p.x ? 'KeyD' : 'KeyA'] : []), ...(up || held.has('KeyW') ? ['KeyW'] : [])); } S(0.6); return atExit(); };`;
// The last level: FLAME=1 with its musician taken along, FORGIVE=1 forgiven at the question, WHOLE=1 with the whole story
for (const dir of process.argv.slice(2)) try {
  const g = load(dir, 'A', {now: 1000}); g.do(`state = 'play'; devJump('ending'); state = 'play'`); g.do(LIB); const t = n => ok(dir, ...n);
  // Loot can be taken at once, while the way out is still getting ready, and nothing else can be used (Arnaud, 2026-12-29).
  g.do(`for (let i = 0; i < 400 && !(gate && p.ground); i++) S(0.05)`); if (g.do('!!gate && !gate.open')) {
    g.do('S(0.3); bags = [{x: p.x, y: p.y, vx: 0, vy: 0, slot: SLOTS[1], i: 1, ground: true, wait: 0, age: 0, on: p.on || land.find(l => p.x > l.x && p.x < l.x + l.w)}]; run.gear[SLOTS[1]] = undefined; S(STEP); bags[0].ground = true; bags[0].y = p.y'); t(['before the way out is ready E offers the gear and nothing else', g.do('!gate.open && !!spot()?.bag && spots().every(s => s.bag)'), g.do('[gate.open, spots().length].join()')]); g.do('S(0.1, "KeyE")'); t(['and takes it', g.do('run.gear[SLOTS[1]]') === 1]);
  } else console.log('       ', dir, 'the way out was open at once');
  g.do(`for (let i = 0; i < 80 && !gate?.open; i++) S(0.5)`); t(['the way out opens', g.do('!!gate?.open')]);
  if (!g.do('!!LEVEL.traitor')) {
    g.do('S(0.1); mate.free = null; mate.age = -99; goes(); S(4, "KeyE"); S(0.1)'); t(['it takes nobody while the musician is locked up', g.do('state === "play" && atExit() && shut() && !p.leave'), g.do('[state, atExit(), p.leave].join()')]); g.do('S(3); S(0.2, "KeyE"); S(0.1)'); t(['a quick press shows nothing', !g.do('guide')]); g.do('S(TUNE.hold + 0.9, "KeyE")'); t(['holding E there shows her the musician', g.do('guide?.what === "mate" && Math.abs(guide.x - mate.x) <= Math.abs(p.x - mate.x) && state === "play"')]); g.do('S(3, "KeyE")'); t(['for as long as she holds it', g.do('!!guide')]); g.do('S(3)'); t(['and then the eye comes back', g.do('!guide && state === "play"')]);
    t(['no line of words sends her there (Arnaud, 2026-12-29: "hint we dont really need no?")', g.do('goalText()') === '']);
    g.do('mate.age = 9; for (let i = 0; i < 400 && mate.free === null; i++) S(0.05, p.x > mate.x ? "KeyA" : "KeyD"); S(0.5)'); t(['she gets to the musician and frees them', g.do('mate.free !== null'), g.do('[Math.round(p.x), Math.round(mate.x)].join()')]);
  } else { // the last one first tells what they did (levels/12/rules/nerys.js)
    g.do('S(0.1)'); t(['the way out waits until the last one has spoken', g.do('shut() && LEVEL.tells() && !mate.told')]); g.do('S(1, "KeyD"); S(3, "KeyD", "KeyW")'); t(['meanwhile she is led to their side', g.do('mate.tale > 0 && p.face === -1 && Math.abs(p.x - mate.x - 39) < 9'), g.do('[Math.round(p.x - mate.x), mate.tale].join()')]);
    g.do('S(0.3, "KeyE"); S(0.2)'); t(['a short press skips nothing', g.do('!mate.told')]); if (process.env.WHOLE) g.do('S(30)'); else g.do('S(1, "KeyE"); S(0.1)'); t([process.env.WHOLE ? 'the story ends by itself' : 'holding E ends the story', g.do('mate.told && !shut() && mate.free === null && state === "play"')]);
    if (process.env.FLAME) { g.do('S(0.5); S(0.2, "KeyE"); S(3)'); t(['E gives them the flame', g.do('mate.free > 2')]); }
  }
  g.do('bags = []'); t(['she walks into it and is still here', g.do('goes()') && g.do('state') === 'play', g.do('[Math.round(p.x - gate.x), Math.round(p.y - gate.y), state].join()')]);
  g.do('S(6)'); t(['standing there for six seconds is not enough', g.do('state') === 'play']);
  g.do('for (let i = 0; i < 8; i++) { S(0.1, "KeyE"); S(0.1); }'); t(['nor are quick presses', g.do('state') === 'play']);
  g.do('S(TUNE.leave - 0.2, "KeyE")'); t(['the ring fills', g.do('p.leave > 0.5 && state === "play"')]); g.do('S(0.1)'); t(['and is empty again when she lets go', g.do('!p.leave && state === "play"')]);
  g.do('bags.push({x: p.x, y: p.y, vx: 0, vy: 0, slot: SLOTS[1], i: 0, ground: true, wait: 0, age: 0, on: p.on || land.find(l => p.x > l.x && p.x < l.x + l.w)}); S(STEP); bags[0].ground = true; bags[0].y = p.y; S(3, "KeyE")');
  t(['E takes the gear that lies there first, and does not leave with the same press', g.do('state') === 'play' && g.do('run.gear[SLOTS[1]]') === 0, g.do('state')]);
  g.do('if (mate.free !== null && !LEVEL.guest) { mate.x = LEVEL.mateAt?.() ?? gate.foot - MATE.before; mate.from = null; }'); /* the quick presses have called them already */
  g.do('S(0.1); bags = []; S(TUNE.leave + 0.1, "KeyE")'); if (g.do('!!mate?.ask')) {
    t(['nobody is left behind by mistake: she is asked', g.do('state') === 'play']); g.do('press("KeyE"); S(0.1); press("KeyE"); S(1); press("KeyE"); S(0.1)'); t(['holding on answers nothing', g.do('!!mate.ask && mate.ask.pick === -1')]);
    const kind = !!process.env.FORGIVE; g.do(`press("${kind ? 'KeyA' : 'ArrowRight'}"); press("${kind ? 'KeyD' : 'ArrowLeft'}"); press("KeyE"); for (let i = 0; i < 2 / STEP && state === 'play'; i++) step(STEP)`); t([kind ? 'forgiven: they are free' : 'left behind: they stay', g.do('mate.free !== null') === kind && g.do('mate.asked')]);
  }
  t(['holding E leaves', g.do('state') === 'ending', g.do('state')]);
  if (g.do('mate.free !== null && !LEVEL.guest')) { const far = g.do('Math.round(p.x - mate.x)'), waits = g.do('(() => { let i = 0; while (ending === 0 && i < 9 / STEP) { step(STEP); i++; } return i * STEP; })()'); t(['the musician comes and goes through the light first', g.do('mate.through && Math.abs(gate.x - mate.x) < 3') && waits < JOIN_LATE + g.do('LEVEL.rises || 0'), `${far} px in ${waits.toFixed(1)} s`]); }
  if (g.do('!!LEVEL.guest')) t(['the musician is aboard', g.do('mate.aboard < 60')]);
  g.do('for (let i = 0; i < 90 / STEP && state === "ending"; i++) step(STEP)'); t(['and the level is won', /won|paradise/.test(g.do('state')), g.do('state')]);
} catch (e) { ok(dir, 'runs', false, e.stack.slice(0, 500)); }
console.log(bad ? `${bad} FAILED` : 'NOBODY LEAVES BY MISTAKE'); process.exit(bad ? 1 : 0);
