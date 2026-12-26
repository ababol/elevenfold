// Elevenfold, level 4, The Hanging Sawmill: everything that differs from level 1's rules. Loaded after folk.js and ropeway.js; changes the numbers of data.js in place and replaces the boss.
// THE RULE OF THE FLOOR: logs hang from a moving cable. An arrow shot into one is a step to ride. At night the cable runs home, and what you left in the wood carries Cinder Pups over the wall.
const refill = (list, ...items) => list.splice(0, list.length, ...items);
[4.45, 5.05, 5.65, 6.3].forEach((m, i) => STAGES[i].deck = Math.round(m * 20) - 7); [0, 74, 76, 82].forEach((top, i) => STAGES[i].top = top); // where the archers of a tower and on a wall stand
Object.assign(LEVEL, {number: 4, dry: true, name: 'The Hanging Sawmill', boss: 'The Master of Tongs', done: 'The fourth floor of the castle comes next.', ropeway: {far: 4830}, ember: 2});

/* ---------- the land ---------- */
refill(WOODS, [1360, 1790], [2960, 3660]); refill(PLAINS, [-99999, -99990]); refill(VISTAS);
// Log stacks to stand on: [x, y, width, model]. The hoist towers at 3080 and 4235 stand alone: only a log takes you up there.
refill(RUINS, ...[[1846, 236, 120, 0], [2572, 236, 120, 0], [2696, 172, 120, 1], [3080, 110, 70, 2], [3850, 236, 120, 0], [3974, 172, 120, 1], [4235, 110, 70, 2]].map(([x, y, w, art]) => ({x, y, w, h: 12, art})));
refill(CHESTS, {x: 1590, y: 312, q: 0, coins: 4}, {x: 1906, y: 236, q: 0, coins: 4}, {x: 2756, y: 172, q: 1, coins: 6, guard: 'td'}, {x: 3115, y: 110, q: 1, coins: 8}, {x: 4034, y: 172, q: 2, coins: 10, guard: 'tstb'}, {x: 4270, y: 110, q: 2, coins: 12}, {x: 4960, y: 312, q: 3, coins: 14, guard: 'bpt'});

