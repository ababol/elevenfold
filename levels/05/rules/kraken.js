/* ---------- the Net Kraken ---------- */
// It fills the end of the map and stays there. At low tide its arms strike. Then it sets one arm down in front of you and the tide rises: shoot arrows into that arm, climb on them, and its eye comes up to look at you over the arm. Shoot the eye.
// THE SEA OBEYS THE KRAKEN (asked by Arnaud, 2026-12-24: "boss mechanic/visual could be a bit more crazy"). Part 1, low sea: as above. Part 2, standing sea: it hauls the whole sea up into a wall behind the road and swims in it (boss.hx, boss.hy: where its eye is). It rushes along the wall from side to side, so jump over it, and then presses its eye out through the water: shoot it from anywhere. Part 3, sea overhead: the wall rolls over and hangs above as a mirror, the Kraken hangs out of it as a black flower. Its arms fall like pillars. One stays: climb it on your arrows, up to the pearl.
// Part 3 was made a bit easier (Arnaud, 2026-12-24: "last phase should be a bit easier"): two attacks before the pillar stays, two pillars, more time to climb.
const DEEP = {hy: 150, press: 128, far: 420, speed: 640, fin: 44, pearl: 202, top: 330, pearlX: -80, turn: 4.6, fall: 4.6};
// It sleeps at BOSS_HOME, near enough for the Eye on the last wall. Woken, it slides back into its bay: the fight is at KRAKEN.x, clear of the quay.
const KRAKEN = {x: 5640, arm: 185, armHalf: 15, slide: 2.4, heave: 0.6, eyeX: -48, eyeLow: 44, eyeHigh: 212, eyeR: 27, look: 92, keep: 96};
const GOLEM = {top: 250, half: 80, coreX: KRAKEN.eyeX, stone: []}; // what the shared rules ask of a boss
// The front of the closed lids is the pivot of the sleeping pose.
LEVEL.wakeAt = (at = {}) => { at.x = boss.x - 42; at.y = SEA - 62; at.z = 1.65; return at; };
LEVEL.wakeWide = 186;
const leftIt = () => heroes().every(q => q.x < LINES[LAST] - 360); // standing behind the last wall, as far back as the travel portal, is not leaving the fight (Arnaud, 2027-01-01)
let sweeps = []; // low waves its arms send along the sea floor: jump over them or dodge through
function calmBoss() {
  boss = {x: KRAKEN.x, y: SEA, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, done: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, rise: 0, open: 0, taken: 0, slams: [], post: {x: KRAKEN.x - 170, up: 0}, sway: 0, cast: null, did: null, hx: KRAKEN.x - 60, hy: DEEP.hy, side: 1};
  waves = []; sweeps = []; rocks = []; flames = []; gate = null; sea.goal = 0;
}
const eyeUp = () => boss.phase === 2 ? boss.hy : boss.phase === 3 ? DEEP.pearl + 3 * Math.sin(now * 0.9) : KRAKEN.eyeLow + (KRAKEN.eyeHigh - KRAKEN.eyeLow) * boss.rise, eyeOf = () => ({x: boss.phase === 2 ? boss.hx : boss.phase === 3 ? boss.x + DEEP.pearlX : boss.x + KRAKEN.eyeX, y: SEA - eyeUp()});
const armTop = () => boss.phase === 3 ? DEEP.top : KRAKEN.arm, armX = up => boss.post.x + (boss.phase === 3 ? boss.sway * 0.6 * Math.sin(Math.PI * up / DEEP.top) : boss.sway * (up / KRAKEN.arm) ** 2);
function wakeBoss() { if (boss.mode !== 'roam') return; window.feel?.('wake'); boss.mode = 'roar'; boss.t = KRAKEN.heave + KRAKEN.slide; boss.from = boss.x; if (!calm) shake = 6; }
function footholds() {
  if (boss.mode === 'fallen' || boss.post.up < 0.95) return [];
  return arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a})).concat(boss.phase === 3 ? [] : {x: armX(KRAKEN.arm) - 13, y: SEA - KRAKEN.arm, w: 26, boss: true});
}
function arrowMeetsBoss(a) {
  if (boss.mode === 'fallen' || boss.molt && boss.mode === 'roar') return false; const up = SEA - a.y, off = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx = -70; a.vy = -90; sfx.block(); };
  if (boss.post.up > 0.95 && a.age > 0.02 && up < armTop() - 4 && Math.abs(a.x - armX(up)) < KRAKEN.armHalf) {
    sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = TUNE.boss.arrowHold[boss.phase - 1]; a.up = up; a.side = (a.vx < 0 ? 1 : -1) * (KRAKEN.armHalf - 3); a.x = armX(up) + a.side; /* always as deep: an arrow that sank too far in could not be stood on */ if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#ff8a6a', '#a8324a'], 5, 50); return true; }
  const e = eyeOf(); if (boss.rise > 0.6 && Math.hypot(a.x - e.x, a.y - e.y) < KRAKEN.eyeR + (boss.phase > 1 ? 6 : 0)) { const open = boss.open > 0.5 && boss.shut <= 0; if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = -120; a.vy = -120; if (open) hitCore(); else sfx.block(); return true; }
  if (boss.phase > 1) return false; // it is behind the road or above it: arrows pass, all the way to the end of the road
  if (a.x > boss.x + KRAKEN.eyeX - 6 && up < eyeUp() + 40) { off(); wakeBoss(); return true; }
  return false;
}
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = -60; a.vy = -60; } };
function hitCore() {
  window.feel?.('core'); const T = TUNE.boss, e = eyeOf(); boss.hits++; boss.taken++; boss.flash = 0.4; boss.shut = boss.taken < T.perClimb ? T.blink : 0.8; sfx.kill(); sfx.caught(); hit(0.12, 8); burst(e.x, e.y, ['#a8ffb0', '#fff', '#3ee07a'], 36, 220); burst(e.x + 20, e.y + 40, ['#ff8a6a', '#a8324a'], 14, 170);
  if (boss.hits < LEVEL.hits[boss.phase - 1]) { if (boss.taken >= T.perClimb) boss.t = Math.min(boss.t, 0.5); else { boss.t = Math.max(boss.t, T.second); boss.seen = Math.max(boss.seen || 0, T.second); } return; } // after the first hit the eye only blinks and stays up long enough for a second one, if you are quick (Arnaud, 2026-12-24)
  boss.hits = 0; sweeps = []; rocks = []; boss.slams = [];
  if (boss.phase === 3) return bossFalls();
  // Enough of the strike to reconstruct the outgoing pose on a late join.
  boss.molt = {time: now, x: boss.x, eye: e, mode: boss.mode, phase: boss.phase, hits: 1, open: boss.open, rise: boss.rise,
    post: {...boss.post}, side: boss.side, hx: boss.hx, hy: boss.hy, slams: []};
  boss.phase++; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); boss.mode = 'roar'; boss.t = DEEP.turn; boss.rise = 0; boss.turn = 0; if (boss.phase === 2) { boss.hx = boss.x - 60; boss.hy = DEEP.hy; boss.side = 1; } boss.done = 0; shed(); sea.goal = 0; say(boss.x - 150, SEA - 190, boss.phase === 2 ? 'It lifts the sea!' : 'The sea turns over!', '#ffb0a0');
}
function bossFalls() {
  window.feel?.('fall'); sweeps = []; rocks = []; for (const m of mobs) m.mode = 'flee';
  boss.fallTime = now; boss.fallOpen = boss.open; boss.fallPost = boss.post.up; boss.fallSway = boss.sway;
  boss.mode = 'fallen'; boss.crumble = DEEP.fall; shed(); sea.goal = 0;
  // The eye becomes the gate, its arms the basalt stairs: 14 low steps, walked like a slope (LEVEL.floor). The shared rules ask for steps too: here they lie deep under the ground.
  const x = boss.x + DEEP.pearlX, steps = [...Array(6)].map(() => ({x, y: 1900, w: 1, h: 1})); gate = {x, y: SEA - STAIR.high, steps, foot: x - STAIR.run, lift: false, open: false}; buildLand(); chestLoot({x: gate.foot - 90, y: SEA - 170, q: BEST}); dropCoins(gate.foot - 60, SEA - 170, 14);
}
function slam(x = boss.x - 120, heard = true) { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; burst(x, standAt(x) - 6, ['#fff', '#bff5ee', '#65e8d5'], 22, 170); if (heard) sfx.slam(); } // an arm falls
const roadEnd = () => boss.phase > 1 ? WORLD.max - 20 : boss.x - 90; // in part 1 its body fills the bay, later the whole road is free
const slamAt = (x, t) => boss.slams.push({x: clamp(x, LEFT, roadEnd()), t, hit: false});
function stepSlams(dt) {
  for (const s of boss.slams) { const was = s.t; s.t -= dt; if (s.hit || s.t > 0) continue; s.hit = true; slam(s.x, was > 0);
    each(() => { if (Math.abs(p.x - s.x) < TUNE.boss.slamR && p.y > standAt(s.x) - 78) { if (p.catching > 0) { p.catching = 0; s.t = -TUNE.boss.slamLie; boss.flinch = 1.5; boss.t = Math.max(boss.t, 1.3); sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); } else hurtPlayer(s.x); } });
    for (const u of targets()) if (Math.abs(u.x - s.x) < TUNE.boss.slamR) hurtUnit(u); }
  boss.slams = boss.slams.filter(s => s.t > -TUNE.boss.slamLie - 0.5);
}
function rainInk() { for (let i = 0; i < 6; i++) { const goal = clamp(p.x + (i - 2.5) * 92 + (Math.random() - 0.5) * 60, LEFT, roadEnd()), t = 1 + [0, 3, 1, 4, 2, 5][i] * 0.13, y = SEA - DEEP.top; rocks.push({ink: true, x: goal, y, goal, vx: 0, vy: (standAt(goal) - 12 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } } // out of the sea above
function spitInk() { if (boss.phase === 3) return rainInk(); const n = 2 + boss.phase, e = eyeOf(); for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 66, LEFT, roadEnd()), t = 1.15 + i * 0.1, x = e.x, y = boss.phase === 2 ? e.y : SEA - 70; rocks.push({ink: true, x, y, goal, vx: (goal - x) / t, vy: (standAt(goal) - 12 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } }
function sweep() { const d = boss.phase > 1 && p.x > boss.x ? 1 : -1; for (let i = 0; i < (boss.phase > 2 ? 2 : 1); i++) { const x = boss.x + d * (70 - i * 210); sweeps.push({x, from: x, d}); } sfx.sweep(); }
LEVEL.hazards = dt => {
  for (const w of sweeps) { w.x += w.d * TUNE.boss.waveSpeed * dt; if (Math.abs(w.x - p.x) < 11 && p.y > standAt(w.x) - 20 && p.dodge <= 0) hurtPlayer(w.x); if (Math.abs(w.x - w.from) > TUNE.boss.waveReach) w.gone = true; }
  sweeps = sweeps.filter(w => !w.gone);
};
// What it is about to do, for the picture (view/boss.js): cast = {what, k} with k from 0 (it begins to wind up) to 1 (it lets go), done = {what, t} with t the seconds since it let go.
function tellBoss(dt) {
  const b = boss, T = TUNE.boss, w = {slamWarn: 'slam', sweepWarn: 'sweep', inkWarn: 'ink', dashWarn: 'dash', plant: 'plant', roar: 'roar'}[b.mode], long = b.mode === 'plant' ? T.plant : b.mode === 'roar' ? (b.phase > 1 ? DEEP.turn : KRAKEN.heave + KRAKEN.slide) : T[b.mode];
  let cast = w ? {what: w, k: clamp(1 - b.t / long, 0, 1)} : b.mode === 'climb' && b.phase > 1 && b.spat < 1 ? {what: 'spit', k: clamp(1 - b.spat, 0, 1)} : null;
  if (b.did) b.did.t += dt; if (b.cast && (!cast || cast.what !== b.cast.what || cast.k < b.cast.k - 0.3)) b.did = {what: b.cast.what, t: 0}; b.cast = cast;
}
const PLANS = [['slam', 'sweep', 'ink', 'slam', 'ink', 'sweep'], ['dash', 'slam', 'ink', 'dash', 'ink', 'slam'], ['slam', 'ink', 'sweep', 'slam', 'sweep', 'ink']];
// Part 2: it swims in the standing sea. Its eye goes to the side it is on, dives for the rush, and comes to you when it presses through.
function swim(dt) {
  const b = boss, go = (x, y, v) => { const d = Math.hypot(x - b.hx, (y - b.hy) * 1.6), k = Math.min(1, v * dt / (d || 1)); b.hx += (x - b.hx) * k; b.hy += (y - b.hy) * k; }, from = b.hx;
  if (b.mode === 'roar') return; b.wait = b.mode === 'dashWarn' ? (b.wait || 0) + dt : 0;
  if (b.mode === 'dash') { b.hx = toward(b.hx, b.goal, DEEP.speed * dt); b.hy = toward(b.hy, 42, 200 * dt);
    const blade = b.hx - b.side * 42; if (Math.random() < 0.5) burst(blade, SEA - 24, ['#fff', '#bff5ee', '#65e8d5'], 3, 120);
    if (Math.abs(p.x - blade) < 42 && p.y > standAt(p.x) - DEEP.fin) { if (p.catching > 0) { p.catching = 0; p.safe = Math.max(p.safe, 0.5); window.feel?.('parry'); sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); } else if (p.dodge <= 0) hurtPlayer(b.hx); }
    for (const u of targets()) if (Math.abs(u.x - blade) < 34 && !((u.rushed || 0) > now - 2)) { u.rushed = now; hurtUnit(u); } }
  else if (b.mode === 'dashWarn') go(p.x + b.side * DEEP.far, 42, 520);
  else if (b.mode === 'press') go(b.goal + 34 * Math.sin(now * 0.9), DEEP.press + 10 * Math.sin(now * 1.3), 420);
  else go(p.x + b.side * (190 + 40 * Math.sin(now * 0.6)), DEEP.hy + 16 * Math.sin(now * 1.1), 260);
  b.hx = clamp(b.hx, b.x - 1500, b.x + 420); if (dt) b.swim = lerpTo(b.swim || 0, (b.hx - from) / dt, 1 - Math.exp(-dt * 6));
}
const lerpTo = (a, b, k) => a + (b - a) * k;
function takeExit() { if (state === 'play') climbOut(); }
function stepBoss(dt) {
  if (!dt && (boss.molt || boss.mode === 'fallen')) return;
  const T = TUNE.boss, b = boss; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt); b.t -= dt; stepSlams(dt);
  const climbs = b.mode === 'climb', high = climbs && heroes().some(q => q.y < SEA - KRAKEN.look || q.on?.boss); b.seen = high ? Math.max(0.9, (b.seen || 0) - dt) : Math.max(0, (b.seen || 0) - dt);
  const press = b.mode === 'press'; b.rise = toward(b.rise, press ? 1 : b.phase === 2 ? 0 : b.phase === 3 && b.mode !== 'fallen' ? 1 : b.mode === 'fallen' ? 0.15 : climbs ? 1 : b.mode === 'roam' ? 0.22 : 0.34, dt * (press ? 1.5 : climbs ? 0.4 : 0.7)); b.open = toward(b.open, (climbs && b.seen > 0 || press) && b.rise > 0.7 && b.shut <= 0 ? 1 : b.mode === 'roar' ? 0.8 : b.mode === 'fallen' ? 0 : 0.18, dt * 4.5);
  if (b.mode === 'roam') {
    // Keep the last impact moving forward even if the wall goes down.
    if (!b.lit || (orb.on === 'boss' && orb.mode === 'fire')) b.beamEnd = b.lit;
    b.shut = b.lit < EYE.knocks[2] ? 1 : 0;
    b.open = b.shut ? 0 : .12;
  } else if (b.phase === 1 && b.mode === 'roar') {
    const up = b.woke ?? KRAKEN.heave + KRAKEN.slide - b.t;
    b.shut = Math.max(0, .18 - up);
    b.open = Math.min(clamp((up - .18) / .12, 0, 1), .18 + .82 * clamp((2.72 - up) / .76, 0, 1));
  }
  b.post.up = toward(b.post.up, b.mode === 'plant' || climbs ? 1 : 0, dt * (b.mode === 'plant' ? 1.4 : 2)); const sway = climbs && b.phase > 1 ? Math.sin(now * (b.phase > 2 ? 1.7 : 1.2)) * 11 : 0; b.sway = toward(b.sway, sway, 60 * dt);
  for (const a of arrows) if (a.mode === 'planted') { const x = armX(a.up) + a.side; if (p.on?.arrow === a) p.x += x - a.x; a.x = x; if (b.post.up < 0.9 || a.y > sea.y + 5) { a.mode = 'loose'; a.vx = -40; a.vy = 0; } } // the water washes the low ones out
  if (b.mode === 'roam') { sea.goal = 0; return; } // asleep: only the Eye wakes it
  if (b.x !== KRAKEN.x && b.from) { const k = b.mode === 'roar' ? clamp(1 - b.t / KRAKEN.slide, 0, 1) : 1; b.x = b.from + (KRAKEN.x - b.from) * k * k * (3 - 2 * k); b.post.x = b.x - 170; b.hx = b.x - 60; }
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true;
    if (gate.open) each(takeExit); return;
  }
  if (b.phase === 1 && p.x > b.x - KRAKEN.keep) { p.x = b.x - KRAKEN.keep; p.vx = Math.min(0, p.vx); } // its body. Later it is behind the road or above it, and she can walk to the end (Arnaud, 2026-12-28)
  b.away = leftIt() ? b.away + dt : 0; if (b.away > T.losesYou) { shed(); say(p.x, p.y - 60, 'The Net Kraken lost sight of you'); return calmBoss(); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['crab'], ['crab', 'kite'], ['crab', 'kite', 'hound']][b.phase - 1]), clamp(p.x + (i ? 300 : -330), WORLD.min, b.x - 110), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#bff5ee'], 14, 110); } }
  if (b.mode !== 'climb') sea.goal = 0;
  if (b.phase === 2) swim(dt);
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.6; b.molt = null; } }
  else if (b.mode === 'idle') {
    if ((b.flinch = Math.max(0, (b.flinch || 0) - dt)) > 0 && (b.stall = (b.stall || 0) + dt) < 0.5) b.t = Math.max(b.t, 0.2);
    if (b.t <= 0) { b.stall = 0;
      if (b.done >= T.attacks[b.phase - 1]) { b.done = 0; b.taken = 0; b.slams = []; if (b.phase === 2) { b.mode = 'press'; b.t = T.press[1]; b.goal = clamp(p.x + (p.x > b.x - 260 ? -150 : 150), b.x - 520, b.x + 160); } else { b.mode = 'plant'; b.t = T.plant; b.post.x = b.phase === 3 ? Math.min(p.x - 74, b.x - 230) : clamp(p.x + 105, b.x - 330, b.x - 165); } }
      else { b.done++; const plan = PLANS[b.phase - 1], what = plan[b.turn++ % plan.length]; b.mode = what + 'Warn'; b.t = T[what + 'Warn']; if (what === 'dash' && p.x > b.x) b.side = -1; /* at the end of the road it has no room for a run-up on her right */ if (what === 'slam') { slamAt(p.x, T.slamWarn); for (let i = 1; i < T.slams[b.phase - 1]; i++) slamAt(p.x + (i % 2 ? -1 : 1) * 82, T.slamWarn + i * 0.28); } } } }
  else if (b.mode === 'slamWarn') { if (b.t <= -0.28 * (T.slams[b.phase - 1] - 1)) { b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.3; } }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) { sweep(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.6; } }
  else if (b.mode === 'inkWarn') { if (b.t <= 0) { spitInk(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.6; } }
  else if (b.mode === 'dashWarn') { if (b.t <= 0) { b.mode = 'dash'; b.goal = clamp(b.hx - b.side * DEEP.far * 2, b.x - 1500, b.x + 420); sfx.sweep(); } }
  else if (b.mode === 'dash') { if (Math.abs(b.hx - b.goal) < 2) { b.side = -b.side; b.mode = 'idle'; b.t = T.gap[1]; } }
  else if (b.mode === 'press') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[1] + 0.8; b.side = b.hx > p.x ? 1 : -1; } }
  else if (b.mode === 'plant') { if (b.phase === 3) { if (Math.abs(p.x - b.post.x) < 26 && b.post.up > 0.4) { p.x = b.post.x + 26; } } else if (Math.abs(p.x - b.post.x) < 26 && b.post.up > 0.2 && p.y > SEA - 60) { p.x = b.post.x - 26; p.vx = Math.min(0, p.vx); } if (b.t <= 0) { b.mode = 'climb'; b.t = T.climb[b.phase - 1] + (b.phase === 1 && !b.hits ? 3 : 0); sea.goal = b.phase === 3 ? 0 : 0.92; b.spat = 3.4; } }
  else if (b.mode === 'climb') {
    { const at = armX(SEA - p.y), side = b.phase === 3 && p.x > at ? 1 : -1; if (Math.abs(p.x - at) < 20 && SEA - p.y < armTop() - 2 && !(p.dodge > 0)) { p.x = at + side * 20; p.vx = side < 0 ? Math.min(0, p.vx) : Math.max(0, p.vx); } } // the arm is solid
    if (b.phase > 1 && (b.spat -= dt) <= 0) { b.spat = 4.2; const e = eyeOf(), t = 1.1, goal = p.x; rocks.push({ink: true, x: e.x, y: e.y - 20, goal, vx: (goal - e.x) / t, vy: (p.y - 20 - e.y + 20 - 0.5 * T.rockGravity * t * t) / t}); }
    if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.9; b.slammed = 0.3; shed(); sea.goal = 0; each(() => { if (p.on?.boss) { p.vy = -160; p.vx = b.phase === 3 ? 160 : -210; p.thrown = 0.5; } }); if (!calm) shake = 5; }
  }
}
function devBoss(phase) { calmBoss(); boss.lit = 1; boss.x = KRAKEN.x; boss.post.x = boss.x - 170; boss.hx = boss.x - 60; boss.phase = phase; boss.mode = 'idle'; boss.t = 2.5; boss.dir = -1; } // the developer menu starts a part of the fight

