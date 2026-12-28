// The Wintering House, boss of level 1. Its moves: bossmoves.js. The glass dome and its seasons: globe.js. What it becomes: port.js.
// The Gatekeeper, measured from its feet. It faces the town, so its back and the core are on the right.
const GOLEM = {top: 220, half: 132, coreX: 62, stone: [[-132, 132, 220, 160], [-84, 84, 200, 44], [-152, -72, 180, 30], [72, 152, 180, 30]]};

/* ---------- the Gatekeeper ---------- */
// Its stone can't be hurt, but arrows stick in it and hold the player's weight. The core on its back only opens from above.
// Buried until the Eye finds it. A developer jump goes straight to the old starting stance.
function calmBoss(x = BOSS_HOME, buried = BURIED) {
  boss = {x, lit: 0, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, step: 0, t: 0, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, fists: {L: {x: 0, up: -buried}, R: {x: 0, up: -buried}}, dip: SLEEP + buried, kind: '', full: 1, since: 99, thrown: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, fly: 0, flown: 0, low: 0, above: 0};
  boss.y = GROUND_Y + boss.dip;
  waves = []; rocks = []; flames = []; gate = null; clearGlobe();
}
const SLEEP = 34, BURIED = 35; // crouch plus the old 1.75 m below the snow, including the footholds
// Brow in house metres. The roof face nods about this moving point.
function houseBrow(lit, time, point) {
  const t = (lit - .76) * EYE.wake, nod = bossEase(t,0,.14) - bossEase(t,.14,.56);
  point.x = -1.2 + .44 * nod;
  point.y = 12.98 + .22 * Math.sin(time * Math.PI / 2) + 1.04 * nod + .51 * bossEase(t,0,.22);
  point.z = -1.52 - .33 * nod;
}
LEVEL.wakeAt = () => {
  // stepOrb asks before it copies this step's fire clock into boss.lit.
  const l = orb.mode === 'fire' ? orb.t / EYE.wake : 0, k = bossEase(l,.58,.72), a = {};
  houseBrow(l, now, a);
  const y = 7.86 + (a.y - 7.86) * k, top = bossEase(y,10.96,11.31);
  const x = -5.6 + (5.6 + a.x) * k + k * (1-k) * (3.4 * top - 3 * (1-k)**4);
  a.z = .9 - .48 * bossEase(k,.08,.19) + 1.17 * bossEase(k,.21,.3) + .52 * bossEase(k,.4,.5) - 4.38 * top + (a.z + 2.27) * bossEase(k,.79,1);
  a.x = boss.x + 20 * x; a.y = boss.y - 20 * y;
  return a;
};
LEVEL.wakeWide = 216;
const houseRising = b => b.phase === 1 && b.mode === 'roar';
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return; boss.lit = 1; boss.woke = 0;
  window.feel?.('wake'); bossWarn('roar', 2.3); tone(120, 60, 0.9, 'sawtooth', 0.12); if (!calm) shake = 6;
}
// It shows what is coming with its whole body (Arnaud, 2026-12-24: "more by a boss movement/motion", no colour or sign). kind: see rules/bossmoves.js
function bossWarn(kind, time) { boss.mode = kind === 'roar' ? kind : kind + 'Warn'; boss.kind = kind; boss.t = boss.full = time; boss.since = 99; boss.thrown = 0; }
const HOUSE_HANDS = ['L', 'R'];
const bossMove = {out: {L: {x: 0, up: 0}, R: {x: 0, up: 0}, dip: 0}};
// The terrace and planted arrows travel with the house. Sample the full
// path directly, including when a step skips over the peak of the lift.
function riseHouse(t, o) {
  const up = bossEase(t, .26, .93), settle = bossEase(t, .93, 1.27);
  o.dip = (SLEEP + BURIED) * (1 - up) - 11 * (up - settle);
  for (const hand of HOUSE_HANDS) {
    const left = hand === 'L', a = t - (left ? 0 : .14);
    const lift = bossEase(a, .34, .86), plant = bossEase(a, .88, 1.16), rest = bossEase(a, 1.34, 1.96);
    o[hand].x = (left ? -1 : 1) * (69 * lift - 42 * plant - 27 * rest);
    o[hand].up = -BURIED + 99 * lift - 92 * plant + 28 * rest;
  }
  return o;
}
function moveBoss(dt) { // the fists and the deck, and what is on them
  const b = boss, m = bossMove, T = TUNE.boss, live = b.mode !== 'idle' && b.mode !== 'roam'; b.since += dt;
  m.kind = live || b.since < 1.2 ? b.kind : ''; m.k = live ? b.since < 90 ? 1 : clamp(1 - b.t / b.full, 0, 1) : 1; m.since = b.since > 90 ? 99 : b.since; m.n = b.thrown; m.arm = b.arm; m.to = Math.sign(p.x - b.x) || -1; m.shrug = clamp((b.onTop - T.topTime + 0.9) / 0.9, 0, 1);
  const rising = houseRising(b), o = rising ? riseHouse(b.woke, m.out) : bossShape(m, m.out), most = rising ? Infinity : (b.since < 0.25 ? 2600 : 900) * dt;
  for (const s of HOUSE_HANDS) { const f = b.fists[s], x = f.x, up = f.up; f.x = toward(x, o[s].x, most); f.up = toward(up, o[s].up, most); const dx = f.x - x, dy = up - f.up; if (dx || dy) for (const a of arrows) if (a.mode === 'planted' && a.fist === s) { a.x += dx; a.y += dy; if (p.on?.arrow === a) { p.x += dx; if (dy < 0) p.y = a.y - 2; } } }
  const was = b.dip; b.dip = rising ? o.dip : toward(was, o.dip, 260 * dt); if (globe?.stage === 'fight') stepFly(b, dt); const rise = b.flown - b.fly, d = b.dip - was + rise; b.flown = b.fly; b.y = GROUND_Y + b.dip - b.fly;
  if (rise) { for (const a of arrows) if (a.mode === 'planted' && a.fist) a.y += rise; if (p.on?.arrow?.fist) p.y += rise; }
  if (d) { for (const a of arrows) if (a.mode === 'planted' && !a.fist) a.y += d; if (p.on?.boss && (!p.on.arrow || !p.on.arrow.fist)) p.y += d; }
}
// The fist that holds this place, or ''. x and up are measured from the middle of its feet.
const fistAt = (x, up) => ['L', 'R'].find(s => { const f = boss.fists[s]; return (s === 'L' || boss.arm) && Math.abs(x - (s === 'L' ? -FIST_X : FIST_X) - f.x) < 40 && up > f.up + 30 && up < f.up + 88; }) || '';
function footholds() {
  if (boss.mode === 'fallen') return []; const steps = shards.length ? shardSteps() : []; if (Math.abs(p.x - boss.x) > 260) return steps;
  return [...steps, {x: boss.x - GOLEM.half, y: boss.y - GOLEM.top, w: GOLEM.half * 2, boss: true},
    ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
}
function arrowMeetsBoss(a) {
  if (boss.mode === 'fallen') return false;
  const x = a.x - boss.x, up = boss.y - a.y;
  if (Math.abs(x - GOLEM.coreX) < 20 && up < GOLEM.top + 24 && up > GOLEM.top - 8) {
    const above = a.vy > Math.abs(a.vx) * 0.4;
    if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = above ? -40 : -a.vx * 0.2; a.vy = -120;
    if (above && boss.shut <= 0 && awake() && !houseRising(boss)) hitCore(); else { sfx.block(); say(a.x, a.y - 14, boss.shut > 0 || !awake() || houseRising(boss) ? 'Closed' : 'Hit it from above'); }
    return true;
  }
  // The arms are the last two shapes. Under a raised fist there is only air.
  const fist = fistAt(x, up - boss.dip);
  if (a.age < 0.03 || !fist && !GOLEM.stone.some(([l, r, top, low], i) => (i < 3 || boss.arm) && x > l && x < r && up < top && up > low + (i > 1 ? Math.max(0, boss.fists[i === 2 ? 'L' : 'R'].up) : 0))) return false;
  a.mode = 'planted'; a.fist = fist; a.age = 0; a.hold = TUNE.boss.arrowHold[boss.phase - 1]; tone(180, 120, 0.06, 'square', 0.06);
  if (a.ghost) a.hold = Math.min(a.hold, 5);
  burst(a.x, a.y, ['#c9c2cf', '#8d8798'], 5, 50); return true;
}
function hitCore() {
  const T = TUNE.boss, first = !(boss.open > 0), last = (boss.phase - 1) * T.hitsPerPhase + boss.hits + 1 >= 3 * T.hitsPerPhase;
  window.feel?.('core'); boss.hits++; boss.flash = first && !last ? 0.14 : 0.35; sfx.kill(); sfx.caught(); hit(first ? 0.06 : 0.12, 8);
  burst(boss.x + GOLEM.coreX, boss.y - GOLEM.top - 8, ['#ffd766', '#fff3c0', '#ff9a4d'], 30, 200);
  for (const x of [-40, 70]) burst(boss.x + x, boss.y - 120, ['#c9c2cf', '#8d8798', '#7fd0c4'], 16, 160); // pieces fly off
  if (first && !last) { boss.open = T.twice; boss.shut = T.twiceGap; return; } // the lily stays open a moment: time for a second hit if you are really quick (Arnaud, 2026-12-24)
  shutCore();
}
function shutCore() { // the glass closes, she is thrown off, and what the hits did to it shows
  boss.open = 0; boss.shut = TUNE.boss.shellShut;
  if (p.y < boss.y - GOLEM.top + 40 && Math.abs(p.x - boss.x) < 170) throwOff();
  if (boss.phase > 1) for (const a of arrows) if (a.mode === 'planted') a.hold = Math.min(a.hold, a.age + 0.5);
  if (boss.hits < TUNE.boss.hitsPerPhase) { if (boss.phase === 3) boss.push = 40; return; }
  boss.hits -= TUNE.boss.hitsPerPhase; waves = []; rocks = []; flames = []; // a hit too many counts for the next phase
  if (boss.phase === 3) return bossFalls();
  p.hp = Math.min(K.maxHp, p.hp + 1); turnGlobe();
  tone(120, 50, 0.9, 'sawtooth', 0.1); say(boss.x - 30, boss.y - 252, boss.phase === 2 ? 'It is angry!' : 'It is furious!', '#ffb0a0');
}
// After four hits its right arm breaks off. Fire pours out of the shoulder from then on: a new attack.
function loseArm() {
  const x = boss.x + 112; boss.arm = false; boss.lostAt = x; if (!calm) shake = 10; tone(90, 25, 0.9, 'sawtooth', 0.14);
  for (const a of arrows) if (a.mode === 'planted' && a.x - boss.x > 80) { a.mode = 'loose'; a.vx = 40; a.vy = -60; }
  burst(x, boss.y - 122, ['#c9c2cf', '#8d8798', '#ff9a4d', '#ffd766'], 40, 220);
}
function throwFire(i) {
  if (!i) boss.aimX = p.x; // all aimed at where you stood at the first one, so stepping between two circles is safe
  const n = TUNE.boss.fires, x = boss.x + 112, y = boss.y - 128, goal = wide(clamp(boss.aimX + (i - (n - 1) / 2) * 78, LEFT, WORLD.max)), t = 1.35 + i * 0.05;
  rocks.push({fire: true, x, y, goal, vx: (goal - x) / t, vy: (302 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); if (near(x)) tone(260, 520, 0.12, 'triangle', 0.06);
}
function bossFalls() {
  window.feel?.('fall'); 
  flames = []; if (globe) { globe.stage = 'broken'; globe.broke = now; if (!calm) shake = 12; } roots = []; blooms = []; balls2 = []; shards = [];
  for (const m of mobs) m.mode = 'flee';
  boss.mode = 'fallen'; boss.crumble = PORT.change; boss.kind = ''; boss.dip = 0; boss.y = GROUND_Y; tone(140, 30, 1.4, 'sawtooth', 0.12);
  for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = a.vy = 0; }
  // Its body becomes the port of the zeppelin to the castle (rules/port.js).
  makePort(); const x0 = gate.foot; chestLoot({x: x0 - 50, y: 200, q: BEST}); dropCoins(x0 - 20, 220, 12);
}
function slam() {
  window.feel?.('slam'); 
  if (season() > 1) { boss.slammed = 0.3; boss.since = 0; if (!calm) shake = 9; seasonBlow(boss); burst(boss.x - 118, 308, ['#c9b28a', '#fff'], 14, 140); burst(boss.x + 118, 308, ['#c9b28a', '#fff'], 14, 140); return; }
  boss.slammed = 0.3; boss.since = 0; if (!calm) shake = 9; tone(90, 30, 0.4, 'sawtooth', 0.14);
  for (const d of [-1, 1]) waves.push({x: boss.x + d * 40, from: boss.x, d});
  burst(boss.x - 118, 308, ['#c9b28a', '#fff'], 14, 140); burst(boss.x + 118, 308, ['#c9b28a', '#fff'], 14, 140);
}
function throwRock(i) {
  const x = boss.x - 100, y = boss.y - 190, goal = wide(clamp(p.x + (i - 1) * (season() === 2 ? 95 : 55), boss.x - 640, boss.x + 300)), t = 1.15;
  rocks.push({seed: season() === 2, x, y, goal, vx: (goal - x) / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); tone(160, 90, 0.12, 'triangle', 0.1);
}
function stepBoss(dt) {
  const T = TUNE.boss, b = boss; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt);
  if (b.mode === 'roam') {
    // Remember the cut so a falling slab finishes its flight even as the lamps go out.
    if (orb.on === 'boss') b.lastBeam = b.lit;
    else b.lit = Math.max(0, b.lit - dt * 0.25);
    return;
  }
  if (b.mode === 'fallen') {
    b.fly = toward(b.fly, 0, 260 * dt); b.crumble = Math.max(0, b.crumble - dt); stepPort(dt); if (state !== 'play') return;
    if (b.crumble > 0 && Math.random() < 0.3) burst(b.x + (Math.random() - 0.5) * 240, 312 - Math.random() * 200 * b.crumble / PORT.change, ['#ffb35c', '#c4431f', '#ffe2a0'], 1, 60);
    return;
  }
  if (b.mode === 'turn') { stepTurn(dt); b.slammed = 0; moveBoss(dt); return; }
  if (b.open > 0 && (b.open -= dt) <= 0) { shutCore(); if (b.mode === 'turn') return; }
  // Get away early on and it goes back to roaming, fully rested. Once it marches there is no way back.
  b.away = !globe && Math.abs(p.x - b.x) > 760 ? b.away + dt : 0;
  if (b.away > T.losesYou) { for (const a of arrows) if (a.mode === 'planted') comeBack(a); say(p.x, p.y - 60, 'The Wintering House lost sight of you'); return calmBoss(); }
  if (houseRising(b)) b.t = b.full - b.woke;
  else b.t -= dt;
  // It keeps calling guards, so someone has to hold them off while you climb.
  if (!houseRising(b) || b.t <= 1.2) b.call -= dt; // keep the original delay from idle to the guards
  const calls = b.mode === 'callWarn' && b.t <= 0;
  if (calls && season() === 3) { b.mode = 'idle'; b.t = 1.9; b.since = 0; dropShards(); }
  else if (calls) {
    b.mode = 'idle'; b.t = 0.8; b.since = 0; b.call = T.calls[b.phase - 1];
    for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['dewcap', 'tuskling'], ['tuskling', 'stinger', 'dewcap'], ['tuskling', 'stinger', 'thornboar']][b.phase - 1]), clamp(b.x + (i ? -330 : 150), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs[mobs.length - 1]; burst(m.x, middle(m), ['#cf9bff', '#fff'], 16, 120); }
  }
  const from = b.x, blocked = b.x > 0 && wallBefore(b.x), stopAt = blocked ? blocked.x + 24 : 60;
  if (b.push > 0) { const m = Math.min(b.push, 160 * dt); b.push -= m; b.x = Math.min(BOSS_HOME, b.x + m); }
  const atWall = b.x - GOLEM.half - 14 <= stopAt;
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.7; } }
  else if (b.mode === 'idle') {
    // Between blows it comes after you, but it doesn't leave its land before it is really angry.
    const gap = p.x - b.x; if (!p.on?.boss && !(b.low > 0) && !p.on?.shard && !(b.push > 0) && Math.abs(gap) > 150 && !((b.flinch -= dt) > 0)) { const v = Math.sign(gap) * (T.chase[b.phase - 1] || T.chase[1]) * dt; b.x = globe ? clamp(b.x + v, Math.min(b.x, globe.x - GLOBE.room + 190), Math.max(b.x, globe.x + GLOBE.room - 190)) : clamp(b.x + v, Math.min(roamFrom(), b.x), BOSS_HOME); b.step += Math.abs(v); }
    if (b.phase === 3 && !globe && !atWall && !(b.push > 0) && !((b.flinch -= dt) > 0)) { const v = T.walk * (b.x - stopAt > 900 ? 2.2 : 1) * dt; b.x -= v; b.step += v; }
    if (b.above > GLOBE.roofWait && !(b.open > 0)) b.t = Math.min(b.t, 0.15); // she stays up there: it answers
    if (b.t <= 0 && !seasonMove(b, T)) {
      const guards = mobs.filter(m => Math.abs(m.x - b.x) < 900).length; const call = b.call <= 0 && guards < T.guards[b.phase - 1]; if (b.call <= 0) b.call = T.calls[b.phase - 1];
      if (!call) b.turn++;
      if (call) bossWarn('call', T.callWarn);
      else if (!b.arm && b.turn % (atWall ? 3 : 2) === 0) bossWarn('fire', T.fireWarn);
      else if (b.phase === 3 && atWall) bossWarn('wall', T.wallWarn);
      else if (b.turn % (b.phase > 1 ? 2 : 3) === 0) bossWarn('rock', T.rockWarn);
      else bossWarn('slam', T.slamWarn);
    }
  } else if (b.mode === 'fireWarn') { if (b.t <= 0) { throwFire(b.thrown++); b.since = 0; b.t = T.fireGap; if (b.thrown >= T.fires) { b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.6; } } }
  else if (b.mode === 'rockWarn') { if (b.t <= 0) { throwRock(b.thrown++); b.since = 0; b.t = 0.35; if (b.thrown === 3) { b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } } }
  else if (b.mode === 'crownWarn') { if (b.t <= 0) { window.feel?.('slam'); b.slammed = 0.3; b.since = 0; b.above = -1.6; if (!calm) shake = 7; roofThorns(); b.mode = 'idle'; b.t = T.gap[1]; } }
  else if (b.t <= 0) { // slamWarn or wallWarn
    const wall = b.mode === 'wallWarn'; if (wall && season() === 2) { b.slammed = 0.3; b.since = 0; rollBall(); } else slam(); b.mode = 'idle'; b.t = season() === 3 ? GLOBE.rest + 0.5 : T.gap[b.phase - 1];
    if (wall && !globe) { if (blocked) hurtWall(blocked, Math.ceil(blocked.max * T.wallShare)); else hurtHall(Math.ceil(town.hall.max * T.wallShare)); }
    if (state !== 'play') return;
  }
  // Arrows planted in a fist ride with it, and lift a player standing on them.
  b.slammed = Math.max(0, b.slammed - dt); moveBoss(dt);
  // Everything standing on it or stuck in it moves along.
  const moved = b.x - from; if (moved) { for (const a of arrows) if (a.mode === 'planted') a.x += moved; if (p.on?.boss) p.x += moved; }
  for (const r of rifts) if (r.open && b.phase === 3 && Math.abs(r.x - b.x) < 60) { r.open = false; burst(r.x, 270, ['#cf9bff', '#fff'], 40, 200); say(r.x, 230, 'It crushed the rift'); }
  if (houseRising(b)) return;
  b.onTop = p.on?.boss && p.y < b.y - GOLEM.top + 4 ? b.onTop + dt : 0;
  b.above = season() !== 2 ? 0 : overRoof() ? b.above + dt : toward(b.above, 0, (b.above > 0 ? 3 : 1) * dt);
  if (season() === 2 && roofBusy()) b.onTop = Math.min(b.onTop, T.topTime - 0.9); // one thing at a time: it shakes her off after the thorns
  if (b.onTop > T.topTime && !(b.open > 0)) { throwOff(); b.onTop = 0; if (!calm) shake = 5; tone(110, 60, 0.3, 'sawtooth', 0.1); }
  if (p.vy > 60 && p.dodge <= 0 && Math.abs(p.x - b.x - GOLEM.coreX) < 17 && p.y > b.y - GOLEM.top - 14 && p.y < b.y - GOLEM.top + 6 && b.shut <= 0 && !(b.open > 0)) { hitCore(); if (b.open > 0) { p.vy = -300; p.bounce = true; p.on = null; } } // a landing hits once and bounces her up; the second hit must be an arrow
}

