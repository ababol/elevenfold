// How the test player fights Zeus: it keeps out of the red places, raises a hill where the fight asks for one, and shoots his bare sun. god: it can't die. slow: seconds before it sees what he does. hand: seconds between two key presses.
function fight(from, god, slow = 0, hand = 0.2) {
  devJump(from); if (!awake()) { boss.lit = 1; wakeBoss(); } p.x = boss.x - 300; p.hp = K.maxHp; const hurtBy = {}, log = []; let t = 0, taken = 0, react = 0, lastMode = '', shotAt = -9, n = 0, jumped = -9; stats.time = 0;
  const key = (c, on) => { if (!on) held.delete(c); else if (!held.has(c)) { press(c); held.add(c); } }, shoot = keys => { const k = keys.split('+'); shotAt = t; if (k.length === 1) return shootAt(k[0]); shootAt(k[0]); held.add(k[0]); shootAt(k[1]); held.delete(k[0]); };
  const jump = () => { if (!p.ground) return; jumped = t; press('KeyW'); held.add('KeyW'); };
  for (; t < 300 && state === 'play' && !gate; t += STEP) {
    const b = boss, T = TUNE.boss; if (god) p.hp = K.maxHp; for (const w of town.walls) w.hp = w.max; if (b.mode !== lastMode) { react = slow; lastMode = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP;
    if (n++ % 6 === 0 && react <= 0) {
      for (const k of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'KeyW']) held.delete(k); const e = sunAt(), open = bare(), high = e.y < p.y - 60;
      const wave = waves.find(w => Math.abs(w.x - p.x) < 62 && Math.sign(p.x - w.x) === w.d && !(w.crackle && p.y < GROUND_Y - 30)), ball = b.ball && !b.ball.back && b.ball.x - p.x < 72 && b.ball.x > p.x - 10; if (wave || ball) jump(); if (t - jumped < 0.45) held.add('KeyW'); if (ball && !p.ground && p.vy > -60 && p.jumps > 0) { press('KeyW'); held.add('KeyW'); jumped = t; }
      const zones = [...dangers().filter(d => !d.run), ...bolts.filter(q => q.on > 0).map(q => ({a: q.x - 26, b: q.x + 26}))], zone = zones.find(d => p.x > d.a - 16 && p.x < d.b + 16);
      const foe = mobs.filter(m => Math.abs(m.x - p.x) < 130).sort((u, v) => Math.abs(u.x - p.x) - Math.abs(v.x - p.x))[0], lost = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 260 && !swells.some(s => s.a === a && s.mode !== 'sink')), hill = swells.find(s => s.mode !== 'sink' && Math.abs(s.x - p.x) < 140);
      let x = b.phase === 1 ? b.x - ZEUS.rest - 52 : b.phase === 2 ? b.x - 310 : b.x - 190; if (b.phase === 3 && open && hill) x = hill.x; else if (b.mode === 'wipe' || b.mode === 'dazed') x = b.x - 170; else if (p.arrows < 3 && lost && !open) x = lost.x;
      if (zone) x = [zone.a - 22, zone.b + 22].filter(q => q < b.x - ZEUS.stop && !zones.some(d => q > d.a - 12 && q < d.b + 12)).sort((u, v) => Math.abs(u - p.x) - Math.abs(v - p.x))[0] ?? zone.a - 22; x = Math.min(x, b.x - ZEUS.stop - 4);
      key('KeyD', x - p.x > 7); key('KeyA', x - p.x < -7);
      if (t - shotAt > hand && p.arrows) {
        const dx = e.x - p.x, dy = p.y - 20 - e.y;
        if (open && Math.abs(dy) < SUN_R[1][b.phase - 1] - 3) shoot('ArrowRight'); else if (open && Math.abs(dx - dy) < 30) shoot('ArrowRight+ArrowUp'); else if (open && b.phase > 1 && p.ground && dy > 24 && dy < 110 && dx < 232) jump();
        else if (b.mode === 'rest' && !swells.some(s => s.mode !== 'sink' && Math.abs(s.x - b.hand.x) < 60) && Math.abs(b.hand.x - p.x - 40) < 30) { held.delete('KeyD'); shoot('ArrowRight+ArrowDown'); }
        else if (b.ball && !b.ball.back && b.ball.x - p.x < 250 && b.ball.x - p.x > 100 && !hill) shoot('ArrowRight+ArrowDown');
        else if (b.mode === 'wipe' && b.phase === 3 && !hill && b.t > 2 && p.x > b.x - 205) shoot('ArrowDown');
        else if (foe && p.arrows > 3 && !open && t - shotAt > 0.45) shoot(foe.x > p.x ? 'ArrowRight' : 'ArrowLeft');
      }
    }
    if (p.hp < 2 && god) p.hp = K.maxHp; byItself(); const hp = p.hp; step(STEP); if (p.hp < hp) { taken += hp - p.hp; const why = b.mode + (bolts.some(q => q.on > 0 && Math.abs(q.x - p.x) < 40) ? '/bolt' : waves.some(w => Math.abs(w.x - p.x) < 40) ? '/wave' : ''); hurtBy[why] = (hurtBy[why] || 0) + 1; }
  }
  held.clear(); return {t: +t.toFixed(1), gate: !!gate, state, taken, hp: p.hp, hurtBy, log};
}
FIGHTS = [['all parts, as a player with hearts', slow => fight('boss1', false, slow)], ['all parts, can not die', slow => fight('boss1', true, slow)], ['part 2 on', slow => fight('boss2', true, slow)], ['part 3', slow => fight('boss3', true, slow)]];
