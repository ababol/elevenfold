// Two dives on the same road. On the second, jump after the shadow stops.
function road() {
  const n=clock.red || clock.bloody ? 7/STEP : 0;
  for(let i=0;i<n;i++) { p.hp=9; mobs=[]; step(STEP); }
  clearRoad();
  arrows=[];
  p.x=edge(1)+950;
  p.vx=0; p.hp=5; p.face=1;
  // Let the normal follow camera reach the meadow before the entrance.
  for(let i=0;i<2/STEP;i++) { clearRoad(); step(STEP); }
  clock.t=-16; // Keep the quiet part of the night through the drop.
  views.snap=true;
}
window.FILM={scene:'red', secs:18, zoom:1.35, high:.73, go:road, step(t,dt) {
  clock.queue.length=0;
  for(let i=mobs.length-1;i>=0;i--) if(!mobs[i].elite) mobs.splice(i,1);
  if(once(t,.1)) spawnMob('elite',p.x+119,{elite:true,wave:true,awake:true,mode:'arrive',t:1.8,wait:9,hp:2,max:2});
  const m=mobs[0];
  // The shared driver clears the clock before the pose ends. Keep the
  // last harmless grounded pose through recovery so move() stays finite.
  if(m?.mode==='special' && BIG.until<BIG.time && m.at+dt+STEP>BIG.until)
    m.at=BIG.until-dt-STEP;
  if(m) m.wait=t<5 || t>12 ? 9 : 0;
  if(once(t,8.94)) key('down','KeyA');
  if(once(t,9.81)) key('up','KeyA');
  if(once(t,9.94)) key('down','KeyD');
  if(once(t,10.05)) key('up','KeyD');
  if(once(t,13.29)) {
    key('down','KeyA');
    key('down','KeyW');
  }
  if(once(t,13.61)) {
    key('up','KeyW');
    key('up','KeyA');
  }
  if(once(t,13.93)) key('down','KeyD');
  if(once(t,14.02)) key('up','KeyD');
  if(once(t,15.64)) key('down','ArrowRight');
  if(once(t,15.73)) key('up','ArrowRight');
}};
