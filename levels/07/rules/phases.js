// The Fossil Eater, second and third part (Astra's design, approved by Arnaud on 2026-12-24). Loaded after eater.js, which hands over here once boss.act is 2 or 3.
// PHASE 2, two places at once: two giant hoops stand on the road, its head hangs out of one and its tail out of the other. They are one opening: what goes into one comes out of the other, arrows, stones, waves and Sella too.
//   Its open eye looks away from its own hoop, so shoot AWAY from the head: the arrow comes out behind it and hits twice as hard as a plain shot.
// PHASE 3, the twin canyon: the canyon hangs upside down over itself and Sella's twin runs there. The serpent is a ring through both. Everything overhead mirrors everything below,
//   so the two arrows always meet in the middle, where the eye is, and what strikes the twin strikes her.
//   Its red scales are what hurts when the ring rolls over the road. An arrow breaks the scale it hits and its two neighbours (Arnaud, 2026-12-28: "a bit more localised"). That gap stays at its place on the ring, also while it rolls, and closes after a while, never while it rolls.
// Lengths in px, 20 to a metre. boss.cx: middle of the arena, boss.side: on which side the head is (1 right, -1 left).
const ARENA2 = {hoop: 208, r: 94, y: 210, eyeY: 184}, ARENA3 = {end: 365, mid: 122, ring: 80, head: 160, rim: 164}; // mid: the height at which the two canyons mirror each other. rim: where the ring goes into the road, from its middle
const MIDDLE = [LINES[LAST] + 460, WORLD.max - 440]; // between these the middle of the arena lies: clear of the last wall and of the cliff at the end
const SCALES = {back: 6, wide: 50, body: 42}; // back: seconds until a gap closes. wide: how far it reaches from its middle along the ring, one scale to each side (they stand 40 apart). body: so near to the middle of a gap Sella's middle has to be to pass through it
const HEAD = 22; // half the size of the eye for an arrow
let stowed = null; // the small hoops of the boss's bend, put away while the great ones stand there
function unstow() { if (stowed) hoops = stowed; stowed = null; }
const twinY = y => 2 * ARENA3.mid - y, RESTS = ['idle', 'open', 'roar'];
const actEye = () => boss.act === 2 ? {x: boss.cx, y: ARENA2.eyeY} : {x: boss.cx + boss.side * ARENA3.head, y: ARENA3.mid};
const eyeHint = () => boss.act === 2 ? 'Its eye is open: shoot into the great hoop behind you' : boss.act === 3 ? 'Its eye is open: aim up at it, your twin does the same' : 'Its eye is open: shoot into the low hoop';

function startAct(n) {
  const b = boss; allOff(); shed(); if (!b.act) b.cx = clamp(Math.round(p.x), ...MIDDLE); if (n === 3 && b.act !== 3) b.cx = clamp(b.cx, ...MIDDLE);
  if (b.morph && n === 2) b.cx = clamp(clamp(b.cx, b.x - 100, b.x + 100), ...MIDDLE);
  b.act = n; b.gaps = []; b.crack = null; b.x = b.cx; b.side = b.morph?.side ? -b.morph.side : p.x > b.cx ? -1 : 1; b.turn = 0; b.up = 0; b.first = true; waves = []; rocks = []; for (const m of mobs) if (Math.abs(m.x - b.cx) < 700) m.mode = 'flee';
  stowed ||= hoops; hoops = stowed.filter(h => ![h.lo, h.hi].some(o => Math.abs(o.x - b.cx) < 520));
  if (n === 3) { const h = {i: 90, boss: true, shut: false, full: 0}; for (const [k, d] of [['lo', -1], ['hi', 1]]) h[k] = {x: b.cx + d * ARENA3.end, y: GROUND_Y - HOOP.height, how: 'ground', wave: 0, at: 0, pair: h}; h.lo.twin = h.hi; h.hi.twin = h.lo; hoops.push(h); }
  bossDoes('enter', b.morph ? TUNE.boss.morph[n - 1] : TUNE.boss.enter[n - 1]); if (!b.morph && !calm) shake = 8;
}

