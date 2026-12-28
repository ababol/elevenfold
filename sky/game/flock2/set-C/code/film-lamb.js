// The fifth dancer wears a spiked band and survives the landing.
function road(){
  clearRoad(); units=[]; arrows=[];
  p.x=edge(1)+315; p.face=1; p.vx=0; cam=p.x+50-VIEW.w/2; views.snap=true;
}
function holdKey(t,k,a,b){
  if(once(t,a)) key('down',k);
  if(once(t,b)) key('up',k);
}
window.FILM={
  scene:'day2',secs:10.4,zoom:1.55,high:.56,
  go(){
    road();
    for(let i=0;i<5;i++)spawnMob('lamb',p.x+194+29*i,{awake:true,mode:'walk',t:0,lane:(i-2)*.17,tough:i===4});
  },
  step(t){
    clock.queue=[];
    holdKey(t,'KeyA',2.03,2.63);
    holdKey(t,'KeyD',3.06,3.29);
    holdKey(t,'Space',3.13,3.26);
    holdKey(t,'KeyW',3.33,3.66);
    holdKey(t,'ArrowRight',5.38,5.49);
    holdKey(t,'ArrowDown',5.38,5.49);
    holdKey(t,'ArrowRight',5.92,6.05);
    holdKey(t,'ArrowDown',5.92,6.05);
  },
  cuts:[{at:7.4,scene:'night4',go(){
    road(); clock.part='night'; clock.t=0; clock.light=2;
    spawnMob('lamb',p.x+131,{awake:true,mode:'walk',t:0,lane:0});
  },step(t){
    clock.queue=[];
    holdKey(t,'Space',8.28,8.4);
    holdKey(t,'ArrowLeft',9.66,9.78);
  }}]
};
