// The Fossil Eater, second and third phase (Astra's design, approved by Arnaud on 2026-12-24). Loaded after canyon.js, which hands over here once boss.act is 2 or 3.
// PHASE 2, two places at once: two giant hoops stand on the road, its head hangs out of one and its tail out of the other. They are one opening: what goes into one comes out of the other, arrows, stones, waves and Sella too.
//   Its open eye looks away from its own hoop, so shoot AWAY from the head: the arrow comes out behind it and hits twice as hard as a plain shot.
// PHASE 3, the twin canyon: the canyon hangs upside down over itself and Sella's twin runs there. The serpent is a ring through both. Everything overhead mirrors everything below (LEVEL.twin),
//   so the two arrows always meet in the middle, where the eye is, and what strikes the twin strikes her.
// Lengths in px, 20 to a metre. boss.cx: middle of the arena, boss.side: on which side the head is (1 right, -1 left).
const ARENA2 = {hoop: 208, r: 94, y: 210, eyeY: 184}, ARENA3 = {end: 365, mid: 122, ring: 80, head: 160, rim: 164}; // mid: the height at which the two canyons mirror each other. rim: where the ring goes into the road, from its middle
const HITS = {2: 4, 3: 5}, full = () => TUNE.boss.hitsPerPhase / HITS[boss.act] + 1e-6; // so many full hits end each of these phases. With the 3 of the first phase that is 12, it was 19 (Arnaud, 2026-12-25: every boss a third less life)
const MIDDLE = [LINES[LAST] + 460, WORLD.max - 440]; // between these the middle of the arena lies: clear of the last wall and of the cliff at the end
const HEAD = 22; // half the size of the eye for an arrow
Object.assign(TUNE.boss, {enter: [2.6, 3.2], leapWarn: 1, leap: 1.5, slam: 0.55, swap: 1.4, rollWarn: 1.2, roll: 2.4, actBack: [0.6, 0.7], actGap: [0.7, 0.55]});
let stowed = null; // the small hoops of the boss's bend, put away while the great ones stand there
function unstow() { if (stowed) hoops = stowed; stowed = null; }
const twinY = y => 2 * ARENA3.mid - y, RESTS = ['idle', 'open', 'roar'];
LEVEL.twin = () => boss.act === 3 && boss.mode !== 'fallen';
const actEye = () => boss.act === 2 ? {x: boss.cx, y: ARENA2.eyeY} : {x: boss.cx + boss.side * ARENA3.head, y: ARENA3.mid};
LEVEL.eyeHint = () => boss.act === 2 ? 'Its eye is open: shoot into the great hoop behind you' : boss.act === 3 ? 'Its eye is open: aim up at it, your twin does the same' : 'Its eye is open: shoot into the low hoop';

function startAct(n) {
  const b = boss; if (p.on?.boss) throwOff(); shed(); if (!b.act) b.cx = clamp(Math.round(p.x), ...MIDDLE); if (n === 3 && b.act !== 3) b.cx = clamp(b.cx, ...MIDDLE);
  b.act = n; b.x = b.cx; b.side = p.x > b.cx ? -1 : 1; b.turn = 0; b.seen = null; b.up = 0; b.first = true; waves = []; rocks = []; for (const m of mobs) if (Math.abs(m.x - b.cx) < 700) m.mode = 'flee';
  stowed ||= hoops; hoops = stowed.filter(h => ![h.lo, h.hi].some(o => Math.abs(o.x - b.cx) < 520));
  if (n === 3) { const h = {i: 90, boss: true, shut: false, full: 0}; for (const [k, d] of [['lo', -1], ['hi', 1]]) h[k] = {x: b.cx + d * ARENA3.end, y: GROUND_Y - HOOP.height, how: 'ground', wave: 0, at: 0, pair: h}; h.lo.twin = h.hi; h.hi.twin = h.lo; hoops.push(h); }
  bossDoes('enter', TUNE.boss.enter[n - 2]); if (!calm) shake = 8;
}

