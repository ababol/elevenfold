// The boss sleeps far outside the city until the Eye has shone on it long enough (EYE.wake), and it never comes to the city (Arnaud, 2026-12-25). The same in every level: this file comes last, after the level's own boss.
// boss.mode 'roam' means asleep. boss.lit: how far the Eye has woken it, 0 to 1: the level's picture of the sleeping boss can use it.
{
  const calm0 = calmBoss, wake0 = wakeBoss, orb0 = stepOrb;
  calmBoss = () => { calm0(BOSS_HOME); boss.x = BOSS_HOME; boss.lit = 0; boss.t = 9; };
  wakeBoss = () => { if (boss.mode === 'roam' && boss.lit >= 1) wake0(); }; // not by an arrow, not because it sees you
  stepOrb = dt => { if (boss.mode === 'roam') { boss.t = 9; if (orb.on !== 'boss') boss.lit = Math.max(0, (boss.lit || 0) - dt * 0.25); } orb0(dt); }; // t: it stays where it lies
  roamFrom = () => LINES[LAST] + 340;
}