/* ---------- the simple controls of a phone: where Sella aims by herself (controls/controls.js) ---------- */
const STEPS = [92, 178]; // px above the sea floor for the arrows she climbs on: each an easy double jump from the one before
LEVEL.warns = ['slamWarn', 'sweepWarn', 'inkWarn', 'dashWarn', 'plant'];
LEVEL.aim = ({fly, angleTo}) => {
  const b = boss, e = eyeOf(), eye = {x: e.x, y: e.y, vx: 0}, to = angleTo(eye, 0);
  if (!b.molt && b.rise > 0.7 && b.open > 0.5 && b.shut <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < 330 && fly(to, (x, y) => Math.hypot(x - e.x, y - e.y) < KRAKEN.eyeR - 4 ? 'eye' : b.post.up > 0.95 && SEA - y < armTop() - 4 && Math.abs(x - armX(SEA - y)) < KRAKEN.armHalf ? 'arm' : null) === 'eye') return to;
  if (b.mode !== 'climb' || b.post.up < 0.95 || p.on?.boss && !p.on.arrow || p.arrows < 2 || Math.abs(p.x - b.post.x) > 330) return null;
  const here = SEA - p.y, side = p.x < b.post.x ? 1 : -1, at = arrows.filter(a => a.mode === 'planted' && a.hold - a.age > 1.2);
  for (const up of STEPS) {
    if (up > armTop() - 40 || up < here - 10 || at.some(a => Math.abs(a.up - up) < 24)) continue; if (up > here + 130) return null;
    let best = null, off = 14; for (let i = 0; i < 34; i++) { const rise = i * 0.045, a = side > 0 ? -rise : Math.PI + rise, s = fly(a, (x, y, vx, vy, t) => t > 0.02 && Math.abs(x - armX(SEA - y)) < KRAKEN.armHalf ? {up: SEA - y} : y > SEA ? {up: -99} : null); if (s && Math.abs(s.up - up) < off) { off = Math.abs(s.up - up); best = a; } }
    if (best !== null) return best;
  }
  return null;
};
sleepUntilEye();
