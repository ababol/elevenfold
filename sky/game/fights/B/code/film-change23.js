// Steal his thunder, change23. Only keyboard input after the opening pose.
window.FILM = {
  scene: 'boss2', secs: 8.1, zoom: 1.02, high: .66, 
  go() {
    window.takeStart = null; clearRoad(); units.length = 0; held.clear(); devBoss(2); arrows = []; p.x = boss.x + (-218); p.vx = 0; boss.face = -1;
    boss.call = 99; p.hp = K.maxHp; boss.hits = 1; boss.turn = 1;
    castThunder(); p.x = boss.x + (-367);
    for (let t = 0; t < 4.15; t += STEP) step(STEP);
    views.snap = true;
  },
  step(t) {
    window.takeStart ??= t; t -= window.takeStart;
    if (once(t, 0.76)) key('down', 'ArrowRight'); if (once(t, 0.92)) key('up', 'ArrowRight');
    if (once(t, 2.03)) key('down', 'KeyD'); if (once(t, 3.1)) key('up', 'KeyD');
  }
};
