// The White Bull. Sella takes the first storm, runs out of the second, then turns to shoot.
window.FILM = {
  scene: 'red', secs: 18, zoom: 1.41, high: .7,
  go() {
    if (clock.red || clock.bloody) {
      for (let i=0;i<7/STEP;i++) { p.hp=9; mobs=[]; step(STEP); }
    }
    clearRoad();
    units=[];
    arrows=[];
    p.x=edge(1)+332;
    p.vx=0;
    for (let i=0;i<2/STEP;i++) { clearRoad(); step(STEP); }
    p.hp=5;
    p.face=1;
    views.snap=true;
    clock.t=-16;
  },
  step(t) {
    clock.queue.length=0;
    for (let i=mobs.length-1;i>=0;i--) if (!mobs[i].elite) mobs.splice(i,1);
    if (once(t,.18)) spawnMob('elite',p.x+108,{elite:true,wave:true,awake:true,mode:'arrive',t:1.8,wait:9,hp:4,max:4});
    const m=mobs[0];
    if (m) m.wait=t>4.5 ? 0 : 9;
    if (once(t,8.96)) key('down','KeyD');
    if (once(t,9.79)) key('up','KeyD');
    if (once(t,10)) key('down','KeyA');
    if (once(t,10.1)) key('up','KeyA');
    if (once(t,12.02)) key('down','KeyA');
    if (once(t,12.83)) key('down','Space');
    if (once(t,12.93)) key('up','Space');
    if (once(t,13.98)) key('up','KeyA');
    if (once(t,15.23) || once(t,15.87)) key('down','ArrowRight');
    if (once(t,15.39) || once(t,16.09)) key('up','ArrowRight');
  }
};
