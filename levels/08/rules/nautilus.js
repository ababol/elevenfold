// The Old Nautilus, the boss of Bubble Trench.
// The simple fight Arnaud picked (2026-12-24, 20:29 UTC, after "too complex"): one attack a phase, a red zone where it lands (boss.zone, drawn by view/isle.js), then a long pause in which it can be hurt. Always the same way: jump on a bubble, it throws her up, and from up there she shoots into the glowing hole. An arrow in that bubble flies home too, and counts twice.
// 1: it comes close and slaps the ground.  2: it rolls over the road, then sits dizzy.  3: the shell is gone, a giant bubble lifts the arena (isle), and the bare creature slams one long arm down and is stuck.
// It is so tall that the hole lies above all her own jumps: only an arrow she shoots, or sets free, out of a jump on a bubble goes in (Arnaud, 2026-12-28: "boss should be a bit taller so i cannot hit it without jumping on bubble").
const TALL = 1.45; // how much larger than Astra's model it stands there (view/boss.js, view/isle.js, view/change.js)
const NAUT = {hole: 78 * TALL, up: 140 * TALL, r: 26, half: 96 * TALL, top: 182 * TALL, keep: 300, arm: 150 * TALL}, BARE = {hole: 32 * TALL, up: 131 * TALL, r: 32, slam: 222 * TALL}; // BARE: without its shell
const GOLEM = {top: NAUT.top, half: NAUT.half, coreX: 0, stone: []};
// The arena the giant bubble carries: a piece of the sea floor, 38 m wide, with the five springs on it. on: she stands on it now. t: seconds on the island.
const isle = {x: 5470, half: 372, on: false, t: 99};
const LAIR0 = [LINES[LAST] + 260, WORLD.max - 130] /* from there its arms reach almost to the last wall */, lairOf = () => [isle.x - 40, isle.x + 40], lair = () => isle.on ? lairOf() /* at the very edge its arm just doesn't reach her: she is never cornered */ : LAIR0, bare = () => boss.phase === 3 && isle.on, holeX = () => boss.x + boss.face * (bare() ? BARE.hole : NAUT.hole), holeY = () => boss.y - (bare() ? BARE.up : NAUT.up), bossOpen = () => awake() && (boss.shut <= 0 || boss.again > 0) && boss.hood < 0.35 && !['roll', 'tuckWarn', 'roar', 'rise'].includes(boss.mode);
// A point on the near lip of hood_mesh, in the hood joint's coordinates.
// Use the same hinge and four-second breath on the road and in the picture.
const nautBreath = t => Math.sin(t * Math.PI / 2);
const nautEase = (x, a, b) => {
  const u = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return u*u*(3-2*u);
};
const nautPulse = (x,a,b,c) => nautEase(x,a,b)*(1-nautEase(x,b,c));
function nautBrim(t, lit, h, strength = 1) {
  const air = nautBreath(t), k = EYE.knocks;
  const a = (lit-k[0])*EYE.wake, b = (lit-k[1])*EYE.wake, c = (lit-k[2])*EYE.wake;
  const kick = strength * (nautPulse(a,0,.07,.45) + 1.32*nautPulse(b,0,.07,.52) + 1.8*nautPulse(c,0,.07,.58));
  const stir = strength * (.08*nautEase(a,0,.24) + .13*nautEase(b,0,.27) + .24*nautEase(c,0,.28));
  const peek = strength * nautEase(c,.075,.26)*(1-nautEase(c,.48,.89));
  h.y = 4.62 + .22*air + stir + .24*kick + .32*peek;
  h.z = 2.32 + .09*air + .48*stir - .26*kick;
  h.angle = .16 - .035*air - .11*kick - .38*peek;
  h.stir = stir;
  h.search = strength * nautPulse(b,.09,.5,1.08);
  h.blink = strength * nautEase(c,.13,.275)*(1-nautEase(c,.50,.78));
  h.flare = strength * nautPulse(c,.14,.4,1.05);
  h.shock = strength * (.41*nautPulse(a,.055,.17,.68) + .56*nautPulse(b,.055,.17,.68) + .71*nautPulse(c,.055,.17,.68));
}
// Keep the last impulse if the wall goes down. Fade that pose instead
// of running the three responses in reverse as the light drains away.
const nautStrength = b => 1-nautEase((b.lastLit || 0)-(b.lit || 0),0,.19);
function nautShell(b,t,u,h) {
  const sleeping = u < 0, clock = sleeping ? t : t-u;
  nautBrim(clock, sleeping ? b.lastLit || b.lit || 0 : 1, h, sleeping ? nautStrength(b) : 1);
  const swell = nautBreath(clock-.24), br = Math.sin(t*1.1);
  const lift = nautEase(u,.2,.77), crest = nautPulse(u,.3,.76,1.21);
  const brace = nautPulse(u,0,.095,.35), loose = nautEase(u,1.29,2.23);
  const stamp = nautPulse(u,.94,1.085,1.47), threat = nautPulse(u,.75,1.34,2.24);
  h.body = .02*br*loose-.096*crest+.057*threat;
  h.high = .05*br*loose+3.2*Math.abs(h.body)-.17*stamp;
  h.shellY = (1.67+.1*swell+.6*h.stir+.63*h.shock)*(1-lift)+2.69*lift-.17*brace+.19*crest;
  h.roll = (.27+.025*swell-.21*h.stir-.26*h.shock)*(1-lift)+.018*br*lift+.06*brace-.09*crest;
  h.lift = lift; h.crest = crest; h.loose = loose; h.brace = brace; h.threat = threat;
}
const brim = {};
// Carry anyone standing on the moving crown. The highest point of the
// spiral lies about 4.52 m above its pivot and .9 m ahead of it.
function rideCrown() {
  if (p.on?.boss) p.y = boss.y-boss.crown;
}
function carryOnShell(b) {
  const u = b.mode === 'roam' ? -1 : b.woke ?? 99;
  nautShell(b,now,u,brim);
  const height = 1.9+brim.high+brim.shellY+4.52-.9*brim.roll+2.1*brim.body;
  b.crown = NAUT.top+(height*20*TALL-NAUT.top)*(1-nautEase(u,1.7,2.22));
  if (team || p.on?.boss) each(rideCrown);
}
LEVEL.wakeWide = 167 * TALL;
LEVEL.wakeAt = () => {
  nautBrim(now, orb.mode === 'fire' ? Math.min(1,orb.t/EYE.wake) : boss.lit, brim);
  const c = Math.cos(brim.angle), s = Math.sin(brim.angle);
  const x = 1.683 * 1.12, y = brim.y - 1.677 * 1.21 * c - 1.912 * s, z = brim.z - 1.677 * 1.21 * s + 1.912 * c;
  const along = Math.cos(.27), near = Math.sin(.27);
  return {x: boss.x + 20*TALL*(x*near - (1.74+z)*along), y: boss.y - 20*TALL*y, z: TALL*(x*along + z*near)};
};
function calmBoss(x = BOSS_HOME) {
  boss = {x, y: GROUND_Y, phase: 1, hits: 0, mode: 'roam', dir: -1, face: -1, step: 0, t: 2, turn: 0, shut: 0, onTop: 0, flash: 0, fist: 0, slammed: 0, crumble: 0, arm: true, lostAt: 0, hood: 0, guard: 0, turned: 0, spin: 0, slapped: 0, zone: null, away: 0}; isle.on = false; isle.t = 99;
  waves = []; rocks = []; flames = []; gate = null;
}
function wakeBoss() { if (boss.mode !== 'roam' || nextRift()) return; boss.mode = 'roar'; boss.t = 2.35; if (!calm) shake = 6; }
function footholds() {
  if (['fallen', 'roll', 'rise'].includes(boss.mode) || Math.abs(p.x - boss.x) > 320 || bare()) return [];
  const perched = boss.mode === 'roam' || boss.phase === 1 && boss.mode === 'roar';
  return [{x: boss.x - boss.face * 22 * TALL - 42 * TALL, y: boss.y - (perched ? boss.crown ?? NAUT.top : NAUT.top), w: 84 * TALL, boss: true}]; // no arrow stays in the shell: they would be a stair that needs no bubble
}
// The outline of the shell and the head, x counted towards its front.
const shellAt = (x, up) => shellOf(x / TALL, up / TALL), shellOf = (x, up) => bare() ? Math.hypot((x + 6) / 62, (up - 74) / 78) < 1 : Math.hypot((x + 22) / 94, (up - 104) / 78) < 1 || x > 20 && x < 122 && up < 88 && up > 14;
// Which arrows can go into the hole: those she shoots after a jump on a bubble (p.lofty until she stands again) or while she stands on the shell, and those she sets free by landing on their bubble.
const highUp = q => q.lofty || q.on?.boss;
function lifted(a) { return a.lift ??= heroes().some(q => highUp(q) && Math.hypot(q.x - a.x, q.y - 20 - a.y) < 70); }
// One out of a bubble she landed on finds the glowing hole by itself, from anywhere in front of it.
const finds = a => a.freed > 0 && a.lift && bossOpen() && (a.x - boss.x) * boss.face > (bare() ? 0 : 40);
function helpAim(a, dt) { if (!a.lift) return; if (finds(a)) { const v = Math.hypot(a.vx, a.vy), n = Math.atan2(a.vy, a.vx), to = Math.atan2(holeY() - a.y, holeX() - a.x), off = Math.atan2(Math.sin(to - n), Math.cos(to - n)); if (Math.abs(off) < 1.9 && Math.hypot(holeX() - a.x, holeY() - a.y) < 520) { const k = n + clamp(off, -14 * dt, 14 * dt); a.vx = Math.cos(k) * v; a.vy = Math.sin(k) * v; } return; } if (!awake() || Math.abs(holeX() - a.x) > 380) return; const dx = holeX() - a.x, dy = holeY() - a.y; if (dx * a.vx <= 0 || Math.abs(dy) > 90) return; const v = Math.hypot(a.vx, a.vy), n = Math.atan2(a.vy, a.vx), off = Math.atan2(Math.sin(Math.atan2(dy, dx) - n), Math.cos(Math.atan2(dy, dx) - n)); if (Math.abs(off) > 0.75) return; const k = n + clamp(off, -2.6 * dt, 2.6 * dt); a.vx = Math.cos(k) * v; a.vy = Math.sin(k) * v; }
// It never comes to the city, so nobody hurts it from in there either: while she stands behind the last wall its hood is over the hole, and after 12 s it goes back to sleep.
const inCity = () => !isle.on && heroes().every(q => q.x < LINES[LAST] - 60);
// It never covers the hole any more (Arnaud, 2026-12-24: "protecting itself too often", then "too complex"): apart from that, only while it rolls is the hole behind the hood.
function foldHood(dt) { const b = boss; b.hood = toward(b.hood, b.mode === 'tuckWarn' || b.mode === 'roll' || inCity() ? 1 : 0, dt * 3.5); }
function arrowMeetsBoss(a) {
  if (boss.mode === 'fallen') return false; const x = (a.x - boss.x) * boss.face, up = boss.y - a.y, bounce = () => { if (a.ghost) a.gone = true; a.mode = 'loose'; a.fell = a.freed = 0; a.vx = (a.x < boss.x ? -1 : 1) * 80; a.vy = -100; };
  if (Math.hypot((a.x - holeX()), a.y - holeY()) < (bare() ? BARE.r : NAUT.r) && boss.mode !== 'roam') { const good = bossOpen(), twice = a.freed > 0; const high = lifted(a); bounce(); if (good && high) hitCore(twice ? 2 : 1); else if (good) tooLow(a); else { sfx.block(); burst(a.x, a.y, ['#c9a2ff', '#fff'], 6, 70); } return true; }
  if (a.age < 0.03 || finds(a) || !shellAt(x, up)) return false;
  bounce(); sfx.block(); burst(a.x, a.y, ['#fff0e3', '#7a55d8'], 5, 50); wakeBoss(); return true;
}
// From below it glances off the lip of the hole.
function tooLow(a) { const b = boss; sfx.block(); burst(holeX(), holeY() + NAUT.r, ['#fff', '#c9a2ff', '#fff0e3'], 12, 110); if ((b.low || 0) > now || (b.lows = (b.lows || 0) + 1) > 4) return; b.low = now + 3; say(p.x, p.y - 62, 'Too low! Jump on a bubble first', '#ffd766'); }
function hitCore(n = 1) { // an arrow out of a bubble counts twice
  window.feel?.('core'); const T = TUNE.boss, most = LEVEL.hits[boss.phase - 1], second = boss.again > 0; boss.again = T.again; boss.hits = Math.min(most, boss.hits + n); boss.flash = 0.35; boss.shut = T.shellShut; sfx.kill(); sfx.caught(); if (second) hit(0.03, 4); else hit(0.1, 8); burst(holeX(), holeY(), ['#ffbd5b', '#fff0e3', '#ff7a2a'], 34, 210); burst(boss.x, boss.y - 120 * TALL, ['#fff0e3', '#7a55d8', '#3b2a8c'], 18, 170);
  if (p.on?.boss) { if (second || boss.hits >= most) throwOff(); else boss.toss = true; } // she stays on the shell long enough for the second shot
  if (boss.hits < most) return; boss.hits = 0; boss.again = 0; waves = [];
  if (boss.phase === 3) return bossFalls();
  if (boss.phase === 2) each(() => { p.shore = Math.max(isle.half, Math.abs(p.x-isle.x)); });
  boss.phase++; boss.arm = boss.phase < 3; boss.lostAt = boss.x; each(() => { p.hp = Math.min(K.maxHp, p.hp + 1); }); boss.zone = null; boss.mode = boss.phase === 3 ? 'rise' : 'roar'; boss.t = boss.phase === 3 ? T.rise : T.crack; boss.turn = 0; boss.dizzy = 0; if (boss.phase === 2) say(boss.x, boss.y - 270, 'Its shell cracks!', '#ffb0a0');
}
function bossFalls() {
  window.feel?.('fall'); for (const m of mobs) m.mode = 'flee'; boss.y = GROUND_Y; boss.mode = 'fallen'; boss.zone = null; boss.crumble = isle.on ? TUNE.boss.descent : 0; for (const s of shots) s.gone = true; if (!isle.on) { wayOut(); gate.open = true; }
}
function wayOut() { // The bell hangs where the Nautilus sat, level with the road.
  const x = Math.min(boss.x, WORLD.max - 120);
  gate = {x, y: GROUND_Y, steps: [], foot: x - 60, lift: false, open: false}; buildLand(); chestLoot({x: x - 190, y: 120, q: BEST}); dropCoins(x - 170, 130, 12);
}
function setIsle(on) { // the edge of the sand is clear of the trench
  isle.on = on; isle.t = 0; waves = []; mobs = mobs.filter(m => !on || Math.abs(m.x - isle.x) > 900); bubbles = []; for (const g of springs) if (g.boss) { g.mode = 'still'; g.t = 0.4 + (g.x / 150 % 5) * 0.55; }
  if (!on) return;
  if (boss.mode === 'rise') return; // the current already carried them here
  boss.x = clamp(boss.x, ...lair()); each(() => { const to = clamp(p.x, isle.x - isle.half, isle.x + isle.half); p.x = Math.abs(to - boss.x) < 210 ? boss.x + (boss.x > isle.x ? -1 : 1) * 290 : to; }); boss.face = Math.sign(p.x - boss.x) || -1;
  for (const a of arrows) if (Math.abs(a.x - isle.x) > isle.half) a.x = p.x;
}
const ahead = () => (p.x - boss.x) * boss.face;
const under = (reach, high) => ahead() > -40 && ahead() < reach && p.y > GROUND_Y - high;
function slap() { // the short arms come down in front of it
  window.feel?.('slam'); boss.slapped = 0.32; if (!calm) shake = 6; burst(boss.x + boss.face * NAUT.arm, 306, ['#fff0e3', '#d9c2b0'], 14, 130); let caught = false;
  each(() => { if (!under(NAUT.arm + 26, 44)) return; if (p.catching > 0) { window.feel?.('parry'); p.catching = 0; caught = true; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); } else hurtPlayer(boss.x); });
  if (caught) { boss.dizzy = 1.6; boss.mode = 'dizzy'; boss.t = 1.6; return; }
  for (const u of targets()) { const q = (u.x - boss.x) * boss.face; if (q > -40 && q < NAUT.arm + 26) hurtUnit(u); }
}
function slam() { // one long arm falls flat in front of it, and is stuck in the sand
  window.feel?.('slam'); boss.slapped = 0.4; if (!calm) shake = 9; for (const q of [115, 215, 310]) burst(boss.x + boss.face * q, 306, ['#fff0e3', '#ffd0e0'], 9, 150);
  each(() => { if (under(BARE.slam, 50)) hurtPlayer(boss.x); });
  for (const u of targets()) { const q = (u.x - boss.x) * boss.face; if (q > -40 && q < BARE.slam) hurtUnit(u); }
}
// Bubbles all through the fight (Arnaud, 24 December 2026: "much more bubble to help killing boss"): one after the other out of the sand between it and her, about seven in the air at once, and a whole row at the start of every pause.
const RISES = [2, 0, 4, 1, 3, 5], bubbleOut = (x, first = BUBBLE.first) => { bubbles.push({x, y: GROUND_Y - 14, r: first, age: 0, from: {x, boss: true}, sway: 0, arrow: null, foe: null}); burst(x, GROUND_Y - 6, ['#fff', '#9fe8ff', '#fff0e3'], 6, 70); };
const bubblePlace = (k, side) => { const x = boss.x + side * ((bare() ? 150 : 180) + k * 46); return isle.on ? clamp(x, isle.x - isle.half + 14, isle.x + isle.half - 14) : Math.min(x < LINES[LAST] + 60 ? LINES[LAST] + 60 + k * 37 % 100 /* side by side before the last wall, not all in one column */ : x, WORLD.max - 40); };
const rowOfBubbles = () => { const side = Math.sign(p.x - boss.x) || boss.face; for (const k of [0, 1, 2, 3, 4]) bubbleOut(bubblePlace(k, side)); boss.bubble = 0.5; (sfx.blub || sfx.swish)(); };
function fightBubbles(dt) {
  if (!dt || /roar|rise|fallen|roam/.test(boss.mode) || (boss.bubble = (boss.bubble || 0) - dt) > 0) return; boss.bubble = TUNE.boss.bubble; const n = boss.bubbled = (boss.bubbled || 0) + 1, hers = Math.sign(p.x - boss.x) || boss.face;
  bubbleOut(bubblePlace(RISES[n % 6], hers !== boss.face && n % 2 ? boss.face : hers)); // when she is behind it, half of them rise in front of it, where the hole is
}
// Where the coming blow lands, for the red zone on the ground: exactly where it hurts. k: 0 at the first sign, 1 at the blow.
const strikes = (from, to, warn) => { boss.zone = {a: Math.min(from, to), b: Math.max(from, to), k: 0, warn}; };
const OVER = 75; // px above the road: any double jump and a bubble bring her higher (up to 148), a plain jump (82) only for a moment
function rollOver() { // the shell rolls past her: dodge through it, jump over it, or be out of its way
  const b = boss, k = clamp(1 - b.t / TUNE.boss.roll, 0, 1), d = Math.abs(p.x - b.x), under = d < 56 * TALL;
  if (p.dodge > 0 && d < 96 * TALL || under && p.y < b.y - OVER) b.hitHer = true; // rolled into it in time, or high up as it comes below her: it is past her. The shell is taller than any jump, so the height alone counts (Arnaud, 2026-12-28: "make it dodge if i am above a certain height")
  if (!b.hitHer && d < 62 && k > 0.08 && k < 0.94) b.hitHer = hurtPlayer(b.x);
}
function onShell(dt) { const b = boss; b.onTop = p.on?.boss && p.y < b.y - NAUT.top + 4 ? b.onTop + dt : 0; if (b.onTop > TUNE.boss.topTime) { throwOff(); b.onTop = 0; if (!calm) shake = 5; } }
function stepBoss(dt) {
  if (!dt && (boss.mode === 'fallen' && !gate?.open || boss.mode === 'rise' || boss.mode === 'roar')) return;
  const T = TUNE.boss, b = boss, was = b.x; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.again = Math.max(0, (b.again || 0) - dt); if (b.toss && !b.again) { b.toss = false; if (p.on?.boss) throwOff(); } b.slammed = Math.max(0, b.slammed - dt); b.slapped = Math.max(0, b.slapped - dt); b.t -= dt;
  if (b.mode === 'roam' && (orb?.on === 'boss' && orb.mode === 'fire' || !b.lit)) b.lastLit = b.lit || 0;
  if (dt && (b.mode === 'roam' || b.mode === 'roar' && b.phase === 1)) carryOnShell(b);
  if (b.mode === 'roam') { if (Math.abs(p.x - b.x) < T.sight) wakeBoss(); if (b.mode === 'roam' && b.t <= 0) { b.t = 4 + Math.random() * 3; } return; }
  if (b.mode === 'fallen') {
    b.crumble = Math.max(0, b.crumble - dt); isle.t += dt;
    if (isle.on) {
      each(() => { p.x = clamp(p.x, isle.x - isle.half, isle.x + isle.half); });
      if (b.crumble <= T.descent - 2.1) setIsle(false);
    }
    if (!gate && b.crumble <= T.descent - 3) wayOut();
    if (!b.crumble && !gate.open) { gate.open = true; isle.t = 0; }
    if (gate) climbOut(); return;
  }
  b.away = Math.abs(p.x - b.x) > 760 ? b.away + dt : inCity() ? b.away + dt / 2 : 0; if (b.away > T.losesYou) { say(p.x, p.y - 60, 'The Old Nautilus lost sight of you'); return calmBoss(b.x); }
  for (const m of mobs) if (Math.abs(m.x - b.x) < 700 && m.mode !== 'flee' && !m.dead) m.mode = 'flee'; // nobody else joins this fight
  foldHood(dt); fightBubbles(dt); isle.t += dt; if (b.phase === 3 && !isle.on && b.mode !== 'rise') setIsle(true); // the developer menu starts here
  if (isle.on) { p.x = clamp(p.x, isle.x - isle.half, isle.x + isle.half); for (const u of units) if (Math.abs(u.x - isle.x) > isle.half) { u.x = u.offIsle ??= u.x; } else u.offIsle = undefined; }
  if (b.zone) { b.zone.k = Math.min(1, b.zone.k + dt / b.zone.warn); }
  if (b.mode === 'roll') rollOver(); if (!dt && team) { onShell(0); return; } // two play: this was the other one's turn, who can only be touched by it
  const gap = p.x - b.x, look = () => { if (Math.abs(gap) > 40 && Math.sign(gap) !== b.face) { b.face = Math.sign(gap); b.turned = 0.5; b.guard = 0; } }; b.turned = Math.max(0, b.turned - dt);
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.8; } }
  else if (b.mode === 'rise') {
    // The shore closes in continuously. Both players can run on the moving sand.
    const t = T.rise - b.t, u = clamp((t - .22) / 2.46, 0, 1), k = u*u*(3-2*u);
    b.x = b.lostAt + (clamp(b.lostAt, ...lairOf()) - b.lostAt) * k;
    each(() => {
      const edge = isle.half + ((p.shore ?? isle.half)-isle.half)*(1-k);
      p.x = clamp(p.x, isle.x-edge, isle.x+edge);
    });
    if (t >= T.swap && !isle.on) { setIsle(true); say(b.x, b.y-270, 'Its shell is gone!', '#ffb0a0'); }
    if (b.t <= 0) { b.mode = 'idle'; b.t = 0.7; }
  }
  else if (b.mode === 'idle') {
    look(); const far = Math.abs(gap), close = T.near[b.phase - 1], crawl = v => { const goal = clamp(p.x - b.face * v[0], ...lair()), d = goal - b.x; if (Math.abs(d) > 6) b.x += clamp(d, -v[1] * dt, v[1] * dt); };
    // Between attacks it keeps its distance: far enough that a spring lies between it and her, so there is always a bubble to use. Then it comes close and strikes.
    if (b.t > 0) { if (!p.on?.boss && Math.abs(far - NAUT.keep) > 24) crawl([NAUT.keep, T.crawl[b.phase - 1]]); }
    else if (b.phase === 2) { b.mode = 'tuckWarn'; b.t = T.tuckWarn; b.from = b.x; const s = Math.sign(gap || 1); b.to = clamp(p.x + s * 300, LAIR0[0] - 40, LAIR0[1]); const way = Math.sign(b.to - b.x); strikes(b.x, b.to + way * 40, T.tuckWarn); }
    else if (far > close + 8 && b.t > -2.6 && !p.on?.boss) crawl([close, T.come[b.phase - 1]]);
    else { b.mode = b.phase === 1 ? 'slapWarn' : 'slamWarn'; b.t = T[b.mode]; strikes(b.x - b.face * 40, b.x + b.face * (b.phase === 1 ? NAUT.arm + 26 : BARE.slam), b.t); } // from here on it doesn't turn: the red zone tells the truth
  }
  else if (b.mode === 'slapWarn') { if (b.t <= 0) { b.zone = null; b.mode = 'down'; b.t = T.down; slap(); rowOfBubbles(); } }
  else if (b.mode === 'slamWarn') { if (b.t <= 0) { b.zone = null; b.mode = 'stuck'; b.t = T.stuck; slam(); rowOfBubbles(); } }
  else if (b.mode === 'stuck') { if (b.t <= 0) { b.mode = 'free'; b.t = T.free; } }
  else if (b.mode === 'down' || b.mode === 'free') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[b.phase - 1]; } }
  else if (b.mode === 'tuckWarn') { each(() => { if (p.on?.boss) throwOff(); }); if (b.t <= 0) { b.mode = 'roll'; b.t = T.roll; each(() => { b.hitHer = false; }); } } // draws in its arms: the hole is behind the hood
  else if (b.mode === 'roll') { // it rolls right over the road and past her: dodge through it, or be out of its way
    const k = clamp(1 - b.t / T.roll, 0, 1), s = k * k * (3 - 2 * k); b.x = b.from + (b.to - b.from) * s; b.spin += (b.x - was) / (82 * TALL);
    for (const q of bubbles) if (Math.abs(q.x - b.x) < 80 * TALL && q.y > b.y - 160 * TALL) popBubble(q, 'foe'); if (b.t <= 0) { b.x = b.to; b.zone = null; b.mode = 'dizzy'; b.t = b.dizzy = T.dizzy; b.face = Math.sign(p.x - b.x) || b.face; rowOfBubbles(); } }
  else if (b.mode === 'dizzy') { if (b.t <= 0) { b.mode = 'idle'; b.t = T.gap[1]; } } // it sways: the best moment
  if (state !== 'play') return; const moved = b.x - was; if (moved && b.mode !== 'rise') { b.step += Math.abs(moved); if (b.mode !== 'roll') if (p.on?.boss) p.x += moved; }
  onShell(dt);
}
function devBoss(phase) { calmBoss(); boss.phase = phase; boss.mode = 'idle'; boss.t = 2.5; }

