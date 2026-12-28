// Steal his thunder. Each cast leaves conductors in the cloud. Only the player's arrows carry their charge.
const GOLEM = {top: 210, half: 96, coreX: 0, aim: 60}, HAND = {run: 120, high: 42, wide: 74};
const ZEUS = {rest: 158, radius: 32, tall: 111, arcLow: 16, arcHigh: 69};
const SPARKS = ['#fff', '#ffc444', '#9576ed'];
let bolts = [];
const handAt = x => {
  if (!gate || !boss || boss.mode !== 'fallen') return 0;
  const k = clamp(1 - boss.crumble / 1.4, 0, 1), d = x - gate.foot;
  return d < 0 || d > HAND.run + HAND.wide ? 0 : k * HAND.high * clamp(d / HAND.run, 0, 1);
};
function zeusMode(mode, time) { boss.mode = mode; boss.t = boss.long = time; }
calmBoss = function (x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, dir: -1, face: -1, step: 0, turn: 0, shut: 0, onTop: 0,
    flash: 0, crumble: 0, away: 0, broken: 0, dent: 0, side: -1, arc: 0, volley: 0, shock: 0,
    spot: x - 220, open: 0, call: TUNE.boss.calls[0]};
  zeusMode('roam', 9);
  waves = []; rocks = []; flames = []; bolts = []; gate = null;
};
wakeBoss = function () {
  if (boss.mode !== 'roam' || nextRift()) return;
  zeusMode('roar', 2.4); if (!calm) shake = 5; sfx.thunder();
};
Object.assign(sfx, {thunder: () => { tone(95, 34, 0.9, 'sawtooth', 0.1); tone(1400, 300, 0.12, 'square', 0.03); },
  giggle: () => chord([196, 247, 294, 247], 0.09, 0.06), sweep: () => tone(320, 120, 0.35, 'triangle', 0.06)});

// The outer bolt is always within a short run of the throw's mark. The last bolt stays on her side.
function castThunder() {
  const b = boss, side = b.side = b.phase === 1 && b.broken ? -b.broken : p.x < b.x ? -1 : 1;
  b.turn++; b.volley++; b.spent = false; b.arc = 0;
  zeusMode('cast', TUNE.boss.boltWarn + 1.35);
  const reach = clamp(Math.abs(p.x - b.x) + (b.phase === 2 ? 68 : b.phase === 3 ? -40 : -8), b.phase === 1 ? 213 : 215, side < 0 ? 352 : 456);
  b.spot = b.x + side * reach;
  const mark = x => bolts.push({x, age: 0, lift: 0, id: b.volley * 4 + bolts.length});
  if (b.phase === 3) mark(b.x - side * 228);
  if (b.phase > 1) mark(b.x + side * (reach - 132));
  mark(b.spot);
}
const thunderBend = b => b.phase === 2 && b.mode === 'live' ? ease01((2.7 - b.t) / 1.35) * ease01(b.t / .65) : 0;
const thunderUp = b => b.phase === 1 ? 104 : b.phase === 2 ? 119 - 67 * thunderBend(b) : 302;
const conducts = q => boss.mode === 'live' && !boss.spent && !q.lift && (boss.phase !== 3 || boss.t <= 5 && q === bolts[2]);
const liveArc = b => b.phase === 2 && b.mode === 'live' && bolts[0].age >= 1.25 && b.t > 1.4;
function landThunder() {
  const b = boss;
  zeusMode('live', b.phase === 1 ? 7 : b.phase === 2 ? 7.4 : 7.6);
  b.arc = b.turn % 2 ? ZEUS.arcLow : ZEUS.arcHigh;
  window.feel?.('slam'); sfx.thunder(); if (!calm) shake = 5;
  for (const q of bolts) {
    burst(q.x, floorAt(q.x) - 6, SPARKS, 20, 180);
    each(() => { if (Math.abs(p.x - q.x) < ZEUS.radius && p.dodge <= 0) hurtPlayer(q.x); });
    for (const u of targets()) if (Math.abs(u.x - q.x) < ZEUS.radius) hurtUnit(u);
  }
}
function ring(x) {
  for (const d of [-1, 1]) waves.push({x, from: x, d, own: true, fast: 242, tall: 21, reach: 495});
  burst(x, floorAt(x), SPARKS, 23, 174); sfx.thunder();
}
LEVEL.hazards = dt => {
  const b = boss;
  if (liveArc(b) && (p.x - bolts[0].x) * (p.x - b.spot) < 0 && p.dodge <= 0) {
    const y = GROUND_Y - b.arc;
    if (p.y > y - 5 && p.y < y + 38) hurtPlayer(b.spot);
  }
  for (const w of waves) if (swellAt(w.x) > 18) { w.gone = true; w.tall = -1; }
};
// The floor calls this for each player, including the second archer.
function overHer(dt) {
  if (!dt || !awake()) return;
  const b = boss;
  b.face += (clamp((p.x - b.x) / 220, -1, 1) - b.face) * (1 - Math.exp(-5 * dt));
}

