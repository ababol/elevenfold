// How the test player fights the Master of Tongs. god: it can't die. slow: seconds before it sees what the boss does.
function fight(from, god, slow = 0) {
  devJump(from); if (boss.mode === 'roam') { p.x = boss.x - 330; boss.lit = 1; wakeBoss(); } p.hp = K.maxHp; const hurtBy = {}, log = []; let t = 0, taken = 0, react = 0, lastMode = '', jumped = -9, shot = -9; stats.time = 0;
  const go = x => { held.delete('KeyA'); held.delete('KeyD'); if (Math.abs(p.x - x) > 8) held.add(x > p.x ? 'KeyD' : 'KeyA'); return Math.abs(p.x - x) < 14; }, jump = () => { if (t - jumped < 0.12 || !(p.ground || p.jumps > 0)) return; jumped = t; press('KeyW'); held.add('KeyW'); }, fire = key => { if (t - shot < 0.25 || p.aim || p.cooldown > 0 || !p.arrows) return; shot = t; shootAt(key); };
  const inFire = (at, side) => { const there = go(at), up = GROUND_Y - p.y; if (p.ground && there && up < 10) jump(); else if (!p.ground && p.vy > -60 && p.jumps > 0 && up < 178) jump(); if (up + 20 > CRANE.fire - (sagging() ? CRANE.sag : CRANE.slit) && up + 20 < CRANE.fire + CRANE.slit && Math.abs(p.x - at) < 60) fire(side > 0 ? 'ArrowLeft' : 'ArrowRight'); };
  // Part one: two arrows in the log are steps, its flat top is level with the fire.
  const climb = () => {
    const b = boss, lx = logX(), here = GROUND_Y - p.y, side = Math.sign(p.x - lx) || b.face, on = p.on?.boss, steps = arrows.filter(a => inWood(a) && a.log?.boss).map(a => ({x: a.x - Math.cos(a.a) * 9, up: GROUND_Y - a.y})).sort((a, q) => a.up - q.up), next = steps.find(s => s.up > here + 8 && s.up < here + 115);
    if (p.on?.crown) { go(lx + b.face * 4); if (b.open && b.shut <= 0) fire(b.face > 0 ? 'ArrowLeft' : 'ArrowRight'); return; }
    if (b.mode === 'grabWarn' && b.t < 0.45 && !on) return void go(p.x + (p.x > b.reachX ? 60 : -60));
    if (here > 70 && p.ground || here > 92) { go(lx); if (p.ground || p.vy > -60) jump(); return; }
    if (next) { const there = Math.abs(p.x - next.x) < 40; go(next.x); if (there && (p.ground || p.vy > -40)) jump(); return; }
    const at = lx + side * 62; if (go(at) || on) { p.face = -side; const low = steps.some(s => Math.abs(s.up - 50) < 26); if (!low) { if (p.ground && here < 5) jump(); if (here > 22) fire(side > 0 ? 'ArrowLeft' : 'ArrowRight'); } else { if (p.ground) jump(); if (here > 60) fire(side > 0 ? 'ArrowLeft' : 'ArrowRight'); } }
  };
  for (; t < 240 && state === 'play' && !gate; t += STEP) {
    const b = boss, s = b.saw; if (god) p.hp = K.maxHp; const hp = p.hp, m = b.mode, h0 = b.hits + b.phase * 4; for (const w of town.walls) w.hp = w.max; p.tapKey = '';
    if (m !== lastMode) { react = slow; lastMode = m; log.push([+t.toFixed(1), b.phase, m]); } react -= STEP;
    if (react <= 0) {
      held.delete('KeyW'); if (!p.ground) held.add('KeyW'); held.delete('KeyA'); held.delete('KeyD');
      if (b.phase === 1 && m === 'stagger') inFire(b.x + b.face * 95, b.face);
      else if (b.phase === 1) climb();
      else if (b.open) { const side = b.phase === 3 ? Math.sign(p.x - b.x) || 1 : b.face; inFire(b.x + side * (b.phase === 3 ? 78 : 95), side); }
      else if (m === 'cutWarn' || m === 'cut') { if (Math.abs(p.x - b.spot) < 125) { const d = Math.sign(p.x - b.spot) || b.face; go(p.x + (d * b.face < 0 && Math.abs(b.spot - b.x) < 200 ? b.face : d) * 60); } }
      else if (m === 'rollWarn') go(b.x + b.face * 300);
      else if (m === 'roll') { const d = (p.x - s.x) * s.dir; if (d > 0 && d < 175 && (p.ground || p.vy > -40)) jump(); if (d < 160 && d > -60) held.add(s.dir > 0 ? 'KeyA' : 'KeyD'); }
      else if (m === 'punchWarn') { if (b.t < 0.45) go(p.x + (p.x > b.x ? -60 : 60)); }
      else if (m === 'sweepWarn') go(b.x);
      else if (m === 'sweep') { if (sweepAt(1 - b.t / TUNE.boss.sweep) - Math.abs(p.x - b.x) < 75 && p.ground) jump(); }
      else if (m === 'swingWarn') go(b.x - b.ram.side * 60);
      else if (m === 'swing') { const r = b.ram, d = (p.x - r.x) * r.dir; if (d > 0 && d < 230 && p.ground || !p.ground && p.jumps > 0 && p.vy > -30 && d > -90) jump(); }
      for (const w of waves) if ((p.x - w.x) * w.d > 0 && Math.abs(p.x - w.x) < 46 && p.ground) jump();
      const foe = mobs.find(m => Math.abs(m.x - p.x) < 110 && Math.abs(m.y - p.y) < 50); if (foe && !b.open && p.ground && !p.on?.boss) fire(foe.x > p.x ? 'ArrowRight' : 'ArrowLeft');
    }
    byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 4 !== h0) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), gate: !!gate, taken, hurtBy, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
