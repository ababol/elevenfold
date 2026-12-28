// Climb the king, made simple (picked by Arnaud, 2026-12-28, after "its too messy i dont understand anything"): The stuck fist, The ladder, Slap yourself.
// ONE RULE A PART. Only one thing moves at a time, nobody else gets in the way (the army stays at the last wall, the flock runs off), a fall costs nothing, and the gold sun is always what to shoot.
// 1: his fist is stuck in the cloud, his arm is a ramp: run up and shoot the sun on that shoulder, then the same on the other side, and once more.
// 2: four curls of his beard, always in the same places. He tucks in his chin and one curl turns red, then lightning runs through it. He laughs with his head thrown back: now the sun under his chin is bare. From the top curl she shoots it. Three times.
// 3: he has sunk into the cloud up to his shoulders, she stands on his hair. A red hand shows where he will slap. She runs out of it and he hits himself. Four times.
// THE SWEEP, in parts 1 and 3: before each blow but the first his open hand wipes flat along the cloud, later along his own hair. The whole way is red: jump over the hand.
// Harder since 2026-12-28 (Arnaud: "a bit easy to dodge his attack no? Could we make some of them target more area a bit quicker? Or add additional one ?"): wider and quicker blows that follow her until TUNE.boss.locks seconds before they land, two red curls the second time, the sweep. Still one blow at a time, with a rest behind each, and a jump or a dodge is enough.
// Taller and stricter since 2026-12-28, 13:20 UTC (Arnaud: "in phase 3 i can just leave his head to dodge his attack", "make it a bit taller too othwerwise with triple jump i dont even have to mount his arm", part 2: "introduce another mechanic too"): three jumps in a row lift her 214, so no sun can be hit from below 220. Part 2 has four curls, and he combs his beard: the hand crosses at the height she stands on. Part 3: he only hits himself while somebody is on his head; whoever leaves it is followed by the hand, down over his shoulder and along the cloud.
// Nobody rests on the beard since 2026-12-28, 14:20 UTC (Arnaud, part 2: "i can stay on top really long, so it's easy, maybe those cloud should have thunder attack more often to force me to re-jump"): a curl that was struck rolls up for a moment (boss.furl), so a hop on the spot no longer keeps her up there. While the sun is bare, lightning goes on running into the curl she stands on (boss.spark, always with a red warning), and after a hit all curls let go of her.
// boss.mode: roam, roar (waking and the two changes), idle, windup, stuck, shake, sway (the hand is laid down for the sweep), wipe (it sweeps) | gulp (curls are red), laugh (lightning in them) | feel, slap, dizzy, sway, wipe | fallen
const GOLEM = {top: 360, half: 150, coreX: 0, aim: 70}, HAND = {run: 120, high: 42, wide: 74};
// Heights above the road and distances from his middle, in pixels. ARM: the ramp, from the fist to the shoulder. CURLS: middle, height, width. HAIR: the top of his head in part 3, SHOULDERS: the steps to it from the road
const WIPE = {near: 80, far: 400, half: 30, high: 34, beard: 150, hair: 126, slide: [135, 450]}; // the sweep: from and to beside him on the road, half the hand, how high it reaches, how far to both sides on his beard and on his hair. slide: part 3, from his shoulder down onto the cloud and on
const ZEUS = {rest: 200, fist: 70, reach: [300, 375], sun: 28}, ARM = {out: 36, wrist: 46, end: 100, top: 228, in: 50};
const CURLS = [[-84, 62, 106], [78, 124, 104], [-70, 186, 102], [62, 248, 100]], HAIR = {high: 166, wide: 270}, SHOULDERS = {x: 172, high: 78, wide: 80}, SHOT = [220, 240];
Object.assign(TUNE.boss, {windup: [1.35, 1.15, 1], locks: 0.55, stuck: 6, tug: 1.4, waits: 5, gulp: [1.25, 1.1, 1], bolt: 0.35, feel: [1.3, 1.1, 1, 0.9], slapR: [58, 64, 70, 74], sway: [1, 1.05, 0.85], after: 1.1, wipe: 0.5, bare: [4.4, 4, 3.8], alone: 1.6, spark: 1, every: 2, furl: 2, lies: 8});
let bolts = []; // reset along with the flock
const handAt = x => {
  if (!gate || !boss || boss.mode !== 'fallen') return 0;
  const d = x - gate.foot;
  return d < 0 || d > HAND.run + HAND.wide ? 0 : ease01((2.75 - boss.crumble) / 1.64) * HAND.high * clamp(d / HAND.run, 0, 1);
};
const kingMode = (mode, seconds) => { boss.mode = mode; boss.t = boss.long = seconds; };
calmBoss = function (x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, dir: -1, face: -1, t: 0, step: 0, turn: 0,
    shut: 0, onTop: 0, flash: 0, slammed: 0, crumble: 0, away: 0, spot: x - 300, rung: 0, rungs: [], wiped: true, swept: null, low: false, level: 0, lost: 0, furl: CURLS.map(() => 0), spark: 0, zap: 0, next: 0, zaps: 0,
    broken: 0, bare: false, last: 0, summit: false, scored: false, ledges: [], lean: 0};
  kingMode('roam', 2);
  waves = []; rocks = []; flames = []; bolts = []; gate = null;
};
wakeBoss = function () {
  if (boss.mode !== 'roam' || nextRift()) return;
  kingMode('roar', 3.2);
  for (const m of mobs) if (Math.abs(m.x - boss.x) < 1100) m.mode = 'flee';
  for (const s of swells) if (Math.abs(s.x - boss.x) < SWELL.zeus) sinkSwell(s);
};
devBoss = function (phase) {
  calmBoss(); boss.lit = 1; boss.phase = phase; boss.broken = (1 << (2 * phase - 2)) - 1;
  kingMode('idle', 1.35); kingSteps();
};
Object.assign(sfx, {thunder: () => { tone(95, 34, 0.9, 'sawtooth', 0.1); tone(1400, 300, 0.12, 'square', 0.03); }, giggle: () => chord([196, 247, 294, 247], 0.09, 0.06), slam: () => tone(110, 40, 0.3, 'sine', 0.12), sweep: () => tone(320, 120, 0.35, 'triangle', 0.06)});
const kingAge = b => b.long - (b.mode === 'fallen' ? b.crumble : b.t);
const kingBit = (part, side) => 1 << (2 * part - (side < 0 ? 2 : 1));
const kingSide = () => boss.hits && boss.phase === 1 ? -boss.last : p.x < boss.x ? -1 : 1; // the arm that strikes next
const kingSun = b => b.phase === 1 ? {x: b.face * 76, high: 262} : {x: 8, high: 288}; // where the sun of this part is
const sunOpen = b => b.phase === 1 ? b.mode === 'stuck' : b.phase === 2 && !b.shut && (b.mode === 'laugh' || b.mode === 'idle' && b.bare); // part 2: he throws his head back when he laughs, then it is bare until he tucks in his chin again

