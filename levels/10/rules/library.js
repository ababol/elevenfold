// ElevenFold, level 10, The Library of Silk: what its monsters do with the silk (rules/silk.js). Its places and numbers are in rules/level.js.
const PRESS = {shut: 1.9, open: 1.7}, pressOpen = m => m.gap > 0 || m.mode === 'stun' || m.mode === 'warn' || m.mode === 'act';
LEVEL.shielded = m => m.kind === 'press' && !pressOpen(m);
// Who stands behind a page and has somebody on the other side takes aim through a hole: [lowest, highest] height it can reach.
const REACH = {knight: [10, 58], owl: [50, 122]};
function through(m, T, dt) {
  const [lo, hi] = REACH[m.kind], seen = o => o && Math.abs(o.x - m.x) < 320 && Math.abs(o.x - m.x) > 60, foe = [p, ...targets()].filter(seen).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0], w = wallBefore(m.x), goal = foe || (w && w.hp > 0 && m.x - w.x < 320 ? w : null); if (!goal) return false;
  const g = between(m.x, goal.x)[0]; if (!g || Math.abs(g.x - m.x) > 190) return false;
  m.patience = (m.patience ?? 5.5) - dt; const y0 = foe ? foe.y - 18 : GROUND_Y - 30, h = g.holes.filter(h => h.age > 0.45 && GROUND_Y - h.y > lo && GROUND_Y - h.y < hi && lineFree(m.x, goal.x, h.y)).sort((a, b) => Math.abs(a.y - y0) - Math.abs(b.y - y0))[0];
  if (m.kind === 'owl' && !h || m.patience < 0) return false;
  const dir = Math.sign(goal.x - m.x), dist = Math.abs(g.x - m.x), want = 62, fit = clamp((want - dist) / 8, -1, 1); m.face = dir; m.awake = true; m.behind = true;
  if (m.mode === 'aim') {
    m.vx = toward(m.vx, 0, 900 * dt); m.at = h || m.at; if (T.flies) { m.y += (m.at.y + 10 - m.y) * Math.min(1, dt * 7); m.vy = 0; } else fall(m, dt, 6);
    if (m.t <= 0) { m.mode = 'rest'; m.t = 0.3; m.wait = 1.5 + Math.random() * 1.4; const y = m.at.y; if (m.at.age > 0) { const x = m.x + dir * 14, a = Math.atan2(clamp(y0 - y, -10, 26), Math.abs(goal.x - m.x)); shots.push({x, y: y - Math.tan(a) * (dist - 14), vx: dir * Math.cos(a) * 250, vy: Math.sin(a) * 250, a: Math.atan2(Math.sin(a), dir * Math.cos(a)), quill: true, wall: goal === w ? 1 : 0}); if (near(m.x)) sfx.quill(); } m.at = null; } return true;
  }
  if (m.mode === 'rest' && m.t > 0) return false; m.mode = 'walk';
  if (h && m.wait <= 0 && dist < 110) { m.mode = 'aim'; m.t = 0.62; m.at = h; if (near(m.x)) tone(520, 620, 0.05, 'square', 0.02); return true; }
  m.vx = -dir * fit * T.speed * (Math.abs(want - dist) > 6 ? 1 : 0); if (T.flies) { m.x += m.vx * dt; m.y += ((h ? h.y + 10 : GROUND_Y - T.high) - m.y) * Math.min(1, dt * 3); m.ground = false; m.run += dt * 14; } else { m.vy = Math.min(TUNE.maxFall, m.vy + TUNE.gravity * dt); fall(m, dt, 6); if (Math.abs(m.vx) > 4) m.run += dt * 10; } return true;
}
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; m.behind = false;
  if (m.kind === 'louse') m.flat = pages.some(g => hangs(g) && Math.abs(g.x - m.x) < 24);
  if (m.kind === 'press') { m.gap = m.gap ?? -Math.random() * PRESS.shut; m.gap += (m.gap > 0 ? -1 : 1) * dt; if (Math.abs(m.gap) < dt * 1.01) m.gap = m.wasOpen ? -PRESS.shut : PRESS.open; m.wasOpen = m.gap > 0; }
  if ((m.kind === 'knight' || m.kind === 'owl') && ['walk', 'rest', 'aim'].includes(m.mode)) { if (through(m, T, dt)) return true; if (m.mode === 'aim') { m.mode = 'rest'; m.t = 0.2; m.at = null; } if (!between(m.x, m.x - 200).length) m.patience = 5.5; }
  if (m.kind === 'moth' && (m.mode === 'walk' || m.mode === 'sew')) { // flies to the nearest hole and sews it shut; without one it goes along with the others
    const list = pages.filter(g => hangs(g)).flatMap(g => g.holes.filter(h => h.age > 0).map(h => ({g, h}))).filter(o => Math.abs(o.g.x - m.x) < 420).sort((a, b) => Math.abs(a.g.x - m.x) - Math.abs(b.g.x - m.x)), o = list[0];
    if (o) { const side = Math.sign(m.x - o.g.x) || 1, tx = o.g.x + side * 13, ty = o.h.y + 8 + Math.sin(m.sway * 9) * 5, d = Math.hypot(tx - m.x, ty - m.y); m.face = -side; m.vx = toward(m.vx, clamp((tx - m.x) * 5, -T.speed * 1.25, T.speed * 1.25), 500 * dt); m.vy = toward(m.vy, clamp((ty - m.y) * 5, -110, 110), 500 * dt); m.x += m.vx * dt; m.y += m.vy * dt; m.run += dt * 14; m.ground = false;
      if (d < 12) { m.mode = 'sew'; m.sewn = (m.sewn || 0) + dt; o.h.open = Math.max(0.3, 1 - m.sewn / 1.7); if (m.sewn > 1.6) { o.h.shut = true; o.h.age = -1; m.sewn = 0; m.mode = 'walk'; burst(o.g.x, o.h.y, ['#fff2dd', '#cfa7ff'], 6, 50); } } else { m.mode = 'walk'; m.sewn = 0; } return true; }
    if (m.mode === 'sew') m.mode = 'walk';
  }
  if (T.does === 'dive' && m.mode === 'act') { // folds its wings, drops on its prey, and climbs back
    if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
    const down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 360 : 190;
    m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) strike(m, 22, 30);
    const w = wallBefore(m.x); if (w && m.x < w.x + 14 + T.hw) m.x = w.x + 14 + T.hw;
    if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; m.goal = null; } return true;
  }
  return false;
};
Object.assign(LEVEL, {
  reset: () => resetPages(LEVEL.pages.map(x => ({x}))), steady: silkSteady,
  step(dt) {
    // Carry a rider with the rising back before the next landing test.
    if (nesting(boss)) each(() => { if (p.ground && p.on?.boss && !p.on.arrow) p.y = boss.y - bodyTop(); });
    const wall = edge(1); for (const g of pages) if (!g.boss) g.want = g.x < wall + 40 || rifts.some(r => r.open && Math.abs(r.x - g.x) < 60) ? 1 : 0; stepPages(dt); }, // inside the town the pages are rolled up
});
