// The wilder second and third part of the White Archer's fight. Loaded after hunt.js, which asks for it: boss.form is 'archer', 'stag' or 'bow'.
// Part 2, the Hedge Stag: the hedges close around her as a stag of leaves, 17 m high. It throws the glowing tips of its antlers. Break one in the air and it bows its head: its antlers are stairs now, up to the mask.
// Part 3, the Garden Is Her Bow: the park bends into a bow, the wine of the canal is the string, the arrow is a whole cypress. Strike its red tip and it splits in two.
// Arnaud picked it on 2026-12-24 (the page with all bosses). WILD = false brings back the fight with the Archer in all three parts.
let WILD = true;
const STAG = {mask: [148, 230], bowed: [186, 168], tineL: [94, 248], tineR: [138, 253], half: 125, belly: 84, back: 190, body: [-120, 130], neck: [90, 215], // forward of its middle, above the ground; px. From Astra's poses (20 px = 1 m)
  steps: [[313, 23, 3.82], [298, 54, 3.49], [275, 86, 3.01], [237, 117, 2.41], [193, 148, 1.53]], stepWide: 34, planted: 0.45}; // steps: forward, up, and metres towards the camera
const GREAT = {string: -7, up: 75.4, reach: 180.8, length: 181, thick: 22}; // the cypress on the string, as Astra's movement holds it (tools/m-astra.mjs): the string's place, how high it lies, from there to the tip; its length, half its thickness
const greatTip = lift => ahead(GREAT.string + GREAT.reach * Math.cos(lift), GREAT.up - 12.6 * lift + 95 * Math.max(0, -lift - 0.3) + GREAT.reach * Math.sin(lift)); // lift: how far she aims up, radians
const MASKS = {bigDraw: [-18, 104], pluckWarn: [85, 56], pluck: [80, 70], shakeWarn: [10, 180], shake: [10, 180]}; // the mask in part 3; when her arrow is broken it sinks from the first place to the second
const SUNK = [[34, 145], [87, 105]];
const WILDS = { // the numbers of both parts, by the names of TUNE.boss where there is one
  stag: {gap: [0.6, 0.45], tineWarn: 1.15, again: 0.55, tine: 0.6, shot: 300, open: 5.4, perOpen: 3, rakeWarn: 1.05, rake: 1.05, rakeFrom: 110, rakeTo: 335, rakeHigh: 38, bellWarn: 1, bell: 0.6, hounds: 2, houndsEvery: 11, leapWarn: 0.95, leap: 1.05, leapHigh: 150, land: 0.5, walk: 62, near: 300, far: 430},
  bow: {gap: 0.6, bigDraw: 1.55, bigLoose: 0.8, shot: 300, room: 230, open: 2.8, perOpen: 2, pluckWarn: 0.95, pluck: 1.15, wine: 250, wineHigh: 32, shakeWarn: 0.85, shake: 0.9, thorns: 6, sinkWarn: 0.8, grow: 0.9, calls: 17, guards: 1},
  change: {ram: 1.1, rise: 2.8, burst: 1.7, grow: 2.4},
};
const wild = () => boss.form === 'stag' || boss.form === 'bow', stagOn = () => boss.form === 'stag' && !['ram', 'rise'].includes(boss.mode);
const ahead = (f, up) => ({x: boss.x + boss.face * f, y: boss.y - up}), gapTo = () => p.x - boss.x;
function lookAt(near = 40) { if (Math.abs(gapTo()) > near) boss.face = Math.sign(gapTo()); }
function size() { Object.assign(GOLEM, boss.form === 'stag' ? {top: 262, half: STAG.half} : {top: 172, half: 62}); }

