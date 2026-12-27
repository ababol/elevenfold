// How the test player fights the Root Hydra: from where it stands, three arrows in the three directions of its heads while they breathe in. god: it can't die. slow: seconds before it sees what the hydra does. hand: seconds between two key presses.
function fight(from, god, slow = 0, hand = 0.16) {
  devJump(from); if (!awake()) { boss.lit = 1; wakeBoss(); } p.x = boss.x - 330; p.hp = K.maxHp; const hurtBy = {}, log = []; let t = 0, taken = 0, react = 0, lastMode = '', shotAt = -9, n = 0; stats.time = 0;
  const key = (c, on) => { if (!on) held.delete(c); else if (!held.has(c)) { press(c); held.add(c); } }, shoot = (...keys) => { shotAt = t; if (keys.length === 1) return shootAt(keys[0]); shootAt(keys[0]); held.add(keys[0]); shootAt(keys[1]); held.delete(keys[0]); }; let jumped = -9; const jump = () => { if (!p.ground) return; jumped = t; press('KeyW'); held.add('KeyW'); }; // a high jump: the key stays down
  const ways = [['ArrowRight', 1, 0], ['ArrowLeft', -1, 0], ['ArrowUp', 0, -1], ['ArrowRight+ArrowUp', 0.7, -0.7], ['ArrowLeft+ArrowUp', -0.7, -0.7]];
  for (; t < 300 && state === 'play' && !gate; t += STEP) {
    const b = boss, T = TUNE.boss; if (god) p.hp = K.maxHp; for (const w of town.walls) w.hp = w.max; if (b.mode !== lastMode) { react = slow; lastMode = b.mode; log.push([+t.toFixed(1), b.phase, b.mode]); } react -= STEP;
    if (n++ % 6 === 0 && react <= 0) {
      for (const k of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'KeyS', 'KeyW']) held.delete(k); const wave = waves.find(w => Math.abs(w.x - p.x) < 60 && Math.sign(p.x - w.x) === w.d), rock = rocks.find(r => Math.abs(r.goal - p.x) < 26 && r.y > 150); if (wave) jump(); else if (t - jumped < 0.4) held.add('KeyW'); if (rock) dodge(p.x > rock.goal ? 1 : -1);
      const bite = b.mode === 'bite' && b.bites.find(q => !q.done && q.at < 0.1 && Math.abs(q.x - p.x) < 40); if (bite) dodge(p.x < b.x ? -1 : 1); if (b.mode === 'sweep' && Math.abs(sweepAt() - p.x) < 80) jump(); const ray = b.mode === 'beam' || b.mode === 'beamWarn' && b.t < T.aimed ? b.beam : null;
      const foe = mobs.filter(m => Math.abs(m.x - p.x) < 120).sort((u, v) => Math.abs(u.x - p.x) - Math.abs(v.x - p.x))[0], lost = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 260), calmNow = b.mode === 'stoop' || b.breathing, x = ray && Math.abs(ray.x - p.x) < 90 ? p.x + (Math.sign(p.x - ray.x) || (p.x < b.x ? -1 : 1)) * 60 : p.arrows < 5 && lost && !b.breathing ? lost.x : calmNow ? b.open.x : p.x;
      key('KeyD', x - p.x > 6); key('KeyA', x - p.x < -6);
      if (t - shotAt > hand && p.arrows) {
        const left = b.heads.filter(h => !h.cut), flying = arrows.filter(a => a.mode === 'fly').length, h = left.sort((q, r) => Math.hypot(q.x - p.x, q.y - p.y) - Math.hypot(r.x - p.x, r.y - p.y))[flying % Math.max(1, left.length)];
        if (b.breathing && h && (left.length < 3 || flying || p.arrows >= 3 && b.t > 0.7)) { const dx = h.x - p.x, dy = h.y - p.y + 20, l = Math.hypot(dx, dy); shoot(...ways.map(w => [w[0], (w[1] * dx + w[2] * dy) / l]).sort((q, r) => r[1] - q[1])[0][0].split('+')); }
        else if (foe && !calmNow && p.arrows > 3 && t - shotAt > 0.45) shoot(foe.x > p.x ? 'ArrowRight' : 'ArrowLeft');
      }
    }
    const hp = p.hp, m = b.mode, hits = b.hits + b.phase * 9; byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[m] = (hurtBy[m] || 0) + 1; } if (b.hits + b.phase * 9 !== hits) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, cuts: boss.cuts, taken, hurtBy, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
