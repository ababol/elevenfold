// Level 3, The Breathing Wood: what its birds, its wind and its boss do. The numbers are in level.js.
// THE RULE OF THE FLOOR: when a grate blows, air goes straight up (updraft.js). Arrows turn up, hang and fall. Sella rides it when she jumps. The wind also undoes every monster: chicks float, a needlebeak loses its guard, a hen's roof flies open.
const NESTS = LEVEL.grates.filter(g => g.boss).map(g => g.x);

/* ---------- monsters ---------- */
const roofed = (x, y) => mobs.find(m => m.kind === 'hen' && !m.dead && !hatOff(m) && Math.abs(x - m.x) < 48 && y > m.y - 60 && y < m.y - 40), hatOff = m => m.open > 0 || m.mode === 'stun' || m.mode === 'act';
LEVEL.shielded = (m, vx, vy) => {
  if (m.kind === 'needle') { if (m.bare > 0 || vx * m.face >= 0 || Math.abs(vy) > Math.abs(vx) * 0.9 || ['warn', 'act', 'stun'].includes(m.mode)) return false; m.bare = 1.3; return true; } // the first arrow bounces off and throws its head up
  if (m.kind === 'hen') return !hatOff(m) && !(vy < -Math.abs(vx) * 0.5);
  return false;
};
LEVEL.mob = (m, dt) => {
  const g = draftAt(m.x, m.y - 4, DRAFT.half + 8), T = MOBS[m.kind]; m.bare = Math.max(0, (m.bare || 0) - dt); m.open = Math.max(0, (m.open || 0) - dt);
  if (g && m.kind === 'needle') m.bare = 0.7; if (g && m.kind === 'hen') { if (!m.open && near(m.x)) burst(m.x, m.y - 50, ['#fff', '#d9e6ea', '#c98d45'], 10, 120); m.open = 1.1; }
  if (T.light && (g || m.floats)) { // a chick has no weight: it floats, kicking, until the wind stops
    if (g) { m.floats = true; m.mode = 'stun'; m.t = 0.5; m.vx = clamp((g.x + Math.sin(m.sway * 2 + m.spawnX) * 14 - m.x) * 3, -60, 60); m.vy = clamp((GROUND_Y - 96 - Math.sin(m.sway * 3 + m.spawnX) * 18 - m.y) * 3, -210, 60); m.x += m.vx * dt; m.y += m.vy * dt; m.ground = false; return true; }
    if (m.ground) { m.floats = false; m.t = 0.45; }
  }
  if (T.does === 'dive' && m.mode === 'walk' && awake() && mobs.some(o => o !== m && !o.dead && MOBS[o.kind].does === 'dive' && ['warn', 'act', 'rest'].includes(o.mode))) m.t = Math.max(m.t, 0.15); // in the boss fight only one of them dives at a time, the others wait until it is up again (Arnaud, 2026-12-27: "one at a time is ok")
  if (T.does === 'dive' && m.mode === 'act') { // folds its wings, drops on its prey, and climbs back
    if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
    const over = m.prey?.lift > 9, out = over && wallBefore(m.x)?.x + 30 + T.hw || 0, down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : out ? out + 20 - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 360 : 190;
    m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(GROUND_Y - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) { const u = m.prey?.lift > 9 && units.includes(m.prey) ? m.prey : null; if (!u) strike(m, 22, 30); else if (!m.struck && Math.hypot(u.x - m.x, u.y - 16 - m.y) < 26) { m.struck = true; hurtUnit(u); m.t = Math.min(m.t, 0.42); } }
    const w = over ? null : wallBefore(m.x), line = w ? w.x : 0; if (w && m.x < line + 14 + T.hw) m.x = line + 14 + T.hw;
    if (m.t <= 0) { if (m.x < out) m.t = 0.02; else { m.mode = 'rest'; m.t = T.rest; m.goal = null; } } return true;
  }
  return false;
};

/* ---------- the wind and everything it takes along ---------- */
LEVEL.reset = () => { slabs = []; quills = []; lung = 0; resetDrafts(LEVEL.grates); for (const g of drafts) g.held = g.boss; };
LEVEL.step = dt => { const wall = edge(1); for (const g of drafts) if (!g.boss) g.shut = g.x < wall || awake() && g.x > LINES[LAST]; /* in the fight only its own grates blow */ stepDrafts(dt); stepBreath(dt); }; // inside the town the keepers cover the grates with boards
LEVEL.player = dt => { liftPlayer(dt); breathOnHer(dt); };
const bounce = (s, dt) => { if (s.vy > 0 && !s.lift && roofed(s.x, s.y)) { burst(s.x, s.y, ['#fff', '#c98d45'], 5, 60); if (near(s.x)) sfx.block(); return true; } };
LEVEL.fly = (a, dt) => { if (bounce(a, dt)) { if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx = (Math.random() - 0.5) * 120; a.vy = -120; a.fell = 0; } return true; } return liftArrow(a, dt); };
LEVEL.shot = (s, dt) => { if (s.ally && bounce(s, dt)) { s.gone = true; return true; } return liftShot(s, dt); };
