// What the monsters of the Sleeping Hills do, and what a hill does to them. The numbers are in level.js.
// A hill that rises throws everything that stands on it: lambs high, rams on their backs. The Brass Ram is too heavy to fly: it rolls over and its soft belly lies open. A ram that runs into a hill flies off its top.
// m.thrown: in the air (seconds), m.bare: seconds its fleece doesn't protect it, m.robs: the hill whose arrow a finch is after.
const TOSS = {ram: 430, kid: 450, lamb: 500, ramp: 340, belly: 3.2, lands: 0.75, hurts: 1}; // how fast they fly up, px a second. belly: how long the Brass Ram lies on its back. lands: stunned after the fall. hurts: what the fall costs
function toss(m, s) {
  s.tossed.push(m); const T = MOBS[m.kind], side = Math.sign(m.x - s.x) || (m.face > 0 ? -1 : 1); if (T.flies) return;
  if (near(m.x)) { sfx.knock(); hit(0.03, 3); } burst(m.x, m.y - 4, ['#fff', '#ffe0c4', '#9fd8ff'], 12, 150); m.awake = true; stats.tossed = (stats.tossed || 0) + 1;
  if (m.elite) return; if (m.kind === 'brass') { m.mode = 'stun'; m.t = m.bare = TOSS.belly; m.vx = side * 60; return; }
  m.mode = 'stun'; m.t = 3; m.thrown = 0.01; m.ground = false; m.vy = -(TOSS[m.kind] || TOSS.ram) - (m.tough ? -60 : 0); m.vx = side * 75;
}
function inTheAir(m, dt) { // true: the rest of stepMob is not for it
  m.bare = Math.max(0, (m.bare || 0) - dt);
  for (const s of swells) if (s.mode === 'rise' && s.up > 0.22 && !s.tossed.includes(m) && Math.abs(m.x - s.x) < SWELL.near && m.y > floorAt(m.x) - 14) toss(m, s);
  if (m.mode === 'act' && MOBS[m.kind].does === 'charge' && m.ground) { const s = swells.find(s => s.up > 0.55 && Math.abs(s.x - m.x) < 9 && !s.tossed.includes(m)); if (s) { toss(m, s); m.vy = -TOSS.ramp; m.vx = m.face * 130; } }
  if (!m.thrown) return false; m.thrown += dt;
  if (m.ground && m.thrown > 0.15) { m.thrown = 0; m.t = TOSS.lands; m.vx = 0; if (near(m.x)) { sfx.wall(); hit(0.02, 2); } burst(m.x, m.y - 2, ['#fff', '#ffe0c4', '#d8ccf4'], 14, 120); damage(m, TOSS.hurts, m.x, true); if (m.dead) return true; }
  return false;
}
// The Dew Finch loves arrows that stand upright in the cloud. It dives at them, not at her, and flies off with one. Beat it and it drops the arrow.
function rob(m, dt) {
  if (m.holds || m.mode === 'stun' || m.elite) { m.robs = null; return false; }
  if (!m.robs && m.mode === 'walk' && m.t <= 0) { const s = swells.find(s => s.mode === 'hold' && s.a && !s.a.ghost && Math.abs(s.x - m.x) < 210); if (s && !mobs.some(o => o !== m && o.robs === s)) { m.robs = s; m.wind = 0.55; } }
  const s = m.robs; if (!s) return false; if (s.mode === 'sink' || !s.a) { m.robs = null; m.mode = 'rest'; m.t = 0.6; return false; }
  m.flash = Math.max(0, m.flash); m.wind -= dt; const dx = s.a.x - m.x, dy = s.a.y - 16 - m.y, d = Math.hypot(dx, dy) || 1, v = m.wind > 0 ? 0 : 300; m.face = Math.sign(dx) || m.face; m.mode = m.wind > 0 ? 'warn' : 'act'; m.t = 0.3;
  m.vx = toward(m.vx, dx / d * v, 1500 * dt); m.vy = toward(m.vy, m.wind > 0 ? -40 : dy / d * v, 1500 * dt); m.x += m.vx * dt; m.y = Math.min(floorAt(m.x) - 6, m.y + m.vy * dt); m.run += dt * 16;
  if (d < 13) { const a = s.a; a.mode = 'held'; a.by = m; a.cloud = false; m.holds = a; m.robs = null; m.mode = 'rest'; m.t = 1.4; m.vy = -170; if (near(m.x)) { say(m.x, m.y - 30, 'It stole your arrow!', '#ffb0a0'); sfx.pick(); } }
  return true;
}
// Folds its wings, drops on its prey, and climbs back.
function dive(m, dt) {
  const T = MOBS[m.kind]; if (m.mode === 'walk' && awake() && mobs.some(o => o !== m && !o.dead && MOBS[o.kind].does === 'dive' && ['warn', 'act', 'rest'].includes(o.mode))) m.t = Math.max(m.t, 0.15); // in the boss fight only one of them dives at a time (Arnaud, 2026-12-27, for level 3)
  if (m.mode !== 'act') return false;
  if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
  const over = m.prey?.lift > 9, out = over && wallBefore(m.x)?.x + 30 + T.hw || 0, down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : out ? out + 20 - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 360 : 190;
  m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(floorAt(m.x) - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42;
  if (m.t > 0.3) { const u = m.prey?.lift > 9 && units.includes(m.prey) ? m.prey : null; if (!u) strike(m, 22, 30); else if (!m.struck && Math.hypot(u.x - m.x, u.y - 16 - m.y) < 26) { m.struck = true; hurtUnit(u); m.t = Math.min(m.t, 0.42); } }
  const w = over ? null : wallBefore(m.x); if (w && m.x < w.x + 14 + T.hw) m.x = w.x + 14 + T.hw;
  if (m.t <= 0) { if (m.x < out) m.t = 0.02; else { m.mode = 'rest'; m.t = T.rest; m.goal = null; } } return true;
}
Object.assign(LEVEL, {
  shielded: (m, vx, vy) => m.kind === 'brass' && !(m.bare > 0) && !['act', 'stun'].includes(m.mode) && vx * m.face < 0 && Math.abs(vy) < Math.abs(vx) * 0.55, // level shots from the front ring off, those from a wall or a hill go in
  harm: (m, n) => m.thrown || m.bare > 0 ? n * 2 : n, // helpless in the air and on its back
  mob: (m, dt) => inTheAir(m, dt) || MOBS[m.kind].does === 'dive' && (rob(m, dt) || dive(m, dt)),
  reset() { swells = []; bolts = []; },
  step: dt => stepSwells(dt),
});
