// How the test player fights the White Archer. god: it can't die. slow: how much later it decides, in seconds. It misses some of her arrows on purpose.
function fight(from, god, slow = 0) {
  devJump(from); if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } p.x = boss.x - 360; p.hp = K.maxHp; const seen = {}, hurtBy = {}, log = [], known = new Set(), EVERY = Math.round((0.1 + slow) / STEP); let t = 0, taken = 0, last = '', since = 0, shotAt = -9, met = null; stats.time = 0;
  const key = (c, on) => { if (on) { if (!held.has(c)) { press(c); held.add(c); } } else held.delete(c); }, go = x => { const d = x - p.x; key('KeyD', d > 8); key('KeyA', d < -8); }, jump = () => { if (p.ground) { press('KeyW'); held.add('KeyW'); } }, away = d => { if (p.dodgeWait <= 0 && p.dodge <= 0) dodge(d); };
  const fire = (x, y) => { const dx = x - p.x, dy = y - p.y + 20; if (now - shotAt < 0.36 || !p.arrows) return; shotAt = now; if (Math.abs(dy) > Math.abs(dx) * 0.45) shootAt(dy < 0 ? 'ArrowUp' : 'ArrowDown'); if (Math.abs(dx) > Math.abs(dy) * 0.4) shootAt(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); };
  for (let i = 0; t < 300 && state === 'play' && !gate; t += STEP, i++) {
    const b = boss; if (god) p.hp = K.maxHp; const hp = p.hp, mode = `${b.form}:${b.mode}`; seen[mode] = (seen[mode] || 0) + STEP; if (mode !== last) { last = mode; since = t; log.push([+t.toFixed(1), mode]); }
    if (i % EVERY === 0) {
      p.tapKey = ''; const up = held.has('KeyW') && !p.ground && p.vy < 0; held.delete('KeyW'); if (up) held.add('KeyW');
      const big = shots.filter(s => s.big).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], near_ = big ? Math.hypot(big.x - p.x, big.y - p.y + 20) : 1e9, gap = b.x - p.x, d = Math.sign(gap) || 1, far = Math.abs(gap), m = maskAt(), open = b.mode === 'open' && t - since > 0.3;
      const hound = hounds.filter(h => h.mode !== 'out').sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0], foe = mobs.filter(m => Math.abs(m.x - p.x) < 150).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      if (big && !known.has(big) && near_ < 300) { known.add(big); met = Math.random() < 0.7 ? big : null; }
      if (big && met === big && near_ < 240) { go(p.x); fire(big.x, big.y); }
      else if (big && near_ < 70) { if (big.cypress) jump(); else away(-Math.sign(big.vx)); }
      else if (open && b.form === 'stag') { // up the antlers, two steps at a time
        const steps = formSteps(), on = p.on?.stair || 0, goal = steps[on < 2 ? 1 : 3], x = goal && goal.x + 17;
        if (on >= 4 || p.y < GROUND_Y - 118) { go(p.x); fire(m.x, m.y); } else if (goal) { go(x); if (p.ground ? Math.abs(x - p.x) < 66 : p.vy < 0) { if (p.ground) press('KeyW'); held.add('KeyW'); } }
      } else if (open) { const at = Math.abs(m.x - p.x); if (at > 150) go(m.x - d * 120); else if (at < 70) go(m.x - d * 110); else { go(p.x); p.face = d; fire(m.x, m.y); } }
      else if (b.mode === 'gallop' && far < 130 && (p.x - b.x) * b.face > 0) away(-b.face);
      else if (rolls.some(w => Math.abs(w.x - p.x) < 60 && (p.x - w.x) * w.d > 0)) jump();
      else if (b.mode === 'rake' && Math.abs(b.rake - p.x) < 110) jump();
      else if (hound && Math.abs(hound.x - p.x) < 190) { fire(hound.x, hound.y - 20); if (Math.abs(hound.x - p.x) < 60 && hound.mode === 'leap') away(hound.d); }
      else if (rocks.some(r => Math.abs(r.goal - p.x) < 26 && r.y > 130)) away(d);
      else if (foe) { fire(foe.x, middle(foe)); if (Math.abs(foe.x - p.x) < 60 && foe.mode === 'warn') away(-Math.sign(foe.x - p.x) || 1); }
      else { const a = arrows.find(a => a.mode === 'stuck' && Math.abs(a.x - p.x) < 300); if (a && p.arrows < 3) go(a.x); else if (far < 150) go(b.x - d * 260); else go(far > 480 ? b.x : p.x); }
    }
    const h0 = b.hits + b.phase * 9; byItself(); step(STEP); if (p.hp < hp) { taken += hp - p.hp; hurtBy[mode] = (hurtBy[mode] || 0) + 1; } if (b.hits + b.phase * 9 !== h0) log.push([+t.toFixed(1), 'HIT']);
  }
  return {t: +t.toFixed(0), state, gate: !!gate, phase: boss.phase, mode: boss.mode, hp: p.hp, taken, hurtBy, seen, log};
}
FIGHTS = ['boss1', 'boss2', 'boss3'].map(id => [id, slow => fight(id, true, slow)]);
