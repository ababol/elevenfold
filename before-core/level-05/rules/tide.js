// Elevenfold, level 5, Pearl Lowlands: everything that differs from level 1's rules. Loaded after folk.js; changes the numbers of data.js in place and replaces the boss.
// THE RULE OF THE FLOOR: the tide takes the place of day and night. At low tide you walk and build on the sea floor. At high tide (night) only the high quay stays dry: monsters swim up to it, and whoever is outside swims too.
// By day waves run home along the sea floor. They carry loose arrows into the net at the quay, carry Sella if she stands in them, and bring the crabs.
const refill = (list, ...items) => list.splice(0, list.length, ...items);
const TOWER_SIZE = 0.85;
[5.24, 5.94, 6.64, 7.44].forEach((m, i) => STAGES[i].deck = Math.round(m * TOWER_SIZE * 20) - 7); [0, 72, 86, 99].forEach((top, i) => STAGES[i].top = top); // as on level 3: Astra's towers and walls have the same decks
Object.assign(LEVEL, {number: 5, dry: true, name: 'Pearl Lowlands', boss: 'the Net Kraken', done: 'The fifth floor of the castle comes next.'});

/* ---------- the land: the quay at GROUND_Y, the sea floor BED px below it ---------- */
const BED = 48, SEA = GROUND_Y + BED, COURT = 130, SLIP = 84; // COURT: how far the quay reaches past the outermost wall. SLIP: length of the steps down to the sea floor
const DECK = [CAMP - 70, CAMP + 240]; // the camp stands on the deck of an old wreck, as high as the quay
const quayEnd = () => { const e = edge(1) + COURT; return e > DECK[0] - SLIP * 1.6 ? Math.max(e, DECK[1]) : e; };
const quay = {end: 0}; // kept once a tick: floor() is asked very often
const slope = (x, a, b) => x < a ? clamp((a - x) / SLIP, 0, 1) : x > b ? clamp((x - b) / SLIP, 0, 1) : 0;
const STAIR = {run: 150, high: 84}, bedAt = x => GROUND_Y + BED * Math.min(slope(x, -1e5, quay.end), quay.end >= DECK[1] ? 1 : slope(x, ...DECK)); // the stairs to the pearl gate: length and height, as Astra built them (9 m, 4.2 m)
LEVEL.floor = x => { if (!gate || x < gate.foot) return bedAt(x); const up = clamp((1.6 - boss.crumble) / 1.5, 0, 1); return Math.min(bedAt(x), SEA - Math.max(0, Math.min(STAIR.high, (x - gate.foot) * 0.667 + 3) - 180 * (1 - up) ** 2)); };
refill(WOODS, [1450, 2420], [3000, 3380], [4300, 4720]); refill(PLAINS, [-99999, -99990]); refill(VISTAS);
// The road is shorter since the tower defence (Arnaud, 2026-12-25: "can you apply same logic to every level"), but the Kraken needs its bay: the land is a little longer than in level 1.
WORLD.max = 5980; GROUND.w = WORLD.max - WORLD.min + 400;
refill(RIFTS, 2940, 4230); // a little further from the walls than in level 1: their guards don't stand in the gap where a broken wall has to be rebuilt
// Ledges to stand on: [x, y, width, model of a ledge]. They stay above the water at high tide.
refill(RUINS, ...[[1870, 284, 120, 1], [2560, 236, 120, 1], [2690, 168, 110, 2], [3030, 284, 120, 0], [3180, 216, 120, 1], [3320, 150, 110, 2], [3850, 236, 120, 1], [3980, 168, 110, 2], [4335, 222, 110, 1], [4965, 288, 120, 0]].map(([x, y, w, art]) => ({x, y, w, h: 12, art})));
// Farms, lamps and the travel portal make room for them once the quay has grown that far.
refill(FARMS, 420, 690, 1540, 2060, 2165, 2900, 3490, 4285); refill(TOWN.lamps, ...TOWN.lamps.map(x => x === 3345 ? 3445 : x)); TRAVEL.at[4740] = 4505;
refill(CHESTS, {x: 1930, y: 284, q: 0, coins: 4}, {x: 2745, y: 168, q: 1, coins: 6, guard: 'td'}, {x: 3375, y: 150, q: 1, coins: 8, guard: 'ds'}, {x: 4035, y: 168, q: 2, coins: 10, guard: 'tskd'}, {x: 4390, y: 222, q: 3, coins: 14, guard: 'bskt'});

