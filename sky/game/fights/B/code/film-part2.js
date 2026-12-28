// Steal his thunder, part2. Only keyboard input after the opening pose.
window.FILM = {
  scene: 'boss2', secs: 15.3, zoom: 1.02, high: .66, 
  go() {
    window.takeStart = null; clearRoad(); units.length = 0; held.clear(); devBoss(2); arrows = []; p.x = boss.x + (214); p.vx = 0; boss.face = 1;
    boss.call = 99; p.hp = K.maxHp;
    castThunder();
    views.snap = true;
  },
  step(t) {
    window.takeStart ??= t; t -= window.takeStart;
    if (once(t, 3.48)) key('down', 'KeyW'); if (once(t, 3.97)) key('up', 'KeyW');
    if (once(t, 3.5)) key('down', 'KeyD'); if (once(t, 4.52)) key('up', 'KeyD');
    if (once(t, 5.13)) key('down', 'ArrowLeft'); if (once(t, 5.3)) key('up', 'ArrowLeft');
    if (once(t, 6.39)) key('down', 'KeyA'); if (once(t, 10.64)) key('up', 'KeyA');
    if (once(t, 6.48)) key('down', 'KeyW'); if (once(t, 6.99)) key('up', 'KeyW');
    if (once(t, 12.64)) key('down', 'KeyA'); if (once(t, 12.88)) key('up', 'KeyA');
    if (once(t, 14.11)) key('down', 'ArrowRight'); if (once(t, 14.23)) key('up', 'ArrowRight');
  }
};
