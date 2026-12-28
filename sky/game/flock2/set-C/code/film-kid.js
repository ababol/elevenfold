// Sella closes the distance, rolls through the second storm and jumps.
function road(){
  clearRoad(); units=[]; arrows=[];
  p.x=edge(1)+279; p.face=1; p.vx=0; cam=p.x+66-VIEW.w/2; views.snap=true;
}
function holdKey(t,k,a,b){
  if(once(t,a)) key('down',k);
  if(once(t,b)) key('up',k);
}
window.FILM={
  scene:'day2',secs:13,zoom:1.58,high:.69,
  go(){
    road();
    spawnMob('kid',p.x+257,{awake:true,mode:'walk',t:1.32,lane:0});
  },
  step(t){
    clock.queue=[];
    holdKey(t,'KeyD',.26,1);
    holdKey(t,'Space',5.79,5.93);
    holdKey(t,'KeyW',6.55,6.92);
    holdKey(t,'ArrowDown',8.12,8.24);
    holdKey(t,'ArrowRight',8.12,8.24);
    holdKey(t,'ArrowDown',8.82,8.94);
    holdKey(t,'ArrowRight',8.82,8.94);
  },
  cuts:[{at:10,scene:'night4',go(){
    road(); clock.part='night'; clock.t=0; clock.light=2;
    spawnMob('kid',p.x+117,{awake:true,mode:'walk',t:1.32,lane:0});
  },step(t){
    clock.queue=[];
    holdKey(t,'Space',12.56,12.69);
    holdKey(t,'ArrowRight',12.72,12.81);
  }}]
};
