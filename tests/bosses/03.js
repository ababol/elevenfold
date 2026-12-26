// How the test player fights the Gate Rook: from a little way off, under its wings while it breathes in. god: it can't die. slow: seconds before it sees what the Rook does.
function fight(from, god, slow = 0) {
  devJump(from); if (!awake()) { boss.lit = 1; wakeBoss(); } p.x = boss.x - 370; p.hp = K.maxHp; const hurtBy = {}, log = []; let t = 0, taken = 0, react = 0, lastMode = '', shotAt = -9, n = 0; stats.time = 0;
  const key = (c, on) => { if (!on) held.delete(c); else if (!held.has(c)) { press(c); held.add(c); } }, shoot = x => { shotAt = t; shootAt(x > p.x ? 'ArrowRight' : 'ArrowLeft'); };
  for (; t < 300 && state === 'play' && !gate; t += STEP) {
    const b = boss, T = TUNE.boss; if (god) p.hp = K.maxHp; for (const w of town.walls) w.hp = w.max; if (b.mode !== lastMode) { react = slow; lastMode = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP;
    if (n++ % 6 === 0 && react <= 0) {
      for (const k of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'KeyS', 'KeyW']) held.delete(k); const wave = waves.find(w => Math.abs(w.x - p.x) < 60 && Math.sign(p.x - w.x) === w.d), rock = rocks.find(r => Math.abs(r.goal - p.x) < 26 && r.y > 150); if (wave) press('KeyW'); if (rock) dodge(p.x > rock.goal ? 1 : -1);
      if (b.mode === 'fly' && b.phase > 1 && Math.abs(b.x - p.x) < 80 && b.y > 250) dodge(b.x > p.x ? 1 : -1); if (b.swept > 0) { const tip = b.x + b.face * (T.sweepReach * b.swept / T.sweep + 20); if (Math.abs(tip - p.x) < 75) dodge(tip > p.x ? 1 : -1); }
      const foe = mobs.filter(m => Math.abs(m.x - p.x) < 200).sort((u, v) => Math.abs(u.x - p.x) - Math.abs(v.x - p.x))[0], lost = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 220), x = !b.breathing && p.arrows < 3 && lost ? lost.x : b.x + (p.x < b.x ? -170 : 170);
      key('KeyD', x - p.x > 8); key('KeyA', x - p.x < -8); if (t - shotAt > 0.45 && p.arrows) { if (b.breathing) shoot(b.x); else if (foe) shoot(foe.x); }
    }
    const hp = p.hp, m = b.mode, hits = b.hits + b.phase * 9; byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 9 !== hits) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, taken, hurtBy, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
