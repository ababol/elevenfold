// Elevenfold, level 8, Bubble Trench: everything that differs from level 1's rules. Loaded after folk.js; changes the numbers of data.js in place and replaces the boss.
// THE RULE OF THE FLOOR is in rules/bubbles.js. It matters because of the Sail Slug: its fin stops every low shot, for itself and for all who walk behind it. A bubble lifts your arrow over it.
const refill = (list, ...items) => list.splice(0, list.length, ...items);
const TOWER_SIZE = 0.85; // Astra's towers are taller than level 1's: the decks where the archers stand, in px
[5.24, 5.94, 6.64, 7.44].forEach((m, i) => STAGES[i].deck = Math.round(m * TOWER_SIZE * 20) - 7); [0, 75, 90, 102].forEach((top, i) => STAGES[i].top = top); // the walls too
Object.assign(LEVEL, {number: 8, dry: true, name: 'Bubble Trench', boss: 'The Old Nautilus', done: 'The eighth floor of the castle comes next.'});

/* ---------- the land ---------- */
// The road of the tower defence (25 December 2026) ends a little later than level 1's: this boss rolls and needs the room.
GROUND.w += 6000 - WORLD.max; WORLD.max = 6000;
refill(WOODS, [1360, 1710], [1790, 2470], [3340, 3560]); /* the kelp forest, and some between the ships */ refill(PLAINS, [-99999, -99990]); refill(VISTAS);
const BEDS = [5170, 5320, 5470, 5620, 5770]; // the springs of the boss, beyond the last wall
LEVEL.springs = [...LINES.map((x, i) => ({x: x + [112, 62, 112, 78, 72, 112][i], wait: 1 + i * 1.3})), ...[860, 1440, 1960, 2430, 2960, 3300, 3700, 4250, 4545].map((x, i) => ({x, wait: 0.6 + (i * 1.7) % 4})), ...BEDS.map((x, i) => ({x, boss: true, every: 5, wait: 0.4 + (i * 1.9) % 5}))]; // one in front of every wall
// Broken decks to stand on: [x, y, width, model of a ledge]
refill(RUINS, ...[[2622, 236, 120, 0], [2708, 172, 120, 3], [3010, 236, 120, 0], [3110, 172, 120, 3], [3210, 110, 70, 4], [3896, 236, 120, 0], [3990, 172, 120, 3]].map(([x, y, w, art]) => ({x, y, w, h: 12, art})));
refill(CHESTS, {x: 1590, y: 312, q: 0, coins: 4}, {x: 2770, y: 172, q: 0, coins: 6}, {x: 4052, y: 172, q: 2, coins: 10, guard: 'ts'}, {x: 4960, y: 312, q: 3, coins: 14, guard: 'bpk'});

/* ---------- monsters: six kinds. The names of level 1 in shared code stand for these (role) ---------- */
LEVEL.role = {dewcap: 'flea', tuskling: 'shrimp', stinger: 'skate', thornboar: 'slug', pebbler: 'crab', stiltwick: 'angler'};
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  flea: {trick: {dodge: 0.2}, does: 'leap', hp: 1, speed: 100, hw: 11, h: 19, reach: 88, warn: 0.38, rest: 0.4, wall: 1, coins: 0.06, jumps: true, light: true},
  shrimp: {trick: {dodge: 0.1, catch: 0.14}, does: 'swing', hp: 2, speed: 104, hw: 15, h: 25, reach: 50, warn: 0.38, rest: 0.45, wall: 2, coins: 0.2, jumps: true},
  skate: {does: 'dive', act: 0.95, hp: 1, speed: 108, hw: 17, h: 24, reach: 170, warn: 0.5, rest: 0.85, wall: 1, coins: 0.2, flies: true, high: 118}, // over every fin and every low shot
  slug: {does: 'slam', hp: 5, speed: 34, hw: 30, h: 28, reach: 56, warn: 0.62, rest: 0.9, wall: 4, coins: 0.7, spiky: true}, // see finOf
  crab: {does: 'slam', hp: 6, speed: 46, hw: 20, h: 36, reach: 56, warn: 0.52, rest: 0.55, wall: 8, coins: 0.6, spiky: true, wants: 'wall'},
  angler: {does: 'sting', hp: 3, speed: 62, hw: 15, h: 26, reach: 190, warn: 0.6, rest: 1.5, wall: 2, coins: 0.36, flies: true, high: 78},
});
Object.assign(DROP, {flea: 0.015, shrimp: 0.025, skate: 0.03, slug: 0.09, crab: 0.09, angler: 0.05});
COMERS.splice(0, 9, 'dt', 'dtt', 'dttds', 'dtbtdp', 'tstbpdsk', 'tsbpktbs'); // who comes, by the number of walls the town has
Object.assign(NIGHT, {first: 8, more: 5, most: 40, freed: 0.68});

