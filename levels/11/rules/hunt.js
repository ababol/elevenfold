// The hunt: arrow against arrow, and how the four monsters move. The boss is in white-archer.js and forms.js.
// Wait for their arrow and you stop it, or shoot first and give them time to hop aside.
LEVEL.shielded = (m, vx, vy) => m.kind === 'boar' && m.mode !== 'stun' && vx * m.face < 0 && vy < Math.abs(vx) * 0.9;

/* ---------- arrow against arrow ---------- */
const CLASH = {reach: 15, big: 27, see: 250, cone: 0.42, bigCone: 0.7, turn: 5, stun: 1.35, stays: 14, shines: 0.42}; // reach: how near two arrows must pass. see, cone, turn: her arrows lean a little towards one that comes at them. stays: seconds an enemy's arrow lies there to be picked up. shines: of the star where two met
let sparks = [], spent = []; // where two arrows met: {x, y, big, a, age}. Arrows of the enemy that lie on the ride
function meetShot(a, dt) {
  let best = CLASH.see, off = 0; const dir = Math.atan2(a.vy, a.vx), v = Math.hypot(a.vx, a.vy) || 1;
  for (const s of shots) {
    if (s.ally || s.gone) continue; const dx = s.x - a.x, dy = s.y - a.y, d = Math.hypot(dx, dy), w = Math.hypot(s.vx, s.vy) || 1, against = (a.vx * s.vx + a.vy * s.vy) / v / w;
    if (against > -0.35) continue; if (d < (s.big ? CLASH.big : CLASH.reach)) { clash(a, s); return true; }
    const to = Math.atan2(dy, dx) - dir, o = Math.atan2(Math.sin(to), Math.cos(to)); if (d < best && Math.abs(o) < (s.big ? CLASH.bigCone : CLASH.cone)) { best = d; off = o; }
  }
  if (off) { const n = dir + clamp(off, -CLASH.turn * dt, CLASH.turn * dt); a.vx = Math.cos(n) * v; a.vy = Math.sin(n) * v; }
  return false;
}
function clash(a, s) {
  const x = (a.x + s.x) / 2, y = (a.y + s.y) / 2, side = Math.sign(a.vx) || 1; s.gone = true; stats.clashes = (stats.clashes || 0) + 1; sparks.push({x, y, big: !!s.big, a: a.a, age: 0}); window.feel?.('clash');
  if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.age = 0; a.vx = -side * (24 + Math.random() * 26); a.vy = -150; }
  if (!s.big) spent.push({x, y, vx: side * (24 + Math.random() * 26), vy: -190, a: s.a, age: 0, mode: 'loose', big: !!s.big});
  hit(s.big ? 0.1 : 0.06, s.big ? 6 : 2); burst(x, y, ['#fff', '#ffd766', '#24eaff', '#ff3a4e'], s.big ? 30 : 16, s.big ? 260 : 190); if (near(x)) (sfx.clash || sfx.caught)();
  if (s.big) { if (s.cypress) splitTree(s, x, y); return sendBack(s, x, y); } const m = s.by; if (m && !m.dead && mobs.includes(m)) { m.mode = 'stun'; m.t = CLASH.stun; m.hp = 1; m.tricked = true; m.startled = true; } // it stands there with its ears up: one arrow is enough now
}
// Every arrow of the enemy that crosses hers in the air falls with it, however fast both are (Arnaud, 2026-12-25). `crossing` is in rules/crossing.js; that file finds nothing left to do here. What falls from the sky counts too.
function crossAll(dt) {
  for (const a of arrows) {
    if (a.mode !== 'fly' || a.gone) continue; let hitBy = null, at = 2;
    for (const s of [...shots, ...rocks]) { if (s.ally || s.gone || s.big || !(s.a !== undefined || s.thorn)) continue; CROSS.near = s.thorn ? 18 : 11; const t = crossing(a, s, dt); CROSS.near = 11; if (t !== null && t < at) { at = t; hitBy = s; } } // a thorn is met a little more easily: her arrows don't lean towards it
    if (hitBy) { hitBy.a ??= Math.atan2(hitBy.vy, hitBy.vx); a.x += a.vx * dt * at; a.y += a.vy * dt * at; hitBy.x += hitBy.vx * dt * at; hitBy.y += hitBy.vy * dt * at; clash(a, hitBy); }
  }
  rocks = rocks.filter(r => !r.gone);
}
// Their arrows fall beside hers and are hers to pick up, also in a full quiver.
function stepSpent(dt) {
  for (const a of spent) {
    a.age += dt; if (a.mode === 'loose') { a.vy = Math.min(300, a.vy + 700 * dt); a.a += 9 * dt; fall(a, dt, 0); if (a.ground) { a.mode = 'stuck'; a.age = 0; a.a = 0.12; a.y -= 2; } } else if (a.age > CLASH.stays) a.gone = true;
    if (!a.gone) each(() => { if (!a.gone) pickUp(a); });
  }
  if (spent.some(a => a.gone)) spent = spent.filter(a => !a.gone);
}
LEVEL.fly = (a, dt) => {
  if (meetShot(a, dt) || arrowMeetsHound(a)) return true;
  if (awake() && boss.mode === 'open') { const m = maskAt(), dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy), dir = Math.atan2(a.vy, a.vx), v = Math.hypot(a.vx, a.vy), o = Math.atan2(dy, dx) - dir, off = Math.atan2(Math.sin(o), Math.cos(o)); // while the mask is bare her arrows find it more easily
    if (d < 300 && Math.abs(off) < 0.55) { const n = dir + clamp(off, -6 * dt, 6 * dt); a.vx = Math.cos(n) * v; a.vy = Math.sin(n) * v; a.age = Math.min(a.age, 0.2); } }
  return false;
};
LEVEL.shot = s => {
  if (s.ally) return false;
  if (!s.by && !s.big) s.by = mobs.filter(m => MOBS[m.kind].does === 'sting' || MOBS[m.kind].does === 'dive').sort((a, b) => Math.hypot(a.x - s.x, a.y - 14 - s.y) - Math.hypot(b.x - s.x, b.y - 14 - s.y))[0];
  if (s.big && Math.hypot(s.x - p.x, s.y - (p.y - 19)) < 19 && p.dodge <= 0 && p.catching <= 0 && hurtPlayer(s.x - s.vx)) { s.gone = true; return true; }
  return false;
};
LEVEL.arrow = a => { const m = a.mode === 'held' && a.by, q = m && MOBS[m.kind].mouth; if (!q || !mobs.includes(m)) return false; a.x = m.x + m.face * q[0]; a.y = m.y - q[1]; a.a = 0; return true; }; // it lies across a hound's jaws

