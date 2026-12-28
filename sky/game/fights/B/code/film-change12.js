// Steal his thunder, change12. Only keyboard input after the opening pose.
window.FILM = {
  scene: 'boss1', secs: 7.6, zoom: 1.02, high: .66, 
  go() {
    window.takeStart = null; clearRoad(); units.length = 0; held.clear(); devBoss(1); arrows = []; p.x = boss.x + (247); p.vx = 0; boss.face = 1;
    boss.call = 99; p.hp = K.maxHp; boss.hits = 1; boss.turn = 1; boss.broken = -1;
    castThunder(); p.x = boss.x + (340);
    for (let t = 0; t < 2.95; t += STEP) step(STEP);
    views.snap = true;
  },
  step(t) {
    window.takeStart ??= t; t -= window.takeStart;
    if (once(t, 0.75)) key('down', 'ArrowLeft'); if (once(t, 0.91)) key('up', 'ArrowLeft');
    if (once(t, 2.26)) key('down', 'KeyA'); if (once(t, 5.63)) key('up', 'KeyA');
    if (once(t, 2.53)) key('down', 'KeyW'); if (once(t, 3.07)) key('up', 'KeyW');
  }
};
