// ElevenFold, level 5, Pearl Lowlands: the tide and the waves, and what is special about its monsters. The Kraken is in kraken.js.
// THE RULE OF THE FLOOR: the tide takes the place of day and night. At low tide you walk and build on the sea floor. At high tide (night) only the high quay stays dry: monsters swim up to it, and whoever is outside swims too.
// By day waves run home along the sea floor. They carry loose arrows into the net at the quay, carry Sella if she stands in them, and bring the crabs.

/* ---------- the land: the quay at GROUND_Y, the sea floor BED px below it ---------- */
const BED = 48, SEA = GROUND_Y + BED, COURT = 130, SLIP = 84; // COURT: how far the quay reaches past the outermost wall. SLIP: length of the steps down to the sea floor
const DECK = [CAMP - 70, CAMP + 310]; // the camp and the merchant stand on the deck of an old wreck, as high as the quay
const quayEnd = () => { const e = edge(1) + COURT; return e > DECK[0] - SLIP * 1.6 ? Math.max(e, DECK[1]) : e; };
const quay = {end: 0}; // kept once a tick: floor() is asked very often
const slope = (x, a, b) => x < a ? clamp((a - x) / SLIP, 0, 1) : x > b ? clamp((x - b) / SLIP, 0, 1) : 0;
const STAIR = {run: 150, high: 84}, bedAt = x => GROUND_Y + BED * Math.min(slope(x, -1e5, quay.end), quay.end >= DECK[1] ? 1 : slope(x, ...DECK)); // the stairs to the pearl gate: length and height, as Astra built them (9 m, 4.2 m)
const stairDrop = left => 180 * (1 - clamp((2.65 - left) / 1.6, 0, 1)) ** 2;
LEVEL.floor = x => {
  if (!gate || x < gate.foot || x >= gate.x + 42) return bedAt(x);
  // Come back down over the last column if she walks past the mirror.
  const height = Math.min(STAIR.high, (x - gate.foot) * 0.667 + 3, (gate.x + 42 - x) * 3.5);
  return Math.min(bedAt(x), SEA - Math.max(0, height - stairDrop(gate.open ? 0 : boss.crumble)));
};

