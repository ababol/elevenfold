// Steal his thunder, part1. Only keyboard input after the opening pose.
window.FILM = {
  scene: 'boss1', secs: 14.7, zoom: 1.02, high: .66, 
  go() {
    window.takeStart = null; clearRoad(); units.length = 0; held.clear(); devBoss(1); arrows = []; p.x = boss.x + (-211); p.vx = 0; boss.face = -1;
    boss.call = 99; p.hp = K.maxHp;
    castThunder();
    views.snap = true;
  },
  step(t) {
    window.takeStart ??= t; t -= window.takeStart;
    if (once(t, 0.27)) key('down', 'ArrowUp'); if (once(t, 0.41)) key('up', 'ArrowUp');
    if (once(t, 0.27)) key('down', 'ArrowRight'); if (once(t, 0.41)) key('up', 'ArrowRight');
    if (once(t, 0.87)) key('down', 'KeyA'); if (once(t, 1.58)) key('up', 'KeyA');
    if (once(t, 3.44)) key('down', 'ArrowRight'); if (once(t, 3.55)) key('up', 'ArrowRight');
    if (once(t, 4.47)) key('down', 'KeyD'); if (once(t, 8.61)) key('up', 'KeyD');
    if (once(t, 4.83)) key('down', 'KeyW'); if (once(t, 5.28)) key('up', 'KeyW');
    if (once(t, 10.9)) key('down', 'ArrowLeft'); if (once(t, 11.06)) key('up', 'ArrowLeft');
  }
};
