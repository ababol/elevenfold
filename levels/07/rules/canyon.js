// Canyon of Twins: where the hoops stand, and what its five monsters do that others don't.
/* ---------- where the hoops stand ---------- */
const LOW = GROUND_Y - HOOP.height, stands = {spur: 71, tall: 111}, hoopOn = (x, how) => ({x, how, y: (how === 'ground' ? GROUND_Y : typeof how === 'string' ? GROUND_Y - stands[how] : how) - HOOP.height}); // on the road, on a low or a tall rock, or on a ledge (its height)
const pair = (x, X, how, more) => ({lo: hoopOn(x, 'ground'), hi: hoopOn(X, how), ...more});
const RINGS = [BOSS_HOME, BOSS_HOME + 300, BOSS_HOME + 590], RING_LOW = 122, RING_Y = 180; // where the Fossil Eater winds itself round a high hoop, and how far to the left the low one stands
LEVEL.hoops = [
  ...LINES.map(x => ({...pair(x - 70, x + 122, 'spur'), line: x})), // the low one behind the wall, the high one before it
  pair(2960, 3215, 172), pair(4310, 4028, 236),
  ...RINGS.map(x => ({lo: hoopOn(x - RING_LOW, 'ground'), hi: {x, y: RING_Y, how: 'tall'}, boss: true}))];
sfx.hoop = () => sfx.swish(); // its own sound: own.js
LEVEL.reset = () => resetHoops(LEVEL.hoops);
LEVEL.step = dt => { const wall = edge(1); for (const h of hoops) if (!h.boss) h.shut = h.hi.x < wall; stepHoops(dt); }; // a pair that is all inside the town runs dry: there you shoot as you like
LEVEL.fly = (a, dt) => passGiant(a, dt) || passHoop(a, dt);
LEVEL.shot = (s, dt) => !s.ally && passHoop(s, dt); // what they spit goes through too. The soldiers shoot over everything

/* ---------- the monsters ---------- */
LEVEL.shielded = (m, vx, vy) => {
  const front = vx * m.face < 0, steep = Math.abs(vy) > Math.abs(vx) * 0.9;
  if (m.kind === 'lizard') { if (!front || m.bare > 0 || ['warn', 'act', 'stun'].includes(m.mode)) return false; m.bare = 1.25; return true; }
  if (m.kind === 'coil') return front && !steep && m.mode !== 'stun';
  if (m.kind === 'crab') return m.mode !== 'stun' && (!front || vy > Math.abs(vx) * 1.3);
  return false;
};
// The hoop a Hookbill guards: a high one whose low twin is beside her, or whose way she shoots.
const mouthFor = m => hoops.find(h => !h.shut && Math.abs(h.lo.x - p.x) < 150 && h.hi.y < LOW - 20 && Math.abs(h.hi.x - m.x) < 320 && !mobs.some(o => o !== m && o.kind === 'hook' && o.keeps === h));
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; m.bare = Math.max(0, (m.bare || 0) - dt);
  if (T.does !== 'dive') return false;
  if (m.mode === 'walk' && !m.tricked && !m.hunts) { // hangs before the opening until it has caught one arrow or has waited long enough
    if (!m.keeps && !(m.bored > now)) { m.keeps = mouthFor(m) || null; m.kept = 0; } const h = m.keeps;
    if (h && !h.shut && Math.abs(h.lo.x - p.x) < 210 && (m.kept += dt) < 6) { const out = Math.sign(h.hi.x - h.lo.x) || 1, gx = h.hi.x + out * 74, gy = h.hi.y + T.h / 2 + Math.sin(m.sway * 2.4) * 5; m.vx = toward(m.vx, clamp((gx - m.x) * 3, -150, 150), 700 * dt); m.vy = toward(m.vy, clamp((gy - m.y) * 3, -120, 120), 700 * dt); m.x += m.vx * dt; m.y += m.vy * dt; m.face = -out; m.run += dt * 14; const w = wallBefore(m.x); if (w && m.x < w.x + 14 + T.hw) m.x = w.x + 14 + T.hw; return true; }
    if (h) { m.keeps = null; m.bored = now + 5; }
  } else if (m.mode !== 'rest') m.keeps = null;
  if (m.mode === 'act') { // folds its wings, drops on its prey, and climbs back
    return swoop(m, T, dt, 370);
  }
  return false;
};