/* ---------- where the shared rules ask level 1 (LEVEL in core/rules) ---------- */
Object.assign(LEVEL, {
  player() { if (globe && globe.stage !== 'broken' && inGlobe() && Math.abs(p.x - globe.x) > GLOBE.room) { p.x = wide(p.x); p.vx = 0; } }, // the glass
  hazards(dt) { if (globe?.stage === 'fight') stepSeason(dt); },
  rockLands(r) { if (!r.seed || r.y <= 304) return false; seedLands(r.x); burst(r.x, 306, ['#8a6a4a', '#ffc2d4', '#7fae4a'], 10, 110); return true; },
  frame: () => turning() ? globe.x : undefined, // the whole dome while it changes
  ending: dt => stepFlight(dt),
  noBar: () => turning(), barUp: () => season() > 1 ? 142 : 92, // the boss's life bar: not while it changes, and higher above the bodies of spring and autumn
});
function devBoss(phase) {
  calmBoss(BOSS_HOME - 60, 0);
  boss.phase = phase; boss.mode = 'idle'; boss.t = 2.5; boss.dir = -1;
  if (phase > 1) { boss.x = BOSS_HOME - 160; globe = {x: BOSS_HOME - 300, season: phase, stage: 'fight', t: 99, from: phase, to: phase, morph: 1, storm: 0}; if (phase === 3) { boss.fly = boss.flown = GLOBE.hover; placeShards(); } }
}
