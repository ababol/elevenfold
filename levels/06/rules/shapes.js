// ElevenFold, level 6: the second and third shape of the Long Whisker. Loaded after whisker.js, which holds the first shape, the birds' lure and everything the shapes share.
// 2, the Lantern Moon: it ate the moon and swims through the air. It can be hurt when it lies on the boats after a fall, when it breathes in, and when a bird passes below its nose (it swoops down for it).
// 3, the Living Ink: the world is a print. Its brush whiskers paint what it attacks with: waves that roll along the boats and strokes that fly. It can be hurt while it drinks, and when a wet bird washes it.
// b.high = how far it is above the boats, in px. b.shape = what it looks like. turned = how far the world has changed, for the picture (0 to 1): the moon is gone, everything is a print, and the print spreads from x.
const turned = {moon: 0, print: 0, x: 0};
const AIR = ['rake', 'drop', 'lamp', 'inhale'], INK = ['paint', 'suck', 'bolt', 'dive', 'suck'];
let strokes = []; // the flying strokes of ink: {x, y, d}
// 0 to 1: how close the lantern is to crashing down. The picture turns it and the boards under it red (Arnaud, 24 December 2026, 18:29 UTC).
const crashing = () => boss.shape === 2 ? boss.mode === 'dropWarn' ? clamp((1 - boss.t / boss.length) * 2.2, 0, 1) : boss.mode === 'drop' ? 1 : 0 : 0;
const mouthAt = () => boss.shape === 2 ? {x: boss.x + boss.face * 90, y: boss.y - 40} : {x: boss.x + boss.face * 34, y: boss.y - 44};
const setShape = n => { boss.shape = n; };
/* the arrows and the player that are on it move along */
function moveBoss(x, high) { const b = boss, dx = x - b.x, y = GROUND_Y - high, dy = y - b.y; b.x = x; b.high = high; b.y = y; for (const a of arrows) if (a.mode === 'planted') { a.x += dx; a.y += dy; } if (p.on?.boss) { p.x += dx; p.y += dy; } }
const moonHolds = () => boss.high > 12 || !bossUp() || Math.abs(p.x - boss.x) > 240 ? [] : [{x: boss.x - 62, y: boss.y - GOLEM.top, w: 124, boss: true}, ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
function arrowMeetsMoon(a) {
  const b = boss; if (a.age < 0.03 || b.mode === 'fallen' || b.mode === 'swallow' && b.t > 1.2) return false;
  const loose = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = (a.x < b.x ? -1 : 1) * 70; a.vy = -90; }, m = mouthAt();
  if (mouthOpen() && Math.hypot(a.x - m.x, a.y - m.y) < 27 && (a.vx * b.face <= 0 || a.vy < 0)) { loose(); if (b.shut <= 0) hitCore(); else clang(a); return true; }
  const dx = (a.x - b.x) / 92, dy = (a.y - (b.y - 46)) / 44; if (dx * dx + dy * dy > 1) return false;
  clang(a); if (!b.high || ['float', 'lying', 'gulp', 'hurt', 'inhale'].includes(b.mode)) { a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = TUNE.boss.arrowHold[1]; if (a.ghost) a.hold = Math.min(a.hold, 3); burst(a.x, a.y, ['#ffe9a8', '#ffb65a'], 5, 50); } else loose(); return true;
}
/* ---------- from one shape to the next ---------- */
const changingFish = () => boss.mode === 'swallow' || boss.mode === 'pour';
function changeShape() { // called by hitCore when a phase is over: it can't be hurt, and it hurts nobody
  const b = boss; b.struckPose = b.mode; b.struckOpen = b.open; if (b.phase === 2) { b.mode = 'swallow'; b.t = b.length = TUNE.boss.swallow; say(b.x, b.y - 130, 'It swallows the moon!', '#ffe9a8'); } else { b.mode = 'pour'; b.t = b.length = TUNE.boss.pour; turned.x = b.x; b.from = b.x; b.fell = b.high; b.to = HOLES.slice().sort((x, y) => Math.abs(x - b.x) - Math.abs(y - b.x))[0]; say(b.x, b.y - 130, 'The lantern tears!', '#ffb0a0'); }
}
/* ---------- 2: the Lantern Moon ---------- */
function rakeAt() { const b = boss, T = TUNE.boss, n = Math.floor((b.length - b.t) / T.rake), k = ((b.length - b.t) % T.rake) / T.rake; return {n, x: b.x + b.face * (n % 2 ? 1 - k : k) * T.rakeReach}; } // where the whiskers sweep the boards: out, and back
function spitLamps() { const b = boss, n = TUNE.boss.lamps, m = mouthAt(); for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 74, LEFT, WORLD.max - 10), t = 1.5 + i * 0.12; rocks.push({fire: true, lamp: true, own: true, unseen: true, x: m.x, y: m.y, goal, vx: (goal - m.x) / t, vy: (302 - m.y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } if (!calm) shake = 3; }
// No wave after the fall: she had just run out from under it, and that was one attack right after the other (Arnaud, 2026-12-28).
function hitsBoats() { const b = boss; b.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 9; splash(b.x - 70, 3); splash(b.x + 70, 2); burst(b.x, 304, ['#fff', '#ffe9a8', '#6db6ff'], 26, 190); each(() => { if (Math.abs(p.x - b.x) < 84 && p.y > GROUND_Y - 86 && !p.on?.boss) hurtPlayer(b.x); }); for (const u of targets()) if (Math.abs(u.x - b.x) < 90) hurtUnit(u); }
function stepLantern(dt) {
  const T = TUNE.boss, b = boss, set = (mode, t) => { b.mode = mode; b.t = b.length = t; }, float = (more = 0) => set('float', T.floatGap + more), gap = p.x - b.x, look = () => { if (Math.abs(gap) > 30) b.face = Math.sign(gap); };
  const swim = (x, high, fast = T.follow, rise = 2.6) => moveBoss(toward(b.x, clamp(x, HOLES[0] - 170, HOLES[2] + 150), fast * dt), b.high + (high - b.high) * Math.min(1, rise * dt)), beside = () => p.x - (Math.sign(gap) || -b.face) * T.near;
  if (b.mode === 'swallow') {
    const k = 1 - b.t / b.length;
    turned.moon = ease((k - .16) / .31);
    moveBoss(b.x, 62 * ease((k - .08) / .31) + (T.float - 62) * ease((k - .57) / .36));
    if (k >= .45 && b.shape === 1) { setShape(2); splash(b.x, 3); }
    if (b.t <= 0) { b.turn = 0; float(.2); } return; }
  turned.moon = 1; if (lure(dt)) { b.away = 0; return; }
  if (b.mode === 'float') { look(); swim(beside(), T.float + 8 * Math.sin(b.age * 2)); if (b.t <= 0) { const move = AIR[b.turn++ % AIR.length]; b.lashes++; set(move + 'Warn', T[move + 'Warn']); } }
  else if (b.mode === 'rakeWarn') { if (b.t > 0.35) look(); swim(p.x - b.face * T.near, 56); if (b.t <= 0) { set('rake', T.rake * T.rakes); sfx.slash(); } }
  else if (b.mode === 'rake') { const r = rakeAt(); if (b.struck !== b.lashes && Math.abs(p.x - r.x) < 15 && p.y > GROUND_Y - 22) { if (p.catching > 0) { window.feel?.('parry'); p.catching = 0; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); set('hurt', 1); } else if (hurtPlayer(r.x)) b.struck = b.lashes; } if (b.mode === 'rake' && b.t <= 0) float(); }
  else if (b.mode === 'lampWarn') { look(); swim(beside(), T.float); if (b.t <= 0) { set('lamp', 0.3); spitLamps(); } }
  else if (b.mode === 'lamp') { if (b.t <= 0) float(0.9); }
  else if (b.mode === 'dropWarn') { const aim = b.t > T.dropAim; swim(aim ? p.x : b.x, T.float + 34, 260); if (b.t <= 0) { b.fell = b.high; set('drop', T.drop); } }
  else if (b.mode === 'drop') { moveBoss(b.x, b.fell * clamp(b.t / b.length, 0, 1) ** 0.6); if (b.t <= 0) { moveBoss(b.x, 0); hitsBoats(); look(); set('lying', T.lying); b.shut = 0.15; b.taken = 0; } }
  else if (b.mode === 'lying') { if (b.t <= 0) { offItsHead(); shed(); float(); } }
  else if (b.mode === 'inhaleWarn') { look(); swim(beside(), T.inhaleHigh, T.follow, 4); if (b.t <= 0) { set('inhale', T.inhale); b.shut = 0; b.taken = 0; } }
  else if (b.mode === 'inhale') { swim(b.x, T.inhaleHigh); if (b.t <= 0) float(); }
  else if (b.mode === 'gulp') { swim(b.x, 0, 0, 14); if (b.t <= 0) { offItsHead(); shed(); float(); } }
  else if (b.mode === 'hurt') { swim(b.x, Math.min(b.high, 40), 0); if (b.t <= 0) { offItsHead(); shed(); float(-0.2); } }
  else float();
  if (b.high < 20 && p.ground && !p.on?.boss && Math.abs(p.x - b.x) < 78 && p.dodge <= 0 && b.mode !== 'drop') p.x = b.x + (Math.sign(p.x - b.x) || 1) * 78;
}
/* ---------- 3: the Living Ink. Its body moves like the first shape (stepBoss in whisker.js); only what it attacks with is new ---------- */
function paintWave(i) { const b = boss; waves.push({x: b.x + b.face * 60, from: b.x, d: b.face, own: true, ink: true, fast: TUNE.boss.inkSpeed, tall: i === 1 ? 30 : 0}); if (!calm) shake = 3; burst(b.x + b.face * 60, 300, ['#14121c', '#3a3f5c', '#c9a24a'], 12, 130); }
function flyStroke(i) { const b = boss; strokes.push({x: b.x + b.face * 52, y: GROUND_Y - (i % 2 ? 58 : 20), d: b.face, from: b.x}); }
// An arrow breaks the one stroke it hits, and drops at that place (Arnaud, 2026-12-28: "we should be able to break boss flake/shell with arrow too to prevent us from taking damage").
function shootStrokes(dt) {
  for (const a of arrows) { if (a.mode !== 'fly' || a.gone) continue;
    const s = strokes.find(s => !s.gone && Math.abs(s.x - a.x) < 15 + Math.abs(a.vx - s.d * TUNE.boss.boltSpeed) * dt / 2 && Math.abs(s.y - a.y) < 26); if (!s) continue;
    s.gone = true; sfx.slash(); hit(0.03, 2); burst(s.x, s.y, ['#14121c', '#3a3f5c', '#c9a24a', '#fff'], 16, 150);
    if (a.pierce > 0) a.pierce--; else if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx *= -0.1; a.vy = -90; a.age = 0; } }
}
function stepStrokes(dt) {
  if (boss.mode === 'fallen') { if (dt && boss.crumble < 3.4) strokes.length = 0; return; }
  if (dt) { shootStrokes(dt); strokes = strokes.filter(s => !s.gone); }
  for (const s of strokes) { s.x += s.d * TUNE.boss.boltSpeed * dt; if (Math.abs(s.x - p.x) < 13 && Math.abs(s.y - (p.y - 18)) < 24) { if (p.catching > 0) { window.feel?.('parry'); p.catching = 0; s.gone = true; sfx.caught(); hit(0.06, 2); say(p.x, p.y - 50, 'Parry!', '#ffd766'); } else if (hurtPlayer(s.x)) s.gone = true; } if (Math.abs(s.x - s.from) > 560) s.gone = true; } strokes = strokes.filter(s => !s.gone); }