/* ---------- through the great hoops ---------- */
const half = () => boss.act === 2 ? ARENA2.hoop : ARENA3.end;
// The side (1 or -1) on which something leaves the arena with its next step, or 0.
const leavesBy = (x, vx, dt) => { const d = Math.sign(vx), at = boss.cx + d * half(); return d && (at - x) * d >= 0 && (at - x - vx * dt) * d < 0 ? d : 0; };
function splash(y) { const b = boss; b.wave = {t: 0.7, y}; for (const d of [-1, 1]) burst(b.cx + d * half(), y, ['#e9ffff', '#7fe6ee', '#fff'], 9, 110); sfx.hoop(); }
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
// Where its bones are, from the middle of the arena. The tables know it with its head on the right.
function bonesNow() {
  const b = boss, l = bonesOf('act' + b.act, b.mode + (b.up ? 'Up' : ''), b.t, b.len), at = []; for (let i = 2; i < l.length; i += 2) at.push([l[i] * b.side, l[i + 1]]); return {head: [l[0] * b.side, l[1]], at};
}
// The gaps in its scales: b.gaps, {x, y, t}: where from the middle of the ring, how high above the road, seconds left.
const ringX = () => { const b = boss; return b.cx - b.side * ARENA3.ring * (1 - 2 * (b.mode === 'roll' ? rolled(1 - b.t / b.len) : 0)); };
const bareAt = (x, up = GROUND_Y - p.y + 18) => (boss.gaps || []).some(g => Math.hypot(ringX() + g.x - x, g.y - up) < SCALES.body);
function breakScales(a, x, y) { // x, y: the bone it hit. true if there was something to break
  const b = boss, at = {x: x - ringX(), y: GROUND_Y - y, t: SCALES.back}; if (b.act !== 3 || (b.gaps ||= []).some(g => Math.hypot(g.x - at.x, g.y - at.y) < 24)) return false;
  b.gaps.push(at); if (b.gaps.length > 8) b.gaps.shift(); b.crack = {n: (b.crack?.n || 0) + 1, x: a.x};
  burst(a.x, a.y, ['#ff5a4a', '#b3122a', '#ffb52e', '#fff'], 16, 170); hit(0.05, 3); return true;
}
function arrowMeetsAct(a) {
  const b = boss; if (b.mode === 'fallen' || b.mode === 'enter') return false; const e = actEye(), rests = RESTS.includes(b.mode);
  const bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx = -Math.sign(a.vx) * 70; a.vy = -90; };
  if (rests && Math.hypot(a.x - e.x, a.y - e.y) < HEAD) { const open = eyeOpen(), power = b.act === 3 || a.great ? 1 : 0.5; bounce(); if (open) hitCore(power); else { sfx.block(); burst(a.x, a.y, ['#ffd98a', '#fff'], 6, 80); } return true; }
  if (a.great || a.age < 0.03) return false; if (Math.abs(a.x - b.cx) > 420) return false; const s = bonesNow(), x = a.x - b.cx; if (eyeOpen() && Math.hypot(x - s.head[0], a.y - s.head[1]) < 60) return false; // near the open eye nothing is in the way
  const d = q => Math.hypot(x - q[0], a.y - q[1]), bone = s.at.reduce((n, q) => d(q) < d(n) ? q : n, [1e9, 0]), body = d(bone) < EATER.bone; if (!body && d(s.head) >= EATER.skull + 6) return false;
  if (!body || !breakScales(a, b.cx + bone[0], bone[1])) { sfx.block(); burst(a.x, a.y, ['#e9ffff', '#7fe6ee', '#e8cfa0'], 6, 70); } bounce(); return true; // water and bone: it glances off and falls at her feet
}