/* ---------- the tide ---------- */
const TIDE = {low: SEA + 13, high: GROUND_Y + 5, day: 0.2, ebb: 5, every: [12, 10], first: 7, speed: 255, wide: 30, tall: 30, drift: 105, haul: 0.9};
const sea = {level: 0, y: TIDE.low, surge: null, next: TIDE.first, net: 0, goal: null, waves: 0}; // level: 0 low, 1 high. net: how far the net is hauled up, 0 to 1. waves: how many there have been
Object.assign(sfx, {surge: () => tone(90, 200, 0.9, 'sine', 0.05), net: () => tone(420, 640, 0.2, 'triangle', 0.06), jar: () => tone(1200, 400, 0.12, 'triangle', 0.06), slam: () => tone(110, 45, 0.3, 'sawtooth', 0.08), sweep: () => tone(260, 90, 0.4, 'sine', 0.06)}); // the real sounds: own.js and boss-sounds.js
const seaAt = v => TIDE.low + (TIDE.high - TIDE.low) * v;
const afloat = (x, deep = 0) => sea.y + deep < floorAt(x);
LEVEL.stand = (x, who) => { const f = LEVEL.floor(x); return Math.min(f, sea.y + (who?.arrows !== undefined ? 13 : who && MOBS[who.kind] ? 6 : who?.kind || who?.job ? 12 : 0)); };
LEVEL.reset = () => { quay.end = quayEnd(); Object.assign(sea, {level: 0, y: TIDE.low, surge: null, next: TIDE.first, net: 0, goal: null, waves: 0}); };
LEVEL.jumped = () => { quay.end = quayEnd(); sea.level = clock.part === 'day' ? 0 : 0.5; sea.y = seaAt(sea.level); p.on = GROUND; }; // the developer menu has set up a scene
function stepSea(dt) {
  // By day it creeps up in the canal, so you can see how much of the day is left. At dusk it comes over the sand, but not under a red moon: that wave and its elite are fought on the sea floor.
  const goal = awake() || gate ? sea.goal ?? 0 : clock.part === 'day' ? TIDE.day * clamp(clock.t / TUNE.day, 0, 1) : clock.red || clock.bloody ? TIDE.day : 1, fast = awake() || gate ? 0.34 : clock.part === 'day' ? 1 / TIDE.ebb : 0.8 / TUNE.dusk;
  sea.level = toward(sea.level, goal, fast * dt); sea.y = seaAt(sea.level); quay.end = toward(quay.end, quayEnd(), 260 * dt); if (Math.abs(quay.end - quayEnd()) > 900) quay.end = quayEnd();
  // A wave
  const w = sea.surge;
  if (!w && clock.part === 'day' && clock.t < TUNE.day - 6 && !awake() && !gate && (sea.next -= dt) <= 0) {
    sea.next = TIDE.every[hard() > 3 ? 1 : 0] + Math.random() * 4; const x = Math.min(Math.max(...heroes().map(q => q.x)) + 680, ARENA + 60); if (x > quay.end + 260) { sea.surge = {x, to: quay.end + SLIP * 0.7, age: 0, n: ++sea.waves}; if (near(p.x)) sfx.surge(); }
  }
  if (w) {
    w.age += dt; w.x -= TIDE.speed * dt; if (w.x < w.to) { burst(w.to, SEA - 14, ['#fff', '#bff5ee', '#65e8d5'], 26, 150); sea.surge = null; }
    else {
      for (const m of mobs) if (Math.abs(m.x - w.x) < 34 && m.y > floorAt(m.x) - 24) { if (m.kind === 'hound') m.wet = 6; if (m.kind === 'crab' && (m.awake || m.raid) && !['act', 'stun'].includes(m.mode) && heroes().every(q => m.x - q.x > 60)) { m.x = w.x + 6; m.ride = 0.15; } }
      if (Math.random() < 0.5) burst(w.x - 14, floorAt(w.x) - 24, ['#fff', '#bff5ee'], 1, 60);
    }
  }
  for (const m of mobs) { m.ride = Math.max(0, (m.ride || 0) - dt); m.wet = Math.max(0, (m.wet || 0) - dt); m.swims = !MOBS[m.kind].flies && m.ground && afloat(m.x, 8); if (m.swims) m.wet = 1; }
  // Loose arrows: the water lifts them and takes them home to the net.
  const foot = quay.end + SLIP * 0.75; let caught = 0;
  const fight = awake() || gate; // the net at the quay is far from the Kraken: here the water brings your arrows to you, and what lies too far away flies back (Arnaud, 2026-12-24: arrows were gone)
  for (const a of arrows) {
    own(a); if (a.mode === 'home') { a.drift = 0; a.surf = null; a.wasAfloat = false; continue; }
    if (fight && !a.ghost && (a.mode === 'net' || a.mode === 'stuck' && Math.abs(a.x - p.x) > 430)) { a.drift = 0; a.wasAfloat = false; a.surf = null; comeBack(a); continue; }
    if (fight && a.mode === 'stuck' && afloat(a.x) && a.y > sea.y - 9) { const d = p.x - a.x; a.drift = 1; a.wasAfloat = true; a.rests = true; a.a = d < 0 ? Math.PI : 0; a.x += Math.sign(d) * Math.min(Math.abs(d), TIDE.drift * 1.3 * dt); a.y = Math.min(sea.y, floorAt(a.x)) - 1; continue; } // its age runs on, so after a while it flies back
    if (a.mode !== 'stuck' || a.x < quay.end + 6) { if (a.mode !== 'stuck') a.drift = 0; continue; }
    const onWave = w && Math.abs(a.x - w.x) < 26 && a.y > floorAt(a.x) - 30, floats = afloat(a.x) && a.y > sea.y - 9;
    if (onWave) a.surf = w; if (a.surf && a.surf !== sea.surge) { a.surf = null; if (a.x < foot + 70) a.x = foot; }
    if (!a.surf && !floats) { if (a.drift) { a.drift = 0; a.y = floorAt(a.x) - 2; } if (a.x > foot + 4 || !a.wasAfloat) continue; }
    a.wasAfloat = true; a.drift = 1; a.age = Math.min(a.age, 1); a.rests = true; a.a = Math.PI; a.x = a.surf ? w.x - 8 : a.x - TIDE.drift * dt; a.y = a.surf ? floorAt(a.x) - 17 : Math.min(sea.y, floorAt(a.x)) - 1;
    if (a.x <= foot + 4) { a.drift = 0; a.wasAfloat = false; a.surf = null; a.mode = 'net'; a.age = 0; caught++; }
  }
  own();
  if (caught) { sea.net = Math.max(sea.net, 0.01); if (near(foot)) sfx.net(); }
  if (sea.net > 0 && (sea.net += dt / TIDE.haul) >= 1) { // the villagers have hauled it up: the arrows lie behind the front wall
    sea.net = 0; let i = 0; for (const a of arrows) if (a.mode === 'net') { a.mode = 'stuck'; a.age = 0; a.rests = true; a.a = 0.12; a.x = (front(1) || LINES[0]) - 58 - (i++ % 6) * 9; a.y = GROUND_Y - 2; }
    if (near(edge(1))) say(edge(1) - 80, GROUND_Y - 60, i > 1 ? `${i} arrows in the net` : 'An arrow in the net', '#9ff5e6');
  }
}
// Nobody here shoots arrows: the spitters throw pearls and the Kraken spits ink. Your arrow stops those in the air too: they burst, and it falls to the ground (Arnaud, 2026-12-25: "make them intercept each other and fell on the floor"). As in crossing.js, but these are rounder: 16 px.
const meets = (a, s, dt) => [0, 14].some(back => { const wx = (a.vx - s.vx) * dt, wy = (a.vy - s.vy) * dt, dx = a.x - Math.cos(a.a) * back - s.x, dy = a.y - Math.sin(a.a) * back - s.y, t = clamp(-(dx * wx + dy * wy) / (wx * wx + wy * wy || 1), 0, 1); return Math.hypot(dx + wx * t, dy + wy * t) < 16; });
function stopThrows(dt) {
  for (const a of arrows) {
    if (a.mode !== 'fly' || a.gone) continue; const s = [...embers, ...rocks].find(s => !s.gone && (s.ink || embers.includes(s)) && meets(a, s, dt)); if (!s) continue;
    s.gone = true; burst(s.x, s.y, s.ink ? ['#8a5cff', '#3a1f7a', '#d9b3ff'] : ['#ffd766', '#ff8a3a', '#fff'], 14, 140); sfx.block();
    if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.age = 0; a.vx *= -0.12; a.vy = -100; }
  }
  embers = embers.filter(s => !s.gone); rocks = rocks.filter(s => !s.gone); arrows = arrows.filter(a => !a.gone);
}
LEVEL.step = dt => { if (!dt) return; stepSea(dt); tellBoss(dt); stopThrows(dt); };
LEVEL.player = dt => {
  p.wet = p.ground && afloat(p.x, 13); if (p.wet && !p.wasWet) burst(p.x, sea.y, ['#fff', '#bff5ee'], 10, 90); p.wasWet = p.wet;
  if (p.wet) { if (!awake() && !gate) p.jumps = 0; if (p.dodge <= 0) p.vx = clamp(p.vx, -98, 98); p.airDodge = 1 + K.airDodges; }
  const w = sea.surge; if (w && p.surge !== w.n) { p.surge = w.n; p.taken = 0; } // taken: how far this wave has carried her
  if (w && p.dodge <= 0 && p.taken < 260 && Math.abs(p.x - w.x) < 24 && p.y > floorAt(p.x) - 24 && floorAt(p.x) > GROUND_Y + 20) { const was = p.x; p.x = Math.max(w.to, toward(p.x, w.x - 4, (TIDE.speed + 90) * dt)); p.taken += Math.max(0, was - p.x); p.vx = -TIDE.speed * 0.6; p.surfs = 0.12; p.ground = true; p.coyote = TUNE.coyote; p.jumps = 1 + K.jumps; }
  p.surfs = Math.max(0, (p.surfs || 0) - dt);
};

