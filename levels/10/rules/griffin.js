// ElevenFold, level 10: the Binding Griffin. The hall is a book and the griffin is its reader (Arnaud, 2026-12-24: "boss mechanic/visual could be a bit more crazy").
// Phase 1, the reader: two silk pages, claws, quills, leap. Phase 2, the pop-up book: it has turned the whole hall over (mode turnHall). Its page is folded, one arrow opens a hole high and a hole low. It stamps paper towers out of the road (stamp),
// folds itself flat and slides along the road (blade) and lets paper cranes fly (flock). Phase 3, the shadow play: the lamps are out (mode lampsOut), it is a great shadow behind one sheet of silk. When it bows, its beak glows through the silk and an arrow goes through and hits.
// Its claw (claw) and its beak (stab) break through the silk; the beak stays out for a moment and can be hit there too. Every attack is announced by the mode before it: xWarn.
// It keeps two silk pages between itself and you. Cut a hole in each at the height of its glowing beak and shoot through both, before its wing turns the pages and they are whole again.
// Close to it, inside the pages, a wing covers the beak and the claws strike. Through your holes its quills fly back.
// THE SIGN of all its parts (Arnaud, 2026-12-28: "make it more clear o the boss esthetic that you can target only when down"): head UP and beak shut = nothing hurts it; head DOWN and beak wide open with light in it = now. headDown() is the only place that decides.
const GOLEM = {top: 78, half: 58, coreX: 0};
const FOLDED = 140, GRIFFIN = {pages: [110, 172], beak: 54, reach: 128, wide: 13};
const bossPages = () => pages.filter(g => g.boss);
const HEAD = {down: [23, 23, 40], up: [56, 60, 98], fast: 130, lifts: 0.4}; // how high its beak is in each phase, px. fast: px a second. lifts: so many seconds before its next attack it raises its head
// It always strikes first (b.bows: it has struck since it turned its pages). After each attack it bows to read on, until it lifts its head for the next one. Who stands inside its pages makes it look up. In the last part the beak that is stuck in the road counts too.
let headDown = (b = boss) => b.second > 0 || b.mode === 'stab' || b.mode === 'idle' && b.bows && !b.guard && b.leaf > 0 && b.t > HEAD.lifts;
const beakX = b => b.mode === 'stab' ? b.aim : b.x + b.face * (b.phase === 3 ? 92 : GRIFFIN.beak), beakY = b => b.mode === 'stab' ? GROUND_Y - 24 : b.y - b.beak;
const shadowed = (b = boss) => b.phase === 3 && !['roam', 'fallen', 'lampsOut'].includes(b.mode); // it stands behind the great silk
let pops = [], tears = []; // pops: paper towers {x, h, up, t, art}. tears: holes in the great silk {x, y, t, age, r}
const POPS = [{h: 40, art: 'pop-a'}, {h: 72, art: 'pop-b'}, {h: 100, art: 'pop-c'}], BILL = {wide: 20, high: 24}; // BILL: how far from the middle of the shadow's beak an arrow still meets it. When it bows, a straight shot from the road does
calmBoss = function (x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, call: TUNE.boss.calls[0], shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, away: 0, arm: true, lostAt: 0, from: x, to: x, taken: 0, leaf: TUNE.boss.leaf[0], beak: HEAD.up[0], bows: false, guard: false, swept: 0, quilled: 0};
  waves = []; rocks = []; flames = []; gate = null; pops = []; tears = []; pages = pages.filter(g => !g.boss); GRIFFIN.pages.forEach((d, i) => pages.push(newPage(x - d, {boss: true, i, off: d, up: 1, want: 1, life: 30})));
};
const FIRST_CRY = 2.45;
const firstCry = b => b.mode === 'roar' && b.phase === 1 && b.woke >= 0;
const nesting = b => b.mode === 'roam' || firstCry(b);
wakeBoss = function () {
  if (boss.mode !== 'roam' || nextRift()) return;
  boss.mode = 'roar'; boss.t = FIRST_CRY; boss.face = -1;
  if (!calm) shake = 6;
};
footholds = function () {
  const paper = pops.filter(q => q.up > 0.9).map(q => ({x: q.x - 30, y: GROUND_Y - q.h * q.up, w: 60, pop: q}));
  if (shadowed() || ['fallen', 'pounce', 'blade', 'unfold'].includes(boss.mode) || Math.abs(p.x - boss.x) > 200) return paper;
  return [...paper, {x: boss.x - 46, y: boss.y - bodyTop(), w: 92, boss: true}, ...arrows.filter(a => a.mode === 'planted').map(a => ({x: a.x - Math.cos(a.a) * 9 - 15, y: a.y - 2, w: 30, boss: true, arrow: a}))];
};
const inside2 = () => boss.phase < 3 && (p.x - boss.x) * boss.face < (boss.phase === 2 ? FOLDED : GRIFFIN.pages[1]) - 6; // she stands within its pages, or behind it
const beakOpen = () => boss.shut <= 0 && headDown() && (boss.mode === 'stab' || boss.beak < HEAD.down[boss.phase - 1] + 9); // it shines exactly while it can be hurt
// Its beak is shut: the arrow springs off, and the first times it says why.
function beakShut(a) { const b = boss; sfx.block(); burst(beakX(b), beakY(b), ['#ffffff', '#cfd6e6', '#8fa0b8'], 12, 130); if ((b.shutSaid || 0) > now || headDown() || (b.shutTimes = (b.shutTimes || 0) + 1) > 3) return; b.shutSaid = now + 4; say(p.x, p.y - 62, 'Beak shut! Wait until it bows its head', '#ffd766'); }
arrowMeetsBoss = function (a) {
  const b = boss; if (b.mode === 'fallen') return false; if (shadowed(b)) return arrowMeetsShadow(a); const x = a.x - b.x, up = b.y - a.y, drop = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx = (x < 0 ? -1 : 1) * 70; a.vy = -90; };
  if (b.mode !== 'roam' && Math.abs(a.x - beakX(b)) < GRIFFIN.wide + 3 && Math.abs(a.y - beakY(b)) < GRIFFIN.wide + 2 && a.vx * b.face < 0) { const open = beakOpen(); drop(); if (open) hitCore(); else beakShut(a); return true; }
  if (a.age < 0.03 || !(Math.abs(x) < GOLEM.half - 10 && up > 14 && up < bodyTop(b))) return false;
  if (['pounce', 'blade', 'unfold'].includes(b.mode)) { drop(); sfx.block(); return true; }
  sfx.block(); a.mode = 'planted'; a.fist = false; a.age = 0; a.hold = a.ghost ? 5 : TUNE.boss.arrowHold[b.phase - 1]; burst(a.x, a.y, ['#fff2dd', '#6b2140'], 5, 50); return true;
};
// The great silk hangs behind the road, so the shadow on it stops no arrow: only the beak does, from both sides. One arrow at the open beak goes through the silk and hits.
// (Arnaud, 2026-12-28: "i dont understand last phwase of griffin there is liek invisible wall". Before, every arrow that met the shadow's body fell down, and the first one at the beak only tore the silk.)
const TEAR = {r: 30, life: 1.2, most: 7}; // a hole closes as soon as what came through it is gone: it glows, and only the beak may look like something to shoot at
function tear(x, y, r = TEAR.r, life = TEAR.life) { if (tears.length >= TEAR.most) tears[0].shut = true; tears.push({x, y, r, t: life, age: 0, turn: Math.random() * 6.28, kind: Math.floor(Math.random() * 3)}); burst(x, y, ['#ffd08a', '#a02b48', '#fff2dd'], 16, 130); sfx.rip(); }
function arrowMeetsShadow(a) {
  const b = boss, x = beakX(b), y = beakY(b); if (Math.abs(a.x - x) > BILL.wide || Math.abs(a.y - y) > BILL.high) return false;
  const open = beakOpen(); if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = 0; a.vx *= -0.12; a.vy = -60; if (open) { if (b.mode !== 'stab') tear(x, y); hitCore(); } else beakShut(a); return true;
}
// How high its body really is now: when it presses itself down or folds itself flat nothing is left up there, so nothing may stand, stick or stop there either (Arnaud, 24 December: arrows stuck in an invisible wall).
const bodyTop = (b = boss) => {
  if (nesting(b)) {
    const up = b.woke || 0, stand = clamp((up - 0.19) / 0.5, 0, 1);
    const back = 20 * (griffinHeight(now - up) + griffinStir(b.lit || 0) + 1.53);
    return back + (GOLEM.top - back) * stand * stand * (3 - 2*stand);
  }
  const k = 1 - b.t / TUNE.boss.foldWarn; return b.mode === 'pounceWarn' ? 58 : b.mode === 'foldWarn' ? k < 0.3 ? 72 : k < 0.84 ? 56 : 30 : GOLEM.top; };
