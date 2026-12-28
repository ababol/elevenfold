// Sella takes the first double clap and rolls through the second.
window.FILM={
  scene:'red', secs:18, zoom:1.48, high:.69,
  go() {
    if(clock.red || clock.bloody) {
      for(let i=0;i<7/STEP;i++) {p.hp=9; clearRoad(); step(STEP);}
    }
    clearRoad();
    units.length=arrows.length=0;
    p.x=edge(1)+332;
    p.vx=0;
    for(let i=0;i<2/STEP;i++) {clearRoad(); step(STEP);}
    p.hp=5;
    p.face=1;
    views.snap=true;
    clock.t=-16;
  },
  step(t) {
    clock.queue.length=0;
    for(let i=mobs.length-1;i>=0;i--) if(!mobs[i].elite) mobs.splice(i,1);
    if(once(t,.1)) spawnMob('elite',p.x+108,{elite:true,wave:true,awake:true,mode:'arrive',t:1.8,wait:9,hp:4,max:4});
    const m=mobs[0];
    if(m) m.wait=t>4.5 && t<12 ? 0 : 9;
    if(once(t,2.96)) key('down','KeyD');
    if(once(t,3.04)) key('up','KeyD');
    if(once(t,4.1)) key('down','KeyA');
    if(once(t,4.5)) key('up','KeyA');
    if(once(t,4.55)) key('down','KeyD');
    if(once(t,4.65)) key('up','KeyD');
    if(once(t,13) || once(t,14.55)) key('down','Space');
    if(once(t,13.1) || once(t,14.65)) key('up','Space');
    if(once(t,13.27)) key('down','KeyA');
    if(once(t,14.13)) key('up','KeyA');
    if(once(t,14.23)) key('down','KeyD');
    if(once(t,14.34)) key('up','KeyD');
    if(once(t,15.57) || once(t,16.08)) key('down','ArrowRight');
    if(once(t,15.69) || once(t,16.23)) key('up','ArrowRight');
  }
};
