// The Master of Tongs, parts two and three (picked by Arnaud, 2026-12-24, from the pictures and the film). Loaded after sawmill.js.
// Part two, THE GREAT SAW: it pulls a saw ten metres wide out of the lake. The saw cuts up from below, then rolls down the road; at the end of the roll it sticks in the planks and the furnace stands open.
// Part three, THE HOIST: it lifts your raft under the vault and hangs above it like a spider. A claw strikes, both claws sweep, a log swings; then it has to breathe and the furnace stands open.
// In both: catch the saw or a claw with S and it opens at once. Two hits count in each opening. Nothing here takes the double jump.
const SAW = {r: 100, bite: 75, from: 96, run: 380, speed: 238, deep: -150, up: -42, low: 3, wedge: -76}; // r: as drawn, bite: as it hurts; from: how far before the boss it lands; the heights are those of its axle above the road
const HOIST = {half: 246, log: 104, punch: 25, sweepFrom: 232, sweepTo: 34, sweepHigh: 34, rope: 434, swing: 0.86, swingLow: 21, logHalf: 62};
const lifted = () => boss.aloft > 0, hangLog = [-1, 1].map(side => ({boss: true, side})), hangX = l => boss.x + l.side * HOIST.log;
const sagging = () => /^(stagger|stuck|breath)$/.test(boss.mode);
function sawBegins() { const b = boss; b.mode = 'rise'; b.t = TUNE.boss.rise; b.turn = 0; b.open = false; b.arm = false; b.sawOn = true; b.saw = {x: b.x + b.face * 200, y: SAW.deep, vx: 0, stuck: 0, wet: 1}; b.spot = b.saw.x; }
function hoistBegins() {
  const b = boss; b.mode = 'hoist'; b.t = TUNE.boss.hoist; b.turn = 0; b.open = false; b.arm = false; b.saw = null; b.sawOn = false; b.lift = 0; b.aloft = 0.001; b.wasX = b.x; b.x = clamp(p.x, ARENA + 200, WORLD.max - 300); b.claw = {side: 1, x: b.x, mode: ''}; b.ram = null;
  for (const a of arrows) if (a.mode !== 'home') { a.log = null; comeBack(a); } waves = []; rocks = []; flames = []; embers = []; for (const m of mobs) if (Math.abs(m.x - b.x) < 760) { burst(m.x, middle(m), ['#ff9a4d', '#ffd766'], 8, 90); m.lost = true; } mobs = mobs.filter(m => !m.lost); for (const u of units) if (Math.abs(u.x - b.x) < 760) u.x = b.x - 760;
}
// An opening: doors open, the body sinks, two hits count.
function opens(mode, time) { const b = boss; b.mode = mode; b.t = time; b.open = true; b.taken = 0; sfx.steam?.(); }
function caughtIt(x, mode, time) { p.catching = 0; window.feel?.('parry'); opens(mode, time); sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); }
const inSaw = (x, up, s = boss.saw, r = SAW.bite) => s && Math.hypot(x - s.x, up - s.y) < r;

