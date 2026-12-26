import {soft,clamp,mix} from './tools.js';
const {sin,cos,PI,atan2,hypot,sqrt,exp}=Math;
export const clips={
  ready:{time:5,loop:true,next:'loose'},
  loose:{time:.95,next:'load',look:.21},
  load:{time:3,next:'ready',look:.76},
  empty:{time:6,loop:true,next:'stack',look:2.55},
  stack:{time:4.65,next:'load',look:2.42},
  broken:{time:1.1,look:1.1}
};
export const shot={at:.141},take=1.72;
export const places=[[.665,.51,.731],[.235,.51,.731],[-.195,.51,.731],[.45,.800,.731],[.02,.800,.731],[.235,1.090,.731]];
const bowl=[-1.02,1.225,-.29], over=-2.785;
const ease=(t,a,b)=>soft((t-a)/(b-a));
const beat=(t,a,b,c)=>ease(t,a,b)-ease(t,b,c);
function ring(t,hz,drag,end){
  return t<=0?0:sin(hz*t)*exp(-t*drag)*(1-ease(t,end*.69,end));
}
function drop(t){
  if(!(t>=0 && t<.49))return 0;
  if(t<.29)return 1.5*(1-(t/.29)**2);
  const u=(t-.29)/.2;
  return .448*u*(1-u);
}
function haul(t){
  const high=beat(t,0,.183,.40)+beat(t,.499,.664,.888);
  const low=beat(t,.221,.408,.548)+beat(t,.702,.889,1.047);
  const pull=.53*ease(t,.198,.434)+.47*ease(t,.681,.917);
  return {high,low,pull};
}
// Two quick hauls leave time for a planted walk to the new rack.
const pullTime=t=>Math.min(t*1.285,1.67);
const approach=.812, crouch=1.46, liftEnd=1.976, returnAt=1.925, put=2.635;
const facing=.924, offset=.546;
function route(t,n){
  const [x,,z]=places[n-1];
  const px=x-offset*sin(facing), pz=z-offset*cos(facing);
  const out=ease(t,approach,1.604), home=ease(t,returnAt,put), reset=ease(t,2.685,3);
  const near=out-home;
  // Travel in front of the stone foot, then pivot in towards the sling.
  const X=mix(-1.635,px,out)+(-1.383-px)*home-.252*reset;
  const Z=-.117+(pz+.117)*ease(t,approach,1.279)
    -(pz-.027)*ease(t,2.39,put)-.144*reset;
  const yaw=PI/2-.65*beat(t,approach,1.012,1.32)
    +(facing-PI/2)*near+.738*(ease(t,2.355,put)-reset)
    +.475*beat(t,1.003,1.273,1.565);
  // Finish facing the sling instead of turning away from the load.
  return [X,Z,yaw];
}
function cargo(t,n,land){
  const [x,y,z]=places[n-1], lift=ease(t,take,liftEnd);
  const [X,Z,yaw]=route(t,n),seat=ease(t,2.478,put);
  const radius=mix(offset,.469,lift);
  const clear=n===6?.132*beat(t,take,1.953,2.31):0;
  return [mix(X+radius*sin(yaw),bowl[0],seat),
    mix(y+drop(land),1.142,lift)+clear+.122*ease(t,2.214,2.556)-.039*ease(t,2.573,2.702),
    mix(Z+radius*cos(yaw),bowl[2],seat)];
}

