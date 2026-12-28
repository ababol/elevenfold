// How the test player fights the Binding Griffin: it stands 215 px away, cuts the silk, waits until it bows its head, and gets out of the way of what it sees coming. god: it can't die. slow: seconds before it sees what the griffin does.
function fight(from, god, slow = 0) {
  devJump(from); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } units.length = 0; p.hp = K.maxHp; const seen = {}, hurtBy = {}, log = []; let t = 0, taken = 0, react = 0, mode = '', i = 0; stats.time = 0;
  const key = (c, on = true) => { if (!on) held.delete(c); else if (!held.has(c)) { press(c); held.add(c); } }, run = d => key(d > 0 ? 'KeyD' : 'KeyA'), shoot = d => shootAt(d > 0 ? 'ArrowRight' : 'ArrowLeft'), jump = () => { held.delete('KeyW'); key('KeyW'); }; let last = -9;
  const ready = () => p.arrows && t - last > 0.42, loose = d => { last = t; shoot(d); };
  function play() {
    const b = boss, dir = Math.sign(b.x - p.x) || 1, d = Math.abs(b.x - p.x), side = Math.sign(p.face) || 1; held.delete('KeyD'); held.delete('KeyA');
    if (waves.some(w => Math.abs(w.x - p.x) < 46 && (p.x - w.x) * w.d > 0) && p.ground) return jump();
    if (b.mode === 'pounceWarn' || b.mode === 'pounce' && b.t > 0.25) return run(-dir);
    if (onTower()) { // out of the red, then one arrow for each book
      const z = towerZones().find(z => Math.abs(p.x - z.x) < z.w + 10); if (z) return run(p.x >= z.x ? 1 : -1);
      const lost = arrows.find(a => a.mode === 'stuck' && !towerZones().some(z => Math.abs(a.x - z.x) < z.w)); if (p.arrows < 2 && lost) return run(lost.x - p.x);
      if (!towerTarget()) return; if (d < 70) return run(-dir); if (d > 300) return run(dir); if (side !== dir) return run(dir); if (ready()) loose(dir); return;
    }
    if (b.mode === 'stabWarn' && b.t < TUNE.boss.aimEnds && Math.abs(p.x - b.aim) < 44) return run(-dir);
    if (b.mode === 'stab') { const e = Math.sign(b.aim - p.x) || 1; if (Math.abs(b.aim - p.x) < 60) return run(-e); if (side !== e) return run(e); if (p.ground && ready()) loose(e); return; }
    const r = rocks.find(r => Math.abs(r.goal - p.x) < 24 && r.y > 150); if (r) return run(r.goal > p.x ? -1 : 1);
    if (shots.some(s => !s.ally && Math.abs(s.x - p.x) < 50 && Math.abs(s.y - p.y + 18) < 24) && i % 2) { press('KeyS'); }
    const f = mobs.filter(m => Math.abs(m.x - p.x) < 110).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (f && ready()) return loose(Math.sign(f.x - p.x));
    const a = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - b.x) > 125); if (p.arrows < 3 && a) return run(a.x - p.x); if (d < 190) return run(-dir); if (d > 255) return run(dir); if (side !== dir) return run(dir);
    if (!ready() || b.guard || /roar|pounce|turnHall|lampsOut/.test(b.mode)) return;
    // The holes in its pages can be ready before it bows; its beak is hit only while the head is down.
    const low = b.y - HEAD.down[b.phase - 1], silk = b.phase < 3 && between(p.x, beakX(b)).some(g => !holeAt(g, low, SILK.aim)), now_ = headDown() && Math.abs(beakY(b) - low) < 10; if (!silk && !now_) return;
    if (p.ground) loose(dir);
  }
  for (; t < 240 && state === 'play' && !gate; t += STEP, i++) {
    const b = boss, hp = god ? K.maxHp : p.hp, m = b.mode, h0 = b.hits + b.phase * 9; if (god) p.hp = K.maxHp; if (m !== mode) { react = slow; mode = m; log.push([+t.toFixed(1), b.phase, m]); } react -= STEP; seen[m] = (seen[m] || 0) + STEP;
    if (react <= 0 && i % 5 === 0) play(); if (!p.ground && p.vy > 0) held.delete('KeyW'); byItself(); step(STEP);
    if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 9 !== h0) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, mode: boss.mode, hp: p.hp, taken, hurtBy, seen: Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, +v.toFixed(1)])), log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