/* ---------- monsters ---------- */
LEVEL.shielded = (m, vx, vy) => {
  if (m.kind === 'crab') { if (m.bare) return false; m.bare = true; m.mode = 'stun'; m.t = 0.35; burst(m.x, m.y - 24, ['#2f9e5c', '#8fe0a0', '#e9ffe9'], 16, 150); if (near(m.x)) sfx.jar(); return true; }
  if (m.kind === 'kite') return vy > Math.abs(vx) * 0.25 && m.mode !== 'stun';
  if (m.kind === 'turtle') return !['warn', 'act', 'stun'].includes(m.mode) && (vx * m.face > 0 || vy > Math.abs(vx) * 0.45);
  return false;
};
LEVEL.mob = (m, dt) => {
  const T = MOBS[m.kind]; if (m.ride > 0 && m.mode !== 'act') { m.y = floorAt(m.x) - 16; m.ground = true; m.vx = -TIDE.speed; m.run += dt * 4; m.mode = 'walk'; m.face = -1; return true; }
  if (T.does === 'charge' && m.mode === 'act' && m.wet > 0 && m.t < 0.4 && !m.longer) { m.longer = true; m.t += 0.45; } if (m.mode === 'rest') m.longer = false;
  if (T.does === 'dive' && m.mode === 'act') { // folds its wings, drops on its prey, and climbs back
    if (m.struck === false && !m.goal) { const o = m.prey && m.prey.x !== undefined ? m.prey : p, wall = wallBefore(m.x); m.goal = m.prey === 'wall' ? {x: wall?.x ?? 0, y: GROUND_Y - 60} : m.prey === 'hall' ? {x: 0, y: GROUND_Y - 60} : {x: o.x, y: o.y - 16}; m.face = Math.sign(m.goal.x - m.x) || m.face; }
    const down = m.t > 0.42 && m.goal, dx = down ? m.goal.x - m.x : m.face * 90, dy = down ? m.goal.y - m.y : GROUND_Y - T.high - m.y, d = Math.hypot(dx, dy) || 1, v = down ? 360 : 190;
    m.vx = toward(m.vx, dx / d * v, 1800 * dt); m.vy = toward(m.vy, dy / d * v, 1800 * dt); m.x += m.vx * dt; m.y = Math.min(standAt(m.x) - 4, m.y + m.vy * dt); if (down && d < 14) m.t = 0.42; if (m.t > 0.3) strike(m, 22, 30);
    const w = wallBefore(m.x), line = w ? w.x : 0; if (w && m.x < line + 14 + T.hw) m.x = line + 14 + T.hw;
    if (m.t <= 0) { m.mode = 'rest'; m.t = T.rest; m.goal = null; } return true;
  }
  return false;
};
