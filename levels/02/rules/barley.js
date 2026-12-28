// Old Barley, the boss of level 2: the oldest bull of the herd, as big as a barn, half iron. Two red reins trail from the rings at his head.
// Nothing hurts him while he stands. Nail both reins to the planks and he drops to his knees: then a level shot reaches the blue eye. Nine hits.
// boss: x, face (where he looks), mode, t, reins [{x: where it is nailed, a: the arrow, t}, ...] or null. He charges across the threshing floor, stamps when you are under him, and in the last part goes for your walls.
const BARLEY = {eye: {x: 88, up: 42}, stand: {x: 90, up: 106}, ring: [66, 78], back: 124, reach: [44, 112]}; // measured from his feet: eye when he kneels and when he stands, rings, height of his back, the horns
const GOLEM = {top: 150, half: 84, coreX: 0};
// The head hangs from two pivots. Keep the angles and breath shared with
// the picture so the Eye can follow the brass brow even in a headless game.
const barleyRest = {}, BARLEY_RISE = 2.3;
const barleyWaking = b => b.phase === 1 && b.mode === 'roar' && b.woke >= 0 && b.woke <= BARLEY_RISE + .1;
// The first hoof takes some of the weight, the second straightens the legs.
const barleyLift = t => .44*smooth01((t-.31)/.5) + .56*smooth01((t-.78)/.51);
// A pulse peaks quickly and lets the weight settle more slowly.
function barleyPulse(t, peak, end) {
  return smooth01(t / peak) * smooth01((end - t) / (end - peak));
}
function barleySleep(t, lit) {
  const q = barleyRest, wave = t * Math.PI / 2, K = EYE.knocks;
  // During the first fraction of a wall collapse, ease off the current
  // shock while the held poses start to unwind. Never replay an earlier hit.
  const lost = orb.mode === 'dark' ? orb.t : 0;
  const live = orb.on === 'boss' && orb.mode === 'fire' ? 1 : orb.mode === 'dark' ? 1-smooth01(lost/.33) : 0;
  const held = lit + .25*lost*live;
  const fly = (held-K[0])*EYE.wake, snort = (held-K[1])*EYE.wake, stir = (held-K[2])*EYE.wake;
  const first = smooth01(fly/.18), second = smooth01(snort/.35), third = smooth01(stir/.32);
  const twitch = live*barleyPulse(fly,.065,.38);
  const toss = live*barleyPulse(snort,.13,.69);
  const jerk = live*barleyPulse(stir,.11,.76);
  q.snort = snort;
  q.stir = stir;
  q.live = live;
  q.toss = toss;
  q.jerk = jerk;
  q.third = third;
  q.breath = (1 + Math.sin(wave)) * .5;
  q.shoulder = live*(barleyPulse(fly-.08,.09,.5) + 1.4*barleyPulse(snort-.09,.12,.58) + 2.4*barleyPulse(stir-.08,.15,.73));
  q.drop = -.772 + .077*q.breath + .013*first + .042*second + .088*third + .066*q.shoulder;
  q.pitch = .23 + .035*q.breath - .038*third - .026*q.shoulder;
  q.neck = .215 - .019*Math.sin(wave-.55) - .065*twitch - .19*toss - .155*jerk;
  q.nod = -.075 + .025*Math.sin(wave-.8) - .08*twitch - .32*toss - .23*jerk - .075*third;
  q.roll = -.19 + .038*first + .32*second - .12*third - .095*twitch + .25*toss - .21*jerk;
  q.turn = -1.02;
  return q;
}
const barleyBrow = {};
LEVEL.wakeWide = 148;
LEVEL.wakeAt = () => {
  // stepOrb asks just before setting lit for this tick.
  const q = barleySleep(now, orb.mode === 'fire' ? Math.min(1, orb.t / EYE.wake) : boss.lit);
  const a = q.pitch, c = a + q.neck, h = q.nod, {sin, cos} = Math;
  // A vertex on the upper brass rim, in head space (guard + [.26226, .72056, .37266]).
  const x = .26226*cos(q.roll) - 1.28936*sin(q.roll), y = .26226*sin(q.roll) + 1.28936*cos(q.roll);
  const up = 6.336 + 3.6 * q.drop + .18*cos(a) - 1.422*sin(a) - .504*cos(c) - 1.98*sin(c) + y*cos(h) - 2.15826*sin(h);
  const z = -.0324 + .18*sin(a) + 1.422*cos(a) - .504*sin(c) + 1.98*cos(c) + y*sin(h) + 2.15826*cos(h);
  barleyBrow.x = boss.x + 16 * (x*cos(q.turn) + z*sin(q.turn));
  barleyBrow.y = boss.y - 16 * up;
  barleyBrow.z = -.9 + .8 * (z*cos(q.turn) - x*sin(q.turn));
  return barleyBrow;
};
const SCREAM = {roar: () => tone(110, 48, 1, 'sawtooth', 0.13)};
calmBoss = function (x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 0, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, v: 0, reins: [null, null], kneel: 0};
  waves = []; rocks = []; flames = []; gate = null;
};
wakeBoss = function () {
  if (boss.mode !== 'roam' || nextRift()) return;
  boss.mode = 'roar'; boss.t = BARLEY_RISE; boss.face = -1; SCREAM.roar(); if (!calm) shake = 7;
};
const kneels = () => boss.mode === 'kneel'; let eyeAt = () => { const e = kneels() ? BARLEY.eye : BARLEY.stand; return {x: boss.x + boss.face * e.x, y: boss.y - e.up}; };
// You can stand on his back. He shakes you off after a while.
function barleyBack() {
  const b = boss;
  if (b.mode === 'roam' || barleyWaking(b)) {
    const t = b.woke ?? 0;
    return b.y - BARLEY.back - 57.6 * barleySleep(now - t, b.lit).drop * (1-barleyLift(t));
  }
  return b.y - BARLEY.back + (kneels() ? 34 : 0);
}
// Move her feet before the one-way platform test, including on an inhale.
LEVEL.step = () => {
  if (p.on?.boss && p.ground && (boss.mode === 'roam' || barleyWaking(boss))) p.y = barleyBack();
};
footholds = () => boss.mode === 'fallen' || Math.abs(p.x - boss.x) > 200 ? [] : [{x: boss.x - 62, y: barleyBack(), w: 112, boss: true}];
// How high rein i hangs at x, -1 where it isn't.
function bossReinAt(i, x) {
  if (barleyWaking(boss) || boss.reins[i] || kneels() || boss.mode === 'fallen') return -1; const d = (boss.x + boss.face * BARLEY.ring[i] - x) * boss.face, long = TUNE.boss.rein + i * 30; if (d < 12 || d > long) return -1;
  return 88 * (1 - clamp(d / (long * 0.5), 0, 1)) ** 1.6;
}
function bossRein(a, up) {
  if (!awake()) return false;
  for (const i of [0, 1]) { const h = bossReinAt(i, a.x); if (h < 0 || up > h + TUNE.pin.reach) continue; if (up > 12) return false; if (!stage.on && onStone(a.x)) { clink(a); return true; }
    a.mode = 'pin'; a.pins = boss; a.age = 0; a.vx = a.vy = 0; a.y = GROUND_Y - 6; a.a = Math.PI / 2 + boss.face * 0.25; boss.reins[i] = {a, x: a.x, t: TUNE.boss.pin[boss.phase - 1]};
    sfx.block(); sfx.caught(); hit(0.05, 3); burst(a.x, GROUND_Y - 4, ['#ff5a48', '#fff7cc', '#ffd766'], 20, 170); say(a.x, GROUND_Y - 48, boss.reins.every(r => r) ? 'Both reins!' : 'One rein', '#ffd766'); return true; }
  return false;
}
function freeReins(fling = true) { boss.reins.forEach((r, i) => { if (!r) return; const a = r.a; boss.reins[i] = null; a.pins = null; if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx = fling ? (Math.random() - 0.5) * 120 : 0; a.vy = fling ? -220 : 0; } }); }
arrowMeetsBoss = function (a) {
  if (boss.mode === 'fallen' || barleyWaking(boss)) return false; const e = eyeAt(), d = Math.hypot(a.x - e.x, a.y - e.y);
  if (d < (kneels() ? 26 : 15) && a.vx * boss.face < 0) {
    const open = kneels() && boss.shut <= 0; if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx *= -0.2; a.vy = -150; if (open) hitCore(); else { sfx.block(); say(e.x, e.y - 24, 'Nail both reins first'); wakeBoss(); } return true;
  }
  const x = (a.x - boss.x) * boss.face, up = boss.y - a.y, low = kneels() ? 6 : 58;
  if (a.age < 0.03 || !(x > -76 && x < 60 && up > low && up < BARLEY.back - (kneels() ? 34 : 0) || x >= 60 && x < 104 && !(kneels() && Math.abs(up - BARLEY.eye.up) < 24) && up > (kneels() ? 8 : 70) && up < 128 && a.vx * boss.face < 0)) return false;
  sfx.block(); burst(a.x, a.y, ['#fff', '#c43a28', '#ffd766'], 6, 80); if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx *= -0.15; a.vy = -120; wakeBoss(); return true; // hide and iron: it bounces off
};
hitCore = function () {
  const b = boss, e = eyeAt(); b.hits++; b.flash = 0.35; b.shut = 0.45; window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 9); burst(e.x, e.y, ['#9fe4ff', '#fff', '#28a7e8'], 36, 230);
  if (b.hits < LEVEL.hits[b.phase - 1]) return;
  if (transform()) return;
  b.hits = 0; rocks = []; waves = []; if (b.phase === 3) { freeReins(); return bossFalls(); }
  b.phase++; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); rise(1.4); SCREAM.roar(); say(b.x, b.y - 200, b.phase === 2 ? 'Old Barley is angry!' : 'Old Barley is furious!', '#ffb0a0');
};
function rise(t) { freeReins(); boss.mode = 'roar'; boss.t = t; boss.kneel = 0; each(() => { if (p.on?.boss) throwOff(); }); }
function throwRock(i) { // sheaves torn from the field, three in a row
  const x = boss.x + boss.face * 90, y = boss.y - 110, goal = clamp(p.x + (i - 1) * 62, LEFT, WORLD.max), t = 1.1; rocks.push({x, y, goal, sheaf: true, vx: (goal - x) / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); tone(200, 90, 0.12, 'triangle', 0.09);
}
function slam() { const x = boss.x + boss.face * 46; boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 9; tone(90, 30, 0.4, 'sawtooth', 0.14); burst(x, 308, ['#fff7cc', '#e4b575', '#fff'], 24, 170); }
// The wave is an attack of its own (Arnaud, 2026-12-28: never a wave right behind a blow): he ploughs his horns through the straw and throws a wave of it, only the way he looks.
const CHAFF = {start: 104, reach: 460, tall: 16};
function throwChaff() { const b = boss, x = b.x + b.face * CHAFF.start; b.tossed = 0.3; waves.push({x, from: b.x, d: b.face, own: true, chaff: true, tall: CHAFF.tall, reach: CHAFF.reach}); if (!calm) shake = 4; burst(x, 304, ['#fff7cc', '#e4b575', '#c9943f'], 18, 170); }
const chargeEnd = goal => { const b = boss, wall = wallBefore(b.x); return clamp(b.face > 0 ? Math.min(goal, b.x + 540) : Math.max(goal, b.x - 540), (wall ? wall.x : 40) + 100, BOSS_HOME) + b.face * BARLEY.reach[1]; }; // how far his horns come
stepBoss = function (dt) {
  const T = TUNE.boss, b = boss; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt); b.tossed = Math.max(0, (b.tossed || 0) - dt);
  if (stage.on || b.phase > 1 && awake()) return stepThreshing(dt);
  if (b.mode === 'roam') {
    if (Math.abs(p.x - b.x) < T.sight) wakeBoss(); if (b.mode !== 'roam') return; if ((b.t -= dt) > 0) return;
    const was = b.x, lo = roamFrom(); b.x = clamp(b.x + b.dir * T.roam * dt, Math.min(lo, b.x), BOSS_HOME); b.face = b.dir; b.step += Math.abs(b.x - was); if (p.on?.boss) p.x += b.x - was;
    if (b.dir < 0 && b.x <= lo || b.dir > 0 && b.x >= BOSS_HOME) { b.dir *= -1; b.t = 2.5; } return;
  }
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true;
    climbOut(); return;
  }
  if (barleyWaking(b)) {
    b.call -= dt; // the herd still arrives on the original clock
    b.t = Math.max(0, BARLEY_RISE - b.woke);
    if (!b.t) { b.mode = 'idle'; b.t = .5; }
    return;
  }
  b.away = b.phase < 3 && Math.abs(p.x - b.x) > 900 ? b.away + dt : 0; if (b.away > T.losesYou) { freeReins(); say(p.x, p.y - 60, 'Old Barley lost sight of you'); return calmBoss(b.x); }
  b.t -= dt; const from = b.x, gap = p.x - b.x, wall = wallBefore(b.x), stopAt = (wall ? wall.x : 40) + 100, one = b.reins.filter(r => r).length;
  // Nailed reins hold for a while; two of them bring him down.
  for (const r of b.reins) if (r && !kneels()) r.t -= dt; if (!kneels() && b.reins.some(r => r && r.t <= 0)) { freeReins(); say(b.x, b.y - 180, 'He tore free!', '#ffb0a0'); sfx.wall(); }
  if (one === 2 && !kneels() && b.mode !== 'roar') { b.mode = 'kneel'; b.t = T.kneels; b.v = 0; b.shut = 0.35; if (!calm) shake = 11; hit(0.1, 11); tone(80, 26, 0.7, 'sawtooth', 0.16); burst(b.x + b.face * 50, 308, ['#fff7cc', '#e4b575', '#fff'], 40, 240); if (gap * b.face < 0 && !p.on?.boss) b.face = Math.sign(gap); } // he looks for you as he goes down
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1] + 3; for (let i = 0; i < 2 && mobs.length < T.guards[b.phase - 1]; i++) { spawnMob(i && b.phase > 1 ? 'redmane' : 'yearling', clamp(b.x + (i ? 380 : -380), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); } }
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.5; } }
  else if (b.mode === 'kneel') { b.kneel += dt; if (b.t <= 0) rise(0.8); }
  else if (b.mode === 'idle') {
    if (!p.on?.boss) { b.face = Math.sign(gap) || b.face; if (Math.abs(gap) > 210) { const v = Math.sign(gap) * T.chase[Math.min(1, b.phase - 1)] * 1.5 * dt; b.x = clamp(b.x + v, stopAt, BOSS_HOME); } }
    if (b.t <= 0) { b.turn++; const under = Math.abs(gap) < 90 && p.y > b.y - 100;
      if (under && b.turn % 2) { b.mode = 'slamWarn'; b.t = T.slamWarn * 0.75; } else if (b.phase > 1 && b.turn % 3 === 0 && Math.abs(gap) > 120) { b.mode = 'rockWarn'; b.t = T.rockWarn; b.thrown = 0; }
      else if (b.phase === 1 && b.turn % 3 === 0 && Math.abs(gap) > 130) { b.mode = 'ploughWarn'; b.t = T.ploughWarn; }
      else { if (b.phase === 3 && wall && b.turn % 2 === 0) b.face = -1; b.mode = 'chargeWarn'; b.t = T.lower[b.phase - 1]; } }
  }
  else if (b.mode === 'chargeWarn') { b.x -= b.face * 14 * dt; if (b.t <= 0) { b.mode = 'charge'; b.t = b.phase === 3 && b.face < 0 ? 4 : 1.9; b.struck = false; b.goal = b.x + gap + b.face * 330; b.path = chargeEnd(b.goal); tone(90, 190, 0.5, 'sawtooth', 0.1); } }
  else if (b.mode === 'charge') {
    const top = T.dash[b.phase - 1] * (one ? 0.62 : 1); b.v = toward(b.v, top, 900 * dt); b.x += b.face * b.v * dt; if (Math.random() < 0.4) burst(b.x - b.face * 50, 309, ['#fff7cc', '#e4b575'], 1, 90);
    const dx = (p.x - b.x) * b.face, up = b.y - p.y; if (!b.struck && dx > BARLEY.reach[0] && dx < BARLEY.reach[1] && up < 84 && p.safe <= 0 && hurtPlayer(b.x)) b.struck = true;
    for (const u of [...units]) { const d = (u.x - b.x) * b.face; if (d > 30 && d < 110 && !(u.lift > 60)) hurtUnit(u); } for (const m of [...mobs]) { const d = (m.x - b.x) * b.face; if (d > 40 && d < 110 && m.y > GROUND_Y - 60) damage(m, 99, b.x); } // he doesn't look where he runs
    const end = b.face < 0 && b.x <= stopAt || b.face > 0 && b.x >= BOSS_HOME;
    if (end || b.t <= 0 || (b.goal - b.x) * b.face < 0 && b.phase < 3) { if (end && b.face < 0 && b.phase === 3) { if (wall) hurtWall(wall, Math.ceil(wall.max * T.wallShare)); else hurtHall(Math.ceil(town.hall.max * T.wallShare)); if (!calm) shake = 10; } b.mode = 'brake'; b.t = 0.7; if (state !== 'play') return; }
  }
  else if (b.mode === 'brake') { b.v = toward(b.v, 0, 700 * dt); b.x = clamp(b.x + b.face * b.v * dt, stopAt - 4, BOSS_HOME); if (b.t <= 0) { b.v = 0; b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } }
  else if (b.mode === 'ploughWarn') { if (b.t <= 0) { throwChaff(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.4; } } // the wave has gone by before he begins anything else
  else if (b.mode === 'rockWarn') { if (b.t <= 0) { throwRock(b.thrown++); b.t = 0.35; if (b.thrown === 3) { b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } } }
  else if (b.t <= 0) { slam(); b.mode = 'idle'; b.t = T.gap[b.phase - 1]; const x = b.x + b.face * 46; each(() => { if (Math.abs(p.x - x) < 34 && p.y > b.y - 40) hurtPlayer(x); }); }
  const moved = b.x - from; b.step += Math.abs(moved); if (p.on?.boss) p.x += moved;
  b.onTop = p.on?.boss && !kneels() ? b.onTop + dt : 0; if (b.onTop > T.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
};
