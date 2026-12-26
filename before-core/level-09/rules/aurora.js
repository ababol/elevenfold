// Elevenfold, level 9, Aurora Works: everything that differs from level 1's rules. Loaded after folk.js; changes the numbers of data.js in place and replaces the boss.
const refill = (list, ...items) => list.splice(0, list.length, ...items);
[5.2, 5.9, 6.6, 7.4].forEach((m, i) => STAGES[i].deck = Math.round(m * 20) - 7); [0, 72, 80, 88].forEach((top, i) => STAGES[i].top = top);
Object.assign(LEVEL, {number: 9, dry: true, name: 'Aurora Works', boss: 'The Pruning Hand', done: 'The great wheel turns freely again. The stairs lead up to the tenth floor.', charger: 'saw'});
for (const k of ['magnet', 'jam', 'chop', 'roar', 'flap']) sfx[k] ??= () => {}; // the real sounds are in sound.js

/* ---------- the land: the rim of a great wheel, with a magnet and a blade in front of every wall ---------- */
// The city grows along the rim until it reaches the land of the hand (the tower defence logic of level 1, asked by Arnaud, 2026-12-25). A machine stands in front of every wall, and one alone on the road; machines inside the city are folded into the road.
Object.assign(WORLD, {max: 5860}); // the fight needs more room than level 1's
const MACHINES = [600, 1300, 1780, 2140, 2560, 3220, 3840, 4780], PALMS = [5040, 5310, 5580]; // PALMS: bare magnets in the land of the boss
const FIGHT = {from: LINES[LAST] + 110, to: WORLD.max - 90}; // the hand never comes closer to the city than this
LEVEL.magnets = [...MACHINES.map(x => ({x})), ...PALMS.map(x => ({x, bare: true, boss: true}))];
LEVEL.branches = [1420, 1540, 2790, 3060, 3440, 3640, 4070, 4600]; // trees whose branch hangs over the road: the bats' places
refill(WOODS, [1400, 1840], [2900, 3780], [4560, 4700]); refill(PLAINS, [1940, 2500], [4210, 4550]); refill(VISTAS, ...MACHINES.map(x => [x - 30, x + 186]), ...PALMS.map(x => [x - 40, x + 40]));
refill(RUINS, ...[[2960, 236, 110, 'c'], [3085, 172, 100, 'b'], [3210, 110, 70, 'a'], [4210, 236, 110, 'c'], [4335, 172, 100, 'b'], [4460, 110, 70, 'a']].map(([x, y, w, art]) => ({x, y, w, h: 12, art})));
refill(CHESTS, {x: 1590, y: 312, q: 0, coins: 4}, {x: 3245, y: 110, q: 1, coins: 6, guard: 'dt'}, {x: 4495, y: 110, q: 2, coins: 10, guard: 'tst'}, {x: 4985, y: 312, q: 3, coins: 14, guard: 'bpt'});

