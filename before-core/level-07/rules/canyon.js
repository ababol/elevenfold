// Elevenfold, level 7, Canyon of Twins: everything that differs from level 1's rules. Loaded after folk.js; changes the numbers of data.js in place and replaces the boss.
// THE RULE OF THE FLOOR: hoops stand in pairs (rules/hoops.js). What you shoot into one comes out of the other, the same way: over a wall, above a ledge, or, shot backwards, into the back of what comes at you.
const refill = (list, ...items) => list.splice(0, list.length, ...items);
const TOWER_SIZE = 0.85; [5.24, 5.94, 6.64, 7.44].forEach((m, i) => STAGES[i].deck = Math.round(m * TOWER_SIZE * 20) - 7); [0, 72, 86, 99].forEach((top, i) => STAGES[i].top = top); // Astra's towers and walls, in px
Object.assign(LEVEL, {number: 7, dry: true, name: 'Canyon of Twins', boss: 'The Fossil Eater', done: 'The seventh floor of the castle comes next.'});

/* ---------- the land ---------- */
refill(WOODS, [1360, 1790], [2600, 3130], [3880, 4340]); refill(PLAINS); refill(VISTAS); QUIET.splice(1);
const NARROWS = [[1300, 1960], [2950, 3360], [4000, 4650]]; // where the canyon closes in (view/areas.js)
const SHELF = {a: [124, 236, 0], b: [124, 172, 1], c: [72, 110, 2]}, shelf = (k, x) => { const [w, y, art] = SHELF[k]; return {x: x - w / 2, y, w, h: 12, art}; }; // strata ledges by Astra: 3.8, 7 and 10.1 m high
refill(RUINS, shelf('a', 1960), shelf('a', 2742), shelf('a', 3060), shelf('b', 3215), shelf('c', 3350), shelf('a', 4028)); // between a wall and the land that comes next, never before farms and houses
const LOW = GROUND_Y - HOOP.height, stands = {spur: 71, tall: 111}, on = (x, how) => ({x, how, y: (how === 'ground' ? GROUND_Y : typeof how === 'string' ? GROUND_Y - stands[how] : how) - HOOP.height}); // how a hoop stands: on the road, on a low or a tall rock, or on a ledge (its height)
const pair = (x, X, how, more) => ({lo: on(x, 'ground'), hi: on(X, how), ...more});
const RINGS = [BOSS_HOME, BOSS_HOME + 300, BOSS_HOME + 590], RING_LOW = 122, RING_Y = 180; // where the Fossil Eater winds itself round a high hoop, and how far to the left the low one stands
LEVEL.hoops = [
  ...LINES.map(x => ({...pair(x - 70, x + (Math.abs(x + 120 - CAMP) < 130 ? 275 : 122), 'spur'), line: x})), // the low one behind the wall, the high one before it
  pair(2960, 3215, 172), pair(4310, 4028, 236),
  ...RINGS.map(x => ({lo: on(x - RING_LOW, 'ground'), hi: {x, y: RING_Y, how: 'tall'}, boss: true}))];
refill(CHESTS, {x: 1590, y: 312, q: 0, coins: 4}, {x: 2742, y: 236, q: 0, coins: 5}, {x: 3350, y: 110, q: 2, coins: 10, guard: 'ts'}, {x: 3995, y: 236, q: 1, coins: 8}, {x: 4945, y: 312, q: 3, coins: 14, guard: 'bps'});

