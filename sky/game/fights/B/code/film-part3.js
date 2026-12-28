// Steal his thunder, part3. Only keyboard input after the opening pose.
window.FILM = {
  scene: 'boss3', secs: 15.6, zoom: 1.02, high: .66, 
  go() {
    window.takeStart = null; clearRoad(); units.length = 0; held.clear(); devBoss(3); arrows = []; p.x = boss.x + (-285); p.vx = 0; boss.face = -1;
    boss.call = 99; p.hp = K.maxHp;
    castThunder();
    views.snap = true;
  },
  step(t) {
    window.takeStart ??= t; t -= window.takeStart;
    if (once(t, 1.25)) key('down', 'KeyA'); if (once(t, 1.74)) key('up', 'KeyA');
    if (once(t, 5.68)) key('down', 'ArrowRight'); if (once(t, 5.82)) key('up', 'ArrowRight');
    if (once(t, 7.06)) key('down', 'KeyD'); if (once(t, 11.38)) key('up', 'KeyD');
    if (once(t, 8.56)) key('down', 'KeyW'); if (once(t, 9)) key('up', 'KeyW');
    if (once(t, 14.97)) key('down', 'ArrowLeft'); if (once(t, 15.09)) key('up', 'ArrowLeft');
  }
};
