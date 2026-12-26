// How the test player fights the Long Whisker, part by part. god: it can't die. slow: seconds before it sees what the boss does.
function fight(from, god, slow = 0) {
  devJump(from); units = []; if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } p.x = boss.x - 170; const part = boss.phase, seen = {}, hurtBy = {}, log = []; let t = 0, taken = 0, react = 0, last = '', shotAt = -9; stats.time = 0;
  for (; t < 240 && state === 'play' && !gate && boss.phase === part; t += STEP) {
    const b = boss; if (god) p.hp = K.maxHp; let hp = p.hp; for (const w of town.walls) w.hp = w.max; if (b.mode !== last) { react = slow; last = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP; seen[b.mode] = (seen[b.mode] || 0) + STEP;
    held.clear(); const dx = p.x - b.x, side = Math.sign(dx) || -1, d = Math.abs(dx), front = dx * b.face > 0, m = mouthAt(), aware = react <= 0, go = x => { if (Math.abs(p.x - x) > 10) held.add(x > p.x ? 'KeyD' : 'KeyA'); }, jump = () => { if (p.ground || p.jumps > 0 && p.vy > -40) press('KeyW'); held.add('KeyW'); };
    const can = t - shotAt > 0.18 && p.arrows > 0 && !p.aim && p.cooldown <= 0, fire = (...keys) => { if (!can) return; shotAt = t; held.clear(); for (const k of keys) shootAt(k); }, at = side > 0 ? 'ArrowLeft' : 'ArrowRight';
    if (!aware) {}
    else if (b.shape === 2 && ['inhale', 'lying', 'gulp'].includes(b.mode)) { const far = (p.x - m.x) * b.face; if (far < 40) go(m.x + b.face * 90); else if (b.mode === 'inhale') { if (far < 80) go(p.x + b.face * 60); fire(...(m.y < p.y - 45 && far < 90 ? ['ArrowUp', at] : [at])); } else { if (far > 130) go(m.x + b.face * 90); else fire(at); } }
    else if (['suck', 'gulp'].includes(b.mode)) { if (b.mode === 'suck' && d < 150) go(p.x + side * 60); else if (d > 210) go(b.x + side * 150); if (front && d > 60) fire(at); }
    else if (b.mode === 'rake') { const r = rakeAt(), dir = (r.n % 2 ? -1 : 1) * b.face; if ((p.x - r.x) * dir > 0 && (p.x - r.x) * dir < 48) jump(); }
    else if (['dropWarn', 'drop'].includes(b.mode)) go(b.x + side * 170);
    else if (b.mode === 'lash' || b.mode === 'lashWarn' && b.t < 0.12) { if (d < 230) jump(); }
    else if (b.mode === 'under' && Math.abs(b.to - p.x) < 100) go(b.to + (Math.sign(p.x - b.to) || 1) * 160);
    else if (flames.some(f => Math.abs(f.x - p.x) < 30)) go(p.x + side * 50);
    else if (rocks.some(r => Math.abs(r.goal - p.x) < 26 && r.y > 190)) press('KeyS');
    else go(b.x + side * 135);
    if (strokes.some(s => (p.x - s.x) * s.d > 0 && (p.x - s.x) * s.d < 60 && s.y > p.y - 36) || waves.some(w => (p.x - w.x) * w.d > 0 && Math.abs(p.x - w.x) < 50)) jump();
    const foe = mobs.filter(o => Math.abs(o.x - p.x) < 160)[0]; if (foe && !mouthOpen()) fire(foe.x > p.x ? 'ArrowRight' : 'ArrowLeft');
    const mode = b.mode, h0 = b.hits; byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[mode] = (hurtBy[mode] || 0) + 1; } if (boss.hits !== h0) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), gate: !!gate || boss.phase > part, taken, hurtBy, seen, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