/* ---------- monsters: five kinds. The names of level 1 in shared code stand for these (role) ---------- */
LEVEL.role = {dewcap: 'pup', tuskling: 'jaw', stinger: 'moth', thornboar: 'hound', pebbler: 'stump', stiltwick: 'moth'};
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  pup: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 100, hw: 12, h: 19, reach: 82, warn: 0.42, rest: 0.42, wall: 1, coins: 0.06, jumps: true, rides: true}, // Cinder Pup: jumps onto low arrows
  jaw: {does: 'swing', hp: 2, speed: 78, hw: 24, h: 17, reach: 48, warn: 0.42, rest: 0.55, wall: 2, coins: 0.2, spiky: true, snaps: 104}, // Longjaw: rears up and snaps at whoever rides low above it
  moth: {trick: {dodge: 0.15}, does: 'drop', act: 0.5, hp: 1, speed: 92, hw: 15, h: 22, reach: 46, warn: 0.5, rest: 1.1, wall: 2, coins: 0.2, flies: true, high: 150}, // Kiln Moth: lets an ember fall on what is below
  hound: {does: 'charge', hp: 4, speed: 66, hw: 24, h: 36, reach: 210, warn: 0.56, rest: 0.55, wall: 4, coins: 0.6, spiky: true}, // Hearth Hound: runs its tusks into you or a wall, then hangs there a moment
  stump: {does: 'slam', hp: 4, speed: 38, hw: 17, h: 42, reach: 54, warn: 0.56, rest: 0.8, wall: 7, coins: 0.65, spiky: true, wants: 'wall'}, // Stumpback: bark stops arrows from the front. Its glowing top is open to shots from above
});
Object.assign(DROP, {pup: 0.015, jaw: 0.025, moth: 0.03, hound: 0.08, stump: 0.1});
COMERS.splice(0, 9, 'dt', 'dtt', 'dttst', 'dtbtds', 'tstbdsp', 'tsbptds'); // who comes, by the number of walls the town has
Object.assign(NIGHT, {first: 7, more: 3.5, most: 30}); Object.assign(TUNE, {startCoins: 16, riftHeals: 0.006, spawnOver: 22}); EYE.rest = 8; EYE.mast = true; // the Eye stands on poles behind the wall, above the archers
LEVEL.shielded = (m, vx, vy) => m.kind === 'stump' && !['warn', 'act', 'stun'].includes(m.mode) && vx * m.face < 0 && vy < Math.abs(vx) * 0.35;
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; if (T.rides && rideLog(m, dt)) return true; m.snap = Math.max(0, (m.snap || 0) - dt);
  if (T.snaps && p.y < m.y - 34 && p.y > m.y - T.snaps && Math.abs(p.x - m.x) < 62 && m.ground && m.mode === 'walk' && m.t <= 0) { m.mode = 'warn'; m.t = 0.46; m.up = true; m.face = Math.sign(p.x - m.x) || m.face; m.vx = 0; if (near(m.x)) sfx.jawWarn?.(); }
  if (m.up) { // straight up, with jaws wide open
    if (m.mode === 'warn' && m.t <= 0) { m.mode = 'act'; m.t = 0.3; m.struck = false; m.snap = 0.3; if (near(m.x)) sfx.jawSnap?.(); } else if (m.mode === 'act') { m.vx = 0; strike(m, 40, T.snaps - 6); if (m.t <= 0) { m.mode = 'rest'; m.t = 0.9; m.up = false; } } else if (m.mode !== 'warn') m.up = false;
    if (m.up) { m.vy = Math.min(300, m.vy + 900 * dt); fall(m, dt, 6); return true; }
  }
  if (T.does === 'drop' && (m.mode === 'warn' && m.t <= 0 || m.mode === 'act')) {
    if (m.mode === 'warn') { m.mode = 'act'; m.t = T.act; const o = m.prey, x = o === 'wall' ? (wallBefore(m.x)?.x ?? 0) + 6 : o === 'hall' ? 0 : o?.x ?? p.x; embers.push({x: m.x, y: m.y + 12, vx: clamp((x - m.x) / 0.75, -70, 70), vy: -30, cone: true}); if (near(m.x)) sfx.emberDrop?.(); }
    m.vx = toward(m.vx, 0, 300 * dt); m.vy = toward(m.vy, -40, 300 * dt); m.x += m.vx * dt; m.y += m.vy * dt; m.run += dt * 14; if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; } return true;
  }
  return false;
};

/* ---------- the ropeway in the hooks of rules/game.js ---------- */
LEVEL.reset = () => resetRope();
LEVEL.step = stepRope;
LEVEL.player = pullArrow;
LEVEL.fly = arrowMeetsLog;

