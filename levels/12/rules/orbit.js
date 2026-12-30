// Level 12, Night Meridian: the rings of light and the first form of the dragon. Its places, monsters and numbers are in level.js.
// THE RULE OF THE FLOOR: over every star bowl in the road stands a ring of light. An arrow that meets the ring along its line keeps flying round in it, and hits everything that crosses the ring,
// from behind a shield too. After one full round it shines and hits twice as hard. Leave it there as a guard, or take it back with S. A ring holds two arrows; the next ones fly on.
// Its second blow breaks it out of the ring: it lands on the road and can be picked up again (Arnaud, 2026-12-30: "after hitting ennemy twice arrow should be out of circle/break").
for (const k of ['ring', 'shine', 'snap', 'call', 'roar']) sfx[k] = () => {}; // what they sound like: orbit-sounds.js
const RING = {r: 48, bossR: 64, foot: 292, speed: 430, most: 2, hits: 2, lasts: 45, bossLasts: 6, again: 0.5, reach: 6}; // foot: height of the lowest point, where a straight shot flies. hits: so many blows and the arrow breaks out
LEVEL.rings = [...LINES.map(x => ({x: x + (Math.abs(x + 118 - CAMP) < 130 ? 62 : 118)})), ...[1480, 2250, 3080, 3400, 4380].map(x => ({x})), ...[5110, 5380, 5650].map(x => ({x, boss: true}))];
let rings = [];
const ringR = g => g.boss ? RING.bossR : RING.r, ringY = g => RING.foot - ringR(g), BOWLS = LEVEL.rings.filter(g => g.boss).map(g => g.x);

/* ---------- monsters (MOBS in level.js) ---------- */
LEVEL.shielded = (m, vx, vy) => {
  if (['warn', 'act', 'stun'].includes(m.mode)) return false;
  if (m.kind === 'rat') { if (m.bare > 0 || vx * m.face >= 0 || Math.abs(vy) > Math.abs(vx) * 0.9) return false; m.bare = 1.3; return true; }
  if (m.kind === 'mantis') return vx * m.face < 0 && Math.abs(vy) < Math.abs(vx) * 0.5;
  if (m.kind === 'sail') return m.bare > 0 ? false : (m.bare = 1.1, vx * m.face < 0 || vy < -Math.abs(vx) * 0.5) || (m.bare = 0, false);
  return false;
};
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; m.bare = Math.max(0, (m.bare || 0) - dt);
  if (T.does !== 'dive' || m.mode !== 'act') return false; // the midge folds its wings, drops on its prey, and climbs back
  if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
  const down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 360 : 190;
  m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) strike(m, 22, 30);
  const w = wallBefore(m.x), line = w ? w.x : 0; if (w && m.x < line + 14 + T.hw) m.x = line + 14 + T.hw;
  if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; m.goal = null; } return true;
};

/* ---------- the walls: narrow flat tops (sizes in view/gates.js) ---------- */
{ const land0 = buildLand, seat0 = seatAt;
  buildLand = () => { land0(); for (const l of land) if (l.wall) { l.x += 34 - LEVEL.wallHalf; l.w = 2 * LEVEL.wallHalf; } };
  seatAt = u => { seat0(u); const t = u.tower, n = seatsOf(t); if (onWall(t)) u.post = t.x + ((n - 1) / 2 - u.seat) * Math.min(15, 34 / n); }; }