/* ---------- monsters. The names of level 1 in shared code stand for these (role) ---------- */
LEVEL.role = {dewcap: 'cog', tuskling: 'rat', stinger: 'bat', thornboar: 'saw', pebbler: 'anvil', stiltwick: 'bat'};
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  cog: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 96, hw: 12, h: 22, reach: 78, warn: 0.4, rest: 0.42, wall: 1, coins: 0.06, jumps: true},
  rat: {trick: {dodge: 0.12}, does: 'swing', hp: 2, speed: 96, hw: 17, h: 28, reach: 54, warn: 0.42, rest: 0.5, wall: 2, coins: 0.2, jumps: true}, // runs along the teeth in front of the road and jumps up behind you
  bat: {does: 'dive', act: 0.95, hp: 1, speed: 100, hw: 15, h: 24, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 104}, // by day it hangs from a bare branch and drops when you reach for an arrow
  saw: {does: 'charge', hp: 5, speed: 64, hw: 27, h: 44, reach: 230, warn: 0.62, rest: 0.8, wall: 4, coins: 0.7, spiky: true}, // the lowered head throws straight shots back. A low blade stops it dead; then, or from above, it can be hurt
  anvil: {does: 'slam', hp: 5, speed: 44, hw: 22, h: 40, reach: 52, warn: 0.52, rest: 0.6, wall: 5, coins: 0.6, spiky: true, wants: 'wall'}, // iron plate in front: bend the arrow over it
});
Object.assign(DROP, {cog: 0.015, rat: 0.025, bat: 0.03, saw: 0.1, anvil: 0.08});
COMERS.splice(0, 9, 'dt', 'dtb', 'dtsbd', 'tsbtdp', 'tsbpdts', 'tsbpdbpt'); // who comes, by the number of walls the city has: d cog, t rat, s bat, b saw, p anvil
Object.assign(NIGHT, {first: 6, more: 3.3, most: 27});
EYE.mast = true; // on poles, so the archers on the wall don't hide it
LEVEL.shielded = (m, vx, vy) => {
  if (['act', 'stun', 'rest'].includes(m.mode) && m.kind !== 'saw' || m.mode === 'stun') return false;
  if (m.kind === 'saw') return ['warn', 'act'].includes(m.mode) && vx * m.face < 0 && Math.abs(vy) < Math.abs(vx) * 0.8;
  return m.kind === 'anvil' && m.mode !== 'warn' && vx * m.face < 0 && Math.abs(vy) < Math.abs(vx) * 0.8;
};
LEVEL.hidden = m => m.rim === 'teeth';
const TEETH = {z: 3.4, y: 16, speed: 1.75, hop: 0.5, behind: 78};
// A rim rat leaves the road for the teeth, runs past you, waits a moment, and jumps up behind you. m.lane: how far towards us it is, in metres.
function rimRat(m, dt) {
  const T = MOBS.rat, out = p.x > edge(1) + 60 && state === 'play';
  if (!m.rim) { if (!m.sly && out && m.mode === 'walk' && m.ground && (m.awake || m.hunts || m.raid) && Math.abs(m.x - p.x) < 330 && Math.abs(m.x - p.x) > 130) { m.sly = true; if (Math.random() < 0.5) { m.rim = 'down'; m.k = 0; m.to = Math.sign(p.x - m.x) || -1; } } return false; }
  m.t = Math.max(m.t, 0); m.mode = 'walk'; m.face = m.rim === 'up' ? -m.to : m.to;
  if (m.rim === 'down') { m.k += dt / TEETH.hop; m.x += m.to * 80 * dt; }
  else if (m.rim === 'teeth') { m.x += m.to * T.speed * TEETH.speed * dt; m.run += dt * 17; m.late = (m.late || 0) + dt; const past = (m.x - p.x) * m.to; if (!out || past > TEETH.behind || m.late > 6) { if (m.x < edge(1) + 40) m.x = edge(1) + 40; m.rim = 'up'; m.k = 0; if (near(m.x)) tone(620, 880, 0.12, 'square', 0.03); burst(m.x, GROUND_Y + 8, ['#ffd766', '#fff'], 5, 80); } }
  else { m.k += dt / (TEETH.hop + 0.12); m.x -= m.to * 46 * dt; }
  const k = Math.min(1, m.k), on = m.rim === 'down' ? k : m.rim === 'up' ? 1 - k : 1; m.lane = TEETH.z * on; m.y = GROUND_Y + TEETH.y * on - (m.rim === 'teeth' ? 0 : Math.sin(k * Math.PI) * 34); m.vx = m.vy = 0;
  if (m.k >= 1) { if (m.rim === 'down') { m.rim = 'teeth'; m.k = 0; } else if (m.rim === 'up') { m.rim = null; m.lane = 0; m.y = GROUND_Y; m.ground = true; m.mode = 'rest'; m.t = 0.3; m.awake = true; } }
  return true;
}
const BRANCH = 128; // how high the bats hang
function perch(m) { // the nearest free branch, for a bat that lives out here
  if (m.perch !== undefined) return m.perch; const x = LEVEL.branches.filter(x => x > edge(1) + 60 && !mobs.some(o => o !== m && o.perch === x)).sort((a, b) => Math.abs(a - m.x) - Math.abs(b - m.x))[0]; return m.perch = x !== undefined && Math.abs(x - m.x) < 460 ? x : null;
}
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; m.was = m.x; if (m.kind === 'rat') return rimRat(m, dt);
  if (m.kind !== 'bat') return false;
  if (m.home && !m.awake && !m.wave && !m.raid && !m.hunts && !awake() && perch(m)) { // hanging: it drops when you stand below it, or when you come for an arrow nearby
    m.hang = true; m.x = m.spawnX = m.perch; m.y = GROUND_Y - BRANCH + 14; m.vx = m.vy = 0; const close = Math.abs(p.x - m.x), greedy = close < 190 && arrows.some(a => (a.mode === 'stuck' || a.jam && !a.ally) && Math.abs(a.x - p.x) < 60);
    if (close < 46 || greedy) { m.awake = true; m.hang = false; m.mode = 'warn'; m.t = 0.45; m.prey = p; if (near(m.x)) (sfx.flap || sfx.swish)(); } return true;
  }
  m.hang = false; if (m.mode !== 'act') return false; // it folds its wings, drops on its prey, and climbs back
  if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
  const down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 360 : 190;
  m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) strike(m, 22, 30);
  const w = wallBefore(m.x), line = w ? w.x : 0; if (w && m.x < line + 14 + T.hw) m.x = line + 14 + T.hw;
  if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; m.goal = null; } return true;
};
LEVEL.reset = resetMagnets;
// An arrow still out after 15 s flies back to you, wherever it lies and whoever holds it (Arnaud, 2026-12-24, for every level). One that jams gears does its work first: it holds as long (MAG.hold), then flies back.
const ARROW_BACK = 15, ARROW_LATE = 6;
function bringBack(dt) {
  for (const a of arrows) { if (a.ghost || a.ally || a.gone) continue; a.out = (a.out || 0) + dt; if (a.out < ARROW_BACK || a.mode === 'orbit' || a.mode === 'planted') continue;
    if (a.mode !== 'home') { if (a.by?.holds === a) a.by.holds = null; comeBack(a); } a.late = (a.late || 0) + dt; if (a.late > ARROW_LATE) { a.gone = true; p.arrows++; sfx.pick(); } }
}
LEVEL.step = dt => { p.was = p.x; stepMagnets(dt); bringBack(dt); };