/* ---------- the Master of Tongs ---------- */
// A log crane on rails, as high as a mill. It drops its log on the road again and again. To lift the log it needs steam: then the furnace doors in its chest stand open.
// The way up: arrows in its log are steps. Stand on them, or on the log, when it goes up: it lifts you level with the fire. Shoot straight into it.
Object.assign(GOLEM, {top: 232, half: 54, coreX: 0, stone: []});
const CRANE = {arm: 170, fire: 190, slit: 17, sag: 42, log: 128, low: 8, front: 40, min: 5090, max: 5790, mid: 5250};
Object.assign(TUNE.boss, {lives: [2, 3, 3], gap: [1.25, 1, 0.75], perLift: 2, lift: [3, 2.5, 2.1], up: 36, liftTime: 0.75, dropTime: 0.13, grabWarn: [1.05, 0.95, 0.85], coalWarn: 1, chase: [34, 44, 56], waveSpeed: 275, waveReach: 400, arrowHold: [18, 15, 13], calls: [14, 11, 9], guards: [1, 2, 3], sight: 430, flinch: 0.3, fireLife: 2.2});
const bossLog = {boss: true}, logTop = () => CRANE.low + CRANE.log + boss.lift, logX = () => boss.x + boss.aim * CRANE.arm;
function calmBoss(x = CRANE.mid) {
  for (const a of arrows || []) if (a.log?.boss) { a.log = null; comeBack(a); }
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, aim: -1, lift: 0, doors: 0, open: false, step: 0, t: 0, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, taken: 0, reach: 0, reachX: x, roll: 0, saw: null, aloft: 0, spot: x};
  waves = []; rocks = []; flames = []; gate = null;
}
function wakeBoss() { if (boss.mode !== 'roam' || nextRift()) return; say(boss.x, boss.y - 250, 'The Master of Tongs is awake!', '#ffb0a0'); boss.mode = 'roar'; boss.t = 1.2; if (!calm) shake = 6; }
function footholds() {
  const list = logSteps(p.x); if (boss.mode === 'fallen' || Math.abs(p.x - boss.x) > 330) return list;
  list.push({x: logX() - 16, y: GROUND_Y - logTop(), w: 32, boss: true, log: bossLog, crown: true}); for (const a of arrows) if (a.mode === 'planted' && a.log?.boss) list.push({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, log: bossLog, arrow: a}); return list;
}
function arrowMeetsBoss(a) {
  if (boss.mode === 'fallen' || a.age < 0.02) return false; const b = boss, up = GROUND_Y - a.y, lx = logX(), x = (a.x - b.x) * b.face, bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = -Math.sign(a.vx) * 70; a.vy = -90; };
  if (hitWood(a, bossLog, lx, 14, CRANE.low + b.lift, logTop(), TUNE.boss.arrowHold[b.phase - 1])) { wakeBoss(); return true; }
  if (x > 0 && x < CRANE.front && up < CRANE.fire + CRANE.slit && up > CRANE.fire - (sagging() ? CRANE.sag : CRANE.slit) && a.vx * b.face < 0 && Math.abs(a.vy) < Math.abs(a.vx) * 0.55) { bounce(); if (b.open && b.shut <= 0) hitCore(); else sfx.block(); wakeBoss(); return true; }
  if (Math.abs(x) < CRANE.front && (up > 122 && up < GOLEM.top || up < 34)) { bounce(); sfx.block(); burst(a.x, a.y, ['#fff', '#8fa0ad'], 5, 60); wakeBoss(); return true; }
  return false;
}
function toss() { throwOff(); p.vx = boss.face * 250; p.thrown = 0.4; p.drop = 0.35; p.jumps = 1 + K.jumps; p.airDodge = 1 + K.airDodges; } // a throw never takes the double jump away (Arnaud, 2026-12-24)
const shed = () => { for (const a of arrows) if (a.log?.boss && a.mode === 'planted') { a.log = null; a.mode = 'loose'; a.vx = (Math.random() - 0.5) * 120; a.vy = -90; } };
// Quick players land two hits in every opening, others one (Arnaud, 2026-12-24, for every boss): perLift, and `shut` only a blink.
function hitCore() {
  const T = TUNE.boss, b = boss, x = aloft() ? b.x : b.x + b.face * 44; b.hits++; b.taken++; b.flash = 0.35; b.shut = 0.12; sfx.kill(); sfx.caught(); hit(0.12, 8); burst(x, GROUND_Y - CRANE.fire, ['#ffd766', '#fff3c0', '#ff8a3d'], 34, 220); burst(b.x, GROUND_Y - 235, ['#8d8798', '#5a4a44'], 12, 120);
  if (b.hits < T.lives[b.phase - 1]) { if (b.taken >= T.perLift) { b.t = Math.min(b.t, 0.3); b.shut = 0.5; } return; }
  b.hits = 0; waves = []; rocks = []; flames = []; if (b.phase === 3) return bossFalls();
  b.phase++; p.hp = Math.min(K.maxHp, p.hp + 1); b.mode = 'roar'; b.t = 1.4; b.turn = 0; b.open = false; shed(); say(b.x, GROUND_Y - 262, b.phase === 2 ? 'It wants its great saw!' : 'It reaches for your raft!', '#ffb0a0');
}
function bossFalls() {
  for (const m of mobs) m.mode = 'flee'; const b = boss; b.mode = 'fallen'; b.crumble = 1.8; b.open = true; b.offAt = b.x; shed(); if (p.on?.boss) toss();
  // It runs off its rails, and behind it stands the hoist to the next floor, on the road. The steps of level 1 are asked for in shared code: here they lie deep under the ground.
  const x = Math.min(Math.max(b.x + 190, p.x + 140), WORLD.max - 130), steps = [...Array(6)].map(() => ({x, y: 900, w: 1, h: 1}));
  gate = {x, y: GROUND_Y, steps, foot: x - 60, lift: false, open: false}; buildLand(); rollLoot(x - 200, 120, 2); dropCoins(x - 180, 130, 12);
}
function dropLog() { // the log comes down: a blow under it, and a wave each way
  const b = boss, x = logX(); b.slammed = 0.3; if (!calm) shake = 9; for (const d of [-1, 1]) waves.push({x: x + d * 24, from: x, d}); burst(x, 308, ['#d9b483', '#fff', '#8a5a2c'], 22, 180); (sfx.logDrop || sfx.wall)();
  if (p.on?.boss) toss(); else if (Math.abs(p.x - x) < 22 && p.y > GROUND_Y - 110) hurtPlayer(b.x); for (const u of targets()) if (Math.abs(u.x - x) < 26) hurtUnit(u);
}
function grab() {
  const b = boss, x = b.reachX; b.grabbed = 0.35; burst(x, 306, ['#d9b483', '#8fa0ad', '#fff'], 14, 150); if (!calm) shake = 5; (sfx.claw || sfx.block)();
  if (Math.abs(p.x - x) < 26 && p.y > GROUND_Y - 62) { if (p.catching > 0) { p.catching = 0; b.mode = 'stagger'; b.t = 2.1; b.open = true; b.taken = 0; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); return; } hurtPlayer(b.x); }
  for (const u of targets()) if (Math.abs(u.x - x) < 26) hurtUnit(u);
}
function coals() { const b = boss, n = 2 + b.phase; for (let i = 0; i < n; i++) { const x = b.x + b.face * 10, y = GROUND_Y - 262, goal = clamp(p.x + (i - (n - 1) / 2) * 74, LEFT, WORLD.max), t = 1.35 + i * 0.07; rocks.push({fire: true, x, y, goal, vx: (goal - x) / t, vy: (302 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } (sfx.coals || sfx.swish)(); }
function stepBoss(dt) {
  const T = TUNE.boss, b = boss, i = b.phase - 1, wasX = logX(), wasLift = b.lift, bx = b.x; for (const k of ['flash', 'shut', 'slammed']) b[k] = Math.max(0, b[k] - dt); b.grabbed = Math.max(0, (b.grabbed || 0) - dt); b.t -= dt;
  b.doors = toward(b.doors, b.open ? 1 : 0, dt * 4);
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); b.lift = toward(b.lift, 0, 160 * dt); if (!b.crumble) gate.open = true; if (b.crumble > 0 && Math.random() < 0.35) burst(b.x + (Math.random() - 0.5) * 130, 312 - Math.random() * 220 * b.crumble / 1.8, ['#8fa0ad', '#ff9a4d', '#5a4a44', '#fff'], 4, 90);
    if (gate.open && Math.abs(p.x - gate.x) < 18 && p.y < gate.y + 6 && p.y > gate.y - 60) { state = 'ending'; ending = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } return;
  }
  const gap = p.x - b.x, free = b.mode === 'idle' || b.mode === 'roam';
  if (b.mode === 'roam') { // it sleeps over its log until the Eye has woken it (rules/sleep.js): the log breathes with it, and shakes under the beam
    b.lift = 3 + 3 * Math.sin(now * 0.9) + (b.lit || 0) * (9 + 5 * Math.sin(now * 31));
  } else {
    b.away = Math.abs(gap) > 780 ? b.away + dt : 0; if (b.away > T.losesYou) { say(p.x, p.y - 60, 'The Master of Tongs fell asleep again'); return calmBoss(b.x); }
    if ((b.call -= dt) <= 0) { b.call = T.calls[i]; for (let n = 0; n < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[i]; n++) { spawnMob(pick([['pup'], ['pup', 'jaw'], ['pup', 'jaw', 'moth']][i]), clamp(b.x + (n ? -340 : 200), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#ff9a4d', '#ffd766'], 14, 110); } }
  }
  if (free && b.mode === 'idle') {
    if (Math.abs(gap) > 40 && !p.on?.boss) b.face = Math.sign(gap); b.flinch = Math.max(0, (b.flinch || 0) - dt); // the soldiers' arrows slow it down
    if (!p.on?.boss && b.aim === b.face) { const want = p.x - b.face * CRANE.arm, d = want - b.x, v = b.flinch > 0 ? T.chase[i] * 0.4 : T.chase[i]; if (Math.abs(d) > 26) b.x = clamp(b.x + clamp(d, -v * dt, v * dt), CRANE.min, CRANE.max); }
    b.lift = toward(b.lift, 0, 90 * dt);
    if (b.t <= 0 && b.aim === b.face) { b.turn++; const n = b.turn % 4; // lift, then something else, never more than one between two chances
      if (n % 2 === 1 || p.on?.boss) { b.mode = 'lift'; b.t = T.lift[i] + T.liftTime + (b.phase === 1 && !b.hits ? 0.9 : 0); b.open = true; b.taken = 0; sfx.steam?.(); }
      else if (b.phase > 1 && (n === 0 || !b.arm)) { b.mode = 'coalWarn'; b.t = T.coalWarn; }
      else if (Math.abs(gap) < 330) { b.mode = 'grabWarn'; b.t = T.grabWarn[i]; b.reachX = p.x; } else b.t = 0.3; }
  }
  else if (b.mode === 'roar') { b.lift = toward(b.lift, 20, 80 * dt); if (b.t <= 0) { b.mode = 'idle'; b.t = 0.9; } }
  else if (b.mode === 'lift') { const k = ease01((T.lift[i] + T.liftTime - b.t) / T.liftTime); b.lift = Math.max(b.lift, T.up * k); if (b.t <= 0) { b.mode = 'drop'; b.t = T.dropTime; b.from = b.lift; b.open = false; } }
  else if (b.mode === 'drop') { const k = clamp(1 - b.t / T.dropTime, 0, 1); b.lift = b.from * (1 - k * k); if (b.t <= 0) { b.lift = 0; b.mode = 'idle'; b.t = T.gap[i]; dropLog(); } }
  else if (b.mode === 'grabWarn') { if (b.t > 0.3) b.reachX = clamp(toward(b.reachX, p.x, 240 * dt), b.x - 330, b.x + 330); if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[i]; grab(); } }
  else if (b.mode === 'coalWarn') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[i] + 0.3; coals(); } }
  else if (b.mode === 'stagger') { b.lift = toward(b.lift, 0, 120 * dt); /* stunned it sags, the log sinks: a double jump is enough to shoot over the log into the fire */ if (b.t <= 0) { b.open = false; b.mode = 'idle'; b.t = 0.6; } }
  if (state !== 'play') return; b.aim = toward(b.aim, b.face, dt * 1.7); b.step += b.x - bx; const dx = logX() - wasX, dy = wasLift - b.lift; b.reach = toward(b.reach, b.mode === 'grabWarn' || b.grabbed > 0 ? 1 : 0, dt * 3.4);
  for (const a of arrows) if (a.mode === 'planted' && a.log?.boss) { a.x += dx; a.y += dy; if (a.hold - a.age > 0.6 && b.phase !== i + 1) a.hold = a.age + 0.6; }
  if (p.on?.boss && p.ground) { p.x += dx; p.y += dy; }
}
