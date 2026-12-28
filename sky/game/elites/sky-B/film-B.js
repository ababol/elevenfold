// Sella takes the first volley, then rolls through the two ground bolts in the second.
function road() {
  const n=clock.red || clock.bloody ? 7/STEP : 0;
  for(let i=0;i<n;i++) {p.hp=9; clearRoad(); step(STEP);}
  clearRoad();
  arrows.length=0;
  units.length=0;
  p.x=edge(1)+332;
  p.vx=0; p.face=1; p.hp=5;
  for(let i=0;i<2/STEP;i++) {clearRoad(); step(STEP);}
  clock.t=-16;
  views.snap=true;
}
window.FILM={scene:'red',secs:18,zoom:1.52,high:.68,go:road,step(t) {
  clock.queue.length=0;
  for(let i=mobs.length-1;i>=0;i--) if(!mobs[i].elite) mobs.splice(i,1);
  if(once(t,.1)) spawnMob('elite',p.x+119,{elite:true,wave:true,awake:true,mode:'arrive',t:1.8,wait:9,hp:2,max:2});
  const m=mobs[0];
  if(m) m.wait=t<5 || t>12 ? 9 : 0;
  if(once(t,4.52)) key('down','KeyA');
  if(once(t,4.91)) key('up','KeyA');
  if(once(t,5)) key('down','KeyD');
  if(once(t,5.08)) key('up','KeyD');
  if(once(t,12.55) || once(t,14.23)) key('down','Space');
  if(once(t,12.67) || once(t,14.35)) key('up','Space');
  if(once(t,12.76) || once(t,14.43)) key('down','KeyA');
  if(once(t,13.4) || once(t,15.12)) key('up','KeyA');
  if(once(t,13.48)) key('down','KeyD');
  if(once(t,13.58)) key('up','KeyD');
  if(once(t,15.44)) key('down','ArrowRight');
  if(once(t,15.58)) key('up','ArrowRight');
}};
