// The bulls of the Threshing Plain and their red reins: an arrow that comes down through a rein nails the bull to the planks, and the next one runs into it.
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
  return bossRein(a, up);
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
// An arrow that holds a rein stays while it holds, and so does a step in the boss.
const holdsRein = a => a.mode === 'pin' && (a.pins === boss ? boss.reins.some(r => r?.a === a) : a.pins?.held?.a === a && mobs.includes(a.pins));

Object.assign(LEVEL, {
  shielded: (m, vx, vy) => MOBS[m.kind].horns && ['warn', 'act'].includes(m.mode) && vx * m.face < 0 && Math.abs(vy) < Math.abs(vx) * 1.2,
  arrow(a) { if (a.mode !== 'pin') return false; if (a.pins && !mobs.includes(a.pins) && a.pins !== boss) letGo(a.pins); return true; }, // it stays in the planks
  keeps: holdsRein, lands: pinRein,
  unbent: (a, m) => MOBS[m.kind].rein && a.vy > Math.abs(a.vx) * 0.45, // a shot at the planks is not bent towards the bull
  mob: (m, dt) => stepHeld(m, dt) || crash(m),
  harm: (m, n) => m.mode === 'pinned' ? n * TUNE.pin.double : n, // a held bull can't cover itself
  aloof: () => stage.on, barTop: () => stage.on, // on the loose stone the soldiers can't reach him, and his life stands at the top
});
