// Level 2, The Threshing Plain (picked by Arnaud, 2026-12-24). Everything that differs from level 1's rules: the bulls and their red reins, the nights, the boss Old Barley.
// Loaded after folk.js. Level 1's files only carry small hooks marked "// LEVEL".
const LEVEL = {id: 'plain', number: 2, name: 'The Threshing Plain', boss: 'Old Barley'};

/* ---------- the numbers ---------- */
for (const k in MOBS) delete MOBS[k];
Object.assign(MOBS, {
  // horns: arrows from the front bounce off while it warns and charges. rein: how far the red rein trails behind it. dash: speed of a charge, time: how long it lasts at most, runup: from how far it runs at a building.
  redmane: {does: 'charge', hp: 3, speed: 74, hw: 27, h: 50, reach: 280, warn: 0.62, rest: 0.8, wall: 2, coins: 1, spiky: true, horns: true, rein: 118, dash: 300, time: 1.7, runup: 330},
  yearling: {does: 'leap', trick: {dodge: 0.15}, hp: 1, speed: 128, hw: 13, h: 24, reach: 78, warn: 0.36, rest: 0.45, wall: 1, coins: 0.15, jumps: true},
  drumox: {does: 'charge', hp: 6, speed: 46, hw: 34, h: 58, reach: 300, warn: 0.95, rest: 1.3, wall: 5, coins: 3, spiky: true, horns: true, rein: 150, dash: 215, time: 2.4, runup: 300, roller: true},
});
Object.assign(TUNE, {pin: {holds: 5.5, tough: 4, slack: 14, jolt: 1, double: 2, crash: 4, dazed: 1.7, reach: 9}, extend: [0, 3, 3, 3, 3]});
Object.assign(TUNE.boss, {needs: [2, 2, 2], dash: [300, 345, 390], lower: [1.1, 0.95, 0.85], slamWarn: 0.8 / 0.75, rockWarn: 0.95, gap: [1.5, 1.2, 0.95], pin: [9, 7.5, 6.5], kneels: 4.6, rein: 290, sight: 460});
Object.assign(LETTER, {r: 'redmane', y: 'yearling', o: 'drumox'}); for (const k of ['d', 't', 's', 'b', 'p', 'k']) delete LETTER[k];
Object.assign(DROP, {redmane: 0.09, yearling: 0.02, drumox: 0.22});
COMERS.splice(0, 9, 'y', 'yyr', 'yyyr', 'yyryyo', 'yyrry', 'yyorryy'); // who comes, by the number of walls the town has
EYE.mast = 6.3; // the Eye on poles, this many metres up: the archers on the flat deck would stand in front of it
Object.assign(NIGHT, {first: 4, more: 2, most: 28}); // bulls are heavy: fewer than level 1's
TOUGH.from = 5; TUNE.startCoins = 16; TROOPS.kip.hp = 4;
TUNE.crowd = 18; TUNE.crowdAll = 30; TUNE.huntMost = 10;
CHESTS.forEach(c => { if (c.guard) c.guard = {td: 'yr', tstb: 'yryr', bpk: 'ryo'}[c.guard]; });
WOODS.splice(0, 9); PLAINS.splice(0, 9, [560, 2560], [2820, 3620]); VISTAS.length = 0; QUIET.splice(1, 9);
// The road is 5200 long (Arnaud, 2026-12-25: "shorter, removing empty area while keeping diversity"). Each stretch between two walls is a place of its own (view/plain-land.js): the town, the red tents, the mill yard, the mown field with its sheaves, the grove, and Old Barley's floor between the silos.
const MOWN = [2790, 3270]; // where the wheat is cut
// The road is soft planks, but some stretches are hard stone: no arrow holds a rein there.
const STONES = [[1290, 1480], [2450, 2620], [3390, 3580], [3930, 4100]], onStone = x => within(STONES, x);