/* ---------- the change from one part to the next ---------- */
function nextForm() { // hunt.js calls this when she gets up from her knees
  const b = boss, C = WILDS.change; if (!b.wild) return false;
  shots = shots.filter(s => s.ally); waves = []; rocks = []; b.turn = 0; b.call = 8;
  if (b.phase === 2 && b.form !== 'stag') { b.form = 'stag'; b.x = clamp(b.x, HOME[0] + 90, HOME[1] - 40); lookAt(0); turnTo('ram', C.ram); say(b.x, b.y - 200, 'The hedges answer her', '#ffb0a0'); return true; }
  if (b.phase === 3 && b.form !== 'bow') { b.form = 'bow'; size(); b.grown = 0; lookAt(0); turnTo('grow', C.grow); say(b.x, b.y - 210, 'The garden is her bow', '#ffb0a0'); return true; }
  return false;
}
function formMask() { // where the golden mask is
  if (boss.form === 'stag') { const m = boss.mode === 'open' || boss.mode === 'burst' ? STAG.bowed : STAG.mask; return ahead(...m); }
  if (boss.form === 'bow') { if (boss.mode === 'open') { const k = clamp((boss.long - boss.t) / 0.6, 0, 1), e = k * k * (3 - 2 * k); return ahead(SUNK[0][0] + (SUNK[1][0] - SUNK[0][0]) * e, SUNK[0][1] + (SUNK[1][1] - SUNK[0][1]) * e); } if (MASKS[boss.mode]) return ahead(...MASKS[boss.mode]); }
  return null;
}
function formSteps() { // its lowered antlers are stairs
  if (boss.form !== 'stag' || boss.mode !== 'open' || boss.long - boss.t < STAG.planted) return [];
  return STAG.steps.map(([f, up, z], i) => ({x: boss.x + boss.face * f - STAG.stepWide / 2, y: boss.y - up, w: STAG.stepWide, boss: true, stair: i + 1, z}));
}
// The lowered antlers and the muzzle catch what comes from below: the mask is hit from the stairs or from above them.
function onAntlers(f, up) { const line = 148 - (f - 193) * 125 / 120; return f > 193 && f < 326 && up < line - 6 && up > line - 44 || f > 150 && f < 193 && up < 146 && up > 96; }
function arrowMeetsStag(a) {
  const b = boss, f = (a.x - b.x) * b.face, up = b.y - a.y, m = maskAt(), glance = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.vx = (a.vx < 0 ? 1 : -1) * 70; a.vy = -90; sfx.block(); };
  if (['ram', 'rise', 'burst'].includes(b.mode)) return false;
  if (Math.hypot(a.x - m.x, a.y - m.y) < 27) { const bare = b.mode === 'open' && b.shut <= 0; glance(); if (bare) hitCore(); return true; }
  if (b.mode === 'open' && a.age > 0.03 && onAntlers(f, up)) { glance(); return true; }
  if (a.age < 0.03 || b.mode === 'leap') return false;
  if (f > STAG.body[0] && f < STAG.body[1] && up > STAG.belly && up < STAG.back) { sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = a.ghost ? 5 : 8; burst(a.x, a.y, ['#d8703a', '#8a3340'], 6, 60); return true; } // sticks in the leaves: a step for a while
  return false;
}

/* ---------- leaf hounds: they tear themselves out of the hedge behind the ride, run at Sella and leap once ---------- */
const HOUND = {run: 205, leapAt: 105, leapV: -235, life: 6.5, h: 34, out: 0.6, turn: 0.25}, does = (h, mode) => { h.mode = mode; h.since = 0; };
function callHounds() { const T = WILDS.stag, L = LEVEL.hounds; for (let i = 0; i < T.hounds && L.length < 3; i++) { const side = i ? -1 : 1, x = clamp(p.x + side * (250 + i * 40), LEFT + 20, WORLD.max - 20); L.push({x, y: GROUND_Y, vx: 0, vy: 0, d: -side, t: 0, mode: 'out', z: -5, run: 0}); burst(x, GROUND_Y - 30, ['#8a3340', '#d8703a', '#ffb46a'], 22, 130); } }
function stepHounds(dt) {
  for (const h of LEVEL.hounds) { h.t += dt; h.since = (h.since || 0) + dt; const dx = p.x - h.x, hits = Math.abs(dx) < 24 && p.y > h.y - HOUND.h && p.y - 36 < h.y;
    if (h.mode === 'out') { const k = Math.min(1, h.t / HOUND.out); h.z = -5 * (1 - k); h.y = GROUND_Y - Math.sin(k * Math.PI) * 46; if (k === 1) { h.y = GROUND_Y; if (dx * h.d < 0) does(h, 'turn'); else does(h, 'run'); } continue; }
    if (h.mode === 'run') { h.x += h.d * HOUND.run * dt; h.run += HOUND.run * dt; if (dx * h.d > 0 && Math.abs(dx) < HOUND.leapAt && !h.leapt) { does(h, 'crouch'); } else if (dx * h.d < -130 && h.t < HOUND.life) does(h, 'turn'); }
    else if (h.mode === 'turn') { const k = Math.min(1, h.since / HOUND.turn); h.x += h.d * HOUND.run * (1 - k) ** 2 * dt; if (k === 1) { h.d = -h.d; h.leapt = false; does(h, 'run'); } } // it brakes and turns on its paws
    else if (h.mode === 'crouch') { if (h.since > 0.28) { does(h, 'leap'); h.vy = HOUND.leapV; h.leapt = true; } } // it gathers itself: time to jump or to shoot
    else if (h.mode === 'leap') { h.vy += 720 * dt; h.y += h.vy * dt; h.x += h.d * 265 * dt; if (h.y >= GROUND_Y) { h.y = GROUND_Y; does(h, 'run'); } }
    if (hits && h.mode !== 'crouch') { if (p.catching > 0) { p.catching = 0; sfx.caught(); hit(0.06, 2); endHound(h); } else if (p.dodge <= 0 && !h.bit) h.bit = hurtPlayer(h.x); }
    const w = town.walls.find(w => w.hp > 0 && Math.abs(h.x - w.x) < 20); if (w || h.t > HOUND.life && Math.abs(dx) > 90 || h.t > HOUND.life + 3) endHound(h); }
  LEVEL.hounds = LEVEL.hounds.filter(h => !h.gone);
}
function endHound(h) { h.gone = true; burst(h.x, h.y - 24, ['#8a3340', '#d8703a', '#ffb46a', '#5a2a30'], 26, 170); (sfx.leaves || sfx.kill)(); }
function arrowMeetsHound(a) { const h = LEVEL.hounds.find(h => h.mode !== 'out' && Math.abs(a.x - h.x) < 28 && a.y > h.y - HOUND.h - 8 && a.y < h.y); if (!h) return false; endHound(h); hit(0.04, 1); if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx *= -0.15; a.vy = -90; } return true; }

