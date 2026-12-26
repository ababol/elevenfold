// How the test player fights the Net Kraken: steps in the arm it plants, jumps over its rushes, shoots the eye when it is open. god: it can't die. slow: seconds before it sees what the Kraken does.
function fight(from, god, slow = 0) {
  devJump(from); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } p.x = 5240; p.hp = K.maxHp; const seen = {}, hurtBy = {}, log = []; let hp = p.hp, t = 0, taken = 0, react = 0, last = '', shotAt = -9, jumpAt = -9; stats.time = 0;
  const go = (x, by = 6) => { const d = x - p.x; if (Math.abs(d) > by) held.add(d > 0 ? 'KeyD' : 'KeyA'); return Math.abs(d) <= by + 3; }, jump = () => { press('KeyW'); held.add('KeyW'); jumpAt = t; };
  const fire = (x, y) => { if (t - shotAt < 0.4 || !p.arrows || p.aim) return; shotAt = t; if (y) shootAt(y < 0 ? 'ArrowUp' : 'ArrowDown'); if (x) shootAt(x > 0 ? 'ArrowRight' : 'ArrowLeft'); };
  for (; t < 240 && state === 'play' && boss.mode !== 'fallen'; t += STEP) {
    const b = boss; if (god) p.hp = K.maxHp; hp = p.hp; if (b.mode !== last) { react = slow; last = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP; seen[b.mode] = (seen[b.mode] || 0) + STEP;
    held.clear(); const e = eyeOf(), open = b.open > 0.5 && b.shut <= 0, high = SEA - p.y, planted = arrows.filter(a => a.mode === 'planted').sort((q, r) => r.y - q.y), level = Math.abs(e.y - (p.y - 20)) < 22;
    const slam = b.slams.find(s => !s.hit && s.t < 0.42 && Math.abs(s.x - p.x) < 44), ink = rocks.find(r => Math.hypot(r.x - p.x, r.y - p.y + 19) < 46), low = sweeps.find(w => p.x < w.x && w.x - p.x < 50), foe = mobs.filter(m => Math.abs(m.x - p.x) < 170).sort((q, r) => Math.abs(q.x - p.x) - Math.abs(r.x - p.x))[0];
    if (react > 0) {} else if (slam) { if (p.dodgeWait <= 0) { press('Space'); p.dodgeDir = p.x < slam.x ? -1 : 1; } go(slam.x + (p.x < slam.x ? -80 : 80)); }
    else if (ink && p.catching <= 0 && p.missed <= 0) press('KeyS');
    else if (low && p.ground) jump();
    else if (b.mode === 'dash') { if (p.ground && Math.sign(p.x - b.hx) === -b.side && Math.abs(b.hx - b.side * 42 - p.x) < 150) jump(); else if (!p.ground) held.add('KeyW'); }
    else if (b.mode === 'press') { const dx = e.x - p.x, dy = p.y - 20 - e.y; go(e.x - Math.sign(dx || 1) * dy); if (open && Math.abs(Math.abs(dx) - dy) < 26) fire(Math.sign(dx), -1); }
    else if (b.mode === 'climb' || b.mode === 'plant') { // foot: the side of the arm she climbs on; one step in the arm, then its top or the next step, then the eye
      const side = b.phase === 3 ? 1 : -1, foot = b.post.x + side * 38; if (level && open && high > 60) fire(1, 0);
      if (p.on?.boss) { if (!level && t - jumpAt > 0.4 && (b.phase === 3 || planted.length)) jump(); }
      else if (p.ground) { if (go(foot, 5) && b.mode === 'climb' && t - jumpAt > 0.3) jump(); }
      else { held.add('KeyW'); const step = planted.find(a => a.up > high + 24 && a.up < high + 130); if (step || high > 100) go(armX(Math.min(high, armTop())) + side * (b.phase === 3 ? 34 : 22), 3); if (!step && high > 55 && high < (b.phase === 3 ? 210 : 105) && p.vy > -170) fire(-side, 0); if (p.vy > -60 && p.jumps > 0 && high < 200) jump(); }
    } else {
      if (foe && Math.abs(foe.y - p.y) < 40) fire(Math.sign(foe.x - p.x) || 1, 0); const lost = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 260); go(lost && p.arrows < 4 ? lost.x : b.x - 330, 10);
    }
    const m = b.mode, h0 = b.hits + b.phase * 2; byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 2 !== h0) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), gate: boss.mode === 'fallen', phase: boss.phase, mode: boss.mode, hp: p.hp, taken, hurtBy, seen, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
