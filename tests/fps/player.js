// A player for the running game, in the page itself and with the real picture: on a phone, in the app, in a browser, or stepped by a test. Nobody is slid along: she runs, jumps twice, rolls, pays and holds E with the game's own controls, and the game does the rest: waves that shoot back, archers, knights, mounted knights, catapult, the Eye, all parts of the boss, the zeppelin.
// (Arnaud, 1 January 2027: "make sella fight and run around, with motion not just levitating, enemy fire", "eye fire etc", "army with mounted knight and zeppelin". The old test walked through an empty town of day 1 and said 60 pictures a second.)
//   Put this file into the page as a plain script, after the game has started. It needs no other file.
//   PLAYER.names                         the scenes of this floor, in order
//   PLAYER.begin('city')                 jumps there and plays from then on; it thinks in step(), by the time of the game, so it also works where a test calls step(dt) and draw3(dt) itself
//   PLAYER.over                          true when the scene has come to its end by itself (a part of the boss is beaten, the next floor would load); then it only stands there
//   PLAYER.stop()
//   await PLAYER.run({scenes, seconds})  one scene after the other at the real speed, with the pictures counted: answers [{name, fps, low, slow, stops, late, ...}]. PLAYER.rows: what is there so far. PLAYER.table(): as text
// She can't die and the town can't fall, or a test would end before it has seen anything. On a phone with the simple controls she shoots by herself, as in the real game; elsewhere the player shoots.
window.PLAYER = (() => {
  'use strict';
  let scene = null, clock9 = 0, busy = 0, jumped = 0, rolled = 0, shot = 0, paid = 0, turned = 0, goal = 0, way9 = 1, tricks = 0, real = null; const P = {over: false, rows: [], done: {}};
  const key = (c, on) => { if (on) { if (!held.has(c)) { p.tapKey = ''; press(c); held.add(c); } } else held.delete(c); }, count = k => { P.done[k] = (P.done[k] || 0) + 1; };
  const walk = x => { const d = x - p.x; key('KeyD', d > 10); key('KeyA', d < -10); return Math.abs(d) <= 14; }, still = () => { for (const c of ['KeyA', 'KeyD', 'KeyW', 'KeyE', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) held.delete(c); };
  const jump = () => { if (p.ground || p.jumps > 0 && p.vy > -40) { press('KeyW'); held.add('KeyW'); jumped = clock9; count('jumps'); } }, roll = () => { if (p.dodgeWait > 0 || p.dodge > 0) return; p.tapKey = ''; press('Space'); rolled = clock9; count('rolls'); };
  const byHerself = () => document.documentElement.dataset.controls === 'touch' && document.documentElement.dataset.touch !== 'buttons';
  const foe = far => mobs.filter(m => !m.dead && m.mode !== 'flee' && Math.abs(m.x - p.x) < far).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  function shoot() { if (byHerself() || clock9 - shot < 0.45 || !p.arrows || p.aim) return; const f = foe(240); if (!f) return; shot = clock9; const dx = f.x - p.x, dy = middle(f) - (p.y - 20); press(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); if (dy < -Math.abs(dx) * 0.4) press('ArrowUp'); count('shots'); }
  // What a lively player does all the time: now and then a jump, often a second one in the air, and a roll; and both when something comes at her.
  function lively() {
    tricks = clock9; const near = shots.find(s => !s.ally && Math.abs(s.x - p.x) < 70 && Math.abs(s.y - p.y + 20) < 60) || mobs.find(m => m.mode === 'warn' && Math.abs(m.x - p.x) < 60);
    if (!p.ground) { if (clock9 - jumped > 0.28 && p.jumps > 0 && p.vy > -60 && Math.random() < 0.5) jump(); } else if (held.has('KeyW') && clock9 - jumped > 0.25) held.delete('KeyW');
    if (near && clock9 - rolled > 0.8) return roll(); if (p.ground && clock9 - jumped > 2.2 + Math.random() * 2) jump(); else if (p.ground && clock9 - rolled > 4.5 + Math.random() * 3) roll();
  }
  // To and fro between two places, at a run, with a short stop at each end
  function between(a, b) { if (clock9 < turned) { key('KeyA', false); key('KeyD', false); return; } if (walk(way9 > 0 ? b : a)) { way9 = -way9; turned = clock9 + 0.5; } }
  // The Eye costs coins and wants her beside it
  function theEye() { if (!orbReady() || !orbGoal() || orbGoal() === 'boss') return false; const x = orb.x + EYE.stand; if (Math.abs(x - p.x) > 700) return false; if (!walk(x) || !p.ground) return true; if (clock9 - paid > 0.18) { paid = clock9; press('KeyE'); } return true; }
  const safe = () => { p.hp = K.maxHp; town.hall.hp = town.hall.max; for (const w of town.walls) w.hp = w.max; run.coins = Math.max(run.coins, 30); };
  /* ---------- the boss: what the hints for phones say, as in tests/casual.js ---------- */
  const near = (d, jumps = 0) => [() => boss.x + (Math.sign(p.x - boss.x) || -1) * d, jumps], reins = (middle, far) => () => { const open = [-1, 1].filter((w, i) => !boss.reins[i]), side = Math.sign(p.x - middle()) || -1, there = /dizzy|bowed/.test(boss.mode) && open.length && !open.includes(side) ? -side : side; return middle() + there * far; };
  const bubble = () => { const side = Math.sign(p.x - boss.x) || -1, far = q => Math.abs(q.x - p.x); return bubbles.filter(q => GROUND_Y - q.y < 130 && (q.x - boss.x) * side > 100).sort((a, b) => far(a) - far(b))[0]?.x ?? boss.x + side * 260; };
  const crane = () => magnets.filter(q => q.boss).sort((q, r) => Math.abs(q.x - p.x) - Math.abs(r.x - p.x))[0]?.x ?? boss.x, aside = () => Math.sign(p.x - crane()) || 1;
  const DO = {
    1: () => [near(150, 2), near(150, 2), near(150, 2)], 2: () => [near(150), [reins(() => boss.x, 90), 0], [reins(() => stage.x, 128), 0]], 3: () => [near(180), near(180), near(180)], 4: () => [near(180, 2), near(130, 2), near(130, 2)], 5: () => [near(60, 2), near(90), near(60, 2)], 6: () => [near(130), near(130), near(130)], 7: () => [near(180), near(130), near(60)], 8: () => [[bubble, 2], [bubble, 2], [bubble, 2]],
    9: () => [[() => /raise|slam|walk|idle|free|roar/.test(boss.mode) ? crane() + 20 : crane() + aside() * 110, 0], [() => crane() + 20, 0], [() => /chord|stuck/.test(boss.mode) ? keyX(boss.hole) : boss.mode === 'held' ? crane() + aside() * 110 : crane() + 20, 0]], 10: () => [near(220), near(220), near(180)], 11: () => [near(320), near(320), near(320)], 12: () => [near(130), near(130), near(180)],
    13: () => [[() => boss.x + (boss.mode === 'stuck' ? boss.face * 84 : kingSide() * 470), 0], [() => boss.x + (boss.mode === 'shake' ? -190 : CURLS[p.next = p.on?.boss ? Math.min(3, p.on.rung + 1) : p.ground ? 0 : p.next || 0][0]), 2], [() => boss.x + (GROUND_Y - p.y < 76 || !p.ground && GROUND_Y - p.y < 160 && Math.abs(p.x - boss.x) > 140 ? (Math.sign(p.x - boss.x) || -1) * SHOULDERS.x : boss.mode === 'feel' ? boss.spot - boss.x - (Math.sign(boss.spot - boss.x) || 1) * 88 : 0), 2]]
  }[LEVEL.number];
  function duel(part) {
    return () => { if (gate || boss.phase !== part || boss.mode === 'fallen') { P.over = true; return between(boss.x - 300, boss.x - 200); } if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } const [at, jumps] = DO()[part - 1]; walk(at() + Math.sin(clock9 * 1.7) * 22); /* never quite still */
      if (!p.ground) { held.add('KeyW'); if (jumps > 1 && p.jumps > 0 && p.vy > -40) jump(); } else if (clock9 - jumped > (jumps ? 0.9 : 2.8)) jump(); else held.delete('KeyW'); if (clock9 - rolled > 3.5 && p.ground && !jumps) roll();
      if (!byHerself() && clock9 - shot > 0.5 && p.arrows && !p.aim) { shot = clock9; const dx = boss.x - p.x, high = boss.y - p.y < -60; press(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); if (high) press('ArrowUp'); count('shots'); } }; }
  /* ---------- the scenes ---------- */
  const wall = () => front(1) || LINES[0], crowd = n => { // a town like that of a long game: everybody at home in the old part, where she walks
    for (let i = 0; i < n; i++) { const f = newFolk(['free', 'free', 'builder', 'farmer'][i % 4], -260 + i * 760 / n, i % 8); folk.push(f); if (f.job === 'farmer') { f.farm = farms[i % farms.length]; } } }, raid9 = (n, from) => { const kinds = Object.keys(MOBS).filter(k => k !== 'elite' && !MOBS[k].elite); for (let i = 0; i < n; i++) spawnMob(kinds[i % kinds.length], from + i * 34, {raid: true, awake: true}); };
  const full = () => { RIDER.places.forEach((x, n) => { if (!units.some(u => u.kind === 'rider' && u.place === n)) { recruit({kind: 'rider', x}, n + 1); units.at(-1).place = n; } }); if (typeof stand !== 'undefined' && !stand) placeStand(3, true); };
  const home = {from: () => Math.max(WORLD.min + 120, HALL ? HALL.at - 60 : -500), to: () => LINES[0] + 60};
  const SCENES = {
    // The old town by day, with everybody in it: past the music hall, the houses, the travel portal and the first wall
    city: {seconds: 40, set() { devJump('ways'); full(); crowd(24); }, play() { between(home.from(), home.to()); lively(); shoot(); }},
    // The evening comes, the lamps go on, everybody goes home, and the night begins
    evening: {seconds: 30, set() { devJump('day8'); full(); crowd(24); clock.t = TUNE.day - 4; }, play() { between(home.from(), home.to()); lively(); shoot(); }},
    // A young town: its only wall stands beside the houses, so a whole night is fought in the middle of everybody
    siege: {seconds: 45, set() { devJump('night2'); devTroop('kip', 11); devTroop('knight', 5); town.stage = town.from = 2; buildLand(); full(); posts(); crowd(16); p.x = wall() - 120; clock.wave = Math.round(nightPlan(2)); }, play() { const w = wall(); if (!theEye()) between(w - 420, w - 50); lively(); shoot(); }},
    // A big night at the outermost wall: the wave shoots, the army and the Eye answer
    night: {seconds: 45, set() { devJump('night8'); full(); crowd(8); p.x = wall() - 120; }, play() { const w = wall(); if (!theEye()) between(w - 260, w - 50); lively(); shoot(); }},
    redmoon: {seconds: 45, set() { devJump('red'); full(); }, play() { const w = wall(); if (!theEye()) between(w - 260, w - 50); lively(); shoot(); }},
    // Out with the whole army against a portal, monsters all round
    portal: {seconds: 30, set() { devJump('rift2'); full(); raid9(8, p.x + 260); }, play() { const r = nextRift(); between((r?.x ?? p.x) - 460, (r?.x ?? p.x) - 250); lively(); shoot(); if (mobs.filter(m => Math.abs(m.x - p.x) < 500).length < 4) raid9(3, p.x + 330); }},
    boss1: {seconds: 30, set() { devJump('boss1'); boss.lit = 1; wakeBoss(); p.x = boss.x - 250; }, play: duel(1)}, boss2: {seconds: 30, set() { devJump('boss2'); }, play: duel(2)}, boss3: {seconds: 30, set() { devJump('boss3'); }, play: duel(3)},
    // The last hit, the musician, the way out with E held. leaves: the page may go to the next floor by itself, so nothing can come after it
    ending: {seconds: 110, leaves: true, set() { devJump('ending'); full(); }, play() {
      if (state === 'ending') { P.over ||= false; return; } if (state === 'won') { P.over = LEVEL.number !== 12; /* there the party of the last floor begins */ return; } if (!gate?.open || mate && !mate.free) { if (mate && !mate.free && Number.isFinite(mate.x)) { const there = walk(mate.x); key('KeyE', there && p.ground); if (!there && p.ground && Math.abs(p.vx) < 20 && clock9 - jumped > 0.8) jump(); return; } between(boss.x - 380, boss.x - 200); lively(); return; }
      const s = (gate.steps || []).filter(s => s.y < p.y - 4).sort((a, b) => b.y - a.y)[0], x = s ? s.x + s.w / 2 : gate.x; if (atExit()) { still(); held.add('KeyE'); return; } held.delete('KeyE'); walk(x); if (s && Math.abs(x - p.x) < 80 && (p.ground || p.vy > -30 && p.jumps)) jump(); if (!p.ground) held.add('KeyW'); }}
  };
  for (const [k, s] of Object.entries(SCENES)) if (!DO && /^boss/.test(k)) delete SCENES[k];
  let beam = ''; function think(dt) { clock9 += dt; if (orb.mode !== beam) { beam = orb.mode; if (beam === 'fire') count('beams'); } if (!scene || coop?.on) return; busy += dt; safe(); if (busy < 1 / 30) return; busy = 0; if (state === 'play' && (trip || guide)) return; if (state === 'play' || state === 'ending' || state === 'won') scene.play(); }
  function hook() { if (real) return; real = window.step; window.step = dt => { think(dt); const t = performance.now(); real(dt); probe.step += performance.now() - t; }; }
  // Once a second, what the page's own time goes to. [work: ms of our own in a picture; spin: ms for always the same sum, more means the phone's processor is slower; step: ms of the rules in a picture; chip: ms of handing over to the graphics chip in a picture;
  // swept: how often the browser collected garbage; made: drawing programs made since the second before; left: those still ordered]. Safari's clock counts whole ms, so only the mean of many says something.
  const probe = {step: 0, chip: 0, work: 0, spin: 0, spins: 0, swept: 0, n: 0, made: 0}, spin = () => { let a = 1; for (let i = 1; i < 120000; i++) a = (a * 1.0000001 + i % 7) % 1000; return a; }; let sink = 0, asked = 0;
  const bin = window.FinalizationRegistry && new FinalizationRegistry(() => { const t = performance.now(); if (t - asked > 2) probe.swept++; asked = t; });
  if (window.GPU) { const q = GPU.device.queue; for (const k of ['submit', 'writeBuffer', 'writeTexture']) { const was = q[k]; q[k] = function (...a) { const t = performance.now(); try { return was.apply(this, a); } finally { probe.chip += performance.now() - t; } }; } }
  const look = () => { probe.n++; probe.work += window.work || 0; bin?.register({}, 0); if (probe.n % 4) return; const t = performance.now(); sink += spin(); probe.spin += performance.now() - t; probe.spins++; };
  // For the long stops. stuck: the longest time the page itself was busy since the last picture; if it is short, the picture came late although the page had time: the graphics process was busy. build: ms of asking for drawing programs
  let beat = performance.now(), stuck = 0, build = 0; setInterval(() => { const t = performance.now(); stuck = Math.max(stuck, t - beat - 20); beat = t; }, 20);
  if (window.GPU) for (const k of ['createRenderPipeline', 'createShaderModule']) { const d = GPU.device, was = d[k]; d[k] = function (...a) { const t = performance.now(); try { return was.apply(this, a); } finally { build += performance.now() - t; } }; }
  const tell = () => { const n = probe.n || 1, made = window.GPU?.count.forged || 0, one = v => +v.toFixed(1), out = [one(probe.work / n), +(probe.spin / (probe.spins || 1)).toFixed(2), one(probe.step / n), one(probe.chip / n), probe.swept, made - probe.made, window.GPU?.forge?.open.size ?? 0]; Object.assign(probe, {step: 0, chip: 0, work: 0, spin: 0, spins: 0, swept: 0, n: 0, made}); return out; };
  P.names = Object.keys(SCENES);
  P.begin = name => { hook(); still(); window.menu?.close?.(); window.save?.leave?.(); scene = null; P.over = false; way9 = 1; turned = 0; SCENES[name].set(); state = 'play'; jumped = rolled = shot = clock9; if (window.views) views.snap = true; scene = SCENES[name]; P.scene = name; P.done = {}; return P; };
  P.stop = () => { still(); scene = null; };
  /* ---------- counting the pictures ---------- */
  const next = () => new Promise(requestAnimationFrame);
  P.run = async ({scenes = P.names, seconds = 0, say = () => {}, between: rest = 0} = {}) => {
    // The loading screen after Play and the opening are not the game yet (a run that began behind them gave 31 pictures a second)
    for (let t = performance.now(), ok = 0; window.GPU?.plays && window.menu?.mode !== 'title' && ok < 60 && performance.now() - t < 150000; ok = GPU.plays() ? ok + 1 : 0) await next();
    for (const name of scenes) { P.begin(name); say(name); const long = seconds || SCENES[name].seconds, row = {name, fps: 0, low: 99, slow: 0, stops: 0, longest: 0, late: [], seconds: [], probe: []}; P.rows.push(row);
      for (let i = 0; i < 40; i++) await next(); // the jump itself is no part of the game
      tell(); let begun = await next(), last = begun, seen = window.painted, from = begun, n = 0, all = 0, gap = 0, g = {...window.GPU?.count}, skip = false; const gaps = [];
      while ((last - begun) < long * 1000 && !P.over) { const t = await next(); if (document.hidden) { skip = true; last = t; continue; } if (window.painted === seen) continue; gap = t - last; last = t; seen = window.painted; if (skip) { skip = false; from = t; n = 0; continue; } n++; all++; gaps.push(gap); look(); const c = window.GPU?.count;
        if (gap > 30) { row.stops++; row.longest = Math.max(row.longest, gap); row.late.push({at: +((t - begun) / 1000).toFixed(1), ms: Math.round(gap), part: clock.part, x: Math.round(p.x), draws: c ? c.draws - g.draws : undefined, made: c ? c.programs - g.programs : undefined, groups: c ? c.groups - g.groups : undefined, mobs: mobs.length, stuck: Math.round(Math.max(stuck, performance.now() - beat - 20)), build: Math.round(build), forged: c ? c.forged - g.forged : undefined, firsts: c ? (c.firsts || 0) - (g.firsts || 0) : undefined, level: window.quality?.level}); row.late.sort((a, b) => b.ms - a.ms).splice(14); } g = {...c}; stuck = build = 0;
        if (t - from >= 1000) { const f = 1000 * n / (t - from); row.seconds.push(Math.round(f)); row.probe.push(tell()); row.low = Math.min(row.low, f); if (f < 50) row.slow++; from = t; n = 0; } row.fps = 1000 * all / (t - begun); }
      gaps.sort((a, b) => a - b); Object.assign(row, {ms99: Math.round(gaps[gaps.length * 0.99 | 0] || 0), work: +(window.work || 0).toFixed(1), step: window.quality?.steady ? 's' : window.quality?.level, folk: folk.length, units: units.length, done: P.done, ended: P.over}); if (rest) { P.stop(); await new Promise(ok => setTimeout(ok, rest * 1000)); } }
    P.stop(); return P.rows;
  };
  P.table = () => ['scene      fps  low  <50  stops  longest  99%  work step', ...P.rows.map(r => `${r.name.padEnd(9)}${[r.fps.toFixed(0), r.low.toFixed(0), r.slow, r.stops, Math.round(r.longest), r.ms99, r.work, r.step].map((v, i) => String(v).padStart([5, 5, 5, 7, 9, 5, 6, 5][i])).join('')}`)].join('\n');
  return P;
})();