function stepSaw(dt) {
  const T = TUNE.boss, b = boss, s = b.saw, gap = p.x - b.x; b.lift = toward(b.lift, sagging() ? 0 : 16, 110 * dt);
  if ((b.call -= dt) <= 0) { b.call = T.calls[1] + 3; if (mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.sawGuards) { spawnMob(pick(['pup', 'jaw']), clamp(b.x + b.face * 420, WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#ff9a4d', '#ffd766'], 14, 110); } }
  if (b.mode === 'rise') { const k = 1 - b.t / T.rise, seat = ease01((k-.76)/.24); s.x = b.x + b.face * (200-25*seat); s.y = SAW.deep + (40 - SAW.deep) * ease01((k - 0.28) / 0.34) + 4*seat; if (b.t <= 0) { b.mode = 'idle'; b.t = 0.5; } }
  else if (b.mode === 'idle') {
    if (Math.abs(gap) > 40 && !p.on?.boss) b.face = Math.sign(gap); b.flinch = Math.max(0, (b.flinch || 0) - dt);
    if (b.aim === b.face && !p.on?.boss) { const d = p.x - b.face * 235 - b.x, v = b.flinch > 0 ? T.sawChase * 0.4 : T.sawChase; if (Math.abs(d) > 40) b.x = clamp(b.x + clamp(d, -v * dt, v * dt), CRANE.min, CRANE.max); }
    s.x = toward(s.x, b.x + b.face * 175, 420 * dt); s.y = toward(s.y, 44, 200 * dt); if (s.y > -10 && s.y < 30) s.y += 60 * dt;
    if (b.t <= 0 && b.aim === b.face) { b.turn++; if (b.turn % 2) { b.mode = 'cutWarn'; b.t = T.cutWarn; b.spot = p.x; } else { b.mode = 'rollWarn'; b.t = T.rollWarn; } }
  }
  else if (b.mode === 'cutWarn') { // it dives, the water boils under one place, and the place follows you until it is fixed
    if (b.t > T.cutLock) b.spot = toward(b.spot, p.x, 95 * dt); const far = b.x + b.face * 92; if ((b.spot - far) * b.face < 0) b.spot = far; const k = ease01((T.cutWarn - b.t) / 0.4); s.y = 44 + (SAW.deep - 44) * k; if (k >= 1) s.x = b.spot;
    if (b.t <= 0) { b.mode = 'cut'; b.t = T.cut; s.x = b.spot; window.feel?.('slam'); if (!calm) shake = 6; (sfx.claw || sfx.block)(); burst(s.x, 306, ['#9fe9f5', '#fff', '#ffb45a'], 26, 210); }
  }
  else if (b.mode === 'cut') { const k = 1 - b.t / T.cut; s.y = SAW.deep + (SAW.up - SAW.deep) * (k < 0.2 ? ease01(k / 0.2) : 1 - ease01((k - 0.72) / 0.28)); bite(s, 10); if (b.t <= 0 && b.mode === 'cut') { b.mode = 'idle'; b.t = T.sawGap; } }
  else if (b.mode === 'rollWarn') { const k = 1 - b.t / T.rollWarn, x0 = b.x + b.face * SAW.from; s.x = toward(s.x, x0 - b.face * 26 * ease01(k / 0.6) + b.face * 26 * ease01((k - 0.85) / 0.15), 500 * dt); s.y = k < 0.84 ? 44 + 52 * ease01(k / 0.6) : 96 + (SAW.low - 96) * ((k - 0.84) / 0.16) ** 2;
    if (b.t <= 0) { b.mode = 'roll'; b.t = SAW.run / SAW.speed; s.x = x0; s.y = SAW.low; s.dir = b.face; b.rollTo = clamp(x0 + b.face * SAW.run, ARENA + 30, WORLD.max - 60); window.feel?.('slam'); if (!calm) shake = 8; (sfx.logDrop || sfx.wall)(); burst(s.x, 306, ['#ffb45a', '#fff', '#8a5a2c'], 22, 200); } }
  else if (b.mode === 'roll') { s.x = toward(s.x, b.rollTo, SAW.speed * dt); s.y = SAW.low; bite(s, 18); if (b.mode === 'roll' && s.x === b.rollTo) { opens('stuck', T.stuck); if (!calm) shake = 8; (sfx.logDrop || sfx.wall)(); burst(s.x + s.dir * 70, 300, ['#ffb45a', '#fff', '#8a5a2c'], 24, 200); } }
  else if (b.mode === 'stuck') { s.y = toward(s.y, SAW.wedge, 300 * dt); if (b.t <= 0) { b.mode = 'free'; b.t = T.free; b.open = false; } }
  else if (b.mode === 'free') { const k = ease01(1 - b.t / T.free); s.y = SAW.wedge + (44 - SAW.wedge) * k; if (b.t <= 0) { b.mode = 'idle'; b.t = T.sawGap; } }
  if (dt) { s.vx = (s.x - (s.was ?? s.x)) / dt; s.was = s.x; }
}
function bite(s, high) { // the teeth reach you, or your parry stops them
  for (const u of targets()) if (u !== p && u.y > GROUND_Y - 4 && Math.abs(u.x - s.x) < 60) hurtUnit(u);
  if (!inSaw(p.x, GROUND_Y - p.y + high)) return; if (p.catching > 0) { caughtIt(s.x, 'stuck', TUNE.boss.stuckCaught); burst(p.x, p.y - 20, ['#fff3c0', '#ffb45a'], 18, 180); return; } hurtPlayer(s.x);
}

function stepHoist(dt) {
  const T = TUNE.boss, b = boss, c = b.claw; const min = b.x - HOIST.half, max = b.x + HOIST.half; if (p.x < min) { p.x = min; p.vx = Math.max(0, p.vx); } if (p.x > max) { p.x = max; p.vx = Math.min(0, p.vx); }
  for (const a of arrows) if (a.mode !== 'home' && a.mode !== 'planted' && Math.abs(a.x - b.x) > HOIST.half + (a.mode === 'fly' ? 160 : 20)) { a.log = null; comeBack(a); } for (const m of mobs) if (Math.abs(m.x - b.x) < 640) m.x = b.x + Math.sign(m.x - b.x || -1) * 640; for (const u of units) if (Math.abs(u.x - b.x) < 640) u.x = b.x - 640;
  if (b.mode === 'hoist') { b.aloft = clamp((T.hoist - b.t - .78) / (T.hoist - 1.04), 0.001, 1); if (b.t <= 0) { b.aloft = 1; b.mode = 'idle'; b.t = 0.8; } return; }
  if (b.mode === 'idle') { if (b.t <= 0) { const n = b.turn++ % 3; if (n === 0) { b.mode = 'punchWarn'; b.t = T.punchWarn; c.side = Math.sign(p.x - b.x) || 1; c.x = p.x; } else if (n === 1) { b.mode = 'sweepWarn'; b.t = T.sweepWarn; } else { b.mode = 'swingWarn'; b.t = T.swingWarn; b.ram = {side: p.x > b.x ? -1 : 1, x: 0, y: 0, a: 0}; } } }
  else if (b.mode === 'punchWarn') { if (b.t > T.punchLock) c.x = toward(c.x, p.x, 230 * dt); if (b.t <= 0) { b.mode = 'punch'; b.t = T.punch; b.grabbed = 0.35; window.feel?.('slam'); if (!calm) shake = 6; (sfx.claw || sfx.block)(); burst(c.x, 306, ['#d9b483', '#8fa0ad', '#fff'], 16, 160); each(() => { if (b.mode === 'breath' || Math.abs(p.x - c.x) >= HOIST.punch) return; if (p.catching > 0) caughtIt(c.x, 'breath', T.breath); else hurtPlayer(c.x); }); } }
  else if (b.mode === 'punch') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.clawGap; } }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) { b.mode = 'sweep'; b.t = T.sweep; (sfx.claw || sfx.block)(); } }
  else if (b.mode === 'sweep') { const d = sweepAt(1 - b.t / T.sweep); for (const s of [-1, 1]) if (Math.abs(p.x - b.x - s * d) < 17 && GROUND_Y - p.y < HOIST.sweepHigh) { if (p.catching > 0) return caughtIt(p.x, 'breath', T.breath); hurtPlayer(b.x + s * (d + 9)); } if (b.t <= 0) { b.mode = 'idle'; b.t = T.clawGap + 0.25; b.grabbed = 0.35; burst(b.x, 300, ['#fff', '#8fa0ad'], 12, 140); if (!calm) shake = 4; } }
  else if (b.mode === 'swingWarn') { ramAt(0); if (b.t <= 0) { b.mode = 'swing'; b.t = T.swing; (sfx.cable || sfx.swish)(); } }
  else if (b.mode === 'swing') { ramAt(1 - b.t / T.swing); const r = b.ram, up = GROUND_Y - p.y; if (Math.abs(p.x - r.x) < HOIST.logHalf + 5 && up < r.y + 9 && up + 34 > r.y - 11) hurtPlayer(r.x - r.dir * 20); if (b.t <= 0) opens('breath', T.breath); }
  else if (b.mode === 'breath') { if (b.t <= 0) { b.open = false; b.ram = null; b.mode = 'idle'; b.t = 0.7; } }
}
const sweepAt = k => HOIST.sweepFrom + (HOIST.sweepTo - HOIST.sweepFrom) * clamp(k, 0, 1) ** 1.25; // how far each claw is from the middle
function ramAt(k) { const r = boss.ram, a = HOIST.swing * Math.cos(Math.PI * k) * r.side; r.a = a; r.dir = -r.side; r.x = boss.x + HOIST.rope * Math.sin(a); r.y = HOIST.swingLow + HOIST.rope * (1 - Math.cos(a)); }

