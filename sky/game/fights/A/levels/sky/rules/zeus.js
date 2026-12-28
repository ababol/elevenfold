// The king's six locks. Only a spent lock can lose its gold cuff.
const GOLEM = {top: 210, half: 96, coreX: 0, aim: 60}, HAND = {run: 120, high: 42, wide: 74};
const ZEUS = {reach: 438, slam: 44, sweep: 222, step: 104, rain: 27, rest: 158};
Object.assign(TUNE.boss, {liftWarn: 2.45, combWarn: 2.85, rainWarn: 1.29, lies: 7.6});
const handAt = x => {
  if (!gate || !boss || boss.mode !== 'fallen') return 0;
  const d = x - gate.foot;
  return d < 0 || d > HAND.run + HAND.wide ? 0 : clamp((1.42 - boss.crumble) / .76, 0, 1) * HAND.high * clamp(d / HAND.run, 0, 1);
};
const cuffSide = i => i % 2 ? 1 : -1;
const cuffGone = i => !!(boss.shaved & (1 << i));
const cuffBare = i => !cuffGone(i) && (boss.mode === 'peek' ? i >= 4 : boss.mode === 'spent' && i === boss.lock);
const cuffX = i => boss.phase === 3 ? boss.x + 98 * cuffSide(i) : boss.spot;
const cuffY = i => boss.phase === 3 ? GROUND_Y - 70 : floorAt(cuffX(i)) - 26;
let bolts = []; // Reset by flock.js on every new game.
function beardMode(mode, time) {
  boss.mode = mode; boss.long = boss.t = time;
}
calmBoss = function (x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, long: 2, turn: 0,
    call: TUNE.boss.calls[0], onTop: 0, flash: 0, crumble: 0, away: 0, spot: x - 200, lock: 0, shaved: 0,
    sweep: false, row: 0, gap: 0, cutX: 0, cutY: 0, loose: 0, strike: 0};
  waves = []; rocks = []; flames = []; bolts.length = 0; gate = null;
};
wakeBoss = function () {
  if (boss.mode !== 'roam' || nextRift()) return;
  beardMode('roar', 2.4); if (!calm) shake = 5; sfx.thunder();
};
Object.assign(sfx, {thunder: () => { tone(95, 34, 0.9, 'sawtooth', 0.1); tone(1400, 300, 0.12, 'square', 0.03); },
  giggle: () => chord([196, 247, 294, 247], 0.09, 0.06), slam: () => tone(110, 40, 0.3, 'sine', 0.12)});
arrowMeetsBoss = function (a) {
  for (let i = 0; i < 6; i++) {
    if (!cuffBare(i) || Math.hypot((a.x - cuffX(i)) / 26, (a.y - cuffY(i)) / 24) > 1) continue;
    if (a.ghost) a.gone = true;
    a.mode = 'loose'; a.fell = 0; a.vx *= -0.22; a.vy = -118;
    hitCore(i); return true;
  }
  return false;
};
hitCore = function (i = boss.lock) {
  const b = boss;
  if (!cuffBare(i)) return;
  b.cutX = cuffX(i); b.cutY = cuffY(i); b.loose = 1.2;
  b.shaved |= 1 << i; b.hits++; b.flash = 0.35;
  window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.1, 6);
  burst(b.cutX, b.cutY, ['#ffd766', '#fff', '#ffb65c'], 32, 215);
  if (b.hits < 2) {
    if (b.phase < 3) beardMode('ruffled', 2.55);
    else {
      // He snatches the remaining curl back over his eye.
      b.lock = i ^ 1; beardMode('hide', 0.53);
    }
    return;
  }
  b.hits = 0; waves = []; rocks = [];
  if (b.phase === 3) return bossFalls();
  b.phase++; b.turn = 0;
  each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); });
  beardMode('roar', TUNE.boss.change[b.phase]); sfx.thunder();
};
bossFalls = function () {
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee';
  const b = boss; b.mode = 'fallen'; b.shaved = 63; b.crumble = b.long = TUNE.boss.lies;
  waves = []; rocks = []; for (const s of swells) sinkSwell(s, true); sfx.giggle();
  const foot = b.x - ZEUS.rest - HAND.run, x = foot + HAND.run + HAND.wide * 0.5;
  const steps = Array.from({length: 6}, () => ({x, y: 1900, w: 1, h: 1}));
  gate = {x, y: GROUND_Y - HAND.high, steps, foot, lift: false, open: false};
  buildLand(); chestLoot({x: foot - 90, y: 150, q: BEST}); dropCoins(foot - 60, 150, 14);
};

