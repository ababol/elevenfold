// Steal his thunder. First the ricochet, then the crossing, the pair and the overload.
window.FILM = {
  scene: 'boss1', secs: 25, zoom: 1.02, high: .66, 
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
  },
  cuts: [
{
  at: 6.92, scene: 'boss2', 
  go() {
    window.takeStart = null; clearRoad(); units.length = 0; held.clear(); devBoss(2); arrows = []; p.x = boss.x + (214); p.vx = 0; boss.face = 1;
    boss.call = 99; p.hp = K.maxHp; boss.hits = 1; boss.turn = 0;
    castThunder(); p.x = boss.x + (214);
    for (let t = 0; t < 1.82; t += STEP) step(STEP);
    views.snap = true;
  },
  step(t) {
    window.takeStart ??= t; t -= window.takeStart;
    if (once(t, 1.65)) key('down', 'KeyW'); if (once(t, 2.1)) key('up', 'KeyW');
    if (once(t, 1.68)) key('down', 'KeyD'); if (once(t, 2.67)) key('up', 'KeyD');
    if (once(t, 3.25)) key('down', 'ArrowLeft'); if (once(t, 3.39)) key('up', 'ArrowLeft');
    if (once(t, 4.18)) key('down', 'KeyA'); if (once(t, 5.7)) key('up', 'KeyA');
  }
},
{
  at: 14.58, scene: 'boss3', 
  go() {
    window.takeStart = null; clearRoad(); units.length = 0; held.clear(); devBoss(3); arrows = []; p.x = boss.x + (-285); p.vx = 0; boss.face = -1;
    boss.call = 99; p.hp = K.maxHp; boss.hits = 1; boss.turn = 1;
    castThunder(); p.x = boss.x + (-341);
    for (let t = 0; t < 2.31; t += STEP) step(STEP);
    views.snap = true;
  },
  step(t) {
    window.takeStart ??= t; t -= window.takeStart;
    if (once(t, 3.12)) key('down', 'ArrowRight'); if (once(t, 3.24)) key('up', 'ArrowRight');
    if (once(t, 9.01)) key('down', 'KeyD'); if (once(t, 10.24)) key('up', 'KeyD');
  }
}
  ]
};
