// The first arrow rings off. The last ones find the light.
function road() {
  clearRoad(); units=[]; arrows=[];
  p.x=edge(1)+275; p.vx=0; p.face=1; cam=p.x+46-VIEW.w/2; views.snap=true;
}
function holdKey(t,k,a,b) {
  if(once(t,a)) key('down',k);
  if(once(t,b)) key('up',k);
}
window.FILM={
  scene:'day2', secs:13, zoom:1.75, high:.72,
  go() {
    road();
    spawnMob('brass',p.x+143,{awake:true,mode:'walk',t:0,lane:0});
  },
  step(t) {
    clock.queue=[];
    holdKey(t,'ArrowRight',1.22,1.34);
    holdKey(t,'Space',5.32,5.47);
    holdKey(t,'KeyW',6.1,6.37);
    holdKey(t,'ArrowLeft',7.61,7.73);
    holdKey(t,'ArrowLeft',8.31,8.43);
  },
  cuts:[{at:10,scene:'night4',go() {
    road();
    clock.part='night'; clock.t=0; clock.light=2;
    spawnMob('brass',p.x+74,{awake:true,mode:'walk',t:0,lane:0});
  },step(t) {
    clock.queue=[];
    holdKey(t,'ArrowRight',10.21,10.36);
    holdKey(t,'KeyW',10.98,11.29);
    holdKey(t,'ArrowDown',12.23,12.35);
    holdKey(t,'ArrowRight',12.23,12.35);
    holdKey(t,'ArrowDown',12.54,12.68);
    holdKey(t,'ArrowRight',12.54,12.68);
  }}]
};
