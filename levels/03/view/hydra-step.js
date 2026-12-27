import {X,lerp,clamp01,smooth} from './kit.js';
const {sin,PI,max,min,abs,exp}=Math;
const order=[0,3,2,1];

// Feet store absolute road coordinates. Only an airborne foot can change
// its anchor. Step distance comes from the rules, even when backing away.
export function roots(root,halo){
  const dust=Array.from({length:4},()=>{
    const s=halo('#c1ae92',1);
    s.material.opacity=0;
    root.add(s);
    return s;
  });
  const feet=Array.from({length:4},()=>({x:0,home:0,from:0,to:0,u:1,lift:0,hit:1,land:0,high:0}));
  let launches=0, distance=0, previous=0, direction=0, next=0, stride=0, cooldown=0, facing=0;
  const gait={feet,roll:0,rock:0,heave:0,turn:0,update};
  function lift(k,target,amount){
    const foot=feet[k];
    foot.from=foot.x;
    foot.to=target;
    foot.u=0;
    foot.high=amount;
  }
  function update(b,dt,reset,change,bx,width){
    const speed=X(b.v||0), pace=abs(speed), step=X(b.step);
    const road=reset?0:max(0,step-previous);
    previous=step;
    const walking=pace>.13 && !change;
    const sign=Math.sign(speed);
    if(reset || change){
      distance=0; direction=0; cooldown=0; facing=b.face;
      gait.rock=gait.roll=gait.heave=gait.turn=0;
    }
    let air=0;
    for(let k=0;k<4;k++){
      const foot=feet[k];
      foot.home=bx+(k%2?1:-1)*(width+(k<2?.49:-.49));
      if(reset || change){ foot.u=foot.hit=1; foot.x=foot.home; foot.lift=0; }
      if(foot.u<1) air++;
    }
    if(change){
      for(let k=0;k<4;k++) dust[k].material.opacity=0;
      return;
    }
    cooldown-=dt;
    if(walking){
      if(direction!==sign){
        next=sign<0?0:3;
        let lag=.18;
        for(let j=0;j<4;j++){
          const f=feet[order[j]], behind=sign*(f.home-f.x);
          if(f.u===1 && behind>lag){next=j; lag=behind;}
        }
        direction=sign; distance=.08; stride=.14; launches=0;
      }
      distance+=road;
      if(distance>=stride && air<2){
        // On a reversal start with the most extended foot.
        {
          let lag=max(launches<4?0:.97,sign*(feet[order[next]].home-feet[order[next]].x)+.17);
          for(let j=0;j<4;j++){
            const f=feet[order[j]], behind=sign*(f.home-f.x);
            if(f.u===1 && behind>lag){next=j;lag=behind;}
          }
        }
        const k=order[next], foot=feet[k];
        if(foot.u===1){
          lift(k,foot.home+sign*2.05*smooth(.16,1.52,pace),1);
          next=(next+1)%4;
          distance-=stride;
          stride=++launches<4?.493:.735+.08*smooth(3,6,pace);
          cooldown=.1;
        }
      }
    } else {
      direction=0;
      // Recover the trailing root first, then bring in the last toe.
      if(air<2 && cooldown<=0){
        let far=.055, pick=-1;
        for(let k=0;k<4;k++){
          const f=feet[k], d=abs(f.home-f.x);
          if(f.u===1 && d>far){far=d;pick=k;}
        }
        if(pick>=0){lift(pick,feet[pick].home,min(.89,.35+far*.35)); cooldown=.117;}
      }
    }
    if(b.face!==facing){
      facing=b.face; gait.turn=1;
      const k=facing>0?1:0;
      if(!walking && feet[k].u===1) lift(k,feet[k].home,.61);
    }
    gait.turn=max(0,gait.turn-dt*3.1);
    let load=0, bob=0, bank=0;
    for(let k=0;k<4;k++){
      const f=feet[k], side=k%2?1:-1;
      f.hit+=dt;
      if(f.u<1){
        // Finish a step on time even when distance stops accruing.
        f.u=min(1,f.u+max(dt*2.83,road/1.21));
        const remain=1-f.u;
        // Blend the landing prediction through deceleration. Lock on approach.
        if(f.u<.9){
          const lead=walking?sign*(.84+1.21*remain)*smooth(.16,1.52,pace):0;
          f.to=lerp(f.to,f.home+lead,1-exp(-dt*21));
        }
        f.x=lerp(f.from,f.to,smooth(.06,.97,f.u));
        f.lift=sin(PI*f.u)*f.high;
        if(f.u===1){f.hit=0;f.land=f.x;f.lift=0;}
      }
      const cloud=dust[k], u=clamp01(f.hit/.31);
      cloud.position.set(f.land+side*(.72+u*.44),.17+.29*u,k<2?-.23:-1.32);
      cloud.scale.set(1.34+1.91*u,.58+u,1);
      cloud.material.opacity=.28*f.high*sin(PI*u)*(1-u);
      const hit=smooth(.2,0,f.hit)*f.high;
      load+=side*(hit*.74-f.lift);
      bob+=.153*f.lift-.178*hit;
      bank+=(k<2?1:-1)*(f.lift-hit*.65);
    }
    const w=1-exp(-dt*17);
    gait.roll=lerp(gait.roll,load*.103,w);
    gait.rock=lerp(gait.rock,bank*.094,w);
    gait.heave=lerp(gait.heave,bob,w);
  }
  return gait;
}

export function earth(stones,k,f,bx,z,sign){
  if(f.hit>.32) return;
  for(let l=0;l<3;l++){
    const t=clamp01((f.hit-l*.013)/.29), stone=stones[k*3+l];
    stone.position.set(f.land-bx+sign*(.37+l*.24+t*(.49+l*.19)),
      .065+(1.08+.31*l)*t*(1-t),z*.89+.34+t*.39);
    stone.rotation.set(t*9+l,k,t*14);
    stone.scale.setScalar((1.26-.16*l)*sin(PI*t)*f.high);
  }
}
