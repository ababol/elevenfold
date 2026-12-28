// The march of five helmets.
function road() {
  clearRoad(); units=[]; arrows=[];
  p.x=edge(1)+275; p.vx=0; p.face=1; cam=p.x+46-VIEW.w/2; views.snap=true;
}
function holdKey(t,code,start,end) {
  if(once(t,start)) key('down',code);
  if(once(t,end)) key('up',code);
}
window.FILM={
  scene:'day2', secs:10, zoom:1.55, high:.8,
  go() {
    road();
    for(let i=0;i<5;i++) spawnMob('lamb',p.x+249+i*32,{awake:true,mode:'walk',t:0,lane:.14*(i%2)});
  },
  step(t) {
    clock.queue=[];
    holdKey(t,'Space',3.45,3.54);
    holdKey(t,'KeyW',4.08,4.42);
    holdKey(t,'ArrowLeft',5.02,5.15);
    holdKey(t,'ArrowLeft',5.88,5.97);
  },
  cuts:[{at:7,scene:'night4',go() {
    road();
    clock.part='night'; clock.t=0; clock.light=2;
    for(let i=0;i<6;i++) spawnMob('lamb',p.x+190+i*30,{awake:true,mode:'walk',t:0,lane:0});
  },step(t) {
    clock.queue=[];
    holdKey(t,'ArrowRight',8.49,8.61);
  }}]
};
