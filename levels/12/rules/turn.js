// ElevenFold, level 12: the three forms of the dragon (Arnaud, 2026-12-24: "final level mechanic should be crazy, same the boss should have multiple phase and transform").
// The Long Comet: glass (rules/orbit.js), then the Sun Lion, which draws the night into burning noon, then the Eclipse, for which the road curls up into a tiny round planet.
// Only the dragon changes the sky. Jumping through a ring did it too at first; Arnaud, 2026-12-24, 17:42 UTC: "i dont understand the portal thing, like the day night thing wtf". So rings only hold arrows.
// Loaded after orbit.js. It wraps functions of game.js and orbit.js; the view reads `other`.
const OTHER = {fold: 0.64, slow: 0.2, girth: 810, from: ARENA, far: 24300, curl: 2.4}; // far: the planet lies this far out on the road (30 times round it), so the town and its people stay where they are; slow: how slowly she hangs in the air while the world folds. girth: once round the planet, three star bowls of 270
const FORM = {change: [0, 0, 4.5, 4.8], cold: 4.6, heart: 31, stare: 2.7, breath: 2.3, chase: 285, rear: 0.7, duck: 0.45, jaw: 34, nape: 34};
const blink = to => { other.blink = {t: 0, to}; }; // the same fold, but it opens on the round road ('planet') or back on the bridge ('home')
// Hits for each form (LEVEL.hits): They were 4, 4 and 6 (Arnaud, 2026-12-24, 23:42 UTC: "every boss should have 1/3 less life its too hard")
const freshWorld = () => { other = {noon: 0, to: null, t: 0, hold: false, curl: 0, round: false, dark: 0, moved: other?.moved || 0, /* counted on: the camera follows its changes */ told: {}, blink: null, globe: false, far: 0}; }; freshWorld();
GROUND.w = 1e6;
// Stairs of light and what waits on them.
const STAIRS = [[2250, -1], [3080, 1], [4190, 1]].flatMap(([x, d]) => [[70, 226, 110], [190, 148, 90], [300, 70, 110]].map(([a, y, w], i) => ({x: d > 0 ? x + a : x - a - w, y, w, h: 8, light: i})));
for (const k of ['fold', 'unfold', 'ignite', 'cool', 'swallow', 'inhale', 'crack', 'shell']) sfx[k] = () => {}; // what they sound like: orbit-sounds.js
/* ---------- the fold ---------- */
const folding = () => other.to !== null ? Math.abs(1 - 2 * other.t / OTHER.fold) : other.blink ? Math.abs(1 - 2 * other.blink.t / OTHER.fold) : 1; // 1: open, 0: flat
function turnTo(side) { const o = other; if (o.to !== null || o.noon === side) return false; o.to = side; o.t = 0; (side ? sfx.fold : sfx.unfold)(); if (!calm) shake = Math.max(shake, 4); return true; }
function turned() { const o = other; o.noon = o.to; buildLand(); if (o.noon && !o.told.noon) { o.told.noon = true; say(p.x, p.y - 62, 'It sets the sky on fire!', '#ffd766'); } }
{ const was = {step, buildLand, reset: LEVEL.reset, tick: LEVEL.step, fly: LEVEL.fly, calmBoss, stepBoss, hitCore, arrowMeetsBoss, bossFalls, stepLoose};
  LEVEL.reset = () => { freshWorld(); was.reset(); };
  step = dt => { const o = other; if (state === 'play' && !guide && !(freeze > 0) && o.to !== null) { o.t += dt; if (o.t >= OTHER.fold / 2 && o.noon !== o.to) turned(); if (o.t >= OTHER.fold) o.to = null; dt *= OTHER.slow; }
    else if (state === 'play' && o.blink) { const b = o.blink; b.t += dt; if (b.to && b.t >= OTHER.fold / 2) { const to = b.to; b.to = null; if (to === 'home') { o.globe = false; comeHome(); } else if (boss.mode !== 'fallen' && boss.phase === 3) { o.round = o.globe = true; o.noon = 0; /* it has swallowed the sun: when it falls, the night is back, and then the morning */ carry(OTHER.far); buildLand(); goRound(); } } if (b.t >= OTHER.fold) o.blink = null; } was.step(dt); };
  buildLand = () => { was.buildLand(); if (!other.round) land.push(...STAIRS); };
  LEVEL.step = dt => { was.tick(dt); const o = other;
    if (o.far ? p.x < 1e4 : p.x > 1e4) { const by = o.far ? BOWLS[1] + o.far - p.x : (gate?.x ?? BOWLS[1]) - 160 - p.x; p.x += by; cam += by; } // a friend who was down when the world moved
    if (o.round) for (const g of rings) if (g.boss) { g.home ??= g.x; g.x = nearRound(g.home); }
    const want = o.round ? 1 : 0; if (o.globe && boss.mode !== 'change' && boss.mode !== 'fallen') o.curl = toward(o.curl, want, dt / OTHER.curl); if (o.globe && !want && !o.curl && !o.blink && boss.mode !== 'fallen') blink('home'); if (o.far) for (const u of [...units, ...folk, ...mobs]) if (u.x < 1e4) u.x = Math.min(u.x, ARENA); /* who stayed behind waits there */ if (!o.globe) for (const g of rings) if (g.home !== undefined) { g.x = g.home; delete g.home; } };
  calmBoss = x => { was.calmBoss(x); if (other.hold || other.round) { const n = other.noon; other.hold = other.round = false; other.dark = 0; if (n) turnTo(0); } };
  stepBoss = dt => {
    const b = boss;
    if (!dt && (b.mode === 'change' || b.mode === 'fallen')) return;
    if (b.mode === 'fallen') {
      was.stepBoss(dt);
      // Both bridge copies have the same origin modulo one lap. Carry
      // everyone together when the road has completely unrolled.
      const o = other;
      if (o.globe) {
        o.curl = clamp((b.crumble / b.fell - .49) / .45, 0, 1);
        if (!o.curl) { o.globe = false; o.dark = 0; comeHome(); gate.y = floorAt(gate.foot) - CLIMB.high; }
      }
      return;
    }
    if (b.phase === 1 || b.mode === 'roam') return was.stepBoss(dt); (b.phase === 2 ? stepWyrm : stepEclipse)(dt); };
  hitCore = a => { const b = boss, T = TUNE.boss; if (b.phase === 1) return was.hitCore(a); a ||= b;
    window.feel?.('core'); b.hits++; b.taken++; b.flash = 0.4; b.shut = 0.14; b.reel = 0; sfx.kill(); sfx.caught(); hit(0.12, 8); burst(a.x, a.y, ['#ffcb71', '#fff', '#ff8a3d'], 34, 220); if (b.taken >= T.perPass) b.shut = 9;
    if (b.hits < LEVEL.hits[b.phase - 1]) return; b.hits = 0; waves = []; rocks = []; flames = []; shots = shots.filter(s => s.ally); for (const g of rings) g.call = 0; if (b.phase === 3) return bossFalls(); newForm(b.phase + 1); };
  arrowMeetsBoss = a => boss.phase === 1 || boss.mode === 'roam' ? was.arrowMeetsBoss(a) : boss.mode === 'fallen' ? false : boss.phase === 2 ? arrowMeetsWyrm(a) : arrowMeetsEclipse(a);
  bossFalls = () => { other.round = other.hold = false; was.bossFalls(); };
  devBoss = phase => { calmBoss(); boss.lit = 1; boss.mode = 'idle'; boss.t = 1.5; if (phase > 1) { boss.vx = -90; newForm(phase,true); } }; // the developer menu: it starts with the change into that form
  LEVEL.fly = (a, dt) => !other.round ? was.fly(a, dt) : flyRound(a, dt);
  stepLoose = dt => { was.stepLoose(dt); if (other.round) goRound(); };
}
/* ---------- a new form ---------- */
function newForm(n,demo=false) {
  const b = boss;
  b.cast = {x:b.x, y:b.y, face:b.face, called:b.ring?.x || 0, demo, moved:other.moved};
  b.change = 0;
  b.phase = n; b.hits = b.taken = 0; b.mode = 'change'; b.t = b.long = FORM.change[n]; b.shut = 9; b.turn = 0; b.arm = true; b.way = null; b.jaw = 0; b.ring = null; each(() => { p.hp = Math.min(K.maxHp, p.hp + 2); p.safe = Math.max(p.safe, 1); });
  for (const g of rings) g.call = 0; for (const m of [...mobs]) if (Math.abs(m.x - p.x) < 900) { m.mode = 'flee'; m.gone = true; } if (n === 3) { mobs = mobs.filter(m => Math.abs(m.x - p.x) > 900); }
  if (n === 3) { other.hold = true; other.noon = 1; }
  sfx.roar(); if (!calm) shake = 8;
}
function stepChange(dt) {
  const b = boss, o = other, k = b.change = Math.min(1, 1 - b.t/b.long), c = b.cast;
  const u = clamp((k-.01)/.45,0,1), rise = u*u*(3-2*u);
  const x = c.x + o.moved - c.moved;
  if (b.phase === 2) {
    b.x = x + (inland(p.x + c.face*68) - x)*rise;
    b.y = c.y + (103-c.y)*rise;
    if (k > .32 && !o.hold) { o.hold = true; sfx.shell(); sfx.fold(); }
    if (k > .55 && !o.noon) { o.to = 1; turned(); o.to = null; }
  } else {
    const v = clamp((k-.46)/.44,0,1), bend = v*v*(3-2*v);
    o.dark = clamp((k-.19)/.34,0,1);
    if (k > .34 && !b.ate) { b.ate = true; sfx.swallow(); }
    if (k > .55 && !o.round) {
      o.round = o.globe = true; o.noon = 0;
      carry(OTHER.far); buildLand(); goRound();
      say(p.x, p.y - 62, 'It curls up the world!', '#ff9ec4');
    }
    b.x = p.x + (c.x + o.moved - c.moved - p.x)*(1-rise) + b.wind*rise*(24+65*bend);
    b.y = c.y + (128-c.y)*rise + 87*bend;
    o.curl = clamp((k-.55)/.4,0,1);
  }
  b.vx = b.vy = b.v = 0;
  if (b.t <= 0) { b.mode = 'idle'; b.t = 0.6; b.shut = 0; }
}
const spitAt = (n, fan, v, kind) => { const b = boss, a = Math.atan2(p.y - 20 - b.y, p.x - b.x); for (let i = 0; i < n; i++) { const w = a + (i - (n - 1) / 2) * fan; shots.push({x: b.x + Math.cos(w) * 24, y: b.y + Math.sin(w) * 24, vx: Math.cos(w) * v, vy: Math.sin(w) * v, a: w, sting: true, star: true, own: true, strong: true, sun: kind, wall: 0}); } tone(700, 300, 0.14, 'triangle', 0.05); };
const bites = (r = 30) => { const b = boss; if (p.dodge > 0 || Math.hypot(p.x - b.x, p.y - 18 - b.y) > r) return; if (p.catching > 0 && b.mode === 'low') { p.catching = 0; sfx.caught(); hit(0.09, 3); say(p.x, p.y - 50, 'Parry!', '#ffd766'); p.safe = Math.max(p.safe, 0.5); } else hurtPlayer(b.x); };
const calls = dt => { const b = boss, T = TUNE.boss; if ((b.call -= dt) > 0) return; b.call = T.calls[b.phase - 1] + 2; if (mobs.filter(m => Math.abs(m.x - p.x) < 900).length < 1) { spawnMob(pick(['pup', 'midge']), p.x + pick([-300, 300]), {raid: true, awake: true}); const m = mobs.at(-1); burst(m.x, middle(m), ['#fff', '#ffcb71'], 14, 110); } };
/* ---------- form 2: the Sun Lion ---------- */
// Too hot to hurt: arrows burn up and come back. After every two attacks it is out of fire: it drops to the road in front of her, panting, its heart open. Two arrows a time.
function goCold() { const b = boss, d = Math.sign(b.x - p.x) || 1, x = inland(p.x + d * 135), side = Math.abs(x - p.x) < 100 ? -d : d; b.mode = 'cold'; b.t = FORM.cold; b.taken = 0; b.shut = 0; b.jaw = 0; b.dirX = -side; sfx.cool(); shots = shots.filter(s => s.ally); rocks = []; flames = []; for (const a of arrows) if (['stuck', 'orbit', 'loose'].includes(a.mode)) comeBack(a); /* every arrow is back in time for the opening */ setWay([[inland(p.x + side * 330), 170, 640], [inland(p.x + side * 240), 262, 600], [inland(p.x + side * 145), 270, 480]]); say(b.x, b.y - 60, 'Out of fire! Shoot its heart!', '#ffcb71'); }
const heartOf = b => b.heart || b; // where the picture shows the open chest, if it says so
function arrowMeetsWyrm(a) {
  const b = boss, cold = b.mode === 'cold' && b.shut <= 0, h = heartOf(b); if (a.age < 0.02 || Math.abs(a.x - b.x) > 460) return false;
  if (cold && Math.hypot(a.x - h.x, a.y - h.y) < FORM.heart) { hitCore(a); a.gone = true; return true; }
  const t = b.track; let on = Math.hypot(a.x - b.x, a.y - b.y) < 24; for (let i = 6; !on && i < Math.min(80, t.length); i += 5) on = Math.hypot(a.x - t[i].x, a.y - t[i].y) < 11; if (!on || b.mode === 'cold') return false; // cold: the body lets it through to the heart
  burst(a.x, a.y, ['#ffb03d', '#ff7a3d', '#fff3c0'], 8, 90); sfx.block(); if (a.ghost) a.gone = true; else comeBack(a); return true;
}
function stepWyrm(dt) {
  const T = TUNE.boss, b = boss; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.t -= dt; b.sweep += dt; b.jaw = Math.max(0, b.jaw - dt); trail(); if (b.mode === 'change') return stepChange(dt);
  b.away = Math.abs(p.x - COMET.mid) > 780 ? b.away + dt : 0; if (b.away > T.losesYou) { say(p.x, p.y - 60, 'The Long Comet lost sight of you'); return calmBoss(); }
  if (b.mode !== 'cold') calls(dt); const there = flyOn(dt);
  if (b.mode === 'roar') { if (b.t <= 0) { b.mode = 'idle'; b.t = 0.3; } }
  else if (b.mode === 'cold') { if (there && b.dirX) b.face = b.dirX; if (b.t <= 0 || b.taken >= T.perPass && b.t < FORM.cold - 1.6) { sfx.ignite(); b.mode = 'roar'; b.t = 1.2; b.shut = 0; b.taken = 0; p.safe = Math.max(p.safe, 0.7); const d = Math.sign(b.x - p.x) || 1; setWay([[inland(b.x + d * 60), 170, 260], [inland(b.x + d * 20), 92, 240]]); } }
  else if (b.mode === 'idle') {
    if (there) { const d = Math.sign(p.x - b.x) || 1; setWay([[inland(b.x + d * 110), 96 + Math.random() * 30, 130], [inland(b.x + d * 20), 84, 100]]); }
    if (b.t <= 0) { b.turn++; if (b.turn % 3 === 2) goCold(); else { const k = Math.random(), d = Math.sign(p.x - b.x) || 1; if (k < 0.36) { b.mode = 'starWarn'; b.t = T.starWarn; b.thrown = 0; b.jaw = T.starWarn + 0.9; setWay([[inland(p.x - d * 190), 150, 320], [inland(p.x - d * 180), 158, 40]]); } else if (k < 0.68) { b.mode = 'fallWarn'; b.t = T.fallWarn; setWay([[inland(p.x), 60, 340], [inland(p.x + b.face * 150), 84, 220]]); } else lowPass(); } } }
  else if (b.mode === 'starWarn') { if (b.t <= 0 && there) { spitAt(3, 0.24, 215, 1); b.t = 0.55; if (++b.thrown >= 2) { b.mode = 'idle'; b.t = T.gap[1] + 0.4; } } }
  else if (b.mode === 'fallWarn') { if (b.t <= 0) { for (let i = 0, n = 5; i < n; i++) { const goal = inland(p.x + (i - (n - 1) / 2) * 74), t = 1.2 + i * 0.07, y = 30; rocks.push({fire: true, x: goal - b.face * 40, y, goal, vx: b.face * 40 / t, vy: (300 - y - 0.5 * T.rockGravity * t * t) / t}); } b.mode = 'idle'; b.t = T.gap[1] + 1; } }
  else if (b.mode === 'lowWarn') { if (b.t <= 0 && there) { b.mode = 'low'; slam(); const d = b.dirX, v = T.low[1]; setWay([[inland(b.x + d * 90), 284, v], [inland(b.x + d * 480), 284, v], [inland(b.x + d * 600), 200, v * 0.8], [inland(b.x + d * 590), 100, 240]]); sfx.swish(); } }
  else if (b.mode === 'low') { if (there) { b.mode = 'idle'; b.t = T.gap[1]; } }
  if (b.mode === 'low') { bites(); for (const u of targets()) if (Math.hypot(u.x - b.x, u.y - 18 - b.y) < 28) hurtUnit(u); }
}
/* ---------- form 3: the Eclipse, on a planet of 810 pixels ---------- */
// It hangs before you and stares: shoot the other way, the arrow flies round the world and meets the back of its neck. Or shoot into its mouth while it breathes in.
const nearRound = x => { const G = OTHER.girth; return x - Math.round((x - p.x) / G) * G; };
// To the planet and back: the whole fight moves along the road, unseen, while the world is folded flat. Everything within sight of her comes along, except her soldiers: up there it is a duel, and nobody stands before her (Arnaud, 2026-12-26: "make it more readable"). They wait at the last wall.
function carry(by) {
  const o = other, b = boss, was = p.x, takes = q => Math.abs(q.x - was) < 900 && !(q.lift > 9); o.far += by; o.moved += by; each(() => { p.x += by; cam += by; }); b.x += by; for (const t of [...b.track, ...b.way || []]) t.x += by; if (b.home) b.home += by;
  for (const l of [mobs, units, folk, arrows, shots, rocks, waves, coins, bags, flames, embers, bits]) for (const q of l) if (by > 0 ? takes(q) && l !== units && l !== folk : q.x > 1e4) { q.x += by; if (q.goal !== undefined && isFinite(q.goal)) q.goal += by; if (q.from !== undefined && isFinite(q.from)) q.from += by; }
  if (gate) { gate.x += by; gate.foot += by; for (const s of gate.steps) s.x += by; }
  if (mate) mate.x += by; // Nerys waits beside the way out: without this they stayed behind on the planet, and nobody could save them
}
function comeHome() { // back to the same place of the round road, at that turn of it where the way out has room
  if (!other.far) return; const G = OTHER.girth, at = (gate?.x ?? p.x) - OTHER.far, turns = Math.ceil((5100 - at) / G); carry(-OTHER.far + turns * G); other.far = 0; buildLand();
}
function goRound() { // everything stays on the turn nearest to her, and she on the same stretch of road
  const G = OTHER.girth, b = boss, from = OTHER.from + other.far, lap = p.x < from ? G : p.x >= from + G ? -G : 0;
  if (lap) { other.moved += lap; p.x += lap; cam += lap; for (const l of [mobs, units, folk, arrows, shots, rocks, waves, coins, bags, flames, embers, bits]) for (const o of l) if (Math.abs(o.x - p.x + lap) < 1300) { o.x += lap; if (o.goal !== undefined && isFinite(o.goal)) o.goal += lap; if (o.from !== undefined && isFinite(o.from)) o.from += lap; } b.x += lap; for (const t of b.track) t.x += lap; for (const t of b.way || []) t.x += lap; }
  for (const l of [mobs, arrows, shots, rocks, coins, bags, flames, units, folk]) for (const o of l) if (o.mode !== 'orbit' && Math.abs(o.x - p.x) < 1300) { const x = nearRound(o.x); if (x !== o.x) { if (o.goal !== undefined && isFinite(o.goal)) o.goal += x - o.x; o.x = x; } }
  const s = nearRound(b.x) - b.x; if (s) { b.x += s; for (const t of b.track) t.x += s; for (const t of b.way || []) t.x += s; }
}
function flyRound(a, dt) { // the ground falls away under an arrow as fast as the arrow falls: it circles the planet
  if (a.ghost && a.age > 1.2) { a.gone = true; return true; } a.lap = (a.lap || 0) + Math.abs(a.vx) * dt; if (Math.abs(a.vy) < Math.abs(a.vx) * 0.2) a.vy = toward(a.vy, 0, 500 * dt); else a.vy += (a.age > 0.3 ? 420 : 0) * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.a = Math.atan2(a.vy, a.vx);
  for (const g of rings) if (g.boss && Math.abs(a.x - g.x) < 6 && Math.abs(a.y - ringY(g)) < ringR(g)) g.flash = 0.7;
  if (a.age > 0.5 && Math.abs(a.x - p.x) < 14 && Math.abs(a.y - p.y + 20) < 34) { a.gone = true; if (!a.ghost) p.arrows++; sfx.pick(); burst(a.x, a.y, ['#e1faff', '#ffd766'], 6, 70); return true; } // once round the world, back in her hand
  if (a.age > 4) comeBack(a); return true;
}
function arrowMeetsEclipse(a) {
  const b = boss, d = Math.hypot(a.x - b.x, (a.y - b.y) * (a.y > b.y ? 0.6 : 1)); if (a.age < 0.02 || b.mode === 'change' || d > 60) return false; const behind = a.vx * b.face > 0;
  if (b.mode === 'stare' && b.shut <= 0 && behind && d < FORM.nape) { hitCore(a); a.gone = true; return true; }
  if (b.mode === 'inhale' && b.shut <= 0 && !behind && d < FORM.jaw) { hitCore(a); a.gone = true; return true; }
  if (d > 24) return false; if (['stare', 'inhale'].includes(b.mode) && b.taken > 0) { comeBack(a); return true; } // too soon after the first one: it isn't lost
  sfx.block(); burst(a.x, a.y, ['#ff9ec4', '#fff'], 6, 90); if (a.ghost) a.gone = true; else comeBack(a); if (b.mode === 'stare' && !behind && !other.told.nape) { other.told.nape = true; say(p.x, p.y - 62, 'Shoot the other way, round the world!', '#ffd766'); } return true;
}
function stepEclipse(dt) {
  const T = TUNE.boss, b = boss, G = OTHER.girth; b.flash = Math.max(0, b.flash - dt); b.shut = Math.max(0, b.shut - dt); b.t -= dt; b.sweep += dt; b.jaw = Math.max(0, b.jaw - dt); trail(); b.wind ||= -b.face || 1; if (b.mode === 'change') return stepChange(dt);
  calls(dt); const side = b.wind; // it always comes from the side its body lies on (view/eclipse.js), so the body hangs away from her and never over her head
  const drift = (x, y, v, k = 5) => { let dx = x - b.x; dx -= Math.round(dx / G) * G; /* the short way round */ const dy = y - b.y; b.vx = toward(b.vx, clamp(dx * k, -v, v), 1500 * dt); b.vy = toward(b.vy, clamp(dy * k, -v, v), 1500 * dt); b.x += b.vx * dt; b.y += b.vy * dt; b.v = Math.hypot(b.vx, b.vy); return Math.hypot(dx, dy); };
  if (b.mode === 'idle') { if (b.t > 0.9) drift(b.x + b.face * 90, 120, 200); else drift(p.x + side * 230, 200, 420); if (b.t <= 0) { b.mode = 'stare'; b.t = FORM.stare - b.hits * 0.12; b.taken = 0; b.shut = 0; b.side = side; if (!other.told.stare) { other.told.stare = true; b.t += 1.2; say(p.x, p.y - 62, 'Shoot the other way, round the world!', '#ffd766'); } } }
  else if (b.mode === 'stare') { drift(p.x + b.side * 132, 250, 420); b.face = -Math.sign(b.x - p.x) || b.face; if (b.taken >= T.perPass) b.t = Math.min(b.t, 0.5); if (b.t <= 0) { b.turn++; b.taken = 0; b.shut = 0; const k = b.turn % 3; if (k === 1) { b.mode = 'lowWarn'; b.t = FORM.rear + FORM.duck; b.dirX = -b.side; if (!other.told.rush) { other.told.rush = true; say(p.x, p.y - 62, 'Jump over it!', '#ffd766'); } } else if (k === 2) { b.mode = 'inhale'; b.t = FORM.breath; b.jaw = FORM.breath; b.long = b.t; b.shut = 0.35; sfx.inhale(); } else { b.mode = 'starWarn'; b.t = 0.8; b.jaw = 1.6; b.thrown = 0; } } }
  else if (b.mode === 'lowWarn') { if (b.t > FORM.duck) drift(p.x + b.side * 112, 176, 420, 7); else drift(p.x + b.side * 170, 292, 480, 8); b.face = b.dirX; if (b.t <= 0) { b.mode = 'low'; slam(); b.lap = 0; sfx.swish(); } } // it rears up high, ducks down to the road, and then it comes (Arnaud, 2026-12-26: "it's really hard to dodge dragon? Am I supposed to jump over it?")
  else if (b.mode === 'low') { b.vx = toward(b.vx, b.dirX * (FORM.chase + b.hits * 8), 1400 * dt); b.vy = clamp((294 - b.y) * 6, -200, 200); b.x += b.vx * dt; b.y += b.vy * dt; b.v = Math.abs(b.vx); b.lap += Math.abs(b.vx) * dt; if (b.lap > OTHER.girth * 0.8) { b.mode = 'idle'; b.t = 1; } } // once under her and away round the world
  else if (b.mode === 'inhale') { drift(p.x + b.side * clamp(60 + b.t * 60, 70, 190), 270, 160); b.face = -Math.sign(b.x - p.x) || b.face; const pull = 95; if (p.dodge <= 0) p.x += Math.sign(b.x - p.x) * pull * dt; if (b.taken >= T.perPass || b.t <= 0) { if (b.taken < T.perPass) spitAt(3, 0.34, 260, 2); b.mode = 'idle'; b.t = 1; b.jaw = 0; } }
  else if (b.mode === 'starWarn') { drift(p.x + b.side * 160, 200, 260); b.face = -Math.sign(b.x - p.x) || b.face; if (b.t <= 0) { for (const v of [250, -250]) shots.push({x: b.x + Math.sign(v) * 24, y: b.thrown % 2 ? 262 : 296, vx: v, vy: 0, a: v > 0 ? 0 : Math.PI, sting: true, star: true, own: true, strong: true, sun: 2, wall: 0}); tone(700, 300, 0.14, 'triangle', 0.05); b.t = 0.75; if (++b.thrown >= 3) { b.mode = 'idle'; b.t = 1.3; } } } // black stars that circle the planet both ways
  if (b.mode === 'inhale') bites(22); else if (b.mode === 'low' && p.y > b.y - 10) bites(28); // a small jump clears it
}