Object.assign(LEVEL, {
  each: ['onTop', 'hitHer', 'toss'], // what the boss counts for each of two players
  aims: 'At the Old Nautilus, jump on a bubble: high up she shoots into the glowing hole by herself', warns: ['slapWarn', 'tuckWarn', 'slamWarn'],
  aim({fly, angleTo}) { // where she shoots by herself: at the open hole if an arrow gets there, else at a full bubble, else at an empty one
    if (/roam|roar|rise|fallen/.test(boss.mode)) return null; const front = x => (x - boss.x) * boss.face > (bare() ? 0 : 40), near = q => Math.hypot(q.x - p.x, q.y - p.y + 20);
    if (bossOpen() && highUp(p)) { // up from a bubble: into the hole
      const to = Math.atan2(holeY() - p.y + 20, holeX() - p.x); for (const off of [0, -0.06, 0.06, -0.12, 0.12, -0.2]) { const a = to + off; if (fly(a, (x, y, vx, vy, t) => Math.hypot(x - holeX(), y - holeY()) < (bare() ? BARE.r : NAUT.r) - 3 ? 'hole' : t > 0.03 && shellAt((x - boss.x) * boss.face, boss.y - y) || y > GROUND_Y ? 'shell' : null, 0.8) === 'hole') return a; }
      return null;
    }
    // From the ground she fills the bubbles that come: to land on a full one counts twice.
    const free = bubbles.filter(q => !q.arrow && !q.foe && q.age > 0.15 && front(q.x) && near(q) > 30 && near(q) < 300 && GROUND_Y - q.y < 120).sort((a, b) => near(a) - near(b))[0];
    return free && p.arrows > 1 && bubbles.filter(q => q.arrow).length < 4 ? angleTo(free, 0) : null;
  },
});
sleepUntilEye();
