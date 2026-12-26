// How the test player fights the Old Nautilus. god: it can't die. slow: seconds before it sees what the boss does.
// It walks out of the red zone, dodges through the rolling shell, shoots a level arrow into a bubble and bursts the full one once the glowing hole is open.
function fight(from, god, slow = 0) {
  devJump(from); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } units = []; p.hp = K.maxHp; const hurtBy = {}, log = []; let t = 0, taken = 0, react = 0, lastMode = '', shot = -9; stats.time = 0;
  for (; t < 240 && state === 'play' && !gate; t += STEP) {
    const b = boss, s = Math.sign(b.x - p.x) || 1, d = Math.abs(b.x - p.x); if (god) p.hp = K.maxHp; const hp = p.hp; if (b.mode !== lastMode) { react = slow; lastMode = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP;
    held.clear(); const go = (x, near = 9) => { if (Math.abs(p.x - x) > near) held.add(x > p.x ? 'KeyD' : 'KeyA'); return Math.abs(p.x - x) < near + 12; }, dodge = way => { if (p.dodge <= 0 && p.dodgeWait <= 0) { press('Space'); p.dodgeDir = way; } }, aim = (...keys) => { if (t - shot > 0.4 && !p.aim && p.cooldown <= 0 && p.arrows) { shot = t; keys.forEach(shootAt); } };
    if (react > 0 || /rise|fallen/.test(b.mode)) {} else if (b.mode === 'roam' || b.mode === 'roar') go(b.x - s * 250);
    else if (b.zone && b.phase !== 2) { if (p.x > b.zone.a - 22 && p.x < b.zone.b + 22) { go(s > 0 ? b.zone.a - 50 : b.zone.b + 50); if (b.t < 0.3 && b.t > 0.05) dodge(-s); } }
    else if (b.mode === 'roll') { if (d < 100) dodge(s); } else if (b.mode !== 'tuckWarn') {
      const between = q => (q.x - p.x) * s > 0 && (b.x - q.x) * s > 130, stand = b.x - s * 270, x = isle.on ? clamp(stand, isle.x - 365, isle.x + 365) : stand, full = bubbles.find(q => q.arrow && between(q) && GROUND_Y - q.y < 165);
      if (full) { const up = GROUND_Y - full.y - 20; go(full.x - s * 120, 6); if (Math.abs((full.x - p.x) * s - up) < 11 && bossOpen()) aim('ArrowUp', s > 0 ? 'ArrowRight' : 'ArrowLeft'); }
      else if (go(x, 14)) { const q = bubbles.find(q => between(q) && !q.arrow && !q.foe && q.age > 0.16 && GROUND_Y - q.y < 40); if (q && p.arrows > 1) { p.face = s; aim(s > 0 ? 'ArrowRight' : 'ArrowLeft'); } }
    }
    const m = b.mode, was = b.hits + b.phase * 99; byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 99 !== was) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, mode: boss.mode, hp: p.hp, taken, hurtBy, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
