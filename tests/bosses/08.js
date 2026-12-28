// How the test player fights the Old Nautilus. god: it can't die. slow: seconds before it sees what the boss does. low: it never touches a bubble (then it must not be able to hurt the boss).
// It walks out of the red zone, dodges through the rolling shell, jumps on a bubble, jumps again and shoots into the glowing hole from up there.
function fight(from, god, slow = 0, low = false) {
  devJump(from); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } units = []; p.hp = K.maxHp; const hurtBy = {}, log = []; let t = 0, taken = 0, react = 0, lastMode = '', shot = -9, rides = 0; stats.time = 0; const first = boss.phase;
  for (; t < (low ? 60 : 240) && state === 'play' && !gate; t += STEP) {
    if (low) bubbles = [];
    const b = boss, s = Math.sign(b.x - p.x) || 1, d = Math.abs(b.x - p.x); if (god) p.hp = K.maxHp; const hp = p.hp; if (b.mode !== lastMode) { react = slow; lastMode = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP;
    held.clear(); if (!p.ground) held.add('KeyW'); const go = (x, near = 9) => { if (Math.abs(p.x - x) > near) held.add(x > p.x ? 'KeyD' : 'KeyA'); return Math.abs(p.x - x) < near + 12; }, dodge = way => { if (p.dodge <= 0 && p.dodgeWait <= 0) { press('Space'); p.dodgeDir = way; } }, jump = () => { press('KeyW'); held.add('KeyW'); }, aim = () => { if (t - shot > 0.2 && !p.aim && p.cooldown <= 0 && p.arrows) { shot = t; const dx = holeX() - p.x, dy = holeY() - p.y + 20; if (Math.abs(dy) > Math.abs(dx) * 0.6) shootAt(dy < 0 ? 'ArrowUp' : 'ArrowDown'); if (Math.abs(dx) > Math.abs(dy) * 0.6) shootAt(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); } };
    if (react > 0 || /rise|fallen/.test(b.mode)) {} else if (b.mode === 'roam' || b.mode === 'roar') go(b.x - s * 300);
    else if (b.zone && p.ground && p.x > b.zone.a - 22 && p.x < b.zone.b + 22 && b.phase !== 2) { go(s > 0 ? b.zone.a - 50 : b.zone.b + 50); if (b.t < 0.3 && b.t > 0.05) dodge(-s); }
    else if (b.mode === 'roll') { if (d < 150) dodge(s); }
    else if (p.lofty || low && !p.ground) { // up there: drift so that the hole is in front of her, second jump at the top, shoot when level with it
      go(b.x - s * (d < 200 ? 200 : 260), 20); held.add('KeyW'); if (p.vy > -60 && p.y - 20 > holeY() - 30) jump(); if (bossOpen() && Math.abs(p.y - 20 - holeY()) < 60 && (b.face === -s)) aim(); }
    else if (b.mode !== 'tuckWarn') {
      const full = bubbles.filter(q => !q.foe && q.age > 0.3 && (b.x - q.x) * s > 120 && GROUND_Y - q.y < 130 && Math.abs(q.x - p.x) < 220).sort((q, w) => Math.abs(q.x - p.x) - Math.abs(w.x - p.x))[0];
      if (low) { go(b.x - s * 230, 14); if (p.ground && bossOpen()) jump(); }
      else if (full) { go(full.x, 5); const up = GROUND_Y - full.y; if (p.ground && Math.abs(full.x - p.x) < 60 && up < 105) jump(); else if (!p.ground && p.vy > -60 && p.y > full.y - 12 && p.jumps > 0) jump(); }
      else go(b.x - s * 280, 14);
    }
    const m = b.mode, was = b.hits + b.phase * 99, up = p.lofty; byItself(); step(STEP); if (p.lofty && !up) rides++; if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 99 !== was) log.push([+t.toFixed(1), 'HIT']);
    if (low && b.phase !== first) break;
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, mode: boss.mode, hits: boss.hits, hp: p.hp, taken, rides, hurtBy, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
if (typeof LOWLY !== "undefined") FIGHTS = FIGHTS.map(([id]) => ["low-" + id, () => ({...fight(id, true, 0, true), gate: false})]);