/* ---------- what she can stand on ---------- */
// The arm: 0 where there is none. From the road over the fist and the wrist up to the shoulder, one slope
function armAt(x) {
  const b = boss; if (!b || b.mode !== 'stuck') return 0;
  const u = b.face * (x - b.x), fist = Math.abs(b.spot - b.x);
  return u < ARM.in || u > fist + ARM.out ? 0 : u > fist ? ARM.wrist * ease01((fist + ARM.out - u) / ARM.out) : u < ARM.end ? ARM.top : ARM.wrist + (ARM.top - ARM.wrist) * (fist - u) / (fist - ARM.end);
}
// Only players walk on it, from its foot upwards; who stands below it stays on the road and can jump up through it.
LEVEL.stand = (x, who) => {
  const low = floorAt(x), arm = GROUND_Y - armAt(x);
  return arm < low && who && who.y <= arm + 14 && !(who.drop > 0) && heroes().includes(who) ? arm : low;
};
function kingStep(i, x, h, width) {
  const l = boss.ledges[i] ||= {boss: true, rung: i};
  l.x = boss.x + x - width / 2; l.y = GROUND_Y - h; l.w = width;
}
function kingSteps() {
  const b = boss, age = kingAge(b), change = b.mode === 'roar';
  if (!awake() || b.phase === 1 || change && age < (b.phase === 3 ? 0.94 : 1.1)) { b.ledges.length = 0; return; }
  if (b.phase === 2) { if (change && age < 3.4) b.ledges.length = 0; else CURLS.forEach(([x, h, w], i) => kingStep(i, x, h, w)); return; }
  kingStep(0, 0, HAIR.high, HAIR.wide); kingStep(1, -SHOULDERS.x, SHOULDERS.high, SHOULDERS.wide); kingStep(2, SHOULDERS.x, SHOULDERS.high, SHOULDERS.wide);
}
footholds = () => boss.phase === 2 ? boss.ledges.filter(l => !(boss.furl[l.rung] > 0)) : boss.ledges;
function furlCurls(which, seconds) { // these curls roll up: whoever stands on one falls, and may still jump in the air
  for (const i of which) boss.furl[i] = seconds;
  each(() => { if (p.on?.boss && which.includes(p.on.rung)) { p.on = null; p.ground = false; } });
}
const onHair = q => q.y < GROUND_Y - HAIR.high + 12 && Math.abs(q.x - boss.x) < HAIR.wide / 2 + 8;
function overHer(dt) { // sliding down his cloak: slow and soft
  if (!(p.slide > 0)) return;
  p.slide -= dt;
  if (p.ground && p.slide < p.soft) p.slide = 0; else p.vy = Math.min(p.slow || 115, p.vy);
}
function releaseKing() {
  const arm = boss.mode === 'stuck';
  each(() => { if (p.on?.boss || arm && armAt(p.x) && p.ground && p.y < GROUND_Y - 24) { p.slide = 1.8; p.soft = 1.7; p.slow = 115; p.on = null; p.ground = false; p.vx = (p.x < boss.x ? -1 : 1) * 92; } });
  boss.ledges.length = 0;
}

