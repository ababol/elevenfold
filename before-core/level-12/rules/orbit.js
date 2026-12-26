// Elevenfold, level 12, Night Meridian: everything that differs from level 1's rules. Loaded after folk.js; changes the numbers of data.js in place and replaces the boss.
// THE RULE OF THE FLOOR: over every star bowl in the road stands a ring of light. An arrow that meets the ring along its line keeps flying round in it, and hits everything that crosses the ring,
// from behind a shield too. After one full round it shines and hits twice as hard. Leave it there as a guard, or take it back with S. A ring holds two arrows; the next ones fly on.
const refill = (list, ...items) => list.splice(0, list.length, ...items);
const TOWER_SIZE = 1; // the decks of Astra's towers, where the archers stand: 5.2, 5.9, 6.6 and 7.4 m
[5.2, 5.9, 6.6, 7.4].forEach((m, i) => STAGES[i].deck = Math.round(m * TOWER_SIZE * 20) - 7); [68, 90, 104, 118].forEach((top, i) => STAGES[i].top = top); LEVEL.wallHalf = 17; // the flat tops of Astra's walls (sizes in view/gates.js), 1.7 m wide
Object.assign(LEVEL, {number: 12, dry: true, name: 'Night Meridian', boss: 'The Long Comet', done: 'All eleven floors of the castle are free. There is only morning above you now.'});

for (const k of ['ring', 'shine', 'call', 'roar']) sfx[k] ??= () => {}; // the real sounds are in sound.js
/* ---------- the land: one long bridge from star bowl to star bowl ---------- */
const RING = {r: 48, bossR: 64, foot: 292, speed: 430, most: 2, hits: 6, lasts: 45, bossLasts: 6, again: 0.5, reach: 6}; // foot: height of the lowest point, where a straight shot flies. hits: so many blows and the arrow is used up
refill(WOODS, [1400, 1800], [1930, 2480], [2980, 3500], [4230, 4640]); refill(PLAINS, [-99999, -99990]); refill(VISTAS);
LEVEL.rings = [...LINES.map(x => ({x: x + (Math.abs(x + 118 - CAMP) < 130 ? 62 : 118)})), ...[1480, 2250, 3080, 3400, 4380].map(x => ({x})), ...[5110, 5380, 5650].map(x => ({x, boss: true}))];
let rings = [];
const ringR = g => g.boss ? RING.bossR : RING.r, ringY = g => RING.foot - ringR(g), BOWLS = LEVEL.rings.filter(g => g.boss).map(g => g.x);
// Floating platforms: [x, y, width, model]
refill(RUINS, ...[[2700, 236, 130, 'c'], [2585, 172, 100, 'b'], [3984, 236, 130, 'c'], [3868, 172, 100, 'b'], [4006, 110, 70, 'a']].map(([x, y, w, art]) => ({x, y, w, h: 12, art})));
refill(CHESTS, {x: 1590, y: 312, q: 0, coins: 4}, {x: 2770, y: 236, q: 1, coins: 6, guard: 'dt'}, {x: 4041, y: 110, q: 2, coins: 10, guard: 'tst'}, {x: 4965, y: 312, q: 3, coins: 14, guard: 'bsk'}); // guard: letters as in COMERS. Never close to a wall line: their guards would keep a broken wall from being rebuilt

/* ---------- monsters. The names of level 1 in shared code stand for these (role) ---------- */
LEVEL.role = {dewcap: 'pup', tuskling: 'rat', stinger: 'midge', thornboar: 'mantis', pebbler: 'beetle', stiltwick: 'sail'};
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  pup: {trick: {dodge: 0.18}, does: 'leap', hp: 1, speed: 98, hw: 12, h: 20, reach: 78, warn: 0.4, rest: 0.42, wall: 1, coins: 0.06, jumps: true}, // a young lens rat, its lens still folded
  rat: {does: 'swing', hp: 2, speed: 96, hw: 17, h: 28, reach: 54, warn: 0.42, rest: 0.5, wall: 2, coins: 0.2, jumps: true}, // its lens throws one arrow back from the front, then it is open for a moment
  midge: {does: 'dive', act: 0.95, hp: 1, speed: 100, hw: 15, h: 24, reach: 165, warn: 0.5, rest: 0.9, wall: 1, coins: 0.2, flies: true, high: 104}, // flies straight through the top of the rings
  sail: {does: 'lob', hp: 2, speed: 62, hw: 18, h: 34, reach: 215, warn: 0.55, rest: 1.3, wall: 3, coins: 0.36, flies: true, high: 62}, // drifts through the middle of the rings; its silver wing stops arrows from the front and below, except while it throws
  mantis: {does: 'slam', hp: 6, speed: 36, hw: 24, h: 62, reach: 58, warn: 0.62, rest: 0.85, wall: 4, coins: 0.7, spiky: true}, // the dial it carries stops every level shot from the front: aim slanted, use a ring, or wait for its blow
  beetle: {does: 'slam', hp: 5, speed: 46, hw: 22, h: 36, reach: 52, warn: 0.5, rest: 0.55, wall: 5, coins: 0.6, spiky: true, wants: 'wall'},
});
Object.assign(DROP, {pup: 0.015, rat: 0.025, midge: 0.03, sail: 0.05, mantis: 0.1, beetle: 0.08});
COMERS.splice(0, 9, 'dt', 'dtts', 'dttsd', 'dtsbtd', 'tdskbt', 'tskbpts');
Object.assign(NIGHT, {first: 8, more: 4, most: 38});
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