/* ---------- the rings of light ---------- */
LEVEL.reset = () => { rings = LEVEL.rings.map(g => ({...g, shut: false, glow: 0, lit: 0, call: 0, on: [], cracks: []})); };
LEVEL.step = dt => {
  const wall = edge(1); for (const g of rings) {
    g.shut = !g.boss && g.x < wall || boss?.phase > 1; g.on = arrows.filter(a => a.mode === 'orbit' && a.ring === g); g.glow = toward(g.glow, g.shut ? 0 : 1, dt * 1.5); // inside the town the bowls are covered; and they sink away when the dragon becomes the lion: they are only of use against the glass dragon (Arnaud, 2026-12-26: "I don't understand phase 2 the red portal? What does they do?")
    g.lit = toward(g.lit, g.on.length ? 1 : 0, dt * 4); g.call = Math.max(0, g.call - dt); g.flash = Math.max(0, (g.flash || 0) - dt * 3);
    for (const c of g.cracks) c.t += dt; g.cracks = g.cracks.filter(c => c.t < BREAK.heals);
  }
};
// An arrow in free flight: does it meet a ring along its line? The aim is kind: a straight shot along the road always does.
LEVEL.fly = (a, dt) => {
  if (a.ghost || a.free || a.age < 0.012) return false;
  for (const g of rings) {
    if (g.shut || g.boss && boss.mode === 'cold' || g.on.length >= RING.most || Math.abs(a.x - g.x) > ringR(g) + 12) continue; const r = ringR(g), dx = a.x - g.x, dy = a.y - ringY(g), d = Math.hypot(dx, dy) || 1, v = Math.hypot(a.vx, a.vy), along = (-dy * a.vx + dx * a.vy) / d / v; // +1: clockwise on the screen
    if (!(Math.abs(d - r) < RING.reach + (dy > r * 0.8 ? 7 : 0) && Math.abs(along) > (dy > r * 0.8 ? 0.9 : 0.8))) continue;
    Object.assign(a, {mode: 'orbit', ring: g, turn: Math.sign(along), at: Math.atan2(dy, dx), far: d, round: 0, left: RING.hits, age: 0, seen: new Map()}); g.on.push(a); g.flash = 1; burst(a.x, a.y, ['#e1faff', '#7ee7ff', '#fff'], 7, 80); if (near(a.x)) sfx.ring(); return true;
  }
  return false;
};
// One tick of an arrow in a ring.
LEVEL.arrow = (a, dt) => {
  if (a.mode === 'break' || a.bite !== undefined) return breakAway(a, dt);
  if (a.mode !== 'orbit') return false; a.out = 0; circle(a, dt); return true; // it is on guard there, so it isn't lost and doesn't fly back
};
function circle(a, dt) {
  const g = a.ring, r = ringR(g), was = a.round; a.at += a.turn * RING.speed / r * dt; a.round += RING.speed / r * dt / 6.2832; a.far += (r - a.far) * Math.min(1, dt * 12);
  a.x = g.x + Math.cos(a.at) * a.far; a.y = ringY(g) + Math.sin(a.at) * a.far; a.a = a.at + a.turn * Math.PI / 2; a.vx = Math.cos(a.a) * RING.speed; a.vy = Math.sin(a.a) * RING.speed;
  if (was < 1 && a.round >= 1) { g.flash = 1; if (near(a.x)) sfx.shine(); }
  if (p.catching > 0 && mine(a) && Math.hypot(a.x - p.x, a.y - p.y + 19) < TUNE.catchReach + K.catchReach + 6) { a.gone = true; p.arrows++; p.catching = 0; stats.caught++; sfx.caught(); burst(a.x, a.y, ['#e1faff', '#ffd766'], 10, 90); return; }
  const n = K.dmg * (a.round >= 1 ? 2 : 1);
  for (const m of [...mobs]) if (!m.dead && touches(m, a.x, a.y, 4) && now - (a.seen.get(m) ?? -9) > RING.again) { a.seen.set(m, now); damage(m, n, a.x - a.vx, true); burst(a.x, a.y, ['#e1faff', '#7ee7ff'], 6, 110); g.flash = 0.7; if (--a.left <= 0) return breakOut(a); }
  if (boss.phase === 1 && boss.mode !== 'roam' && boss.mode !== 'roar' && boss.mode !== 'fallen' && Math.hypot(a.x - boss.x, a.y - boss.y) < COMET.eye) { if (boss.shut <= 0) { a.gone = true; hitCore(a); return; } if (boss.taken >= TUNE.boss.perPass) { a.gone = true; sfx.block(); burst(a.x, a.y, ['#fff'], 6, 80); return; } } // just after the first hit the next arrow flies on, it is not lost
  if (g.shut || a.age > (g.boss ? RING.bossLasts : RING.lasts)) { a.mode = 'loose'; a.vx *= 0.15; a.vy = -60; a.free = true; }
}