// Each planted boot keeps its own world-space landing point. Interpolate
// only the other boot, then solve the bent leg back to the moving hip.
function foot(t,n,e){
  const back=t>1.78;
  const start=back?returnAt:approach, end=back?put:1.604;
  const count=(back?[0,5,4,3,5,4,4]:[0,6,5,4,6,5,5])[n];
  function mark(time){
    const [x,z,a]=route(time,n);
    return [x+e*(.15*cos(a)-.064*sin(a)),z-e*(.15*sin(a)+.064*cos(a))];
  }
  const u=clamp((t-start)/(end-start))*count;
  const lead=count%2||n===3?1:-1;
  const first=e===lead?0:1;
  const j=first+2*Math.floor((u-first)/2),f=clamp(u-j);
  function at(k){
    if(k<=.5)return mark(start);
    if(!back&&k>=count-.5)return mark(end);
    return mark(mix(start,end,clamp(k/count)));
  }
  const a=at(j-.5), b=at(j+1.5);
  if(t>put){
    const r=clamp((t-2.685)/.315*2-(e===-1?0:1)),home=mark(3),landed=f===1?b:a;
    return [mix(landed[0],home[0],soft(r)),mix(landed[1],home[1],soft(r)),.074*sin(PI*r)];
  }
  // Narrow the stance in the aisle between the plinth and the sockets.
  const x=mix(a[0],b[0],soft(f)),z=mix(a[1],b[1],soft(f));
  const aisle=ease(x,-1.03,-.74)-ease(x,-.19,.04);
  return [x,mix(z,clamp(z,.365,.458),aisle),.127*sin(PI*f)];
}
function steps(P,t,n,x,z,yaw,knee,split){
  const moving=clamp((t-approach)/.087)*clamp((3-t)/.088);
  const legs=[1,-1].map(e=>{
    const [u,v,h]=foot(t,n,e);
    const f=(u-x)*sin(yaw)+(v-z)*cos(yaw);
    const d=(u-x)*cos(yaw)-(v-z)*sin(yaw)-e*.105;
    return {f,d,h};
  });
  const length=.602;
  const height=Math.min(length*cos(knee)*cos(split),
    ...legs.map(({f,d,h})=>sqrt(Math.max(.04,length**2-f*f-d*d))+h));
  P.base.position.y-=moving*(length-height-.59*(1-cos(knee)*cos(split)));
  for(const [i,side] of ['L','R'].entries()){
    const {f,d,h}=legs[i], down=Math.max(.1,height-h);
    const a=P['leg'+side].rotation, b=P['shin'+side].rotation;
    const bend=Math.acos(clamp(hypot(f,d,down)/length));
    a.x=mix(a.x,-atan2(f,hypot(d,down))-bend,moving);
    a.z=mix(a.z,atan2(d,down),moving);
    b.x=mix(b.x,2*bend,moving);
    P['coat'+side].rotation.x+=moving*(.42*a.x+.42*bend);
  }
}

// The two kinds share each pivot. The stock count always refers to the
// start of the clip, including the stone about to be lifted.
const loadHot=(s,i)=>i>(s.stones??6)-(s.hot??0);
const refillTime=.45;
function refillCount(s){
  const n=s.stones??6;
  return s.light==null?0:n-(s.from??n);
}
function age(s,i){
  if(s.light==null)return 1;
  const ignition=refillCount(s)?refillTime+.06*(i-1):.089*(i-1);
  return s.light-ignition;
}
// Stretch the gaps between arrivals for a shorter queue. The final stone
// always finishes its bounce before the bottom row catches.
function arrival(s,i,n,count){
  const step=Math.min(.076,.20/Math.max(1,count-1));
  const fall=.35-step*(count-1);
  const u=s.light-.01-step*(i-(n-count)-1);
  if(u<0)return [0,0];
  if(u<fall)return [ease(u,0,.033),1.5*(1-(u/fall)**2)];
  // A supporting stone must settle before the next tier touches it.
  const settle=i===n?.09:Math.min(.09,step*(i===5?1:2));
  const bounce=clamp((u-fall)/settle);
  return [1,2.4*settle*bounce*(1-bounce)];
}
function pair(cold,fire,on,hot,flash){
  cold.scale.setScalar(on&&!hot?1:.001);
  fire.scale.setScalar(on&&hot?1+.068*beat(flash,0,.045,.147):.001);
}

