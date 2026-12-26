// THE RULE OF THE FLOOR: whatever falls into the canal is fished out. An arrow that comes down beside the road splashes, a cormorant dives for it and flies it back to you low over the road, and knocks down every enemy on its way.
// bird.mode: perch -> dive -> under -> fly -> land -> perch. An arrow in the water has mode 'float' until a bird takes it, then 'carried', then 'perched' if you were not on the bird's way.
const BIRD = {count: 2, dive: 640, least: 0.38, under: 0.24, speed: 400, low: 24, wide: 22, dmg: 2, rest: 0.55, stun: 1.1, hand: 17, wet: GROUND_Y + 16, waits: 7, home: 330};
let flock = [], splashes = []; // splashes: {x, t, big} for the picture and the sound
LEVEL.perches = (() => { const list = [], no = [...LINES, ...TOWERS, ...RIFTS, ...HOLES, TOWN.banner, ...Object.values(LEVEL.ways)]; for (let x = -420; x < WORLD.max - 60; x += 190) { let at = x; for (let i = 0; i < 4; i++) { const o = no.find(n => Math.abs(n - at) < 58); if (o === undefined) break; at = o + 62; } if (!list.some(q => Math.abs(q - at) < 90)) list.push(at); } return list; })(); // posts where the birds sit, all along the road, but not in the middle of a wall, a tower, a portal or a place where the boss comes up
function resetBirds() { splashes = []; flock = Array.from({length: BIRD.count}, (_, i) => { const perch = LEVEL.perches[i]; return {id: i, x: perch, y: perchY(), perch, mode: 'perch', t: 0, wait: 0.5, vx: 0, vy: 0, face: 1, arrow: null, struck: new Set()}; }); }
const perchY = () => GROUND_Y - 30; // the bar of a post
function settleBirds() { const near_ = LEVEL.perches.slice().sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x)); flock.forEach((b, i) => { b.x = b.perch = near_[i]; b.wait = 0.3; }); } // they are with you already (developer menu)
const splash = (x, big = 1) => { splashes.push({x, t: 0, big}); if (near(x)) { burst(x, GROUND_Y + 4, ['#dff4ff', '#8fd0ff', '#fff'], Math.round(12 * big), 130); sfx.swish(); } };
// LEVEL.fly: an arrow that comes down beside the road falls into the canal. True while it no longer flies by itself.
function splashArrow(a) {
  if (a.vy <= 0 || a.y < GROUND_Y - 5 || a.x < LEFT + 5 || a.x > WORLD.max - 5) return false; // on its way down, at the height of the road
  a.y = BIRD.wet; splash(a.x); if (a.ghost) { a.gone = true; return true; }
  a.mode = 'float'; a.age = 0; a.rests = true; a.vx = a.vy = 0; a.a = 1.1; if (K.blast) blast(a); return true;
}
// Where a bird takes an arrow: past you, seen from the splash, so that it crosses everything between the two of you. Never inside the enemy's rift.
function homeFor(x, who = p) {
  const side = Math.sign(who.x - x) || -1, taken = b => flock.some(o => o.perch === b && o.mode !== 'dive' && o.mode !== 'under'), r = nextRift(), free = LEVEL.perches.filter(q => !taken(q) && (!r || q < r.x - 30));
  const past = free.filter(q => (q - who.x) * side > 26).sort((a, b) => Math.abs(a - who.x) - Math.abs(b - who.x))[0]; return past !== undefined && Math.abs(past - who.x) < 620 ? past : free.sort((a, b) => Math.abs(a - who.x) - Math.abs(b - who.x))[0] ?? who.x;
}
const birdHeight = (b, x) => { let y = GROUND_Y - BIRD.low; for (const w of town.walls) if (w.hp > 0 && Math.abs(w.x - x) < 78) y = Math.min(y, GROUND_Y - wallTop(w) - 22); return y; }; // over a standing wall, not through it
function birdHits(b) {
  for (const m of [...mobs]) {
    const T = MOBS[m.kind]; if (b.struck.has(m) || Math.abs(m.x - b.x) > T.hw + BIRD.wide || b.y > m.y + 14 || b.y < m.y - T.h - 16) continue;
    b.struck.add(m); const dir = Math.sign(b.vx) || 1; m.mode = 'stun'; m.t = BIRD.stun; m.vx = dir * (T.hp > 4 ? 60 : 150); if (!T.flies) m.vy = T.hp > 4 ? -90 : -215; m.open = 1.8; m.tossed = dir; sfx.knock(); hit(0.03, 2); burst(m.x, middle(m), ['#fff', '#8fd0ff', '#ff9965'], 9, 150); damage(m, BIRD.dmg, b.x - dir * 9, false); b.score = (b.score || 0) + 1; stats.birds = (stats.birds || 0) + 1;
  }
}
const nearBird = b => { const h = heroes(); return b.arrow ? p : h[b.id % h.length]; }; // whom a bird stays with: the owner of the arrow it carries; two players have one bird each
function stepBirds(dt) {
  if (dt <= 0) return; // for two players the level's step runs twice, once without time
  for (const s of splashes) s.t += dt; splashes = splashes.filter(s => s.t < 1.6);
  const waiting = arrows.filter(a => a.mode === 'float' && !a.bird);
  for (const a of waiting) { // the nearest bird that is free goes for it
    if (a.age > BIRD.waits) { comeBack(a); continue; }
    const b = flock.filter(b => b.mode === 'perch' && b.wait <= 0).sort((q, r) => Math.abs(q.x - a.x) - Math.abs(r.x - a.x))[0]; if (!b) break;
    a.bird = b; b.arrow = a; b.mode = 'dive'; b.from = {x: b.x, y: b.y}; const far = Math.abs(b.x - a.x); if (far > 420) b.from.x = a.x + Math.sign(b.x - a.x) * 420; b.length = b.t = Math.max(BIRD.least, Math.min(far, 420) / BIRD.dive); b.face = Math.sign(a.x - b.from.x) || 1; b.struck.clear(); b.score = 0;
  }
  for (const b of flock) {
    const x0 = b.x, y0 = b.y; b.t -= dt; b.wait -= dt; if (b.arrow && (b.arrow.gone || b.arrow.mode === 'home')) { b.arrow.bird = null; b.arrow = null; } const a = b.arrow; if (a) own(a); const q0 = nearBird(b);
    if (b.mode === 'perch') { // stays near you: when you walk on, it follows from post to post
      if (Math.abs(b.x - q0.x) > BIRD.home && b.wait <= 0 && !gate) { const q = homeFor(b.x, q0); if (Math.abs(q - q0.x) < Math.abs(b.x - q0.x) - 60) { if (Math.abs(b.x - q0.x) > 900) b.x = clamp(b.x, q0.x - 420, q0.x + 420); b.perch = q; b.mode = 'fly'; b.empty = true; b.struck.clear(); } } }
    else if (b.mode === 'dive') {
      const goal = a?.x ?? b.from.x, k = clamp(1 - b.t / b.length, 0, 1), top = Math.min(b.from.y, GROUND_Y - 64) - 18; b.x = b.from.x + (goal - b.from.x) * k; b.y = k < 0.45 ? b.from.y + (top - b.from.y) * Math.sin(k / 0.45 * Math.PI / 2) : top + (BIRD.wet - top) * ((k - 0.45) / 0.55) ** 2;
      if (b.t <= 0) { b.mode = 'under'; b.t = BIRD.under; b.y = BIRD.wet + 14; splash(b.x, 1.7); if (a) { a.mode = 'carried'; a.age = 0; } } }
    else if (b.mode === 'under') { if (b.t <= 0) { b.perch = homeFor(b.x, q0); b.mode = 'fly'; b.empty = !a; b.face = Math.sign(b.perch - b.x) || 1; splash(b.x, 1.1); } }
    else if (b.mode === 'fly') {
      const left = b.perch - b.x, dir = Math.sign(left) || 1, v = BIRD.speed * (b.empty ? 0.85 : 1); b.vx = toward(b.vx, dir * v, 2600 * dt); b.face = dir; const step = b.vx * dt, high = b.empty ? GROUND_Y - 92 : birdHeight(b, b.x + dir * 34), near_ = Math.abs(left) < 70, want = near_ ? perchY() - 4 : high; b.x += Math.sign(step) === dir && Math.abs(step) > Math.abs(left) ? left : step; b.y += clamp((want - b.y) * 11, -430, 330) * dt;
      if (!b.empty) birdHits(b);
      if (a && !a.gone && Math.abs(b.x - p.x) < BIRD.hand && Math.abs(b.y - (p.y - 20)) < 52 && p.arrows < K.quiver + 3) { a.gone = true; b.arrow = null; p.arrows++; sfx.pick(); burst(p.x, p.y - 30, ['#8fd0ff', '#fff'], 6, 70); } // it hands it to you as it passes
      if (Math.abs(b.perch - b.x) < 1.5) { b.x = b.perch; b.mode = 'land'; b.t = 0.3; b.vx = 0; if (b.arrow) { const q = b.arrow; q.mode = 'perched'; q.age = 0; q.x = b.x; q.y = GROUND_Y - 24; q.a = 0.15; q.bird = null; q.rests = true; b.arrow = null; } } }
    else if (b.mode === 'land') { b.y += (perchY() - b.y) * Math.min(1, dt * 14); if (b.t <= 0) { b.mode = 'perch'; b.y = perchY(); b.wait = BIRD.rest; b.empty = false; } }
    if (b.arrow && b.arrow.mode === 'carried') { b.arrow.x = b.x + b.face * 16; b.arrow.y = b.y - 2; b.arrow.a = 1.2; b.arrow.age = 0; }
    b.vy = (b.y - y0) / Math.max(dt, 1e-4); if (b.mode !== 'fly') b.vx = (b.x - x0) / Math.max(dt, 1e-4);
  }
  own();
}