/* ---------- its attacks ---------- */
const reach2 = x => clamp(x, boss.cx - (boss.act === 2 ? 185 : 315), boss.cx + (boss.act === 2 ? 185 : 315));
function lashAct(up) {
  const b = boss; b.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7;
  if (b.act === 2) { const x = b.cx - b.side * 178, d = b.side; waves.push({x, from: x, d, laps: 1, own: true}); burst(x, 306, ['#7fe6ee', '#d99a62', '#fff'], 18, 170); } // runs through the hoop and comes back once
  else { const c = b.cx - b.side * ARENA3.ring, d = p.x < c ? -1 : 1, x = c + d * 20; waves.push({x, from: x, d, up, own: true}); burst(x, up ? twinY(306) : 306, ['#ffb52e', '#d99a62', '#fff'], 18, 170); } // first below, then overhead
}
function spitAct() {
  const b = boss, e = actEye(), g = TUNE.boss.rockGravity, n = b.act === 2 ? 4 : 5; for (let i = 0; i < n; i++) {
    const goal = reach2(p.x + (i - (n - 1) / 2) * 66 + p.vx * 0.25), t = 1 + i * 0.13;
    if (b.act === 2) { const at = b.cx - b.side * ARENA2.hoop, fly = 0.34 + i * 0.05; rocks.push({x: e.x - b.side * 40, y: e.y + 16, goal, vx: (at - e.x + b.side * 40) / fly, vy: -0.5 * g * fly, land: t}); } // into the other hoop, and out of its own
    else { const up = i % 2 > 0, x = e.x, y = e.y + 24; rocks.push({x, y, goal, up, own: up, unseen: up, vx: (goal - x) / t, vy: (300 - y - 0.5 * g * t * t) / t}); } }
}
const rimsAt = k => { const b = boss, c = b.cx - b.side * ARENA3.ring * (1 - 2 * k); return [c - ARENA3.rim, c + ARENA3.rim]; }; // the two places where the rolling ring cuts the road
const rolled = k => clamp(k, 0, 1);
function stepAct(dt) {
  const T = TUNE.boss, b = boss, i = b.act - 2, k = 1 - b.t / b.len; if (b.wave && (b.wave.t -= dt) <= 0) b.wave = null;
  if (b.gaps?.length) { for (const g of b.gaps) g.t = Math.max(/^roll/.test(b.mode) ? 0.2 : 0, g.t - dt); b.gaps = b.gaps.filter(g => g.t > 0); }
  // She, the waves and the stones go through the hoops
  if (b.mode !== 'enter' || k > 0.75) { const d = Math.sign(p.vx), lim = b.cx + d * half(); if (d && (p.x - lim) * d >= -3 && (p.x - lim) * d < 24) { p.x = b.cx - d * (half() - 5); splash(p.y - 20); p.safe = Math.max(p.safe, 0.25); } }
  for (const w of waves) if (w.laps && leavesBy(w.x, w.d * T.waveSpeed, dt)) { w.laps--; w.x = w.from = b.cx - w.d * ARENA2.hoop; splash(296); }
  for (const r of rocks) if (r.land && Math.abs(r.x - b.cx) > ARENA2.hoop - 6) { r.x = b.cx + b.side * (ARENA2.hoop - 4); r.y = 160; r.vx = (r.goal - r.x) / r.land; r.vy = (300 - r.y - 0.5 * T.rockGravity * r.land ** 2) / r.land; r.land = 0; splash(160); }
  for (const a of arrows) if (a.mode === 'stuck' && Math.abs(a.x - b.cx) > half() && a.age > 1.2 && !a.ghost) comeBack(a); // nobody has to leave the arena for an arrow
  const next = () => bossDoes('idle', T.gap[i + 1]);
  if (b.mode === 'enter') { if (!b.morph && Math.random() < 0.5) burst(b.cx + (Math.random() - 0.5) * 2 * half(), b.act === 3 && Math.random() < 0.5 ? twinY(306) : 306, b.act === 2 ? ['#d99a62', '#7fe6ee', '#fff'] : ['#d99a62', '#8a4a5a', '#ffb52e'], 4, 130); const h = b.act === 3 && hoops.at(-1); if (h) h.shut = k < 0.6; if (b.t <= 0) { b.morph = null; bossDoes('idle', 0.6); } }
  else if (b.mode === 'roar') { if (b.t <= 0) b.phase > b.act ? startAct(3) : next(); }
  else if (b.mode === 'idle') {
    if ((b.flinch = Math.max(0, b.flinch - dt)) > 0 && (b.stall += dt) < 0.4) b.t = Math.max(b.t, 0.2);
    if (b.t <= 0) { b.stall = 0; const n = b.turn++ % 4; b.aim = reach2(p.x); b.struck = 0; // attack, open, changes sides, open
      if (n % 2) { opens(); if (b.first) { b.first = false; b.t = b.len += 1.2; say(b.cx, b.act === 2 ? 95 : 60, b.act === 2 ? `Shoot into the hoop on the ${b.side > 0 ? 'left' : 'right'}!` : 'Shoot up at the eye, with your twin!', '#ffd766'); { const o = bits.at(-1); if (o) Object.assign(o, {life: 3.2, vy: -5}); } } } else if (n === 2) { if (b.act === 3) { bossDoes('rollWarn', T.rollWarn); if (!b.told) { b.told = true; say(b.cx, 60, 'Shoot a gap in the red scales!', '#ffd766'); const o = bits.at(-1); if (o) Object.assign(o, {life: 3.2, vy: -5}); } } else if (Math.random() < 0.7) bossDoes('leapWarn', T.leapWarn); else { b.side *= -1; bossDoes('swap', T.swap); } } // the picture wants the new side from the start
      else { const list = ['strike', 'sweep', 'spit'].filter(o => o !== b.last), kind = b.last = pick(list); b.up = b.act === 3 && kind === 'strike' && Math.random() < 0.5 ? 1 : 0; bossDoes(kind + 'Warn', T[kind + 'Warn']); } } }
  else if (b.mode === 'strikeWarn') { if (b.t > 0.28) b.aim = reach2(p.x); if (b.t <= 0) { strikes('strike'); sfx.slash(); } }
  else if (b.mode === 'strike') { if (b.t < T.strike * 0.6) bite(); if (b.t <= 0) { b.slammed = 0.3; if (!calm) shake = 6; burst(b.aim, b.up ? twinY(306) : 306, ['#d99a62', '#fff'], 16, 150); if (b.parried) { b.turn = b.turn | 1; b.turn++; opens(); } else bossDoes('back', T.back[i + 1]); } }
  else if (b.mode === 'back') { if (b.t <= 0) next(); }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) bossDoes('sweep', T.sweep); }
  else if (b.mode === 'sweep') { if (b.act === 2 ? !b.struck && b.t <= 0.2 : b.struck < 2 && b.len - b.t >= 0.15 * (b.struck + 1)) { lashAct(b.struck); b.struck++; } if (b.t <= 0) next(); }
  else if (b.mode === 'spitWarn') { if (b.t <= 0) { bossDoes('spit', T.spit); spitAct(); } }
  else if (b.mode === 'spit' || b.mode === 'open') { if (b.t <= 0) next(); }
  else if (b.mode === 'leapWarn') { if (b.t > 0.2) b.aim = reach2(p.x); if (b.t <= 0) bossDoes('leap', T.leap); } // out of one hoop, down where she stood, and into the other
  else if (b.mode === 'leap') {
    if (!b.struck && b.len - b.t >= T.slam) { b.struck = 1; b.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 9; burst(b.aim, 306, ['#7fe6ee', '#d99a62', '#fff'], 28, 210); each(() => { if (Math.abs(p.x - b.aim) < 46 && p.y > GROUND_Y - 95) hurtPlayer(b.aim); }); }
    if (b.t <= 0) { b.side *= -1; next(); } }
  else if (b.mode === 'swap') { if (b.t <= 0) next(); }
  else if (b.mode === 'rollWarn') { if (b.t <= 0) bossDoes('roll', T.roll); }
  else if (b.mode === 'roll') { // the ring rolls over the road: shoot a gap in the rim that comes, roll through it, or stand where it doesn't come
    for (const x of rimsAt(rolled(k))) { if (Math.random() < 0.4) burst(x, 308, ['#ffb52e', '#d99a62', '#8a4a5a'], 2, 120); if (k > 0.06 && k < 0.94 && !bareAt(x) && Math.abs(p.x - x) < 15 && p.y > GROUND_Y - 70 && p.dodge <= 0) hurtPlayer(x); }
    if (b.t <= 0) { b.side *= -1; b.slammed = 0.3; next(); } }
}
// A stone overhead flies like any other (its height is counted down from there); only where it breaks is shown up there.
LEVEL.rockLands = r => { if (!r.up) return false; burst(r.x, twinY(r.y), ['#c9c2cf', '#8d8798', '#5f5a6b'], 14, 130); tone(150, 60, 0.12, 'square', 0.05); return true; };
sleepUntilEye();