// The gardener pivots from the low bin to the open side of the frame.
// Both hands and the flying stone use the same release point.
const collect=.295, toss=.289, pace=.642, pickup=.068;
// Each stone lands before the next leaves the bin. Save the longer
// follow-through for the capstone, when both hands are finally free.
const flight=[.28,.26,.24,.28,.26,.40];
export const puts=flight.map((duration,i)=>collect+toss+duration+i*pace);
function scoop(u){
  const swing=ease(u,0,toss+.047);
  const a=mix(-.688,1.146,swing),r=mix(.545,.493,swing);
  return [-1.635+r*sin(a),.562+.762*ease(u,0,toss),.055+r*cos(a)];
}
function thrown(u,i){
  if(u<toss)return scoop(u);
  const v=clamp((u-toss)/flight[i]), start=scoop(toss), end=places[i];
  const arc=i===5?1.56:i>=3?1.32:1.16;
  return [mix(start[0],end[0],v),mix(start[1],end[1],v)+arc*v*(1-v),
          mix(start[2],end[2],v)+.112*sin(PI*v)];
}
function reserves(J,t,s,clip,n,held){
  const left=n-Number(held), burning=[],missing=refillCount(s);
  for(let i=1;i<=6;i++){
    const raw=J['raw'+i],fire=J['fire'+i],dt=age(s,i);
    if(clip==='stack'){
      const u=t-collect-pace*(i-1);
      const lift=ease(u,-pickup,0);
      if(lift>0){
        const [x,y,z]=thrown(u,i-1);
        raw.position.set(x,y-.291*(1-lift),z);
        raw.rotation.z=-2*PI*ease(u,toss,toss+flight[i-1]);
        if(t>=puts[i-1])raw.rotation.z=0;
      }
      raw.scale.setScalar(.001+.999*lift);
      fire.scale.setScalar(.001);
      continue;
    }
    if(missing&&i>n-missing&&i<=left&&s.light<refillTime){
      const [size,height]=arrival(s,i,n,missing);
      raw.scale.setScalar(.001+.999*size);
      raw.position.y+=height;
      fire.scale.setScalar(.001);
      continue;
    }
    const hot=loadHot(s,i)&&dt>=0;
    pair(raw,fire,i<=left,hot,dt);
    if(i===n&&!missing){
      raw.position.y+=drop(s.land);
      fire.position.y+=drop(s.land);
    }
    if(i<=left&&hot)burning.push(i);
  }
  // Three small flames trace the exposed edges. On ignition follow
  // the newest stone all the way up the pyramid.
  const peak=burning.pop(), ids=[peak];
  for(const sign of [-1,1]){
    const side=burning.filter(i=>sign*(places[i-1][0]-places[peak-1][0])>.1);
    ids.push(side.pop());
  }
  if(peak===3&&burning.length===2)ids.splice(0,3,2,3,1);
  for(let k=0;k<3;k++){
    const j=J['lick'+(k+1)],i=ids[k];
    if(!i){j.scale.setScalar(.001);continue}
    const dt=age(s,i), side=k===0?0:k===1?-1:1;
    const {x,y,z}=J['fire'+i].position;
    const pulse=beat(dt,0,.067,.219),wave=sin(4*PI*t+2*i)*ease(t,0,.18)*ease(clips[clip].time-t,0,.18);
    j.position.set(x+.099*side,y+(side?.084:.124),z+.036);
    j.rotation.z=-side*.43+.102*wave;
    const size=(side?.64:.92)+pulse*.62;
    j.scale.set(size,size*(1+.104*wave),size);
  }
}

