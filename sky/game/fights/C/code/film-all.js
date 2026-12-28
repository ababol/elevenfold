// A short approach, then the same stick, jump and bow as in play.
function climb(part, start, second=false) {
  let jump=-99, shot=-99, side=-1, next=-99;
  function holdKey(code, down) {
    if (held.has(code)!==down) key(down?'down':'up',code);
  }
  return {
    scene:'boss'+part,
    go(){
      clearRoad(); units.length=0; held.clear(); arrows=[]; devBoss(part); boss.call=99;
      p.x=boss.x+start; p.vx=0; views.snap=true;
      if(second){boss.hits=1; boss.last=-1; boss.broken|=kingBit(part,-1);}
    },
    step(t){
      if(t<next)return;
      next=t+.065;
      const b=boss, m=b.mode, age=kingAge(b), up=GROUND_Y-p.y;
      const d=kingSide();
      let x=0, rising=false;
      if(b.phase!==part||gate){
        x=gate?-125:0;
      }else if(part===1){
        x=d*247;
        if(m==='windup'&&age>.53)x=d*319;
        if(m==='stuck'&&d===b.face){
          x=d*(up<87?228:up<139?185:153);
          rising=up<138;
        }
      }else if(part===2){
        x=m==='gulp'||m==='laugh'?0:d*25;
        rising=up<151;
      }else{
        if(m==='feel'&&age>.89)side=-b.face;
        x=side*(up<160?29:up<250?68:56);
        rising=up<280;
      }
      const dx=b.x+x-p.x;
      holdKey('KeyA',dx < -12); holdKey('KeyD',dx > 12);
      if(rising&&p.ground&&Math.abs(dx)<35&&t-jump>.64)jump=t;
      holdKey('KeyW',t-jump<.48);
      if(b.phase===part&&part<3&&p.ground&&Math.abs(up+20-kingHeight(part))<22&&t-shot>.48&&canRing(d,up,p.x-b.x)){
        const arrow=b.x+d*kingSpan(part)>p.x?'ArrowRight':'ArrowLeft';
        key('down',arrow); key('up',arrow); shot=t;
      }
    }
  };
}
// Take up a shot a little before the change, playing the approach at the simulation rate.
function lead(take, seconds){
  const begin=take.go;
  take.go=()=>{
    begin();
    for(let i=0;i<Math.round(60*seconds);i++){
      take.step(i/60-seconds);
      step(STEP);step(STEP);
    }
    views.snap=true;
  };
  return take;
}
window.FILM={secs:25, zoom:1, high:.53,...lead(climb(1,-313),1.31),
  cuts:[
    {at:6.1,...lead(climb(1,258,true),5.87)},
    {at:9.5,...lead(climb(2,-187),.81)},
    {at:15.4,...lead(climb(3,-153,true),1.39)},
    {at:23.65,...lead(climb(3,109,true),14.97)}
  ]
};
