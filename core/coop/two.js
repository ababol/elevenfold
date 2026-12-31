// Two players in one world, for every level. Loaded always, asleep until two.start(): alone, nothing here runs and no rule is changed.
//
// How it works. Both computers run ALL the rules, with the same random numbers and the same keys at the same moments, so both have the same world and only keys travel between them (play.js).
// The rules speak of one player, p. Everything that belongs to a player (KEPT) is swapped together with p by be(i). While two play, the functions below take the place of the core's own ones:
// - what a player does (moving, paying, aiming, travelling, the camera) runs once for each of the two;
// - a monster deals with whoever is closest to it, the army follows whoever is furthest out;
// - the boss, what it throws, what the level itself does (LEVEL.step) and enemy shots run twice: once with no time passing for the other player, once for real for the one it is after. So each can be hit, step on it and strike it, and no level needs its own code for two.
// - nothing outside the rules (sparks, sounds, a buzz, a panel) happens directly: it is collected in `told`, because a moment may be played a second time (state.js).
//
// What a rule of a level has to keep in mind: docs/how-it-works.md, "Two players".
const two = (() => {
  const HELP = {time: 2.2, reach: 36, high: 46, hearts: 2}, NIGHT_MORE = 1.35; // seconds to lift a friend, how close you stand, with how many hearts they get up; how many more monsters come at night for two
  const KEYS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyE', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  const real = {}, kits = [null, null], duo = {eye: 0, lead: 0, tick: 0, dice: 1, easy: false}; // kits: what belongs to each player while the other one has the turn. duo: small things both share
  let on = false, cur = 0, world = false, playing = false, turn = false, passing = false, local = 0, told = [], ear = null, wall = null; // cur: whose turn. world: nobody's own turn, trip, guide and hold stay hidden. turn: a player acts now. local: who sits at this computer
  const other = i => 1 - i, there = b => !b.p.down && !b.trip; // someone who can be seen, hit and followed

  /* ---------- whose turn it is ---------- */
  function stow() {
    const b = kits[cur]; b.p = p; b.K = K; b.pay = pay; b.short = short; b.tapped = tapped; b.chosen = chosen; b.cam = cam; b.gear = run.gear; b.more = run.more; b.coins = run.coins; b.bought = run.bought; b.wares = wares; b.held = [...held]; if (!world) { b.trip = trip; b.guide = guide; b.hold = hold; }
    for (const k of alone()) b.boss[k] = boss[k];
  }
  function load(i) {
    const b = kits[cur = i]; p = b.p; K = b.K; pay = b.pay; short = b.short; tapped = b.tapped; chosen = b.chosen; cam = b.cam; run.gear = b.gear; run.more = b.more; run.coins = b.coins; run.bought = b.bought; wares = b.wares; ear = null; held.clear(); for (const k of b.held) held.add(k); trip = world ? null : b.trip; guide = world ? null : b.guide; hold = world ? null : b.hold;
    for (const k in b.boss) boss[k] = b.boss[k];
  }
  const alone = () => LEVEL.each || ['onTop']; // what the boss counts for each player on their own
  function be(i) { if (i !== cur) { stow(); load(i); } }
  function as(i, fn, asPlayer = true) { // one player acts: with their own trip, look at the town and held key
    const was = cur, w = world, t = turn; stow(); world = !asPlayer; turn = asPlayer; load(i); try { return fn(); } finally { stow(); world = w; turn = t; load(was); }
  }
  const team_ = {
    heroes() { const l = kits.filter(there).map(b => b.p); return l.length ? l : [p]; },
    each(fn) { let r; for (const i of [0, 1]) if (there(kits[i])) r = as(i, fn, false); return r; },
    own(a) { if (a) { if (wall === null) wall = cur; be(a.of ?? 0); } else if (wall !== null) { be(wall); wall = null; } },
    near(x) { const yes = kits.some(b => Math.abs(b.p.x - x) < 380); ear = yes ? x : null; return yes; },
  };
  // The closest one who stands. was: whom it has now, who stays the one until the other is clearly closer.
  function closest(x, y = GROUND_Y, was = -1, keep = 0) { let best = -1, d = 1e9; for (const i of [0, 1]) { const b = kits[i]; if (!there(b)) continue; const n = Math.hypot(b.p.x - x, (b.p.y - y) * 0.5) - (i === was ? keep : 0); if (n < d) { d = n; best = i; } } return best < 0 ? duo.lead : best; }
  function lead() { const [a, b] = kits, l = kits[duo.lead], o = kits[other(duo.lead)]; if (!there(l) && there(o) || there(o) && o.p.x > l.p.x + 80) duo.lead = other(duo.lead); return duo.lead; }

  /* ---------- random numbers and sums that are the same in every browser ---------- */
  const PI2 = Math.PI * 2, HALF = Math.PI / 2, native = {};
  const dice = () => { let t = duo.dice = duo.dice + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const kern = x => { const z = x * x; return x * (1 + z * (-1 / 6 + z * (1 / 120 + z * (-1 / 5040 + z * (1 / 362880 + z * (-1 / 39916800 + z * (1 / 6227020800 - z / 1307674368000))))))); }; // sine up to a quarter turn
  const sin = v => { let x = v - Math.floor(v / PI2 + 0.5) * PI2; if (x > HALF) x = Math.PI - x; else if (x < -HALF) x = -Math.PI - x; return kern(x); };
  const atan = v => { let a = Math.abs(v), add = 0, flip = false; if (a > 1) { a = 1 / a; flip = true; } if (a > 0.4142135623730951) { a = (a - 1) / (a + 1); add = Math.PI / 4; } if (Math.abs(a) > 0.19891236737965800) { const s = Math.sign(a); a = (Math.abs(a) - 0.19891236737965800) / (1 + Math.abs(a) * 0.19891236737965800); add += s * Math.PI / 16; a *= s; }
    const z = a * a; let r = 0; for (let n = 19; n > 0; n -= 2) r = 1 / n - z * r; r = add + a * r; if (flip) r = HALF - r; return v < 0 ? -r : r; };
  const exp = x => { if (x > 709) return Infinity; if (x < -745) return 0; if (x !== x) return x; const k = Math.floor(x / 0.6931471805599453 + 0.5), r = x - k * 0.6931471805599453; let s = 1; for (let n = 16; n > 0; n--) s = 1 + r * s / n; return s * 2 ** k; };
  const SUMS = {
    sin, cos: x => sin(x + HALF), tan: x => sin(x) / sin(x + HALF), exp, hypot: (...l) => { let s = 0; for (const v of l) s += v * v; return Math.sqrt(s); }, atan,
    atan2: (y, x) => x > 0 ? atan(y / x) : x < 0 ? atan(y / x) + (y < 0 || Object.is(y, -0) ? -Math.PI : Math.PI) : y > 0 ? HALF : y < 0 ? -HALF : Object.is(x, -0) ? (Object.is(y, -0) ? -Math.PI : Math.PI) : y,
    random: () => playing ? dice() : native.random(),
  };

  /* ---------- the core's functions while two play ---------- */
  const twice = fn => dt => { // first the other one, with no time passing; then the one it is after
    const i = closest(boss.x, boss.y, duo.eye, 90), j = other(i), was = cur; duo.eye = i; if (state !== 'play') return;
    if (there(kits[j]) && j !== i) { passing = true; try { as(j, () => fn(0), false); } finally { passing = false; } } if (state !== 'play') return;
    const q = kits[j].p, o = q.on, ref = o && ['x', 'y'].every(k => k in o) ? Object.values(o).find(v => v && typeof v === 'object' && 'x' in v && 'y' in v) || (o.boss ? boss : o) : null, x = ref?.x, y = ref?.y;
    be(i); fn(dt); if (ref && q.on === o && (ref === boss || !ref.gone)) { q.x += ref.x - x; q.y += ref.y - y; } be(was);
  };
  const OWN = {
    stepPlayer(dt) { for (const i of [0, 1]) as(i, () => { if (trip) return; if (p.down) lie(dt); else real.stepPlayer(dt); if (guide) p.vx = 0; }); if (duo.leash) leash(); },
    stepPay(dt) { for (const i of [0, 1]) as(i, () => real.stepPay(dt)); },
    stepCamera(dt) { for (const i of [0, 1]) as(i, () => { if (!trip) real.stepCamera(dt); }); },
    stepArmy() { be(lead()); real.stepArmy(); },
    stepMob(m, dt) { const i = m.eye = ['warn', 'act', 'aim', 'special'].includes(m.mode) && m.eye !== undefined && there(kits[m.eye]) ? m.eye : closest(m.x, m.y, m.eye, 30), was = cur; be(i); real.stepMob(m, dt); be(was); },
    // Everyone has their own purse, their own gear and their own goods at the merchant's (Arnaud, 2026-12-26: "Coins and object should not be shared"). of: a coin on its way to somebody, or a piece of gear that was found for them.
    stepCarried(dt) { for (const i of duo.tick % 2 ? [0, 1] : [1, 0]) if (there(kits[i])) as(i, () => owned(() => real.stepCarried(i === duo.lead ? dt : 0)), false); }, // who meets a farmer gets the coins; side by side, now one, now the other
    giveBack() { owned(real.giveBack); },
    rollLoot(...a) { find(() => real.rollLoot(...a)); }, chestLoot(c) { find(() => real.chestLoot(c)); },
    newWares() { for (const i of [0, 1]) as(i, real.newWares, false); },
    stepLoose(dt) { // a coin that lies there is for whoever is closest
      const parts = [[], []], was = cur; for (const c of coins) parts[c.of ?? closest(c.x, c.y)].push(c); let all = [], loot;
      for (const i of [0, 1]) { be(i); coins = parts[i]; if (i) bags = []; real.stepLoose(dt); if (!i) loot = bags; all = all.concat(coins); } coins = all; bags = loot; be(was);
    },
    stepArrows(dt) { // everyone's own arrows (own(a) in the rules), and shots at both
      const was = cur, i = lead(), j = other(i); wall = null; if (there(kits[j])) { const l = arrows; arrows = []; as(j, () => real.stepArrows(0), false); const more = arrows; arrows = l.concat(more); } if (state !== 'play') return; be(i); real.stepArrows(dt); be(was);
    },
    stepBoss: null, stepHazards: null,
    shoot(d) { const n = arrows.length; real.shoot(d); for (const a of arrows.slice(n)) a.of = p.who; },
    use() { if (friendDown()) { if (pay) giveBack(); return; } real.use(); },
    hurtPlayer(from, by) { if (p.down || p.inTrip) return false; return real.hurtPlayer(from, by); },
    lose(title) { if (p.hp > 0 || town.hall.hp <= 0) return real.lose(title); fallDown(); stow(); if (kits.every(b => b.p.down)) real.lose('You are both down'); },
    startTrip(a, b) { real.startTrip(a, b); p.inTrip = true; },
    stepTrip(dt) { real.stepTrip(dt); if (!trip) p.inTrip = false; },
    dawn() { real.dawn(); stow(); for (const i of [0, 1]) if (kits[i].p.down) as(i, () => getUp(1)); },
    startNight() { const m = NIGHT.first, n = NIGHT.more; NIGHT.first = m * NIGHT_MORE; NIGHT.more = n * NIGHT_MORE; try { real.startNight(); } finally { NIGHT.first = m; NIGHT.more = n; } },
    equipChanged() { const f = globalThis.dressHero; globalThis.dressHero = l => { kits[cur].look = l; }; try { real.equipChanged(); } finally { globalThis.dressHero = f; } }, // the picture dresses both by itself (view/friend.js)
    burst(...a) { spark('burst', a[0], () => real.burst(...a)); }, shatter(...a) { spark('shatter', a[0], () => real.shatter(...a)); },
  };
  /** coins that fn throws belong to the one whose turn it is */
  function owned(fn) { const n = coins.length; fn(); for (const c of coins.slice(n)) c.of = cur; }
  /** gear that is found: a piece for each, chosen by what they wear. On one screen a piece is for whoever takes it. What somebody takes off lies there for both */
  function find(fn) { if (duo.leash) return fn(); for (const i of [0, 1]) as(i, () => { const theirs = bags.filter(b => b.of === 1 - i); bags = bags.filter(b => b.of !== 1 - i); const had = new Set(bags); fn(); for (const b of bags) if (!had.has(b)) b.of = i; bags = theirs.concat(bags); }, false); }
  /** sparks only for the eye: they take no random number from the rules */
  function spark(kind, x, fn) { const q = p, was = playing, l = bits; playing = false; p = kits[local].p; bits = []; try { fn(); } finally { p = q; playing = was; const got = bits; bits = l; if (got.length) told.push({k: kind + got.length, x, run: () => { bits.push(...got); }}); } }
  const LOCAL = new Set(['hurt', 'parry', 'core']);
  function tellSound(k, f, a) { const x = ear ?? p.x, mineOnly = turn && cur !== local; ear = null; const d = Math.abs(x - kits[local].p.x); if ((mineOnly || x !== p.x) && d > 420) return; told.push({k: 's ' + k, x, run: () => f(...a)}); }

  /* ---------- down, and up again ---------- */
  // At no hearts you fall and stay where you are; nobody hurts you there. The friend stands beside you and holds E. Who still lies there in the morning gets up with one heart. It is over when both are down, or when the town falls.
  const friendDown = () => { const o = kits[other(cur)].p; return !p.down && o.down && Math.abs(o.x - p.x) < HELP.reach && Math.abs(o.y - p.y) < HELP.high; };
  function fallDown() { if (pay) giveBack(); hold = guide = null; Object.assign(p, {down: true, hp: 0, help: 0, aim: null, catching: 0, missed: 0, dodge: 0, thrown: 0, pose: 0, buffer: 0, on: null}); say(p.x, p.y - 50, 'Down!', '#ffb0a0'); }
  function lie(dt) { p.hurt = Math.max(0, p.hurt - dt); p.vx = toward(p.vx, 0, 500 * dt); p.vy = Math.min(TUNE.maxFall, p.vy + TUNE.gravity * dt); fall(p, dt, 5); }
  function getUp(hearts) { Object.assign(p, {down: false, help: 0, hp: Math.min(hearts, K.maxHp), hurt: 0.66, safe: 1.6}); p.arrows = Math.max(p.arrows, 2); sfx.dawn(); burst(p.x, p.y - 20, ['#fff6d0', '#ffd766', '#9cf5b8'], 24, 110); say(p.x, p.y - 52, 'Back up!', '#ffd766'); }
  function help(dt) { stow(); for (const i of [0, 1]) { const q = kits[i].p; if (!q.down) continue; const near_ = as(other(i), () => friendDown() && held.has('KeyE') && p.hurt < 0.6, false); q.help = clamp(q.help + (near_ ? dt / HELP.time : -dt / 3), 0, 1); if (q.help >= 1) as(i, () => getUp(HELP.hearts)); } }
  function leash() { stow(); const [a, b] = kits.map(b => b.p), far = Math.abs(a.x - b.x) - duo.leash; if (far <= 0 || kits.some(b => b.trip)) return; const s = Math.sign(a.x - b.x); for (const [q, d] of [[a, s], [b, -s]]) if (q.vx * d > 0) { q.x -= d * far; q.vx = 0; return; } } // at one computer both share one picture

  /* ---------- keys: '+KeyA' pressed and held, '-KeyA' let go, '!KeyE' pressed only; the rest comes from a controller or a finger (controls.js) ---------- */
  function act(e) {
    const c = e[0]; if (c === '-') return void held.delete(e.slice(1)); if (c === '=') { LEVEL.skip?.(); return; } if (state !== 'play') { if (c === '+') held.add(e.slice(1)); return; }
    if (c === '+' || c === '!') { const k = e.slice(1); if (!p.down) real.press(k); if (c === '+' && !trip) held.add(k); return; }
    if (p.down || trip) return; if (c === 't') p.tapKey = ''; else if (c === 'd') { if (p.ground && p.on && !p.on.solid) p.drop = 0.18; }
    else if (c === 's') { const [, x, y, f] = e.split(' ').map(Number); if (!guide) { OWN.shoot({x, y}); p.face = f; } }
  }
  /** one tick of the world. keys: what each player did in it, [[...], [...]] */
  function tick(dt, keys) {
    playing = true; told = []; ear = null; world = true; const shown = bits; bits = []; load(cur); const base = real.step; let extra = [];
    try {
      duo.tick++; for (const i of [0, 1]) if (keys[i]?.length) as(i, () => keys[i].forEach(act)); stow();
      if (state === 'play' && !(freeze > 0)) for (const i of [0, 1]) as(i, () => { if (trip) stepTrip(dt); else if (guide) stepGuide(dt); else if (hold) stepHold(dt); if (duo.tick % 8 === i * 4 && state === 'play' && !trip && !p.down) spot(); });
      if (duo.easy) globalThis.easeFoes?.(true); be(lead()); base(dt); if (state === 'play' && !(freeze > 0)) help(dt);
      for (const u of units) u.seed ??= Math.abs(u.x * 0.6180339887) % 1; // where the picture puts them: the same after a moment is played twice
    } finally { extra = bits; bits = shown; stow(); world = false; playing = false; load(local); }
    for (const b of extra) told.push({k: 'say ' + b.text, x: b.x, run: () => { bits.push(b); }}); return told;
  }

  /* ---------- on and off ---------- */
  let was = null, gone = null; const set = (name, f) => new Function('f', `${name} = f`)(f);
  const sameSums = () => { for (const k in SUMS) { native[k] ||= Math[k]; Math[k] = SUMS[k]; } };
  function install() {
    for (const k of ['step', 'press', ...Object.keys(OWN)]) real[k] = new Function(`return ${k}`)(); OWN.stepBoss = twice(real.stepBoss); OWN.stepHazards = twice(real.stepHazards); for (const k in OWN) set(k, OWN[k]);
    const w = was = {sfx: {...sfx}, step: LEVEL.step}; for (const k of ['feel', 'won', 'panel', 'tone', 'throughPortal']) w[k] = globalThis[k]; if (w.step) LEVEL.step = twice(w.step);
    for (const k in sfx) { const f = sfx[k]; sfx[k] = (...a) => playing ? tellSound(k, f, a) : f(...a); } if (w.tone) globalThis.tone = (...a) => playing ? tellSound('tone' + a[0], w.tone, a) : w.tone(...a);
    globalThis.feel = k => { if (!playing) return w.feel?.(k); const who = cur; if (duo.leash && LOCAL.has(k)) return void told.push({k: 'f ' + k, x: p.x, run: () => w.feel?.(k, false, who)}); /* one computer, two controllers: only theirs shakes */ if (!LOCAL.has(k) || cur === local) told.push({k: 'f ' + k, x: p.x, run: () => w.feel?.(k)}); };
    for (const k of ['won', 'panel', 'throughPortal']) globalThis[k] = (...a) => { if (!playing) return w[k]?.(...a); told.push({k, x: 0, late: k !== 'throughPortal', run: () => w[k]?.(...a)}); }; // late: only once nothing can change that moment any more
  }
  /** seed: the same number on both computers. me: 0 or 1, who sits here. jump: a scene of the developer menu. fingers: who plays with them. leash: both on one screen, so many pixels apart at most. clock: what `now` starts from. came: who came along from the level before (rules/march.js) */
  function start({seed, me = 0, jump = '', fingers = [false, false], leash: far = 0, clock: c = 0, came: with_ = null}) {
    stop(); two.fresh(); came = with_; sameSums(); Object.assign(duo, {eye: 0, lead: 0, tick: 0, dice: seed | 0, easy: fingers.some(f => f), leash: far}); local = me; cur = 0; world = false; now = c; playing = true;
    gone = null; globalThis.easeFoes?.(duo.easy); const f = globalThis.dressHero; globalThis.dressHero = undefined; try { if (jump) devJump(jump); else reset(); state = 'play'; } finally { globalThis.dressHero = f; playing = false; }
    kits[0] = {...kit(p, K), pay: null, short: -9, tapped: -9, chosen: null, held: [], trip: null, guide: null, hold: null}; kits[1] = kit({...p, x: p.x - 34, poseDir: [1, 0]}, {...K}); begin(fingers, came?.friend);
  }
  /** what belongs to a player who begins here, with gear like that of the one whose turn it is */
  const kit = (q, k) => ({p: q, K: k, pay: null, short: -9, tapped: -9, chosen: null, cam, gear: {...run.gear}, more: {...run.more}, coins: run.coins, bought: {...run.bought}, wares, held: [], trip: null, guide: null, hold: null, boss: {}, look: SLOTS.map(s => run.gear[s] ?? -1)});
  function begin(fingers, kit1 = null) { // kit1: what the second one brings from the floor below (march.js)
    kits.forEach((b, i) => Object.assign(b.p, {who: i, down: false, help: 0, inTrip: !!b.trip, touch: !!fingers[i]})); for (const a of arrows) a.of ??= 0; bits = []; install(); on = true; team = team_; load(0); if (kit1) as(1, () => { wears(kit1); equipChanged(); refreshed(); }, false);
    if (kits[1].wares === kits[0].wares) { playing = true; try { as(1, real.newWares, false); } finally { playing = false; } } load(local); // the merchant has other goods for the second one
  }
  /** a friend steps into the game that is being played here, beside its player. The city, the day and the fight stay as they are */
  function join({seed, fingers = [false, false], leash: far = 0}) {
    stop(); sameSums(); Object.assign(duo, {eye: 0, lead: 0, tick: 0, dice: seed | 0, easy: fingers.some(f => f), leash: far}); local = cur = 0; world = false; if (state !== 'ending') state = 'play';
    kits[0] = kit(p, K); stow(); const old = gone?.run === run ? gone.kit : null, K1 = old?.K || {...K}; gone = null; // who was here before gets their own things back
    const q = {...(old?.p || p), x: p.x - 12, y: p.y, vx: 0, vy: 0, on: null, ground: false, face: p.face, aim: null, hurt: 0, safe: 2, dodge: 0, dodgeWait: 0, catching: 0, missed: 0, thrown: 0, pose: 0, poseDir: [1, 0], buffer: 0, drop: 0, cooldown: 0, tapKey: '', hp: K1.maxHp, arrows: K1.quiver};
    kits[1] = old ? {...kit(q, K1), ...old, coins: old.coins + (old.pay?.coins.length || 0), p: q, pay: null, held: [], trip: null, guide: null, hold: null, chosen: null, cam, boss: {}} : {...kit(q, K1), coins: TUNE.startCoins, bought: {}}; for (const l of [coins, bags]) for (const o of l) delete o.of; for (const c of coins) if (c.mine) c.of = 0; begin(fingers, old ? null : came?.friend);
  }
  /** the friend is gone and i plays on alone: from here on p is just you, and what is the friend's is kept for when they come back */
  function part(i) { stow(); load(i); if (pay) { run.coins += pay.coins.length; pay = null; } const kept = kits[other(i)]; stop(); gone = {run, kit: kept}; for (const l of [coins, bags]) for (const o of l) delete o.of; for (const a of arrows) delete a.of; p.inTrip = false; if (p.down) Object.assign(p, {down: false, hp: 1, safe: 1.6}); }
  function stop() {
    if (!on) return; on = false; team = null; for (const k in OWN) set(k, real[k]); for (const k in native) Math[k] = native[k]; Object.assign(sfx, was.sfx); if (was.step) LEVEL.step = was.step; globalThis.easeFoes?.(false);
    for (const k of ['feel', 'won', 'panel', 'tone', 'throughPortal']) globalThis[k] = was[k]; held.clear(); trip = guide = hold = pay = null;
  }
  return {start, join, part, stop, tick, KEYS, HELP, kits, duo, sums: SUMS, get on() { return on; }, get playing() { return playing; }, get local() { return local; }, set local(i) { local = i; load(i); }, friendDown: () => on && friendDown(), fresh() {}, stow,
    /** outside a tick: puts back what the rules hold for the one who sits here. What the picture changed is forgotten */
    show(i = local) { load(i); },
    /** who is closer to a place: whose goods the merchant shows when both share a screen */
    nearer: x => duo.leash && Math.abs(kits[1].p.x - x) < Math.abs(kits[0].p.x - x) ? 1 : local};
})();
