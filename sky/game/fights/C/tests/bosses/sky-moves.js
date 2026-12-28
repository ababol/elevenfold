// Isolated gestures for the workshop.
MOVES = {
  idle: () => kingMode('idle', 9), fist: windFist, laugh: () => kingMode('gulp', TUNE.boss.gulp),
  slap: feelAround, crown: () => { p.x = boss.x - 40; p.y = GROUND_Y - kingTop(boss); feelAround(); },
  change: () => { boss.hits = 1; hitCore(); }, wake: () => { calmBoss(); boss.lit = 1; wakeBoss(); }
};