/* ---------- monsters: five kinds. The names of level 1 in shared code stand for these (role) ---------- */
LEVEL.role = {dewcap: 'hopper', tuskling: 'lizard', stinger: 'hook', thornboar: 'coil', pebbler: 'crab', stiltwick: 'hook'};
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  hopper: {trick: {dodge: 0.24}, does: 'leap', hp: 1, speed: 104, hw: 11, h: 17, reach: 84, warn: 0.38, rest: 0.42, wall: 1, coins: 0.06, jumps: true},
  lizard: {does: 'swing', hp: 2, speed: 92, hw: 19, h: 23, reach: 50, warn: 0.42, rest: 0.5, wall: 2, coins: 0.2, spiky: true, shoots: true}, // the plate stops an arrow from the front, then it is up for a moment. From behind nothing protects it. It spits: catch it
  hook: {trick: {catch: 0.4}, does: 'dive', act: 0.95, hp: 1, speed: 112, hw: 17, h: 24, reach: 165, warn: 0.48, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 126}, // likes to hang before a high hoop and snaps up what comes out, once
  coil: {does: 'charge', hp: 5, speed: 58, hw: 27, h: 33, reach: 210, warn: 0.6, rest: 0.6, wall: 4, coins: 0.7, spiky: true}, // nothing gets past its collar from the front. From behind, steeply from above, or while it is dazed
  crab: {does: 'slam', hp: 6, speed: 44, hw: 19, h: 34, reach: 52, warn: 0.5, rest: 0.55, wall: 5, coins: 0.6, spiky: true, wants: 'wall'}, // soft in front, a rock on its back
});
Object.assign(DROP, {hopper: 0.015, lizard: 0.025, hook: 0.03, coil: 0.09, crab: 0.08});
refill(COMERS, 'dt', 'dtd', 'dtsdt', 'dtbtds', 'tstbdsp', 'tsbptsb'); // who comes, by the number of walls the town has
Object.assign(NIGHT, {first: 7, more: 3, most: 24});
LEVEL.shielded = (m, vx, vy) => {
  const front = vx * m.face < 0, steep = Math.abs(vy) > Math.abs(vx) * 0.9;
  if (m.kind === 'lizard') { if (!front || m.bare > 0 || ['warn', 'act', 'stun'].includes(m.mode)) return false; m.bare = 1.25; return true; }
  if (m.kind === 'coil') return front && !steep && m.mode !== 'stun';
  if (m.kind === 'crab') return m.mode !== 'stun' && (!front || vy > Math.abs(vx) * 1.3);
  return false;
};
// The hoop a Hookbill guards: a high one whose low twin is beside her, or whose way she shoots.
const mouthFor = m => hoops.find(h => !h.shut && Math.abs(h.lo.x - p.x) < 150 && h.hi.y < LOW - 20 && Math.abs(h.hi.x - m.x) < 320 && !mobs.some(o => o !== m && o.kind === 'hook' && o.keeps === h));
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; m.bare = Math.max(0, (m.bare || 0) - dt);
  if (T.does !== 'dive') return false;
  if (m.mode === 'walk' && !m.tricked && !m.hunts) { // hangs before the opening until it has caught one arrow or has waited long enough
    if (!m.keeps && !(m.bored > now)) { m.keeps = mouthFor(m) || null; m.kept = 0; } const h = m.keeps;
    if (h && !h.shut && Math.abs(h.lo.x - p.x) < 210 && (m.kept += dt) < 6) { const out = Math.sign(h.hi.x - h.lo.x) || 1, gx = h.hi.x + out * 74, gy = h.hi.y + T.h / 2 + Math.sin(m.sway * 2.4) * 5; m.vx = toward(m.vx, clamp((gx - m.x) * 3, -150, 150), 700 * dt); m.vy = toward(m.vy, clamp((gy - m.y) * 3, -120, 120), 700 * dt); m.x += m.vx * dt; m.y += m.vy * dt; m.face = -out; m.run += dt * 14; const w = wallBefore(m.x); if (w && m.x < w.x + 14 + T.hw) m.x = w.x + 14 + T.hw; return true; }
    if (h) { m.keeps = null; m.bored = now + 5; }
  } else if (m.mode !== 'rest') m.keeps = null;
  if (m.mode === 'act') { // folds its wings, drops on its prey, and climbs back
    if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
    const down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 370 : 190;
    m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) strike(m, 22, 30);
    const w = wallBefore(m.x), line = w ? w.x : 0; if (w && m.x < line + 14 + T.hw) m.x = line + 14 + T.hw;
    if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; m.goal = null; } return true;
  }
  return false;
};

