// The seasons of the boss fight (Arnaud, 2026-12-24: "boss mechanic/visual could be a bit more crazy too"). When the first part is won a glass dome grows out of the ground around the garden, and with each part won
// the house and the garden change slowly into another season, piece by piece (Arnaud, same day: "no need to rotate the whole screen when the phase change, it should be some morphism, element appearing/changing gradually"):
// 1 winter, 2 spring (the Blooming House), 3 autumn (the Burning Harvest, which flies). You keep walking while it changes and nothing can hurt you.
// game.js calls these from stepBoss, moveBoss, footholds, stepPlayer and stepHazards. Numbers in rules px and seconds.
const GLOBE = {r: 480, room: 452, grow: 1.8, breath: 0.5, change: 4.6, land: 0.5, // half the width of the dome, how far she can walk in it, seconds: the dome grows, a breath, house and garden change, a breath before the fight goes on
  rootGap: 66, rootStep: 0.13, rootWarn: 0.55, rootUp: 0.5, roots: 6, rootHigh: 46, seeds: 3,
  roof: [-118, -88, -58, -28, 4, 38, 86, 116], roofWait: 0.9, roofWarn: 0.95, roofGrow: 0.45, roofUp: 0.42, roofHigh: 40, roofStep: 0.05, // its roof is no safe place: thorns grow through it, from both edges to the middle, none through the lily
  bloomLife: 11, bounce: 640, ballSpeed: 250, ballTurns: 2,
  hover: 74, rest: 3.6, shards: [[-196, 74], [-232, 148], [-178, 222], [214, 74], [246, 148], [190, 222]], shardWarn: 1.05, shardDown: 1.5, trail: 62, trails: 6};