/* ---------- the sail of a slug: a plate that stands up on its back ---------- */
const FIN = {high: 66, at: 6};
const finDown = m => m.fold > 0 || ['warn', 'act', 'stun'].includes(m.mode);
// Stops what crosses the plate from the slug's front. Over the top, from behind, or while it is folded, everything passes.
function meetsFin(a, dt) {
  if (a.freed > 0 && a.y < GROUND_Y - FIN.high + 4) return false;
  for (const m of mobs) { if (m.kind !== 'slug' || m.dead || finDown(m) || a.vx * m.face >= 0) continue; const x = m.x + m.face * FIN.at, next = a.x + a.vx * dt; if ((a.x - x) * (next - x) > 0 || a.y < m.y - FIN.high || a.y > m.y) continue;
    m.ring = 0.3; if (near(m.x)) sfx.block(); burst(x, a.y, ['#ffbd5b', '#fff0e3'], 5, 70); return m; }
  return false;
}
LEVEL.shielded = (m, vx, vy) => false;
LEVEL.fly = (a, dt) => {
  if (!a.fell) { const m = meetsFin(a, dt); if (m) { if (a.freed > 0) m.fold = 1.6; if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx *= -0.12; a.vy = -120; a.freed = 0; } return true; } }
  const ink = shots.find(s => s.ink && Math.hypot(s.x - a.x, s.y - a.y) < 15); if (ink) { ink.gone = true; sfx.pop?.(ink.x); burst(ink.x, ink.y, INK, 14, 110); if (!(a.pierce-- > 0)) { if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx *= -0.1; a.vy = -90; a.freed = 0; } return true; } }
  if (a.freed > 0) helpAim(a, dt);
  return bubbleArrow(a, dt);
};
LEVEL.shot = (s, dt) => {
  if (s.ally) { if (s.dmg < 3 && meetsFin(s, dt)) { s.gone = true; return true; } return false; }
  if (s.ink) { s.sway = (s.sway || 0) + dt; if (s.age < 1.4) { const d = Math.atan2(p.y - 20 - s.y, p.x - s.x), n = Math.atan2(s.vy, s.vx), off = Math.atan2(Math.sin(d - n), Math.cos(d - n)), k = n + clamp(off, -0.9 * dt, 0.9 * dt), v = Math.hypot(s.vx, s.vy); s.vx = Math.cos(k) * v; s.vy = Math.sin(k) * v; } s.y = Math.min(s.y, GROUND_Y - 9); if (s.age > 2.95) burst(s.x, s.y, INK, 10, 80); }
  return bubbleShot(s);
};
const INK = ['#5b2a86', '#2a1c52', '#c77bff'];
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; m.fold = Math.max(0, (m.fold || 0) - dt); m.ring = Math.max(0, (m.ring || 0) - dt);
  if (bubbleMob(m, dt)) return true;
  if (T.does === 'dive' && m.mode === 'act') { // banks, drops on its prey, and climbs back
    if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
    const down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 370 : 190;
    m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) strike(m, 22, 30);
    const w = wallBefore(m.x), line = w ? w.x : 0; if (w && m.x < line + 14 + T.hw) m.x = line + 14 + T.hw;
    if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; m.goal = null; } return true;
  }
  return false;
};
// The bang of a bubble wakes the fleas that sleep near it: they jump.
LEVEL.popped = b => { if (Math.abs(b.x - p.x) < 420) for (const m of mobs) if (m.kind === 'flea' && !m.inside && m.home && !m.awake && Math.abs(m.x - b.x) < 170 && m.ground) { m.awake = true; m.vy = -330; m.mode = 'walk'; m.leap = Math.sign(p.x - m.x) * 60; } };