// Keep each blow on the side where she stood when he wound up.
function rainRow() {
  bolts.length = 0;
  for (let i = -5; i <= 5; i++) if (rainHere(i)) bolts.push(boss.x + i * ZEUS.step);
  beardMode('rain', TUNE.boss.rainWarn);
}
function liftLock() {
  const b = boss, T = TUNE.boss, side = Math.sign(p.x - b.x) || -1;
  b.face = side; b.lock = (b.phase - 1) * 2 + +(side > 0);
  if (cuffGone(b.lock)) b.lock ^= 1;
  b.spot = b.x + side * clamp(Math.abs(p.x - b.x), 106, ZEUS.reach);
  b.sweep = b.phase === 1 && b.turn % 2 === 1; b.turn++;
  if (b.phase === 3) {
    b.row = 0; b.gap = side * 2; rainRow();
  } else if (b.phase === 2) beardMode('comb', T.combWarn);
  else beardMode('lift', T.liftWarn);
}
const sweepFrom = () => boss.spot - boss.face * ZEUS.sweep;
const sweepX = () => boss.spot - boss.face * ZEUS.sweep * clamp(boss.t / boss.long, 0, 1);
const rainHere = i => Math.abs(i - boss.gap) > 1;
function landLock() {
  const b = boss, electric = b.phase === 2;
  b.strike = 0.44;
  window.feel?.('slam'); if (!calm) shake = 5;
  if (electric) sfx.thunder(); else sfx.slam();
  burst(b.spot, floorAt(b.spot) - 5, ['#fff', '#ffe1bc', '#b6dfff'], 21, 174);
  if (electric) {
    for (let d = -1; d <= 1; d += 2) waves.push({x: b.spot, from: b.spot, d, own: true, crackle: true, tall: 23, reach: 360});
  } else if (!b.sweep) {
    each(() => { if (Math.abs(p.x - b.spot) < ZEUS.slam && p.y > floorAt(b.spot) - 64 && p.dodge <= 0) hurtPlayer(b.spot); });
    for (const u of targets()) if (Math.abs(u.x - b.spot) < ZEUS.slam) hurtUnit(u);
  }
  beardMode('spent', 4);
}
// swell.js calls this once for each player, just after jumping.
function overHer() {
  const b = boss;
  if (b.mode === 'sweep' && Math.abs(p.x - sweepX()) < 24 && p.y > GROUND_Y - 35 && p.dodge <= 0) hurtPlayer(sweepX());
  if (b.mode === 'shower' && b.t > 0.09 && p.dodge <= 0) {
    const i = Math.round((p.x - b.x) / ZEUS.step), x = b.x + i * ZEUS.step;
    if (Math.abs(i) <= 5 && rainHere(i) && Math.abs(p.x - x) < ZEUS.rain) hurtPlayer(x);
  }
}
LEVEL.hazards = dt => {
  for (const w of waves) if (w.crackle && hillAt(w.x, SWELL.half * 0.6)) w.gone = true;
  for (let i = waves.length - 1; i >= 0; i--) if (waves[i].gone) waves.splice(i, 1);
};
stepBoss = function (dt) {
  if (!dt) return;
  const b = boss, T = TUNE.boss;
  if (b.mode === 'roam') return;
  b.flash = Math.max(0, b.flash - dt); b.loose = Math.max(0, b.loose - dt); b.strike = Math.max(0, b.strike - dt);
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; climbOut(); return;
  }
  const far = Math.abs(p.x - b.x) > 800 && (!team || heroes().every(q => Math.abs(q.x - b.x) > 800));
  b.away = far ? b.away + dt : 0;
  if (b.away > T.losesYou) return calmBoss();
  if (b.phase < 3 && (b.call -= dt) <= 0) {
    b.call = T.calls[b.phase - 1];
    if (!mobs.some(m => Math.abs(m.x - b.x) < 900)) spawnMob('lamb', clamp(p.x - 315, LINES[LAST] + 60, WORLD.max - 20), {raid: true, awake: true});
  }
  if ((b.t -= dt) > 0) return;
  switch (b.mode) {
    case 'lift': if (b.sweep) beardMode('sweep', 0.88); else landLock(); break;
    case 'comb': case 'sweep': landLock(); break;
    case 'rain': beardMode('shower', 0.34); sfx.thunder(); break;
    case 'shower':
      if (++b.row < 3) { b.gap -= b.face * 2; rainRow(); }
      else beardMode('part', 0.55);
      break;
    case 'part': beardMode('peek', 5); break;
    case 'peek': beardMode('hide', 0.53); break;
    case 'spent': beardMode('idle', 1.2); break;
    default: liftLock();
  }
};
devBoss = function (phase) {
  calmBoss(); boss.lit = 1; boss.phase = phase; boss.shaved = (1 << (phase * 2 - 2)) - 1; beardMode('idle', 2.5);
};
Object.assign(LEVEL, {
  how: () => boss.phase === 1 ? 'Dodge his beard and shoot the gold ring on the ground' : boss.phase === 2 ? 'Jump over the lightning and shoot the spent ring' : 'Follow the gap in the rain. Shoot the rings when he peeks',
  aims: 'Dodge the beard, jump over lightning and follow the gap in the rain. She shoots the exposed rings',
  warns: ['liftWarn', 'combWarn', 'rainWarn'], eyeUp: -20, close: 60,
  aim({angleTo}) {
    let pick = -1, best = 375;
    for (let i = 0; i < 6; i++) if (cuffBare(i)) {
      const d = Math.hypot(cuffX(i) - p.x, cuffY(i) - p.y + 20);
      if (d < best) { best = d; pick = i; }
    }
    if (pick < 0) return null;
    return angleTo({x: cuffX(pick), y: cuffY(pick)}, 0);
  },
});
sleepUntilEye();
// The view supplies a writer into its preallocated warning strip.
function dangers(mark) {
  const b = boss, k = 1 - b.t / b.long;
  if (b.mode === 'lift' && b.sweep) mark(Math.min(sweepFrom(), b.spot) - 24, Math.max(sweepFrom(), b.spot) + 24, k, b.face);
  else if (b.mode === 'lift') mark(b.spot - ZEUS.slam, b.spot + ZEUS.slam, k);
  else if (b.mode === 'comb') {
    mark(b.spot - 23, b.spot + 23, k);
    mark(b.spot - 360, b.spot - 23, k, -1, 1);
    mark(b.spot + 23, b.spot + 360, k, 1, 1);
  } else if (b.mode === 'rain') for (const x of bolts) mark(x - ZEUS.rain, x + ZEUS.rain, k);
}
