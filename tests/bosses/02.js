// How the test player fights Old Barley. god: it can't die. slow: seconds before it sees what he does.
function fight(from, god, slow = 0) {
  devJump(from); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } p.hp = K.maxHp; const seen = {}, hurtBy = {}; let hp = p.hp, t = 0, taken = 0, react = 0, lastMode = '', log = []; stats.time = 0;
  for (; t < 240 && state === 'play' && !gate; t += STEP) {
    const b = boss; if (god) p.hp = K.maxHp; hp = p.hp; for (const w of town.walls) w.hp = w.max; if (b.mode !== lastMode) { react = slow; lastMode = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP; seen[b.mode] = (seen[b.mode] || 0) + STEP;
    held.clear(); const dx = p.x - b.x, go = x => { if (Math.abs(p.x - x) > 10) held.add(x > p.x ? 'KeyD' : 'KeyA'); }, jump = () => { if (p.ground || p.jumps > 0 && p.vy > -40) press('KeyW'); held.add('KeyW'); }, down = () => { if (!p.aim && p.cooldown <= 0 && p.arrows) shootAt('ArrowDown'); };
    const eyeShot = () => { const e = eyeAt(), s = Math.sign(p.x - e.x) || 1; go(clamp(e.x + s * 95, stage.on ? stage.x - RIM + 12 : -1e9, stage.on ? stage.x + RIM - 12 : 1e9)); if (Math.abs(Math.abs(p.x - e.x) - 95) < 45) { held.clear(); p.face = -s; const up = Math.abs(p.y - 20 - e.y); if (up > 16 && p.ground) jump(); if (up < 20 && !p.aim && p.cooldown <= 0) shootAt(s > 0 ? 'ArrowLeft' : 'ArrowRight'); } };
    if (react > 0) {} else if (!stage.on) {
      if (b.mode === 'roam' || Math.abs(dx) > 420) go(b.x); const f = dx * b.face;
      if (b.mode === 'kneel') { const e = eyeAt(), want = e.x + b.face * 80; if (Math.abs(p.x - want) > 34) go(want); else { p.face = -b.face; if (Math.abs(p.y - 20 - e.y) < 25 && !p.aim && p.cooldown <= 0) shootAt(b.face > 0 ? 'ArrowLeft' : 'ArrowRight'); } }
      else if (b.mode === 'charge' || b.mode === 'brake') { if (f > 40 && f < 125 && p.dodgeWait <= 0) { press('Space'); p.dodgeDir = -b.face; } if (f < -90 && p.ground) press('KeyW'); if (!p.ground) held.add('KeyW'); for (const k of [0, 1]) if (!p.ground && !p.aim && p.cooldown <= 0 && f < -90 && bossReinAt(k, p.x - b.face * b.v * 0.12) >= 0) shootAt('ArrowDown'); }
    } else if (b.mode === 'kneel') eyeShot();
    else if (b.mode === 'dizzy' || b.mode === 'bowed') { const i = [0, 1].filter(i => !b.reins[i]).sort((i, j) => Math.abs(b.x + (i ? 1 : -1) * 100 - p.x) - Math.abs(b.x + (j ? 1 : -1) * 100 - p.x))[0]; if (i !== undefined) { const x = b.x + (i ? 1 : -1) * (b.phase === 3 ? 128 : 110); go(x); if (Math.abs(p.x - x) < 26) { if (p.ground) jump(); else if (p.vy > -120) down(); held.add('KeyW'); } } }
    else if (b.mode === 'roll') { const f = dx * b.face; if (f > -30 && f < 150) jump(); else if (!p.ground) held.add('KeyW'); }
    else if (b.mode === 'ride' || b.mode === 'rollWarn') go(stage.x);
    else if (b.mode === 'hop' && b.t < 0.4) { go(b.goal + (p.x > b.goal ? 130 : -130)); if (b.t < 0.05) jump(); }
    else if (b.mode === 'fistWarn' && b.t < 0.5) go(b.aim + (p.x > b.aim && b.aim < stage.x + 200 || b.aim < stage.x - 200 ? 110 : -110));
    else if (b.mode === 'scythe') { if (Math.abs(b.blade - p.x) < 120 && b.blade > p.x - 20) jump(); }
    else if (b.mode === 'rain' || rocks.length) { const near = rocks.find(r => Math.abs(r.goal - p.x) < 34); if (near) go(p.x + (p.x >= near.goal ? 60 : -60)); }
    for (const w of waves) if ((p.x - w.x) * w.d > 0 && Math.abs(p.x - w.x) < 46) jump();
    const m = b.mode, h0 = b.hits + b.phase * 2; byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 2 !== h0) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, mode: boss.mode, hp: p.hp, taken, hurtBy, seen: Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, +v.toFixed(1)])), log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