/* ---------- the tide ---------- */
const TIDE = {low: SEA + 13, high: GROUND_Y + 5, day: 0.2, ebb: 5, every: [12, 10], first: 7, speed: 255, wide: 30, tall: 30, drift: 105, haul: 0.9};
const sea = {level: 0, y: TIDE.low, surge: null, next: TIDE.first, net: 0, catch: 0, goal: null}; // level: 0 low, 1 high. net: how far the net is hauled up, 0 to 1
const seaAt = v => TIDE.low + (TIDE.high - TIDE.low) * v;
const afloat = (x, deep = 0) => sea.y + deep < floorAt(x);
LEVEL.stand = (x, who) => { const f = LEVEL.floor(x); return Math.min(f, sea.y + (who === p ? 13 : who && MOBS[who.kind] ? 6 : who?.kind || who?.job ? 12 : 0)); };
LEVEL.reset = () => { quay.end = quayEnd(); Object.assign(sea, {level: 0, y: TIDE.low, surge: null, next: TIDE.first, net: 0, catch: 0, goal: null}); };
function stepSea(dt) {
  // By day it creeps up in the canal, so you can see how much of the day is left. At dusk it comes over the sand.
  const goal = awake() || gate ? sea.goal ?? 0 : clock.part === 'day' ? TIDE.day * clamp(clock.t / TUNE.day, 0, 1) : 1, fast = awake() || gate ? 0.34 : clock.part === 'day' ? 1 / TIDE.ebb : 0.8 / TUNE.dusk;
  sea.level = toward(sea.level, goal, fast * dt); sea.y = seaAt(sea.level); quay.end = toward(quay.end, quayEnd(), 260 * dt); if (Math.abs(quay.end - quayEnd()) > 900) quay.end = quayEnd();
  // A wave
  const w = sea.surge;
  if (!w && clock.part === 'day' && clock.t < TUNE.day - 6 && !awake() && !gate && (sea.next -= dt) <= 0) {
    sea.next = TIDE.every[clock.day > 3 ? 1 : 0] + Math.random() * 4; const x = Math.min(p.x + 680, ARENA + 60); if (x > quay.end + 260) { sea.surge = {x, to: quay.end + SLIP * 0.7, age: 0, taken: 0}; if (near(p.x)) (sfx.surge || sfx.swish)(); }
  }
  if (w) {
    w.age += dt; w.x -= TIDE.speed * dt; if (w.x < w.to) { burst(w.to, SEA - 14, ['#fff', '#bff5ee', '#65e8d5'], 26, 150); sea.surge = null; }
    else {
      for (const m of mobs) if (Math.abs(m.x - w.x) < 34 && m.y > floorAt(m.x) - 24) { if (m.kind === 'hound') m.wet = 6; if (m.kind === 'crab' && (m.awake || m.raid) && !['act', 'stun'].includes(m.mode) && m.x - p.x > 60) { m.x = w.x + 6; m.ride = 0.15; } }
      if (Math.random() < 0.5) burst(w.x - 14, floorAt(w.x) - 24, ['#fff', '#bff5ee'], 1, 60);
    }
  }
  for (const m of mobs) { m.ride = Math.max(0, (m.ride || 0) - dt); m.wet = Math.max(0, (m.wet || 0) - dt); m.swims = !MOBS[m.kind].flies && m.ground && afloat(m.x, 8); if (m.swims) m.wet = 1; }
  // Loose arrows: the water lifts them and takes them home to the net.
  const foot = quay.end + SLIP * 0.75; let caught = 0;
  const fight = awake() || gate; // the net at the quay is far from the Kraken: here the water brings your arrows to you, and what lies too far away flies back (Arnaud, 2026-12-24: arrows were gone)
  for (const a of arrows) {
    if (fight && !a.ghost && (a.mode === 'net' || a.mode === 'stuck' && Math.abs(a.x - p.x) > 430)) { a.drift = 0; a.wasAfloat = false; a.surf = null; comeBack(a); continue; }
    if (fight && a.mode === 'stuck' && afloat(a.x) && a.y > sea.y - 9) { const d = p.x - a.x; a.drift = 1; a.wasAfloat = true; a.rests = true; a.a = d < 0 ? Math.PI : 0; a.x += Math.sign(d) * Math.min(Math.abs(d), TIDE.drift * 1.3 * dt); a.y = Math.min(sea.y, floorAt(a.x)) - 1; continue; } // its age runs on, so after a while it flies back
    if (a.mode !== 'stuck' || a.x < quay.end + 6) { if (a.mode !== 'stuck') a.drift = 0; continue; }
    const onWave = w && Math.abs(a.x - w.x) < 26 && a.y > floorAt(a.x) - 30, floats = afloat(a.x) && a.y > sea.y - 9;
    if (onWave) a.surf = w; if (a.surf && a.surf !== sea.surge) { a.surf = null; if (a.x < foot + 70) a.x = foot; }
    if (!a.surf && !floats) { if (a.drift) { a.drift = 0; a.y = floorAt(a.x) - 2; } if (a.x > foot + 4 || !a.wasAfloat) continue; }
    a.wasAfloat = true; a.drift = 1; a.age = Math.min(a.age, 1); a.rests = true; a.a = Math.PI; a.x = a.surf ? w.x - 8 : a.x - TIDE.drift * dt; a.y = a.surf ? floorAt(a.x) - 17 : Math.min(sea.y, floorAt(a.x)) - 1;
    if (a.x <= foot + 4) { a.drift = 0; a.wasAfloat = false; a.surf = null; a.mode = 'net'; a.age = 0; caught++; }
  }
  if (caught) { sea.net = Math.max(sea.net, 0.01); if (near(foot)) (sfx.net || sfx.pick)(); }
  if (sea.net > 0 && (sea.net += dt / TIDE.haul) >= 1) { // the villagers have hauled it up: the arrows lie behind the front wall
    sea.net = 0; let i = 0; for (const a of arrows) if (a.mode === 'net') { a.mode = 'stuck'; a.age = 0; a.rests = true; a.a = 0.12; a.x = (front(1) || LINES[0]) - 58 - (i++ % 6) * 9; a.y = GROUND_Y - 2; }
    if (near(edge(1))) say(edge(1) - 80, GROUND_Y - 60, i > 1 ? `${i} arrows in the net` : 'An arrow in the net', '#9ff5e6');
  }
}
// Whatever happens to an arrow, it is never lost (Arnaud, 2026-12-24: "after 15s or so they also reappear just in case there is a bug"): 15 s after it left the bow it flies back, after 6 s of flight it is in the quiver. The steps in the Kraken's arm stay as long as they hold.
const ARROW_BACK = 15;
function arrowsBack(dt) {
  for (const a of arrows) { if (a.ghost || a.gone) continue; a.out = (a.out || 0) + dt; if (a.mode === 'planted' || a.out < ARROW_BACK) continue; if (a.mode === 'home' && a.late > 6) { a.gone = true; p.arrows++; continue; } if (a.mode !== 'home') { if (a.by?.holds === a) a.by.holds = null; a.drift = 0; a.surf = null; comeBack(a); } a.late = (a.late || 0) + dt; }
}
// Nobody here shoots arrows: the spitters throw pearls and the Kraken spits ink. Your arrow stops those in the air too: they burst, and it falls to the ground (Arnaud, 2026-12-25: "make them intercept each other and fell on the floor"). As in crossing.js, but these are rounder: 16 px.
const meets = (a, s, dt) => [0, 14].some(back => { const wx = (a.vx - s.vx) * dt, wy = (a.vy - s.vy) * dt, dx = a.x - Math.cos(a.a) * back - s.x, dy = a.y - Math.sin(a.a) * back - s.y, t = clamp(-(dx * wx + dy * wy) / (wx * wx + wy * wy || 1), 0, 1); return Math.hypot(dx + wx * t, dy + wy * t) < 16; });
function stopThrows(dt) {
  for (const a of arrows) {
    if (a.mode !== 'fly' || a.gone) continue; const s = [...embers, ...rocks].find(s => !s.gone && (s.ink || embers.includes(s)) && meets(a, s, dt)); if (!s) continue;
    s.gone = true; burst(s.x, s.y, s.ink ? ['#8a5cff', '#3a1f7a', '#d9b3ff'] : ['#ffd766', '#ff8a3a', '#fff'], 14, 140); sfx.block();
    if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.age = 0; a.vx *= -0.12; a.vy = -100; }
  }
  embers = embers.filter(s => !s.gone); rocks = rocks.filter(s => !s.gone); arrows = arrows.filter(a => !a.gone);
}
LEVEL.step = dt => { stepSea(dt); tellBoss(dt); arrowsBack(dt); stopThrows(dt); };
LEVEL.player = dt => {
  p.wet = p.ground && afloat(p.x, 13); if (p.wet && !p.wasWet) burst(p.x, sea.y, ['#fff', '#bff5ee'], 10, 90); p.wasWet = p.wet;
  if (p.wet) { if (!awake() && !gate) p.jumps = 0; if (p.dodge <= 0) p.vx = clamp(p.vx, -98, 98); p.airDodge = 1 + K.airDodges; }
  const w = sea.surge; if (w && p.dodge <= 0 && (w.taken || 0) < 260 && Math.abs(p.x - w.x) < 24 && p.y > floorAt(p.x) - 24 && floorAt(p.x) > GROUND_Y + 20) { const was = p.x; p.x = Math.max(w.to, toward(p.x, w.x - 4, (TIDE.speed + 90) * dt)); w.taken += Math.max(0, was - p.x); p.vx = -TIDE.speed * 0.6; p.surfs = 0.12; p.ground = true; p.coyote = TUNE.coyote; p.jumps = 1 + K.jumps; }
  p.surfs = Math.max(0, (p.surfs || 0) - dt);
};

