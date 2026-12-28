// Bubble Trench: what its monsters do that others don't, and what the shared rules ask while she plays.
// THE RULE OF THE FLOOR is in rules/bubbles.js. It matters because of the Sail Slug: its fin stops every low shot, for itself and for all who walk behind it. A bubble lifts your arrow over it.

/* ---------- the sail of a slug: a plate that stands up on its back ---------- */
const FIN = {high: 66, at: 6};
const finDown = m => m.fold > 0 || ['warn', 'act', 'stun'].includes(m.mode);
// Stops what crosses the plate from the slug's front. Over the top, from behind, or while it is folded, everything passes.
function meetsFin(a, dt) {
  if (a.freed > 0 && a.y < GROUND_Y - FIN.high + 4) return false;
  for (const m of mobs) { if (m.kind !== 'slug' || m.dead || finDown(m) || a.vx * m.face >= 0) continue; const x = m.x + m.face * FIN.at, next = a.x + a.vx * dt; if ((a.x - x) * (next - x) > 0 || a.y < m.y - FIN.high || a.y > m.y) continue;
    m.ring = 0.3; if (near(m.x)) sfx.block(); burst(x, a.y, ['#ffbd5b', '#fff0e3'], 5, 70); return m; }
  return false;
}
LEVEL.shielded = (m, vx, vy) => false;
LEVEL.fly = (a, dt) => {
  if (!a.fell) { const m = meetsFin(a, dt); if (m) { if (a.freed > 0) m.fold = 1.6; if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx *= -0.12; a.vy = -120; a.freed = 0; } return true; } }
  if (awake()) { if (a.freed > 0) helpAim(a, dt); else if (!a.fell) lifted(a); }
  return bubbleArrow(a, dt);
};
LEVEL.shot = (s, dt) => {
  if (s.ally) { if (s.dmg < 3 && meetsFin(s, dt)) { s.gone = true; return true; } return false; }
  return bubbleShot(s);
};
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; m.fold = Math.max(0, (m.fold || 0) - dt); m.ring = Math.max(0, (m.ring || 0) - dt);
  if (bubbleMob(m, dt)) return true;
  if (T.does === 'dive' && m.mode === 'act') { // banks, drops on its prey, and climbs back
    if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
    const down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 370 : 190;
    m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) strike(m, 22, 30);
    const w = wallBefore(m.x), line = w ? w.x : 0; if (w && m.x < line + 14 + T.hw) m.x = line + 14 + T.hw;
    if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; m.goal = null; } return true;
  }
  return false;
};
// The bang of a bubble wakes the fleas that sleep near it: they jump.
LEVEL.popped = (b, how) => { if (awake() && b.arrow) b.arrow.lift = b.lift || how === 'jump' || heroes().some(highUp); if (how === 'jump' || b.lift) for (const q of bubbles) if (q.fuse > 0) q.lift = true; if (Math.abs(b.x - p.x) < 420) for (const m of mobs) if (m.kind === 'flea' && !m.inside && m.home && !m.awake && Math.abs(m.x - b.x) < 170 && m.ground) { m.awake = true; m.vy = -330; m.mode = 'walk'; m.leap = Math.sign(p.x - m.x) * 60; } };

/* ---------- hooks ---------- */
Object.assign(LEVEL, {
  reset: () => resetBubbles(LEVEL.springs),
  step(dt) { // inside the town planks lie over the springs. Those of the boss wait until somebody is close, and in the fight the bubbles come from fightBubbles
    const wall = edge(1), fight = awake(); for (const g of springs) { if (!g.boss) g.shut = g.x < wall; else g.held = fight || heroes().every(q => Math.abs(q.x - g.x) > 520); } stepBubbles(dt);
    if (LEVEL.volley()) for (const a of arrows) if (!a.ghost && a.mode === 'stuck' && a.age > QUICK.lies) comeBack(a);
  },
  player(dt) { if (p.ground) p.lofty = false; bubblePlayer(); quickQuiver(dt); },
  arrow: a => a.mode === 'bubble', keeps: a => a.mode === 'bubble', // a bubble moves its arrow and keeps it
  volley: () => awake() && boss.mode !== 'fallen',
});
// Against the boss she never waits for arrows (Arnaud, 24 December 2026: "we should be able to fire more than 1 arrow at once". Their recorded play: 10 s with an empty quiver): the quiver fills by itself, and what lies around flies back at once.
const QUICK = {grow: 0.3, lies: 1.2};
function quickQuiver(dt) { if (!LEVEL.volley()) return; if (p.arrows >= K.quiver) p.quick = 0; else if ((p.quick = (p.quick || 0) + dt) > QUICK.grow) { p.quick = 0; p.arrows++; } p.arrows = Math.min(p.arrows, K.quiver + 3); }
