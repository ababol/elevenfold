// Take one begins in stride. The next takes open on the previous form.
function take(act,seconds){
  const origin=[0,5580,5460,5590][act];
  let prev;
  return {seconds,jump:'boss1',
    start(){
      devBoss(1);
      mobs=[];units=[];arrows=[];shots=[];
      Object.assign(boss,{act,bear:0,x:origin,landing:[0,5380,5402,5356][act],recoil:-10,hits:act===3?1:0});
      p.x=[0,5215,5160,5210][act];p.face=1;
      cam=(p.x+boss.x)/2-340;
      prev=-1;
    },
    step(t){
      const b=boss, a=northBeats[act], once=u=>prev<u && t>=u;
      const walk=(key,on)=>on?held.add(key):held.delete(key);
      const runTo=x=>{walk('KeyD',p.x<x-6);walk('KeyA',p.x>x+6);};
      p.hp=K.maxHp;
      b.bear=t;
      if(act===1) b.x=origin-64*Math.min(t,2.38)-48*ease(3.43,3.85,t);
      if(act===2) b.x=origin-58*ease(5.15,5.75,t);
      if(act===3) b.x=origin-234*ease(3.49,6.23,t);
      const dodge=a.land-(act===3?.52:.35);
      if(t<dodge){
        const x=act===1?5210:act===2?5218:5220;
        runTo(t<1.6?x+51:x);
      }else if(t<a.land+.42){
        walk('KeyD',false);walk('KeyA',true);
        if(once(dodge))press('Space');
      }else runTo(b.x-191);
      if(once(a.land+.51)) {held.add('KeyW');press('KeyW');}
      if(t>a.land+1)held.delete('KeyW');
      if(once(a.catch+1.72)||act!==3 && once(a.catch+3.12)){
        press('ArrowUp');press('ArrowRight');
      }
      if(b.down && t>b.down+.65) {
        runTo(b.x-265);
        if(t>b.down+1.4) p.face=1;
      }
      prev=t;
    }
  };
}
function ease(a,b,t){const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k);}
var SCENES={one:take(1,9.7),two:take(2,11.3),three:take(3,12.85)};

// Same camera and metres per pixel across all three portraits.
SCENES.shape={
  seconds:6,jump:'boss1',
  start(){
    devBoss(1);mobs=[];units=[];arrows=[];shots=[];
    p.x=5200; p.face=1;
    Object.assign(boss,{act:1,bear:.5,x:5480,recoil:-10});
    cam=5000;
  },
  step(u){
    boss.act=u<2?1:u<4?2:3;
    boss.bear=boss.act===1?.4:boss.act===2?3.99:4.46;
  }
};