/* ---------- how they move ---------- */
const lying = m => arrows.filter(a => a.mode === 'stuck' && a.rests && !a.wanted?.dead && (!a.wanted || a.wanted === m || !mobs.includes(a.wanted)) && Math.abs(a.x - m.x) < 230 && Math.abs(a.y - m.y) < 14 && !wallBetween(a.x, m.x)).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
const wallBetween = (a, b) => town.walls.some(w => w.hp > 0 && (w.x - a) * (w.x - b) < 0);
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; if (m.mode !== 'stun') m.startled = false;
  if (m.kind === 'page') {
    if (m.mode === 'rest' && m.t < T.rest - 0.3) { m.tricked = m.tricked && Math.random() > dt * 0.8; const dx = p.x - m.x; if (m.ground && Math.abs(dx) < 120 && !m.hunts && !wallBefore(m.x)) { m.vx = -Math.sign(dx) * 105; m.back = 0.1; } } // steps back when you come close
    m.back = Math.max(0, (m.back || 0) - dt);
  }
  if (m.kind === 'setter') {
    if (m.fetch) { const a = m.fetch; m.run += dt * 16;
      if (a.gone || a.mode !== 'stuck' || m.mode === 'stun') { m.fetch = null; if (m.mode !== 'stun') { m.mode = 'rest'; m.t = 0.3; } }
      else { m.wait2 -= dt; m.face = Math.sign(a.x - m.x) || m.face; m.vy = Math.min(TUNE.maxFall, m.vy + TUNE.gravity * dt); m.mode = m.wait2 > 0 ? 'warn' : 'act'; m.vx = m.wait2 > 0 ? 0 : m.face * 255; if (m.wait2 <= 0) strike(m, 22, 26); fall(m, dt, 6);
        if (Math.abs(a.x - m.x) < 16) { a.mode = 'held'; a.by = m; m.holds = a; m.fetch = null; m.mode = 'carry'; m.t = 2.6; m.face = Math.sign(m.x - p.x) || 1; burst(a.x, a.y, ['#fff', '#d9c08a'], 6, 60); if (near(m.x)) sfx.swish(); } return true; } }
    if (m.mode === 'carry') { m.run += dt * 15; m.vy = Math.min(TUNE.maxFall, m.vy + TUNE.gravity * dt); const w = wallBefore(m.x); if (w && m.x < w.x + 60) m.face = 1; m.vx = m.face * 175; fall(m, dt, 6); // it keeps away from you, then lets go
      if (m.t <= 0) { const a = m.holds; if (a && a.mode === 'held') { a.mode = 'loose'; a.vx = 0; a.vy = -60; a.age = 0; a.wanted = m; } m.holds = null; m.sated = 6; m.mode = 'rest'; m.t = 0.4; } return true; }
    m.sated = (m.sated || 0) - dt; if (m.sated <= 0) if (m.mode === 'walk' && m.ground && Math.abs(m.x - p.x) < 420) { const a = lying(m); if (a) { a.wanted = m; m.fetch = a; m.wait2 = 0.4; m.struck = false; m.hitUnits = null; m.face = Math.sign(a.x - m.x) || m.face; if (near(m.x)) tone(520, 620, 0.05, 'square', 0.02); } else m.sated = 0.25; }
  }
  if (T.does === 'dive' && m.mode === 'act') { // swoops along, looses one arrow down its own line of flight, and climbs back over the hedge
    const o = m.prey && m.prey.x !== undefined ? m.prey : null, wall = wallBefore(m.x), gx = o ? o.x : m.prey === 'wall' ? wall?.x ?? 0 : 0, gy = o ? o.y - 20 : GROUND_Y - 34, down = m.t > 0.5; if (m.struck === false) m.face = Math.sign(gx - m.x) || m.face;
    const vx = down ? m.face * 150 : -m.face * 120, vy = down ? 130 : (GROUND_Y - T.high - m.y) * 3; m.vx = toward(m.vx, vx, 900 * dt); m.vy = toward(m.vy, clamp(vy, -190, 150), 900 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 60, m.y + m.vy * dt);
    if (m.struck === false && m.t < 0.62) { m.struck = true; const x = m.x + m.face * 12, y = m.y - 8, a = Math.atan2(gy - y, gx - x); shots.push({x, y, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, a, by: m, up: overWall(m.prey), wall: m.prey === 'wall' ? T.wall : 0}); if (near(m.x)) tone(900, 400, 0.12, 'sawtooth', 0.04); }
    if (wall && m.x < wall.x + 14 + T.hw) m.x = wall.x + 14 + T.hw; if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; } return true;
  }
  return false;
};
LEVEL.reset = () => { sparks = []; spent = []; hounds = []; halves = []; back = null; rolls = []; };
LEVEL.step = dt => { crossAll(dt); stepForms(dt); stepSpent(dt); for (const s of sparks) s.age += dt; sparks = sparks.filter(s => s.age < CLASH.shines); };