/* ---------- the hoops ---------- */
LEVEL.reset = () => resetHoops(LEVEL.hoops);
LEVEL.step = dt => { const wall = edge(1); for (const h of hoops) if (!h.boss) h.shut = h.hi.x < wall; stepHoops(dt); }; // a pair that is all inside the town runs dry: there you shoot as you like
LEVEL.fly = (a, dt) => passGiant(a, dt) || passHoop(a, dt);
LEVEL.shot = (s, dt) => !s.ally && passHoop(s, dt); // what they spit goes through too. The soldiers shoot over everything
// The end is a gentle ramp: she walks up, no need to jump.
function stairsStop(b, half, feet) {
  if (b === p && gate.lift) return; const end = gate.steps[5].x + gate.steps[5].w - half; if (b === p && b.x > end) { b.x = end; b.vx = Math.min(0, b.vx); }
  const s = gate.steps.findLast(s => b.x > s.x - half * 0.4); if (!s || b.x > end + 1 || feet <= s.y + 0.5) return;
  if (feet - s.y < 20 && b.vy >= 0) { b.y = s.y; b.vy = 0; b.ground = true; b.on = s; } else { b.x = s.x - half; b.vx = Math.min(0, b.vx); }
}

/* ---------- the Fossil Eater ---------- */
// A serpent of fossil bones. It winds itself round a high hoop, holds its tail before its one amber eye, and strikes from there. When the tail drops, the eye stands right before the hoop: shoot into the low one.
// Everything else on it is stone: arrows stay in it and carry you. Then it pours into the road and comes up at another hoop.
Object.assign(GOLEM, {top: 232, half: 100, coreX: 116, stone: []});
const EATER = {eyeX: 116, eyeR: 17, bone: 16, skull: 24, top: 84,
  // Only what one sees stops an arrow. Its body lies well behind the road, so this is where each bone appears from the front, measured from boss.x. The picture replaces it with the true places (boss.seen).
  at: [[151, 200], [175, 216], [187, 234], [182, 248], [162, 257], [134, 258], [103, 257], [71, 256], [40, 256], [9, 256], [-22, 256], [-53, 252], [-80, 239], [-101, 218], [-111, 190], [-110, 159], [-96, 130], [-72, 107], [-41, 94], [-7, 90], [26, 95], [57, 110], [82, 133]].flatMap((q, i, l) => i ? [[(q[0] + l[i - 1][0]) / 2, (q[1] + l[i - 1][1]) / 2], q] : [q]), head: [144, 196]};