function dangers(list) {
  if (boss.mode !== 'cast') return 0;
  for (let i = 0; i < bolts.length; i++) {
    const d = list[i], x = bolts[i].x;
    d.a = x - ZEUS.radius; d.b = x + ZEUS.radius; d.k = 1 - boss.t / boss.long;
  }
  return bolts.length;
}

// A charged arrow takes the next rod in its path, then bends up into the gold.
const hasPlate = side => boss.phase !== 1 || boss.broken !== side;
const targetX = side => boss.x + (boss.phase === 1 ? side * 126 : 0);
LEVEL.steady = a => !!a.charge;
LEVEL.fly = (a, dt) => {
  if (!a.charge) return false;
  const b = boss;
  if (a.cast !== b.volley || b.mode !== 'live') { a.charge = 0; return false; }
  let x = targetX(a.side), y = GROUND_Y - thunderUp(b);
  if (b.phase === 2 && a.rod === bolts[1].id && conducts(bolts[0])) {
    x = bolts[0].x; y = floorAt(x) - 54;
  }
  a.a = Math.atan2(y - a.y, x - a.x);
  const speed = 748 + 120 * (a.charge - 1);
  a.vx = speed * Math.cos(a.a); a.vy = speed * Math.sin(a.a);
  a.x += a.vx * dt; a.y += a.vy * dt;
  return true;
};
arrowMeetsBoss = function (a) {
  const b = boss;
  if (!awake() || b.mode === 'roar' || b.mode === 'pop') return false;
  const side = a.charge ? a.side : Math.sign(a.x - b.x) || 1;
  if (a.vx * side < 0 && hasPlate(side)) for (const q of bolts) {
    if (!conducts(q) || a.rod === q.id || Math.abs(a.x - q.x) > 12 || a.y < floorAt(q.x) - ZEUS.tall - 7) continue;
    if (!a.charge) { a.fromX = a.x; a.fromY = a.y; } a.rod = q.id; a.charge = (a.charge || 0) + 1; a.cast = b.volley; a.side = side;
    burst(a.x, a.y, SPARKS, 8, 94); sfx.caught();
  }
  if (b.phase === 3 && b.mode !== 'live') return false;
  if (!hasPlate(side) || Math.abs(a.x - targetX(side)) > (b.phase === 3 ? 115 : 29) || Math.abs(a.y - GROUND_Y + thunderUp(b)) > 28) return false;
  if (a.ghost) a.gone = true;
  a.mode = 'loose'; a.vx = side * 112; a.vy = -126;
  if (!a.charge || b.spent || b.shut || b.mode !== 'live') { burst(a.x, a.y, SPARKS, 7, 85); sfx.block(); }
  else if (b.phase === 2 && !b.dent && a.charge < 2) {
    b.dent = 1; b.shut = .45; burst(a.x, a.y, SPARKS, 15, 140); sfx.block();
  } else { b.fromX = a.fromX; b.fromY = a.fromY; hitCore(side); }
  return true;
};
hitCore = function (side = boss.side) {
  const b = boss;
  b.flash = .35; b.shut = .85; b.dent = 0;
  b.struck = side; b.atX = targetX(side); b.atY = GROUND_Y - thunderUp(b);
  window.feel?.('core'); sfx.kill(); sfx.caught(); hit(.105, 7); burst(b.atX, b.atY, SPARKS, 36, 222);
  if (b.phase === 1) b.broken = side;
  if (b.phase === 2) { b.spent = true; b.t = Math.min(b.t, 3.1); }
  if (b.phase === 3) { zeusMode('pop', 3.2); b.shock = b.long; bolts = []; }
  if (++b.hits < 2) return;
  b.hits = 0; b.turn = 0; b.old = null; waves = []; bolts = []; rocks = [];
  if (b.phase === 3) return bossFalls();
  b.phase++; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); });
  zeusMode('roar', TUNE.boss.change[b.phase]); sfx.thunder();
};
bossFalls = function () { // he yawns, lies down again and opens his hand on the cloud: that is the way on
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; const b = boss; b.mode = 'fallen'; b.crumble = b.long = TUNE.boss.lies; b.open = 0; waves = []; rocks = []; bolts = []; for (const s of swells) sinkSwell(s, true); sfx.giggle();
  const foot = b.x - ZEUS.rest - HAND.run, x = foot + HAND.run + HAND.wide * 0.5, steps = [...Array(6)].map(() => ({x, y: 1900, w: 1, h: 1})); // the shared rules ask for steps: here they lie deep under the cloud
  gate = {x, y: GROUND_Y - HAND.high, steps, foot, lift: false, open: false}; buildLand(); chestLoot({x: foot - 90, y: 150, q: BEST}); dropCoins(foot - 60, 150, 14);
};

