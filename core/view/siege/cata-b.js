import {soft,clamp,mix,frac} from './tools.js';
const {sin,cos,PI,atan2,hypot,sqrt,exp}=Math;
export const clips={
  ready:{time:5,loop:true,next:'loose'},
  loose:{time:.95,next:'load',look:.21},
  load:{time:3,next:'ready',look:.76},
  empty:{time:6,loop:true,next:'stack',look:2.55},
  stack:{time:4.65,next:'load',look:2.42},
  broken:{time:1.1,look:1.1},
  pack:{time:2.6,next:'roll',look:1.31},
  roll:{time:.4,loop:true,stride:1.8,speed:4.5,next:'unpack'},
  haul:{time:.4,loop:true,stride:1.8,speed:4.5,next:'unpack'},
  unpack:{time:2.4,next:'ready',look:1.45}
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

export const moments={
  pack:{tower:1.48,wheels:1.82},
  unpack:{stand:.54,lock:1.72}
};
const travel=c=>c==='roll'||c==='haul'||c==='pack'||c==='unpack';
const road=c=>c==='roll'||c==='haul';

// Bend the pair of equal-length spars about their brass pin. The shoes
// stay bolted down, even while the crown rocks forward over the load.
function elbows(J){
  for(const [name,dx] of [['back',.635],['fore',-.785]]){
    const lower=J[name],upper=J[name+'Elbow'];
    const x=J.crown.position.x-lower.position.x,y=J.crown.position.y-.485;
    const bend=Math.sign(dx)*Math.acos(clamp(hypot(x,y)/hypot(dx,1.895)));
    lower.rotation.z=atan2(y,x)-atan2(1.895,dx)+bend;
    upper.rotation.z=-2*bend;
  }
}
function transport(J,clip,t,s){
  const packing=clip==='pack',running=road(clip),run=running?s.run:0;
  const phase=2*PI*run/clips.roll.stride;
  const {tower,wheels}=moments.pack,{stand,lock}=moments.unpack;
  let fold=1,level=1,draw=1,load=1,lever=0,pot=0,leaf=0,basket=.06;
  const pitch=.011*sin(phase),rattle=.008*sin(3*phase);
  let kick=0;
  if(packing){
    lever=-.4*beat(t,.34,.61,.8)+1.08*beat(t,.61,.91,1.32);
    // Start the arm first. Accelerate into the stops and rebound.
    level=ease(t,.68,1.32);
    const u=clamp((t-.79)/(tower-.79));
    fold=u*u*(1.55-.55*u)-.077*beat(t,tower,1.604,1.79);
    kick=ring(t-tower,22,6,.86);
    pot=.23*beat(t,.78,1.17,tower)-.24*ring(t-tower,13,4,.98);
    basket=.06*level+.21*beat(t,.75,1.27,1.55)-.17*ring(t-tower,14,4,1);
    leaf=-.24*beat(t,.91,1.38,1.62)+.47*ring(t-1.55,19,4.7,1);
    load=ease(t,1.58,wheels)*.074/.254+.18/.254*ease(t,wheels,2.1);
    draw=ease(t,1.88,2.4);
  }else if(!running){
    draw=1-ease(t,.06,.65);
    const u=clamp((t-.17)/(stand-.17));
    load=1-.18/.254*u*u-.074/.254*ease(t,stand,.794);
    kick=ring(t-stand,30,9,.54);
    lever=1.04*beat(t,.94,1.18,1.56)-.45*beat(t,1.23,1.59,1.87)
      +.15*beat(t,1.98,2.096,2.23);
    fold=1-ease(t,1.198,lock)+.033*beat(t,lock,1.808,1.96);
    level=1-ease(t,1.312,1.764);
    pot=.14*ring(t-stand,17,5,.65)-.36*beat(t,1.26,1.63,lock)
      +.35*ring(t-lock,12,4,.68);
    basket=.06*level+.17*ring(t-stand,15,4,.66)+.24*beat(t,1.15,1.55,lock)
      -.19*ring(t-lock,15,4,.68);
    leaf=-.17*ring(t-.58,20,6,.58)+.29*beat(t,1.42,1.71,1.86)
      -.48*ring(t-1.8,20,5,.6);
  }else{
    const lag=(n,d)=>sin(n*phase-d)+sin(d)*cos(phase);
    pot=.046*lag(2,.6);
    leaf=-.148*lag(2,1.28);
    basket+=.062*lag(2,1.1);
  }
  J.grip.rotation.z=lever;
  const lift=Math.max(0,.254*load-.074)+rattle;
  J.base.position.y=lift;
  // Steer halfway out of the game's 0.10 rad display yaw. The bin
  // slides in on the tail as the wheels take the weight.
  J.base.rotation.y=-.05*load;
  J.base.rotation.z=pitch;
  J.bin.position.z-=.037*load;
  // Counter-rotate each axle and solve its height in deck space so
  // both wheels stay on the road through the pitch of the chassis.
  for(const w of [J.rearWheel,J.frontWheel]){
    w.position.y=(.34+Math.max(0,.074-.254*load)-lift-w.position.x*sin(pitch))/cos(pitch);
    w.rotation.z=(clip==='haul'?run:-run)/.34-pitch;
  }
  J.draw.position.x-=.845*draw;
  J.draw.rotation.z=-.777*ease(draw,.49,1);
  J.crown.position.y-=1.02*fold+.021*kick;
  J.crown.position.x+=.105*fold;
  elbows(J);
  return {arm:-.361*level+.032*kick+.006*sin(2*phase),basket,pot,leaf};
}

export function pose(J,clip,t,s){
  const stack=clip==='stack',n=stack?0:s.stones??6,load=clip==='load'&&n>0,held=load&&t>=take;
  reserves(J,t,s,clip,n,held);
  let arm=0,basket=0,pot=0,leaf=0,visible=clip==='ready'||travel(clip);
  const g=J.grip.position,top=J.crown.position;
  const home=clip==='pack'&&t===0||clip==='unpack'&&t>=clips.unpack.time;
  const moving=travel(clip)&&!home;
  if(moving){
    ({arm,basket,pot,leaf}=transport(J,clip,t,s));
  } else if(clip==='loose'){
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
  if(!moving)for(const [joint,dx] of [[J.back,.635],[J.fore,-.785]]){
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
  // The cord starts at the lever pivot, but its far end follows the arm.
  J.line.rotation.z=atan2(-x,y)-J.grip.rotation.z;
  J.line.scale.y=hypot(x,y)/.585;
}

// Pin the toe (the boot is rigid with the shin) for the loaded part
// of the stride. The forward swing takes the long way round, heel up.
function jog(P,run,k){
  const cycle=run/clips.roll.stride;
  const hip=.67-.044*cos(4*PI*cycle);
  P.base.position.y=mix(P.base.position.y,hip-.748,k);
  const toe=P.armL.position.x>.15?.168:.158;
  let floor=0;
  for(const [side,offset] of [['L',0],['R',.5]]){
    const p=frac(cycle+.145+offset),air=clamp((p-.29)/.71);
    const f=.071+clips.roll.stride*(p<.29?.145-p:
      .29*(soft(air)-.5)-.097*sin(2*PI*air));
    const h=hip-.247*sin(PI*air)*(1+.39*cos(PI*air));
    const a=.378,b=hypot(.3585,toe),d=hypot(f,h);
    const thigh=-atan2(f,h)-Math.acos(clamp((d*d+a*a-b*b)/(2*a*d),-1,1));
    const knee=atan2(toe,.3585)+Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
    const leg=P['leg'+side].rotation,shin=P['shin'+side].rotation;
    leg.x=mix(leg.x,thigh,k);
    leg.z*=1-k;
    shin.x=mix(shin.x,knee,k);
    P['coat'+side].rotation.x=mix(P['coat'+side].rotation.x,.36*thigh,k);
    // Keep the curved sole clear even between the two keyed stances.
    const tip=leg.x+shin.x;
    floor=Math.max(floor,.378*cos(leg.x)+Math.max(.3585*cos(tip)+toe*sin(tip),
      .37*cos(tip)+.128*sin(tip),.37*cos(tip)-.08*sin(tip))+.006*(1-k));
  }
  P.base.position.y=Math.max(P.base.position.y,floor-.748);
}

export function man(P,clip,s,R){
  const t=s.t,n=s.stones??6, loading=clip==='load'&&n>0;
  const stack=clip==='stack',wait=stack||clip==='empty'||(clip==='load'&&!n);
  let pass=null,grasp=0,swivel=0;
  let x=-1.635,z=-.117,y=.2,yaw=PI/2,lean=.116,look=-.196,turn=-.094;
  let knee=.135,split=.107,left=0,right=1,carry=0,fling=0,wipe=0;
  let gait=0,bar=0;
  const back=clip==='haul'||(clip!=='roll'&&s.back);
  if(travel(clip)){
    const pack=clip==='pack',running=road(clip),run=running?s.run:0;
    const jump=pack?clamp((t-1.355)/.52):running?1:1-clamp((t-.404)/.54);
    const away=soft(jump),turning=pack?ease(t,1.56,2.218):running?1:1-ease(t,.11,.72);
    const dip=pack?beat(t,.57,.918,1.266):running?0:beat(t,.913,1.18,1.529);
    const heave=pack?beat(t,.315,.608,.833):running?0:beat(t,1.23,1.583,1.866);
    const brace=pack?beat(t,1.137,1.355,1.558)+beat(t,1.767,1.91,2.21):
      running?0:beat(t,.175,.397,.607)+beat(t,.838,.98,1.153);
    const pat=clip==='unpack'?beat(t,1.962,2.096,2.247):0;
    const proud=clip==='unpack'?beat(t,1.706,1.962,2.373):0;
    gait=pack?ease(t,2.292,2.6):running?1:1-ease(t,0,.224);
    bar=pack?ease(t,2.208,2.436):running?1:1-ease(t,0,.198);
    const hop=4*jump*(1-jump);
    x=mix(x,back?-2.65:-2.826,away)+.043*dip+.03*pat;
    const steer=.05*away;
    z=mix(z,-.318,away)-.146*hop;
    [x,z]=[x*cos(steer)-z*sin(steer),z*cos(steer)+x*sin(steer)];
    yaw-=steer;
    y=.2*(1-away)+.315*hop;
    yaw-=back?PI*turning:0;
    const beatRun=sin(4*PI*run/clips.roll.stride);
    lean+=.54*dip-.201*heave+.317*brace+.19*hop+.217*pat-.25*proud;
    lean=mix(lean,(back?.342:.554)+.045*beatRun,gait);
    look+=.23*dip-.28*heave+.43*brace-.22*proud+.39*pat;
    look=mix(look,back?-.288:-.478,gait)+.05*beatRun;
    turn-=.19*hop+.12*proud;
    knee+=.812*dip+.621*brace+.51*hop+.198*pat;
    split+=.109*dip+.52*hop;
    left=pack?ease(t,.25,.5)-ease(t,1,1.223):running?0:ease(t,.84,1.05)-ease(t,1.617,1.814);
    right=pack?1-ease(t,.05,.187)+ease(t,.25,.453)-ease(t,.976,1.151):
      running?0:ease(t,.794,.992)-ease(t,1.675,1.905)+ease(t,1.941,2.096);
    fling=.68*hop+.31*proud;
  } else if(clip==='ready'){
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
  if(travel(clip)){
    // Clearance for the toe of the rigid boot when the knee folds.
    const tip=knee+split;
    const depth=.378*cos(knee-split)+.36*cos(tip)+.168*sin(tip)+.006;
    const engage=clip==='pack'?ease(t,0,.2):clip==='unpack'?1-ease(t,2.24,2.4):1;
    P.base.position.y+=engage*Math.max(0,depth-.748-P.base.position.y);
  }
  if(gait)jog(P,road(clip)?s.run:0,gait);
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
  if(bar){
    for(const [side,e] of [['L',1],['R',-1]]){
      const target=R.at('draw',[-1.812,.11,-.318+(back?1:-1)*.178*e]);
      R.reach(side,target,[e*.54,-1,back?.38:-.3],bar);
    }
  }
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