/* ---------- hooks ---------- */
LEVEL.reset = () => resetBubbles(LEVEL.springs);
LEVEL.step = dt => { const wall = edge(1), fight = awake(); for (const g of springs) { if (!g.boss) g.shut = g.x < wall; else g.held = fight || Math.abs(p.x - g.x) > 520; /* in the fight the bubbles come from fightBubbles */ } stepBubbles(dt); }; // inside the town planks lie over the springs
// No arrow is ever lost (Arnaud, 2026-12-24, for every level): 15 s after it left the bow it flies back, and 6 s later at most it is in the quiver. Steps in the boss stay while they hold. A bubble keeps its arrow, and the count starts again when it lets go, so that the shot is not spoilt.
const ARROW_BACK = 15, ARROW_LATE = 6;
function arrowsBack(dt) {
  for (const a of arrows) {
    if (a.ghost || a.gone) continue; if (a.mode === 'bubble') { a.out = 0; continue; }
    a.out = (a.out || 0) + dt; if (a.mode === 'planted' || a.out < ARROW_BACK) continue;
    if (a.mode !== 'home') { if (a.by?.holds === a) a.by.holds = null; a.fell = a.freed = 0; comeBack(a); }
    if ((a.late = (a.late || 0) + dt) > ARROW_LATE) { a.gone = true; p.arrows++; }
  }
}
{ const before = LEVEL.step; LEVEL.step = dt => { before(dt); arrowsBack(dt); quickQuiver(dt); }; }
// Against the boss she never waits for arrows (Arnaud, 24 December 2026: "we should be able to fire more than 1 arrow at once". Their recorded play: 10 s with an empty quiver): the quiver fills by itself, and what lies around flies back at once.
const QUICK = {grow: 0.3, lies: 1.2};
LEVEL.volley = () => awake() && boss.mode !== 'fallen';
function quickQuiver(dt) {
  if (!LEVEL.volley()) return; for (const a of arrows) if (!a.ghost && a.mode === 'stuck' && a.age > QUICK.lies) comeBack(a);
  boss.quiver = (boss.quiver || 0) + dt; if (p.arrows >= K.quiver) boss.quiver = 0; else if (boss.quiver > QUICK.grow) { boss.quiver = 0; p.arrows++; } p.arrows = Math.min(p.arrows, K.quiver + 3);
}
LEVEL.player = bubblePlayer;

