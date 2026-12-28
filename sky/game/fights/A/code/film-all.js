// Shoot with the ordinary controls. The edit points use a pre-roll of the same play.
{
  function take(part, start, trim = 0) {
    let last, elapsed, fired, jumped, delay;
    function hold(code, on) {
      if (held.has(code) !== on) key(on ? 'down' : 'up', code);
    }
    function play(t, dt) {
      const b = boss, m = b.mode, age = b.long - b.t;
      if (last !== m) { last = m; elapsed = 0; fired = jumped = false; }
      elapsed += dt;
      delay -= dt;
      if (elapsed < .19) return;
      hold('ArrowUp',false); hold('ArrowLeft',false); hold('ArrowRight',false);
      const side = b.hits ? 1 : -1;
      let target = p.x - b.x;
      if (m === 'fallen') {
        if (b.crumble < 4.8) target = b.crumble > 1.6 ? -292 : -124;
      } else if (b.phase === part) {
        if (part === 1) {
          if (m === 'lift' && !b.sweep && age > .95) target = 31;
          if (m === 'ruffled' && age > .7) target = 187;
          if (m === 'lift' && b.sweep && age > 1.2) target = 107;
          if (m === 'sweep') target = -7;
        } else if (part === 2) {
          if (m === 'comb' && age > .89) target = -side * 87;
          if (m === 'ruffled' && age > .68) target = -198;
        } else {
          if (m === 'rain' || m === 'shower') target = b.gap * ZEUS.step;
          if (m === 'part' || m === 'peek') target = -side * 148;
        }
        if (m === 'spent' && (b.sweep || part === 2)) target = b.sweep ? -7 : side * 4;
        if (!jumped && p.ground && (m === 'comb' && b.t < .43 || m === 'sweep')) {
          hold('KeyW',true); jumped = true; delay = .49;
        }
        if (!fired && p.ground && (m === 'spent' && age > 1.38 || m === 'peek' && age > 1.26)) {
          const i = part === 3 ? (b.hits ? 4 : 5) : b.lock;
          hold(cuffX(i) < p.x ? 'ArrowLeft' : 'ArrowRight',true);
          if (part === 3) hold('ArrowUp',true);
          fired = true;
        }
      }
      if (delay <= 0) hold('KeyW',false);
      const d = target + b.x - p.x;
      hold('KeyD',d > 11); hold('KeyA',d < -11);
    }
    function go() {
      clearRoad(); units.length = 0;
      devBoss(part);
      p.x = boss.x + [-1,-165,197,-210][part];
      p.face = part === 2 ? -1 : 1;
      delay = 0; last = '';
      liftLock();
      for (let n = 0; n < trim * 60; n++) {
        play(n / 60, 1 / 60);
        step(STEP); step(STEP);
      }
    }
    return {scene:'boss' + part, at:start, go, step:play};
  }
  window.FILM = {secs:25, zoom:1, high:.5, ...take(1,0), cuts:[take(2,5.0),take(3,10.3),take(3,17.4,14.05)]};
}