/* ---------- lanterns ---------- */
// A lantern spits at a wall from far off and high up, where nobody may reach it, and the wall heals faster than that hurts. So that it never hangs there for good, it sinks down to the wall after a few seconds and burns it from close by, in reach of level shots and of the knights.
const LANTERN = {waits: 6, sees: 240, low: 20, speed: 110, sinks: 70, warn: 0.6, act: 0.3, rest: 1.1, hurts: 2};
function comesOn(m, dt) { // true: this moves it, and not the shared rules
  if (m.kind !== 'lantern' || !(m.wave || m.raid)) return false;
  const wall = wallBefore(m.x), side = Math.sign(m.x), line = wall ? LINES[wall.line] : 0, gap = Math.abs(m.x) - line;
  if (!wall || gap > LANTERN.sees) { m.hang = 0; return false; }
  if (m.mode === 'stun' || p.x * side > line - 10 && Math.abs(p.x - m.x) < LANTERN.sees) return false; // you stand before the wall: it is after you
  m.hang = (m.hang || 0) + dt; if (m.hang < LANTERN.waits) return false;
  const x = side * (line + 14 + MOBS.lantern.hw), there = Math.abs(m.x - x) < 8;
  m.vx = toward(m.vx, clamp((x - m.x) * 3, -LANTERN.speed, LANTERN.speed), 300 * dt); m.vy = toward(m.vy, clamp((standAt(m.x) - LANTERN.low + Math.sin(m.sway * 2) * 4 - m.y) * 2, -LANTERN.sinks, LANTERN.sinks), 300 * dt);
  m.x += m.vx * dt; m.y = Math.min(standAt(m.x) - 6, m.y + m.vy * dt); m.ground = false; m.face = -side; m.run += dt * 14;
  if (m.t > 0) return true;
  if (m.mode === 'warn') { m.mode = 'act'; m.t = LANTERN.act; if (there) hurtWall(wall, LANTERN.hurts); } else if (m.mode === 'act') { m.mode = 'rest'; m.t = LANTERN.rest; } else if (there) { m.mode = 'warn'; m.t = LANTERN.warn; } else m.mode = 'walk';
  return true;
}

/* ---------- what the shared rules ask ---------- */
const steep = (vx, vy) => vy > Math.abs(vx) * 0.45, caughtOut = m => ['warn', 'act', 'stun'].includes(m.mode) || m.open > 0;
Object.assign(LEVEL, {
  reset: () => resetBirds(), step: dt => stepBirds(dt), fly: a => splashArrow(a),
  keeps: a => a.out < TUNE.arrowStays + 8 && flock.some(b => b.arrow === a), // an arrow that a bird is bringing gets 8 s more before it flies back by itself
  shielded: (m, vx, vy) => m.kind === 'imp' ? !caughtOut(m) && steep(vx, vy) : m.kind === 'mink' ? !(m.open > 0 || m.mode === 'stun' || m.mode === 'rest') && vx * m.face < 0 && !steep(vx, vy) : false,
  mob: (m, dt) => { m.open = Math.max(0, (m.open || 0) - dt); if (m.tossed && m.ground && m.mode !== 'stun') m.tossed = 0; return comesOn(m, dt); },
});
