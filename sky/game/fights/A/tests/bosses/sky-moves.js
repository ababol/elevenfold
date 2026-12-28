// A single gesture for the workshop camera.
MOVES = {
  idle: () => beardMode('idle', 9),
  slam: liftLock, sweep: () => { boss.turn = 1; liftLock(); },
  comb: liftLock, rain: liftLock, hit: liftLock,
  wake: () => { calmBoss(); boss.lit = 1; wakeBoss(); },
  change: () => { liftLock(); boss.shaved |= 1 << (boss.lock ^ 1); boss.hits = 1; beardMode(boss.phase === 3 ? 'peek' : 'spent', 4); hitCore(); },
};
SHOOT = () => { if (cuffBare(boss.lock) && boss.long - boss.t > 1 && !boss.hits) hitCore(); };
