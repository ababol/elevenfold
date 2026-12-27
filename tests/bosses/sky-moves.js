// The moves of Zeus, for tests/moves.js.
const warns = (what, more = {}) => () => { boss.phase === 1 || (boss.did = 0); begin(what); Object.assign(boss, more); };
MOVES = {
  idle: () => { boss.mode = 'idle'; boss.t = 9; },
  pinch: warns('pinch'), flick: warns('flick'), spark: warns('spark'), // part 1
  rest: () => { boss.mode = 'lay'; boss.t = boss.long = 0.8; }, // his hand lies down and is lifted by a hill after 1.6 s: with shoot=1
  ball: warns('ball'), bolt: warns('bolt'), clap: warns('clap'), // part 2. ball with shoot=1: a hill sends it back
  laugh: () => { boss.mode = 'inhale'; boss.t = boss.long = TUNE.boss.inhale; }, // part 3: breathes in, holds it, laughs, wipes his eye
  hit: () => { boss.mode = 'dazed'; boss.t = boss.long = 5; }, // with shoot=1: his sun is hit after 1 s
  change: () => { boss.open = 1; boss.shut = 0; boss.hits = 1; hitCore(); }, // into the next part. In part 3: he lies down again and opens his hand
  wake: () => { calmBoss(); boss.lit = 1; wakeBoss(); },
};
var did9 = false; SHOOT = u => { if (u < STEP) did9 = false; if (did9) return; const hill = x => { did9 = true; startSwell(x, {mode: 'stuck', gone: false, x, y: GROUND_Y}); arrows.push(swells.at(-1).a); };
  if (boss.mode === 'rest' && boss.t < TUNE.boss.lies1) hill(boss.hand.x); else if (boss.ball && boss.ball.x < boss.x - 170) hill(boss.ball.x - 110); else if (boss.mode === 'dazed' && u > 1) { did9 = true; boss.open = 1; hitCore(); } };
