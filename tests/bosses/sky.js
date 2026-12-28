// She steps out of the red, runs up the arm from outside, climbs the curls one by one, and runs out of the red hand.
function fight(from, god, slow = 0) {
  devJump(from); if (!awake()) { boss.lit = 1; wakeBoss(); }
  p.x = boss.x - 300; p.hp = K.maxHp;
  const hurtBy = {}, log = [];
  let t = 0, taken = 0, react = 0, mode = '', jump = -1, fired = -1, flee = 0, goal = 0;
  for (; t < 180 && state === 'play' && !gate; t += STEP) {
    const b = boss, m = b.mode, up = GROUND_Y - p.y;
    if (god) p.hp = K.maxHp;
    for (const w of town.walls) w.hp = w.max;
    if (m !== mode) { mode = m; if (m !== 'wipe') react = slow + 0.17; log.push([+t.toFixed(1), b.phase, m]); flee = p.x < b.spot && b.spot > b.x - 60 || b.spot > b.x + 60 ? -1 : 1; }
    react -= STEP;
    if (slow && react > 0) { held.delete('KeyA'); held.delete('KeyD'); } // she stands still while she thinks
    if (react <= 0) {
      const d = kingSide(); let x = d * 470, climb = false;
      if (m === 'sway' || m === 'wipe') { // over the hand
        const [from, to] = wipeWay(), way = b.face * (p.x - b.x) - from, down = b.phase === 3 && up < HAIR.high - 10, at = (m === 'sway' ? b.t : -kingAge(b)) + way / (to - from) * TUNE.boss.wipe;
        x = b.phase === 1 ? clamp(Math.abs(p.x - b.x), 150, 300) * Math.sign(p.x - b.x) : b.phase === 2 || down ? p.x - b.x : 0; if (at < 0.24 && at > -0.05 && p.ground && (b.low || up - b.level > -20) && t - jump > 0.4) { press('KeyW'); jump = t; }
      } else if (b.phase === 1) { if (m === 'stuck') { x = b.face * (up > 20 || b.face * (p.x - b.x) > Math.abs(b.spot - b.x) + 20 ? 84 : 400); } }
      else if (b.phase === 2) {
        const on = p.on?.boss ? p.on.rung : -1, hot = i => kingRed(b, i) > 0 || kingShock(b, i) >= 0 && kingShock(b, i) < 0.4 || kingFurl(b, i) > 0.5, next = on + 1;
        if (m === 'shake' || m === 'roar') x = -190; else if (on === 3) { x = hot(3) ? -60 : 40; climb = false; } else if (on < 0 && up > 20) { x = goal; climb = p.vy > 40; } else { x = CURLS[Math.min(3, next)][0]; climb = !hot(next); if (on >= 0 && hot(on)) { const free = [on + 1, on - 1].find(i => i >= 0 && i < 4 && !hot(i)) ?? -1; x = free < on ? CURLS[on][0] + (on % 2 ? 90 : -90) : CURLS[free][0]; climb = free > on; }} goal = x;
      } else { if (!p.on?.boss && up < 150) { x = (p.x < b.x ? -1 : 1) * SHOULDERS.x; climb = p.ground || p.vy > 40; if (p.jumps < 1 && goal && Math.abs(goal) < 100) x = goal; } else if (up < 150) { x = (p.x < b.x ? -1 : 1) * 80; climb = true; }  else x = m === 'feel' || m === 'slap' ? b.spot - b.x + (b.spot > b.x + 30 ? -1 : b.spot < b.x - 30 ? 1 : flee) * 84 : 0; if (m === 'feel' && b.t < 0.27 && Math.abs(p.x - b.spot) < slapRadius(b) + 6 && p.ground && t - jump > 0.4) { press('KeyW'); jump = t; } }
      const dx = b.x + x - p.x;
      held.delete('KeyA'); held.delete('KeyD');
      if (Math.abs(dx) > 8) held.add(dx > 0 ? 'KeyD' : 'KeyA');
      if (climb && (p.ground || p.vy > 40 && t - jump > 0.4 && t - jump < 1) && Math.abs(dx) < 90 && t - jump > 0.4) { press('KeyW'); jump = t; }
      if (t - jump < 0.4) held.add('KeyW'); else held.delete('KeyW');
      const sun = kingSun(b); if (sunOpen(b) && p.ground && up > SHOT[b.phase - 1] && t - fired > 0.45) { shootAt(b.x + sun.x > p.x ? 'ArrowRight' : 'ArrowLeft'); fired = t; }
    }
    byItself(); const hp = p.hp; step(STEP);
    if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; }
  }
  held.clear(); return {t: +t.toFixed(1), gate: !!gate, state, taken, hp: p.hp, hurtBy, log};
}
FIGHTS = [['all parts', slow => fight('boss1', false, slow)], ['all parts, unlimited hearts', slow => fight('boss1', true, slow)], ['part 2 on', slow => fight('boss2', true, slow)], ['part 3', slow => fight('boss3', true, slow)]];
