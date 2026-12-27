// The moves of the Root Hydra, for tests/moves.js.
const gives = (mode, t, more = {}) => () => Object.assign(boss, {mode, t, turn: 0}, more);
MOVES = {
  idle: () => { boss.mode = 'idle'; boss.t = 9; },
  walk: () => { boss.mode = 'idle'; boss.t = 9; p.x = boss.x - 310; },
  breathe: () => breatheIn(), // draws in, holds the three heads still, blows it all out
  bite: () => readyBite(),
  gust: gives('beatWarn', TUNE.boss.beatWarn),
  rain: gives('rainWarn', TUNE.boss.rainWarn),
  hop: () => hopTo(boss.x + (p.x > boss.x ? 160 : -160)),
  over: () => hopTo(p.x + (p.x > boss.x ? 180 : -180)), // over her head to the other side
  sweep: () => Object.assign(boss, {mode: 'sweepWarn', t: TUNE.boss.sweepWarn, sweepDir: Math.sign(p.x - boss.x) || 1, sweeper: p.x > boss.x ? 1 : 0, swing: []}),
  cut: () => { breatheIn(); }, // with shoot=1: one head is shot off and grows back
  all: () => { breatheIn(); }, // with shoot=1: all three, it reels and grows new ones
  wake: () => { calmBoss(); boss.lit = 1; wakeBoss(); },
};
var shot9 = 0; SHOOT = u => { const b = boss; if (u < STEP) shot9 = 0; if (!b.breathing || b.t > b.long - 0.4) return; if (shot9 < (window.HEADS || 1) && !(Math.round(u / STEP) % 20)) { const h = b.heads[shot9++]; if (!h.cut) cutHead(h); } };
{ const all = MOVES.all, cut = MOVES.cut; MOVES.all = () => { window.HEADS = 3; all(); }; MOVES.cut = () => { window.HEADS = 1; cut(); }; }
