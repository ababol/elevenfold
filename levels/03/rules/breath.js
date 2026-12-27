// What the wood does in the second and third part of the fight. The floor stands on bellows, and its wind turns everything upwards.
// 2: THE WOOD BREATHES IN. Slabs of the road float on columns of wind and rise and sink with the breath. They carry her, keep her off the road when the gust runs along it, and catch the feathers that fall on them.
// 3: INSIDE THE LUNG. The trunks close over the road like ribs and the whole place breathes: in, and the wind pulls her towards the hydra and the thorns out of the road; out, and it blows her away.
const SLABS = {low: 46, step: 26, bob: 13, rise: 2.2, sink: 1.6};
const LUNG = {time: 5.2, pull: 46}; // one breath in and out, seconds; how hard it pulls, px a second
let slabs = [], quills = [], lung = 0; // lung: -1 blowing out ... 1 drawing in
function roadLayout() { // around the rook's own grates, never over one: arrows go up there
  const wide = [64, 84, 64, 84, 64], at = [NESTS[0] - 240, NESTS[0] - 122, ...NESTS.slice(1).map((x, i) => (x + NESTS[i]) / 2), NESTS.at(-1) + 118]; return at.filter(x => x < WORLD.max - 50).map((x, n) => ({x: x - wide[n] / 2, w: wide[n], n, up: 0, y: GROUND_Y, slab: true}));
}
const slabTop = s => { const h = SLABS.low + (s.n * 2 % 3) * SLABS.step + Math.sin(now * 1.35 + s.n * 1.9) * SLABS.bob * (boss.breathing ? 1.5 : 1); return GROUND_Y - s.up * h; };
function stepBreath(dt) {
  const on = awake() && boss.phase > 1; if (dt && on && !slabs.length) slabs = roadLayout();
  for (const s of slabs) { const e = s.up; const down = (['stoop', 'breathe'].includes(boss.mode) || Math.abs(s.x + s.w / 2 - boss.x - (boss.phase === 2 ? boss.face * 45 : 0)) < s.w / 2 + 75) && !heroes().some(q => q.on === s); /* they sink while the hydra breathes in, so that nothing hides its heads, and none rises through its body */ s.up = toward(s.up, on && !down ? 1 : 0, dt / (down ? 0.85 : on ? SLABS.rise : SLABS.sink)); s.y = slabTop(s); if (p.on === s) p.y = s.y; if (!e && s.up && near(s.x)) burst(s.x + s.w / 2, GROUND_Y - 4, ['#8c93a3', '#5d6472', '#d9e6ea'], 12, 120); }
  if (!on) { slabs = slabs.filter(s => s.up > 0); if (boss.mode === 'roam' || boss.mode === 'fallen') quills = []; }
  lung = toward(lung, on && boss.phase === 3 && !['roar', 'stoop', 'breathe', 'reel'].includes(boss.mode) /* she stands still to aim */ ? Math.sin(now * Math.PI * 2 / LUNG.time) : 0, dt * 2);
  if (on) {
  // steel feathers: they stop on a slab, and in the last phase those in the road are pulled up again
  for (const r of rocks) { if (r.up || !r.feather) continue; const s = slabs.find(s => s.up > 0.6 && r.x > s.x && r.x < s.x + s.w && r.y >= s.y && r.y < s.y + 24); if (s) { r.gone = true; continue; } if (r.y > 296 && boss.phase === 3 && !r.lies) { r.lies = true; quills.push({x: r.x, t: TUNE.boss.stay}); } }
  for (const q of quills) if ((q.t -= dt) <= 0) { q.gone = true; rocks.push({feather: true, own: true, up: true, x: q.x, y: 298, goal: q.x, vx: 0, vy: -60}); }
  for (const r of rocks) if (r.up) { r.vy -= (TUNE.boss.rockGravity + 900) * dt; if (r.y < 20) r.gone = true; }
  quills = quills.filter(q => !q.gone);
  }
}
// The lung pulls her in and blows her away.
function breathOnHer(dt) { if (lung && p.dodge <= 0 && Math.abs(p.x - boss.x) > 30) p.x = clamp(p.x + Math.sign(boss.x - p.x) * lung * LUNG.pull * (p.ground ? 0.6 : 1) * dt, LEFT, WORLD.max - 8); }
const stuck = () => quills.map(q => ({x: q.x, y: 300, vx: 0, vy: 1, stuck: true, shake: q.t < 0.45})); // for the picture: the feathers that stand in the road, shaking before they are pulled up