/* ---------- part 2: what the stag does ---------- */
function throwTine() { const b = boss, T = WILDS.stag, o = ahead(...(b.thrown ? STAG.tineR : STAG.tineL)), a = Math.atan2(p.y - 20 - o.y, p.x - o.x); shots.push({x: o.x, y: o.y, vx: Math.cos(a) * T.shot, vy: Math.sin(a) * T.shot, a, big: true, tine: true, wall: 0}); if (!calm) shake = Math.max(shake, 3); (sfx.bigshot || sfx.shoot)(); b.thrown = (b.thrown || 0) + 1; }
function stepStag(dt) {
  const T = WILDS.stag, b = boss, far = Math.abs(gapTo()), rest = (more = 0) => turnTo('idle', T.gap[b.hits > 1 ? 1 : 0] + more), done = b.long - b.t;
  if (b.mode === 'ram') { if (b.t <= 0) { turnTo('rise', WILDS.change.rise); size(); if (!calm) shake = 8; } }
  else if (b.mode === 'rise') { if (Math.abs(gapTo()) < 60 && p.ground) p.vx += Math.sign(gapTo() || 1) * 900 * dt; if (b.t <= 0) { lookAt(); rest(0.3); } }
  else if (b.mode === 'idle') {
    lookAt(); const want = far < T.near ? -1 : far > T.far ? 1 : 0; b.x = clamp(b.x + b.face * want * T.walk * dt, HOME[0], HOME[1]);
    if (b.t <= 0) { b.turn++; const n = b.turn % 3; b.thrown = 0;
      if (b.call <= 0 && !LEVEL.hounds.length) { b.call = T.houndsEvery; b.turn--; turnTo('bellWarn', T.bellWarn); }
      else if (n === 1) { b.left = b.hits > 1 ? 2 : 1; turnTo('tineWarn', T.tineWarn + (b.turn === 1 ? 0.45 : 0)); if (!b.hits && b.turn < 5) say(b.x, b.y - 290, 'Break the glowing antler!', '#fff'); }
      else if (far < 120 || n === 0 && Math.random() < 0.6) { const goal = clamp(p.x - Math.sign(gapTo() || 1) * -330, HOME[0], HOME[1]); b.goal = Math.abs(goal - b.x) > 260 ? goal : b.x < (HOME[0] + HOME[1]) / 2 ? HOME[1] : HOME[0]; turnTo('leapWarn', T.leapWarn); }
      else turnTo('rakeWarn', T.rakeWarn); } }
  else if (b.mode === 'tineWarn') { if (b.t > 0.2) lookAt(); if (b.t <= 0) { throwTine(); b.left--; turnTo('tine', b.left > 0 ? T.again : T.tine); } }
  else if (b.mode === 'tine') { if (b.t <= 0) { if (b.left > 0) { throwTine(); b.left--; turnTo('tine', T.tine); } else rest(0.25); } }
  else if (b.mode === 'open') { if (b.t <= 0) { if (p.on?.boss) throwOff(); rest(0.35); } }
  else if (b.mode === 'hurt') { if (b.t <= 0) rest(); }
  else if (b.mode === 'rakeWarn') { if (b.t > 0.3) lookAt(); if (b.t <= 0) { b.met = false; turnTo('rake', T.rake); } }
  else if (b.mode === 'rake') { const k = Math.min(1, done / (T.rake * 0.6)), at = b.x + b.face * (T.rakeFrom + (T.rakeTo - T.rakeFrom) * k); b.rake = at; if (k < 1) { if (!b.met && Math.abs(p.x - at) < 24 && p.y > GROUND_Y - T.rakeHigh && p.dodge <= 0) b.met = hurtPlayer(b.x); if (Math.random() < 0.6) burst(at, 306, ['#d9c08a', '#8a3340', '#d8703a'], 3, 110); for (const u of targets()) if (Math.abs(u.x - at) < 20) hurtUnit(u); } if (b.t <= 0) rest(); }
  else if (b.mode === 'bellWarn') { if (b.t <= 0) { callHounds(); turnTo('bell', T.bell); } }
  else if (b.mode === 'bell') { if (b.t <= 0) rest(); }
  else if (b.mode === 'leapWarn') { if (b.t <= 0) { shed(); if (p.on?.boss) throwOff(); b.from = b.x; turnTo('leap', T.leap); } }
  else if (b.mode === 'leap') { const k = Math.min(1, done / T.leap); b.x = b.from + (b.goal - b.from) * k; b.y = GROUND_Y - Math.sin(k * Math.PI) * T.leapHigh; if (b.t <= 0) { b.y = GROUND_Y; b.slammed = 0.35; if (!calm) shake = 10; tone(80, 28, 0.5, 'sawtooth', 0.16); lookAt(0); for (const d of [-1, 1]) waves.push({x: b.x + d * 90, from: b.x, d}); burst(b.x - 80, 306, ['#d9c08a', '#8a3340'], 16, 150); burst(b.x + 80, 306, ['#d9c08a', '#8a3340'], 16, 150); turnTo('land', T.land); } } // over her head: it is safe to stand under it, not where its hooves come down
  else if (b.mode === 'land') { if (b.t <= 0) rest(); }
  else if (b.mode === 'burst') { if (b.t <= 0) nextForm(); }
}