const shed = () => { for (const a of arrows) if (a.mode === 'planted') { a.mode = 'loose'; a.vx = (a.x < boss.x ? -1 : 1) * 60; a.vy = -60; } };
// Quick players hit twice (Arnaud, 2026-12-24, every boss): after the first hit of an opening the beak stays open for T.second, then it closes for a moment. It stays open whatever the griffin was about to do, even when that hit ends a phase.
hitCore = function () {
  const T = TUNE.boss, b = boss; b.hits++; b.taken++; b.flash = 0.35; const first = b.taken === 1; b.shut = first ? 0.06 : 0.8; b.second = first ? T.second : 0; if (first && b.mode !== 'quillWarn') b.t = Math.max(b.t, T.second); // 0.06: arrows shot together are one hit
  window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(beakX(b), beakY(b), ['#ffd08a', '#fff', '#ff9a3c'], 34, 210); burst(b.x, b.y - 80, ['#fff2dd', '#6b2140', '#2e1c42'], 18, 170);
  if (b.hits < LEVEL.hits[b.phase - 1]) { if (b.taken >= T.perLeaf) { if (b.phase === 3) { b.bows = false; b.taken = 0; if (b.mode === 'idle') b.t = 0.8; } else b.leaf = 0; } return; } b.hits = 0; waves = []; rocks = [];
  if (b.phase === 3) return bossFalls();
  b.second = 0; b.phase++; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); if (p.on?.boss) throwOff(); }); b.mode = b.phase === 2 ? 'turnHall' : 'lampsOut'; b.t = T[b.mode]; b.turn = 0; b.y = GROUND_Y; shed(); b.leaf = T.leaf[b.phase - 1]; b.call = T.calls[b.phase - 1]; for (const g of bossPages()) g.want = 1; for (const q of pops) q.t = Math.min(q.t, 0.6); shots = shots.filter(s => !s.crane && !s.bossQuill);
};
bossFalls = function () {
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; boss.y = GROUND_Y; boss.mode = 'fallen'; boss.crumble = TUNE.boss.binding; shed(); for (const g of bossPages()) g.want = 1; for (const q of pops) q.t = Math.min(q.t, 0.6); for (const h of tears) h.shut = true; shots = shots.filter(s => !s.crane && !s.bossQuill);
  const x = clamp(boss.x, ARENA + 200, WORLD.max - 130), foot = x - 60; // the great book opens. foot: where the army stops
  gate = {x, y: GROUND_Y, foot, small: true, open: false}; buildLand(); chestLoot({x: x - 200, y: 120, q: BEST}); dropCoins(x - 180, 130, 12);
};
function slam(wave = true) { boss.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; if (wave) for (const d of [-1, 1]) waves.push({x: boss.x + d * 46, from: boss.x, d, own: true}); burst(boss.x, 300, ['#fff2dd', '#a02b48', '#d9b25a'], 18, 170); }
// Its wings throw one roll of wind along the road, to the side where you are: jump over it, or dodge through. An attack of its own; its leap sends nothing along the road any more
// (Arnaud, 2026-12-28: "wave when grifin impale is super haard to dodge, he can throw wave or wind beam but aas a different attack as impaling").
const GUST = {start: 60, reach: 560, tall: 20}; // px: where it starts in front of its breast, how far it runs, how high it is
function gust() { const b = boss; b.blown = 0.3; waves.push({x: b.x + b.face * GUST.start, from: b.x, d: b.face, own: true, gust: true, tall: GUST.tall, reach: GUST.reach}); for (const g of bossPages()) g.flap = b.face * 1.2; if (!calm) shake = 4; burst(b.x + b.face * GUST.start, 298, ['#fff2dd', '#d9e6ea', '#d9b25a'], 14, 160); }
// Its wing goes over like the hand of a reader: both pages are whole again, on the side where you are.
function turnPages() {
  const b = boss; if (b.phase === 3) for (const h of tears) h.shut = true; if (b.phase === 2) { const [g, other] = bossPages(); g.off = FOLDED; g.fold = GROUND_Y - (HEAD.down[1] + HEAD.up[1]) / 2; other.want = 1; } b.leaf = TUNE.boss.leaf[b.phase - 1]; b.taken = 0; b.bows = false; if (b.mode !== 'turnHall' && b.mode !== 'lampsOut') b.face = Math.sign(p.x - b.x) || b.face; for (const g of bossPages()) { freshPage(g); g.flap = b.face * 1.2; } sfx.page();
}
// Quills: straight through every pair of holes that line up; where the silk is whole they rise over it and come down around you.
function quills2() {
  const b = boss, [near1, far1] = bossPages().sort((x, y) => x.off - y.off), lines = b.phase > 1 ? [] : near1.holes.filter(h => h.age > 0 && holeAt(far1, h.y)); b.quilled = 0.3;
  for (const h of lines.slice(0, 2)) shots.push({x: b.x + b.face * 60, y: h.y, vx: b.face * 290, vy: 0, a: b.face > 0 ? 0 : Math.PI, quill: true, bossQuill: true});
  const n = lines.length ? 2 + b.phase : 3 + b.phase, ahead = p.vx * 0.5; for (let i = 0; i < n; i++) { const goal = clamp(p.x + ahead + (i - (n - 1) / 2) * 46, LEFT, WORLD.max - 10), t = 1.1 + i * 0.09, x = b.x + b.face * 20, y = b.y - 120; rocks.push({own: true, x, y, goal, vx: (goal - x) / t, vy: (300 - y - 0.5 * TUNE.boss.rockGravity * t * t) / t}); }
}
// Phase 2. Paper towers fold up out of the road, from its page outwards: a wave runs along the road and the towers are the way over it.
function stamp() {
  const b = boss; slam(); const order = b.turn % 2 ? [0, 1, 2] : [0, 2, 1]; pops = pops.filter(q => { q.t = Math.min(q.t, 0.4); return true; });
  order.forEach((k, i) => pops.push({x: clamp(b.x + b.face * (222 + i * 84), LEFT + 40, WORLD.max - 40), h: POPS[k].h, art: POPS[k].art, up: 0, wait: i * 0.13, t: TUNE.boss.towers + i * 0.3}));
}
function stepPops(dt) {
  for (const q of pops) {
    if (q.wait > 0) { q.wait -= dt; continue; } const was = q.up; q.t -= dt; q.up = q.t > 0.5 ? Math.min(1, q.up + dt * 5) : Math.max(0, q.up - dt * 3);
    if (q.up > was) each(() => { if (Math.abs(p.x - q.x) < 33 && p.y > GROUND_Y - q.h * q.up && p.vy > -120) { p.y = GROUND_Y - q.h * q.up; p.vy = 0; p.ground = true; p.jumps = 1 + K.jumps; } }); // it lifts whoever stands on the fold
    if (was < 1 && q.up === 1) burst(q.x, GROUND_Y - q.h, ['#fff2dd', '#d9b25a'], 6, 70);
  }
  pops = pops.filter(q => q.t > 0);
}
const cutBy = () => { if (Math.abs(p.x - boss.x) < 58 && p.y > GROUND_Y - 24 && !boss.cut) { boss.cut = true; if (hurtPlayer(boss.x)) p.vy = -230; } };
// It slides along the road, thin as a sheet of paper: jump, or stand on a tower.
function slide(dt) {
  const b = boss, T = TUNE.boss, k = clamp(1 - b.t / T.blade, 0, 1); b.x = b.from + (b.to - b.from) * k * k * (3 - 2 * k);
  cutBy(); for (const u of targets()) if (Math.abs(u.x - b.x) < 40 && !b.cuts.has(u)) { b.cuts.add(u); hurtUnit(u); }
}
// Cranes glide over its page in a wavy line and come down at her. An arrow brings one down, a parry too.
function flock() {
  const b = boss; b.quilled = 0.3; for (let i = 0; i < 4 + (b.hits > 1 ? 1 : 0); i++) shots.push({x: b.x - b.face * (i * 26), y: b.y - 128 - (i % 2) * 16, vx: b.face * 150, vy: 0, a: b.face > 0 ? 0 : Math.PI, crane: true, strong: true, i, seed: i * 1.7});
}
function stepCranes(dt) {
  for (const s of shots) if (s.crane) { const d = p.x - s.x, on = s.age > 0.55 + s.i * 0.12, goal = on ? p.y - 20 - s.y : 0, v = clamp(goal * 1.5, -90, 110) + Math.sin(s.age * 5 + s.seed) * 46; s.vy = toward(s.vy, v, 520 * dt); if (on && Math.sign(d) !== Math.sign(s.vx) && !s.past) s.past = true; s.a = Math.atan2(s.vy, s.vx); }
}
const craneFalls = a => { const s = shots.find(s => s.crane && !s.gone && Math.hypot(s.x - a.x, s.y - a.y) < 15); if (!s) return false; s.gone = true; burst(s.x, s.y, ['#fff2dd', '#d9b25a', '#a02b48'], 10, 100); sfx.rip(); if (a.pierce > 0) { a.pierce--; return false; } if (a.ghost) a.gone = true; else { a.mode = 'loose'; a.vx *= -0.1; a.vy = -70; a.age = 0; } return true; };
const parried = () => { window.feel?.('parry'); sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); };
// Phase 3. The real claw and the real beak come through the silk where she stood a moment ago.
function claw() {
  const b = boss; b.swept = 0.28; tear(b.aim - b.face * 54, GROUND_Y - 112, 28, 0.6); if (!calm) shake = 6; b.hand = {x: b.aim, t: 0.7};
  each(() => { if (Math.abs(p.x - b.aim) < 32 && p.y > GROUND_Y - 84) { if (p.catching > 0) { p.catching = 0; b.flinch = 1.4; parried(); } else hurtPlayer(b.aim); } });
  for (const u of targets()) if (Math.abs(u.x - b.aim) < 32) hurtUnit(u);
}
function stab() {
  const b = boss; b.slammed = 0.3; window.feel?.('slam'); if (!calm) shake = 7; tear(b.aim - b.face * 58, GROUND_Y - 76, 36, TUNE.boss.stabStays - 0.1); burst(b.aim, 306, ['#ffd08a', '#a02b48', '#fff2dd'], 18, 170);
  each(() => { if (Math.abs(p.x - b.aim) < 34 && p.y > GROUND_Y - 66 && hurtPlayer(b.aim)) { p.vx = (Math.sign(p.x - b.aim) || 1) * 280; p.thrown = 0.35; } }); for (const u of targets()) if (Math.abs(u.x - b.aim) < 34) hurtUnit(u);
}
function sweep() {
  const b = boss; b.swept = 0.28; if (!calm) shake = 5; let held = false;
  each(() => { const dx = (p.x - b.x) * b.face; if (dx < -40 || dx > GRIFFIN.reach || p.y < GROUND_Y - 56) return; if (p.catching > 0) { p.catching = 0; b.flinch = 1.4; b.t = 1.5; held = true; parried(); } else if (hurtPlayer(b.x)) { p.vx = b.face * 260; p.vy = -150; p.thrown = 0.35; } });
  if (!held) for (const u of targets()) if ((u.x - b.x) * b.face > -40 && (u.x - b.x) * b.face < GRIFFIN.reach) hurtUnit(u);
}
// While its head still swings back after a movement the beak is shut: it opens when it is drawn where it can be hit.
const settle = t => { if (boss.phase < 3) boss.shut = Math.max(boss.shut, t); };
stepBoss = function (dt) {
  const T = TUNE.boss, b = boss, was = b.x; if (b.mode === 'fallen') climbOut(); if (state !== 'play' || b.mode === 'roam') return;
  if (!dt) { if (b.mode === 'blade') cutBy(); return; } // the other one of two players: only what touches them
  b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); if (b.second > 0 && (b.second -= dt) <= 0) { b.second = 0; b.shut = 0.8 - T.second; } b.slammed = Math.max(0, b.slammed - dt); b.swept = Math.max(0, b.swept - dt); b.quilled = Math.max(0, b.quilled - dt); b.blown = Math.max(0, (b.blown || 0) - dt); b.t -= dt;
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); if (!b.crumble) gate.open = true; return;
  }
  const rising = firstCry(b);
  if (rising) {
    b.t = FIRST_CRY - b.woke;
    if (b.woke >= 1.82) for (const g of bossPages()) g.want = 0;
  }
  b.away = Math.abs(p.x - b.x) > 760 ? b.away + dt : 0; if (b.away > T.losesYou) { shed(); say(p.x, p.y - 60, 'The Griffin lost sight of you'); return calmBoss(); }
  if ((!rising || b.t < 1.3) && !['turnHall', 'lampsOut'].includes(b.mode) && (b.call -= dt) <= 0) { b.call = T.calls[b.phase - 1]; for (let i = 0; i < 2 && mobs.filter(m => Math.abs(m.x - b.x) < 900).length < T.guards[b.phase - 1]; i++) { spawnMob(pick([['louse'], ['louse', 'knight'], ['knight', 'knight', 'owl']][b.phase - 1]), clamp(b.x - b.face * (i ? 90 : 40), WORLD.min, WORLD.max - 20), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff2dd', '#a02b48'], 14, 110); } }
  const near2 = inside2(), gap = p.x - b.x; const changes = ['turnHall', 'lampsOut'].includes(b.mode); b.guard = near2 && b.mode !== 'roar'; if (b.phase === 3) b.leaf = T.leaf[2]; /* it has no pages to turn there */ const behind = gap * b.face < -30; if (b.mode !== 'turnWarn' && b.mode !== 'roar' && !changes) b.leaf -= dt * (behind ? 5 : 1);
  b.beak = toward(b.beak, HEAD[headDown() ? 'down' : 'up'][b.phase - 1], dt * HEAD.fast); stepPops(dt); stepCranes(dt); for (const h of tears) { h.age += dt; if ((h.t -= dt) <= 0) h.shut = true; h.open = toward(h.open ?? 0.4, h.shut ? 0 : 1, dt * (h.shut ? 2.5 : 7)); } tears = tears.filter(h => !(h.shut && h.open <= 0)); if (b.hand && (b.hand.t -= dt) <= 0) b.hand = null;
  if ((b.flinch = Math.max(0, (b.flinch || 0) - dt)) > 0 && b.mode === 'idle' && (b.stall = (b.stall || 0) + dt) < 0.5) b.t = Math.max(b.t, 0.2);
  if (b.mode === 'roar' || changes) { if (b.t <= 0) { turnPages(); if (b.phase === 2) { const g = bossPages()[0]; g.x = b.x + b.face * g.off; g.want = 0; } b.mode = 'idle'; b.t = 0.7; } }
  else if (b.mode === 'idle') { if (b.t <= 0 || b.leaf <= 0) { b.stall = 0; if (b.phase === 3) b.taken = 0; if (b.leaf > 0) b.bows = true;
      if (b.leaf <= 0) { b.mode = 'turnWarn'; b.t = T.turnTime; }
      else if (near2 && Math.abs(gap) < GRIFFIN.reach + 34) { b.mode = 'sweepWarn'; b.t = T.sweepWarn; }
      else if (b.phase === 2) { const k = b.turn++ % 3; b.mode = ['stampWarn', 'flockWarn', 'foldWarn'][k]; if (Math.abs(gap) > 420) b.mode = 'foldWarn'; b.t = T[b.mode]; if (b.mode === 'foldWarn') for (const g of bossPages()) g.want = 1; }
      else if (b.phase === 3) { b.mode = ['clawWarn', 'stabWarn', 'clawWarn', 'quillWarn'][b.turn++ % 4]; b.t = T[b.mode]; b.aim = p.x; if (b.mode === 'gustWarn') b.face = Math.sign(gap) || b.face; }
      else { b.turn++; if (b.turn % T.every[b.phase - 1] === 2 || Math.abs(gap) > 420) { b.mode = 'pounceWarn'; b.t = T.pounceWarn; for (const g of bossPages()) g.want = 1; } else { b.mode = b.turn % T.every[0] === 3 ? 'gustWarn' : 'quillWarn'; b.t = T[b.mode]; } } } }
  else if (b.mode === 'turnWarn') { if (b.t <= 0) { turnPages(); b.mode = 'idle'; b.t = 0.8; } }
  else if (b.mode === 'sweepWarn') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[b.phase - 1] * 0.7; settle(0.5); sweep(); } }
  else if (b.mode === 'quillWarn') { if (b.t <= 0) { quills2(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.9; } }
  else if (b.mode === 'gustWarn') { if (b.t <= 0) { gust(); b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 1; } }
  else if (b.mode === 'stampWarn') { if (b.t <= 0) { stamp(); b.mode = 'idle'; b.t = T.gap[1] + 1.4; settle(0.75); } }
  else if (b.mode === 'flockWarn') { if (b.t <= 0) { flock(); b.mode = 'idle'; b.t = T.gap[1] + 1.2; } }
  else if (b.mode === 'foldWarn') { if (b.t <= 0) { b.mode = 'blade'; b.t = T.blade; b.from = b.x; each(() => { boss.cut = false; }); b.cuts = new Set(); const side = Math.sign(p.x - b.x) || b.face; b.to = clamp(p.x + side * 200, ARENA + 200, WORLD.max - 200); each(() => { if (p.on?.boss) throwOff(); }); shed(); } }
  else if (b.mode === 'blade') { slide(dt); if (b.t <= 0) { b.x = b.to; b.mode = 'unfold'; b.t = T.unfold; turnPages(); const g = bossPages()[0]; g.x = b.x + b.face * g.off; g.want = 0; g.up = 0.9; } }
  else if (b.mode === 'unfold') { if (b.t <= 0) { b.bows = true; b.mode = 'idle'; b.t = T.gap[1] + 1; settle(0.4); } }
  else if (b.mode === 'clawWarn') { if (b.t > T.aimEnds) b.aim = toward(b.aim, p.x, 260 * dt); if (b.t <= 0) { claw(); b.mode = 'idle'; b.t = T.gap[2] + 0.8; } }
  else if (b.mode === 'stabWarn') { if (b.t > T.aimEnds) b.aim = toward(b.aim, p.x, 260 * dt); if (b.t <= 0) { stab(); b.mode = 'stab'; b.t = T.stabStays; } }
  else if (b.mode === 'stab') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[2] + 0.8; } }
  else if (b.mode === 'pounceWarn') { if (b.t <= 0) { b.mode = 'pounce'; b.t = T.pounce; b.from = b.x; const side = Math.sign(b.x - p.x) || 1; b.to = clamp(p.x + side * (b.phase > 1 && Math.random() < 0.5 ? -190 : 40), ARENA + 200, WORLD.max - 200); each(() => { if (p.on?.boss) throwOff(); }); shed(); } } // it lands where you stood, or right behind you
  else if (b.mode === 'pounce') { const k = clamp(1 - b.t / T.pounce, 0, 1); b.x = b.from + (b.to - b.from) * k * k * (3 - 2 * k); b.y = GROUND_Y - Math.sin(k * Math.PI) * 92; if (b.t <= 0) { b.x = b.to; b.y = GROUND_Y; slam(false); each(() => { if (Math.abs(p.x - b.x) < 54 && p.y > GROUND_Y - 60 && hurtPlayer(b.x)) { p.vx = (Math.sign(p.x - b.x) || 1) * 300; p.vy = -170; p.thrown = 0.4; } }); turnPages(); for (const g of bossPages()) { g.x = b.x + b.face * g.off; g.want = 0; g.up = 0.9; } b.bows = true; b.mode = 'idle'; b.t = T.gap[b.phase - 1] + 0.8; } }
  if (shadowed(b) && b.mode === 'idle') { const side = Math.sign(p.x - b.x) || b.face, far = Math.abs(p.x - b.x); if (side !== b.face && far > 60) b.face = side; const v = far > 250 ? side : far < 130 ? -side : 0; b.x = clamp(b.x + v * 58 * dt, ARENA + 200, WORLD.max - 200); } // the shadow walks along the silk
  if (b.phase === 3) for (const g of bossPages()) g.want = 1;
  if (state !== 'play') return; b.step += Math.abs(b.x - was);
  for (const g of bossPages()) { const goal = b.x + b.face * g.off; g.x = ['pounce', 'blade'].includes(b.mode) || b.phase === 3 ? goal : toward(g.x, goal, 420 * dt); }
  if (['pounceWarn', 'foldWarn'].includes(b.mode)) for (const a of arrows) if (a.mode === 'planted' && b.y - a.y > bodyTop(b) + 4) { a.mode = 'loose'; a.vx = a.vy = 0; } // they fall with it
  if (rising) return; // Give anyone riding the book the whole cry.
  b.onTop = p.on?.boss && p.y < b.y - bodyTop(b) + 4 ? b.onTop + dt : 0; if (b.onTop > T.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; }
};
// Where it is about to strike, for the red zones on the road (view/zones.js), exactly where it hurts. x: the middle, w: half as wide (px), k: 0 to 1, how close the blow is, dir: the way it goes.
let dangerZones = () => {
  const b = boss, T = TUNE.boss, near = m => 1 - clamp(b.t / T[m], 0, 1), list = rocks.filter(r => r.own && r.vy > 0).map(r => ({id: 'q' + r.goal, x: r.goal, w: 13, k: clamp((r.y - 60) / 240, 0, 1)}));
  if (b.mode === 'clawWarn' || b.mode === 'stabWarn') list.push({id: b.mode, x: b.aim, w: b.mode === 'clawWarn' ? 32 : 34, k: near(b.mode)});
  if (b.mode === 'sweepWarn') list.push({id: 'sweep', x: b.x + b.face * (GRIFFIN.reach - 40) / 2, w: (GRIFFIN.reach + 40) / 2, k: near('sweepWarn'), dir: b.face});
  const wind = waves.find(w => w.gust), blows = (x, end, k) => list.push({id: 'gust', x: (x + end) / 2, w: Math.abs(end - x) / 2, k, dir: Math.sign(end - x)}); // the whole way of the wind, then what is left of it
  if (b.mode === 'gustWarn') blows(b.x + b.face * GUST.start, b.x + b.face * GUST.reach, near('gustWarn')); else if (wind) blows(wind.x, wind.from + wind.d * GUST.reach, 1);
  if (b.mode === 'pounce') list.push({id: 'pounce', x: b.to, w: 54, k: near('pounce')});
  return list;
};
// The developer menu: every part starts with what the griffin does to the hall.
devBoss = function (phase) {
  calmBoss(); boss.lit = 1; wakeBoss(); boss.phase = phase; boss.mode = ['roar', 'turnHall', 'lampsOut'][phase - 1]; boss.t = phase > 1 ? TUNE.boss[boss.mode] : 0.8; boss.face = Math.sign(p.x - boss.x) || -1;
  for (const g of bossPages()) { g.x = boss.x + boss.face * g.off; g.want = phase > 1 ? 1 : 0; }
};
Object.assign(LEVEL, {fly: (a, dt) => craneFalls(a) || silkArrow(a, dt), shot: (s, dt) => !s.crane && silkShot(s, dt)});
// On a phone Sella shoots by herself (controls/controls.js): at the beak, through the silk between them. First whatever is still whole on that line, then only while the beak can be hurt.
Object.assign(LEVEL, {
  aims: 'At the griffin she cuts the silk in front of it, then shoots its beak when it bows its head. Keep some distance', warns: ['sweepWarn', 'quillWarn', 'gustWarn', 'pounceWarn', 'stampWarn', 'foldWarn', 'flockWarn', 'clawWarn', 'stabWarn'],
  aim({fly, angleTo}) {
    const b = boss, x = beakX(b), y = b.mode === 'stab' ? beakY(b) : b.y - HEAD.down[b.phase - 1] /* where the beak will be: the holes can be ready before */; if (p.arrows < 1 || b.guard || b.leaf < 0.8 || ['roar', 'turnHall', 'lampsOut', 'turnWarn', 'pounceWarn', 'pounce', 'foldWarn', 'blade', 'unfold'].includes(b.mode) || Math.abs(x - p.x) > 330 || b.mode !== 'stab' && (p.x - x) * b.face < 20) return null;
    const a = angleTo({x, y}, 0), way = [], open = beakOpen(); if (fly(a, (ax, ay) => { way.push([ax, ay]); return Math.abs(ax - x) < 12 && Math.abs(ay - y) < 12 ? 'beak' : ay > GROUND_Y || Math.abs(ax - p.x) > 340 ? 'past' : null; }) !== 'beak') return null;
    const at = g => way.find(([ax]) => (ax - g.x) * (p.x - g.x) <= 0)?.[1] ?? y, whole = b.phase < 3 && between(p.x, x).some(g => !holeAt(g, at(g), SILK.aim)); return whole || open ? a : null;
  },
});
sleepUntilEye(); // it sleeps in its hall until the Eye has shone on it, and it never comes to the city

// The near wing covers the tucked head. Its hinge travels with the rib cage.
const griffinBreath = t => Math.sin(t * Math.PI / 2);
const griffinHeight = t => 1.15 + 0.115 * griffinBreath(t);
LEVEL.wakeWide = 128;
function griffinStir(lit) {
  const second = (lit - EYE.knocks[1]) * EYE.wake, third = (lit - EYE.knocks[2]) * EYE.wake;
  return 0.12 * clamp(second * 5, 0, 1) + clamp(third * 4, 0, 1) * (0.29 + 0.23 * clamp((0.88 - third) * 2, 0, 1));
}
LEVEL.wakeAt = () => {
  // stepOrb samples the target just before it writes the new lit.
  const lit = orb.mode === 'fire' ? orb.t / EYE.wake : boss.lit;
  return {x: boss.x - 9.8, y: boss.y - 20 * (griffinHeight(now) + griffinStir(lit) + 0.79), z: 2.42};
};