/* ---------- red reins ---------- */
// The rein leaves the neck, sinks to the planks and trails behind. How high it is above the ground at x, or -1 where there is none.
const neckOf = m => ({x: m.x - m.face * 4, up: kindOf(m).h * 0.62});
function reinAt(m, x) {
  const T = kindOf(m); if (!T.rein || m.held) return -1; const n = neckOf(m), d = (n.x - x) * m.face; if (d < 10 || d > T.rein + 6) return -1;
  const k = clamp(d / (T.rein * 0.55), 0, 1); return n.up * (1 - k) ** 1.6;
}
// An arrow that comes down through a rein nails it to the planks.
function pinRein(a) {
  if (a.vy < 90 || a.vy < Math.abs(a.vx) * 0.45) return false; const up = GROUND_Y - a.y;
  for (const m of mobs) { const h = reinAt(m, a.x); if (h < 0 || Math.abs(m.y - GROUND_Y) > 14 || up > h + TUNE.pin.reach) continue; if (up > 12) return false; // still falling towards the planks
    return nail(a, m); }
  return typeof bossRein === 'function' && bossRein(a, up);
}
function nail(a, m) {
  if (onStone(a.x)) { clink(a); return true; }
  a.mode = 'pin'; a.age = 0; a.vx = a.vy = 0; a.y = GROUND_Y - 6; a.a = Math.PI / 2 + (m.face > 0 ? 0.25 : -0.25); a.pins = m;
  m.held = {a, x: a.x, long: Math.abs(neckOf(m).x - a.x) + TUNE.pin.slack, t: m.tough ? TUNE.pin.tough : TUNE.pin.holds, taut: 0}; m.awake = true;
  stats.pins = (stats.pins || 0) + 1; sfx.block(); hit(0.03, 1); burst(a.x, GROUND_Y - 4, ['#ff5a48', '#fff7cc', '#e4b575'], 12, 120); return true;
}
function clink(a) { if (now - (a.told || -9) > 1) say(a.x, GROUND_Y - 40, 'Hard stone', '#d8dde6'); a.told = now; sfx.block(); burst(a.x, GROUND_Y - 3, ['#fff', '#ffd766'], 8, 130); if (a.ghost) { a.gone = true; return; } a.mode = 'loose'; a.vx *= -0.2; a.vy = -150; }
function letGo(m, fling) { const a = m.held?.a; m.held = null; if (!a) return; a.pins = null; if (a.ghost) a.gone = true; else if (fling) { a.mode = 'loose'; a.vx = -m.face * 40; a.vy = -190; } else { a.mode = 'stuck'; a.rests = true; a.age = 0; } }
// Runs on until the rein is tight, skids, and stands there in the way of the others. True while the bull is held.
function stepHeld(m, dt) {
  const h = m.held; if (!h) return false; const P = TUNE.pin, n = neckOf(m).x, over = (n - h.x) * Math.sign(n - h.x || m.face) - h.long;
  if (!h.taut) {
    if (m.mode === 'act') h.ran = true; if (over < 0) { if ((h.t -= dt * 0.35) <= 0) { letGo(m, true); return false; } if (m.mode !== 'act') return false; m.t = Math.max(m.t, 0.2); return false; }
    h.taut = 0.001; h.way = Math.sign(n - h.x) || m.face; h.jolt = h.ran ? 1 : 0.35; m.mode = 'pinned'; m.vx = h.ran ? h.way * 90 : 0; m.t = 9;
    if (h.ran) { if (near(m.x)) { hit(0.07, 6); tone(150, 45, 0.3, 'sawtooth', 0.1); sfx.wall(); } burst(m.x + m.face * 20, GROUND_Y - 3, ['#e4b575', '#fff7cc', '#fff'], 22, 190); burst(h.x, GROUND_Y - 4, ['#ff5a48', '#ffd766', '#fff'], 14, 150); damage(m, P.jolt, h.x, true); if (m.dead) return true; }
  }
  h.taut += dt; h.t -= dt; m.flash = Math.max(0, m.flash - dt); m.sway += dt; m.mode = 'pinned';
  m.vx = toward(m.vx, 0, 420 * dt); m.x += m.vx * dt; const far = (m.x - m.face * 4 - h.x) * h.way - h.long; if (far > 10) m.x -= h.way * (far - 10);
  m.y = GROUND_Y; m.vy = 0; m.ground = true;
  if (h.taut < 1.2 && h.ran && Math.random() < dt * 40) burst(m.x + m.face * 16, m.y - 2, ['#fff7cc', '#e4b575'], 1, 60);
  if (h.t <= 0) { letGo(m, true); m.mode = 'rest'; m.t = 0.5; m.face = Math.sign(p.x - m.x) || m.face; if (near(m.x)) { sfx.wall(); say(m.x, m.y - 74, 'It tore free!', '#ffb0a0'); } return true; }
  return true;
}
// The next bull runs into the one that stands. The roller of a drum ox goes over it and rolls on.
function crash(m) {
  if (m.mode !== 'act' || !kindOf(m).rein) return false;
  for (const o of mobs) if (o !== m && o.mode === 'pinned' && (o.x - m.x) * m.face > 0 && Math.abs(o.x - m.x) < kindOf(o).hw + kindOf(m).hw - 6) {
    const T = kindOf(m); if (near(m.x)) { hit(0.11, 9); sfx.kill(); tone(90, 32, 0.45, 'sawtooth', 0.14); } burst((m.x + o.x) / 2, GROUND_Y - 26, ['#fff', '#ffd766', '#ff5a48', '#e4b575'], 34, 260); stats.crashes = (stats.crashes || 0) + 1; say((m.x + o.x) / 2, GROUND_Y - 84, 'Crash!', '#ffd766');
    if (T.roller) { damage(o, 99, m.x, true); return false; }
    damage(o, TUNE.pin.crash, m.x, true); m.mode = 'stun'; m.t = TUNE.pin.dazed; m.vx = -m.face * 130; m.vy = -110; damage(m, TUNE.pin.crash, o.x, true); return true;
  }
  return false;
}
// No arrow is ever lost (Arnaud, 2026-12-24, for every level): 15 s after it left the bow it flies back, and at most 6 s later it is in the quiver.
// One that holds a rein stays while it holds, and so does a step in the boss.
const ARROW_BACK = 15, holdsRein = a => a.mode === 'pin' && (a.pins === boss ? boss.reins.some(r => r?.a === a) : a.pins?.held?.a === a && mobs.includes(a.pins));
function lateArrows(dt) {
  for (const a of arrows) {
    if (a.ghost || a.gone) continue; a.out = (a.out || 0) + dt; if (a.out < ARROW_BACK || a.mode === 'planted' || holdsRein(a)) continue;
    if (a.mode !== 'home') { if (a.by?.holds === a) a.by.holds = null; a.pins = null; comeBack(a); }
    if ((a.late = (a.late || 0) + dt) > 6) { a.gone = true; p.arrows++; sfx.pick(); }
  }
}