// The rail hooks brake the raft. Pay once on landing, open only after the bars clear.
function hoistFalls(dt) {
  const T = TUNE.boss, b = boss; b.crumble = Math.max(0, b.crumble - dt); const k = T.fall - b.crumble; b.aloft = 1 - ease01((k - .84) / 2.94);
  if (k >= 3.64 && !b.splash) { b.splash = true; window.feel?.('slam'); if (!calm) shake = 9; (sfx.logDrop || sfx.wall)(); }
  if (b.aloft >= .09) for (const u of units) if (u.follow) u.x = Math.min(u.x, b.x - HOIST.half - 54);
  if (b.aloft > 0) { each(() => { p.x = clamp(p.x, b.x - HOIST.half, b.x + HOIST.half); }); return; }
  b.aloft = 0; if (!b.paid) { b.paid = true; chestLoot({x: gate.x - 200, y: 120, q: BEST}); dropCoins(gate.x - 180, 130, 12); } if (b.crumble <= 0) gate.open = true;
}

/* ---------- in front of the rules of sawmill.js ---------- */
{
  const first = {footholds, arrowMeetsBoss, bossFalls, stepBoss};
  footholds = function () {
    if (!lifted()) return first.footholds(); const list = []; if (boss.mode === 'fallen' || boss.mode === 'hoist') return list;
    for (const l of hangLog) list.push({x: hangX(l) - 16, y: GROUND_Y - CRANE.low - CRANE.log, w: 32, boss: true, log: l, crown: true}); for (const a of arrows) if (a.mode === 'planted' && a.log?.boss) list.push({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, log: a.log, arrow: a}); return list;
  };
  arrowMeetsBoss = function (a) {
    const b = boss, up = GROUND_Y - a.y, bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = -Math.sign(a.vx || 1) * 70; a.vy = -90; };
    if (b.mode === 'fallen' || a.age < 0.02) return false;
    if (b.saw && /^(cut|roll|rollWarn)$/.test(b.mode) && inSaw(a.x, up, b.saw, SAW.r - 14)) { bounce(); sfx.block(); burst(a.x, a.y, ['#fff', '#ffb45a'], 5, 80); return true; }
    if (!lifted()) return first.arrowMeetsBoss(a); if (b.mode === 'hoist') return false;
    for (const l of hangLog) if (hitWood(a, l, hangX(l), 14, CRANE.low, CRANE.low + CRANE.log, TUNE.boss.arrowHold[2] + 5)) return true;
    const x = a.x - b.x; if (Math.abs(x) < 24 && up < CRANE.fire + CRANE.slit && up > CRANE.fire - (sagging() ? CRANE.sag : CRANE.slit) && Math.abs(a.vy) < Math.abs(a.vx) * 0.55) { bounce(); if (b.open && b.shut <= 0) hitCore(); else sfx.block(); return true; }
    if (Math.abs(x) < 46 && up > (sagging() ? 146 : 168) && up < 262 && (Math.abs(x) < 24 || Math.abs(a.vy) > Math.abs(a.vx) * 0.55)) { bounce(); sfx.block(); burst(a.x, a.y, ['#fff', '#8fa0ad'], 5, 60); return true; }
    return false;
  };
  bossFalls = function () {
    if (!lifted()) return first.bossFalls(); window.feel?.('fall'); const b = boss; b.mode = 'fallen'; b.crumble = TUNE.boss.fall; b.open = true; for (const m of mobs) m.mode = 'flee'; b.offAt = b.x; b.splash = b.paid = false; b.ram = null; shed(); each(() => { if (p.on?.boss) { p.on = null; p.ground = false; } });
    const x = Math.min(b.x, WORLD.max - 130), steps = [...Array(6)].map(() => ({x, y: 900, w: 1, h: 1})); gate = {x, y: GROUND_Y, steps, foot: x - 60, lift: false, open: false}; buildLand();
  };
  stepBoss = function (dt) {
    const b = boss;
    if (b.phase > 1 && (b.mode === 'roar' || b.mode === 'rise' || b.mode === 'hoist')) {
      if (!dt) return;
      each(() => { p.safe = Math.max(p.safe, .2); });
      if (b.phase === 3 && b.mode === 'roar') { tick(dt); if (b.t <= 0) hoistBegins(); return; }
    }
    if (b.phase < 2 || b.mode === 'roar') { if (b.phase > 1 && b.t - dt <= 0) { tick(dt); return b.phase === 2 ? sawBegins() : hoistBegins(); } return first.stepBoss(dt); }
    if (b.mode === 'fallen') {
      if (!dt) return;
      if (!gate.open) { tick(dt); hoistFalls(dt); }
      if (gate.open) each(() => { if (state === 'play') climbOut(); });
      return;
    }
    const wasX = logX(), wasLift = b.lift, bx = b.x; tick(dt);
    if (b.phase === 3) { b.aim = toward(b.aim, b.face, dt * 1.7); return stepHoist(dt); }
    b.away = Math.abs(p.x - b.x) > 780 ? b.away + dt : 0; if (b.away > TUNE.boss.losesYou) { say(p.x, p.y - 60, 'The Master of Tongs fell asleep again'); return calmBoss(b.x); }
    stepSaw(dt); if (state !== 'play' || boss !== b) return; b.aim = toward(b.aim, b.face, dt * 1.7); b.step += b.x - bx; const dx = logX() - wasX, dy = wasLift - b.lift;
    for (const a of arrows) if (a.mode === 'planted' && a.log?.boss) { a.x += dx; a.y += dy; } if (p.on?.boss && p.ground) { p.x += dx; p.y += dy; } keepLog();
  };
  const tick = dt => { const b = boss; for (const k of ['flash', 'shut', 'slammed']) b[k] = Math.max(0, b[k] - dt); b.grabbed = Math.max(0, (b.grabbed || 0) - dt); b.t -= dt; b.doors = toward(b.doors, b.open ? 1 : 0, dt * 4); };
}
devBoss = function (phase) { calmBoss(); boss.x = BOSS_HOME - 60; boss.phase = phase; boss.mode = 'idle'; boss.t = 2.5; if (phase === 2) sawBegins(); if (phase === 3) hoistBegins(); }; // the developer menu
sleepUntilEye(); // it sleeps standing on its rails until the Eye has shone on it, and it never comes to the city