/* ---------- through the great hoops ---------- */
const half = () => boss.act === 2 ? ARENA2.hoop : ARENA3.end;
// The side (1 or -1) on which something leaves the arena with its next step, or 0.
const leavesBy = (x, vx, dt) => { const d = Math.sign(vx), at = boss.cx + d * half(); return d && (at - x) * d >= 0 && (at - x - vx * dt) * d < 0 ? d : 0; };
function splash(y) { const b = boss; b.wave = {t: 0.7, y}; for (const d of [-1, 1]) burst(b.cx + d * half(), y, ['#e9ffff', '#7fe6ee', '#fff'], 9, 110); (sfx.hoop || sfx.swish)(); }
function passGiant(a, dt) {
  const b = boss; if (b.act === 3) { if (eyeOpen() && !a.passed) bend(a, dt); if (a.y < twinY(GROUND_Y) + 4) { a.mode = 'loose'; if (a.ghost) a.gone = true; a.vx *= 0.2; a.vy = 40; return true; } return false; } // up there it meets the other road
  if (b.act !== 2 || b.mode === 'fallen' || (a.passed || 0) >= HOOP.most) return false; const d = leavesBy(a.x, a.vx, dt); if (!d || Math.abs(a.y - ARENA2.y) > ARENA2.r) return false;
  splash(a.y); a.x = b.cx - d * (ARENA2.hoop - 2); a.passed = (a.passed || 0) + 1; a.fell = HOOP.power; a.age = 0.03; a.great = true;
  if (-d === b.side) { a.y = ARENA2.eyeY + (a.y - ARENA2.y) * 0.04; a.vx = d * Math.hypot(a.vx, a.vy); a.vy = 0; } // out behind the head: straight along its neck to the eye
  a.a = Math.atan2(a.vy, a.vx); return true;
}
function bend(a, dt) { // a little help for the shot from below: it finds the eye if it nearly does
  const e = actEye(), dx = e.x - a.x, dy = e.y - a.y; if (Math.hypot(dx, dy) > 330) return; const dir = Math.atan2(a.vy, a.vx), to = Math.atan2(dy, dx), off = Math.atan2(Math.sin(to - dir), Math.cos(to - dir)); if (Math.abs(off) > 0.3) return;
  const n = dir + clamp(off, -2.4 * dt, 2.4 * dt), v = Math.hypot(a.vx, a.vy); a.vx = Math.cos(n) * v; a.vy = Math.sin(n) * v;
}
// Where its bones are until the picture says so (boss.seen, from the middle of the arena).
function bonesNow() {
  const b = boss, s = b.side; if (b.seen) return b.seen; if (b.act === 2) return {head: [0, ARENA2.eyeY], at: [[190, 170], [170, 130], [135, 105], [95, 110], [60, 140]].map(([x, y]) => [x * s, y])};
  return {head: [s * ARENA3.head, ARENA3.mid], at: [...Array(24)].map((_, i) => { const a = 0.35 + i / 23 * 5.6; return [-s * ARENA3.ring + s * Math.cos(a) * 230, ARENA3.mid + Math.sin(a) * 230]; }).filter(q => q[1] < GROUND_Y && q[1] > twinY(GROUND_Y))};
}
function arrowMeetsAct(a) {
  const b = boss; if (b.mode === 'fallen' || b.mode === 'enter') return false; const e = actEye(), rests = RESTS.includes(b.mode);
  const bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx = -Math.sign(a.vx) * 70; a.vy = -90; };
  if (rests && Math.hypot(a.x - e.x, a.y - e.y) < HEAD) { const open = eyeOpen(), power = b.act === 3 || a.great ? full() : full() / 2; bounce(); if (open) hitCore(power); else { sfx.block(); burst(a.x, a.y, ['#ffd98a', '#fff'], 6, 80); } return true; }
  if (a.great || a.age < 0.03) return false; const s = bonesNow(), x = a.x - b.cx; if (eyeOpen() && Math.hypot(x - s.head[0], a.y - s.head[1]) < 60) return false; // near the open eye nothing is in the way
  if (!(Math.hypot(x - s.head[0], a.y - s.head[1]) < EATER.skull + 6 || s.at.some(q => Math.hypot(x - q[0], a.y - q[1]) < EATER.bone))) return false;
  sfx.block(); burst(a.x, a.y, ['#e9ffff', '#7fe6ee', '#e8cfa0'], 6, 70); bounce(); return true; // water and bone: it glances off and falls at her feet
}