/* ---------- the sun ---------- */
// Remember where the shot left the string. The sun sits in a cup of gold that is open at the top: a shot from the road rings against the cup.
const cloudArrow = LEVEL.arrow;
LEVEL.arrow = (a, dt) => {
  if (a.mode === 'fly' && a.launch === undefined) a.launch = GROUND_Y - p.y;
  return cloudArrow(a, dt);
};
arrowMeetsBoss = function (a) {
  const b = boss; if (!awake() || !sunOpen(b)) return false;
  const sun = kingSun(b), dx = a.x - b.x - sun.x, dy = a.y - GROUND_Y + sun.high;
  if (dx * dx + dy * dy > ZEUS.sun * ZEUS.sun) return false;
  if (a.launch < SHOT[b.phase - 1]) { if (a.rang) return false; a.rang = true; a.mode = 'loose'; a.vx *= -0.25; a.vy = -60; burst(a.x, a.y, ['#ffe989', '#fff'], 6, 80); sfx.block(); return true; }
  comeBack(a); hitCore(); return true;
};
hitCore = function () {
  const b = boss, part = b.phase, sun = kingSun(b);
  if (part < 3) { b.last = part === 1 ? b.face : b.hits ? 1 : -1; burst(b.x + sun.x, GROUND_Y - sun.high, ['#ffe989', '#fff', '#58bcff'], 24, 166); } else b.last = b.face;
  b.broken |= part === 3 ? 1 << (4 + b.hits) : kingBit(part, b.last); b.hits++; b.flash = 0.45; b.shut = 1;
  window.feel?.('core'); sfx.caught(); hit(0.085, 5);
  if (b.hits < LEVEL.hits[part - 1]) { if (part < 3) { releaseKing(); if (part === 2) { calmCurls(); furlCurls(CURLS.map((c, i) => i), 1.3); } kingMode('shake', part === 1 ? 1.5 : 1.7); } return; }
  b.hits = 0; if (part === 3) { releaseKing(); return bossFalls(); }
  if (part === 1) releaseKing(); else { // he sinks into the cloud and his hair comes up under her
    each(() => { if (p.on?.boss || p.y < GROUND_Y - 100) { p.slide = 3.2; p.soft = 2.9; p.slow = 62; p.on = null; p.ground = false; p.vy = -190; p.vx = clamp((b.x - p.x) * 0.8, -60, 60); } }); b.ledges.length = 0;
  }
  calmCurls(); b.furl.fill(0); b.phase++; b.turn = 0; b.rung = 0; b.rungs = []; b.wiped = b.phase === 3;
  each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); });
  kingMode('roar', TUNE.boss.change[b.phase]); sfx.thunder();
};
bossFalls = function () { // he yawns, lies down again and opens his hand on the cloud: that is the way on
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; const b = boss; b.mode = 'fallen'; b.crumble = b.long = TUNE.boss.lies; b.ledges.length = 0; waves = []; rocks = []; bolts = []; for (const s of swells) sinkSwell(s, true); sfx.giggle();
  const foot = b.x - ZEUS.rest - HAND.run, x = foot + HAND.run + HAND.wide * 0.5, steps = [...Array(6)].map(() => ({x, y: 1900, w: 1, h: 1})); // the shared rules ask for steps: here they lie deep under the cloud
  gate = {x, y: GROUND_Y - HAND.high, steps, foot, lift: false, open: false}; buildLand(); chestLoot({x: foot - 90, y: 150, q: BEST}); dropCoins(foot - 60, 150, 14);
};