/* ---------- The Pruning Hand ---------- */
// An iron hand on a cuff that slides along the rim. boss.x: the palm. The cuff with the wrist gears lies on boss.side (-1 left, +1 right), towards you.
// It strikes, then settles so that its wrist gears lie right behind a magnet, and opens its shears. An arrow bent into the gears jams the wrist: the petals open, and the amber seed can be shot until the arrow springs out.
Object.assign(GOLEM, {top: 150, half: 62, coreX: 0, stone: [], aim: 73});
const HAND = {wrist: 66, seedY: 73, seed: 30, up: 380, home: BOSS_HOME};
Object.assign(TUNE.boss, {life: [3, 3, 2], /* hits each part takes: 8, a third less than the 12 it had (Arnaud, 2026-12-24, every boss) */ perJam: 2, gap: [0.65, 0.5, 0.38], slide: [150, 185, 215], open: [5, 4.5, 4.4], jam: [4, 3.5, 3.1], swatWarn: [1, 0.9, 0.8], swat: 0.16, swatReach: 152, liftWarn: 0.85, wind: 0.8, cogLoop: 0.62, /* wind-ups long enough to read the body: Arnaud, 2026-12-24 */ hang: [0.95, 0.8, 0.68], snipWarn: 0.62, snips: [3, 4, 5], cogs: [2, 3, 3], calls: [14, 11, 9], guards: [1, 2, 3], sight: 430, cuffOpen: 1.15, cuffShut: 0.75});
const wristX = () => boss.x + boss.side * HAND.wrist, inHand = x => clamp(x, FIGHT.from, FIGHT.to);
let snips = []; // {x, t}: where a shear is about to strike the road
function calmBoss(x = HAND.home) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, side: -1, face: -1, step: 0, t: 0, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, lift: 0, swat: 0, open: 0, bloom: 0, cuff: 0, beat: 0, spin: 0, taken: 0, home: x, sweep: 0, vx: 0, magnet: null, jam: null};
  waves = []; rocks = []; flames = []; snips = []; gate = null; for (const g of magnets) if (g.boss) { g.call = 0; g.jam = null; }
}
function wakeBoss() { if (boss.mode !== 'roam' || nextRift()) return; say(boss.x, boss.y - 230, 'The hand is awake!', '#ffcb71'); boss.mode = 'roar'; boss.t = 1.3; (sfx.roar || sfx.horn)(); if (!calm) shake = 6; }
function footholds() { return []; }
const seedAt = () => ({x: boss.x + boss.side * 4, y: boss.y - boss.lift - HAND.seedY});
function arrowMeetsBoss(a) {
  const b = boss; if (b.mode === 'fallen' || a.age < 0.02 || b.lift > 60 || Math.abs(a.x - b.x) > 120) return false; const s = seedAt(), d = Math.hypot(a.x - s.x, a.y - s.y); 
  if (d > (b.jam ? HAND.seed : 24)) return false;
  if (a.ghost) a.gone = true; if (b.jam && b.shut <= 0) { if (K.back) comeBack(a); else a.gone = true; hitCore(a); return true; }
  sfx.block(); burst(a.x, a.y, ['#ffd766', '#fff'], 6, 90); a.mode = 'loose'; a.vx *= -0.2; a.vy = -90; a.free = true; return true;
}
// What a magnet does with an arrow while the hand is there (see LEVEL.fly)
LEVEL.pull = (g, d, a) => {
  if (!g.boss) return; const b = boss; if (b.jam) return null; // while the wrist is jammed the way to the seed is free
  if (b.mode === 'open' && Math.abs(g.x + d * MAG.reach - wristX()) < 34) return {x: wristX(), y: MAG.gearY, boss: true};
};
LEVEL.lands = a => { // the bent arrow has reached the wrist
  const b = boss; if (b.mode !== 'open' || b.cuff > 0.5) { sfx.block(); say(a.x, a.y - 34, 'Closed'); a.mode = 'loose'; a.vx = b.side * 60; a.vy = -150; a.free = true; a.age = 0; return; }
  b.jam = a; b.mode = 'jam'; b.t = TUNE.boss.jam[b.phase - 1]; b.taken = 0; b.shut = 0; a.jam = {boss: true, jam: a}; a.x = wristX(); a.y = MAG.gearY; a.a = Math.PI / 2; (sfx.jam || sfx.block)(); hit(0.08, 5); burst(a.x, a.y, ['#dffcff', '#38dcff', '#ffd766'], 24, 170);
};
function unjam() { const a = boss.jam; boss.jam = null; for (const g of magnets) g.call = 0; if (a && !a.gone) { a.jam = null; comeBack(a); } }
// Two quick arrows both count (Arnaud, 2026-12-24, every boss: time to hit twice if you are really quick); the short pause only keeps one volley from counting twice.
function hitCore() {
  const T = TUNE.boss, b = boss, s = seedAt(); b.hits++; b.taken++; b.flash = 0.4; b.shut = 0.09; sfx.kill(); sfx.caught(); hit(0.12, 8); burst(s.x, s.y, ['#ffb12f', '#fff', '#ffe9b0'], 34, 220); shatter(s.x, s.y, 14);
  if (b.hits < T.life[b.phase - 1]) { if (b.taken >= T.perJam) { unjam(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.3; } return; }
  b.hits = 0; waves = []; rocks = []; snips = []; unjam(); if (b.phase === 3) return bossFalls();
  b.phase++; b.arm = b.phase < 3; b.lostAt = b.x; p.hp = Math.min(K.maxHp, p.hp + 1); b.mode = 'roar'; b.t = 1.4; b.turn = 0; (sfx.roar || sfx.horn)(); say(b.x, b.y - 230, b.phase === 2 ? 'It is angry!' : 'Its cuff opens and shuts now!', '#ffcb71');
}
function bossFalls() { // it falls flat on its back and lies there as the bridge to the stairs
  const b = boss; for (const m of mobs) m.mode = 'flee'; b.mode = 'fallen'; b.crumble = b.fell = 3; snips = [];
  const x = clamp(p.x + 170, FIGHT.from + 40, WORLD.max - 150), steps = [...Array(6)].map(() => ({x, y: 900, w: 1, h: 1})); // shared code asks for level 1's steps: here they lie deep under the road
  gate = {x, y: GROUND_Y, steps, foot: x - 60, lift: false, open: false}; buildLand(); rollLoot(x - 130, 180, 2); dropCoins(x - 100, 190, 12); if (!calm) shake = 9;
}
// It settles behind the magnet that is best for you: its wrist gears lie where a bent arrow lands.
function settle() {
  const b = boss, spots = PALMS.flatMap(x => [-1, 1].map(s => ({g: magnets.find(g => g.x === x && g.boss), s, x: x - s * (MAG.reach + HAND.wrist)}))).filter(o => o.x > FIGHT.from - 10 && o.x < WORLD.max - 70 && (p.x - o.x) * o.s > 0), side = Math.sign(p.x - b.x) || b.side;
  spots.sort((q, r) => Math.abs(q.g.x + q.s * 80 - p.x) + (q.s === side ? 0 : 120) - Math.abs(r.g.x + r.s * 80 - p.x) - (r.s === side ? 0 : 120)); const o = spots[0] || {g: magnets.find(g => g.boss), s: 1, x: PALMS[0] - MAG.reach - HAND.wrist};
  b.magnet = o.g; o.g.call = 9; b.goal = o.x; if (o.s !== b.side || Math.abs(o.x - b.x) > 260) { b.mode = 'hop'; b.next = o.s; b.t = 0; } else b.mode = 'slide';
}
const slideTo = (x, v, dt) => { const b = boss, was = b.x; b.x = toward(b.x, inHand(x), v * dt); b.vx = (b.x - was) / dt; b.step += Math.abs(b.x - was); return Math.abs(b.x - inHand(x)) < 0.5; };
function rollCogs(n) { const b = boss; waves.push({x: b.x + b.side * 90, from: b.x, d: b.side, cog: true, n}); if (near(b.x)) tone(130, 60, 0.2, 'sawtooth', 0.08); }
function stepBoss(dt) {
  const T = TUNE.boss, b = boss, i = b.phase - 1; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.t -= dt; b.sweep += dt; b.vx = 0; b.slammed = Math.max(0, b.slammed - dt);
  if (!b.jam) b.spin += dt * (b.mode === 'open' ? 1.5 : 0.7); b.open = toward(b.open, ['open', 'jam', 'roar'].includes(b.mode) || b.mode === 'swatWarn' ? 1 : b.mode === 'fallen' ? 0.6 : 0.15, dt * 3.2); b.bloom = toward(b.bloom, b.jam || b.mode === 'fallen' ? 1 : 0, dt * 6);
  if (!['swatWarn', 'swat', 'swatLow'].includes(b.mode)) b.swat = toward(b.swat, 0, dt * 1.7); // -0.2: drawn back, 1: flat on the road
  if (b.mode === 'roam') { b.sweep = 0; return; } // it sleeps where it lies until the Eye wakes it (rules/sleep.js)
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); b.lift = toward(b.lift, 0, 300 * dt); b.x = toward(b.x, gate.x, 200 * dt); if (!b.crumble) gate.open = true; if (b.crumble > 0.4 && Math.random() < 0.3) burst(b.x + (Math.random() - 0.5) * 120, GROUND_Y - Math.random() * 120, ['#ffb12f', '#ffd766', '#fff'], 4, 90);
    if (gate.open && Math.abs(p.x - gate.x) < 18 && p.y < gate.y + 6 && p.y > gate.y - 60) { state = 'ending'; ending = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } return;
  }
  b.away = Math.abs(p.x - PALMS[1]) > 860 ? b.away + dt : 0; if (b.away > T.losesYou) { unjam(); say(p.x, p.y - 60, 'The Pruning Hand lost sight of you'); return calmBoss(); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[i]; for (let n = 0; n < 2 && mobs.filter(m => Math.abs(m.x - p.x) < 900).length < T.guards[i]; n++) { spawnMob(pick([['dewcap'], ['dewcap', 'stinger'], ['dewcap', 'stinger', 'tuskling']][i]), clamp(p.x + (n ? -380 : 380), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#ffb12f'], 14, 110); } }
  for (const s of snips) { s.t -= dt; if (s.t <= 0) { s.gone = true; burst(s.x, GROUND_Y - 3, ['#ffd766', '#fff', '#ff6b62'], 9, 130); if (near(s.x)) sfx.slash(); if (Math.abs(p.x - s.x) < 20 && p.y > GROUND_Y - (s.light ? WILD.tearH : 62) && p.dodge <= 0) hurtPlayer(s.x); for (const u of targets()) if (Math.abs(u.x - s.x) < 18 && u.y > GROUND_Y - 50) hurtUnit(u); } } snips = snips.filter(s => !s.gone);
  if (b.mode === 'roar') { b.lift = toward(b.lift, 0, 400 * dt); if (b.t <= 0) { b.mode = 'idle'; b.t = 0.3; } }
  else if (b.mode === 'idle') {
    b.lift = toward(b.lift, 0, 400 * dt); if (b.t > 0) return; b.turn++;
    if (b.turn % (i > 1 ? 5 : 4) === 0) return settle(); const side = Math.sign(p.x - b.x) || 1, k = Math.random();
    if (side !== b.side || k < 0.36 && b.last !== 'lift') { b.mode = 'liftWarn'; b.t = T.liftWarn; } else if (k < 0.7 && b.last !== 'swat') { b.mode = 'come'; b.t = 1.6; } else if (i && k < 0.86) { b.mode = 'cogs'; b.t = T.wind; b.thrown = 0; b.wound = false; } else { b.mode = 'snip'; b.t = T.wind; b.thrown = 0; b.last = 'snip'; }
  }
  // Up and out of sight, and down again where you stand: the shadow on the road shows where.
  else if (b.mode === 'liftWarn') { b.last = 'lift'; b.lift = -8 * Math.sin(Math.max(0, b.t) / T.liftWarn * Math.PI); if (b.t <= 0) { b.mode = 'up'; b.t = T.hang[i] + 0.4; if (near(b.x)) (sfx.rush || sfx.swish)(); } }
  else if (b.mode === 'up') { b.lift = Math.min(HAND.up, b.lift + 1100 * dt); if (b.lift > 250) { if (b.t > 0.32) slideTo(p.x, 520, dt); b.side = Math.sign(p.x - b.x) || b.side; } if (b.t <= 0) b.mode = 'fall'; }
  else if (b.mode === 'fall') { b.lift -= 1500 * dt; if (b.lift <= 0) { b.lift = 0; b.slammed = 0.3; b.mode = 'idle'; b.t = T.gap[i] + 0.4; if (!calm) shake = 8; sfx.wall(); burst(b.x, GROUND_Y - 4, ['#ffd766', '#fff', '#c98d45'], 22, 190); for (const d of [-1, 1]) waves.push({x: b.x + d * 34, from: b.x, d}); if (Math.abs(p.x - b.x) < 44 && p.y > GROUND_Y - 90 && p.dodge <= 0) hurtPlayer(b.x); } }
  // It bends over its own wrist and slaps the road on your side.
  else if (b.mode === 'come') { b.last = 'swat'; const gap = Math.abs(p.x - b.x); if (gap < 150 || b.t <= 0 || slideTo(p.x - b.side * 135, T.slide[i], dt)) { b.mode = 'swatWarn'; b.t = T.swatWarn[i]; if (near(b.x)) tone(300, 520, 0.2, 'triangle', 0.05); } }
  else if (b.mode === 'swatWarn') { b.swat = toward(b.swat, -0.22, dt * 0.8); if (b.t <= 0) { b.mode = 'swat'; b.t = T.swat; } }
  else if (b.mode === 'swat') { b.swat = 1 - 1.22 * Math.max(0, b.t) / T.swat; if (b.t <= 0) { b.swat = 1; b.mode = 'swatLow'; b.t = 0.5; if (!calm) shake = 7; sfx.wall(); const at = b.x + b.side * 120; burst(at, GROUND_Y - 4, ['#ffd766', '#fff', '#c98d45'], 24, 190); const d = (p.x - b.x) * b.side; if (d > 20 && d < T.swatReach && p.y > GROUND_Y - 46 && p.dodge <= 0) { if (p.catching > 0) { p.catching = 0; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); p.safe = Math.max(p.safe, 0.5); } else hurtPlayer(b.x); } for (const u of targets()) { const d = (u.x - b.x) * b.side; if (d > 20 && d < T.swatReach && u.y > GROUND_Y - 46) hurtUnit(u); } } }
  else if (b.mode === 'swatLow') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[i] + 0.3; } }
  // The shears stab the road one after the other; a bright ring shows each place.
  else if (b.mode === 'snip') { if (b.t <= 0) { const n = T.snips[i], d = b.thrown - (n - 1) / 2; if (b.thrown >= n) { b.mode = 'idle'; b.t = T.snipWarn + T.gap[i]; } else { if (!b.thrown) b.aimX = p.x; snips.push({x: clamp(b.thrown % 2 ? p.x : b.aimX + d * 58, LEFT, WORLD.max - 10), t: T.snipWarn, all: T.snipWarn}); b.t = 0.24; b.thrown++; } } }
  else if (b.mode === 'cogs') { b.last = 'cogs'; if (!b.wound) { if (b.t <= 0) { b.wound = true; b.away1 = false; b.t = T.cogLoop; } } // winds up, then lets one go at 30 % of every swing
    else { if (!b.away1 && b.t < T.cogLoop * 0.7) { b.away1 = true; rollCogs(b.thrown); } if (b.t <= 0) { b.away1 = false; b.t = T.cogLoop; if (++b.thrown >= T.cogs[i]) { b.mode = 'idle'; b.t = T.gap[i] + 0.5; } } } }
  else if (b.mode === 'slide') { b.magnet.call = 9; if (slideTo(b.goal, 210, dt)) openUp(); }
  else if (b.mode === 'hop') { const k = b.t = Math.max(0, b.t) + dt * 2; b.magnet.call = 9; if (!b.down) { b.lift += 900 * dt; if (b.lift > 330) { b.down = true; b.x = inHand(b.goal); b.side = b.next; } } else { b.lift = Math.max(0, b.lift - 520 * dt); if (!b.lift) { b.down = false; openUp(); } } }
  else if (b.mode === 'open') {
    b.beat += dt; const round = T.cuffOpen + T.cuffShut; b.cuff = toward(b.cuff, i === 2 && b.beat % round > T.cuffOpen ? 1 : 0, dt * 7); b.magnet.call = Math.max(b.magnet.call, 0.3);
    if (b.t <= 0 && !arrows.some(a => a.bent?.to.boss && a.mode === 'orbit' && !a.jam)) { b.magnet.call = 0; b.mode = 'idle'; b.t = T.gap[i]; b.cuff = 0; }
  }
  else if (b.mode === 'jam') { b.cuff = 0; if (b.t <= 0) { unjam(); b.mode = 'idle'; b.t = T.gap[i] + 0.2; } }
  if (state !== 'play') return;
}
function openUp() { const b = boss; b.mode = 'open'; b.t = TUNE.boss.open[b.phase - 1]; b.beat = 0; b.cuff = 0; if (near(b.x)) tone(240, 480, 0.35, 'triangle', 0.06); }