export function pose(J,clip,t,s){
  const stack=clip==='stack',n=stack?0:s.stones??6,load=clip==='load'&&n>0,held=load&&t>=take;
  reserves(J,t,s,clip,n,held);
  let arm=0,basket=0,pot=0,leaf=0,visible=clip==='ready';
  const g=J.grip.position,top=J.crown.position;
  if(clip==='loose'){
    const twitch=beat(t,0,.08,.134);
    g.x-=.048*twitch;
    g.y-=.088*twitch;
    arm=.042*twitch+over*ease(t,.082,.202)+.134*ring(t-.202,38,10,.5);
    basket=.246*beat(t,.078,.099,.127)-2*PI*ease(t,.104,.206)
      +.50*beat(t,.16,.206,.344)+.452*ring(t-.206,13.2,4.23,.744);
    pot=.58*beat(t,.10,.197,.297)-.80*ring(t-.297,12,3.8,.653);
    leaf=-.31*beat(t,.151,.24,.31)+.457*ring(t-.31,18,4.4,.64);
    top.x-=.052*ring(t-.186,35,10,.482);
    visible=t<shot.at;
  } else if(stack){
    arm=over;
    J.handle.rotation.x=1.165*(ease(t,0,.22)-ease(t,4.212,4.639));
  } else if(clip==='empty'||(clip==='load'&&!n)){
    arm=over;
  } else if(load){
    const u=pullTime(t), {high,low,pull}=haul(u);
    arm=over*(1-pull)+.027*ring(u-.917,32,14,.32);
    g.y+=.263*high-.272*low;
    g.x+=.048*high-.143*low;
    J.handle.rotation.x=1.165*(ease(t,.793,1.016)-ease(t,2.746,2.96));
    for(let i=0;i<2;i++){
      const u=pullTime(t)-.483*i;
      pot-=.25*ring(u-.213,11,4,.93);
      basket-=.165*ring(u-.256,14,5,.64);
      leaf+=.24*ring(u-.28,15,4.5,.877);
    }
    visible=held;
    if(held){
      const p=cargo(t,n,refillCount(s)?undefined:s.land);
      J.stone.position.x+=p[0]-bowl[0];
      J.stone.position.y+=p[1]-bowl[1];
      J.stone.position.z+=p[2]-bowl[2];
    }
  } else if(clip==='broken'){
    const fall=ease(t,.101,.57);
    top.y-=1.10*fall-.103*beat(t,.57,.67,.802);
    top.x-=.245*fall;
    arm=-.575*ease(t,.178,.583)+.115*ring(t-.583,22,6,.517);
    pot=.62*beat(t,.085,.401,.56)-.44*ring(t-.56,16,6,.54);
    leaf=.61*ring(t-.524,22,7,.576);
    basket=-.34*beat(t,.105,.389,.635)+.17*ring(t-.635,21,6,.465);
    J.handle.rotation.x=1.15*fall;
    visible=true;
    // Leave the sling towards the camera, then roll along the paving.
    // Undo the swinging parent's transform to keep gravity vertical.
    const u=clamp((t-.074)/.493),roll=1-(1-clamp((t-.567)/.51))**2;
    const x=-1.02-.094*u*u-.308*roll;
    const y=1.225-.835*u*u+.101*beat(t,.567,.644,.736)+.027*beat(t,.736,.784,.833);
    const dx=x-(top.x-1.21*cos(arm)+.59*sin(arm));
    const dy=y-(top.y-1.21*sin(arm)-.59*cos(arm));
    J.stone.position.set(dx*cos(basket)+dy*sin(basket),dy*cos(basket)-dx*sin(basket),.825*ease(t,.074,.353));
    J.stone.rotation.z=-basket+.53*u*u+1.62*roll;
    J.stone.rotation.x=2.21*ease(t,.074,.423);
  }
  // Pin both supports to the moving crown. Only a collapse tears their
  // shoes free of the fixed stone blocks.
  const spread=clip==='broken'?ease(t,.217,.57):0;
  for(const [joint,dx] of [[J.back,.635],[J.fore,-.785]]){
    joint.position.y-=(dx>0?.19:.369)*spread;
    const dy=top.y-joint.position.y;
    const d=Math.sign(dx)*sqrt(dx*dx+1.895**2-dy*dy);
    joint.position.x=top.x-d;
    joint.rotation.z=atan2(dy,d)-atan2(1.895,dx);
  }
  J.arm.rotation.z=arm;
  J.trough.rotation.z=pot-arm;
  J.greens.rotation.z=leaf;
  J.sling.rotation.z=atan2(sin(basket),cos(basket))-arm;
  J.stone.scale.setScalar(visible?1:.001);
  const flash=age(s,held?n:7);
  const hot=held?loadHot(s,n):!!s.bowl;
  pair(J.stoneraw,J.stonefire,true,visible&&hot&&flash>=0,flash);
  const x=top.x-1.21*cos(arm)+.59*sin(arm)-g.x;
  const y=top.y-1.21*sin(arm)-.59*cos(arm)-g.y;
  // The sling flame stays upright as the stone is carried or rolls free.
  const wick=J.lick4;
  if(visible&&hot&&flash>=0){
    const p=J.stone.position;
    wick.position.set(g.x+x+p.x*cos(basket)-p.y*sin(basket),
      g.y+y+p.x*sin(basket)+p.y*cos(basket)+.122,bowl[2]+p.z+.029);
    wick.scale.setScalar(.74+.71*beat(flash,0,.061,.16));
    wick.rotation.z=.12*sin(2*PI*t)*ease(clips[clip].time-t,0,.2);
  }else wick.scale.setScalar(.001);
  J.line.rotation.z=atan2(-x,y);
  J.line.scale.y=hypot(x,y)/.585;
}