/* ---------- his three gestures ---------- */
function windFist() { // on her side, or with the other arm once the first sun is gone
  const b = boss; b.face = kingSide(); b.wiped = false; aimFist(); kingMode('windup', TUNE.boss.windup[b.hits]);
}
const aimFist = () => { const b = boss; b.spot = b.x + b.face * clamp(b.face * (p.x - b.x), ...ZEUS.reach); };
const onCurl = () => heroes().find(q => q.on?.boss);
// The sweep. Part 1: outwards along the road on her side. Part 2: across his beard, at the height of the curl she stands on, before every lightning. Part 3: right across his hair, or (low) after whoever left it: down over his shoulder and outwards along the cloud
function layHand(low = false) {
  const b = boss, on = b.phase === 2 && onCurl(); b.bare = false; if (!low) b.wiped = true; b.low = low; b.swept = []; b.lost = 0;
  b.level = low || b.phase === 1 ? 0 : b.phase === 2 ? CURLS[Math.max(...heroes().map(q => q.curl || 0))][1] : HAIR.high; // the curl she last stood on, or the lowest, where she has to begin
  b.face = ((on || p).x < b.x ? -1 : 1); b.spot = wipeAt(0); kingMode('sway', low ? TUNE.boss.after : TUNE.boss.sway[b.phase - 1]);
}
const wipeWay = () => boss.phase === 1 ? [WIPE.near, WIPE.far] : boss.low ? WIPE.slide : boss.phase === 2 ? [-WIPE.beard, WIPE.beard] : [-WIPE.hair, WIPE.hair]; // across him it begins on the side she is not on
const wipeAt = k => { const [from, to] = wipeWay(); return boss.x + boss.face * (from + (to - from) * k); };
const wipeHigh = x => boss.low && Math.abs(Math.abs(x - boss.x) - SHOULDERS.x) < SHOULDERS.wide / 2 + 6 ? SHOULDERS.high : boss.level; // what the hand lies on there
function kingWipe() { // the hand is on its way: whoever is not in the air is swept along
  const b = boss, was = b.spot; b.spot = wipeAt(clamp(kingAge(b) / b.long, 0, 1));
  each(() => {
    const up = GROUND_Y - p.y - wipeHigh(p.x);
    if (b.swept.includes(p.who) || p.dodge > 0 || up > WIPE.high || up < -14 && !b.low) return;
    if (p.x < Math.min(was, b.spot) - WIPE.half || p.x > Math.max(was, b.spot) + WIPE.half) return;
    b.swept.push(p.who); hurtPlayer(b.x + (b.spot - b.x) * 0.2);
  });
}
function kingBlow() {
  const b = boss; b.slammed = 0.45; window.feel?.('slam'); sfx.slam(); if (!calm) shake = 6;
  each(() => { if (Math.abs(p.x - b.spot) < ZEUS.fist && p.dodge <= 0 && p.y > GROUND_Y - 80) hurtPlayer(b.spot); });
  kingMode('stuck', TUNE.boss.stuck);
}
function chargeCurl() { // the curl somebody stands on, or the next one in turn
  const b = boss, on = onCurl(), n = CURLS.length; b.rung = on ? on.on.rung : (b.turn++) % n; b.rungs = [b.rung]; if (b.hits && on) b.rungs.push(b.rung === 0 ? 2 : b.rung === n - 1 ? n - 3 : b.rung + (b.turn++ % 2 ? 1 : -1)); kingMode('gulp', TUNE.boss.gulp[b.hits]); // the second time a second curl turns red, but one next to hers always stays white
}
// For the picture. kingRed: how far the warning in this curl is, 0 to 1, 0 without one. kingShock: how long lightning has been running through it, or -1. kingFurl: how many seconds it stays rolled up, 0 when she can stand on it
const kingRed = (b, i) => !b.rungs.includes(i) ? 0 : b.mode === 'gulp' ? kingAge(b) / b.long : b.spark > 0 ? 1 - b.spark / TUNE.boss.spark : 0;
const kingShock = (b, i) => !b.rungs.includes(i) ? -1 : b.mode === 'laugh' ? kingAge(b) : b.zap > 0 ? TUNE.boss.bolt - b.zap : -1;
const kingFurl = (b, i) => b.phase === 2 ? b.furl[i] : 0;
const calmCurls = () => { boss.spark = boss.zap = 0; boss.next = TUNE.boss.every; };
const strikeCurls = () => each(() => { if (p.on?.boss && boss.rungs.includes(p.on.rung) && p.dodge <= 0) hurtPlayer(boss.x); });
function thunderCurls(dt) { // while the sun is bare: into the upper curl somebody rests on, again and again; whoever is still climbing the lower two is left alone
  const b = boss, T = TUNE.boss;
  if (b.zap > 0) { strikeCurls(); b.zap = Math.max(0, b.zap - dt); if (!b.zap) { furlCurls(b.rungs, T.furl); b.next = T.every; } }
  else if (b.spark > 0) { b.spark = Math.max(0, b.spark - dt); if (!b.spark) { b.zap = T.bolt; b.zaps++; sfx.thunder(); } }
  else if (b.mode === 'idle' && b.bare && b.t > 0) { b.next -= dt; const on = onCurl(); if (b.next <= 0 && on && on.on.rung > 1) { b.rung = on.on.rung; b.rungs = [b.rung]; b.spark = T.spark; } }
}
const aimSlap = who => { boss.spot = boss.x + clamp(who.x - boss.x, -78, 78); };
const slapRadius = b => TUNE.boss.slapR[b.hits];
function feelAround() {
  const b = boss, who = heroes().find(onHair); if (!who) return kingMode('idle', 0.4); // nobody up there: he only looks around
  b.summit = true; b.lost = 0; b.face = who.x < b.x ? -1 : 1; b.wiped = false; aimSlap(who); b.scored = false; b.pair = false; kingMode('feel', TUNE.boss.feel[b.hits]);
}
function kingSlap() {
  const b = boss; b.slammed = 0.45; window.feel?.('slam'); sfx.slam(); if (!calm) shake = 6; let missed = true;
  each(() => { if (Math.abs(p.x - b.spot) < slapRadius(b) && p.dodge <= 0 && p.y > GROUND_Y - HAIR.high - 60 && onHair(p)) { missed = false; hurtPlayer(b.spot); } });
  b.scored = missed; kingMode('slap', 0.5);
}
// The army waits at the last wall and looks on. It follows her again once he lies down.
function keepArmy() {
  if (units.some(u => u.follow)) { for (const u of units) u.follow = false; posts(); }
}
LEVEL.aloof = () => awake();
stepBoss = function (dt) {
  if (!dt) return;
  const b = boss, T = TUNE.boss;
  b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.slammed = Math.max(0, b.slammed - dt);
  if (b.mode === 'roam') return;
  if (b.mode === 'fallen') { b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; climbOut(); return; }
  b.t -= dt; b.lean += dt; keepArmy();
  if (b.mode === 'roar' && b.phase === 1 && b.t <= 0.31 * b.long && b.t + dt > 0.31 * b.long) { if (!calm) shake = 5; sfx.thunder(); } // at his full height (view/waking.js)
  b.away = heroes().every(q => Math.abs(q.x - b.x) > 800) ? b.away + dt : 0;
  if (b.away > T.losesYou) { town.out = undefined; return calmBoss(b.x); }
  if (b.t > T.locks && b.mode === 'windup') aimFist(); // the red follows her until shortly before the blow
  if (b.mode === 'feel') { // nobody left on his head: he does not hit himself, his hand comes after her
    const who = heroes().find(onHair); b.lost = who ? 0 : b.lost + dt;
    if (who && b.t > T.locks) aimSlap(who); else if (b.lost > 0.3) layHand(true);
  }
  if (b.phase === 2) each(() => { if (p.on?.boss) p.curl = p.on.rung; else if (p.ground) p.curl = 0; });
  if (b.mode === 'wipe') kingWipe();
  if (b.phase === 2) {
    b.furl = b.furl.map(t => Math.max(0, t - dt));
    if (b.mode === 'laugh') { if (kingAge(b) < T.bolt) strikeCurls(); else if (kingAge(b) - dt < T.bolt) furlCurls(b.rungs, T.furl); } else thunderCurls(dt);
  }
  if (b.t <= 0) switch (b.mode) {
    case 'roar': b.bare = false; kingMode('idle', 1.2); break;
    case 'idle':
      if (b.phase === 2 && (b.spark > 0 || b.zap > 0)) break; // one blow at a time
      if (b.phase === 2) { if (b.wiped) chargeCurl(); else layHand(); }
      else if (b.phase === 3) { if (heroes().some(onHair)) { if (b.wiped) feelAround(); else layHand(); } else if (b.t < -T.alone) layHand(true); }
      else if (!b.wiped && Math.abs(p.x - b.x) < WIPE.far + 60) layHand();
      else if (b.hits && kingSide() * (p.x - b.x) < 60 && b.t > -T.waits) break; // he waits for her to come round to his other arm
      else windFist();
      break;
    case 'windup': kingBlow(); break;
    case 'sway': kingMode('wipe', T.wipe); break;
    case 'wipe': kingMode('idle', b.phase === 2 ? 0.6 : 0.9); break;
    case 'stuck': releaseKing(); kingMode('shake', 1.5); break;
    case 'shake': b.bare = false; if (b.phase === 2) b.wiped = false; kingMode('idle', b.phase === 1 ? 0.8 : 1); break;
    case 'gulp': kingMode('laugh', 1.3); sfx.thunder(); break;
    case 'laugh': b.bare = true; b.wiped = false; calmCurls(); kingMode('idle', T.bare[b.hits]); break;
    case 'feel': if (heroes().some(onHair)) kingSlap(); else layHand(true); break;
    case 'slap': kingMode('dizzy', b.scored ? 2 : 1.2); if (b.scored) hitCore(); break;
    case 'dizzy': kingMode('idle', 0.9); break;
  }
  kingSteps();
};
const bossDown = bossFalls; bossFalls = function () { bossDown(); town.out = undefined; };
function dangers(mark) { // from, to, how high it lies, how far the warning is, and what it is
  const b = boss, k = kingAge(b) / b.long;
  if (b.mode === 'windup') mark(b.spot - ZEUS.fist, b.spot + ZEUS.fist, 0, k, 'fist');
  else if (b.mode === 'feel') mark(b.spot - slapRadius(b), b.spot + slapRadius(b), HAIR.high, k, 'hand');
  else if (b.mode === 'sway' || b.mode === 'wipe') {
    const [from, to] = wipeWay().map(d => b.x + b.face * d), l = Math.min(from, to) - WIPE.half, r = Math.max(from, to) + WIPE.half, how = b.mode === 'wipe' ? 1 : k;
    if (!b.low) return mark(l, r, b.level, how, 'wipe');
    const step = b.x + b.face * SHOULDERS.x, half = SHOULDERS.wide / 2, edge = step + b.face * half; // his shoulder, then the cloud beyond it
    mark(step - half, step + half, SHOULDERS.high, how, 'wipe'); mark(b.face > 0 ? edge : l, b.face > 0 ? r : edge, 0, how, 'wipe');
  }
}
Object.assign(LEVEL, {
  hits: [3, 3, 4], barTop: () => true,
  how: () => boss.phase === 1 ? ['sway', 'wipe'].includes(boss.mode) ? 'Jump over his hand' : 'Run up his stuck arm and shoot the sun on his shoulder' : boss.phase === 2 ? ['sway', 'wipe'].includes(boss.mode) ? 'Jump over his hand' : 'Climb his curls and shoot the sun under his chin' : 'Stay on his head: run away from the red hand and jump over the sweep',
  aims: 'Run up his arm, then climb his beard. She shoots the sun by herself. On his head, run away from the red hand',
  warns: ['windup', 'gulp', 'feel', 'sway'], eyeUp: -20, close: 60,
  aim({angleTo}) {
    const b = boss, up = GROUND_Y - p.y, sun = kingSun(b);
    return awake() && sunOpen(b) && up >= SHOT[b.phase - 1] ? angleTo({x: b.x + sun.x, y: GROUND_Y - sun.high}, 0) : null;
  }
});
sleepUntilEye();