/* ---------- monsters: five kinds. The names of level 1 in shared code stand for these (role) ---------- */
LEVEL.role = {dewcap: 'crab', tuskling: 'hound', stinger: 'kite', thornboar: 'turtle', pebbler: 'turtle', stiltwick: 'spitter'};
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  crab: {does: 'leap', hp: 1, speed: 92, hw: 15, h: 26, reach: 80, warn: 0.42, rest: 0.45, wall: 1, coins: 0.09, jumps: true, spiky: true}, // its jar takes one arrow and breaks
  hound: {trick: {dodge: 0.15}, does: 'charge', hp: 2, speed: 104, hw: 17, h: 27, reach: 190, warn: 0.5, rest: 0.7, wall: 2, coins: 0.21}, // on wet ground it charges further
  kite: {does: 'dive', act: 0.95, hp: 1, speed: 100, hw: 18, h: 22, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.21, flies: true, high: 118}, // the shell on its back stops what comes from above
  spitter: {does: 'lob', hp: 3, speed: 50, hw: 12, h: 40, reach: 235, warn: 0.55, rest: 2, wall: 3, coins: 0.42},
  turtle: {does: 'slam', hp: 7, speed: 34, hw: 28, h: 42, reach: 60, warn: 0.62, rest: 0.85, wall: 7, coins: 0.78, spiky: true, wants: 'wall'}, // its bell rings off everything that doesn't come at its head
});
Object.assign(DROP, {crab: 0.015, hound: 0.025, kite: 0.03, turtle: 0.1, spitter: 0.06});
// Who comes when that many walls stand, and how many: letters as in level 1, each stands for one of these (LEVEL.role).
// Kites and spitters reach the archers on a wall: more than one in seven or eight, and a town never gets its army together.
refill(COMERS, 'd', 'ddds', 'dtddtds', 'dtddstdd', 'dtdbdddtk', 'dtdbdtsdd');
Object.assign(NIGHT, {first: 5, more: 2, most: 18, freed: 0.4});
LEVEL.shielded = (m, vx, vy) => {
  if (m.kind === 'crab') { if (m.bare) return false; m.bare = true; m.mode = 'stun'; m.t = 0.35; burst(m.x, m.y - 24, ['#2f9e5c', '#8fe0a0', '#e9ffe9'], 16, 150); if (near(m.x)) (sfx.jar || sfx.block)(); return true; }
  if (m.kind === 'kite') return vy > Math.abs(vx) * 0.25 && m.mode !== 'stun';
  if (m.kind === 'turtle') return !['warn', 'act', 'stun'].includes(m.mode) && (vx * m.face > 0 || vy > Math.abs(vx) * 0.45);
  return false;
};
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; if (m.ride > 0 && m.mode !== 'act') { m.y = floorAt(m.x) - 16; m.ground = true; m.vx = -TIDE.speed; m.run += dt * 4; m.mode = 'walk'; m.face = -1; return true; }
  if (T.does === 'charge' && m.mode === 'act' && m.wet > 0 && m.t < 0.4 && !m.longer) { m.longer = true; m.t += 0.45; } if (m.mode === 'rest') m.longer = false;
  if (T.does === 'dive' && m.mode === 'act') { // folds its wings, drops on its prey, and climbs back
    if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
    const down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 360 : 190;
    m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(standAt(m.x) - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) strike(m, 22, 30);
    const w = wallBefore(m.x), line = w ? w.x : 0; if (w && m.x < line + 14 + T.hw) m.x = line + 14 + T.hw;
    if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; m.goal = null; } return true;
  }
  return false;
};

