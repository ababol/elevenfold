// One tick of the real rules that is the same in every browser: the sums and the dice of the game's own "two players" mode (coop/two.js). Used by the page and by tools/record.js, so a tape made there plays here.
const TAPE = (() => {
  const chance = Math.random; let inside = false, d = 1;
  const dice = () => { let t = d = d + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (const k of ['sin', 'cos', 'tan', 'exp', 'hypot', 'atan', 'atan2']) Math[k] = two.sums[k];
  Math.random = () => inside ? dice() : chance();
  const run = f => { inside = true; try { return f(); } finally { inside = false; } };
  // clock.calm: no red moon after the portal, and nobody on the road behind it. boss.calm, the end of the page: the giant is awake, breathes, scrapes and snorts now and then, and starts nothing
  const HOLD = 2.15, stays = b => { if (b.mode !== 'roar' || b.woke < HOLD) return; b.woke = HOLD; b.t = BARLEY_RISE - HOLD; b.idle = Math.min(1, (b.idle || 0) + STEP / 1.4); b.held = (b.held || 0) + STEP; b.paw = b.idle * barleyPulse(b.held % 7.5 - 4, .44, .77); b.snort = barleyPulse(b.held % 11 - 7.5, .14, .72); };
  // The Eye stands at the last wall, far from him: for his fight the picture shows him and her, not the whole way of the beam
  const seenBeam = beamView; beamView = () => { const B = seenBeam(); if (B && B.boss && B.from < p.x - 90) B.from = p.x - 90; return B; };
  // staged by the tape: the Eye turns to the sleeping giant without another coin
  // The night is staged too (tools/night.js), so that one sees it: a pack that takes some hits runs at the wall, and the knights stay before it instead of meeting everybody at the portal. foe: 'redmane:7' = kind and hits
  const staged = {wake() { orb.on = 'boss'; orbTurn('charge'); }, close() { clock.close = true; }, foe(kind, hp) { comesOut(kind, {wave: true}); mobs.at(-1).hp = +hp; }, arrows() { p.arrows = K.arrows || 5; }, dice(n) { d = d + n * 7919 | 0; }, alone() { clock.queue = []; }, dawn() { clock.close = false; dawn(); }};
  const knight = stepKnight, NEAR9 = 62; stepKnight = (u, dt, T) => { const near = clock.close && !window.PLAYING; if (near && u.hp < 3) u.hp = 3; knight(u, dt, near ? {...T, guard: NEAR9, tired: 0} : T); };
  TUNE.dusk = 24; // the game takes 8 seconds from the horn to the night: here the evening may be longer
  const red = callRedMoon; callRedMoon = r => { if (!clock.calm || window.PLAYING) red(r); };
  // ONE ROUND. Whoever fights him here beats him at the end of his first part: he folds up into the stairs and the lit gate (view/change.js, makeFall). None of this can happen on the tape: nobody shoots him there.
  const FALLS = 4, ours = () => window.PLAYING, one = transform, foot = barleyFoot, next = stepBoss, calm2 = () => matchMedia('(prefers-reduced-motion: reduce)').matches, meets = arrowMeetsBoss, holds = footholds;
  LEVEL.hits = LEVEL.hits.slice(0, 1); // his life bar is this one part
  transform = () => {
    if (!ours() || boss.phase !== 1) return one(); const b = boss; b.hits = 0; rocks = []; waves = []; flames = []; b.pinL = b.reins[0]?.x; b.pinR = b.reins[1]?.x; freeReins(); b.kneel = 0;
    b.mode = 'burst'; b.short = true; b.t = FALLS; b.crumble = .65; b.exitFoot = foot(); stage = {on: false, x: b.x, lift: 0, turn: 0, spin: 0, storm: 0, after: true}; for (const m of mobs) m.mode = 'flee'; each(() => { if (p.on?.boss) throwOff(); }); SCREAM.roar(); return true;
  };
  stepBoss = dt => { const b = boss; if (!b.short || b.mode !== 'burst') return next(dt); b.flash = Math.max(0, b.flash - dt); const was = FALLS - b.t; for (let i = 0; i < 6; i++) { const at = 1.06 + .34 * i; if (was < at && was + dt >= at) { burst(b.exitFoot + i * 48 + 23, 270 - i * 34, ['#fff7cc', '#e4b575', '#ffd766'], 14, 130); if (!calm2()) shake = 3; tone(92 + i * 14, 40, .16, 'triangle', .07); } } if ((b.t -= dt) <= 0) { b.phase = 3; bossFalls(); } };
  arrowMeetsBoss = a => boss.short && boss.mode === 'burst' ? false : meets(a); footholds = () => boss.short && boss.mode === 'burst' ? [] : holds();
  // The way out: the light takes both, then the page is told, once. The rules wait there: what comes next is the page's
  let through = false, calm = false; const GONE = .9;
  const way = () => { if (state !== 'ending') { through = false; return; } if (ending > GONE) { ending = GONE; if (!through) { through = true; window.throughPortal(); } } };
  const HUNT = TUNE.duty.hunters;
  // The portal breaks and takes its pack along (Arnaud, 31 December 2026: three left over at the road "bring no value"): the same shards run outward from it, and whoever they reach is gone
  const bursts = () => { const r = rifts[0], far = (r.fall || 0) * 1.7 * 420; mobs = mobs.filter(m => { const d = Math.abs(m.x - r.x); if (m.x > 2900 || d > 600) return false; if (d > far && r.fall < 1) return true; m.dead = true; shatter(m.x, middle(m), m.tough ? 44 : 30); return false; }); };
  // The moment after a win: he is stairs and gate, the cage stands open, the musician is free and plays, she listens, nobody attacks. AFTER keeps it alive with ticks
  const nobody = () => { mobs = []; shots = []; embers = []; waves = []; rocks = []; flames = []; clock.queue = []; clock.due = []; };
  function after({x = 34, free = 6} = {}) {
    held.clear(); pay = hold = guide = trip = null; state = 'play'; ending = 0; freeze = shake = 0; through = false; calm = true; nobody(); arrows = arrows.filter(a => !a.pins && a.mode !== 'fly'); if (p.down) p.down = false; p.hp = K.maxHp;
    const b = boss; if (!gate) { b.reins = [null, null]; b.kneel = 0; b.hits = 0; b.exitFoot = undefined; b.mode = 'idle'; b.phase = 3; b.short = true; bossFalls(); }
    b.crumble = 0; b.calm = false; gate.open = true; stage = {on: false, x: b.x, lift: 0, turn: 0, spin: 0, storm: 0, after: true}; coins = []; bags = []; bits = []; orb.on = null; orb.at = null; orb.mode = 'idle'; orb.t = 0;
    march = {day: clock.day + 1, rider: 0, knight: 0, kip: 0, through: 0}; for (const u of units) delete u.march; // the soldiers stay in town
    mate = {x: LEVEL.mateAt?.() ?? gate.foot - MATE.before, age: free + 4, free, stays: true, light: 1e-6}; // light: the picture takes the white of the gate off him again only when it is told a number
    Object.assign(p, {x: mate.x + x, y: GROUND_Y, vx: 0, vy: 0, ground: true, on: null, face: x > 0 ? -1 : 1, dodge: 0, flip: 0, aim: false, pose: 0, leave: 0, safe: 1}); cam = p.x - VIEW.w / 2;
  }
  return {
    after(o) { run(() => after(o)); }, get calm() { return calm; },
    get dice() { return d; }, set dice(v) { d = v | 0; }, run,
    /** a key of the player: '+KeyA' down, '-KeyA' up, '!KeyE' tapped once, '=KeyA' held without the tap (two quick taps are a roll) */
    act(e) { run(() => { const c = e.slice(1); if (e[0] === '*') { const [n, ...o] = c.split(':'); return staged[n](...o); } if (e[0] === '-') return held.delete(c); if (e[0] === '=') return held.add(c); held.delete(c); press(c); if (e[0] === '+') held.add(c); }); },
    tick() { if (calm) { nobody(); held.clear(); } const tale = clock.calm && !window.PLAYING && !nextRift(); TUNE.duty.hunters = tale ? 0 : HUNT; if (tale) for (const u of units) if (u.duty?.a) offDuty(u); /* with no monster left the knights would go hunting instead of along with her */ run(() => { step(STEP); way(); }); for (const r of rifts) if (!r.open && r.falls && r.fall < 1) r.fall = Math.min(1, r.fall + STEP / 1.7); else if (r.open && !r.falls) { r.falls = true; r.fall = 0; } if (window.PLAYING || calm) return; if (clock.calm && !nextRift()) { run(bursts); bags = bags.filter(b => Math.abs(b.x - rifts[0].x) > 200); /* nobody picks its loot up in the story */ } if (boss?.calm) stays(boss); },
    pack() { return {dice: d, world: world.pack(true)}; },
    unpack(k) { calm = through = false; run(() => world.unpack(k.world, null, true)); d = k.dice; bits = []; },
    save() { return {d, s: world.save(), bits: []}; },
    back(k) { calm = through = false; world.back(k.s); d = k.d; bits = []; },
  };
})();