/* ---------- the Old Nautilus ---------- */
// The simple fight Arnaud picked (2026-12-24, 20:29 UTC, after "too complex"): one attack a phase, a red zone where it lands (boss.zone, drawn by view/isle.js), then a long pause in which it can be hurt. Always the same way: a level shot into a bubble, wait until it is as high as the glowing hole, burst it.
// 1: it comes close and slaps the ground.  2: it rolls over the road, then sits dizzy.  3: the shell is gone, a giant bubble lifts the arena (isle), and the bare creature slams one long arm down and is stuck.
const NAUT = {hole: 78, up: 140, r: 24, half: 96, top: 182, keep: 215, arm: 150, low: 58}, BARE = {hole: 32, up: 131, r: 30, slam: 222}; // BARE: without its shell
Object.assign(GOLEM, {top: NAUT.top, half: NAUT.half, coreX: 0, stone: []});
{ const off = throwOff; throwOff = () => { off(); p.jumps = 1 + K.jumps; }; } // thrown off the shell she can still jump in the air (Arnaud, 2026-12-24: the double jump is never blocked)
Object.assign(TUNE.boss, {hitsPerPhase: 6, /* a plain arrow takes 1, one out of a bubble 2. It was 9: a third less life (Arnaud, 24 December 2026) */ gap: [0.9, 0.9, 0.55], crawl: [44, 54, 54], come: [112, 0, 150], /* how fast it comes close before it strikes */ near: [150, 0, 186], down: 3.2, stuck: 3.7, free: 0.9, rise: 3.2, swap: 1.5, shellShut: 0, /* every arrow that reaches the open hole counts, however quick (Arnaud, 24 December 2026) */ again: 0.4, bubble: 0.42, /* seconds between two bubbles of the fight */ slapWarn: 0.97, tuckWarn: 1.1, slamWarn: 1.4, /* the moment of the blow in Astra's moves (view/boss-moves.js) */ roll: 1.9, dizzy: 3.6, waveSpeed: 285, waveReach: 560, arrowHold: [12, 8, 6], calls: [99, 99, 99], guards: [0, 0, 0], sight: 400, topTime: 4});
// The arena the giant bubble carries: a piece of the sea floor, 38 m wide, with the five springs on it. on: she stands on it now. flash: seconds since the picture changed.
const isle = {x: BEDS[2], half: 372, on: false, t: 99};
const LAIR0 = [LINES[LAST] + 260, WORLD.max - 130] /* from here its arms reach almost to the last wall */, lair = () => isle.on ? [isle.x - 125, isle.x + 125] /* at the very edge its arm just doesn't reach her: she is never cornered */ : LAIR0, bare = () => boss.phase === 3 && isle.on, holeX = () => boss.x + boss.face * (bare() ? BARE.hole : NAUT.hole), holeY = () => boss.y - (bare() ? BARE.up : NAUT.up), bossOpen = () => awake() && (boss.shut <= 0 || boss.again > 0) && boss.hood < 0.35 && !['roll', 'tuckWarn', 'roar', 'rise'].includes(boss.mode);
function calmBoss(x = BEDS[3]) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, hood: 0, guard: 0, turned: 0, spin: 0, slapped: 0, last: '', zone: null}; isle.on = false; isle.t = 99;
  waves = []; rocks = []; flames = []; gate = null;
}
function wakeBoss() { if (boss.mode !== 'roam' || nextRift()) return; say(boss.x, boss.y - 200, 'It has seen you!', '#ffb0a0'); boss.mode = 'roar'; boss.t = 1.3; if (!calm) shake = 6; }
function footholds() {
  if (['fallen', 'roll', 'rise'].includes(boss.mode) || Math.abs(p.x - boss.x) > 240) return [];
  return [...(bare() ? [] : [{x: boss.x - boss.face * 22 - 42, y: boss.y - NAUT.top, w: 84, boss: true}]), ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
}
// The outline of the shell and the head, x counted towards its front.
const shellAt = (x, up) => bare() ? Math.hypot((x + 6) / 62, (up - 74) / 78) < 1 : Math.hypot((x + 22) / 94, (up - 104) / 78) < 1 || x > 20 && x < 122 && up < 88 && up > 14;
// An arrow out of a bubble finds the glowing hole by itself, from anywhere in front of it.
const finds = a => a.freed > 0 && bossOpen() && (a.x - boss.x) * boss.face > (bare() ? 0 : 40);
function helpAim(a, dt) { if (finds(a)) { const v = Math.hypot(a.vx, a.vy), n = Math.atan2(a.vy, a.vx), to = Math.atan2(holeY() - a.y, holeX() - a.x), off = Math.atan2(Math.sin(to - n), Math.cos(to - n)); if (Math.abs(off) < 1.9 && Math.hypot(holeX() - a.x, holeY() - a.y) < 420) { const k = n + clamp(off, -14 * dt, 14 * dt); a.vx = Math.cos(k) * v; a.vy = Math.sin(k) * v; } return; } if (!awake() || Math.abs(holeX() - a.x) > 340) return; const dx = holeX() - a.x, dy = holeY() - a.y; if (dx * a.vx <= 0 || Math.abs(dy) > 62) return; const v = Math.hypot(a.vx, a.vy), n = Math.atan2(a.vy, a.vx), off = Math.atan2(Math.sin(Math.atan2(dy, dx) - n), Math.cos(Math.atan2(dy, dx) - n)); if (Math.abs(off) > 0.75) return; const k = n + clamp(off, -2.6 * dt, 2.6 * dt); a.vx = Math.cos(k) * v; a.vy = Math.sin(k) * v; }
// It never comes to the city, so nobody hurts it from in there either: while she stands behind the last wall its hood is over the hole, and after 12 s it goes back to sleep.
const inCity = () => !isle.on && p.x < LINES[LAST] - 60;
// It never covers the hole any more (Arnaud, 2026-12-24: "protecting itself too often", then "too complex"): apart from that, only while it rolls is the hole behind the hood.
function foldHood(dt) { const b = boss; b.hood = toward(b.hood, b.mode === 'tuckWarn' || b.mode === 'roll' || inCity() ? 1 : 0, dt * 3.5); }
function arrowMeetsBoss(a) {
  if (boss.mode === 'fallen') return false; const x = (a.x - boss.x) * boss.face, up = boss.y - a.y, bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = a.freed = 0; a.vx = (a.x < boss.x ? -1 : 1) * 80; a.vy = -100; };
  if (Math.hypot((a.x - holeX()), a.y - holeY()) < (bare() ? BARE.r : NAUT.r) && boss.mode !== 'roam') { const good = bossOpen(), twice = a.freed > 0; bounce(); if (good) hitCore(twice ? 2 : 1); else { sfx.block(); burst(a.x, a.y, ['#c9a2ff', '#fff'], 6, 70); } return true; }
  if (a.age < 0.03 || finds(a) || !shellAt(x, up)) return false;
  if (boss.mode === 'roll' || boss.mode === 'rise' || !bare() && up < 80 && x > 10) { bounce(); sfx.block(); burst(a.x, a.y, ['#c9a2ff', '#fff'], 5, 60); wakeBoss(); return true; } // the hood and the arms throw it back
  sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.freed = 0; a.hold = TUNE.boss.arrowHold[boss.phase - 1]; if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#fff0e3', '#7a55d8'], 5, 50); wakeBoss(); return true;
}
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
function hitCore(n = 1) { // an arrow out of a bubble counts twice
  const T = TUNE.boss, second = boss.again > 0; boss.again = T.again; boss.hits = Math.min(T.hitsPerPhase, boss.hits + n); boss.flash = 0.35; boss.shut = T.shellShut; sfx.kill(); sfx.caught(); if (second) hit(0.03, 4); else hit(0.1, 8); burst(holeX(), holeY(), ['#ffbd5b', '#fff0e3', '#ff7a2a'], 34, 210); burst(boss.x, boss.y - 120, ['#fff0e3', '#7a55d8', '#3b2a8c'], 18, 170);
  if (p.on?.boss) { if (second || boss.hits >= T.hitsPerPhase) throwOff(); else boss.toss = true; } // she stays on the shell long enough for the second shot
  if (boss.hits < T.hitsPerPhase) return; boss.hits = 0; boss.again = 0; waves = []; for (const s of shots) if (s.ink) s.gone = true;
  if (boss.phase === 3) return bossFalls();
  boss.phase++; boss.arm = boss.phase < 3; boss.lostAt = boss.x; p.hp = Math.min(K.maxHp, p.hp + 1); boss.zone = null; boss.mode = boss.phase === 3 ? 'rise' : 'roar'; boss.t = boss.phase === 3 ? T.rise : 1.5; boss.turn = 0; boss.dizzy = 0; shed(); say(boss.x, boss.y - 200, boss.phase === 2 ? 'Its shell cracks!' : 'Its shell is gone!', '#ffb0a0');
}
function bossFalls() {
  for (const m of mobs) m.mode = 'flee'; boss.y = GROUND_Y; boss.mode = 'fallen'; boss.zone = null; boss.crumble = isle.on ? 3 : 2; shed(); for (const s of shots) s.gone = true; if (!isle.on) wayOut();
}
function wayOut() { // the giant bubble has set the arena down again
  // Its arms let go of the wreck that lay on the lift: a diving bell on a chain, on the road just past it. The steps of level 1 are asked for in shared code: here they lie deep under the ground.
  const x = Math.min(Math.max(boss.x + 190, p.x + 140), WORLD.max - 120), steps = [...Array(6)].map(() => ({x, y: 900, w: 1, h: 1}));
  gate = {x, y: GROUND_Y, steps, foot: x - 60, lift: false, open: false}; buildLand(); rollLoot(x - 190, 120, 2); dropCoins(x - 170, 130, 12);
}
function setIsle(on) { // the change of place itself, behind a flash of light
  isle.on = on; isle.t = 0; waves = []; mobs = mobs.filter(m => !on || Math.abs(m.x - isle.x) > 900); bubbles = []; for (const g of springs) if (g.boss) { g.mode = 'still'; g.t = 0.4 + (g.x / 150 % 5) * 0.55; }
  if (!on) return; shed(); boss.x = clamp(boss.x, ...lair()); const to = clamp(p.x, isle.x - isle.half, isle.x + isle.half); p.x = Math.abs(to - boss.x) < 150 ? boss.x + (boss.x > isle.x ? -1 : 1) * 215 : to; boss.face = Math.sign(p.x - boss.x) || -1;
  for (const a of arrows) if (Math.abs(a.x - isle.x) > isle.half) a.x = p.x;
}
const ahead = () => (p.x - boss.x) * boss.face;
function slap() { // the short arms come down in front of it
  boss.slapped = 0.32; if (!calm) shake = 6; const d = ahead(); burst(boss.x + boss.face * NAUT.arm, 306, ['#fff0e3', '#d9c2b0'], 14, 130);
  if (d > -40 && d < NAUT.arm + 26 && p.y > GROUND_Y - 44) { if (p.catching > 0) { p.catching = 0; boss.dizzy = 1.6; boss.mode = 'dizzy'; boss.t = 1.6; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); return; } hurtPlayer(boss.x); }
  for (const u of targets()) { const q = (u.x - boss.x) * boss.face; if (q > -40 && q < NAUT.arm + 26) hurtUnit(u); }
}
function slam() { // one long arm falls flat in front of it, and is stuck in the sand
  boss.slapped = 0.4; if (!calm) shake = 9; const d = ahead(); for (const q of [80, 150, 215]) burst(boss.x + boss.face * q, 306, ['#fff0e3', '#ffd0e0'], 9, 150);
  if (d > -40 && d < BARE.slam && p.y > GROUND_Y - 50) hurtPlayer(boss.x);
  for (const u of targets()) { const q = (u.x - boss.x) * boss.face; if (q > -40 && q < BARE.slam) hurtUnit(u); }
}
// Bubbles all through the fight (Arnaud, 24 December 2026: "much more bubble to help killing boss"): one after the other out of the sand between it and her, about seven in the air at once, and a whole row at the start of every pause.
const RISES = [2, 0, 4, 1, 3, 5], bubbleOut = (x, first = BUBBLE.first) => { bubbles.push({x, y: GROUND_Y - 14, r: first, age: 0, from: {x, boss: true}, sway: 0, arrow: null, foe: null}); burst(x, GROUND_Y - 6, ['#fff', '#9fe8ff', '#fff0e3'], 6, 70); };
const bubblePlace = (k, side) => { const x = boss.x + side * ((bare() ? 100 : 128) + k * 56); return isle.on ? clamp(x, isle.x - isle.half + 14, isle.x + isle.half - 14) : Math.min(x < LINES[LAST] + 60 ? LINES[LAST] + 60 + k * 37 % 100 /* side by side before the last wall, not all in one column */ : x, WORLD.max - 40); };
const rowOfBubbles = () => { const side = Math.sign(p.x - boss.x) || boss.face; for (const k of [0, 1, 2, 3, 4]) bubbleOut(bubblePlace(k, side)); boss.bubble = 0.5; (sfx.blub || sfx.swish)(); };
function fightBubbles(dt) {
  if (/roar|rise|fallen|roam/.test(boss.mode) || (boss.bubble = (boss.bubble || 0) - dt) > 0) return; boss.bubble = TUNE.boss.bubble; const n = boss.bubbled = (boss.bubbled || 0) + 1, hers = Math.sign(p.x - boss.x) || boss.face;
  bubbleOut(bubblePlace(RISES[n % 6], hers !== boss.face && n % 2 ? boss.face : hers)); // when she is behind it, half of them rise in front of it, where the hole is
}
// Where the coming blow lands, for the red zone on the ground: exactly where it hurts. k: 0 at the first sign, 1 at the blow.
const strikes = (from, to, warn) => { boss.zone = {a: Math.min(from, to), b: Math.max(from, to), k: 0, warn}; };
function stepBoss(dt) {
  const T = TUNE.boss, b = boss, was = b.x; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.again = Math.max(0, (b.again || 0) - dt); if (b.toss && !b.again) { b.toss = false; if (p.on?.boss) throwOff(); } b.slammed = Math.max(0, b.slammed - dt); b.slapped = Math.max(0, b.slapped - dt); b.called = Math.max(0, (b.called || 0) - dt); b.t -= dt;
  if (b.mode === 'roam') { if (Math.abs(p.x - b.x) < T.sight) wakeBoss(); if (b.mode === 'roam' && b.t <= 0) { b.t = 4 + Math.random() * 3; } return; }
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); isle.t += dt; if (isle.on) p.x = clamp(p.x, isle.x - isle.half, isle.x + isle.half); if (!b.crumble) { if (isle.on) setIsle(false); if (!gate) wayOut(); gate.open = true; } if (b.crumble > 0 && Math.random() < 0.3) burst(b.x + (Math.random() - 0.5) * 200, 312 - Math.random() * 150 * b.crumble / 2, ['#fff0e3', '#7a55d8', '#ffbd5b', '#fff'], 4, 80);
    if (gate?.open && Math.abs(p.x - gate.x) < 18 && p.y < gate.y + 6 && p.y > gate.y - 60) { state = 'ending'; ending = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } return;
  }
  b.away = Math.abs(p.x - b.x) > 760 ? b.away + dt : inCity() ? b.away + dt / 2 : 0; if (b.away > T.losesYou) { shed(); say(p.x, p.y - 60, 'The Old Nautilus lost sight of you'); return calmBoss(b.x); }
  for (const m of mobs) if (Math.abs(m.x - b.x) < 700 && m.mode !== 'flee' && !m.dead) m.mode = 'flee'; // nobody else joins this fight
  foldHood(dt); fightBubbles(dt); isle.t += dt; if (b.phase === 3 && !isle.on && b.mode !== 'rise') setIsle(true); // the developer menu starts here
  if (isle.on) { p.x = clamp(p.x, isle.x - isle.half, isle.x + isle.half); for (const u of units) if (Math.abs(u.x - isle.x) > isle.half) { u.x = u.offIsle ??= u.x; } else u.offIsle = undefined; }
  if (b.zone) { b.zone.k = Math.min(1, b.zone.k + dt / b.zone.warn); }
  const gap = p.x - b.x, look = () => { if (Math.abs(gap) > 40 && Math.sign(gap) !== b.face) { b.face = Math.sign(gap); b.turned = 0.5; b.guard = 0; shed(); } }; b.turned = Math.max(0, b.turned - dt);
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.8; } }
  else if (b.mode === 'rise') { const t = T.rise - b.t; if (t > T.swap && !isle.on) setIsle(true); if (isle.on) look(); if (b.t <= 0) { b.mode = 'idle'; b.t = 0.7; } } // the giant bubble grows round them, then they are on their way up
  else if (b.mode === 'idle') {
    look(); const far = Math.abs(gap), close = T.near[b.phase - 1], crawl = v => { const goal = clamp(p.x - b.face * v[0], ...lair()), d = goal - b.x; if (Math.abs(d) > 6) b.x += clamp(d, -v[1] * dt, v[1] * dt); };
    // Between attacks it keeps its distance: far enough that a spring lies between it and her, so there is always a bubble to use. Then it comes close and strikes.
    if (b.t > 0) { if (!p.on?.boss && Math.abs(far - NAUT.keep) > 24) crawl([NAUT.keep, T.crawl[b.phase - 1]]); }
    else if (b.phase === 2) { b.mode = 'tuckWarn'; b.t = T.tuckWarn; b.from = b.x; const s = Math.sign(gap || 1); b.to = clamp(p.x + s * 230, LAIR0[0] - 40, LAIR0[1]); const way = Math.sign(b.to - b.x); strikes(b.x, b.to + way * 40, T.tuckWarn); }
    else if (far > close + 8 && b.t > -2.6 && !p.on?.boss) crawl([close, T.come[b.phase - 1]]);
    else { shed(); b.mode = b.phase === 1 ? 'slapWarn' : 'slamWarn'; b.t = T[b.mode]; strikes(b.x - b.face * 40, b.x + b.face * (b.phase === 1 ? NAUT.arm + 26 : BARE.slam), b.t); } // from here on it doesn't turn: the red zone tells the truth
  }
  else if (b.mode === 'slapWarn') { if (b.t <= 0) { b.zone = null; b.mode = 'down'; b.t = T.down; slap(); rowOfBubbles(); } }
  else if (b.mode === 'slamWarn') { if (b.t <= 0) { b.zone = null; b.mode = 'stuck'; b.t = T.stuck; slam(); rowOfBubbles(); } }
  else if (b.mode === 'stuck') { if (b.t <= 0) { b.mode = 'free'; b.t = T.free; } }
  else if (b.mode === 'down' || b.mode === 'free') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } }
  else if (b.mode === 'tuckWarn') { if (p.on?.boss) throwOff(); if (b.t <= 0) { shed(); b.mode = 'roll'; b.t = T.roll; b.hitHer = false; } } // draws in its arms: the hole is behind the hood
  else if (b.mode === 'roll') { // it rolls right over the road and past her: dodge through it, or be out of its way
    const k = clamp(1 - b.t / T.roll, 0, 1), s = k * k * (3 - 2 * k); b.x = b.from + (b.to - b.from) * s; b.spin += (b.x - was) / 82; if (p.dodge > 0 && Math.abs(p.x - b.x) < 96) b.hitHer = true; /* rolled into it in time: it is past her, she needn't time the far side too */ if (!b.hitHer && Math.abs(p.x - b.x) < 56 && p.y > b.y - 150 && k > 0.08 && k < 0.94) { b.hitHer = hurtPlayer(b.x); }
    for (const q of bubbles) if (Math.abs(q.x - b.x) < 80) popBubble(q, 'foe'); if (b.t <= 0) { b.x = b.to; b.zone = null; b.mode = 'dizzy'; b.t = b.dizzy = T.dizzy; b.face = Math.sign(p.x - b.x) || b.face; rowOfBubbles(); } }
  else if (b.mode === 'dizzy') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[1]; } } // it sways: the best moment
  if (state !== 'play') return; const moved = b.x - was; if (moved) { b.step += Math.abs(moved); if (b.mode !== 'roll') { for (const a of arrows) if (a.mode === 'planted') a.x += moved; if (p.on?.boss) p.x += moved; } }
  b.onTop = p.on?.boss && p.y < b.y - NAUT.top + 4 ? b.onTop + dt : 0; if (b.onTop > T.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
}