/* ---------- a phone, where Sella shoots by herself (controls/controls.js) ---------- */
Object.assign(LEVEL, {
  // Wait on the unbroken road until the raft is level with the planks.
  marches(u, dt) {
    if (boss.mode !== 'fallen' || boss.aloft < .09) return false;
    if (dt) walkMarch(u, boss.x - HOIST.half - 54 - u.back, dt, Math.max(TROOPS[u.kind].speed, MARCH.hurry), 1);
    return true;
  },
  aims: 'At the Master of Tongs she shoots steps into its log, then into the open furnace', warns: ['grabWarn', 'coalWarn', 'cutWarn', 'rollWarn', 'punchWarn', 'sweepWarn', 'swingWarn'],
  aim({fly}) {
    const b = boss, half = lifted() ? 24 : CRANE.front, side = lifted() ? Math.sign(p.x - b.x) || 1 : b.face, wood = lifted() ? hangLog.map(hangX) : [logX()], top = lifted() ? CRANE.low + CRANE.log : logTop(), low = lifted() ? CRANE.low : CRANE.low + b.lift;
    const meets = (x, y) => { const up = GROUND_Y - y, d = x - b.x; if (up < 0) return 'ground'; if (wood.some(l => Math.abs(x - l) < 14) && up > low && up < top) return {up, x}; if (Math.abs(d) < half) return d * side > 0 && up < CRANE.fire + CRANE.slit && up > CRANE.fire - (sagging() ? CRANE.sag : CRANE.slit) ? 'fire' : up > 122 ? 'iron' : null; return null; };
    if (b.open && b.shut <= 0 && (p.x - b.x) * side > half) for (const e of [0, 0.08, -0.08, 0.16, -0.16, 0.26]) { const a = side > 0 ? Math.PI - e : e; if (fly(a, meets, 0.6) === 'fire') return a; }
    if (b.phase > 1 || b.mode === 'fallen' || p.arrows < 2 || p.on?.crown) return null; const lx = logX(), d = lx - p.x, dir = Math.sign(d) || 1, here = GROUND_Y - p.y; if (Math.abs(d) > 200 || Math.abs(d) < 22) return null; // part one: the next step in its log
    const steps = arrows.filter(a => inWood(a) && a.log?.boss && a.hold - a.age > 1.5).map(a => GROUND_Y - a.y);
    for (const up of [52, 100]) { if (up < here - 14 || steps.some(s => Math.abs(s - up) < 26)) continue; if (up > here + 90) return null; for (let i = -6; i < 22; i++) { const a = dir > 0 ? -i * 0.05 : Math.PI + i * 0.05, s = fly(a, meets, 0.6); if (s?.up !== undefined && Math.abs(s.up - up) < 13) return a; } }
    return null;
  },
});