export function man(P,clip,s,R){
  const t=s.t,n=s.stones??6, loading=clip==='load'&&n>0;
  const stack=clip==='stack',wait=stack||clip==='empty'||(clip==='load'&&!n);
  let pass=null,grasp=0,swivel=0;
  let x=-1.635,z=-.117,y=.2,yaw=PI/2,lean=.116,look=-.196,turn=-.094;
  let knee=.135,split=.107,left=0,right=1,carry=0,fling=0,wipe=0;
  if(clip==='ready'){
    look-=.162*beat(t,1.382,2.362,3.59);
  } else if(clip==='loose'||wait||loading){
    const u=loading?1-ease(pullTime(t),0,.194):wait?1:ease(t,.215,.815);
    const duck=clip==='loose'?beat(t,.022,.18,.495):0;
    x-=.071*duck;
    z+=.161*duck;
    lean+=.112*u-.26*duck;
    look+=.558*u-.492*(clip==='loose'?beat(t,.125,.333,.773):0);
    turn-=.32*u;
    knee+=.82*duck;
    right=loading?1-u:wait?0:1-ease(t,.073,.166);
    fling=clip==='loose'?beat(t,.073,.197,.554):0;
    if(stack){
      const work=ease(t,0,collect)-ease(t,4.24,4.65);
      const j=clamp(Math.floor((t-collect+.239)/pace),0,5);
      const v=t-collect-pace*j;
      const swing=ease(v,0,toss+.047);
      const returning=j>0&&v<0;
      const follow=beat(returning?v+pace:v,.199,.39,.557);
      const rise=returning?1-ease(v,-.239,0):swing;
      const aim=mix(-.688,1.146,rise);
      // Brace the feet in a half-turn. The chest leads the throw.
      swivel=(aim-.31)*.76*work;
      yaw=mix(yaw,aim,work)-swivel;
      z+=.172*work;
      lean+=work*(.832-.954*rise)-.074*follow;
      knee+=work*(.928-.902*rise);
      split+=.083*work;
      look+=work*(-.024-.603*rise)+.082*follow;
      turn+=work*(.402+.18*rise);
      const proud=beat(t,3.952,4.238,4.625);
      look-=.187*proud;
      lean-=.09*proud;
      pass=scoop(clamp(v,0,toss));
      grasp=ease(v,-.107,0)-ease(v,toss,toss+.097);
      fling=.962*follow;
    }else if(wait)wipe=ease(t,1.56,2.18)-ease(t,2.825,3.556);
    if(loading){
      const h=pullTime(t),{high,low}=haul(h);
      const bend=ease(t,crouch,1.684)-ease(t,take,liftEnd);
      const work=ease(t,approach,1.343)-ease(t,2.65,3);
      [x,z,yaw]=route(t,n);
      x+=.033*high-.063*low;
      lean+=.07*high-.382*low+(n===6?.211:n>=4?.58:.892)*bend+.010*work;
      look+=-.421*high+.585*low+.244*work+.207*bend;
      knee+=.697*low+(n===6?.123:n>=4?.599:.948)*bend;
      split+=.159*low+.095*bend;
      left=(1-u)*(1-ease(h,.948,1.115));
      right*=1-ease(h,.967,1.11)+ease(t,2.816,3);
      carry=ease(t,1.467,1.688)-ease(t,2.676,2.834);
    }
  } else if(clip==='broken'){
    const escape=ease(t,.075,.601),jump=clamp((t-.108)/.492);
    x-=.763*escape;
    y+=1.638*jump*(1-jump)-.20*escape;
    lean-=.46*beat(t,0,.32,.604)-.291*beat(t,.57,.689,1.064);
    knee+=.39*beat(t,0,.104,.23)+.514*beat(t,.533,.682,1.068);
    split+=.471*sin(PI*jump);
    right=1-ease(t,0,.122);
    fling=beat(t,.047,.348,.943);
    look+=.426*escape;
  }
  R.stand(x,z,yaw,y);
  P.base.position.y-=.59*(1-cos(knee)*cos(split));
  for(const [side,e] of [['L',1],['R',-1]]){
    P['leg'+side].rotation.set(-knee+e*split,0,e*.078);
    P['shin'+side].rotation.x=2*knee;
    P['coat'+side].rotation.x=-.316*knee;
  }
  if(loading&&t>approach)steps(P,t,n,x,z,yaw,knee,split);
  // Turn over the hips before bending, keeping the shoulders level.
  P.chest.rotation.set(atan2(sin(lean),cos(swivel)*cos(lean)),
    Math.asin(sin(swivel)*cos(lean)),atan2(-sin(swivel)*sin(lean),cos(swivel)));
  P.head.rotation.set(look,turn,0);
  P.armL.rotation.set(.16-1.23*fling,0,.09+fling);
  P.armR.rotation.set(-.31-1.34*fling,0,-.17-.773*fling);
  P.foreR.rotation.x=-.56;
  if(left)R.reach('L',R.at('handle',[-1.372,1.205,-.31]),undefined,left);
  if(right)R.reach('R',R.at('handle',[-1.372,1.205,.09]),undefined,right);
  if(wipe){
    const across=ease(t,2.171,2.859);
    R.reach('R',[-1.372,1.539+.016*sin(PI*across),.090-.111*across],[-1,-.28,.6],wipe);
  }
  if(carry||grasp){
    const p=pass||(t<take?places[n-1]:R.at('stone',bowl));
    const angle=yaw+swivel;
    for(const [side,e] of [['L',1],['R',-1]]){
      const a=e*.144, d=-.113;
      R.reach(side,[p[0]+a*cos(angle)+d*sin(angle),p[1]+.028*(1-ease(t,take,2.05)),p[2]-a*sin(angle)+d*cos(angle)],undefined,carry||grasp);
    }
  }
}
