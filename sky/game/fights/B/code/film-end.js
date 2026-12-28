// Steal his thunder, end. Only keyboard input after the opening pose.
window.FILM = {
  scene: 'boss3', secs: 9.4, zoom: 1.02, high: .66, 
  go() {
    window.takeStart = null; clearRoad(); units.length = 0; held.clear(); devBoss(3); arrows = []; p.x = boss.x + (-283); p.vx = 0; boss.face = -1;
    boss.call = 99; p.hp = K.maxHp; boss.hits = 1; boss.turn = 1;
    castThunder(); p.x = boss.x + (-354);
    for (let t = 0; t < 5.31; t += STEP) step(STEP);
    views.snap = true;
  },
  step(t) {
    window.takeStart ??= t; t -= window.takeStart;
    if (once(t, 0.64)) key('down', 'ArrowRight'); if (once(t, 0.77)) key('up', 'ArrowRight');
    if (once(t, 6.56)) key('down', 'KeyD'); if (once(t, 7.77)) key('up', 'KeyD');
  }
};