/* ---------- its sleep, the end, and what the simple phone controls ask ---------- */
sleepUntilEye();
Object.assign(LEVEL, {
  traitor: 'I opened the door to them. I was afraid.', // the twelfth musician (core/rules/band.js)
  ending: dt => { now += dt; ending += dt; if (ending > 6) { state = 'won'; (!team && window.paradise || won)(); } }, // up the last stairs, and the party begins (view/party.js)
  // She shoots along the road into the amber ring, at its open heart, and round the world.
  aim: ({angleTo}) => {
    const b = boss, g = b.ring, to = (x, y) => angleTo({x, y}, 0); if (b.shut > 0) return null;
    if (b.phase === 1) return ['come', 'cross'].includes(b.mode) && g && p.ground && p.y > 288 && g.on.length < RING.most && Math.abs(g.x - p.x) > 40 && Math.abs(g.x - p.x) < 210 ? (g.x > p.x ? 0 : Math.PI) : null;
    if (b.phase === 2) { const h = heartOf(b); return b.mode === 'cold' && Math.abs(h.x - p.x) < 260 ? to(h.x, h.y) : null; }
    return b.mode === 'stare' && p.y > 270 ? (b.x > p.x ? Math.PI : 0) : b.mode === 'inhale' ? to(b.x, b.y) : null;
  },
  aims: 'At the Long Comet she shoots into the amber ring, then at its open heart, then round the world', warns: ['tell', 'starWarn', 'lowWarn', 'fallWarn'],
});