/* ---------- its attacks ---------- */
const reach2 = x => clamp(x, boss.cx - (boss.act === 2 ? 185 : 315), boss.cx + (boss.act === 2 ? 185 : 315));
function lashAct(up) {
  const b = boss; b.slammed = 0.3; if (!calm) shake = 7;
  if (b.act === 2) { const x = b.cx - b.side * 178, d = b.side; waves.push({x, from: x, d, laps: 1}); burst(x, 306, ['#7fe6ee', '#d99a62', '#fff'], 18, 170); } // runs through the hoop and comes back once
  else { const c = b.cx - b.side * ARENA3.ring, d = p.x < c ? -1 : 1, x = c + d * 20; waves.push({x, from: x, d, up}); burst(x, up ? twinY(306) : 306, ['#ffb52e', '#d99a62', '#fff'], 18, 170); } // first below, then overhead
}
function spitAct() {
  const b = boss, e = actEye(), g = TUNE.boss.rockGravity, n = b.act === 2 ? 4 : 5; for (let i = 0; i < n; i++) {
    const goal = reach2(p.x + (i - (n - 1) / 2) * 66 + p.vx * 0.25), t = 1 + i * 0.13;
    if (b.act === 2) { const at = b.cx - b.side * ARENA2.hoop, fly = 0.34 + i * 0.05; rocks.push({x: e.x - b.side * 40, y: e.y + 16, goal, vx: (at - e.x + b.side * 40) / fly, vy: -0.5 * g * fly, land: t}); } // into the other hoop, and out of its own
    else { const up = i % 2, x = e.x, y = e.y + 24; rocks.push({x, y, goal, up, vx: (goal - x) / t, vy: (300 - y - 0.5 * g * t * t) / t}); } }
}
const rimsAt = k => { const b = boss, c = b.cx - b.side * ARENA3.ring * (1 - 2 * k); return [c - ARENA3.rim, c + ARENA3.rim]; }; // the two places where the rolling ring cuts the road
const rolled = k => k * k * (3 - 2 * k);
function stepAct(dt) {
  const T = TUNE.boss, b = boss, i = b.act - 2, k = 1 - b.t / b.len; if (b.wave && (b.wave.t -= dt) <= 0) b.wave = null;
  // She, the waves and the stones go through the hoops
  if (b.mode !== 'enter' || k > 0.75) { const d = Math.sign(p.vx), lim = b.cx + d * half(); if (d && (p.x - lim) * d >= -3 && (p.x - lim) * d < 24) { p.x = b.cx - d * (half() - 5); splash(p.y - 20); p.safe = Math.max(p.safe, 0.25); } }
  for (const w of waves) if (w.laps && leavesBy(w.x, w.d * T.waveSpeed, dt)) { w.laps--; w.x = w.from = b.cx - w.d * ARENA2.hoop; splash(296); }
  for (const r of rocks) if (r.land && Math.abs(r.x - b.cx) > ARENA2.hoop - 6) { r.x = b.cx + b.side * (ARENA2.hoop - 4); r.y = 160; r.vx = (r.goal - r.x) / r.land; r.vy = (300 - r.y - 0.5 * T.rockGravity * r.land ** 2) / r.land; r.land = 0; splash(160); }
  for (const a of arrows) if (a.mode === 'stuck' && Math.abs(a.x - b.cx) > half() && a.age > 1.2 && !a.ghost) comeBack(a); // nobody has to leave the arena for an arrow
  const next = () => bossDoes('idle', T.actGap[i]);
  if (b.mode === 'enter') { if (Math.random() < 0.5) burst(b.cx + (Math.random() - 0.5) * 2 * half(), b.act === 3 && Math.random() < 0.5 ? twinY(306) : 306, b.act === 2 ? ['#d99a62', '#7fe6ee', '#fff'] : ['#d99a62', '#8a4a5a', '#ffb52e'], 4, 130); const h = b.act === 3 && hoops.at(-1); if (h) h.shut = k < 0.6; if (b.t <= 0) bossDoes('idle', 0.6); }
  else if (b.mode === 'roar') { if (b.t <= 0) b.phase > b.act ? startAct(3) : next(); }
  else if (b.mode === 'idle') {
    if ((b.flinch = Math.max(0, (b.flinch || 0) - dt)) > 0 && (b.stall = (b.stall || 0) + dt) < 0.4) b.t = Math.max(b.t, 0.2);
    if (b.t <= 0) { b.stall = 0; const n = b.turn++ % 4; b.aim = reach2(p.x); b.bitten = false; b.struck = 0; // attack, open, changes sides, open
      if (n % 2) { opens(); if (b.first) { b.first = false; b.t = b.len += 1.2; say(b.cx, b.act === 2 ? 95 : 60, b.act === 2 ? `Shoot into the hoop on the ${b.side > 0 ? 'left' : 'right'}!` : 'Shoot up at the eye, with your twin!', '#ffd766'); Object.assign(bits.at(-1), {life: 3.2, vy: -5}); } } else if (n === 2) { if (b.act === 3) bossDoes('rollWarn', T.rollWarn); else if (Math.random() < 0.7) bossDoes('leapWarn', T.leapWarn); else { b.side *= -1; bossDoes('swap', T.swap); } } // the picture wants the new side from the start
      else { const list = ['strike', 'sweep', 'spit'].filter(o => o !== b.last), kind = b.last = pick(list); b.up = b.act === 3 && kind === 'strike' && Math.random() < 0.5 ? 1 : 0; bossDoes(kind + 'Warn', T[kind + 'Warn']); } } }
  else if (b.mode === 'strikeWarn') { if (b.t > 0.28) b.aim = reach2(p.x); if (b.t <= 0) { bossDoes('strike', T.strike); sfx.slash(); } }
  else if (b.mode === 'strike') { if (b.t < T.strike * 0.6) bite(); if (b.t <= 0) { b.slammed = 0.3; if (!calm) shake = 6; burst(b.aim, b.up ? twinY(306) : 306, ['#d99a62', '#fff'], 16, 150); if (b.parried) { b.turn = b.turn | 1; b.turn++; opens(); } else bossDoes('back', T.actBack[i]); } }
  else if (b.mode === 'back') { if (b.t <= 0) next(); }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) bossDoes('sweep', T.sweep); }
  else if (b.mode === 'sweep') { if (b.act === 2 ? !b.struck && b.t <= 0.2 : b.struck < 2 && b.len - b.t >= 0.15 * (b.struck + 1)) { lashAct(b.struck); b.struck++; } if (b.t <= 0) next(); }
  else if (b.mode === 'spitWarn') { if (b.t <= 0) { bossDoes('spit', T.spit); spitAct(); } }
  else if (b.mode === 'spit' || b.mode === 'open') { if (b.t <= 0) next(); }
  else if (b.mode === 'leapWarn') { if (b.t > 0.2) b.aim = reach2(p.x); if (b.t <= 0) bossDoes('leap', T.leap); } // out of one hoop, down where she stood, and into the other
  else if (b.mode === 'leap') {
    if (!b.struck && b.len - b.t >= T.slam) { b.struck = 1; b.slammed = 0.3; if (!calm) shake = 9; burst(b.aim, 306, ['#7fe6ee', '#d99a62', '#fff'], 28, 210); if (Math.abs(p.x - b.aim) < 46 && p.y > GROUND_Y - 95) hurtPlayer(b.aim); }
    if (b.t <= 0) { b.side *= -1; next(); } }
  else if (b.mode === 'swap') { if (b.t <= 0) next(); }
  else if (b.mode === 'rollWarn') { if (b.t <= 0) bossDoes('roll', T.roll); }
  else if (b.mode === 'roll') { // the ring rolls over the road: roll through its rim, or stand where it doesn't come
    const at = b.rims || rimsAt(rolled(k)); /* where the picture has them */ for (const x of at) { if (Math.random() < 0.4) burst(x, 308, ['#ffb52e', '#d99a62', '#8a4a5a'], 2, 120); if (k > 0.06 && k < 0.94 && Math.abs(p.x - x) < 15 && p.y > GROUND_Y - 70 && p.dodge <= 0) hurtPlayer(x); }
    if (b.t <= 0) { b.side *= -1; b.slammed = 0.3; next(); } }
}
