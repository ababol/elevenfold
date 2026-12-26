// The ropeway over the road: an endless cable, and logs that hang from it.
// Seen from above the cable is a long loop: the front line runs over the road, the back line over the water behind it. s: how far along the loop a log is, in px. On the front line s = x - ropeA.
// By day the front line runs away from the town, at dusk it turns round and runs home.
// An arrow stays in a log and is a step that rides with it. Everybody small enough can use that step, not only Sella: pull it out in time (S).
const ROPE = {far: 4830, speed: 92, turn: 70, gap: 430, high: 190, top: 38, bottom: 154, half: 14, z: 0.75, back: -13.5, bend: 448, over: 200, hold: 45, reach: 42}; // far: the last tower, top and bottom: the log below the cable, half: its half width, over: how much higher it hangs over a wall, bend: length of the turn at each end, reach: how close you must be to pull an arrow out
let logs = [], rope = {a: 0, b: 1, dir: 1, v: 0, run: 0, told: true, len: 1, edge: 0};
const ease01 = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
// How high the cable is above the road at x, and above the water behind it.
function ropeUp(x) {
  let up = ROPE.high + ROPE.over * (1 - ease01((x - rope.edge - 40) / 190)); for (const r of RIFTS) up += 78 * (1 - ease01((Math.abs(x - r) - 46) / 150));
  return up + 34 * ease01((x - rope.b + 260) / 240) - 5 * Math.sin(Math.PI * (((x - rope.edge) % 700 + 700) % 700) / 700);
}
const ropeBack = x => Math.max(232, ROPE.high + ROPE.over * (1 - ease01((x - rope.edge - 40) / 500)));
// Where a log is: x and up in px, z in metres, front = it hangs over the road, where arrows and riders meet it.
function placeLog(l) {
  const L = rope.b - rope.a, B = ROPE.bend, s = ((l.s % rope.len) + rope.len) % rope.len, r = (ROPE.z - ROPE.back) / 2, mid = (ROPE.z + ROPE.back) / 2; l.s = s; l.front = false;
  if (s < L) { l.x = rope.a + s; l.z = ROPE.z; l.up = ropeUp(l.x); l.front = true; l.yaw = 0; }
  else if (s < L + B) { const a = Math.PI * (s - L) / B; l.x = rope.b + Math.sin(a) * r * 20; l.z = mid + Math.cos(a) * r; l.up = ropeUp(rope.b) + (ropeBack(rope.b) - ropeUp(rope.b)) * ease01((s - L) / B); l.yaw = a; }
  else if (s < 2 * L + B) { l.x = rope.b - (s - L - B); l.z = ROPE.back; l.up = ropeBack(l.x); l.yaw = Math.PI; }
  else { const a = Math.PI * (s - 2 * L - B) / B; l.x = rope.a - Math.sin(a) * r * 20; l.z = mid - Math.cos(a) * r; l.up = ropeBack(rope.a) + (ropeUp(rope.a) - ropeBack(rope.a)) * ease01((s - 2 * L - B) / B); l.yaw = Math.PI + a; }
  l.y = GROUND_Y - l.up + ROPE.top; // the flat top: who stands on it is carried along (coop/two.js reads x and y)
}
// The cable begins just inside the outermost wall. When the town grows it is hung anew, with the same log next to you.
function hangRope() {
  const e = edge(1); if (logs.length && rope.edge === e) return; for (const a of arrows || []) if (a.log && !a.log.boss) { comeBack(a); a.log = null; }
  const near = logs.filter(l => l.front).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0], x0 = near && near.x > e ? near.x : e + 330;
  rope.edge = e; rope.b = ROPE.far; rope.a = Math.min(e - 150, rope.b - 900); rope.len = 2 * (rope.b - rope.a) + 2 * ROPE.bend; const n = Math.round(rope.len / ROPE.gap), old = logs;
  logs = [...Array(n)].map((_, i) => ({id: i, s: x0 - rope.a + i * rope.len / n, swing: 0, spin: 0, turn: noise(i, 5) * 6.28, x: 0, up: 0, z: 0, front: false, was: null})); for (const l of logs) placeLog(l); rope.fresh = (rope.fresh || 0) + 1;
}
function resetRope() { logs = []; rope.dir = 1; rope.v = ROPE.speed; rope.told = true; rope.run = 0; hangRope(); }
const inWood = a => a.mode === 'planted' && !a.gone, planted = l => arrows.filter(a => inWood(a) && a.log === l);
function stepRope(dt) {
  hangRope(); const home = clock.part !== 'day', dir = home ? -1 : 1;
  if (dir !== rope.dir) { rope.dir = dir; if (Math.abs(p.x - rope.edge) < 900 || p.on?.log) say(p.x, p.y - 62, home ? 'The logs turn back to the town' : 'The logs run out again', '#ffd9a0'); (sfx.cable || sfx.swish)(); }
  const v = toward(rope.v, dir * ROPE.speed, ROPE.turn * dt); rope.jerk = dt ? (v - rope.v) / dt : 0; rope.v = v; rope.run += v * dt;
  for (const l of logs) {
    const x = l.x, up = l.up, f = l.front; l.s += v * dt; placeLog(l); l.spin += (-l.swing * 26 - l.spin * 2.6 - rope.jerk * 0.0016) * dt; l.swing += l.spin * dt;
    if (!f || heroes().every(q => Math.abs(l.x - q.x) > 1600) && !arrows.some(a => a.log === l)) continue; const dx = l.x - x, dy = up - l.up;
    if (!l.front) { for (const a of planted(l)) { a.log = null; comeBack(a); } continue; }
    for (const a of arrows) if (a.log === l && a.mode === 'planted') { a.x += dx; a.y += dy; }
    if (p.on?.log === l && p.ground) { p.x += dx; p.y += dy; }
  }
}
// Steps for Sella: the arrows in a log, and its flat top.
function logSteps(x, wide = 220) {
  const list = []; for (const l of logs) if (l.front && Math.abs(l.x - x) < wide) list.push({x: l.x - ROPE.half, y: l.y, w: ROPE.half * 2, log: l, crown: true});
  for (const a of arrows) if (a.mode === 'planted' && a.log && !a.log.boss && Math.abs(a.x - x) < wide) list.push({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, log: a.log, arrow: a}); return list;
}
function plant(a, log, hold) { a.mode = 'planted'; a.log = log; a.age = 0; a.hold = a.ghost ? Math.min(6, hold) : hold; a.fist = false; if (Math.abs(a.a) > 0.6 && Math.abs(a.a) < 2.54) a.a = Math.sign(a.vx) > 0 ? clamp(a.a, -0.6, 0.6) : Math.PI - clamp(Math.atan2(a.vy, -a.vx), -0.6, 0.6); burst(a.x, a.y, ['#e9c48a', '#8a5a2c'], 5, 50); if (near(a.x)) (sfx.plant || sfx.block)(); }
// No arrow passes through wood. x: middle of the log, half: half its width, low and high: its ends above the road. True when the arrow was stopped: by then it is a step in the log's side, or it fell off the flat top or bottom.
// Shot from right beside a log an arrow is born inside it: then it sticks in the side you stand on, unless you aim away from the log.
function hitWood(a, log, x, half, low, high, hold) {
  const up = GROUND_Y - a.y; if (Math.abs(a.x - x) >= half || up <= low || up >= high) return false;
  const born = a.age < 0.03 && !a.ghost && Math.abs(a.x - p.x) < 24, steep = Math.abs(a.vy) > Math.abs(a.vx) * 1.7, out = born && Math.sign(a.x - x) === Math.sign(a.vx) && Math.sign(p.x - x) === Math.sign(a.vx); if (out && !steep || a.clear === log) { a.clear = log; return false; }
  if (steep && !born) { // straight up or down: against the flat ends it falls back, from the side it sticks like any other
    const end = a.vy > 0 ? high - up : up - low; if (end < 12) { burst(a.x, a.y, ['#e9c48a', '#8a5a2c'], 5, 50); if (near(a.x)) sfx.block(); if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx = (a.x < x ? -1 : 1) * 90; a.vy = a.vy > 0 ? -120 : 0; a.y += a.y > GROUND_Y - low - 12 && a.vy === 0 ? 4 : -4; } return true; }
  }
  const side = born || steep ? Math.sign(a.x - x) || -p.face : -Math.sign(a.vx); if (Math.sign(a.vx) === side || Math.abs(a.vx) < 1) { a.vx = -side * Math.max(1, Math.abs(a.vx)); a.a = Math.atan2(a.vy, a.vx); }
  a.x = x + side * (half - 5); plant(a, log, hold); return true;
}
function arrowMeetsLog(a) {
  for (const l of logs) if (l.front && hitWood(a, l, l.x, ROPE.half, l.up - ROPE.bottom, l.up - ROPE.top, ROPE.hold)) { if (a.mode === 'planted') l.spin += Math.sign(a.vx) * 0.35; return true; }
  return false;
}
// S next to an arrow in the wood pulls it out, but never the one you stand on.
function pullArrow() {
  if (!(p.catching > 0) || p.pulled) { if (p.catching <= 0) p.pulled = false; return; }
  const a = arrows.filter(a => a.mode === 'planted' && a !== p.on?.arrow && Math.abs(a.x - Math.cos(a.a) * 9 - p.x) < ROPE.reach && a.y > p.y - 88 && a.y < p.y + 64).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y + 20) - Math.hypot(b.x - p.x, b.y - p.y + 20))[0]; if (!a) return;
  p.pulled = true; p.catching = 0; if (a.ghost) a.gone = true; else { a.log = null; comeBack(a); } burst(a.x, a.y, ['#fff', '#e9c48a'], 7, 80); (sfx.pull || sfx.pick)();
}