/* ---------- the rings of light ---------- */
LEVEL.reset = () => { rings = LEVEL.rings.map(g => ({...g, shut: false, glow: 0, lit: 0, call: 0, on: []})); };
LEVEL.step = dt => {
  const wall = edge(1); for (const g of rings) {
    g.shut = !g.boss && g.x < wall; g.on = arrows.filter(a => a.mode === 'orbit' && a.ring === g); g.glow = toward(g.glow, g.shut ? 0 : 1, dt * 1.5); // inside the town the bowls are covered
    g.lit = toward(g.lit, g.on.length ? 1 : 0, dt * 4); g.call = Math.max(0, g.call - dt); g.flash = Math.max(0, (g.flash || 0) - dt * 3);
  }
};
// An arrow in free flight: does it meet a ring along its line? The aim is kind: a straight shot along the road always does.
LEVEL.fly = (a, dt) => {
  if (a.ghost || a.free || a.age < 0.012) return false;
  for (const g of rings) {
    if (g.shut || g.boss && boss.mode === 'cold' || g.on.length >= RING.most || Math.abs(a.x - g.x) > ringR(g) + 12) continue; const r = ringR(g), dx = a.x - g.x, dy = a.y - ringY(g), d = Math.hypot(dx, dy) || 1, v = Math.hypot(a.vx, a.vy), along = (-dy * a.vx + dx * a.vy) / d / v; // +1: clockwise on the screen
    if (!(Math.abs(d - r) < RING.reach + (dy > r * 0.8 ? 7 : 0) && Math.abs(along) > (dy > r * 0.8 ? 0.9 : 0.8))) continue;
    Object.assign(a, {mode: 'orbit', ring: g, turn: Math.sign(along), at: Math.atan2(dy, dx), far: d, round: 0, left: RING.hits + (a.pierce || 0) * 2, age: 0, seen: new Map()}); g.on.push(a); g.flash = 1; burst(a.x, a.y, ['#e1faff', '#7ee7ff', '#fff'], 7, 80); if (near(a.x)) (sfx.ring || sfx.swish)(); return true;
  }
  return false;
};
// One tick of an arrow in a ring (called from stepArrows)
LEVEL.orbit = (a, dt) => {
  const g = a.ring, r = ringR(g), was = a.round; a.at += a.turn * RING.speed / r * dt; a.round += RING.speed / r * dt / 6.2832; a.far += (r - a.far) * Math.min(1, dt * 12);
  a.x = g.x + Math.cos(a.at) * a.far; a.y = ringY(g) + Math.sin(a.at) * a.far; a.a = a.at + a.turn * Math.PI / 2; a.vx = Math.cos(a.a) * RING.speed; a.vy = Math.sin(a.a) * RING.speed;
  if (was < 1 && a.round >= 1) { g.flash = 1; if (near(a.x)) (sfx.shine || sfx.pick)(); }
  if (p.catching > 0 && Math.hypot(a.x - p.x, a.y - p.y + 19) < TUNE.catchReach + K.catchReach + 6) { a.gone = true; p.arrows++; p.catching = 0; stats.caught++; sfx.caught(); burst(a.x, a.y, ['#e1faff', '#ffd766'], 10, 90); return; }
  const n = K.dmg * (a.round >= 1 ? 2 : 1);
  for (const m of [...mobs]) if (!m.dead && touches(m, a.x, a.y, 4) && now - (a.seen.get(m) ?? -9) > RING.again) { a.seen.set(m, now); damage(m, n, a.x - a.vx, true); burst(a.x, a.y, ['#e1faff', '#7ee7ff'], 6, 110); g.flash = 0.7; if (--a.left <= 0) { a.gone = true; burst(a.x, a.y, ['#fff', '#7ee7ff'], 10, 90); return; } }
  if (boss.phase === 1 && boss.mode !== 'roam' && boss.mode !== 'fallen' && Math.hypot(a.x - boss.x, a.y - boss.y) < COMET.eye) { if (boss.shut <= 0) { a.gone = true; hitCore(a); return; } if (boss.taken >= TUNE.boss.perPass) { a.gone = true; sfx.block(); burst(a.x, a.y, ['#fff'], 6, 80); return; } } // just after the first hit the next arrow flies on, it is not lost
  if (g.shut || a.age > (g.boss ? RING.bossLasts : RING.lasts)) { a.mode = 'loose'; a.vx *= 0.15; a.vy = -60; a.free = true; }
};