stepBoss = function (dt) {
  if (!dt) return;
  const b = boss, T = TUNE.boss;
  b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.shock = Math.max(0, b.shock - dt);
  if (b.mode === 'roam') return;
  if (b.mode === 'fallen') { b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; climbOut(); return; }
  b.away = heroes().every(q => Math.abs(q.x - b.x) > 800) ? b.away + dt : 0;
  if (b.away > T.losesYou) return calmBoss();
  if (b.old && (b.old.age += dt) >= 7) { ring(b.old.x); b.old = null; }
  // A stray lamb keeps a distant army busy.
  if ((b.call -= dt) <= 0) {
    b.call = T.calls[b.phase - 1];
    if (b.phase < 3 && !mobs.some(m => Math.abs(m.x - b.x) < 800)) {
      spawnMob('lamb', b.x - 414, {raid: true, awake: true});
    }
  }
  b.t -= dt;
  if (b.mode === 'live') {
    for (let i = 0; i < bolts.length; i++) {
      const q = bolts[i]; q.age += dt;
      const lift = b.phase === 3 && i < 2 ? (6.95 - i * 1.02 - b.t) / .86 : b.phase === 2 ? (1.25 - b.t) / 1.15 : 0;
      if (!q.lift && lift > 0) sfx.sweep();
      q.lift = clamp(lift, 0, 1);
    }
    // Wind the next throw while the first rod finishes humming on the far side.
    if (b.phase === 1 && b.side === b.broken && b.t > 0 && b.t < 3.8) {
      b.old = bolts.pop(); castThunder(); return;
    }
    if (b.t <= 0) {
      if (b.phase !== 2) ring(b.spot);
      bolts = []; zeusMode('idle', b.phase === 2 ? .4 : .75);
    }
  } else if (b.t <= 0) {
    if (b.mode === 'cast') landThunder();
    else castThunder();
  }
};
devBoss = function (phase) { calmBoss(); boss.lit = 1; boss.phase = phase; zeusMode('idle', 1.2); };
Object.assign(LEVEL, {
  aims: 'Stand beyond a planted bolt. She shoots through it toward Zeus', warns: ['boltWarn'], eyeUp: -20, close: 60,
  how: () => boss.phase === 1 ? 'Shoot through a bolt at each shoulder. Change sides' : boss.phase === 2 ? 'Shoot through both bolts at his gold' : 'Shoot through the last bolt at the one he holds',
  aim({angleTo}) {
    const side = Math.sign(p.x - boss.x);
    if (!hasPlate(side) || boss.shut || arrows.some(a => a.mode === 'fly' && mine(a))) return null;
    for (let i = bolts.length - 1; i >= 0; i--) {
      const q = bolts[i], d = side * (p.x - q.x);
      if (conducts(q) && d > 9 && d < 300 && side * (q.x - boss.x) > 0) return angleTo({x: q.x, y: floorAt(q.x) - 49}, 0);
    }
    return null;
  }
});
sleepUntilEye();
