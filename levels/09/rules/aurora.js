// The monsters of Aurora Works (their numbers are in rules/level.js): the saw and the anvil are armoured in front, rats run along the teeth in front of the road, bats hang from bare branches.
for (const k of ['magnet', 'jam', 'chop', 'flap']) sfx[k] ??= () => {}; // the real sounds are in own.js
LEVEL.shielded = (m, vx, vy) => {
  if (['act', 'stun', 'rest'].includes(m.mode) && m.kind !== 'saw' || m.mode === 'stun') return false;
  if (m.kind === 'saw') return ['warn', 'act'].includes(m.mode) && vx * m.face < 0 && Math.abs(vy) < Math.abs(vx) * 0.8;
  return m.kind === 'anvil' && m.mode !== 'warn' && vx * m.face < 0 && Math.abs(vy) < Math.abs(vx) * 0.8;
};
LEVEL.hidden = m => m.rim === 'teeth';
const TEETH = {z: 3.4, y: 16, speed: 1.75, hop: 0.5, behind: 78};
// A rim rat leaves the road for the teeth, runs past you, waits a moment, and jumps up behind you. m.lane: how far towards us it is, in metres.
function rimRat(m, dt) {
  const T = MOBS.rat, out = p.x > edge(1) + 60 && state === 'play';
  if (!m.rim) { if (!m.sly && out && m.mode === 'walk' && m.ground && (m.awake || m.hunts || m.raid) && Math.abs(m.x - p.x) < 330 && Math.abs(m.x - p.x) > 130) { m.sly = true; if (Math.random() < 0.5) { m.rim = 'down'; m.k = 0; m.to = Math.sign(p.x - m.x) || -1; } } return false; }
  m.t = Math.max(m.t, 0); m.mode = 'walk'; m.face = m.rim === 'up' ? -m.to : m.to;
  if (m.rim === 'down') { m.k += dt / TEETH.hop; m.x += m.to * 80 * dt; }
  else if (m.rim === 'teeth') { m.x += m.to * T.speed * TEETH.speed * dt; m.run += dt * 17; m.late = (m.late || 0) + dt; const past = (m.x - p.x) * m.to; if (!out || past > TEETH.behind || m.late > 6) { if (m.x < edge(1) + 40) m.x = edge(1) + 40; m.rim = 'up'; m.k = 0; if (near(m.x)) tone(620, 880, 0.12, 'square', 0.03); burst(m.x, GROUND_Y + 8, ['#ffd766', '#fff'], 5, 80); } }
  else { m.k += dt / (TEETH.hop + 0.12); m.x -= m.to * 46 * dt; }
  const k = Math.min(1, m.k), on = m.rim === 'down' ? k : m.rim === 'up' ? 1 - k : 1; m.lane = TEETH.z * on; m.y = GROUND_Y + TEETH.y * on - (m.rim === 'teeth' ? 0 : Math.sin(k * Math.PI) * 34); m.vx = m.vy = 0;
  if (m.k >= 1) { if (m.rim === 'down') { m.rim = 'teeth'; m.k = 0; } else if (m.rim === 'up') { m.rim = null; m.lane = 0; m.y = GROUND_Y; m.ground = true; m.mode = 'rest'; m.t = 0.3; m.awake = true; } }
  return true;
}
const BRANCH = 128; // how high the bats hang
function perch(m) { // the nearest free branch, for a bat that lives out here
  if (m.perch !== undefined) return m.perch; const x = BRANCHES.filter(x => x > edge(1) + 60 && !mobs.some(o => o !== m && o.perch === x)).sort((a, b) => Math.abs(a - m.x) - Math.abs(b - m.x))[0]; return m.perch = x !== undefined && Math.abs(x - m.x) < 460 ? x : null;
}
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; m.was = m.x; if (m.hoist) return liftedMob(m,dt); if (m.kind === 'rat') return rimRat(m, dt);
  if (m.kind !== 'bat') return false;
  if (m.home && !m.awake && !m.wave && !m.raid && !m.hunts && !awake() && perch(m)) { // hanging: it drops when you stand below it, or when you come for an arrow nearby
    m.hang = true; m.x = m.spawnX = m.perch; m.y = GROUND_Y - BRANCH + 14; m.vx = m.vy = 0; const close = Math.abs(p.x - m.x), greedy = close < 190 && arrows.some(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 60);
    if (close < 46 || greedy) { m.awake = true; m.hang = false; m.mode = 'warn'; m.t = 0.45; m.prey = p; if (near(m.x)) sfx.flap(); } return true;
  }
  m.hang = false; if (m.mode !== 'act') return false; // it folds its wings, drops on its prey, and climbs back
  return swoop(m, T, dt);
};