/* ---------- The Long Comet ---------- */
// A glass dragon without wings. It flies on a line (b.way) and its body follows the head's track (b.track, newest first). Glass throws every arrow back; only an arrow that circles in a ring, and meets the amber eye while the head crosses that ring, hurts it.
// boss.x, boss.y: the head. The ring it is about to fly through lights up in amber first (ring.call).
Object.assign(GOLEM, {top: 30, half: 34, coreX: 0, stone: [], aim: 0});
const COMET = {eye: 25, body: 380, mid: BOWLS[1], y: 118, lair: 168}; // lair: how high it hangs asleep, in the beam of the Eye
// Two hits in one pass for who is really quick (Arnaud, 2026-12-24): the first makes it reel, so for `reel` seconds the head goes through the ring slowly.
// The warnings last as long as the dragon's movements before them: the same seconds as TELL in view/dragon-tells.js.
Object.assign(TUNE.boss, {hitsPerPhase: 4, perPass: 2, reel: 1.45, gap: [0.6, 0.45, 0.32], speed: [300, 330, 360], cross: [180, 198, 216], tell: [1.2, 1.2, 1.2], starWarn: 1.1, lowWarn: 1.3, low: [440, 475, 510], fallWarn: 1.25, stars: [4, 5, 6], calls: [14, 11, 9], guards: [1, 2, 3], sight: 430});
function calmBoss(x = COMET.mid) {
  boss = {x, y: COMET.lair, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 0, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, taken: 0, vx: -60, vy: 0, home: x, sweep: 0, track: [], way: null, ring: null, jaw: 0};
  for (let i = 0; i < 90; i++) { const a = i * 0.075; boss.track.push({x: x + Math.sin(a) * 210, y: COMET.lair + Math.sin(a * 2) * 34}); }
  boss.x = boss.track[0].x; waves = []; rocks = []; flames = []; gate = null; for (const g of rings) g.call = 0;
}
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return; say(boss.x, boss.y - 60, 'It has seen you!', '#ffcb71'); boss.mode = 'roar'; boss.t = 1.3; (sfx.roar || sfx.horn)(); if (!calm) shake = 6;
}
function footholds() { return []; }
function arrowMeetsBoss(a) {
  const b = boss; if (b.mode === 'fallen' || a.age < 0.03 || Math.abs(a.x - b.x) > 460) return false;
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
function hitCore(a) {
  const T = TUNE.boss, b = boss; b.hits++; b.taken++; b.flash = 0.4; b.shut = 0.14; b.reel = b.taken < T.perPass ? T.reel : 0; sfx.kill(); sfx.caught(); hit(0.12, 8); burst(b.x, b.y, ['#ffcb71', '#fff', '#ffe9b0'], 34, 220); shatter(b.x, b.y, 18);
  if (b.taken >= T.perPass) b.shut = 9; if (b.hits < T.hitsPerPhase) return; b.hits = 0; waves = []; rocks = []; shots = shots.filter(s => s.ally);
  if (b.phase === 3) return bossFalls();
  b.phase++; b.reel = 0; b.arm = b.phase < 3; b.lostAt = b.x; p.hp = Math.min(K.maxHp, p.hp + 1); b.mode = 'roar'; b.t = 1.4; b.shut = 9; b.turn = 0; b.low = false; for (const g of rings) g.call = 0;
  setWay([[inland(b.x + b.face * 120), 120, 300], [inland(b.x - b.face * 60), 96, 200]]); (sfx.roar || sfx.horn)(); say(b.x, b.y - 60, b.phase === 2 ? 'It is angry!' : 'Its horns are broken!', '#ffcb71');
}
// The way out: seventeen steps that rise beside the bridge and carry you up to the crescent. Solid from below: whoever walks into them walks up.
const WAY = {wide: 121, high: 94}; // Astra's stair: 6.05 m long, 4.7 m high
const wayY = x => GROUND_Y - WAY.high * clamp((x - gate.foot) / WAY.wide, 0, 1);
LEVEL.slope = (b, before, dt) => {
  b.climbs = false; if (!gate?.open || b !== p || b.x < gate.foot || b.x > gate.x + 12) return false;
  const y = wayY(b.x); if (b.vy < 0 || b.y < y - (b.climbed ? 9 : 0)) { b.climbed = false; return false; }
  b.climbs = b.climbed = true; b.y = b.y > y ? Math.max(y, Math.min(b.y, before) - 420 * dt) : y; b.vy = 0; b.ground = true; return true;
};
function bossFalls() {
  const b = boss; for (const m of mobs) m.mode = 'flee'; b.mode = 'fallen'; b.crumble = 3.4; b.fell = 3.4; b.way = null; for (const g of rings) g.call = 0;
  setWay([[inland(b.x + b.face * 90), 130, 150], [b.x + b.face * 60, 60, 120], [b.x, -40, 110]]); // it climbs once more and turns into stars, tail first
  const x = clamp(p.x + 190, BOWLS[0], WORLD.max - 150), steps = [...Array(6)].map(() => ({x: x + 9, y: 900, w: 1, h: 1})); // shared code asks for level 1's steps: here they lie deep under the bridge, the last one marks where nobody can go further
  gate = {x, y: GROUND_Y - WAY.high, steps, foot: x - WAY.wide, lift: false, open: false}; buildLand(); rollLoot(x - 150, 120, 2); dropCoins(x - 120, 130, 12);
}
// Stars from its mouth, straight at you, one after the other: catch them, roll, or jump.
function spit(i) { const b = boss, n = TUNE.boss.stars[b.phase - 1], a = Math.atan2(p.y - 20 - b.y, p.x - b.x) + (i - (n - 1) / 2) * 0.13; shots.push({x: b.x + Math.cos(a) * 22, y: b.y + Math.sin(a) * 22, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, a, sting: true, star: true, strong: true, wall: 0}); if (near(b.x)) tone(900, 420, 0.12, 'triangle', 0.05); }
// Stars shaken out of its back fall around you; circles on the bridge show where.
function starfall() { const b = boss, n = 3 + b.phase; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 62, LEFT, WORLD.max - 10), t = 1.15 + i * 0.09, y = 30; rocks.push({star: true, strong: true, x: goal - b.face * 40, y, goal, vx: b.face * 40 / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } }
const ringAt = x => rings.find(g => g.x === x);
// Through a ring (or two): it chooses one near you, the ring turns amber, then the head comes down through it, slowly enough to be met.
function threadRing() {
  const b = boss, T = TUNE.boss, i = b.phase - 1, near2 = [...BOWLS].sort((x, y) => Math.abs(x - p.x) - Math.abs(y - p.x)).slice(0, 2), x = b.phase > 2 && Math.random() < 0.35 ? pick(BOWLS) : pick(near2), g = ringAt(x), d = Math.sign(x - b.x) || 1, cy = ringY(g);
  b.mode = 'come'; b.t = T.tell[i]; b.ring = g; g.call = T.tell[i] + 3; b.taken = 0; b.shut = 0; b.dirX = Math.abs(b.x - x) < 120 ? -Math.sign(b.x - COMET.mid || 1) : d; if (near(x)) (sfx.call || sfx.swish)();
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
  const T = TUNE.boss, b = boss, i = b.phase - 1; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.t -= dt; b.sweep += dt; b.jaw = Math.max(0, b.jaw - dt); if (b.mode !== 'roam') trail();
  if (b.mode === 'roam') { const up = Math.sin(b.sweep * 0.7) * 7 - (b.rise || 0); b.rise = (b.rise || 0) + up; b.y += up; for (const t of b.track) t.y += up; b.vx = -60; b.vy = 0; b.v = 60; return; } // asleep: it hangs curled in the air, rising and sinking a little. No pose of its own yet: Astra makes one, Arnaud sees it first
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); flyOn(dt); if (!b.crumble) gate.open = true;
    if (b.crumble > 0) { const k = 1 - b.crumble / b.fell, t = b.track[Math.floor((1 - k) * (b.track.length - 1))]; if (t && Math.random() < 0.5) { shatter(t.x, t.y, 3); burst(t.x, t.y, ['#e1faff', '#ffcb71', '#ff9ec4', '#fff'], 4, 90); } }
    if (gate.open && Math.abs(p.x - gate.x) < 18 && p.y < gate.y + 6 && p.y > gate.y - 60) { state = 'ending'; ending = 0; held.clear(); chord([392, 494, 587, 784, 988, 1175], 0.16, 0.1); } return;
  }
  b.away = Math.abs(p.x - COMET.mid) > 780 ? b.away + dt : 0; if (b.away > T.losesYou) { say(p.x, p.y - 60, 'The Long Comet lost sight of you'); return calmBoss(); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[i]; for (let n = 0; n < 2 && mobs.filter(m => Math.abs(m.x - p.x) < 900).length < T.guards[i]; n++) { spawnMob(pick([['pup'], ['pup', 'midge'], ['pup', 'midge', 'rat']][i]), clamp(p.x + (n ? -380 : 380), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#7ee7ff'], 14, 110); } }
  const there = flyOn(dt);
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.4; } }
  else if (b.mode === 'idle') {
    if (there) { const d = Math.sign(p.x - b.x) || 1; setWay([[inland(b.x + d * 90), 100 + Math.random() * 30, 110], [inland(b.x + d * 20), 88, 90]]); }
    if (b.t <= 0) { b.turn++; // ring, attack, ring, attack; from the second part on two attacks between two chances to hurt it
      if (b.turn % (b.phase > 1 ? 3 : 2) === 1) threadRing(); else { const k = Math.random(); if (b.phase === 1 ? k < 0.5 : k < 0.4) { b.mode = 'starWarn'; b.t = T.starWarn; b.thrown = 0; b.jaw = T.starWarn + 1; const d = Math.sign(p.x - b.x) || 1; setWay([[inland(p.x - d * 190), 150, 300], [inland(p.x - d * 180), 158, 40]]); } else if (b.phase > 1 && k < 0.68) { b.mode = 'fallWarn'; b.t = T.fallWarn; setWay([[inland(p.x), 60, 330], [inland(p.x + b.face * 150), 84, 220]]); } else lowPass(); } } }
  else if (b.mode === 'come') { if (b.t <= 0 && there) dive(); }
  else if (b.mode === 'cross') { if (there) { b.mode = 'idle'; b.t = T.gap[i]; for (const g of rings) g.call = 0; b.shut = 0; b.taken = 0; } }
  else if (b.mode === 'starWarn') { if (b.t <= 0 && there) { spit(b.thrown++); b.t = 0.2; if (b.thrown >= T.stars[i]) { b.mode = 'idle'; b.t = T.gap[i] + 0.3; } } }
  else if (b.mode === 'fallWarn') { if (b.t <= 0) { starfall(); b.mode = 'idle'; b.t = T.gap[i] + 0.6; } }
  else if (b.mode === 'lowWarn') { if (b.t <= 0 && there) { b.mode = 'low'; b.shut = 0; b.taken = 0; const d = b.dirX; setWay([[inland(b.x + d * 90), 284, T.low[i]], [inland(b.x + d * 480), 284, T.low[i]], [inland(b.x + d * 600), 200, T.low[i] * 0.8], [inland(b.x + d * 590), 100, 240]]); (sfx.rush || sfx.swish)(); } }
  else if (b.mode === 'low') { if (there) { b.mode = 'idle'; b.t = T.gap[i]; b.shut = 0; b.taken = 0; } }
  if (['low', 'cross'].includes(b.mode) && p.dodge <= 0 && Math.hypot(p.x - b.x, p.y - 18 - b.y) < 30) { if (p.catching > 0 && b.mode === 'low') { p.catching = 0; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); p.safe = Math.max(p.safe, 0.5); } else hurtPlayer(b.x); }
  if (b.mode === 'low') for (const u of targets()) if (Math.hypot(u.x - b.x, u.y - 18 - b.y) < 28) hurtUnit(u);
}