function stepInk(dt, set, idle, look) { // true: this move was one of its own
  const T = TUNE.boss, b = boss;
  if (b.mode === 'pour') {
    const k = 1 - b.t / b.length, glide = ease((k - .32) / .61);
    moveBoss(b.from + (b.to - b.from) * glide, b.fell * (1 - glide) + 52 * ease(k / .36) * (1 - glide));
    turned.print = .073 * ease((k - .213) / .262) + .927 * ease((k - .464) / .47); turned.moon = 1 - ease((k - .3) / .42);
    if (k >= .82 && b.shape === 2) { setShape(3); splash(b.x, 3); }
    if (b.t <= 0) { b.turn = 0; idle(); } return true; }
  if (b.mode === 'paintWarn') { if (b.t > 0.3) look(); if (b.t <= 0) { set('paint', T.paint); b.drawn = 0; } return true; }
  if (b.mode === 'paint') { if (b.drawn < T.paints && b.length - b.t >= b.drawn * T.paintEach) paintWave(b.drawn++); if (b.t <= 0) idle(0.1); return true; }
  if (b.mode === 'boltWarn') { if (b.t > 0.3) look(); if (b.t <= 0) { set('bolt', T.bolt); b.drawn = 0; } return true; }
  if (b.mode === 'bolt') { if (b.drawn < 3 && b.length - b.t >= b.drawn * T.boltEach) flyStroke(b.drawn++); if (b.t <= 0) idle(0.2); return true; }
  return false;
}
/* ---------- what the shared rules ask ---------- */
{ const birds = LEVEL.step; LEVEL.step = dt => { birds(dt); if (state === 'play') stepStrokes(dt); if (boss.mode === 'fallen' || boss.mode === 'roam') { turned.print = Math.max(0, turned.print - dt / 1.6); turned.moon = Math.max(0, turned.moon - dt); } }; }
Object.assign(LEVEL, {
  each: ['onTop', 'struck'], // counted for each of two players: how long you stand on it, and the number of the last sweep that hit you
  player(dt) { // what it sucks in, it pulls towards its mouth
    const b = boss, T = TUNE.boss; if (p.dodge > 0) return;
    if (b.mode === 'suck') { const d = (p.x - b.x) * b.face; if (d < 30 || d > 330) return; p.x -= b.face * T.pull[b.phase - 1] * (p.ground ? 1 : 0.75) * dt; if (d < 52 && p.y > GROUND_Y - 70 && hurtPlayer(b.x)) thrownOut(-250); }
    if (b.mode === 'inhale') { const m = mouthAt(), dx = (p.x - m.x) * b.face; if (dx < -20 || dx > 300) return; // the air takes you along and lifts your jumps
      p.x -= b.face * T.pull[1] * (p.ground ? 1 : 0.8) * dt; if (!p.ground && p.vy > -120) p.vy -= T.lift * dt; if (Math.hypot(p.x - m.x, p.y - 20 - m.y) < 24 && hurtPlayer(b.x)) thrownOut(-230); }
  },
  // On a phone Sella shoots by herself (controls/controls.js): at the pearl while the mouth is open, otherwise into the water before its nose, so that a bird passes there and it snaps.
  aims: 'At the Long Whisker she shoots the pearl when its mouth is open, and otherwise into the water before its nose, so that a bird passes there',
  warns: ['lashWarn', 'spitWarn', 'washWarn', 'suckWarn', 'rakeWarn', 'lampWarn', 'dropWarn', 'inhaleWarn', 'paintWarn', 'boltWarn'],
  aim({fly}) {
    const b = boss, m = mouthAt(), front = (p.x - b.x) * b.face > 0;
    if (mouthOpen()) { if (b.shut > 0.1 || !front) return null; const a0 = Math.atan2((b.shape === 2 ? m.y : GROUND_Y - 24) - p.y + 20, m.x - p.x);
      for (const off of [0, -0.05, 0.05, -0.12, 0.12, -0.2, 0.2]) if (fly(a0 + off, (x, y, vx, vy) => b.shape === 2 ? Math.hypot(x - m.x, y - m.y) < 20 && (vx * b.face <= 0 || vy < 0) ? 'pearl' : null : Math.abs(x - b.x) < 40 && b.y - y > 10 && b.y - y < 70 && vx * b.face < 0 ? 'pearl' : y > GROUND_Y - 5 ? 'water' : null) === 'pearl') return a0 + off;
      return null; }
    if (b.gulps > 0.5 || p.arrows < 3 || !LURED.includes(b.mode) || !flock.some(o => o.mode === 'perch' && o.wait <= 0) || arrows.some(a => a.mode === 'float' || a.mode === 'fly' && !a.ghost)) return null;
    for (let i = 0; i < 25; i++) { const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.1, end = fly(a, (x, y, vx, vy) => Math.abs(x - b.x) < GOLEM.half + 4 && b.y - y > 0 && b.y - y < GOLEM.top ? 'head' : vy > 0 && y >= GROUND_Y - 5 ? {x} : null); if (end?.x && (end.x - b.x) * b.face > 55 && (end.x - b.x) * b.face < CAT.bite - 20) return a; }
    return null;
  },
});
function thrownOut(vy) { p.vx = boss.face * 330; p.vy = vy; p.thrown = 0.5; boss.t = Math.min(boss.t, 0.4); }
devBoss = function (phase) { // the developer menu starts a part of the fight
  calmBoss(BOSS_HOME); Object.assign(boss, {phase, mode: 'idle', t: 2.5, deep: 0, x: HOLES[1]});
  if (phase === 2) { setShape(2); boss.mode = 'float'; moveBoss(boss.x, TUNE.boss.float); turned.moon = 1; } if (phase === 3) { setShape(3); turned.print = 1; }
};
sleepUntilEye(); // asleep with its head on the boats until the Eye has shone on it, and it never comes to the city