const meetsBone = (x, y) => { const s = boss.seen || EATER, [hx, hy] = s.head; return Math.hypot(x - hx, y - hy) < EATER.skull || s.at.some(b => Math.hypot(x - b[0], y - b[1]) < EATER.bone); };
Object.assign(TUNE.boss, {hitsPerPhase: 3, perOpen: 2, gap: [1.05, 0.8, 0.6], open: [3.2, 2.7, 2.35], drops: 0.4, strikeWarn: 1.1, strike: 0.35, back: 0.6, sweepWarn: 1.15, sweep: 0.4, spitWarn: 1.15, spit: 0.3, dive: 0.9, travel: 1.3, breach: 1.9, rise: 1, waveSpeed: 285, waveReach: 520, arrowHold: [12, 7, 5.5], calls: [14, 11, 9], guards: [1, 2, 3], sight: 400, topTime: 4});
const eyeAt = () => boss.act ? actEye() : ({x: boss.x + EATER.eyeX, y: RING_Y}), coiled = () => !['dive', 'travel', 'breach', 'rise', 'fallen'].includes(boss.mode), eyeOpen = () => boss.mode === 'open' && boss.shut <= 0;
function calmBoss(x = RINGS[1]) {
  unstow();
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, len: 2, turn: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, to: x, from: x, aim: x, taken: 0};
  waves = []; rocks = []; flames = []; gate = null;
}
const bossDoes = (mode, t) => { boss.mode = mode; boss.t = boss.len = t; };
window.eyeLit = h => !boss.act && eyeOpen() && h.hi.x === boss.x;
LEVEL.frame = () => boss.act && boss.mode !== 'fallen' ? boss.cx : coiled() ? (Math.min(p.x - 60, boss.x - 140) + Math.max(p.x + 60, boss.x + 230)) / 2 : lerpTo(p.x, clamp(boss.mode === 'breach' ? boss.aim : boss.to, p.x - 260, p.x + 260), 0.4);
const lerpTo = (a, b, k) => a + (b - a) * k;
function wakeBoss() { if (boss.mode !== 'roam' || nextRift()) return; say(boss.x, 60, 'It is awake!', '#ffb0a0'); bossDoes('roar', 1.3); sfx.kill(); if (!calm) shake = 6; }
function footholds() {
  if (boss.act || !coiled() || Math.abs(p.x - boss.x) > 260) return [];
  const arch = (boss.seen || EATER).at.some(b => Math.abs(b[0]) < 45 && Math.abs(b[1] - EATER.top - 16) < 36);
  return [...arch ? [{x: boss.x - 38, y: EATER.top, w: 76, boss: true}] : [], ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
}
function arrowMeetsBoss(a) {
  if (boss.act) return arrowMeetsAct(a);
  if (!coiled()) return false; const through = a.twin?.boss && a.vx > 0, e = eyeAt(), bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx = -70; a.vy = -90; };
  if (['roam', 'roar', 'idle', 'open'].includes(boss.mode) && Math.abs(a.x - e.x) < EATER.eyeR && Math.abs(a.y - e.y) < EATER.eyeR + 3) { // the eye, or the tail before it. Only a straight shot gets in under the brow
    const open = eyeOpen() && a.vx > 0 && Math.abs(a.vy) < Math.abs(a.vx) * 0.6; bounce(); if (open) hitCore(); else { sfx.block(); burst(a.x, a.y, ['#ffd98a', '#fff'], 6, 80); wakeBoss(); } return true;
  }
  if (through) return false; // from the hoop it flies in front of the coil
  if (a.age < 0.03 || !meetsBone(a.x - boss.x, a.y)) return false;
  sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = TUNE.boss.arrowHold[boss.phase - 1]; if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#e8cfa0', '#b7793f'], 5, 50); wakeBoss(); return true;
}
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
function hitCore(power = 1) {
  const T = TUNE.boss; boss.hits += power; boss.taken++; boss.flash = 0.35; boss.shut = boss.taken < T.perOpen ? 0.12 : 0.45; /* a quick second arrow counts too (Arnaud, 2026-12-24: time to hit twice) */ sfx.kill(); sfx.caught(); hit(0.12, 8); const e = eyeAt(); burst(e.x, e.y, ['#ffb52e', '#fff3c0', '#ff7a1e'], 34, 210); burst(e.x - 40, e.y - 30, ['#e8cfa0', '#b7793f', '#2a2540'], 16, 170);
  if (boss.hits < T.hitsPerPhase) { if (boss.taken >= T.perOpen) boss.t = Math.min(boss.t, 0.4); return; } boss.hits = 0; waves = []; rocks = [];
  if (boss.phase === 3) return bossFalls();
  boss.phase++; p.hp = Math.min(K.maxHp, p.hp + 1); if (p.on?.boss) throwOff(); shed(); bossDoes('roar', 1.3); boss.turn = 0; say(e.x, 60, boss.phase === 2 ? 'It is angry!' : 'It bites its own tail!', '#ffb0a0'); // rules/phases.js goes on from here
}
function bossFalls() {
  for (const m of mobs) m.mode = 'flee'; boss.mode = 'fallen'; boss.crumble = 1.6; shed();
  // Its body lies down as a ramp to the cave door in the cliff, close to her, so that the door is in the picture. The hoops that stood there go down with it.
  const x0 = Math.min(Math.max(boss.x - 160, p.x + 60), WORLD.max - 270), steps = [...Array(6)].map((_, i) => ({x: x0 + i * 26, y: 297 - i * 15, w: i === 5 ? 110 : 26, h: 12, stair: true, solid: true}));
  gate = {x: steps[5].x + 68, y: steps[5].y, steps, foot: x0, lift: p.x > x0 - 5, open: false}; hoops = hoops.filter(h => h.i !== 90 && ![h.lo, h.hi].some(o => o.x > x0 - 30 && o.x < x0 + 300)); buildLand(); rollLoot(x0 - 60, 200, 2); dropCoins(x0 - 40, 220, 14);
}
function lash() { boss.slammed = 0.3; if (!calm) shake = 7; const d = p.x < boss.x + 40 ? -1 : 1, x = boss.x - 100 + d * 40; waves.push({x, from: x, d}); if (boss.phase > 2) waves.push({x: x - d * 70, from: x - d * 70, d}); burst(x, 306, ['#d99a62', '#8a4a5a', '#fff'], 16, 160); } // two in a row at the end
function spit() { const e = eyeAt(), n = 2 + boss.phase; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 62, LEFT, WORLD.max - 10), t = 1.15 + i * 0.09, x = e.x - 50, y = e.y + 20; rocks.push({x, y, goal, vx: (goal - x) / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } }
function bite() { // the head snaps down on the road where she stood when it began
  const b = boss; if (b.bitten || Math.abs(p.x - b.aim) > 34 || p.y < GROUND_Y - 52) return; if (p.catching > 0) { p.catching = 0; b.bitten = true; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); b.parried = true; return; } if (hurtPlayer(b.aim + 40)) b.bitten = true;
}
const nextRing = () => { const list = RINGS.filter(x => x !== boss.x), close = [...list].sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x)); return boss.phase < 3 ? close[0] : pick(list); };
function opens() { const T = TUNE.boss, b = boss; bossDoes('open', T.open[b.phase - 1] + (b.phase === 1 && !b.hits ? 1.2 : 0)); b.shut = T.drops; b.taken = 0; b.parried = false; } // longer until the first hit, so there is time to see it
function leaves() { const b = boss; if (p.on?.boss) throwOff(); shed(); b.to = nextRing(); b.from = b.x; bossDoes('dive', TUNE.boss.dive); }
function stepBoss(dt) {
  const T = TUNE.boss, b = boss; b.flash = Math.max(0, b.flash - dt); b.shut = b.mode === 'open' ? Math.max(0, b.shut - dt) : 1; b.slammed = Math.max(0, b.slammed - dt); b.t -= dt;
  if (b.mode === 'roam') { if (Math.abs(p.x - b.x) < T.sight) wakeBoss(); if (b.mode === 'roam' && b.t <= 0) b.t = b.len = 4; return; }
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; if (b.crumble > 0 && Math.random() < 0.3) burst(b.x + (Math.random() - 0.4) * 240, 312 - Math.random() * 180 * b.crumble / 1.6, ['#e8cfa0', '#b7793f', '#ffb52e', '#fff'], 4, 80);
    if (gate.open && p.x > gate.x - 18 && p.y < gate.y + 6 && p.y > gate.y - 60) { state = 'ending'; ending = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } return;
  }
  b.away = Math.abs(p.x - b.x) > 900 ? b.away + dt : 0; if (b.away > T.losesYou && coiled()) { shed(); say(p.x, p.y - 60, 'The Fossil Eater lost sight of you'); return calmBoss(b.x); }
  if (b.act) return stepAct(dt); // the second and third phase: rules/phases.js
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['hopper'], ['hopper', 'hook'], ['hopper', 'hook', 'lizard']][b.phase - 1]), clamp(b.x + (i ? -360 : 190), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); if (m) burst(m.x, middle(m), ['#ff8a5c', '#fff'], 14, 110); } }
  const next = () => { bossDoes('idle', T.gap[b.phase - 1]); };
  if (b.seen && coiled()) for (const a of arrows) if (a.mode === 'planted' && !b.seen.at.concat([b.seen.head]).some(q => Math.hypot(a.x - b.x - q[0], a.y - q[1]) < 48)) { a.mode = 'loose'; a.vx = 0; a.vy = -40; } // the bones moved away from under it
  if (b.mode === 'roar') { if (b.t <= 0) b.phase > 1 ? bossDoes('dive', T.dive) : bossDoes('idle', 0.5); }
  else if (b.mode === 'idle') {
    if ((b.flinch = Math.max(0, (b.flinch || 0) - dt)) > 0 && (b.stall = (b.stall || 0) + dt) < 0.5) b.t = Math.max(b.t, 0.2); // the soldiers' arrows make it flinch, but may not keep it from its next move
    if (b.t <= 0) { b.stall = 0; const n = b.turn++ % 4, gap = Math.abs(p.x - b.x); // attack, open, moves on, open: never more than one attack between two chances
      if (n % 2) { if (b.turn === 2 && b.phase > 1 && !b.moved) { b.moved = true; b.turn = 3; leaves(); } else opens(); } else if (n === 2 || gap > 480) leaves();
      else { const r = Math.random(); b.aim = p.x; b.bitten = false; if (gap < 330 && r < 0.45) bossDoes('strikeWarn', T.strikeWarn); else if (r < 0.75 && !p.on?.boss) bossDoes('sweepWarn', T.sweepWarn); else bossDoes('spitWarn', T.spitWarn); } } }
  else if (b.mode === 'strikeWarn') { if (b.t > 0.28) b.aim = clamp(p.x, b.x - 330, b.x + 330); if (b.t <= 0) { bossDoes('strike', T.strike); sfx.slash(); } }
  else if (b.mode === 'strike') { if (b.t < T.strike * 0.6) bite(); if (b.t <= 0) { b.slammed = 0.3; if (!calm) shake = 5; burst(b.aim, 306, ['#d99a62', '#fff'], 14, 140); for (const u of targets()) if (Math.abs(u.x - b.aim) < 36) hurtUnit(u); if (b.parried) { b.turn = 2; opens(); } else bossDoes('back', T.back); } } // parried: its eye lies open at once
  else if (b.mode === 'back') { if (b.t <= 0) next(); }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) { bossDoes('sweep', T.sweep); b.lashed = false; } }
  else if (b.mode === 'spitWarn') { if (b.t <= 0) { bossDoes('spit', T.spit); spit(); } }
  else if (b.mode === 'sweep' || b.mode === 'spit') { if (b.mode === 'sweep' && !b.lashed && b.t <= 0.2) { b.lashed = true; lash(); } if (b.t <= 0) next(); }
  else if (b.mode === 'open') { if (b.t <= 0) next(); }
  else if (b.mode === 'dive') { if (Math.random() < 0.4) burst(b.x + 60, 308, ['#d99a62', '#8a4a5a'], 3, 110); if (b.t <= 0) b.phase > 1 ? startAct(2) : bossDoes('travel', T.travel); }
  else if (b.mode === 'travel') { // only the spines show. From the second phase on it leaps over her on the way
    const k = 1 - b.t / b.len, x = b.from + (b.to - b.from) * k; if (Math.random() < 0.5) burst(x, 309, ['#d99a62', '#8a4a5a', '#fff'], 2, 90);
    if (b.t <= 0) { b.from = b.x; if (b.phase > 1 && !b.leapt) { b.leapt = true; b.aim = clamp(p.x, RINGS[0] - 320, WORLD.max - 60); bossDoes('breach', T.breach); } else { b.leapt = false; b.x = b.to; bossDoes('rise', T.rise); } } }
  else if (b.mode === 'breach') { // out of the road on one side of her, over her head, and down where she stood: move on, or roll
    const k = 1 - b.t / b.len; if (k < 0.56) b.aim = clamp(p.x, RINGS[0] - 320, WORLD.max - 60); if (!b.fell && k > 0.7) { b.fell = true; b.slammed = 0.3; if (!calm) shake = 9; burst(b.aim, 306, ['#d99a62', '#8a4a5a', '#fff'], 26, 200); if (Math.abs(p.x - b.aim) < 40 && p.y > GROUND_Y - 90) hurtPlayer(b.aim); for (const u of targets()) if (Math.abs(u.x - b.aim) < 40) hurtUnit(u); }
    if (b.t <= 0) { b.fell = false; b.from = b.aim; bossDoes('travel', T.travel * 0.6); } }
  else if (b.mode === 'rise') { if (Math.random() < 0.4) burst(b.x + (Math.random() - 0.3) * 160, 308, ['#d99a62', '#8a4a5a'], 3, 120); if (b.t <= 0) { b.moved = false; bossDoes('idle', 0.35); } }
  if (state !== 'play') return;
  b.onTop = p.on?.boss && p.y < RING_Y - 60 ? b.onTop + dt : 0; if (b.onTop > T.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
}
