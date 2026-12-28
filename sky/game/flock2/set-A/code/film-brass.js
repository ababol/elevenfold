// Two paws and a constellation.
function road() {
  clearRoad(); units=[]; arrows=[];
  p.x=edge(1)+275; p.vx=0; p.face=1; cam=p.x+46-VIEW.w/2; views.snap=true;
}
function holdKey(t,code,start,end) {
  if(once(t,start)) key('down',code);
  if(once(t,end)) key('up',code);
}
window.FILM={
  scene:'day2', secs:12, zoom:1.8, high:.8,
  go() {
    road();
    spawnMob('brass', p.x + 163, {awake:true, mode:'walk', t:0, lane:0});
  },
  step(t) {
    clock.queue=[];
    holdKey(t,'ArrowRight',1,1.1);
    holdKey(t,'Space',5.92,6.03);
    holdKey(t,'KeyD',6.05,6.38);
    holdKey(t,'KeyW',6.57,6.89);
    holdKey(t,'ArrowDown',7.86,7.95);
    holdKey(t,'ArrowLeft',7.86,7.95);
    holdKey(t,'ArrowDown',8.46,8.61);
    holdKey(t,'ArrowLeft',8.46,8.61);
  },
  cuts:[{at:9,scene:'night4',go() {
    road();
    clock.part='night'; clock.t=0; clock.light=2;
    spawnMob('brass',p.x+126,{awake:true,mode:'walk',t:0,lane:0});
  },step(t) {
    clock.queue=[];
    holdKey(t,'ArrowRight',10.03,10.1);
    holdKey(t,'Space',11.53,11.65);
  }}]
};