/* ---------- the Net Kraken ---------- */
// It fills the end of the map and stays there. At low tide its arms strike. Then it sets one arm down in front of you and the tide rises: shoot arrows into that arm, climb on them, and its eye comes up to look at you over the arm. Shoot the eye.
// THE SEA OBEYS THE KRAKEN (asked by Arnaud, 2026-12-24: "boss mechanic/visual could be a bit more crazy"). Part 1, low sea: as above. Part 2, standing sea: it hauls the whole sea up into a wall behind the road and swims in it (boss.hx, boss.hy: where its eye is). It rushes along the wall from side to side, so jump over it, and then presses its eye out through the water: shoot it from anywhere. Part 3, sea overhead: the wall rolls over and hangs above as a mirror, the Kraken hangs out of it as a black flower. Its arms fall like pillars. One stays: climb it on your arrows, up to the pearl.
// Part 3 was made a bit easier (Arnaud, 2026-12-24: "last phase should be a bit easier"): two attacks before the pillar stays, two pillars, more time to climb.
const WILD = {hy: 150, press: 128, far: 420, speed: 640, fin: 44, pearl: 202, top: 330, pearlX: -80, turn: 2.8, keep: 24};
// It sleeps at BOSS_HOME, near enough for the Eye on the last wall. Woken, it slides back into its bay: the fight is at KRAKEN.x, clear of the quay.
const KRAKEN = {x: 5640, arm: 185, armHalf: 15, slide: 2.4, eyeX: -48, eyeLow: 44, eyeHigh: 212, eyeR: 27, look: 92, keep: 96};
Object.assign(GOLEM, {top: 250, half: 80, coreX: KRAKEN.eyeX, stone: []});
Object.assign(TUNE.boss, {hitsPerPhase: 2, perClimb: 2, blink: 0.12, second: 1.6, gap: [1.1, 0.9, 0.7], attacks: [2, 3, 2], slams: [1, 2, 2], slamWarn: 1.15, slamLie: 0.7, slamR: 30, sweepWarn: 1.2, inkWarn: 1.15, plant: 1.1, dashWarn: 1.15, press: [0, 7, 0], climb: [11, 10, 11], waveSpeed: 270, waveReach: 760, arrowHold: [12, 9, 10], calls: [15, 12, 10], guards: [1, 1, 1], sight: 470}); // two hits a phase since 25 December (Arnaud: "every boss should have 1/3 less life"), 6 in all instead of 9
function calmBoss() {
  boss = {x: KRAKEN.x, y: SEA, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, done: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, rise: 0, open: 0, taken: 0, slams: [], post: {x: KRAKEN.x - 170, up: 0}, sway: 0, cast: null, did: null, hx: KRAKEN.x - 60, hy: WILD.hy, side: 1};
  waves = []; rocks = []; flames = []; gate = null; sea.goal = 0;
}
const eyeUp = () => boss.phase === 2 ? boss.hy : boss.phase === 3 ? WILD.pearl + 3 * Math.sin(now * 0.9) : KRAKEN.eyeLow + (KRAKEN.eyeHigh - KRAKEN.eyeLow) * boss.rise, eyeOf = () => ({x: boss.phase === 2 ? boss.hx : boss.phase === 3 ? boss.x + WILD.pearlX : boss.x + KRAKEN.eyeX, y: SEA - eyeUp()});
const armTop = () => boss.phase === 3 ? WILD.top : KRAKEN.arm, armX = up => boss.post.x + (boss.phase === 3 ? boss.sway * 0.6 * Math.sin(Math.PI * up / WILD.top) : boss.sway * (up / KRAKEN.arm) ** 2);
function wakeBoss() { if (boss.mode !== 'roam' || nextRift()) return; say(boss.x - 150, SEA - 170, 'It wakes!', '#ffb0a0'); boss.mode = 'roar'; boss.t = KRAKEN.slide; boss.from = boss.x; if (!calm) shake = 6; }
function footholds() {
  if (boss.mode === 'fallen' || boss.post.up < 0.95) return [];
  return arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a})).concat(boss.phase === 3 ? [] : {x: armX(KRAKEN.arm) - 13, y: SEA - KRAKEN.arm, w: 26, boss: true});
}
function arrowMeetsBoss(a) {
  if (boss.mode === 'fallen') return false; const up = SEA - a.y, off = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx = -70; a.vy = -90; sfx.block(); };
  if (boss.post.up > 0.95 && a.age > 0.02 && up < armTop() - 4 && Math.abs(a.x - armX(up)) < KRAKEN.armHalf) {
    sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = TUNE.boss.arrowHold[boss.phase - 1]; a.up = up; a.side = (a.vx < 0 ? 1 : -1) * (KRAKEN.armHalf - 3); a.x = armX(up) + a.side; /* always as deep: an arrow that sank too far in could not be stood on */ if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#ff8a6a', '#a8324a'], 5, 50); return true; }
  const e = eyeOf(); if (boss.rise > 0.6 && Math.hypot(a.x - e.x, a.y - e.y) < KRAKEN.eyeR + (boss.phase > 1 ? 6 : 0)) { const open = boss.open > 0.5 && boss.shut <= 0; if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = -120; a.vy = -120; if (open) hitCore(); else sfx.block(); return true; }
  if (boss.phase > 1) { if (a.x > boss.x + 90) { off(); return true; } return false; } // it is behind the road or above it: arrows pass
  if (a.x > boss.x + KRAKEN.eyeX - 6 && up < eyeUp() + 40) { off(); wakeBoss(); return true; }
  return false;
}
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = -60; a.vy = -60; } };
function hitCore() {
  const T = TUNE.boss, e = eyeOf(); boss.hits++; boss.taken++; boss.flash = 0.4; boss.shut = boss.taken < TUNE.boss.perClimb ? TUNE.boss.blink : 0.8; sfx.kill(); sfx.caught(); hit(0.12, 8); burst(e.x, e.y, ['#a8ffb0', '#fff', '#3ee07a'], 36, 220); burst(e.x + 20, e.y + 40, ['#ff8a6a', '#a8324a'], 14, 170);
  if (boss.hits < T.hitsPerPhase) { if (boss.taken >= T.perClimb) boss.t = Math.min(boss.t, 0.5); else { boss.t = Math.max(boss.t, T.second); boss.seen = Math.max(boss.seen || 0, T.second); } return; } // after the first hit the eye only blinks and stays up long enough for a second one, if you are quick (Arnaud, 2026-12-24)
  boss.hits = 0; waves = []; rocks = []; boss.slams = [];
  if (boss.phase === 3) return bossFalls();
  boss.phase++; p.hp = Math.min(K.maxHp, p.hp + 1); boss.mode = 'roar'; boss.t = WILD.turn; boss.rise = 0; boss.turn = 0; if (boss.phase === 2) { boss.hx = boss.x - 60; boss.hy = WILD.hy; boss.side = 1; } boss.done = 0; shed(); sea.goal = 0; say(boss.x - 150, SEA - 190, boss.phase === 2 ? 'It lifts the sea!' : 'The sea turns over!', '#ffb0a0');
}
function bossFalls() {
  for (const m of mobs) m.mode = 'flee'; boss.mode = 'fallen'; boss.crumble = 2.4; shed(); sea.goal = 0;
  // The pearl gate comes up on its basalt stairs: 14 low steps, walked like a slope (LEVEL.floor). The six steps of level 1 are asked for in shared code: here they lie deep under the ground.
  const x = boss.x - 70, steps = [...Array(6)].map(() => ({x, y: 1900, w: 1, h: 1})); gate = {x, y: SEA - STAIR.high, steps, foot: x - STAIR.run, lift: false, open: false}; buildLand(); rollLoot(gate.foot - 90, SEA - 170, 2); dropCoins(gate.foot - 60, SEA - 170, 14);
}
const slamAt = (x, t) => boss.slams.push({x: clamp(x, LEFT, boss.x - (boss.phase > 1 ? 30 : 90)), t, hit: false});
function stepSlams(dt) {
  for (const s of boss.slams) { const was = s.t; s.t -= dt; if (s.hit || s.t > 0) continue; s.hit = true; boss.slammed = 0.3; if (!calm) shake = 7; burst(s.x, standAt(s.x) - 6, ['#fff', '#bff5ee', '#65e8d5'], 22, 170); if (was > 0) (sfx.slam || sfx.wall)();
    if (Math.abs(p.x - s.x) < TUNE.boss.slamR && p.y > standAt(s.x) - 78) { if (p.catching > 0) { p.catching = 0; s.t = -TUNE.boss.slamLie; boss.flinch = 1.5; boss.t = Math.max(boss.t, 1.3); sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); } else hurtPlayer(s.x); }
    for (const u of targets()) if (Math.abs(u.x - s.x) < TUNE.boss.slamR) hurtUnit(u); }
  boss.slams = boss.slams.filter(s => s.t > -TUNE.boss.slamLie - 0.5);
}
function rainInk() { for (let i = 0; i < 6; i++) { const goal = clamp(p.x + (i - 2.5) * 92 + (Math.random() - 0.5) * 60, LEFT, boss.x - 30), t = 1 + [0, 3, 1, 4, 2, 5][i] * 0.13, y = SEA - WILD.top; rocks.push({ink: true, x: goal, y, goal, vx: 0, vy: (standAt(goal) - 12 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } } // out of the sea above
function spitInk() { if (boss.phase === 3) return rainInk(); const n = 2 + boss.phase, e = eyeOf(); for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 66, LEFT, boss.x - 90), t = 1.15 + i * 0.1, x = e.x, y = boss.phase === 2 ? e.y : SEA - 70; rocks.push({ink: true, x, y, goal, vx: (goal - x) / t, vy: (standAt(goal) - 12 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } }
function sweep() { for (let i = 0; i < (boss.phase > 2 ? 2 : 1); i++) waves.push({x: boss.x - 70 + i * 210, from: boss.x - 70 + i * 210, d: -1, sweep: true, high: 20}); (sfx.sweep || sfx.swish)(); }
// What it is about to do, for the picture (view/boss.js): cast = {what, k} with k from 0 (it begins to wind up) to 1 (it lets go), done = {what, t} with t the seconds since it let go.
function tellBoss(dt) {
  const b = boss, T = TUNE.boss, w = {slamWarn: 'slam', sweepWarn: 'sweep', inkWarn: 'ink', dashWarn: 'dash', plant: 'plant', roar: 'roar'}[b.mode], long = b.mode === 'plant' ? T.plant : b.mode === 'roar' ? (b.phase > 1 ? WILD.turn : 1.5) : T[b.mode];
  let cast = w ? {what: w, k: clamp(1 - b.t / long, 0, 1)} : b.mode === 'climb' && b.phase > 1 && b.spat < 1 ? {what: 'spit', k: clamp(1 - b.spat, 0, 1)} : null;
  if (b.did) b.did.t += dt; if (b.cast && (!cast || cast.what !== b.cast.what || cast.k < b.cast.k - 0.3)) b.did = {what: b.cast.what, t: 0}; b.cast = cast;
}
const PLANS = [['slam', 'sweep', 'ink', 'slam', 'ink', 'sweep'], ['dash', 'slam', 'ink', 'dash', 'ink', 'slam'], ['slam', 'ink', 'sweep', 'slam', 'sweep', 'ink']];
// Part 2: it swims in the standing sea. Its eye goes to the side it is on, dives for the rush, and comes to you when it presses through.
function swim(dt) {
  const b = boss, go = (x, y, v) => { const d = Math.hypot(x - b.hx, (y - b.hy) * 1.6), k = Math.min(1, v * dt / (d || 1)); b.hx += (x - b.hx) * k; b.hy += (y - b.hy) * k; }, from = b.hx;
  if (b.mode === 'roar') return; b.wait = b.mode === 'dashWarn' ? (b.wait || 0) + dt : 0;
  if (b.mode === 'dash') { b.hx = toward(b.hx, b.goal, WILD.speed * dt); b.hy = toward(b.hy, 42, 200 * dt);
    const blade = b.hx - b.side * 42; if (Math.random() < 0.5) burst(blade, SEA - 24, ['#fff', '#bff5ee', '#65e8d5'], 3, 120);
    if (!b.hit && Math.abs(p.x - blade) < 42 && p.y > standAt(p.x) - WILD.fin) { if (p.catching > 0) { p.catching = 0; b.hit = true; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); } else if (p.dodge <= 0) { hurtPlayer(b.hx); b.hit = true; } }
    for (const u of targets()) if (Math.abs(u.x - blade) < 34 && !((u.rushed || 0) > now - 2)) { u.rushed = now; hurtUnit(u); } }
  else if (b.mode === 'dashWarn') go(p.x + b.side * WILD.far, 42, 520);
  else if (b.mode === 'press') go(b.goal + 34 * Math.sin(now * 0.9), WILD.press + 10 * Math.sin(now * 1.3), 420);
  else go(p.x + b.side * (190 + 40 * Math.sin(now * 0.6)), WILD.hy + 16 * Math.sin(now * 1.1), 260);
  b.hx = clamp(b.hx, b.x - 1500, b.x + 420); b.swim = lerpTo(b.swim || 0, (b.hx - from) / dt, 1 - Math.exp(-dt * 6));
}
const lerpTo = (a, b, k) => a + (b - a) * k;
function stepBoss(dt) {
  const T = TUNE.boss, b = boss; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt); b.t -= dt; stepSlams(dt);
  const climbs = b.mode === 'climb', high = climbs && (p.y < SEA - KRAKEN.look || p.on?.boss); b.seen = high ? Math.max(0.9, (b.seen || 0) - dt) : Math.max(0, (b.seen || 0) - dt);
  const press = b.mode === 'press'; b.rise = toward(b.rise, press ? 1 : b.phase === 2 ? 0 : b.phase === 3 && b.mode !== 'fallen' ? 1 : b.mode === 'fallen' ? 0.15 : climbs ? 1 : b.mode === 'roam' ? 0.22 : 0.34, dt * (press ? 1.5 : climbs ? 0.4 : 0.7)); b.open = toward(b.open, (climbs && b.seen > 0 || press) && b.rise > 0.7 && b.shut <= 0 ? 1 : b.mode === 'roar' ? 0.8 : b.mode === 'fallen' ? 0 : 0.18, dt * 4.5);
  b.post.up = toward(b.post.up, b.mode === 'plant' || climbs ? 1 : 0, dt * (b.mode === 'plant' ? 1.4 : 2)); const sway = climbs && b.phase > 1 ? Math.sin(now * (b.phase > 2 ? 1.7 : 1.2)) * 11 : 0; b.sway = toward(b.sway, sway, 60 * dt);
  for (const a of arrows) if (a.mode === 'planted') { const x = armX(a.up) + a.side; if (p.on?.arrow === a) p.x += x - a.x; a.x = x; if (b.post.up < 0.9 || a.y > sea.y + 5) { a.mode = 'loose'; a.vx = -40; a.vy = 0; } } // the water washes the low ones out
  if (b.mode === 'roam') { sea.goal = 0; return; } // asleep: only the Eye wakes it (sleep.js)
  if (b.x !== KRAKEN.x && b.from) { const k = b.mode === 'roar' ? clamp(1 - b.t / KRAKEN.slide, 0, 1) : 1; b.x = b.from + (KRAKEN.x - b.from) * k * k * (3 - 2 * k); b.post.x = b.x - 170; b.hx = b.x - 60; }
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; if (b.crumble > 0 && Math.random() < 0.4) burst(b.x + (Math.random() - 0.5) * 200, SEA - Math.random() * 150 * b.crumble / 2.4, ['#fff', '#65e8d5', '#ff8a6a', '#3ee07a'], 4, 90);
    if (gate.open && Math.abs(p.x - gate.x) < 20 && p.y < gate.y + 6 && p.y > gate.y - 60) { state = 'ending'; ending = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } return;
  }
  const keep = b.phase > 1 ? WILD.keep : KRAKEN.keep; if (p.x > b.x - keep) { p.x = b.x - keep; p.vx = Math.min(0, p.vx); }
  b.away = Math.abs(p.x - b.x) > 860 ? b.away + dt : 0; if (b.away > T.losesYou) { shed(); say(p.x, p.y - 60, 'The Net Kraken lost sight of you'); return calmBoss(); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['crab'], ['crab', 'kite'], ['crab', 'kite', 'hound']][b.phase - 1]), clamp(p.x + (i ? 300 : -330), WORLD.min, b.x - 110), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#bff5ee'], 14, 110); } }
  if (b.mode !== 'climb') sea.goal = 0;
  if (b.phase === 2) swim(dt);
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.6; } }
  else if (b.mode === 'idle') {
    if ((b.flinch = Math.max(0, (b.flinch || 0) - dt)) > 0 && (b.stall = (b.stall || 0) + dt) < 0.5) b.t = Math.max(b.t, 0.2);
    if (b.t <= 0) { b.stall = 0;
      if (b.done >= T.attacks[b.phase - 1]) { b.done = 0; b.taken = 0; b.slams = []; if (b.phase === 2) { b.mode = 'press'; b.t = T.press[1]; b.goal = clamp(p.x + (p.x > b.x - 260 ? -150 : 150), b.x - 520, b.x - 40); } else { b.mode = 'plant'; b.t = T.plant; b.post.x = b.phase === 3 ? Math.min(p.x - 74, b.x - 230) : clamp(p.x + 105, b.x - 330, b.x - 165); } }
      else { b.done++; const plan = PLANS[b.phase - 1], what = plan[b.turn++ % plan.length]; b.mode = what + 'Warn'; b.t = T[what + 'Warn']; if (what === 'slam') { slamAt(p.x, T.slamWarn); for (let i = 1; i < T.slams[b.phase - 1]; i++) slamAt(p.x + (i % 2 ? -1 : 1) * 82, T.slamWarn + i * 0.28); } } } }
  else if (b.mode === 'slamWarn') { if (b.t <= -0.28 * (T.slams[b.phase - 1] - 1)) { b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.3; } }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) { sweep(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.6; } }
  else if (b.mode === 'inkWarn') { if (b.t <= 0) { spitInk(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.6; } }
  else if (b.mode === 'dashWarn') { if (b.t <= 0) { b.mode = 'dash'; b.hit = false; b.goal = b.hx - b.side * WILD.far * 2; sfx.sweep ? sfx.sweep() : sfx.swish(); } }
  else if (b.mode === 'dash') { if (Math.abs(b.hx - b.goal) < 2) { b.side = -b.side; b.mode = 'idle'; b.t = T.gap[1]; } }
  else if (b.mode === 'press') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[1] + 0.8; b.side = b.hx > p.x ? 1 : -1; } }
  else if (b.mode === 'plant') { if (b.phase === 3) { if (Math.abs(p.x - b.post.x) < 26 && b.post.up > 0.4) { p.x = b.post.x + 26; } } else if (Math.abs(p.x - b.post.x) < 26 && b.post.up > 0.2 && p.y > SEA - 60) { p.x = b.post.x - 26; p.vx = Math.min(0, p.vx); } if (b.t <= 0) { b.mode = 'climb'; b.t = T.climb[b.phase - 1] + (b.phase === 1 && !b.hits ? 3 : 0); sea.goal = b.phase === 3 ? 0 : 0.92; b.spat = 3.4; } }
  else if (b.mode === 'climb') {
    { const at = armX(SEA - p.y), side = b.phase === 3 && p.x > at ? 1 : -1; if (Math.abs(p.x - at) < 20 && SEA - p.y < armTop() - 2 && !(p.dodge > 0)) { p.x = at + side * 20; p.vx = side < 0 ? Math.min(0, p.vx) : Math.max(0, p.vx); } } // the arm is solid
    if (b.phase > 1 && (b.spat -= dt) <= 0) { b.spat = 4.2; const e = eyeOf(), t = 1.1, goal = p.x; rocks.push({ink: true, x: e.x, y: e.y - 20, goal, vx: (goal - e.x) / t, vy: (p.y - 20 - e.y + 20 - 0.5 * T.rockGravity * t * t) / t}); }
    if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.9; b.slammed = 0.3; shed(); sea.goal = 0; if (p.on?.boss) { p.vy = -160; p.vx = b.phase === 3 ? 160 : -210; p.thrown = 0.5; } if (!calm) shake = 5; }
  }
}
