// Old Barley, parts 2 and 3. Part 1 is in barley.js. Every attack begins with a movement of his body: modes that end in Warn.
// Part 2, the roller. boss.mode: roll (across the line), ride (round the back of the stone, out of reach; you see which side he comes from), hop, dizzy (his reins trail on the planks: nail both), kneel (the eye is open).
// Part 3, the wheat giant in the eye of the stone. fist, scythe, rain, breath, bowed (his reins hang down to the planks), kneel (his head lies on the planks).
Object.assign(TUNE.boss, {rollWarn: 1.05, rollSpeed: 390, rideTime: 2.5, hopWarn: 0.9, hopTime: 0.72, dizzy: 5.8, fistWarn: 1.15, scytheWarn: 1.25, scytheTime: 1.05, rainWarn: 1, breathWarn: 1.1, breathTime: 2.1, bowed: 6, rests: [0, 0.75, 0.85], toss: 430});
const ROLLER = {r: 45, eye: 46}, GIANT = {eye: 28, rein: 128, hand: -170}, smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const onDisc = x => clamp(x, stage.x - RIM, stage.x + RIM);
{ const calm0 = calmBoss, holds0 = footholds, eye0 = eyeAt, rein0 = bossReinAt, meets0 = arrowMeetsBoss;
  calmBoss = x => { stage = {on: false, x: 0, lift: 0, turn: 0, spin: 0, storm: 0}; calm0(x); };
  footholds = () => stage.on ? [] : holds0();
  eyeAt = () => !stage.on || boss.mode === 'break' ? eye0() : boss.phase === 2 ? kneels() ? {x: boss.x + boss.face * 47, y: boss.y - 34} : {x: boss.x, y: boss.y - ROLLER.eye} : {x: stage.x - 14, y: boss.y - (kneels() ? GIANT.eye : 112)};
  // How high rein i hangs at x, -1 where it isn't. On the stone one lies to each side of him, so you have to get past him.
  bossReinAt = (i, x) => {
    if (!stage.on) return rein0(i, x); if (boss.reins[i] || !['dizzy', 'bowed'].includes(boss.mode)) return -1; const side = i ? 1 : -1;
    if (boss.phase === 2) { const d = (x - boss.x) * side; return d < 24 || d > 165 ? -1 : 70 * (1 - clamp(d / 80, 0, 1)) ** 1.6; }
    return Math.abs(x - stage.x - side * GIANT.rein) < 62 ? 14 : -1;
  };
  arrowMeetsBoss = a => {
    if (!stage.on) return meets0(a); const b = boss, open = kneels(), e = eyeAt(), d = Math.hypot(a.x - e.x, a.y - e.y);
    const bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx *= -0.2; a.vy = -150; return true; };
    if (open && d < (b.phase === 2 ? 27 : 32)) { bounce(); if (b.shut <= 0) hitCore(); else sfx.block(); return true; }
    if (Math.abs(a.x - stage.x) > RIM + 14 && a.y > GROUND_Y - 30) { comeBack(a); return true; } // it flew over the rim, where she can't go
    if (b.phase !== 2 || open || !solidNow() || d > ROLLER.r - 3 || a.age < 0.03) return false;
    sfx.block(); burst(a.x, a.y, ['#fff', '#c43a28', '#ffd766'], 6, 80); return bounce();
  };
}
const solidNow = () => boss.phase === 2 && !['ride', 'break', 'storm', 'burst'].includes(boss.mode);
// The last hit of a part: he does not just get angry, he becomes something else.
function transform() {
  const b = boss; b.hits = 0; rocks = []; waves = [];
  b.pinL = b.reins[0]?.x; b.pinR = b.reins[1]?.x; b.from = b.x;
  freeReins();
  if (b.phase === 3) { b.mode = 'burst'; b.t = 4; b.turnFrom = stage.turn; b.turnTo = Math.ceil(stage.turn / (Math.PI * 2) + 0.35) * Math.PI * 2; b.kneel = 0; b.exitFoot = barleyFoot(); return true; }
  each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); b.kneel = 0; b.plan = null; b.round = 0; SCREAM.roar();
  if (b.phase === 1) { b.phase = 2; stage.on = true; stage.x = clamp((p.x + b.x) / 2, LINES[LAST] + RIM + 60, WORLD.max - RIM - 8); b.mode = 'break'; b.t = 4.4; say(b.x, b.y - 200, 'The floor breaks!', '#ffb0a0'); }
  else { b.phase = 3; b.mode = 'storm'; b.t = 4.6; b.from = b.x; say(b.x, b.y - 150, 'He calls the harvest!', '#ffb0a0'); }
  mobs = mobs.filter(m => Math.abs(m.x - stage.x) > 1000); return true;
}
function nextMove() {
  const b = boss; if (!b.plan?.length) { b.round = (b.round || 0) + 1;
    if (b.phase === 2) b.plan = b.round % 2 ? ['roll', 'hop', 'dizzy'] : ['hop', 'roll', 'hop', 'dizzy'];
    else { const all = ['fist', 'scythe', 'rain', 'breath'].filter(k => k !== b.did); for (let i = all.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } b.plan = [...(b.round === 1 ? ['fist', 'scythe'] : all.slice(0, 3)), 'bowed']; } }
  const T = TUNE.boss, k = b.did = b.plan.shift(); b.struck = false; b.face = Math.sign(p.x - b.x) || 1;
  if (k === 'dizzy' || k === 'bowed') { b.mode = k; b.t = T[k]; return; }
  b.mode = k + 'Warn'; b.t = T[k + 'Warn']; b.aim = p.x; b.rode = false;
}
// A blow from above, and nothing else: the wave that ran out from it hit whoever had just got away from the blow (Arnaud, 2026-12-28).
const crashDown = (x, wide) => { slamAt(x, wide); each(() => { if (Math.abs(p.x - x) < wide && p.y > GROUND_Y - 62) hurtPlayer(x); }); };
function slamAt(x, wide) { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 11; tone(90, 30, 0.4, 'sawtooth', 0.14); burst(x, 308, ['#fff7cc', '#e4b575', '#fff'], 30, 200); hit(0.04, 5); }
function rest() { boss.mode = 'idle'; boss.t = TUNE.boss.rests[boss.phase - 1]; }
function stepThreshing(dt) {
  const T = TUNE.boss, b = boss, S = stage;
  const changing = b.mode === 'break' || b.mode === 'storm' || b.mode === 'burst';
  if (changing && !dt) return;
  if (!S.on) { S.on = true; S.x = clamp((p.x + b.x) / 2, LINES[LAST] + RIM + 60, WORLD.max - RIM - 8); S.lift = 1; S.storm = b.phase === 3 ? 1 : 0; b.x = b.phase === 3 ? S.x : onDisc(b.x); b.reins = [null, null]; mobs = mobs.filter(m => Math.abs(m.x - S.x) > 1000); } // the developer menu starts here
  b.t -= dt; b.clock = (b.clock || 0) + dt;
  // The stone and the plain that turns round it.
  S.spin = toward(S.spin, b.mode === 'break' ? (b.t < 2 ? 0.1 : 0) : b.phase === 3 ? 0.26 : 0.12, 0.12 * dt); S.storm = toward(S.storm, b.phase === 3 && b.mode !== 'burst' ? 1 : 0, dt / 2.6);
  if (b.mode === 'burst') { S.turn = b.turnFrom + (b.turnTo - b.turnFrom) * smooth01((4 - b.t) / 3.2); S.lift = 1 - smooth01((2.9 - b.t) / 2.6); } else { S.turn += S.spin * dt; if (b.mode === 'break' && b.t < 3) S.lift = smooth01((3 - b.t) / 2.6); else if (b.mode !== 'break') S.lift = 1; }
  for (const a of arrows) if ((a.mode === 'stuck' || a.mode === 'loose') && Math.abs(a.x - S.x) > RIM + 14 && Math.abs(a.x - S.x) < 700) comeBack(a);
  if (changing) each(() => { p.safe = Math.max(p.safe, 0.15); if (p.x !== onDisc(p.x)) { p.x = onDisc(p.x); p.vx = 0; } });
  else if (p.x !== onDisc(p.x)) { p.x = onDisc(p.x); p.vx = 0; }
  for (const u of units) if (Math.abs(u.x - S.x) < 700) u.x = clamp(u.x, S.x - RIM + 20, S.x + RIM - 20); for (const c of coins) if (Math.abs(c.x - S.x) < 700) c.x = onDisc(c.x);
  // Reins: they hold for a while, two bring him down.
  for (const q of b.reins) if (q && !kneels()) q.t -= dt; const held2 = b.reins.filter(q => q).length;
  if (!kneels() && b.reins.some(q => q && q.t <= 0)) { freeReins(); say(b.x, b.y - 130, 'He tore free!', '#ffb0a0'); sfx.wall(); }
  else if (held2 === 2 && ['dizzy', 'bowed'].includes(b.mode)) { if (b.phase === 2) b.face = Math.sign(p.x - b.x) || b.face; b.mode = 'kneel'; b.t = T.kneels; b.kneel = 0; b.shut = 0.35; if (!calm) shake = 11; hit(0.1, 11); tone(80, 26, 0.7, 'sawtooth', 0.16); burst(b.x, 308, ['#fff7cc', '#e4b575', '#fff'], 40, 240); }
  if (b.mode === 'break') { if (b.t <= 3 && !b.broke) { b.broke = true; if (!calm) shake = 16; hit(0.12, 14); for (let i = -3; i < 4; i++) burst(S.x + i * 80, 310, ['#a98a5c', '#e4b575', '#fff7cc'], 18, 240); } b.x = b.from + (clamp(b.from, S.x - 210, S.x + 210) - b.from) * smooth01((4.4 - b.t) / 2.2); if (b.t <= 0) rest(); }
  else if (b.mode === 'storm') { b.x = b.from + (S.x - b.from) * smooth01((4.6 - b.t) / 1.6); if (b.t < 1.6 && !b.rose) { b.rose = true; if (!calm) shake = 16; } if (b.t <= 0) { b.x = S.x; rest(); } }
  else if (b.mode === 'burst') { if (b.t <= 0) { stage = {on: false, x: S.x, lift: 0, turn: 0, spin: 0, storm: 0, after: true}; b.phase = 3; bossFalls(); } }
  else if (b.mode === 'idle') { if (b.t <= 0) nextMove(); }
  else if (b.mode === 'kneel') { b.kneel += dt; if (b.t <= 0) { freeReins(); b.kneel = 0; b.plan = null; rest(); } }
  else if (b.mode === 'dizzy' || b.mode === 'bowed') { if (b.mode === 'dizzy') b.x = onDisc(b.x + Math.cos(b.clock * 2.1) * 26 * dt); if (b.t <= 0) { if (held2) { freeReins(); say(b.x, b.y - 130, 'He tore free!', '#ffb0a0'); sfx.wall(); } rest(); } }
  // part 2
  else if (b.mode === 'rollWarn') { b.x = onDisc(b.x - b.face * 24 * dt); if (b.t <= 0) { b.mode = 'roll'; b.v = 60; b.struck = false; } }
  else if (b.mode === 'roll') {
    b.v = toward(b.v, T.rollSpeed, 760 * dt); b.x += b.face * b.v * dt; if (Math.random() < 0.5) burst(b.x - b.face * 30, 309, ['#fff7cc', '#e4b575'], 1, 110);
    if (!b.struck && Math.hypot(p.x - b.x, p.y - 17 - (b.y - 40)) < 46 && p.safe <= 0 && hurtPlayer(b.x)) { b.struck = true; p.vy = -TUNE.boss.toss; } // up over the wheel: behind it she would be out of sight, and nobody would know what hit her
    if ((b.x - S.x) * b.face >= RIM - 4) { b.x = S.x + b.face * (RIM - 4); if (b.rode) { b.face *= -1; rest(); } else { b.mode = 'ride'; b.rode = true; b.t = T.rideTime; b.edge = b.face; b.far = Math.random() < 0.65 ? 1 : 0.42; b.v = 300; } }
  }
  else if (b.mode === 'ride') { const k = 1 - clamp(b.t / T.rideTime, 0, 1); b.round3 = b.far === 1 ? k : b.far * Math.sin(k * Math.PI); b.x = S.x + b.edge * (RIM - 4) * Math.cos(b.round3 * Math.PI); if (b.t <= 0) { const to = b.far === 1 ? -b.edge : b.edge; b.x = S.x + to * (RIM - 4); b.face = -to; b.mode = 'roll'; b.v = 260; b.struck = false; } } // round3: 0 at the edge he left, 1 at the other one, by way of the back of the stone
  else if (b.mode === 'hopWarn') { if (b.t <= 0) { b.mode = 'hop'; b.t = T.hopTime; b.from = b.x; b.goal = onDisc(p.x + p.vx * 0.25); } }
  else if (b.mode === 'hop') { const k = 1 - clamp(b.t / T.hopTime, 0, 1); b.x = b.from + (b.goal - b.from) * k; b.up = Math.sin(k * Math.PI) * 150; if (b.t <= 0) { b.up = 0; crashDown(b.x, 46); rest(); } }
  // part 3
  else if (b.mode === 'fistWarn') { if (b.t > T.fistWarn * 0.45) b.aim += (onDisc(p.x) - b.aim) * Math.min(1, dt * 9); if (b.t <= 0) { b.mode = 'fist'; b.t = 0.85; crashDown(b.aim, 44); } }
  else if (b.mode === 'fist') { if (b.t <= 0) rest(); }
  else if (b.mode === 'scytheWarn') { if (b.t <= 0) { b.mode = 'scythe'; b.t = T.scytheTime; } }
  else if (b.mode === 'scythe') { b.blade = S.x + (RIM + 70) * (2 * clamp(b.t / T.scytheTime, 0, 1) - 1); if (!b.struck && Math.abs(p.x - b.blade) < 26 && b.y - p.y < 40 && p.safe <= 0 && hurtPlayer(b.blade)) b.struck = true; if (b.t <= 0) rest(); } // from right to left, low: jump
  else if (b.mode === 'rainWarn') { if (b.t <= 0) { b.mode = 'rain'; b.t = 0; b.thrown = 0; b.aim = p.x; } }
  else if (b.mode === 'rain') { if (b.t <= 0 && b.thrown < 6) { const i = b.thrown++, goal = onDisc(b.aim + [0, -1, 1, -2, 2, 0][i] * 82), t = 1.15, x = S.x + GIANT.hand, y = 70; rocks.push({x, y, goal, sheaf: true, vx: (goal - x) / t, vy: (300 - y - 0.5 * T.rockGravity * t * t) / t}); tone(200, 90, 0.12, 'triangle', 0.09); b.t = b.thrown < 6 ? 0.24 : 0.9; } else if (b.t <= 0) rest(); }
  else if (b.mode === 'breathWarn') { b.blow = Math.sign(p.x - S.x) || 1; if (b.t <= 0) { b.mode = 'breath'; b.t = T.breathTime; b.gusts = 0; } }
  else if (b.mode === 'breath') { const k = 1 - b.t / T.breathTime; if (p.dodge <= 0) p.x = onDisc(p.x + b.blow * 95 * dt); if (k > b.gusts * 0.42 && b.gusts < 2) { b.gusts++; waves.push({x: S.x - b.blow * 40, from: S.x - b.blow * 40, d: b.blow}); } if (b.t <= 0) rest(); }
  else rest();
  for (const w of waves) if (Math.abs(w.x - S.x) > RIM + 20) w.gone = true;
}
// Where he is about to strike, for the red zones on the ground (view/zones.js). x: the middle, w: half as wide (px), k: 0 to 1, how close the blow is, dir: the way it goes, round: a blow from above.
function dangerZones() {
  const b = boss, T = TUNE.boss, S = stage, list = [], rolled = d => clamp(d, 0, 1);
  const band = (id, from, to, k) => { if (Math.abs(to - from) > 8) list.push({id, x: (from + to) / 2, w: Math.abs(to - from) / 2, k: rolled(k), dir: Math.sign(to - from)}); };
  const spot = (id, x, w, k) => list.push({id, x, w, k: rolled(k), round: true});
  if (!b || b.mode === 'fallen' || state !== 'play') return list;
  if (!S.on) {
    if (b.mode === 'chargeWarn') band('charge', b.x + b.face * 40, chargeEnd(p.x + b.face * 330), 1 - b.t / T.lower[b.phase - 1]);
    else if (b.mode === 'charge') { if ((b.path - b.x) * b.face > 60) band('charge', b.x + b.face * 40, b.path, 1); }
    else if (b.mode === 'ploughWarn') band('chaff', b.x + b.face * CHAFF.start, b.x + b.face * CHAFF.reach, 1 - b.t / T.ploughWarn);
    else if (b.mode === 'slamWarn') spot('stamp', b.x + b.face * 46, 40, 1 - b.t / (T.slamWarn * 0.75));
  } else if (b.phase === 2) {
    const edge = d => S.x + d * RIM;
    if (b.mode === 'rollWarn') band('roll', b.x, edge(b.face), 1 - b.t / T.rollWarn);
    else if (b.mode === 'roll') band('roll', b.x, edge(b.face), 1);
    else if (b.mode === 'ride' && b.t < 0.9) { const side = b.far === 1 ? -b.edge : b.edge; band('roll', edge(side), edge(-side), 1 - b.t / 0.9); } // he comes back from this side
    else if (b.mode === 'hopWarn') spot('hop', onDisc(p.x + p.vx * 0.25), 46, 0.5 * (1 - b.t / T.hopWarn));
    else if (b.mode === 'hop') spot('hop', b.goal, 46, 1 - 0.5 * b.t / T.hopTime);
  } else {
    if (b.mode === 'fistWarn') spot('fist', b.aim, 44, 1 - b.t / T.fistWarn);
    else if (b.mode === 'scytheWarn') band('scythe', S.x + RIM, S.x - RIM, 1 - b.t / T.scytheWarn);
    else if (b.mode === 'scythe') { const x = b.blade ?? S.x + RIM; if (x > S.x - RIM) band('scythe', Math.min(x, S.x + RIM), S.x - RIM, 1); }
    else if (b.mode === 'breathWarn') band('breath', S.x, S.x + b.blow * RIM, 1 - b.t / T.breathWarn);
    else if (b.mode === 'breath' && b.gusts < 2) band('breath', S.x, S.x + b.blow * RIM, 1);
    else if (b.mode === 'rainWarn') for (const i of [-2, -1, 0, 1, 2]) spot('rain' + i, onDisc(p.x + i * 82), 20, 0);
  }
  // What runs along the ground: the wave of straw shows all of its way, before the others runs a red patch. The breath shows its whole way already.
  for (const w of waves) if (w.chaff) band('chaff', w.x, w.from + w.d * w.reach, 1);
  if (!list.some(z => z.id === 'breath')) for (const w of waves) { if (w.chaff) continue; const far = w.x + w.d * 110, to = S.on ? clamp(far, S.x - RIM, S.x + RIM) : far; if ((to - w.x) * w.d > 0) band('wave' + w.from + w.d, w.x, to, 1); }
  rocks.forEach(r => { if (r.fire) return; const g = T.rockGravity, left = Math.max(0, (-r.vy + Math.sqrt(Math.max(0, r.vy * r.vy + 2 * g * (300 - r.y)))) / g); spot('rock' + Math.round(r.goal), r.goal, 20, 1 - left / 1.15); });
  return list;
}
// On a phone Sella shoots by herself (controls/controls.js): a level shot at his open eye, or an arrow through a rein that lies within reach. Then he only needs somebody who stands in the right place.
Object.assign(LEVEL, {
  aims: 'At Old Barley she nails his red reins when you stand near them, then she shoots his eye', warns: ['slamWarn', 'ploughWarn', 'rockWarn', 'lower', 'rollWarn', 'hopWarn', 'fistWarn', 'scytheWarn', 'rainWarn', 'breathWarn'],
  aim({fly}) {
    const e = eyeAt(), open = kneels(); if (open && boss.shut <= 0 && (stage.on || (p.x - e.x) * boss.face > 0)) { const a = Math.atan2(e.y - p.y + 20, e.x - p.x); if (Math.abs(e.x - p.x) < 330 && fly(a, (x, y) => Math.hypot(x - e.x, y - e.y) < 18 ? 'eye' : y > GROUND_Y ? 'ground' : null) === 'eye') return a; }
    if (open || p.arrows < 1) return null; const body = (x, y) => stage.on ? solidNow() && Math.hypot(x - boss.x, y - boss.y + ROLLER.eye) < ROLLER.r + 4 : Math.abs((x - boss.x) * boss.face - 14) < 92 && boss.y - y > 54 && boss.y - y < BARLEY.back + 4;
    for (let i = 0; i < 25; i++) { const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.1, end = fly(a, (x, y, vx, vy) => body(x, y) ? 'him' : y > GROUND_Y - 8 ? {x, down: vy >= 100 && vy > Math.abs(vx) * 0.5} : null);
      if (end?.down && (stage.on || !onStone(end.x)) && [0, 1].some(k => bossReinAt(k, end.x - 6) >= 0 && bossReinAt(k, end.x + 6) >= 0)) return a; }
    return null;
  },
});
sleepUntilEye(); // asleep on his floor until the Eye has shone on him, and he never comes to the city

// The sixth tread sits under the eye. The steps join land only after the
// disc settles, so players below can still run out or jump through them.
const barleyFoot = () => clamp(boss.x - 266, LEFT, WORLD.max - 286);
bossFalls = function () {
  const struck = boss.mode === 'burst', x0 = boss.exitFoot ?? barleyFoot();
  window.feel?.('fall'); flames = []; for (const m of mobs) m.mode = 'flee';
  boss.mode = 'fallen'; boss.crumble = struck ? 0.65 : 0; tone(140, 30, 1.4, 'sawtooth', 0.12);
  for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = a.vy = 0; }
  const steps = Array.from({length: 6}, (_, i) => ({x: x0 + i * 48, y: 276 - i * 34, w: 46, h: 12, stair: true, solid: true}));
  gate = {x: x0 + 266, y: steps[5].y, steps, up: true, foot: x0, lift: false, open: !struck};
  buildLand(); chestLoot({x: x0 - 50, y: 200, q: BEST}); dropCoins(x0 - 20, 220, 12);
};
