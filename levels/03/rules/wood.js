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

/* ---------- the Gate Rook ---------- */
// A bronze rook as high as a house. Its wings stop every arrow; arrows stay in them and carry you. To draw breath it stoops over a grate: then the wind goes right through it, and what you shoot under its wings is blown up into the turbine in its chest. The vent on its back is open then too: jump on it from above.
const GOLEM = {top: 138, half: 60, coreX: 0}, ROOK = {low: 46, core: 66, vent: 20, stab: 128, mid: NESTS[1]};
function calmBoss(x = ROOK.mid) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 1, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, breathing: false, from: x, to: x, taken: 0};
  waves = []; rocks = []; flames = []; gate = null; for (const g of drafts) if (g.boss) { g.held = true; g.mode = 'still'; }
}
function wakeBoss() {
  if (boss.mode !== 'roam' || nextRift()) return; say(boss.x, boss.y - 190, 'It has seen you!', '#ffb0a0'); boss.mode = 'roar'; boss.t = 1.2; if (!calm) shake = 6;
}
function footholds() {
  const stones = slabs.filter(s => s.up > 0.3); if (boss.mode === 'fallen' || boss.mode === 'fly' || Math.abs(p.x - boss.x) > 200) return stones;
  return [...stones, {x: trunkX() - 34, y: boss.y - GOLEM.top, w: 68, boss: true}, ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
}
const nestOf = x => drafts.filter(g => g.boss).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
function arrowMeetsBoss(a) {
  if (boss.mode === 'fallen') return false; const x = a.x - boss.x, up = boss.y - a.y, bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.lift = null; a.fell = 0; a.vx = (x < 0 ? -1 : 1) * 70; a.vy = -90; };
  if (boss.breathing && a.lift?.boss && Math.abs(x) < 30 && up > ROOK.core - 14) { bounce(); if (boss.shut <= 0) hitCore(); else sfx.block(); return true; } // blown up into the turbine
  const mid = a.x - trunkX(); if (Math.abs(mid) < ROOK.vent && up > GOLEM.top - 8 && up < GOLEM.top + 20 && a.vy > Math.abs(a.vx) * 0.4) { const open = boss.breathing && boss.shut <= 0; bounce(); if (open) hitCore(); else sfx.block(); return true; }
  if (a.age < 0.03 || a.lift || !(Math.abs(mid) < GOLEM.half - Math.max(0, up - 95) * 0.6 && up > ROOK.low && up < GOLEM.top)) return false;
  if (boss.mode === 'hop' || boss.mode === 'fly') { bounce(); sfx.block(); return true; }
  sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = TUNE.boss.arrowHold[boss.phase - 1]; if (a.ghost) a.hold = Math.min(a.hold, 5); burst(a.x, a.y, ['#e9c27a', '#8a5a2c'], 5, 50); wakeBoss(); return true;
}
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
function hitCore() {
  const T = TUNE.boss; boss.hits++; boss.taken++; boss.flash = 0.35; boss.shut = 0.6; /* so that a quick player gets two hits a breath, also in the last phase (Arnaud, 2026-12-24) */ sfx.kill(); sfx.caught(); hit(0.12, 8); burst(boss.x, boss.y - ROOK.core, ['#bfe9ff', '#fff', '#5fc8ff'], 34, 210); burst(boss.x, boss.y - 110, ['#e9c27a', '#8a5a2c', '#2f8f87'], 18, 170);
  window.feel?.('core'); each(() => { if (p.y < boss.y - GOLEM.top + 40 && Math.abs(p.x - boss.x) < 90) throwOff(); });
  if (boss.hits < LEVEL.hits[boss.phase - 1]) { if (boss.taken >= T.perBreath) boss.t = Math.min(boss.t, 0.35); return; } boss.hits = 0; waves = []; rocks = [];
  if (boss.phase === 3) return bossFalls();
  boss.lastDraw = boss.t; boss.phase++; boss.breathing = false; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); boss.mode = 'roar'; boss.t = T.change[boss.phase]; boss.turn = 0; shed(); stopBreath(); say(boss.x, boss.y - 190, boss.phase === 2 ? 'It is angry!' : 'One of its wings is broken!', '#ffb0a0');
}
function stopBreath() { boss.breathing = false; for (const g of drafts) if (g.boss && g.mode !== 'still') { g.mode = 'still'; g.t = 9; } }
function bossFalls() {
  window.feel?.('fall'); stopBreath(); for (const m of mobs) m.mode = 'flee'; boss.y = GROUND_Y; boss.mode = 'fallen'; boss.crumble = 1.6; shed();
  // The way on is the rook's own nest, on the road just past it. The shared rules ask for steps: here they lie deep under the ground.
  const x = Math.min(Math.max(boss.x + 170, p.x + 130), WORLD.max - 130), steps = [...Array(6)].map(() => ({x, y: 900, w: 1, h: 1}));
  gate = {x, y: GROUND_Y, steps, foot: x - 60, lift: false, open: false}; buildLand(); chestLoot({x: x - 190, y: 120, q: BEST}); dropCoins(x - 170, 130, 12);
}
function gustAlong(both) { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; for (const d of both ? [-1, 1] : [boss.face]) waves.push({x: boss.x + d * 46, from: boss.x, d, own: true}); burst(boss.x + boss.face * 60, 300, ['#fff', '#d9e6ea', '#c98d45'], 18, 170); }
function featherRain() { // steel feathers from above, aimed around her: shoot them, catch one, or step between the circles
  const n = 3 + boss.phase; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 62, LEFT, WORLD.max - 10), t = 1.15 + i * 0.09, y = 40; rocks.push({feather: true, own: true, x: goal - boss.face * 40, y, goal, vx: boss.face * 40 / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); }
}
function stab() {
  boss.stabbed = 0.25; let parried = false; each(() => {
    const dx = (p.x - boss.x) * boss.face; if (!(dx > 10 && dx < ROOK.stab && p.y > GROUND_Y - 58)) return; if (p.catching <= 0) return hurtPlayer(boss.x);
    window.feel?.('parry'); parried = true; p.catching = 0; boss.flinch = 1.5; boss.t = 1.6; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766');
  });
  if (parried) return;
  for (const u of targets()) if ((u.x - boss.x) * boss.face > 10 && (u.x - boss.x) * boss.face < ROOK.stab) hurtUnit(u); if (!calm) shake = 5;
}
// Every attack is announced by the body alone, long enough to read (Arnaud, 2026-12-24: "not by ui/hue indicator but more by a boss movement"): the modes ending in Warn, and boss.dive before the low pass.
function hopTo(x) { const b = boss; b.mode = 'hopWarn'; b.t = TUNE.boss.hopWarn; b.to = x; b.face = Math.sign(x - b.x) || b.face; }
function hopNow() { const b = boss; b.mode = 'hop'; b.t = TUNE.boss.hop; b.from = b.x; each(() => { if (p.on?.boss) throwOff(); }); shed(); }
// It takes off, turns behind her, comes back over her head and lands on a grate near her, where it breathes in at once. Steel feathers fall from it on the way. (Arnaud, 2026-12-24: "it should fly around sometimes")
function flyOff() {
  const b = boss, T = TUNE.boss, d = Math.sign(p.x - b.x) || b.face, keep = x => clamp(x, NESTS[0] - 260, WORLD.max - 70), list = NESTS.filter(x => Math.abs(x - p.x) > 70).sort((x, y) => Math.abs(x - p.x) - Math.abs(y - p.x)), near = list.slice(0, 2).filter(x => Math.abs(x - p.x) < 340);
  each(() => { if (p.on?.boss) throwOff(); }); shed(); b.mode = 'fly'; b.t = T.fly; b.drop = 0.9; b.dive = b.low = 0; b.way = [b.x, keep(p.x + d * 250), keep(p.x - d * 230), near.length ? pick(near) : list[0]];
}
const landed = () => each(() => { if (Math.abs(p.x - boss.x) < 52 && p.y > GROUND_Y - 60) hurtPlayer(boss.x); });
function fly(dt) {
  const b = boss, T = TUNE.boss, k = clamp(1 - b.t / T.fly, 0, 1), i = Math.min(2, Math.floor(k * 3)), u = k * 3 - i, s = u * u * (3 - 2 * u), was = b.x, up = Math.min(1, k / 0.16, (1 - k) / 0.15);
  b.x = b.way[i] + (b.way[i + 1] - b.way[i]) * s; const low = b.phase > 1 ? Math.max(0, 1 - Math.abs(k - 0.5) / 0.15) : 0; // from the second phase on it comes back low, straight at her: roll through it
  b.low = low; b.dive = b.phase > 1 ? clamp((k - 0.35) * T.fly / T.diveWarn + 1, 0, 1) * (k < 0.5 ? 1 : 0) : 0; // for the picture: dive grows from 0 to 1 before it comes down at her
  b.y = GROUND_Y - up * up * (3 - 2 * up) * (T.flyHigh + Math.sin(k * 21) * 5 - low * low * (3 - 2 * low) * 66); if (low > 0.3 && p.dodge <= 0 && Math.abs(p.x - b.x) < 44 && p.y > b.y - 96) hurtPlayer(b.x); if (Math.abs(b.x - was) > 40 * dt) b.face = Math.sign(b.x - was);
  if ((b.drop -= dt) <= 0 && k < 0.8) { b.drop = [0.8, 0.62, 0.5][b.phase - 1]; const t = 0.95, y = b.y - 50, goal = clamp(b.x + b.face * 30, LEFT, WORLD.max - 10); rocks.push({feather: true, own: true, x: goal - b.face * 30, y, goal, vx: b.face * 30 / t, vy: (300 - y - 0.5 * T.rockGravity * t * t) / t}); }
  if (b.t <= 0) { b.x = b.way[3]; b.y = GROUND_Y; b.face = Math.sign(p.x - b.x) || b.face; gustAlong(true); landed(); breatheIn(); }
}
function breatheIn() {
  const b = boss, T = TUNE.boss; b.mode = 'stoop'; b.t = T.stoop; each(() => { if (p.on?.boss && p.y > b.y - GOLEM.top + 4) throwOff(); }); b.long = b.phase === 1 && !b.hits ? T.breath[0] + 1.2 : T.breath[b.phase - 1]; callDraft(nestOf(b.x), T.stoop + 0.15, b.long); // longer until the first hit, so there is time to understand it
}
function stepBoss(dt) {
  if (!dt && boss.mode === 'roar' && boss.phase > 1) return;
  const T = TUNE.boss, b = boss, was = b.x; b.flash = Math.max(0, b.flash - dt); b.shut = b.breathing ? Math.max(0, b.shut - dt) : 1; b.slammed = Math.max(0, b.slammed - dt); b.stabbed = Math.max(0, (b.stabbed || 0) - dt); b.t -= dt;
  if (b.mode === 'roam') { if (Math.abs(p.x - b.x) < T.sight) wakeBoss(); if (b.mode === 'roam' && b.t <= 0) { b.t = 4 + Math.random() * 3; b.face *= -1; } return; }
  stepSweep(dt); if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; if (dt && b.crumble > 0 && Math.random() < 0.3) burst(b.x + (Math.random() - 0.5) * 160, 312 - Math.random() * 130 * b.crumble / 1.6, ['#e9c27a', '#8a5a2c', '#2f8f87', '#fff'], 4, 80);
    climbOut(); return;
  }
  b.away = heroes().every(q => Math.abs(q.x - b.x) > 760) ? b.away + dt : 0; if (b.away > T.losesYou) { shed(); stopBreath(); say(p.x, p.y - 60, 'The Gate Rook lost sight of you'); return calmBoss(b.x); }
  if ((b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['chick'], ['chick', 'kite'], ['chick', 'kite', 'needle']][b.phase - 1]), clamp(b.x + (Math.sign(b.x - p.x) || 1) * (190 + i * 90), LINES[LAST] + 60, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#d9e6ea'], 14, 110); } }
  const gap = p.x - b.x, look = () => { if (Math.abs(gap) > 24) b.face = Math.sign(gap); };
  if (b.mode === 'roar') {
    if (b.phase === 3 && b.arm && b.t <= T.change[3] - T.breakAt) {
      b.arm = false; b.lostAt = b.x + b.face * 172; b.lostFace = b.face;
    }
    if (b.t <= 0) { b.mode = 'idle'; b.t = 0.6; }
  }
  else if (b.mode === 'idle') {
    look(); if ((b.flinch = Math.max(0, (b.flinch || 0) - dt)) > 0 && (b.stall = (b.stall || 0) + dt) < 0.5) b.t = Math.max(b.t, 0.2); // the soldiers' arrows make it flinch, but may not keep it from its next move
    if (b.t <= 0) { b.stall = 0; b.turn++; const n = (b.turn - 1) % 5; // attack, breath, flight and breath, attack, breath: never more than one attack between two chances to hurt it
      if (n === 2 || n % 3 === 1 && Math.abs(gap) > 330) { b.mode = 'flyWarn'; b.t = T.flyWarn; }
      else if (n % 3 === 1) breatheIn();
      else if (b.phase > 2 && n === 0 && Math.abs(gap) < T.sweepReach) { b.mode = 'sweepWarn'; b.t = T.sweepWarn; } // once in every round
      else if (Math.abs(gap) > 260 || b.phase > 1 && Math.random() < 0.3) { const list = NESTS.filter(x => Math.abs(x - b.x) > 40).sort((x, y) => Math.abs(x - p.x) - Math.abs(y - p.x)); hopTo(b.phase < 3 ? list[0] : pick(list)); }
      else if (Math.abs(gap) < ROOK.stab && !p.on?.boss && Math.random() < 0.65) { b.mode = 'stabWarn'; b.t = T.stabWarn; }
      else if (b.phase > 1 && Math.random() < 0.5) { b.mode = 'rainWarn'; b.t = T.rainWarn; }
      else { b.mode = 'beatWarn'; b.t = T.beatWarn; } } }
  else if (b.mode === 'hop') { const k = clamp(1 - b.t / T.hop, 0, 1); b.x = b.from + (b.to - b.from) * k * k * (3 - 2 * k); b.y = GROUND_Y - Math.sin(k * Math.PI) * 84; if (b.t <= 0) { b.x = b.to; b.y = GROUND_Y; gustAlong(true); landed(); b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } }
  else if (b.mode === 'hopWarn') { if (b.t <= 0) hopNow(); }
  else if (b.mode === 'flyWarn') { if (b.t <= 0) flyOff(); }
  else if (b.mode === 'fly') fly(dt);
  else if (b.mode === 'stoop') { if (b.t <= 0) { b.mode = 'breathe'; b.t = b.long + 0.1; b.breathing = true; b.shut = 0; b.taken = 0; } }
  else if (b.mode === 'breathe') { if (b.t <= 0) { b.breathing = false; b.mode = 'beatWarn'; b.t = T.beatWarn * 0.8; b.full = true; } } // what it drew in comes out again, both ways
  else if (b.mode === 'stabWarn') { if (b.t > 0.2) look(); if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[b.phase - 1]; stab(); } }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[2] + T.sweep; sweep(); } }
  else if (b.mode === 'rainWarn') { if (b.t <= 0) { featherRain(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.5; } }
  else if (b.mode === 'beatWarn') { if (b.t <= 0) { gustAlong(b.full || b.phase === 3); b.full = false; b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } }
  if (state !== 'play') return; const moved = b.x - was; if (moved) b.step += Math.abs(moved);
  b.onTop = b.mode !== 'roar' && p.on?.boss && p.y < b.y - GOLEM.top + 4 ? b.onTop + dt : 0; if (b.onTop > T.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
  if (b.breathing && p.vy > 60 && p.dodge <= 0 && Math.abs(p.x - trunkX()) < 19 && p.y > b.y - GOLEM.top - 14 && p.y < b.y - GOLEM.top + 6 && b.shut <= 0) hitCore();
}
function devBoss(phase) { calmBoss(BOSS_HOME - 60); boss.phase = phase; boss.mode = 'idle'; boss.t = 2.5; boss.dir = -1; if (phase === 3) { boss.arm = false; boss.lostAt = boss.x + 60; } } // the developer menu starts a part of the fight

/* ---------- simple phone controls: Sella shoots by herself ---------- */
Object.assign(LEVEL, {
  aims: 'At the Gate Rook she shoots under its wings while it breathes in', warns: ['beatWarn', 'stabWarn', 'rainWarn', 'hopWarn', 'flyWarn', 'diveWarn', 'sweepWarn'],
  // A low shot that reaches the wind under it without touching the wings. Null while it is not breathing in.
  aim({fly}) {
    const b = boss; if (!b.breathing || b.shut > 0.1 || b.t < 0.3) return null; const g = nestOf(b.x), side = Math.sign(g.x - p.x) || 1;
    const meets = (x, y) => Math.abs(x - g.x) < DRAFT.half - 6 && y < GROUND_Y - 2 ? 'wind' : y > GROUND_Y - 2 || Math.abs(x - trunkX()) < GOLEM.half + 6 && b.y - y > ROOK.low - 4 ? 'lost' : null;
    for (let i = 0; i < 24; i++) { const up = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.05, a = side > 0 ? up : Math.PI - up; if (fly(a, meets) === 'wind') return a; } return null;
  },
});