/* ---------- part 3: what the garden bow does ---------- */
function shootCypress() { const b = boss, T = WILDS.bow, a = b.aim, o = greatTip(Math.atan2(-Math.sin(a), b.face * Math.cos(a))); shots.push({x: o.x, y: o.y, vx: Math.cos(a) * T.shot, vy: Math.sin(a) * T.shot, a, big: true, cypress: true, wall: 0}); if (!calm) shake = Math.max(shake, 9); (sfx.bigshot || sfx.shoot)(); }
const aimGreat = () => { const t = clamp(Math.atan2(p.y - 24 - (boss.y - GREAT.up), Math.max(120, Math.abs(gapTo())) - GREAT.string), -0.5, 0.42); boss.aim = boss.face > 0 ? t : Math.PI - t; }; // from her hand through the tree to Sella
function thornRain() { const n = WILDS.bow.thorns; for (let i = 0; i < n; i++) { const goal = clamp(p.x + (i - (n - 1) / 2) * 74, LEFT, WORLD.max - 10), t = 1.15 + (i % 2) * 0.3, y = -40; rocks.push({feather: true, thorn: true, x: goal - boss.face * 50, y, goal, vx: boss.face * 50 / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); } }
function wineWave(d) { waves.push({x: boss.x + d * 60, from: boss.x, d, wine: true, high: WILDS.bow.wineHigh, v: WILDS.bow.wine, reach: 620}); }
// To the other side of the ride, away from Sella: the tree on the string needs room.
function gallopOff() { boss.goal = boss.x < (HOME[0] + HOME[1]) / 2 ? HOME[1] - 20 : HOME[0] + 20; if (Math.abs(boss.goal - p.x) < 300) boss.goal = clamp(p.x + Math.sign(boss.goal - p.x || 1) * 360, HOME[0], HOME[1]); boss.face = Math.sign(boss.goal - boss.x) || boss.face; turnTo('gallopWarn', WILDS.bow.sinkWarn); }
function stepBow(dt) {
  const T = WILDS.bow, b = boss, far = Math.abs(gapTo()), rest = (more = 0) => turnTo('idle', T.gap + more), done = b.long - b.t;
  const up = ['gallopWarn', 'gallop'].includes(b.mode) ? 0 : b.mode === 'grow' ? Math.min(1, done / (b.long * 0.8)) : 1; b.grown = toward(b.grown ?? 0, up, dt * (up ? 9 : 1 / T.sinkWarn)); // how far the hedges stand up as her bow
  if (b.mode === 'grow') { if (b.t <= 0) { lookAt(); rest(0.2); } }
  else if (b.mode === 'roar') { if (b.t <= 0) { callPack(); rest(); } }
  else if (b.mode === 'idle') { lookAt(20);
    if (b.t <= 0) { b.turn++; const n = b.turn % 3;
      if (b.call <= 0) { b.call = T.calls; if (packRoom()) { b.turn--; return turnTo('roar', TUNE.boss.roar); } }
      if (n === 1 && far < T.room && !b.fled) { b.fled = true; b.turn--; gallopOff(); }
      else if (n === 1) { b.fled = false; aimGreat(); turnTo('bigDraw', T.bigDraw + (b.turn === 1 ? 0.5 : 0)); if (!b.hits && b.turn < 5) say(b.x, b.y - 230, 'Hit the red tip of the tree!', '#fff'); }
      else if (far < 105 || n === 0 && Math.random() < 0.5) gallopOff();
      else turnTo(Math.random() < 0.5 ? 'pluckWarn' : 'shakeWarn', b.t = 0.9); } }
  else if (b.mode === 'bigDraw') { if (b.t > 0.22) { lookAt(20); aimGreat(); } if (b.t <= 0) { shootCypress(); turnTo('bigLoose', T.bigLoose); } }
  else if (b.mode === 'bigLoose') { if (b.t <= 0) rest(0.3); }
  else if (b.mode === 'open') { if (b.t <= 0) rest(0.15); }
  else if (b.mode === 'hurt') { if (b.t <= 0) rest(); }
  else if (b.mode === 'pluckWarn') { lookAt(20); if (b.t <= 0) { b.landed = 0; turnTo('pluck', T.pluck); } }
  else if (b.mode === 'pluck') { if (b.landed < (b.hits > 1 ? 2 : 1) && done > 0.06 + b.landed * 0.75) { b.landed++; wineWave(b.face);  if (!calm) shake = 6; } if (b.t <= 0) rest(); } // the string whips the canal: two waves of wine, one after the other
  else if (b.mode === 'shakeWarn') { if (b.t <= 0) { b.landed = false; turnTo('shake', T.shake); } }
  else if (b.mode === 'shake') { if (!b.landed && done > 0.2) { b.landed = true; thornRain(); } if (b.t <= 0) rest(0.2); }
  else if (b.mode === 'gallopWarn') { if (b.t <= 0) { shed(); if (p.on?.boss) throwOff(); b.met = false; turnTo('gallop', Math.abs(b.goal - b.x) / TUNE.boss.gallop + 0.2); } }
  else if (b.mode === 'gallop') { const v = TUNE.boss.gallop * dt; b.x += clamp(b.goal - b.x, -v, v); if (!b.met && p.dodge <= 0 && (p.x - b.x) * b.face > -40 && (p.x - b.x) * b.face < 66 && p.y > b.y - 92) b.met = hurtPlayer(b.x); if (Math.abs(b.goal - b.x) < 2 || b.t <= 0) { lookAt(0); turnTo('grow', T.grow); } }
}
// The cypress is 9 m long: all of it hurts, only its tip can be struck.
function treeHits(s) { const c = Math.cos(s.a), n = Math.sin(s.a), dx = p.x - s.x, dy = p.y - 19 - s.y, along = dx * c + dy * n, off = Math.abs(dy * c - dx * n); return along < 6 && along > -GREAT.length && off < GREAT.thick + 8; }
function splitTree(s, x, y) { (LEVEL.halves ||= []).push({x: s.x, y: s.y, age: s.age || 0, a: s.a, vx: s.vx, vy: s.vy, t: 0}); burst(x, y, ['#fff', '#ffd766', '#ff3a4e', '#d8703a', '#8a3340'], 46, 300); hit(0.16, 10); }
function stepForms(dt) { stepHounds(dt); LEVEL.halves = (LEVEL.halves || []).filter(h => (h.t += dt) < 1.4); if (boss.form === 'bow') for (const s of shots) if (s.cypress && !s.gone && !s.met && p.dodge <= 0 && treeHits(s)) s.met = hurtPlayer(s.x - s.vx); }
LEVEL.hounds = []; LEVEL.halves = [];
