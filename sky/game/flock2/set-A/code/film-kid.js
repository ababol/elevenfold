// The storm on his nose.
function road() {
  clearRoad(); units=[]; arrows=[];
  p.x=edge(1)+166; p.vx=0; p.face=1; cam=p.x+122-VIEW.w/2; views.snap=true;
}
function holdKey(t,code,start,end) {
  if(once(t,start)) key('down',code);
  if(once(t,end)) key('up',code);
}
window.FILM={
  scene:'day2', secs:11.6, zoom:1.5, high:.8,
  go() {
    road();
    spawnMob('kid', p.x + 272, {awake:true, mode:'walk', t:0, lane:0});
  },
  step(t) {
    clock.queue=[];
    holdKey(t,'KeyD',.29,1.02);
    holdKey(t,'Space',4.93,5);
    holdKey(t,'KeyW',6.13,6.51);
    holdKey(t,'ArrowDown',7.75,7.84);
    holdKey(t,'ArrowRight',7.75,7.84);
  },
  cuts:[{at:8.6,scene:'night4',go() {
    road();
    clock.part='night'; clock.t=0; clock.light=2;
    spawnMob('kid',p.x+126,{awake:true,mode:'walk',t:0,lane:0});
  },step(t) {
    clock.queue=[];
    holdKey(t,'Space',9.88,9.96);
    holdKey(t,'ArrowRight',10.64,10.81);
  }}]
};
