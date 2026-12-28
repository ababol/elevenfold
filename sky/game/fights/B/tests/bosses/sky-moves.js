// Zeus's three casts, the countershot and the changes of part.
MOVES = {
  idle: () => zeusMode('idle', 9), throw: castThunder, pair: castThunder, storm: castThunder,
  hit: castThunder, change: () => { boss.hits = 1; hitCore(); },
  wake: () => { calmBoss(); boss.lit = 1; wakeBoss(); }
};
SHOOT = u => { if (u > 3.4 && bolts.some(conducts) && !boss.hits && !boss.shut && !arrows.length) press(p.x < boss.x ? 'ArrowRight' : 'ArrowLeft'); };