let globe = null, roots = [], blooms = [], balls2 = [], shards = [];
const inGlobe = () => !!globe && globe.t >= GLOBE.grow, turning = () => !!globe && globe.stage === 'turn', season = () => globe ? globe.season : 1;
function clearGlobe() { globe = null; roots = []; blooms = []; balls2 = []; shards = []; }
const wide = x => globe ? clamp(x, globe.x - GLOBE.room, globe.x + GLOBE.room) : x;
// A part of the fight is won.
function turnGlobe() {
  const b = boss, first = !globe; globe ||= {x: Math.max(LINES[LAST] + GLOBE.room + 50, clamp((p.x + b.x) / 2, b.x - 250, b.x + 250)), season: 1}; // it never reaches over your last wall
  Object.assign(globe, {stage: 'turn', t: first ? 0 : GLOBE.grow, from: globe.season, to: b.phase + 1, morph: 0, storm: 0, x0: b.x}); b.phase++;
  b.mode = 'turn'; b.kind = 'roar'; b.full = b.t = first ? GLOBE.grow : GLOBE.breath; b.since = 99; b.thrown = 0; b.open = 0; b.shut = 99; b.onTop = 0; b.push = 0; b.call = 6;
  waves = []; rocks = []; flames = []; roots = []; blooms = []; balls2 = []; if (globe.to !== 3) shards = []; for (const m of mobs) if (Math.abs(m.x - globe.x) < 1100) m.mode = 'flee'; for (const s of shots) if (!s.ally) s.gone = true;
  for (const a of arrows) if (a.mode === 'planted') a.hold = Math.min(a.hold, a.age + 0.3);
}
function stepTurn(dt) {
  const g = globe, b = boss, was = g.t; g.t += dt; const at = v => was < v && g.t >= v, G = GLOBE, start = G.grow + G.breath, end = start + G.change; b.t = Math.max(0, b.t - dt); p.safe = Math.max(p.safe, 0.3);
  if (at(G.grow)) { if (!calm) shake = 4; burst(g.x, 312 - G.r, ['#dff3ff', '#c9c2cf', '#fff'], 24, 160); }
  if (at(start)) { b.kind = 'change'; b.t = b.full = G.change; }
  if (g.t > start) {
    const k = g.morph = clamp((g.t - start) / G.change, 0, 1); g.storm = 0.55 * Math.sin(Math.PI * k); if (b.phase === 3) { const u = clamp((k - 0.5) / 0.45, 0, 1); b.fly = G.hover * u * u * (3 - 2 * u); }
    if (g.season !== g.to && k > 0.5) { g.season = g.to; b.arm = true; if (g.to === 3) placeShards(); }
  }
  if (g.t > end) { g.storm = 0; b.kind = ''; if (g.t > end + G.land) { g.stage = 'fight'; b.mode = 'idle'; b.t = 0.7; b.turn = 0; b.shut = 2.4; if (b.phase === 2) b.fly = 0; } }
}
/* ---------- spring: roots, seeds that become flowers, a thorn ball that comes back from the glass ---------- */
function rootsOut(x) { for (const d of [-1, 1]) for (let i = 0; i < GLOBE.roots; i++) { const at = x + d * (86 + i * GLOBE.rootGap); if (Math.abs(at - globe.x) < GLOBE.room + 10) roots.push({x: at, d, t: -i * GLOBE.rootStep, seed: i * 0.37 + d}); } }
// Is one of the players on its roof, or in the air above it?
const overRoof = () => heroes().some(q => !q.down && Math.abs(q.x - boss.x) < GOLEM.half + 8 && q.y < boss.y - GOLEM.top + 10);
// It strikes its own roof when she stays up there (Arnaud, 2026-12-28: "the attack of the boss should also hit above him otherwise its too simple").
function roofThorns() { GLOBE.roof.forEach((dx, i, all) => roots.push({roof: true, dx, x: boss.x + dx, d: Math.sign(dx), t: -Math.min(i, all.length - 1 - i) * GLOBE.roofStep, seed: i * 0.37})); }
const roofBusy = () => boss.mode === 'crownWarn' || boss.mode === 'slamWarn' || roots.some(r => r.roof && r.t < GLOBE.roofGrow + GLOBE.roofUp);
function rollBall() { balls2.push({x: boss.x - 150, d: -1, turns: GLOBE.ballTurns, a: 0}); }
function seedLands(x) { if (Math.abs(x - boss.x) > 60) { blooms.push({x, t: 0, hit: 9}); if (blooms.length > 4) blooms.shift(); } }
/* ---------- autumn: shards of the broken roof, steps to stand on until they fall ---------- */
function placeShards() { shards = GLOBE.shards.map(([x, up], i) => ({dx: x, up, x: wide(boss.x + x), y: GROUND_Y - up, mode: 'hang', t: 0, seed: i * 1.7, born: now + i * 0.18})); }
function dropShards() { for (const s of shards) { s.mode = 'fall'; s.v = 0; } }
const shardSteps = () => shards.filter(s => s.mode === 'hang' || s.mode === 'stuck').map(s => ({x: s.x - 24, y: s.y, w: 48, shard: s}));
function stepShards(dt) {
  const warn = boss.mode === 'callWarn' && season() === 3;
  for (const s of shards) {
    const x = s.x, y = s.y;
    if (s.mode === 'hang') { s.x = toward(s.x, wide(boss.x + s.dx), 60 * dt); s.y = toward(s.y, GROUND_Y - s.up - (warn ? 14 : Math.sin(now * 1.1 + s.seed) * 4), (warn ? 60 : 130) * dt); s.shake = warn ? 1 : 0; }
    else if (s.mode === 'fall') { s.shake = 0; s.v = Math.min(560, s.v + 1500 * dt); s.y += s.v * dt; if (Math.abs(p.x - s.x) < 20 && p.y - 40 < s.y + 6 && p.y > s.y - 4 && p.on?.shard !== s) hurtPlayer(s.x); if (s.y >= GROUND_Y - 22) { s.y = GROUND_Y - 22; s.mode = 'stuck'; s.t = GLOBE.shardDown; burst(s.x, 306, ['#fff', '#ffd9a0', '#c9a6c4'], 10, 130); if (!calm) shake = Math.max(shake, 3); } }
    else if ((s.t -= dt) <= 0) s.mode = 'hang';
    if (p.on?.shard === s) { p.x += s.x - x; p.y += s.y - y; }
  }
}
function stepSeason(dt) { // what grows, rolls and falls
  const G = GLOBE;
  for (const r of roots) if (r.roof) { const was = r.t; r.t += dt; r.x = boss.x + r.dx; const y = boss.y - GOLEM.top;
    if (was < G.roofGrow && r.t >= G.roofGrow) { r.up = true; burst(r.x, y - 4, ['#e8f4f2', '#8a6a4a', '#e0668a'], 7, 130); }
    if (r.t > G.roofGrow && r.t < G.roofGrow + G.roofUp && Math.abs(r.x - p.x) < 24 && p.y > y - G.roofHigh && p.y < y + 12) hurtPlayer(r.x); }
  else { const was = r.t; r.t += dt; if (was < G.rootWarn && r.t >= G.rootWarn) { r.up = true; burst(r.x, 306, ['#8a6a4a', '#5a4632', '#e0668a'], 7, 130); } if (r.t > G.rootWarn && r.t < G.rootWarn + G.rootUp && Math.abs(r.x - p.x) < 15 && p.y > GROUND_Y - G.rootHigh) hurtPlayer(r.x); }
  roots = roots.filter(r => r.t < G.rootWarn + G.rootUp + 0.35);
  for (const f of blooms) { f.t += dt; f.hit += dt; if (f.t > 0.5 && p.vy > 0 && p.dodge <= 0 && Math.abs(p.x - f.x) < 27 && p.y > GROUND_Y - 34 && p.y < GROUND_Y - 8) { f.hit = 0; p.vy = -G.bounce; p.bounce = true; p.ground = false; p.on = null; p.coyote = 0; p.jumps = 1 + K.jumps; p.airDodge = 1 + K.airDodges; p.flip = 0.35; sfx.jump(); burst(f.x, GROUND_Y - 30, ['#ffc2d4', '#fff0f4', '#ffd766'], 14, 150); } }
  blooms = blooms.filter(f => f.t < G.bloomLife);
  for (const o of balls2) { o.x += o.d * G.ballSpeed * dt; o.a += o.d * G.ballSpeed * dt / 17; const arrow = arrows.find(a => a.mode === 'fly' && Math.hypot(a.x - o.x, a.y - (GROUND_Y - 17)) < 20);
    if (arrow) { arrow.mode = 'loose'; arrow.vx *= -0.1; arrow.vy = -80; if (arrow.ghost) arrow.gone = true; o.gone = true; sfx.block(); } else if (Math.abs(o.x - p.x) < 20 && p.y > GROUND_Y - 28 && hurtPlayer(o.x)) o.gone = true;
    if (Math.abs(o.x - globe.x) > G.room && Math.sign(o.x - globe.x) === o.d) { if (--o.turns <= 0) o.gone = true; else { o.d *= -1; if (!calm) shake = Math.max(shake, 3); burst(o.x, GROUND_Y - 20, ['#dff3ff', '#fff'], 10, 120); } } if (o.gone) burst(o.x, GROUND_Y - 17, ['#8a4a5a', '#e0668a', '#ffd766'], 14, 140); }
  balls2 = balls2.filter(o => !o.gone); stepShards(dt);
}
// What it does next in spring and autumn. True: chosen here.
function seasonMove(b, T) {
  const s = season(); if (s === 1) return false; b.turn++;
  if (s === 2) { if (b.above > 0.3) { b.turn--; bossWarn('crown', GLOBE.roofWarn); return true; } const n = b.turn % 4; if (n === 0 && p.x < b.x - 90) bossWarn('wall', T.wallWarn); else if (n === 2) bossWarn('rock', T.rockWarn); else bossWarn('slam', T.slamWarn); return true; }
  const n = b.turn % 3; if (n === 1) bossWarn('fire', T.fireWarn); else if (n === 2 && shards.length) bossWarn('call', GLOBE.shardWarn); else bossWarn('slam', T.slamWarn + 0.15); return true;
}
// How high it flies: it hovers, comes down with its fists, and lies there out of breath for a while.
function stepFly(b, dt) {
  if (season() !== 3) { b.fly = toward(b.fly, 0, 400 * dt); return; }
  b.low = Math.max(0, (b.low || 0) - dt); const k = b.mode === 'slamWarn' ? 1 - b.t / b.full : 0, dive = k > 0.8, goal = dive || b.low > 0 ? 0 : k > 0 ? GLOBE.hover + 34 : GLOBE.hover + Math.sin(now * 1.3) * 7;
  b.fly = toward(b.fly, goal, (dive ? 620 : b.low > 0 ? 400 : 90) * dt);
}
function seasonBlow(b) { // its fists hit the ground
  if (season() === 2) { waves = []; rootsOut(b.x); roofThorns(); b.above = -1.6; } else if (season() === 3) { waves = []; b.low = GLOBE.rest; b.fly = 0; for (const d of [-1, 1]) for (let i = 0; i < GLOBE.trails; i++) { const x = b.x + d * (150 + i * GLOBE.trail); if (Math.abs(x - globe.x) < GLOBE.room) flames.push({x, t: 1.5 + i * 0.12, wait: 0.05 + i * 0.13}); } }
}