// Its last blow: the arrow jams in the ring, the ring cracks open there, and the arrow is thrown out and lands on the road. a.mode 'break' while it does so, a.age = seconds since the blow. The ring keeps the wound a little longer: g.cracks = [{at: where on the ring, turn, t: seconds}].
const BREAK = {jams: 0.10, takes: 0.55, joins: 0.74, heals: 0.84, arm: 10};
function breakOut(a) {
  const g = a.ring, r = ringR(g);
  a.mode = 'break'; a.age = 0; a.free = true; a.ground = false;
  a.vx = a.vy = 0;
  // The model pivots at the point. Throw its centre instead, then put the point back.
  a.bite = a.at + a.turn * Math.PI / 2;
  a.startX = a.x - BREAK.arm * Math.cos(a.bite);
  a.startY = a.y - BREAK.arm * Math.sin(a.bite);
  // Favour town on a tie. Give the shaft room on the right, since it rests pointing right.
  const side = a.startX - g.x > .15 * r ? 1 : -1;
  const reach = r + (side > 0 ? 46 : 2 + 17 * Math.max(0, -Math.cos(a.at)));
  a.drift = side * 24;
  a.kick = g.x + side * reach - BREAK.arm - a.startX - a.drift * (BREAK.takes - BREAK.jams);
  // Skim the foot before climbing. Higher up, lift immediately.
  a.skim = clamp((Math.sin(a.at) - 0.55) * 2.5, 0, 1);
  const high = clamp((235 - a.startY) / 37, 0, 1);
  a.lift = 274 - 238 * high;
  a.descent = Math.max(0, 240 - a.startY);
  const drop = standAt(g.x + side * (reach + 4)) - 2 - a.startY - a.descent;
  const fallTime = Math.max(0, (drop - 5) / 300);
  // Arrive just nose down, leaving the last part of the roll to loose arrows.
  const end = 0.65 - 9 * fallTime;
  a.spin = end + Math.round((a.bite + 7.5 - end) / (2 * Math.PI)) * 2 * Math.PI - a.bite;
  if (g.cracks.length === 2) g.cracks.shift();
  g.cracks.push({at: a.at, turn: a.turn, t: 0});
  if (near(a.x)) sfx.snap();
}
// Shared with the short wake, which samples the same arc a little earlier.
function breakX(a, t) {
  const u = t / (BREAK.takes - BREAK.jams), v = 1 - u;
  return a.startX + a.drift * t + a.kick * (1 - v ** 5) + a.skim * Math.sign(a.drift) * 55 * u * v * v;
}
function breakY(a, t) {
  const u = t / (BREAK.takes - BREAK.jams), v = 1 - u;
  // A low exit vaults over the lip of the bowl after the sideways kick.
  const vault = a.skim * 620 * u ** 3 * v * v;
  return a.startY + a.descent * u * u - a.lift * t * v * (1 - a.skim * v ** 4) - vault;
}
function breakAway(a, dt) {
  // Keep the shared fall, pickup and recall. Account for the 2 px inset that
  // core applies on landing, including on the last tick over a sloped road.
  if (a.mode === 'loose') {
    const next = a.y + Math.min(300, a.vy + 700 * dt) * dt;
    if (dt > 0 && next >= standAt(a.x + a.vx * dt) - 2) a.y += 2;
    return false;
  }
  if (a.mode === 'stuck') {
    const left = Math.max(0, 1 - a.age / .15);
    a.a = .12 + .29 * left * left * Math.sin(92 * a.age);
    if (!left) a.bite = undefined;
    return false;
  }
  if (a.mode !== 'break') return false;
  a.out = 0;
  const t = Math.min(a.age, BREAK.takes) - BREAK.jams;
  if (t <= 0) {
    a.a = a.bite + a.turn * 0.19 * Math.sin(4 * Math.PI * a.age / BREAK.jams) * (1 - a.age / BREAK.jams);
    return true;
  }
  const span = BREAK.takes - BREAK.jams, u = Math.min(1, t / span), v = 1 - u;
  const roll = 9 * t + (a.spin - 9 * span) * (1 - v * v);
  // When the point faces back into the opening, clear the lip before turning it up.
  a.a = a.bite + roll * (a.turn > 0 ? 1 - v ** 5 : 1);
  a.x = breakX(a, t) + BREAK.arm * Math.cos(a.a);
  a.y = Math.min(standAt(a.x) - 2, breakY(a, t) + BREAK.arm * Math.sin(a.a));
  if (a.age >= BREAK.takes) {
    a.vx = a.drift; a.vy = Math.min(300, a.lift + 2 * a.descent / span);
    a.drop = 1; // pass through the light stairs on the way to the road
    a.mode = 'loose'; a.age = 0;
  }
  return true;
}
/* ---------- The Long Comet ---------- */
// A glass dragon without wings. It flies on a line (b.way) and its body follows the head's track (b.track, newest first). Glass throws every arrow back; only an arrow that circles in a ring, and meets the amber eye while the head crosses that ring, hurts it.
// boss.x, boss.y: the head. The ring it is about to fly through lights up in amber first (ring.call).
const GOLEM = {top: 30, half: 34, coreX: 0};
const COMET = {eye: 25, body: 380, mid: BOWLS[1], y: 118, lair: 168, perch: 115}; // lair is the original entry to flight. The sleeping loop sits above the rings.
// The sleeping head hangs in front of the coil. The camera-side brow is
// 45 cm above the resting head reference and 1.15 m in front of the head axis.
LEVEL.wakeWide = 248;
LEVEL.wakeAt = () => ({x: boss.x + 1, y: boss.y - 9, z: 1.65});
function calmBoss(x = COMET.mid) {
  boss = {x, y: COMET.lair, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 0, turn: 0, shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, taken: 0, vx: -60, vy: 0, home: x, sweep: 0, track: [], way: null, ring: null, jaw: 0};
  for (let i = 0; i < 90; i++) { const a = i * 0.075; boss.track.push({x: x + Math.sin(a) * 210, y: COMET.lair + Math.sin(a * 2) * 34}); }
  boss.x = boss.track[0].x; waves = []; rocks = []; flames = []; gate = null; for (const g of rings) g.call = 0;
}
// A duel: it calls no monsters, and those that are left near it run away as it wakes (Arnaud, 2026-12-28: "no need to spawn small monster its a bit confusing").
function duel() { for (const m of mobs) if (m.mode !== 'flee' && Math.abs(m.x - p.x) < 1300) { m.mode = 'flee'; m.t = 0; burst(m.x, middle(m), ['#fff', '#ffcb71'], 14, 110); } }
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return; boss.mode = 'roar'; boss.t = 2.6;
  boss.perchY = boss.y; boss.entryY = COMET.lair + 7 * Math.sin(boss.sweep * .7);
  sfx.roar(); if (!calm) shake = 6;
}
function footholds() { return []; }
function arrowMeetsBoss(a) {
  const b = boss; if (b.mode === 'roar' || b.mode === 'fallen' || a.age < 0.03 || Math.abs(a.x - b.x) > 460) return false;
  const s = b.skin, h = s?.[0] || b; let hit = Math.hypot(a.x - h.x, a.y - h.y) < 24; // b.skin: where the picture shows the body, so nothing unseen stops an arrow
  for (let i = s ? 1 : 6, l = s || b.track, d = s ? 1 : 5; !hit && i < l.length; i += d) hit = Math.hypot(a.x - l[i].x, a.y - l[i].y) < 11; if (!hit) return false;
  sfx.block(); burst(a.x, a.y, ['#e1faff', '#ff9ec4', '#fff'], 6, 90); if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx *= -0.2; a.vy = -90; a.free = true; wakeBoss(); return true;
}
// A smooth line through points, walked at the speed of each stretch: [[x, y, speed], ...]. It starts where the head is, in the direction it flies.
function setWay(points) {
  const b = boss, to = points[0], far = Math.hypot(to[0] - b.x, to[1] - b.y) || 1, v = Math.hypot(b.vx, b.vy) || 1; // it is long: to turn back it flies a bow, over or under
  if ((b.vx * (to[0] - b.x) + b.vy * (to[1] - b.y)) / v / far < -0.15) { const s = b.y > 115 ? -1 : 1, d = Math.sign(b.vx) || b.face, sp = Math.max(to[2], 200); points = [[b.x + d * 48, b.y + s * 30, sp], [b.x + d * 34, b.y + s * 78, sp], ...points]; }
  const P = [[b.x - b.vx * 0.3, b.y - b.vy * 0.3, 0], [b.x, b.y, 0], ...points], out = [], last = P.at(-1), prev = P.at(-2); P.push([last[0] * 2 - prev[0], last[1] * 2 - prev[1], 0]);
  for (let i = 1; i < P.length - 2; i++) { const [a, c, d, e] = [P[i - 1], P[i], P[i + 1], P[i + 2]], n = Math.max(4, Math.ceil(Math.hypot(d[0] - c[0], d[1] - c[1]) / 9)); for (let k = 1; k <= n; k++) { const t = k / n, q = j => 0.5 * (2 * c[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * c[j] + 4 * d[j] - e[j]) * t * t + (3 * c[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); out.push({x: q(0), y: q(1), v: d[2], i: i - 1}); } }
  b.way = out;
}
// Moves the head along its line; the speed changes softly. True when it has arrived.
function flyOn(dt) {
  const b = boss; if (!b.way?.length) return true; b.reel = Math.max(0, (b.reel || 0) - dt); b.v = b.reel > 0 && b.mode === 'cross' ? toward(b.v, b.way[0].v * 0.07, 2200 * dt) : toward(b.v || 60, b.way[0].v, 900 * dt); let go = b.v * dt;
  while (go > 0 && b.way.length) { const w = b.way[0], d = Math.hypot(w.x - b.x, w.y - b.y); b.at = w.i; if (d <= go) { b.x = w.x; b.y = w.y; b.way.shift(); go -= d; } else { b.vx = (w.x - b.x) / d * b.v; b.vy = (w.y - b.y) / d * b.v; b.x += b.vx * dt * go / (b.v * dt); b.y += b.vy * dt * go / (b.v * dt); go = 0; } }
  return !b.way.length;
}
function trail() { const b = boss, t = b.track[0]; if (!t || Math.hypot(b.x - t.x, b.y - t.y) > 4) { b.track.unshift({x: b.x, y: b.y}); if (b.track.length > 130) b.track.pop(); for (let i = 5, q = b.track; i < q.length - 5; i++) { q[i].x += ((q[i - 5].x + q[i + 5].x) / 2 - q[i].x) * 0.10; q[i].y += ((q[i - 5].y + q[i + 5].y) / 2 - q[i].y) * 0.10; } } // the body straightens tight bends
  if (Math.abs(b.vx) > 30) b.face = Math.sign(b.vx); }
const inland = x => other.far ? x : clamp(x, BOWLS[0] - 230, WORLD.max - 60);
// A hit in its first form. The other two: turn.js.
function hitCore() {
  const T = TUNE.boss, b = boss; b.hits++; b.taken++; b.flash = 0.4; b.shut = 0.14; b.reel = b.taken < T.perPass ? T.reel : 0; window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(b.x, b.y, ['#ffcb71', '#fff', '#ffe9b0'], 34, 220); shatter(b.x, b.y, 18);
  if (b.taken >= T.perPass) b.shut = 9; if (b.hits < LEVEL.hits[0]) return; b.hits = 0; waves = []; rocks = []; shots = shots.filter(s => s.ally);
  newForm(2);
}
// The way out: seventeen steps that rise beside the bridge and carry you up to the crescent. Solid from below: whoever walks into them walks up.
const CLIMB = {wide: 121, high: 94}; // Astra's stair: 6.05 m long, 4.7 m high
const climbY = x => floorAt(gate.foot) - CLIMB.high * clamp((x - gate.foot) / CLIMB.wide, 0, 1); LEVEL.climb = x => x < gate.foot ? floorAt(x) : climbY(x); // the army walks up it too (core/rules/march.js)
{ const fall0 = fall; fall = (b, dt, half, small) => {
  const before = b.y; fall0(b, dt, half, small); if (b !== p) return; b.climbs = false; if (!gate?.open) return;
  // Someone beneath the new flight can walk back to its foot.
  if (!b.climbed && b.x > gate.foot + 12 && before > climbY(b.x) + 10) return;
  const end = gate.steps.at(-1).x; if (b.x > end) { b.x = end; b.vx = Math.min(0, b.vx); } // nobody falls down behind the gate
  if (b.x < gate.foot || b.x > gate.x + 12) return; const y = climbY(b.x); if (b.vy < 0 || b.y < y - (b.climbed ? 9 : 0)) { b.climbed = false; return; }
  b.climbs = b.climbed = true; b.y = b.y > y ? Math.max(y, Math.min(b.y, before) - 420 * dt) : y; b.vy = 0; b.ground = true;
}; }
// The dragon comes down and rushes along the road: a controller shakes hard then.
function slam() { window.feel?.('slam'); }
function bossFalls() {
  window.feel?.('fall'); const b = boss; for (const m of mobs) m.mode = 'flee'; b.mode = 'fallen'; b.fell = 4.65; b.crumble = other.globe ? b.fell : 0; b.way = null; for (const g of rings) g.call = 0;
  // Keep the summit over the defeated head, in bridge coordinates.
  const x = other.far + clamp(b.x - other.far, BOWLS[0], 5920 - 150), steps = [...Array(6)].map(() => ({x: x + 9, y: 900, w: 1, h: 1})); // shared code asks for level 1's steps: here they lie deep under the bridge, the last one marks where nobody can go further
  gate = {x, y: floorAt(x - CLIMB.wide) - CLIMB.high, steps, foot: x - CLIMB.wide, lift: false, small: true /* the eye stays as near as in the fight */, open: !b.crumble}; buildLand(); // what it leaves behind: nerys.js
}
// Stars from its mouth, straight at you, one after the other: catch them, roll, or jump.
function spit(i) { const b = boss, n = TUNE.boss.stars[b.phase - 1], a = Math.atan2(p.y - 20 - b.y, p.x - b.x) + (i - (n - 1) / 2) * 0.13; shots.push({x: b.x + Math.cos(a) * 22, y: b.y + Math.sin(a) * 22, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, a, sting: true, star: true, own: true, strong: true, wall: 0}); if (near(b.x)) tone(900, 420, 0.12, 'triangle', 0.05); }
// Stars shaken out of its back fall around you; circles on the bridge show where.
function starfall() { const b = boss, n = 3 + b.phase; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 62, LEFT, WORLD.max - 10), t = 1.15 + i * 0.09, y = 30; rocks.push({star: true, own: true, strong: true, x: goal - b.face * 40, y, goal, vx: b.face * 40 / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } }
const ringAt = x => rings.find(g => g.x === x);
// Through a ring (or two): it chooses one near you, the ring turns amber, then the head comes down through it, slowly enough to be met.
function threadRing() {
  const b = boss, T = TUNE.boss, i = b.phase - 1, near2 = [...BOWLS].sort((x, y) => Math.abs(x - p.x) - Math.abs(y - p.x)).slice(0, 2), x = b.phase > 2 && Math.random() < 0.35 ? pick(BOWLS) : pick(near2), g = ringAt(x), d = Math.sign(x - b.x) || 1, cy = ringY(g);
  b.mode = 'come'; b.t = T.tell[i]; b.ring = g; g.call = T.tell[i] + 3; b.taken = 0; b.shut = 0; b.dirX = Math.abs(b.x - x) < 120 ? -Math.sign(b.x - COMET.mid || 1) : d; if (near(x)) sfx.call();
  const side = b.dirX, from = inland(x - side * 215); setWay([[from + side * 20, 92, T.speed[i]], [from, 108, 120]]); b.cy = cy;
}
function dive() {
  const b = boss, T = TUNE.boss, i = b.phase - 1, g = b.ring, d = Math.sign(g.x - b.x) || 1, r = ringR(g), v = T.cross[i], cy = ringY(g), way = [[g.x - d * 120, cy - 44, T.speed[i]], [g.x - d * r, cy - 6, v], [g.x, cy + 14, v], [g.x + d * r, cy - 6, v]];
  const next = b.phase > 1 && Math.random() < 0.4 && ringAt(g.x + d * (BOWLS[1] - BOWLS[0])); // sometimes on through the next ring too
  if (next) { next.call = 3.4; way.push([g.x + d * 135, cy - 50, T.speed[i] * 0.8], [next.x - d * r, cy - 6, v], [next.x, cy + 14, v], [next.x + d * r, cy - 6, v]); }
  const end = next ? next.x : g.x; way.push([inland(end + d * 150), cy - 70, T.speed[i]], [inland(end + d * 200) - d * 30, 100, T.speed[i] * 0.7]); setWay(way); b.mode = 'cross';
}
function lowPass() { // along the bridge, claws out: jump over the head or roll through it. An arrow that circles in a ring on its way meets its eye too.
  const b = boss, d = Math.sign(p.x - b.x) || 1; b.mode = 'lowWarn'; b.t = TUNE.boss.lowWarn; b.dirX = d; setWay([[inland(p.x - d * 300), 170, 330], [inland(p.x - d * 270) , 262, 160]]);
}
function stepBoss(dt) {
  const T = TUNE.boss, b = boss, i = b.phase - 1; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.t -= dt; b.sweep += dt; b.jaw = Math.max(0, b.jaw - dt); if (b.mode !== 'roam' && b.mode !== 'fallen') trail();
  if (b.mode === 'roam') {
    const up = COMET.perch + Math.sin(b.sweep * Math.PI / 2) * 7 - b.y;
    b.y += up; for (const t of b.track) t.y += up;
    b.vx = -60; b.vy = 0; b.v = 60; return;
  }
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true;
    climbOut(); return;
  }
  b.away = Math.abs(p.x - COMET.mid) > 780 ? b.away + dt : 0; if (b.away > T.losesYou) { say(p.x, p.y - 60, 'The Long Comet lost sight of you'); return calmBoss(); }
  const there = flyOn(dt);
  if (b.mode === 'roar') {
    // Restore the original flight elevation under the extended pose,
    // before the view starts sampling the trail again at 1.44 seconds.
    if (b.woke >= 1.3 && b.entryY != null) {
      const dy = b.entryY - b.y;
      for (const t of b.track) t.y += dy;
      b.y = b.entryY; b.entryY = null;
    }
    if (b.t <= 0) { b.mode = 'idle'; b.t = 0.6; }
  }
  else if (b.mode === 'idle') {
    if (there) { const d = Math.sign(p.x - b.x) || 1; setWay([[inland(b.x + d * 90), 100 + Math.random() * 30, 110], [inland(b.x + d * 20), 88, 90]]); }
    if (b.t <= 0) { b.turn++; // ring, attack, ring, attack; from the second part on two attacks between two chances to hurt it
      if (b.turn % (b.phase > 1 ? 3 : 2) === 1) threadRing(); else { const k = Math.random(); if (b.phase === 1 ? k < 0.5 : k < 0.4) { b.mode = 'starWarn'; b.t = T.starWarn; b.thrown = 0; b.jaw = T.starWarn + 1; const d = Math.sign(p.x - b.x) || 1; setWay([[inland(p.x - d * 190), 150, 300], [inland(p.x - d * 180), 158, 40]]); } else if (b.phase > 1 && k < 0.68) { b.mode = 'fallWarn'; b.t = T.fallWarn; setWay([[inland(p.x), 60, 330], [inland(p.x + b.face * 150), 84, 220]]); } else lowPass(); } } }
  else if (b.mode === 'come') { if (b.t <= 0 && there) dive(); }
  else if (b.mode === 'cross') { if (there) { b.mode = 'idle'; b.t = T.gap[i]; for (const g of rings) g.call = 0; b.shut = 0; b.taken = 0; } }
  else if (b.mode === 'starWarn') { if (b.t <= 0 && there) { spit(b.thrown++); b.t = 0.2; if (b.thrown >= T.stars[i]) { b.mode = 'idle'; b.t = T.gap[i] + 0.3; } } }
  else if (b.mode === 'fallWarn') { if (b.t <= 0) { starfall(); b.mode = 'idle'; b.t = T.gap[i] + 0.6; } }
  else if (b.mode === 'lowWarn') { if (b.t <= 0 && there) { b.mode = 'low'; slam(); b.shut = 0; b.taken = 0; const d = b.dirX; setWay([[inland(b.x + d * 90), 284, T.low[i]], [inland(b.x + d * 480), 284, T.low[i]], [inland(b.x + d * 600), 200, T.low[i] * 0.8], [inland(b.x + d * 590), 100, 240]]); sfx.swish(); } }
  else if (b.mode === 'low') { if (there) { b.mode = 'idle'; b.t = T.gap[i]; b.shut = 0; b.taken = 0; } }
  if (['low', 'cross'].includes(b.mode) && p.dodge <= 0 && Math.hypot(p.x - b.x, p.y - 18 - b.y) < 30) { if (p.catching > 0 && b.mode === 'low') { p.catching = 0; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); p.safe = Math.max(p.safe, 0.5); } else hurtPlayer(b.x); }
  if (b.mode === 'low') for (const u of targets()) if (Math.hypot(u.x - b.x, u.y - 18 - b.y) < 28) hurtUnit(u);
}
