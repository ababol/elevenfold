// How the test player fights the Fossil Eater. god: it can't die. slow: seconds before it sees what he does.
function fight(from, god, slow = 0) {
  devJump(from); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); p.x = boss.x - 200; } p.hp = K.maxHp; const seen = {}, hurtBy = {}; let hp = p.hp, t = 0, taken = 0, react = 0, last = '', log = []; stats.time = 0;
  for (; t < 240 && state === 'play' && !gate; t += STEP) {
    const b = boss, e = eyeAt(), one = !b.act, two = b.act === 2, low = b.x - RING_LOW; if (god) p.hp = K.maxHp; hp = p.hp; for (const w of town.walls) w.hp = w.max; const tell = b.mode + b.turn; if (tell !== last) { react = slow; last = tell; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP; seen[b.mode] = (seen[b.mode] || 0) + STEP;
    held.clear(); let goal = one ? low - 70 : two ? b.cx + b.side * 40 : e.x + b.side * 168; if (!one && Math.abs(goal - b.cx) > 370) goal = e.x - b.side * 168;
    let dir = Math.abs(goal - p.x) > 10 ? Math.sign(goal - p.x) : 0; const roll = d => { if (p.dodgeWait <= 0) { press('Space'); p.dodgeDir = d; } }, away = p.x < b.aim ? -1 : 1, ready = !p.aim && p.cooldown <= 0 && p.arrows;
    if (react <= 0) {
      if (waves.some(w => !w.up && Math.abs(w.x - p.x) < 62 && (p.x - w.x) * w.d > 0) && p.ground) press('KeyW'); else if (b.mode === 'strike') roll(away); else if (b.mode === 'leap' && b.len - b.t > 0.3 && b.len - b.t < 0.6 && Math.abs(p.x - b.aim) < 60) roll(away);
      else if (b.mode === 'roll') { const r = rimsAt(rolled(1 - b.t / b.len)).find(x => Math.abs(x - p.x) < 24); if (r !== undefined) roll(Math.sign(r - p.x) || 1); }
      if (rocks.some(r => Math.hypot(r.x - p.x, r.y - p.y + 19) < 50)) press('KeyS'); else if (rocks.some(r => !r.land && Math.abs(r.goal - p.x) < 24)) dir = rocks.some(r => r.goal > p.x && r.goal < p.x + 70) ? -1 : 1;
      if (ready && b.mode === 'open' && b.shut <= 0.1 && p.ground) {
        if (one) { if (p.x < low - 15 && p.x > low - 260) { p.face = 1; shootAt('ArrowRight'); dir = 0; } } else if (two) { if (Math.abs(p.x - b.cx) < 195) { shootAt(b.side > 0 ? 'ArrowLeft' : 'ArrowRight'); dir = 0; } }
        else if (Math.abs(Math.abs(p.x - e.x) - 168) < 45) { shootAt('ArrowUp'); if (p.aim) p.aim.x = Math.sign(e.x - p.x); shootAt(e.x > p.x ? 'ArrowRight' : 'ArrowLeft'); dir = 0; }
      }
    }
    if (dir) held.add(dir > 0 ? 'KeyD' : 'KeyA'); const m = b.act + b.mode + (waves.length ? '+wave' : '') + (rocks.length ? '+stone' : ''), h0 = b.hits + b.phase * 9; byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 9 !== h0) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, mode: boss.mode, hp: p.hp, taken, hurtBy, seen: Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, +v.toFixed(1)])), log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