/* ---------- monsters that ride too ---------- */
// m.board: it has seen a step and crouches; m.hopTo: it is in the air; m.ride: it sits on the arrow. True while one of these is on.
const RIDE = {low: 24, high: 96, see: 130, crouch: 0.6, air: 0.44};
const stepFree = a => inWood(a) && a.log?.front && !mobs.some(m => m.ride === a || m.hopTo === a || m.board === a);
function rideLog(m, dt) {
  const perch = a => a.x - Math.cos(a.a) * 9, off = () => { m.ride = m.hopTo = m.board = null; m.mode = 'rest'; m.t = 0.35; m.ground = false; };
  if (m.ride) {
    const a = m.ride, w = town.walls.find(w => w.x === rope.edge); if (!inWood(a) || !a.log?.front || m.mode === 'stun') { off(); return false; }
    m.x = perch(a); m.y = a.y - 2; m.vx = m.vy = 0; m.ground = true; m.face = rope.v < 0 ? -1 : 1; m.awake = true; const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < 46) { m.face = Math.sign(p.x - m.x) || m.face; if ((m.bite = (m.bite ?? 0.55) - dt) <= 0) { m.bite = 1; m.struck = false; strike(m, 44, 40); if (!m.ride) return false; } m.mode = m.bite < 0.4 ? 'warn' : 'rest'; } else { m.mode = 'rest'; m.bite = 0.55; }
    if (m.x < rope.edge - 46 || rope.v > 20 && !(d < 300)) { m.vx = rope.v; m.vy = -120; off(); m.over = !!w; } return true;
  }
  if (m.hopTo) { const a = m.hopTo; m.air -= dt; m.vy += TUNE.gravity * dt; const goal = inWood(a) ? perch(a) : m.x; m.vx = clamp((goal - m.x) / Math.max(0.05, m.air), -260, 260); m.x += m.vx * dt; m.y = Math.min(GROUND_Y, m.y + m.vy * dt);
    if (m.air <= 0) { if (inWood(a) && a.log?.front) { m.ride = a; m.hopTo = null; a.log.spin += 0.3; } else off(); } return true; }
  if (m.board) { const a = m.board; m.wait2 -= dt; m.vx = 0; m.mode = 'warn'; m.crouch = true; m.face = Math.sign(perch(a) - m.x) || m.face; if (!(inWood(a) && a.log?.front) || Math.abs(perch(a) - m.x) > RIDE.see + 40) { m.crouch = false; off(); return true; }
    if (m.wait2 <= 0) { m.crouch = false; m.board = null; m.hopTo = a; m.air = RIDE.air; m.mode = 'act'; m.struck = true; const rise = m.y - (a.y - 2) + 4; m.vy = -(rise + 0.5 * TUNE.gravity * RIDE.air ** 2) / RIDE.air; if (near(m.x)) sfx.jump?.(); } return true; }
  if (m.mode !== 'walk' || !m.ground || m.y < GROUND_Y - 4 || !(m.wave || m.raid || p.on?.log) || m.x < rope.edge + 30) return false;
  const rider = p.on?.log, a = arrows.find(a => a.log && !a.log.boss && (rope.v < 0 || a.log === rider) && GROUND_Y - a.y > RIDE.low && GROUND_Y - a.y < RIDE.high && Math.abs(perch(a) - m.x) < RIDE.see && m.shunned !== a && stepFree(a)); if (!a) return false;
  if (Math.random() < 0.15) { m.shunned = a; return false; } m.board = a; m.wait2 = RIDE.crouch; return true;
}

/* ---------- what the shared rules ask ---------- */
Object.assign(LEVEL, {reset: resetRope, step: stepRope, player: pullArrow, lands: arrowMeetsLog,
  arrow: a => inWood(a) && !!a.log && !!p.on?.log && !(a.age > a.hold)}); // while she stands on a log or on an arrow in it, the arrows in the wood are steps and not picked up
function devRiders() { // the developer menu: arrows wait in the logs, and the cable already runs home
  rope.dir = -1; rope.v = -ROPE.speed; for (const l of logs) if (l.front && l.x > 700 && l.x < 2600) { const y = GROUND_Y - l.up + 118; arrows.push({x: l.x - 9, y, vx: 300, vy: 0, a: 0, age: 0, mode: 'planted', log: l, hold: 90, struck: new Set(), ghost: true}); }
}
