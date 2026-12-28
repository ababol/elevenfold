// A climber who waits for the wind-up, climbs from outside and fires across the top step.
function fight(from, god, slow = 0) {
  devJump(from); if (!awake()) { boss.lit = 1; wakeBoss(); }
  p.x = boss.x - 300; p.hp = K.maxHp;
  const hurtBy = {}, log = [];
  let t = 0, taken = 0, react = 0, mode = '', jump = -1, fired = -1, side = -1;
  for (; t < 180 && state === 'play' && !gate; t += STEP) {
    const b = boss, m = b.mode, up = GROUND_Y - p.y;
    if (god) p.hp = K.maxHp;
    for (const w of town.walls) w.hp = w.max;
    if (m !== mode) { mode = m; react = slow + .17; log.push([+t.toFixed(1), b.phase, m]); }
    react -= STEP;
    if (react <= 0) {
      const d = kingSide();
      let x = d * 247, climb = false;
      if (b.phase === 1) {
        if (m === 'windup') x = d * 319;
        if (m === 'stuck' && d === b.face) { x = d * (up < 87 ? 228 : up < 139 ? 185 : 153); climb = up < 138; }
      } else if (b.phase === 2) {
        x = m === 'gulp' || m === 'laugh' ? 0 : d * 23; climb = up < 150;
      } else {
        if (m === 'feel') side = -b.face;
        x = side * (up < 160 ? 29 : up < 250 ? 68 : 54); climb = up < 280;
      }
      const dx = b.x + x - p.x;
      held.delete('KeyA'); held.delete('KeyD');
      if (Math.abs(dx) > 10) held.add(dx > 0 ? 'KeyD' : 'KeyA');
      if (climb && p.ground && Math.abs(dx) < 35 && t - jump > .62) { press('KeyW'); jump = t; }
      if (t - jump < .48) held.add('KeyW'); else held.delete('KeyW');
      if (b.phase < 3 && p.ground && Math.abs(up + 20 - kingHeight(b.phase)) < 22 && t - fired > .48 && canRing(d, up, p.x - b.x)) {
        shootAt(b.x + d * kingSpan(b.phase) > p.x ? 'ArrowRight' : 'ArrowLeft'); fired = t;
      }
    }
    byItself(); const hp = p.hp; step(STEP);
    if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; }
  }
  held.clear(); return {t: +t.toFixed(1), gate: !!gate, state, taken, hp: p.hp, hurtBy, log};
}
FIGHTS = [['all parts', slow => fight('boss1', false, slow)], ['all parts, unlimited hearts', slow => fight('boss1', true, slow)], ['part 2 on', slow => fight('boss2', true, slow)], ['part 3', slow => fight('boss3', true, slow)]];
