// Proposals for the griffin's last part (Arnaud, 2026-12-28: "i dont understand last phwase of griffin there is liek invisible wall"; "come back to me with a couple of variants"). THIRD.kind = '' keeps the shadow play of rules/griffin.js.
// No silk sheet, no holes, no beak to aim at, and no arrow stops in the air: only the thing to hit takes arrows, all others fly on.
//   lamps   Under the Lamps: the hall is dark, only its eyes shine. It pounces at the red spot. Four great lamps hang over the road: let it land under one and shoot that lamp. The light falls on it and burns the shadow: a hit. A lamp burns out after it has hurt it.
//   thread  The Loose Thread: it is wound of one long silk thread, and the end with a big turquoise knot trails behind it. When it has landed, shoot the knot: the arrow pins it to the road. Its own next leap unravels it: a hit, and it is smaller. The third time nothing is left but a little bird.
// Every strike is one single hit with its own warning. LEVEL.hits[2] hits win the fight.
// The view reads: boss.mode ('t-...'), boss.t, boss.long, boss.x, boss.y (its feet), boss.face, boss.hits, boss.aim (where it lands), and what each fight says below. thirdZones(): the red places. target3(): what an arrow must hit right now, or null.
// Modes: 't-begin' (the hall changes), 't-lurk' (it moves to its next leap), 't-warn' (the red spot follows her, then stands still), 't-leap', 't-land' (it is stuck where it landed: your turn), 't-hurt', 't-last' (the last hit, then bossFalls()).
const THIRD = {kind: globalThis.THIRD_KIND || '', begin: 2.6, lurk: [1.3, 1.1, 0.9], warn: [1.3, 1.15, 1], leap: 0.42, land: 2.6, hurt: 1.5, last: 1.8, threadLast: 3.4, half: 46};
const inThird = (b = boss) => !!THIRD.kind && b.phase === 3 && b.mode !== 'roam' && b.mode !== 'fallen';
const go3 = (mode, t) => { const b = boss; b.mode = 't-' + mode; b.t = b.long = t; b.start = {x: b.x, y: b.y}; };
const spot3 = x => clamp(x, ARENA + 60, WORLD.max - 60);
function hit3(x, y) {
  const b = boss; b.hits++; b.flash = 0.35; window.feel?.('core'); sfx.kill(); sfx.caught(); hit(0.12, 8); burst(x, y, ['#ffd08a', '#fff', '#ff9a3c'], 34, 210); burst(b.x, b.y - 60, ['#fff2dd', '#6b2140', '#2e1c42'], 18, 170);
  if (b.hits >= LEVEL.hits[2]) { b.hits = LEVEL.hits[2] - 1; go3('last', THIRD.kind === 'thread' ? THIRD.threadLast : THIRD.last); } else go3('hurt', THIRD.hurt);
}
const LASTS = {
  lamps: { // b.lamps: [{x, y, lit (seconds of light left), out}]. y: the middle of its shade
    begin() { const b = boss, mid = clamp(b.x, ARENA + 330, WORLD.max - 330); b.lamps = [-255, -85, 85, 255].map(d => ({x: mid + d, y: GROUND_Y - 142, lit: 0, out: false})); },
    under: () => boss.lamps.find(l => !l.out && Math.abs(l.x - boss.x) < 62),
    step(dt) { const b = boss; for (const l of b.lamps) l.lit = Math.max(0, l.lit - dt); const l = b.mode === 't-land' && this.under(); if (l && l.lit > 0) { l.out = true; l.lit = 1.4; hit3(b.x, GROUND_Y - 50); } },
    target() { const l = boss.mode === 't-land' && this.under(); return l ? {x: l.x, y: l.y} : null; },
    arrow(a) { const l = boss.lamps.find(l => !l.out && l.lit <= 0 && Math.abs(a.x - l.x) < 40 && Math.abs(a.y - l.y) < 24); if (!l) return false; l.lit = 2.2; loose2(a); sfx.caught(); hit(0.05, 3); burst(l.x, l.y, ['#ffe9b0', '#ffd08a', '#fff'], 22, 160); return true; },
  },
  thread: { // b.knot: {x, y, pinned}: the end of its thread on the road. b.size: how big it still is, 1 to 0.4
    begin() { const b = boss; b.size = 1; b.knot = {x: b.x + 120, y: GROUND_Y, pinned: false}; },
    step(dt) {
      const b = boss, q = b.knot; b.size = toward(b.size, [1, 0.78, 0.56, 0.4][b.hits + (b.mode === 't-last' ? 1 : 0)], dt * 0.5);
      if (b.mode === 't-leap') { if (q.pinned) { if (b.t <= THIRD.leap * 0.35) { q.pinned = false; hit3(b.x, b.y - 50); } } else { const k = 1 - b.t / b.long; q.x = q.from + (q.to - q.from) * k; q.y = GROUND_Y - Math.sin(k * Math.PI) * 60; } }
      else if (b.mode === 't-hurt' || b.mode === 't-last') { q.x = toward(q.x, b.x + (Math.sign(q.x - b.x) || 1) * 100, 300 * dt); q.y = GROUND_Y; } else q.y = GROUND_Y;
    },
    leap() { const b = boss, q = b.knot; q.from = q.x; const d = Math.sign(p.x - b.aim) || 1; q.to = clamp(b.aim + d * 105, ARENA + 30, WORLD.max - 30); }, // it whips over and lies on her side
    target() { const b = boss, q = b.knot; return !q.pinned && ['t-land', 't-lurk', 't-warn'].includes(b.mode) ? {x: q.x, y: GROUND_Y - 14} : null; },
    arrow(a) { const b = boss, q = b.knot; if (!this.target() || Math.abs(a.x - q.x) > 20 || a.y < GROUND_Y - 36) return false; q.pinned = true; loose2(a); a.vx = 0; a.vy = -40; sfx.caught(); hit(0.06, 4); burst(q.x, GROUND_Y - 14, ['#a02b48', '#fff2dd', '#ffd08a'], 20, 150); if (b.mode === 't-land') b.t = Math.min(b.t, 0.6); return true; },
  },
};
const play3 = () => LASTS[THIRD.kind];
const target3 = () => inThird() && boss.mode.startsWith('t-') && play3().target() || null;
const thirdZones = () => inThird() && (boss.mode === 't-warn' || boss.mode === 't-leap') ? [{x: boss.aim, w: THIRD.half + 4, k: boss.mode === 't-leap' ? 1 : clamp(1 - boss.t / boss.long, 0, 1)}] : [];
{ const step0 = stepBoss, meets0 = arrowMeetsBoss, foot0 = footholds, down0 = headDown, zones0 = dangerZones, shadowed0 = shadowed;
  headDown = (b = boss) => !inThird(b) && down0(b); dangerZones = () => inThird() ? thirdZones() : zones0(); shadowed = (b = boss) => !inThird(b) && shadowed0(b); footholds = () => inThird() ? [] : foot0();
  stepBoss = function (dt) {
    const b = boss; if (!inThird(b)) return step0(dt); if (state !== 'play' || !dt) return; const n = Math.min(b.hits, 2);
    for (const g of bossPages()) { g.want = 1; g.up = 1; g.x = b.x; } /* its silk pages are rolled up */ if (!b.mode.startsWith('t-')) { b.y = GROUND_Y; b.aim = b.x; play3().begin(); go3('begin', THIRD.begin); }
    for (const m of ['flash', 'shut', 'slammed']) b[m] = Math.max(0, (b[m] || 0) - dt); b.t -= dt; const was = b.x, done = b.t <= 0, k = clamp(1 - b.t / b.long, 0, 1);
    b.away = Math.abs(p.x - b.x) > 760 ? (b.away || 0) + dt : 0; if (b.away > TUNE.boss.losesYou) { say(p.x, p.y - 60, 'The Griffin lost sight of you'); return calmBoss(); }
    if (b.mode === 't-begin' || b.mode === 't-hurt') { b.y = toward(b.y, GROUND_Y, 300 * dt); if (done) go3('lurk', THIRD.lurk[n]); }
    else if (b.mode === 't-lurk') { const d = Math.sign(b.x - p.x) || 1, to = spot3(p.x + d * 210); b.face = -d; b.x = toward(b.x, to, 190 * dt); if (done) { b.aim = spot3(p.x); go3('warn', THIRD.warn[n]); } }
    else if (b.mode === 't-warn') { b.face = Math.sign(b.aim - b.x) || b.face; if (b.t > 0.55) b.aim = spot3(toward(b.aim, p.x, 220 * dt)); if (done) { go3('leap', THIRD.leap); play3().leap?.(); } }
    else if (b.mode === 't-leap') { b.x = b.start.x + (b.aim - b.start.x) * k; b.y = GROUND_Y - Math.sin(k * Math.PI) * 95; if (done) { b.x = b.aim; b.y = GROUND_Y; strike2(b.aim, THIRD.half - 8, 60); thud2(b.aim); go3('land', THIRD.land); } }
    else if (b.mode === 't-land') { if (done) go3('lurk', THIRD.lurk[n]); }
    else if (b.mode === 't-last') { b.y = toward(b.y, GROUND_Y, 300 * dt); if (done) { b.hits = 0; return bossFalls(); } }
    play3().step(dt); b.step += Math.abs(b.x - was);
  };
  arrowMeetsBoss = a => inThird() ? !!play3().arrow(a) : meets0(a);
}
