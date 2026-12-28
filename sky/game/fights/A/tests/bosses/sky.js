// Fight with keys. Cross his middle after each cut and follow the gap in the curtain.
function fight(from, god, slow = 0) {
  devJump(from); if (!awake()) { boss.lit = 1; wakeBoss(); }
  p.x = boss.x - 280; p.hp = K.maxHp; stats.time = 0;
  let t = 0, last = '', react = 0, taken = 0, shot = -1, jump = -1, n = 0;
  const hurtBy = {}, log = [];
  for (; t < 300 && state === 'play' && !gate; t += STEP) {
    const b = boss, m = b.mode, dir = b.hits ? 1 : -1;
    if (god) p.hp = K.maxHp;
    for (const w of town.walls) w.hp = w.max;
    if (m !== last) { last = m; react = slow; log.push([+t.toFixed(1), b.phase, m]); }
    react -= STEP;
    if (n++ % 6 === 0 && react <= 0) {
      held.clear();
      let x = b.x + dir * 155;
      if (m === 'lift' || m === 'sweep') x = b.spot - b.face * 105;
      if (m === 'rain' || m === 'shower') x = b.x + b.gap * ZEUS.step;
      if (m === 'comb') x = b.spot - b.face * 85;
      if (m === 'spent') x = b.spot - b.face * 171;
      if (m === 'peek' || m === 'part') x = b.x + cuffSide(b.lock) * 148;
      if (Math.abs(x - p.x) > 8) held.add(x > p.x ? 'KeyD' : 'KeyA');
      if (p.ground && ((m === 'comb' && b.t < 0.41) || (m === 'sweep' && b.t < 0.83) || (m === 'peek' && p.y > GROUND_Y - 36))) {
        press('KeyW'); jump = t;
      }
      if (t - jump < 0.42) held.add('KeyW');
      if (t - shot > 0.34 && p.arrows) {
        const i = b.lock, dx = cuffX(i) - p.x, dy = cuffY(i) - p.y + 20;
        if (cuffBare(i) && (m === 'peek' || p.ground && b.t < 2.85) && Math.abs(dx) < 198 && (Math.abs(dy) < 17 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 18)) {
          const key = dx > 0 ? 'ArrowRight' : 'ArrowLeft';
          shootAt(key); held.add(key); if (Math.abs(dy) >= 17) shootAt(dy < 0 ? 'ArrowUp' : 'ArrowDown'); shot = t;
        } else if (!cuffBare(i) && p.arrows > 2) {
          const foe = mobs.find(o => Math.abs(o.x - p.x) < 165);
          if (foe) { shootAt(foe.x > p.x ? 'ArrowRight' : 'ArrowLeft'); shot = t; }
        }
      }
    }
    byItself(); const hp = p.hp; step(STEP);
    if (hp > p.hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; }
  }
  held.clear(); return {t: +t.toFixed(1), gate: !!gate, state, taken, hp: p.hp, hurtBy, log};
}
FIGHTS = [['all parts with hearts', slow => fight('boss1', false, slow)], ['all parts', slow => fight('boss1', true, slow)], ['part 2 on', slow => fight('boss2', true, slow)], ['part 3', slow => fight('boss3', true, slow)]];
