// Run behind the far bolt, fire through it, and cross when a shoulder breaks.
function fight(from, god, slow = 0) {
  devJump(from); if (!awake()) { boss.lit = 1; wakeBoss(); }
  p.x = boss.x - 300; p.hp = K.maxHp;
  const hurtBy = {}, log = [];
  let t = 0, taken = 0, react = 0, lastMode = '', shot = -9, n = 0, jump = -9;
  for (; t < 300 && state === 'play' && !gate; t += STEP) {
    const b = boss; if (god) p.hp = K.maxHp;
    for (const w of town.walls) w.hp = w.max;
    if (b.mode !== lastMode) { react = t + slow; lastMode = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); }
    if (n++ % 6 === 0 && t >= react) {
      const side = b.phase === 1 && b.hits ? -b.broken : -1;
      const x = b.x + side * (b.side === side && bolts.length ? Math.min(430, Math.abs(b.spot - b.x) + 75) : 300);
      held.delete('KeyA'); held.delete('KeyD');
      if (Math.abs(x - p.x) > 10) held.add(x > p.x ? 'KeyD' : 'KeyA');
      if (t - jump > .4) held.delete('KeyW');
      if (p.ground && waves.some(w => (p.x - w.x) * w.d > 0 && Math.abs(p.x - w.x) < 88)) {
        jump = t; press('KeyW'); held.add('KeyW');
      }
      if (p.arrows && t - shot > 1 && b.side === side && (p.x - b.spot) * side > 32 &&
          bolts.some(conducts) && !b.shut && p.y > GROUND_Y - 85) {
        shot = t; shootAt(side < 0 ? 'ArrowRight' : 'ArrowLeft');
      }
    }
    byItself(); const hp = p.hp; step(STEP);
    if (p.hp < hp) { taken += hp - p.hp; hurtBy[b.mode] = (hurtBy[b.mode] || 0) + 1; }
  }
  held.clear(); return {t: +t.toFixed(1), gate: !!gate, state, taken, hp: p.hp, hurtBy, log};
}
FIGHTS = [['all parts', slow => fight('boss1', false, slow)], ['part 2 on', slow => fight('boss2', true, slow)], ['part 3', slow => fight('boss3', true, slow)]];
