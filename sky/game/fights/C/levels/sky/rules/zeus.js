// Climb the king. Each moving foothold is also the pattern for its visible curl or cuff.
const GOLEM = {top: 245, half: 122, coreX: 0, aim: 70}, HAND = {run: 120, high: 42, wide: 74};
const ZEUS = {rest: 158, fist: 47, slap: 43, crown: 307};
Object.assign(TUNE.boss, {windup: 2, gulp: 2.1, feel: 2.35, lies: 8});
let bolts = []; // reset along with the flock
const handAt = x => {
  if (!gate || !boss || boss.mode !== 'fallen') return 0;
  const d = x - gate.foot;
  return d < 0 || d > HAND.run + HAND.wide ? 0 : ease01((2.75 - boss.crumble) / 1.64) * HAND.high * clamp(d / HAND.run, 0, 1);
};
const kingMode = (mode, seconds) => { boss.mode = mode; boss.t = boss.long = seconds; };
calmBoss = function (x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, dir: -1, face: -1, t: 0, step: 0, turn: 0, call: 16,
    shut: 0, onTop: 0, flash: 0, slammed: 0, crumble: 0, away: 0, spot: x - 241,
    broken: 0, last: 0, summit: false, scored: false, ledges: [], lean: 0};
  kingMode('roam', 2);
  waves = []; rocks = []; flames = []; bolts = []; gate = null;
};
wakeBoss = function () {
  if (boss.mode !== 'roam' || nextRift()) return;
  kingMode('roar', 3.2); sfx.thunder();
};
devBoss = function (phase) {
  calmBoss(); boss.lit = 1; boss.phase = phase; boss.broken = (1 << (2 * phase - 2)) - 1;
  kingMode('idle', phase === 3 ? 5 : 1.35); kingSteps();
};
Object.assign(sfx, {thunder: () => { tone(95, 34, 0.9, 'sawtooth', 0.1); tone(1400, 300, 0.12, 'square', 0.03); }, giggle: () => chord([196, 247, 294, 247], 0.09, 0.06), slam: () => tone(110, 40, 0.3, 'sine', 0.12), sweep: () => tone(320, 120, 0.35, 'triangle', 0.06)});
const kingAge = b => b.long - (b.mode === 'fallen' ? b.crumble : b.t);
const kingBit = (part, side) => 1 << (2 * part - (side < 0 ? 2 : 1));
const kingSide = () => boss.hits ? -boss.last : p.x < boss.x ? -1 : 1;
const kingHeight = part => part === 1 ? 165 : 201;
const kingSpan = part => part === 1 ? 116 : 57;
const kingTop = b => ZEUS.crown + 4 * Math.sin(b.lean);
function kingStep(i, x, h, width) {
  const b = boss, l = b.ledges[i] ||= {boss: true, rung: i, x, y: GROUND_Y - h};
  const left = b.x + x - width / 2, top = GROUND_Y - h;
  if (team || p.on?.rung === i) each(() => {
    if (p.on?.rung === i && p.ground) { p.x += left - l.x; p.y = top; }
  });
  l.x = left; l.y = top; l.w = width;
}
function kingSteps() {
  const b = boss, age = kingAge(b);
  if (!awake() || b.mode === 'roar' && (b.phase === 1 || age < 2.8)) { b.ledges.length = 0; return; }
  if (b.phase === 1) {
    if (b.mode !== 'stuck') { b.ledges.length = 0; return; }
    const d = b.face, tug = 6 * Math.sin(age * 5) ** 4;
    kingStep(0, b.spot - b.x, 53 + tug, 85);
    kingStep(1, d * 183, 103 + tug, 76);
    kingStep(2, d * 122, 148, 77);
  } else {
    // The tips overlap the hollow. A jump without steering always finds the next curl.
    const high = b.phase === 3 && (b.mode !== 'roar' || age > 3.2);
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(now * 1.42 + i * 1.8);
      kingStep(i, (i % 2 ? 31 : -31) + 10 * sway, 54 + 58 * i + 6 * Math.cos(now * 1.42 + i), 169 - 17 * i);
    }
    if (high) {
      for (let i = 0; i < 2; i++) kingStep(i + 3, (i ? 1 : -1) * 86, 239 + 3 * Math.sin(now * 2 + i), 89);
      kingStep(5, 0, kingTop(b), 174);
    }
  }
}
footholds = () => boss.ledges;
function overHer(dt) {
  if (!awake() && !gate) return;
  if (p.slide > 0) {
    p.slide -= dt;
    if (p.ground || p.vy < 0) p.slide = 0;
    else p.vy = Math.min(115, p.vy);
  }
}
function releaseKing() {
  each(() => { if (p.on?.boss) { p.slide = 1.8; p.on = null; p.ground = false; p.vx = (p.x < boss.x ? 1 : -1) * 92; } });
  boss.ledges.length = 0;
}
// Remember where the shot left the string. A falling archer keeps the shot she earned.
const cloudArrow = LEVEL.arrow;
LEVEL.arrow = (a, dt) => {
  if (a.mode === 'fly' && a.launch === undefined) { a.launch = GROUND_Y - p.y; a.bank = p.x - boss.x; }
  return cloudArrow(a, dt);
};
function canRing(d, up, x) {
  const b = boss;
  if (!awake() || b.phase === 3 || b.mode === 'roar' || b.shut || b.broken & kingBit(b.phase, d)) return false;
  return b.phase === 1 ? d * x > 72 && (up > 86 || up > 42 && hillAt(b.x + x)) && b.mode === 'stuck' && b.face === d :
    up > 135 && d * x > -21 && b.mode === 'idle';
}
arrowMeetsBoss = function (a) {
  const b = boss;
  for (let d = -1; d <= 1; d += 2) {
    if (!canRing(d, a.launch, a.bank)) continue;
    const dx = a.x - b.x - d * kingSpan(b.phase), dy = a.y - GROUND_Y + kingHeight(b.phase);
    if (dx * dx + dy * dy > 26 * 26) continue;
    comeBack(a); hitCore(d); return true;
  }
  return false;
};
hitCore = function (d = boss.face) {
  const b = boss;
  if (b.phase === 3 && b.broken & kingBit(3, d)) d = -d;
  b.last = d; b.broken |= kingBit(b.phase, d); b.hits++; b.flash = .45; b.shut = 1;
  window.feel?.('core'); sfx.caught(); hit(.085, 5);
  if (b.phase < 3) burst(b.x + d * kingSpan(b.phase), GROUND_Y - kingHeight(b.phase), ['#ffe989','#fff','#58bcff'], 24, 166);
  if (b.hits < 2) { if (b.phase === 2) { b.shut = 4.9; kingMode('gulp', TUNE.boss.gulp); } return; }
  b.hits = 0; releaseKing();
  if (b.phase === 3) return bossFalls();
  b.phase++; b.turn = 0; b.call = 14;
  each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); });
  kingMode('roar', TUNE.boss.change[b.phase]); sfx.thunder();
};
bossFalls = function () { // he yawns, lies down again and opens his hand on the cloud: that is the way on
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; const b = boss; b.mode = 'fallen'; b.crumble = b.long = TUNE.boss.lies; b.ledges.length = 0; waves = []; rocks = []; bolts = []; for (const s of swells) sinkSwell(s, true); sfx.giggle();
  const foot = b.x - ZEUS.rest - HAND.run, x = foot + HAND.run + HAND.wide * 0.5, steps = [...Array(6)].map(() => ({x, y: 1900, w: 1, h: 1})); // the shared rules ask for steps: here they lie deep under the cloud
  gate = {x, y: GROUND_Y - HAND.high, steps, foot, lift: false, open: false}; buildLand(); chestLoot({x: foot - 90, y: 150, q: BEST}); dropCoins(foot - 60, 150, 14);
};
function windFist() {
  const b = boss;
  b.face = kingSide(); b.spot = b.x + b.face * clamp(Math.abs(p.x - b.x), 217, 267);
  kingMode('windup', TUNE.boss.windup);
}
function feelAround() {
  const b = boss;
  b.summit = p.y < GROUND_Y - 183 && Math.abs(p.x - b.x) < 133;
  b.face = p.x < b.x ? -1 : 1;
  b.spot = b.x + b.face * (b.summit ? 40 : clamp(Math.abs(p.x - b.x), 0, 328));
  b.scored = false; b.pair = b.hits === 1;
  kingMode('feel', TUNE.boss.feel);
}
const slapRadius = b => ZEUS.slap + 20 * b.hits;
function kingBlow(slap) {
  const b = boss, r = slap ? slapRadius(b) : ZEUS.fist;
  b.slammed = .45; window.feel?.('slam'); sfx.slam();
  if (!calm) shake = 6;
  let missed = true;
  each(() => {
    if (Math.abs(p.x - b.spot) > r || p.dodge > 0 || (slap && b.summit ? p.y > GROUND_Y - 189 : p.y < GROUND_Y - 87)) return;
    missed = false; hurtPlayer(b.spot);
  });
  if (!slap || !b.summit) for (const u of targets()) if (Math.abs(u.x - b.spot) < r) hurtUnit(u);
  if (slap) b.scored = missed && heroes().some(q => Math.abs(q.x - b.x) < 480);
  kingMode(slap ? 'slap' : 'stuck', slap ? 1.15 : 5);
}
const kingShock = (b, i) => b.mode === 'laugh' ? kingAge(b) - (2 - i) * .39 : -1;
function laughAt(dt) {
  const b = boss;
  for (let i = 2; i >= 0; i--) {
    const l = b.ledges[i], t = kingShock(b, i);
    if (t < 0 || t > .46) continue;
    if (t < dt) sfx.thunder();
    each(() => {
      if (p.dodge <= 0 && Math.abs(p.x - b.x) > 31 && Math.abs(Math.abs(p.x - l.x - l.w / 2) - l.w / 2 + 20) <= 21 && Math.abs(p.y - l.y) < 24) hurtPlayer(b.x);
    });
  }
}
stepBoss = function (dt) {
  if (!dt) return;
  const b = boss, T = TUNE.boss;
  b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt);
  if (b.mode === 'roam') return;
  if (b.mode === 'fallen') { b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; climbOut(); return; }
  b.t -= dt; b.lean += dt;
  b.away = heroes().every(q => Math.abs(q.x - b.x) > 800) ? b.away + dt : 0;
  if (b.away > T.losesYou) return calmBoss(b.x);
  if ((b.call -= dt) <= 0) {
    b.call = T.calls[b.phase - 1];
    if (!mobs.some(m => Math.abs(m.x - b.x) < 780)) spawnMob('lamb', b.x - 375, {raid: true, awake: true});
  }
  if (b.mode === 'laugh') laughAt(dt);
  if (b.t <= 0) switch (b.mode) {
    case 'roar': if (b.phase === 2) kingMode('gulp', T.gulp);
      else kingMode('idle', b.phase === 3 ? 5.85 : 1.31);
      break;
    case 'idle':
      if (b.phase === 1) windFist();
      else if (b.phase === 2) kingMode('gulp', T.gulp);
      else feelAround();
      break;
    case 'windup': kingBlow(false); break;
    case 'stuck': releaseKing(); kingMode('shake', 1.55); break;
    case 'shake': kingMode('idle', 1.1); break;
    case 'gulp': kingMode('laugh', 2.3); sfx.giggle(); break;
    case 'laugh': kingMode('idle', 2.7); break;
    case 'feel': kingBlow(true); break;
    case 'slap':
      kingMode('dizzy', 3.42);
      if (b.scored) hitCore(b.face);
      break;
    case 'dizzy': kingMode('idle', 3.65); break;
  }
  kingSteps();
};
function dangers(mark) {
  const b = boss, k = kingAge(b) / b.long;
  if (b.mode === 'windup' || b.mode === 'feel') {
    const r = b.mode === 'windup' ? ZEUS.fist : slapRadius(b);
    mark(b.spot - r, b.spot + r, b.mode === 'feel' && b.summit ? kingTop(b) : 0, k);
  }
}
Object.assign(LEVEL, {
  barTop: () => true,
  how: () => boss.phase === 1 ? 'Climb each stuck fist and shoot the shoulder clasp' : boss.phase === 2 ? 'Climb his beard and shoot both bells' : 'Run out of the slap on his crown or the road',
  aims: 'Climb each arm and then his beard. She shoots the clasps and bells. Dodge his palms',
  warns: ['windup','gulp','feel'], eyeUp: -20, close: 60,
  aim({angleTo}) {
    const b = boss;
    for (let i = 0; i < 2; i++) {
      const d = i ? -kingSide() : kingSide();
      if (canRing(d, GROUND_Y - p.y, p.x - b.x)) return angleTo({x: b.x + d * kingSpan(b.phase), y: GROUND_Y - kingHeight(b.phase)}, 0);
    }
    return null;
  }
});
sleepUntilEye();
