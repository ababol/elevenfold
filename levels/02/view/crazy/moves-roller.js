// Poses use the unscaled joint trees. Returned root offsets and sockets are
// metres in the fight, with Old Barley scaled to .8 by the caller.
import {Vector3, Euler, Quaternion} from 'three';
// fold ends at roll(J,0,0). Aim and hop also return there (modulo
// whole revolutions). Continue from the x returned by aim. For a live
// crash, blend out the incoming spin before the stop. Add the final
// crash x to unfold's local x. Blend the seated pose to dizzy; the end
// of that loop matches kneel(1) with side -1. Kneel(2) continues it.
// XYZ socket outputs include the returned yaw, before root translation.
const {sin,cos,PI,atan2,hypot,min,max,exp,acos}=Math, tau=2*PI;
export const TIMES={
  radius:2.52, axle:2.52, closedAxle:2.06,
  fold:{long:2.2, rear:.46, stamp:.86, swap:1.23, open:1.23, mane:1.36, recover:2.2},
  aim:{long:1, rock:.58, hold:.62, release:.94, recover:1},
  roll:{long:Infinity},ride:{long:Infinity,radius:19.5},
  hop:{long:2.1, hold:.20, takeoff:.53, peak:.84, hit:1.15, rise:1.60, recover:2.1},
  crash:{long:.9,hit:.08,stop:.12,recover:.9},
  unfold:{long:1.6,swap:.7,land:1.08,recover:1.6},
  dizzy:{long:Infinity,period:2.4,step:.6},
  kneel:{long:1.1,jerk:.18,drop:.54,hit:.86,recover:1.1}
};
const clamp=(t,b=1)=>max(0,min(b,t)), mix=(a,b,t)=>a+(b-a)*t;
function ease(t,a=0,b=1){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const bump=(t,a,b,c)=>ease(t,a,b)*(1-ease(t,b,c));
const rest=new WeakMap();
function reset(J){
  let list=rest.get(J);
  if(!list){
    list=Object.values(J).map(j=>[j,j.position.clone(),j.quaternion.clone(),j.scale.clone()]);
    rest.set(J,list);
  }
  for(const [j,p,q,s] of list){j.position.copy(p);j.quaternion.copy(q);j.scale.copy(s)}
}
const legs=['FL','FR','BL','BR'], shoes=['FL','FR','BR','BL'];
const axis=(j,delta)=>{const a=atan2(j.position.y,j.position.x);j.position.x+=delta*cos(a);j.position.y+=delta*sin(a)};
function wheel(J,angle,squash=0,tilt=0,height=TIMES.axle*(1-squash)){
  J.body.position.y=height;
  J.body.scale.set(1+.39*squash,1-squash,1+.12*squash);
  J.body.rotation.x=tilt;
  J.wheel.rotation.z=angle;
}
// The rein anchors live on body but must follow the articulated cheek rings.
function bridles(J){
  const [,p]=rest.get(J).find(([joint])=>joint===J.head);
  for(const key of ['reinL','reinR']){
    J[key].position.sub(p).applyQuaternion(J.head.quaternion).add(J.head.position);
  }
}
function stream(J,a,speed,t,dir){
  for(let i=0;i<6;i++){
    const m=J['maneW'+i], phase=a+i*PI/3;
    m.rotation.z=-dir*speed*(.145+.11*sin(phase+2*t)+.06*sin(17*t+i));
    m.rotation.x=.066*speed*sin(12*t+i);

  }
}
// The ends bear against the rim as the road pushes them back.
// Use the actual axle orientation, so the outside tread also flexes in a turn.
function contact(J,weight=1){
  const down=new Vector3(0,-1,0).applyQuaternion(J.body.quaternion.clone().invert())
    .applyQuaternion(J.wheel.quaternion.clone().invert());
  for(let i=0;i<12;i++){
    const a=i*PI/6-.22, pressure=weight*ease(down.x*cos(a)+down.y*sin(a),.82,1)*(i===5||i===9?.42:1);
    const bar=J['rib'+i];
    bar.rotation.z-=.21*pressure;
    bar.scale.x*=1-.24*pressure;bar.scale.y*=1-.24*pressure;
    axis(bar,-.11*pressure);
  }
  for(let i=0;i<6;i++){
    const m=J['maneW'+i], a=i*PI/3-.16;
    const pressure=weight*ease(down.x*cos(a)+down.y*sin(a),.35,.96);
    m.scale.x*=1-.58*pressure;m.scale.y*=1-.58*pressure;
    axis(m,-.11*pressure);
  }
}
function deploy(J,at){
  // at is a continuous local opening phase, with the iron leading the hair.
  const extent=ease(at,0,.22);
  J.wheel.scale.set(.91+.09*extent,.91+.09*extent,.9+.1*extent);
  for(let i=0;i<12;i++){
    const bar=J['rib'+i], u=1-ease(at,.018*i,.018*i+.046);
    bar.rotation.z=-1.24*u;
    bar.scale.set(1-.48*u,1-.48*u,1);
    axis(bar,-.15*u);
  }
  for(let i=0;i<4;i++){
    const shoe=J['hoof'+shoes[i]], plate=J['plate'+i], u=1-ease(at,.067*i,.067*i+.23);
    shoe.rotation.z=-1.21*u; axis(shoe,-.23*u);
    plate.rotation.z=-.49*u;axis(plate,-.25*u);
  }
  for(let i=0;i<6;i++){
    const m=J['maneW'+i], u=1-ease(at,.13+i*.027,.29+i*.027);
    m.rotation.z=-.68*u;
    m.scale.set(1-.65*u,1-.65*u,1-.15*u);axis(m,-.093*u);
  }
}
function ready(J,dir,u){
  J.head.rotation.set(.28*u,dir*.44*u,-dir*.19*u);
  J.head.position.y-=.24*u;
  J.hornL.rotation.z=-.26*u;J.hornR.rotation.z=.26*u;
  J.mane0.rotation.z=dir*.41*u;
  J.jaw.rotation.x=.19*u;
}
// Fold the teeth under the weight of the hub and fan the free ones.
function brace(J,w,wide,t,dir){
  const down=new Vector3(0,-1,0).applyQuaternion(J.body.quaternion.clone().invert())
    .applyQuaternion(J.wheel.quaternion.clone().invert());
  for(let i=0;i<12;i++){
    const r=J['rib'+i], a=i*PI/6, d=down.x*cos(a)+down.y*sin(a);
    const low=ease(d,.32,.96), side=cos(a+J.wheel.rotation.z);
    const spread=wide?Math.abs(side)**3:ease(-dir*side,-.2,1);
    const reach=w*spread*(wide?1:1-.77*low);
    axis(r,(wide?.22:.18)*reach-.34*w*low);
    r.scale.x+=.58*reach;r.scale.y+=.58*reach;
    if(wide)r.rotation.z-=.09*side*reach;
    r.rotation.z+=w*((wide?-.22*side:.34)*spread-.7*low+.06*sin(53*t+3*i)*(1-low));
  }
  for(let i=0;i<4;i++){
    const a=PI/6+i*PI/2, d=down.x*cos(a)+down.y*sin(a);
    for(const n of ['hoof'+shoes[i],'plate'+i])axis(J[n],-.32*w*ease(d,.45,1));
  }
  for(let i=0;i<6;i++){
    const m=J['maneW'+i], a=i*PI/3+J.wheel.rotation.z;
    m.rotation.z+=w*(.13*sin(t*34+i)-.29*ease(-sin(a),0,1));
    if(wide){
      axis(m,.19*w*Math.abs(cos(a))**3);
      m.rotation.z-=.65*w*ease(sin(a),.3,1);
    }
  }
}
export function aim(J,t,dir=-1){
  reset(J);t=clamp(t,1);
  const load=ease(t,0,.58), hold=load*(1-ease(t,.94,1));
  const spin=clamp((t-.18)/.82);
  wheel(J,dir*(.41*load+(tau-.41)*spin**3),.045*hold);
  J.body.quaternion.setFromEuler(new Euler(.09*hold,dir*1.07*hold,-dir*.34*hold,'ZXY'));
  J.body.position.y+=.38*hold;
  J.head.position.z+=.71*hold;
  ready(J,dir,ease(t,.16,.62)*(1-ease(t,.94,1)));
  J.head.rotation.x+=.15*hold;
  J.head.rotation.y-=dir*.42*hold;
  J.hornL.rotation.z+=.69*hold;J.hornR.rotation.z-=.69*hold;
  J.head.position.y-=.13*hold;
  stream(J,J.wheel.rotation.z,spin*hold,t,-dir);
  brace(J,hold,false,t,dir);
  contact(J);bridles(J);
  return {x:-dir*(1.16*load-.29*ease(t,.94,1)),y:0};
}
export function roll(J,way,speed,dir=-1,t=0){
  reset(J);
  return travelling(J,way,speed,dir,t);
}
function travelling(J,way,speed,dir,t,lean){
  t=max(0,t);
  const v=clamp(Math.abs(speed)/22), a=-dir*way/TIMES.radius;
  wheel(J,a,v*(.032+.014*cos(4*a)));
  ready(J,dir,.64*v);J.head.rotation.z+=.04*v*sin(4*a);
  J.body.rotation.x=lean??(.045*v);
  J.body.position.y=TIMES.axle+.67*Math.abs(sin(lean??.045*v));
  stream(J,a,v,t,dir);
  contact(J);bridles(J);
  return {x:dir*way,y:0,angle:a};
}
// Distance parameter, including the approach from each end of the road.
// Pass +1 as the last argument to take the mirror path from left to right.
export function ride(J,a,speed,t=0,dir=-1,phase=0){
  reset(J);a=clamp(a);t=max(0,t);
  const R=TIMES.ride.radius, start=-.34;
  // Cubic road entry with a horizontal tangent and a tangent to the circle.
  // Arc length, not the Bezier parameter, drives both position and spin.
  const X=R*cos(start), Z=-16-R*sin(start), U=X+5.25*sin(start), W=Z+5.25*cos(start);
  function entry(u){
    const v=1-u;
    const dx=3*(1.02*v*v+2*(U-15.02)*v*u+(X-U)*u*u);
    const dz=3*(2*W*v*u+(Z-W)*u*u);
    return {x:14*v**3+3*15.02*v*v*u+3*U*v*u*u+X*u**3,z:3*W*v*u*u+Z*u**3,s:hypot(dx,dz)};
  }
  function length(u){
    let d=0;
    for(let i=0;i<64;i++)d+=entry((i+.5)*u/64).s;
    return d*u/64;
  }
  const end=length(1),total=2*end+R*(PI-2*start),edge=min(a,1-a),d=edge*total;
  const theta=start+(d-end)/R, blend=ease(edge,0,.12), side=a<.5?1:-1;
  let x=R*cos(theta),z=-16-R*sin(theta);
  if(d<end){
    let u=d/end;
    for(let k=0;k<4;k++)u+=(d-length(u))/entry(u).s;
    ({x,z}=entry(u));
  }
  const lean=.365*clamp(Math.abs(speed)/21)*blend;
  travelling(J,a*total-phase*dir*TIMES.radius,speed,dir,t,mix(.045*clamp(Math.abs(speed)/22),lean,blend));
  return {x:-dir*side*x,y:0,z,yaw:-dir*side*blend*(theta-PI/2),lean,way:a*total};
}
export function hop(J,t,dir=-1){
  reset(J);t=clamp(t,TIMES.hop.long);
  const load=ease(t,0,.2)*(1-ease(t,.50,.56)), flight=clamp((t-.53)/.62);
  const slam=ease(t,.845,1.148), rise=ease(t,1.6,1.97);
  const shock=bump(t,1.15,1.19,1.34), bank=slam-rise;
  const wobble=bump(t,1.86,1.963,2.025)-.43*bump(t,1.97,2.034,2.1);
  const a=-dir*(tau*ease(t,.51,1.15)-.39*load+.145*shock+.17*wobble);
  const stretch=bump(t,.492,.571,.757), squash=.116*load-.05*stretch;
  const tilt=-PI/2*bank+.23*wobble;
  wheel(J,a,squash,tilt,2.52*(1-squash)*cos(tilt)+1.81*Math.abs(sin(tilt))-.11*shock-.12*load);
  ready(J,dir,.78*load);
  J.head.rotation.x-=.33*stretch-.28*shock;
  J.head.position.y-=.23*load;
  // Counter-rotate the hub on the flattened drum so the lens faces out.
  J.head.rotation.x+=1.36*bank;
  J.head.rotation.y+=dir*.38*bank;
  J.head.position.z+=.42*bank;
  J.mane0.rotation.x+=.6*shock;
  for(let i=0;i<12;i++){
    const rib=J['rib'+i];rib.rotation.z=.41*bank;
    axis(rib,.29*bank);
  }
  stream(J,a,stretch+shock,t,dir);
  J.hornL.rotation.z+=.71*load;J.hornR.rotation.z-=.71*load;
  brace(J,load,true,t,dir);
  contact(J,1-bank);
  bridles(J);
  return {x:dir*4.8*flight,y:16*flight*(1-flight)};
}
function wreck(J,t,dir){
  const hit=ease(t,0,.08), kick=bump(t,.066,.148,.39), fall=ease(t,.18,.77);
  const shake=sin(39*(t-.08))*exp(-7*max(0,t-.08))*hit*(1-ease(t,.7,.9));
  wheel(J,-dir*(.45*(1-(1-clamp(t/.08))**2)+.052*shake),.113*hit,.39*fall);
  J.body.position.y+=.28*fall;
  J.head.position.x+=dir*(.63*kick+.18*shake);
  J.head.rotation.set(.59*kick+.28*fall,dir*.6*kick,-dir*(.86*kick+.47*fall));
  J.jaw.rotation.x=.4*hit;
  J.mane0.rotation.x=2.49*ease(t,.133,.436)+.32*shake;
  J.mane0.scale.y+=1.36*ease(t,.174,.47);
  J.mane0.position.z+=.43*ease(t,.145,.45);
  J.body.rotation.z=-dir*(.43*kick-.19*fall);
  for(let i=0;i<12;i++){
    const rib=J['rib'+i], a=i*PI/6+J.wheel.rotation.z;
    rib.rotation.z=-dir*.68*hit*ease(dir*cos(a),.45,1);
  }
  for(let i=0;i<6;i++)J['maneW'+i].rotation.z=-dir*(.42*kick+.26*fall);
  contact(J,1-.7*hit);
  bridles(J);
  return {x:dir*1.14*(1-(1-clamp(t/.08))**2),y:0};
}
export function crash(J,t,dir=-1){
  reset(J);return wreck(J,clamp(t,.9),dir);
}

// Work up to the model origin, never through an externally positioned root.
function socket(J,j){
  const v=new Vector3();
  for(let b=j;b;b=b.parent){
    v.multiply(b.scale).applyQuaternion(b.quaternion).add(b.position);
    if(b===J.base || b===J.body)break;
  }
  return v;
}
function facts(B,turn=0){
  const result={x:0,y:0,turn}, yaw=new Quaternion().setFromEuler(new Euler(0,turn,0));
  for(const name of ['eye','reinL','reinR']){
    const p=socket(B,B[name]).multiplyScalar(.8).applyQuaternion(yaw);
    result[name+'X']=p.x;result[name+'Y']=p.y;result[name+'Z']=p.z;
  }
  return result;
}
// Two-link legs in a vertical plane through the hip and the requested footprint.
// Each target is [forward, lift, lateral] relative to its own standing hoof.
function bull(B,q,feet=[]){
  const trunk=B.body, origin=trunk.position.clone();
  trunk.position.add(new Vector3(q.x||0,q.y||0,q.z||0));
  trunk.rotation.set(q.pitch||0,0,q.roll||0);
  B.neck.rotation.set(q.neck||0,q.bend||0,0);
  B.head.rotation.set(q.head||0,q.yaw||0,q.twist||0);
  B.jaw.rotation.x=q.jaw||0;
  B.tailA.rotation.x=q.tail||0;B.tailB.rotation.y=q.swing||0;
  B.ringL.rotation.z=q.swing||0;B.ringR.rotation.z=-(q.swing||0);
  for(let i=0;i<3;i++)B['mane'+i].rotation.x=(q.mane||0)*[.62,1,.77][i];
  if(q.eyeHeight!=null)trunk.position.y+=q.eyeHeight/.8-socket(B,B.eye).y;
  const inv=trunk.quaternion.clone().invert();
  for(const [i,n] of legs.entries()){
    const hip=B['leg'+n],shin=B['shin'+n],hoof=B['hoof'+n];
    const [forward=0,lift=0,side=0]=feet[i]||[];
    const delta=origin.clone().add(hip.position);
    delta.y=.54+lift;delta.z+=forward;delta.x+=side;

    delta.sub(socket(B,hip));
    const bank=atan2(delta.x,-delta.y),line=atan2(-delta.z,hypot(delta.y,delta.x));
    const u=shin.position,v=hoof.position,l=u.length(),m=v.length(),r=max(.001,min(l+m-.00001,delta.length()));
    const bend=(i<2?-1:1)*acos(max(-1,min(1,(l*l+r*r-m*m)/(2*l*r))));
    const lower=atan2(-l*sin(bend),r-l*cos(bend));
    const upper=line+bend-atan2(-u.z,-u.y),down=line+lower-atan2(-v.z,-v.y);
    hip.quaternion.setFromEuler(new Euler(upper,0,bank,'ZXY')).premultiply(inv);
    shin.rotation.x=down-upper;
    hoof.rotation.set(-down+(i<2?(q.tuck||0)*ease(lift,0,.7):0),0,-bank);
  }
}
// Fold the long bones against the ribcage before rolling the whole mass.
function curl(B,u,angle){
  const body=B.body, v=ease(u,0,.87);
  body.scale.set(1-.32*v,1-.34*v,1-.36*v);
  body.position.y=mix(body.position.y,2.77,v)+.77*sin(PI*u);
  body.position.z*=1-v;body.position.x-=.93*v*sin(angle);
  body.rotation.set(mix(body.rotation.x,.18,v),0,angle,'ZXY');
  B.neck.rotation.x=mix(B.neck.rotation.x,1.31,v);
  B.head.rotation.x=mix(B.head.rotation.x,1.02,v);
  B.tailA.rotation.x=mix(B.tailA.rotation.x,-1.2,v);
  B.tailB.rotation.x=-1.29*v;
  for(let i=0;i<3;i++){
    const m=B['mane'+i];m.scale.set(1-.18*v,1-.48*v,1-.39*v);
    m.rotation.x=mix(m.rotation.x,[.29,-.46,.53][i],v);
    m.position.z+=v*[.58,.65,.31][i];
  }
  for(const n of legs){
    const hip=B['leg'+n],sign=n[0]==='F'?1:-1;
    hip.quaternion.slerp(new Quaternion().setFromEuler(new Euler(-.15*sign,0,n[1]==='L'?-.34:.34)),v);
    B['shin'+n].rotation.x=mix(B['shin'+n].rotation.x,2.12*sign,v);
    B['hoof'+n].rotation.x*=1-v;
    hip.scale.setScalar(1-.23*v);
  }
  for(const n of ['L','R']){
    const h=B['horn'+n];h.scale.setScalar(1-.49*v);h.rotation.z=(n==='L'?1:-1)*.52*v;
  }
}
export function fold(B,J,t){
  reset(B);reset(J);t=clamp(t,2.2);
  if(t<TIMES.fold.swap){
    const rear=ease(t,.06,.46)*(1-ease(t,.691,.86)), land=bump(t,.71,.926,1.17);
    const bow=ease(t,.836,1.092), tuck=ease(t,.972,1.23);
    const pitch=-.837*rear+.19*land+.24*bow;
    bull(B,{pitch,y:2.91*sin(-pitch)-.42*rear-.76*land-.55*bow,z:-1.19*rear+.41*bow,
      neck:.14*rear+.34*bow,head:.19*rear+.27*bow,jaw:.31*rear,roll:.38*tuck,tail:.76*rear,
      mane:-.37*rear+.42*bump(t,.841,.99,1.18),tuck:.96},
      [[1.14*rear,6.53*rear+3*tuck],[.34*rear,5.9*rear+3*tuck],[0,2*tuck],[0,2*tuck]]);
    const f=clamp((t-.97)/.26);
    // Hermite roll, arriving at a quarter turn at 8 radians per second.
    curl(B,tuck,PI/2*ease(f)+8*.26*f*f*(f-1));
    B.body.position.y+=max(0,1.28-socket(B,B.eye).y)*ease(t,.9,1.04)*(1-tuck);
    return {who:'barley',x:-.54*tuck,y:0,turn:-1.2*(1-tuck)};
  }
  const u=t-TIMES.fold.swap, spin=clamp(u/.88), load=bump(t,1.81,2.083,2.2);
  const a=-3.5*PI*(1-ease(spin))+8*.88*spin*(1-spin)**2;
  wheel(J,a,.108*load,0,mix(TIMES.closedAxle,TIMES.axle,ease(u,0,.19))-.27*load);
  deploy(J,u);
  ready(J,-1,load*.67);
  contact(J,ease(u,0,.19));
  bridles(J);
  return {who:'roller',x:-.54*(1-ease(spin)),y:0,turn:0};
}
function sitting(B,s,hit=0,to=null,u=0){
  const q={pitch:-.46*s,y:-1.82*s-.42*hit,z:-1.35*s,neck:.39*s+.28*hit,
    head:.23*s+.26*hit,twist:-.235*s,roll:0,jaw:.37*s,mane:.42*hit,tail:.4*s};
  const feet=[[.47*s,0,.2*s],[.25*s,0,-.25*s],[-.86*s,0,.62*s],[-.91*s,0,-.62*s]];
  if(to){
    for(const k of Object.keys({...q,...to.q}))q[k]=mix(q[k]||0,to.q[k]||0,u);
    feet.forEach((v,i)=>{
      const step=ease(u,i%2?.13:0,i%2?1:.87);
      v.forEach((x,k)=>v[k]=mix(x,to.feet[i][k],step));
      v[1]+=.76*sin(PI*step);
    });
  }
  bull(B,q,feet);
}
export function unfold(B,J,t,dir=-1){
  reset(B);reset(J);t=clamp(t,1.6);
  if(t<.7){
    const u=ease(t,.06,.7), sway=sin(17*t)*sin(PI*t/.7),close=ease(t,.49,.7);
    const tilt=.39+.87*sin(PI*u)+.33*sway-.39*u;
    wheel(J,-dir*(.45+(PI/2-.45)*u+4.2*(t-.7)*u),.113*(1-u),tilt,
      mix(2.515,2.14,close)+.48*sin(2*tilt)*u);
    J.wheel.scale.setScalar(1-.24*close);
    J.body.rotation.z=dir*(.19*(1-u)+.36*sway);
    J.mane0.position.z+=.43*(1-u);
    for(let i=0;i<12;i++){
      const rib=J['rib'+i],a=i*PI/6-dir*.45;
      rib.rotation.z-=dir*.68*(1-u)*ease(dir*cos(a),.45,1);
    }
    J.head.rotation.set(.28*(1-u),0,-dir*.47*(1-u));
    J.jaw.rotation.x=.4*(1-u);J.mane0.rotation.x=2.49*(1-u);J.mane0.scale.y+=1.36*(1-u);
    for(let i=0;i<6;i++)J['maneW'+i].rotation.z-=dir*.26*(1-u);
    contact(J,.3*(1-u));
    bridles(J);
    return {who:'roller',x:0,y:0,turn:sway*.34};
  }
  const u=ease(t,.7,1.08), slam=bump(t,1.04,1.146,1.47);
  sitting(B,1,slam);curl(B,1-u,-dir*(PI/2+4.2*(t-.7))*(1-u));
  return {who:'barley',x:0,y:1.08*bump(t,.7,.889,1.08),turn:dir*.46*u};
}
function stagger(t,side){
  t=max(0,t)%TIMES.dizzy.period;
  const p=t*tau/2.4, s=side<0?-1:1, sway=sin(p)*s;
  const feet=legs.map((_,i)=>{
    const phase=(t+[0,.6,1.5,2.1][i])%2.4;
    const step=ease(phase,0,.52)-ease(phase,1.2,1.72);
    const lift=bump(phase,0,.22,.52)+bump(phase,1.2,1.42,1.72);
    return [(i<2?1.05:.64)*(2*step-1),lift*(i<2?1.6:.82), (i%2?1:-1)*step*(i<2?2.84:.92)];
  });
  const q={x:.76*sway,y:-1.32-.19*cos(2*p),z:.68*sin(2*p-.78),pitch:.098+.102*cos(p),roll:.112*sway,
    neck:.18*cos(p-.47),bend:.25*s*sin(p-.51),head:.25+.28*cos(p-.82),yaw:.32*s*sin(p-.85),
    twist:.43*s*sin(p-1.24),jaw:.39+.19*sin(2*p-.64),tail:.35+.26*cos(p),swing:.66*cos(p-.31),mane:.34*sin(2*p-1)};
  return {q,feet,p,s};
}
// Wet, heavy locks run along the neck instead of lifting with the skull.
function drape(B,sway){
  for(let i=0;i<3;i++){
    const m=B['mane'+i];
    m.scale.set([.91,.96,.93][i],[.57,.7,.62][i],.82);
    m.rotation.set([-.28,-.35,-.42][i]+.06*sway,0,.13*sway);
    m.position.y-=.13;
  }
}
export function dizzy(B,t,side=-1){
  reset(B);
  const {q,feet,p,s}=stagger(t,side);
  bull(B,q,feet);
  drape(B,sin(p-.7)*s);
  B.eye.position.x+=.17*sin(2*p);B.eye.position.y+=.13*cos(3*p);
  return facts(B,s*.46);
}
export function kneel(B,t,n=2,dir=-1,play=false,strainLift=0){
  reset(B);t=max(0,t);
  const two=n===2, pull=two?1:ease(t,0,.18), strain=two?1:ease(t,.2,.77);
  const drop=two?ease(t,.18,.86):0, buck=two?bump(t,0,.134,.34):bump(t,0,.18,.56);
  const hit=two?bump(t,.76,.9,1.1):0, twist=pull*(1-drop);
  const breath=.065*sin(4*(t-1.1))*ease(t,1.1,1.4);
  // Bring the breastbone down first, then lift the brow to expose the lens.
  const q={x:-.77*twist,y:-1.31-.53*pull-.52*buck,z:.38*drop-.54*strain*(1-drop),
    pitch:.11+.46*drop,neck:.23-.045*drop-.21*strain*(1-drop),head:.39-1.03*drop+.2*buck,
    roll:-.16*twist,yaw:-.31*twist-.22*buck,bend:-.18*twist,twist:.54*twist-.13*hit,
    mane:.44*hit-.3*buck,jaw:.21-.16*drop+.14*hit,swing:.38*twist};
  const feet=[];
  if(!two){
    const from=stagger(0,-1), w=ease(t,0,.18);
    for(const k of Object.keys(from.q))q[k]=mix(from.q[k],q[k]||0,w);
    for(let i=0;i<4;i++){
      const start=i*.106, u=ease(t,start,start+.24);
      const target=from.feet[i].map(x=>x*(1-u));
      target[1]+=.8*bump(t,start,start+.115,start+.24);
      feet.push(target);
    }
    B.eye.position.y+=.13*(1-w);
  }
  bull(B,q,feet);
  const facing=dir*(play?.62:.698);
  const turn=mix(-.46,facing,drop);
  if(two){
    const shift=facts(B,turn).eyeZ*drop/.8;
    // Step back onto the arrow line in diagonal pairs. Keep footprints
    // fixed in fight space through the turn and the breathing cycle.
    const height=mix(socket(B,B.eye).y*.8,(play?1.72:1.35)+breath-.14*hit+strainLift,drop);
    const move=new Vector3(sin(turn)*shift,0,-cos(turn)*shift);
    reset(B);
    const up=new Vector3(0,1,0);
    for(const [i,n] of legs.entries()){
      const foot=B.body.position.clone().add(B['leg'+n].position);
      const start=(i===0||i===3)?.085:.24, f=ease(t,start,start+.56);
      const old=foot.clone().applyAxisAngle(up,-.46);
      const goal=foot.clone().applyAxisAngle(up,facing);goal.z-=3.86;
      const point=old.lerp(goal,f).applyAxisAngle(up,-turn).sub(foot);
      feet.push([point.z,.92*sin(PI*f),point.x]);
    }
    bull(B,{...q,x:q.x+move.x,z:q.z+move.z,eyeHeight:height},feet);
    B.hornL.rotation.z+=.25*drop;B.hornR.rotation.z-=.25*drop;
  }
  drape(B,sin(.7)*(1-pull)+.44*twist+.26*hit);
  return facts(B,turn);
}

// World-space centerline. way is the trailing sign (-1 or +1) or
// {side, pin:Vector3, grip:0..1, rows}. Samples include both ends.
export function reinLine(start,way,t=0){
  const {side=1,pin,grip=1,rows=33}=typeof way==='number'?{side:way}:way;
  const s=side<0?-1:1, k=pin?clamp(grip):0;
  t=max(0,t);
  const tail=new Vector3(start.x+s*4.43,.09,start.z-2.8);
  if(pin)tail.lerp(pin,k);
  const bend=start.clone().lerp(tail,.53);
  bend.y=max(.08,bend.y-(1-k)*2.12);
  bend.x+=s*.58*(1-k)*sin(6*t);
  return Array.from({length:rows},(_,i)=>{
    const u=i/max(1,rows-1),v=1-u;
    const p=start.clone().multiplyScalar(v*v).addScaledVector(bend,2*u*v).addScaledVector(tail,u*u);
    p.y=max(.055,p.y);return p;
  });
}

// Rules adapter. Poses above remain seekable. Only the transitions and the
// rolling distance need a history, owned by the instance, never by the clip.
const playback=new WeakMap();
const duration={break:4.4,rollWarn:1.05,ride:2.5,hopWarn:.9,hop:.72,dizzy:5.8,kneel:4.6,idle:.75};
function channel(fig){
  const joints=Object.values(fig.J);
  if(!rest.has(fig.J)){
    for(const {name,at} of fig.joints||[]){
      const j=fig.J[name];
      if(j&&at){j.position.fromArray(at);j.quaternion.identity();j.scale.setScalar(1)}
    }
  }
  // The quaternion alone does not reset Three's remembered Euler order.
  for(const j of joints)j.rotation.order='XYZ';
  reset(fig.J);
  const buffer=()=>joints.map(j=>({p:j.position.clone(),q:j.quaternion.clone(),s:j.scale.clone()}));
  return {joints,last:buffer(),from:buffer()};
}
function savePose(ch){
  for(let i=0;i<ch.joints.length;i++){
    const j=ch.joints[i],v=ch.last[i];
    v.p.copy(j.position);v.q.copy(j.quaternion);v.s.copy(j.scale);
  }
}
function beginBlend(ch){
  ch.from.forEach((v,i)=>{
    const a=ch.last[i];v.p.copy(a.p);v.q.copy(a.q);v.s.copy(a.s);
  });
}
function blendPose(ch,u,dt,spin){
  for(let i=0;i<ch.joints.length;i++){
    const j=ch.joints[i],a=ch.from[i],prev=ch.last[i];
    if(u<1){
      j.position.lerp(a.p,1-u);
      j.scale.lerp(a.s,1-u);
      if(!spin||j.name!=='wheel')j.quaternion.slerp(a.q,1-u);
    }
    // A folded knee can cross the IK branch cut during an interruption.
    // Always follow the short arc and limit its speed, even at low frame rates.
    if(j.name!=='wheel'){
      const d=j.quaternion.angleTo(prev.q);
      if(d>dt*14)j.quaternion.slerp(prev.q,1-14*dt/d);
    }
  }
}
function braceBull(B,t){
  const stagger=bump(t,1.35,1.76,2.2), stamp=bump(t,1.04,1.32,1.5);
  const fall=bump(t,1.32,1.49,1.74), breath=sin(t*4)*.048*(1-ease(t,1.6,2.2));
  const feet=legs.map((_,i)=>{
    const a=1.28+.07*i,c=1.81+.045*i,spread=ease(t,a,a+.21)-ease(t,c,c+.21);
    return [(.26-i*.11)*spread,(i===0?2.16*stamp:0)+.56*(bump(t,a,a+.1,a+.21)+bump(t,c,c+.1,c+.21)),
      (i%2?-1:1)*.86*spread];
  });
  bull(B,{pitch:-.11*stamp+.17*fall,roll:.13*stagger*sin(14*t),x:.64*stagger*sin(13*t),
    y:-.94*fall-.83*stagger-.37*stamp+breath,neck:-.26*stamp+.23*fall,
    head:.17*stagger+breath,bend:.23*stagger,twist:-.19*stagger,mane:.25*fall,tail:.38*stamp},feet);
}
export function idleWheel(J,a,t){
  const pulse=.014*(1+sin(4*t));
  wheel(J,a,pulse);
  J.head.position.y+=.072*sin(4*t-.4);
  J.jaw.rotation.x=.1+.058*sin(4*t-.8);
  stream(J,a,.13,t,-1);contact(J);bridles(J);
}
// The spare wheel rig has no second body. Let it precess around the rim,
// then catch on the low teeth and keep the exposed lens on the arrow line.
function stranded(J,t,dir,pinned){
  const p=t*tau/2.4, shake=sin(2*p), strain=pinned?ease(t,3.98,4.6):0;
  const tilt=pinned?.63+.035*sin(5*t)-.07*strain:.37+.44*shake;
  wheel(J,dir*(.45+.36*sin(p)),.055,tilt,2.51+.16*sin(tilt));
  J.body.rotation.z=pinned?0:.46*cos(2*p);
  J.head.rotation.set(-tilt*.62,pinned?dir*.25:.46*cos(p),.23*sin(p));
  if(pinned){
    J.head.position.y-=.62;
    J.head.position.z+=.39;
    J.head.rotation.y=-dir*.14;
  }
  J.jaw.rotation.x=.24+.11*sin(2*p);
  if(!pinned){
    J.eye.position.x+=.125*cos(3*p);J.eye.position.y+=.125*sin(3*p);
    J.body.position.x=.6*cos(2*p);
  }else{
    J.body.rotation.y=dir*.54;
    const eye=socket(J,J.eye);
    J.body.position.z-=eye.z;
    J.body.position.y+=1.69+.06*sin(4*t)+.11*strain-eye.y;
  }
  contact(J);bridles(J);
}
function dustPulse(t,at,width=.19){return bump(t,at-width*.4,at,at+width)}
export function poseRoller(f,b,stage,dt,time,old){
  const J=f.J,B=old?.J,mode=b.mode,dir=b.face<0?-1:1;
  const x=b.x/20, center=stage.x/20;
  dt=max(0,dt||0);
  let s=playback.get(f);
  const fresh=!s||time<s.time||old!==s.old;
  if(fresh){
    s={old,w:channel(f),bull:old?channel(old):null,angle:0,x,time,mode:null,
      pos:new Vector3(x,f.root.position.y,0),yaw:0,wasBull:false};
    playback.set(f,s);
  }
  const changed=mode!==s.mode||b.t>s.remaining+1e-5;
  s.remaining=b.t;
  if(changed){
    s.entryX=s.x;s.prev=s.mode;s.mode=mode;s.elapsed=0;s.phase=s.angle;
    s.loose=false;
    s.from=s.pos.clone();s.yaw0=s.yaw;s.sourceBull=s.wasBull;
    s.refold=s.sourceBull&&mode==='idle';
    s.switchRig=!fresh&&B&&!s.sourceBull&&(mode==='break'||mode==='kneel');
    s.repeatKneel=!fresh&&s.prev==='kneel'&&mode==='kneel';
    s.exitBull=s.sourceBull&&!s.refold&&mode!=='break'&&mode!=='kneel';
    s.step=s.sourceBull&&(s.refold||mode==='break'||mode==='kneel'&&!s.repeatKneel);
    s.land=mode==='idle'&&s.prev==='hop'&&s.air>.92;
    const quick=s.land||mode==='roll'||mode==='ride'||mode==='hop'||mode==='dizzy';
    s.blend=fresh?0:s.step||s.switchRig||s.exitBull?.30:quick?.12:.26;
    beginBlend(s.w);if(B)beginBlend(s.bull);
  }
  s.elapsed+=fresh?0:dt;
  const age=s.elapsed,t=duration[mode]?clamp(duration[mode]-b.t,duration[mode]):age;
  const a=mode==='ride'?clamp(b.round3??t/2.5):0;
  let ox=0,yaw=0,z=0,y=f.root.position.y,show=false,dust=0;
  reset(J);if(B)reset(B);
  if(mode==='break'){
    const u=t-2.2;
    if(B&&u<0){
      show=true;braceBull(B,t);yaw=-1.2;dust=dustPulse(t,1.49);
    }else if(B){
      const p=fold(B,J,u);
      show=p.who==='barley';yaw=p.turn;ox=p.x;
      dust=max(dustPulse(u,.86),dustPulse(u,1.23,.25));
    }else{
      const k=ease(t,2.4,3.43);
      wheel(J,-tau*k,.08*sin(PI*k),0,mix(TIMES.axle,TIMES.closedAxle,k*(1-ease(t,3.43,3.7))));
      deploy(J,.74*(1-k)+max(0,t-3.43));contact(J);dust=dustPulse(t,3.43);
    }
  }else if(mode==='rollWarn'){
    // Give the cocked pose its full hold but a longer release than the study.
    const u=t<.90?t*.94/.90:.94+.06*(t-.90)/.15;
    const p=aim(J,u,dir);ox=p.x*(1-ease(t,.9,1.05));
  }else if(mode==='roll'){
    const dx=x-s.x, speed=dt>0?Math.abs(dx)/dt:s.speed||0;
    s.speed=speed;
    travelling(J,dir*(dx-s.angle*TIMES.radius),speed,dir,time);
  }else if(mode==='ride'){
    const edge=b.edge<0?-1:1;
    const p=ride(J,a,38.3,time,-edge,s.phase);
    ox=center+p.x+edge*.6*(1-ease(a,0,.085)-ease(a,.915,1))-x;z=p.z;yaw=p.yaw;
  }else if(mode==='hopWarn'){
    hop(J,.53*t/.9,dir);
  }else if(mode==='hop'){
    s.air=t/.72;
    hop(J,.53+.62*s.air,dir);dust=dustPulse(t,.72);
  }else if(mode==='dizzy'){
    if(t<.36){
      crash(J,t*2.5,dir);
      J.wheel.rotation.z+=s.phase;
      ox=-dir*.43*bump(t,0,.094,.36);
      dust=dustPulse(t,.04,.3);
    }else if(B&&t<1.10){
      const at=t<.63?(t-.36)*.7/.27:t<.91?.7+(t-.63)*.38/.28:1.08+(t-.91)*.52/.19;
      const p=unfold(B,J,at,dir);
      show=p.who==='barley';yaw=p.turn;y=p.y;
      J.wheel.rotation.z+=s.phase;
      dust=max(dustPulse(t,.63,.2),dustPulse(t,.91));
    }else if(B){
      const u=ease(t,1.10,1.44), step=stagger(t-1.10,dir);
      sitting(B,1,0,step,u);
      const mane=[0,1,2].map(i=>B['mane'+i].rotation.x);
      drape(B,sin(step.p-.7)*dir);
      for(let i=0;i<3;i++){
        const lock=B['mane'+i];
        lock.scale.lerp(new Vector3(1,1,1),1-u);
        lock.position.y+=.13*(1-u);
        lock.rotation.x=mix(mane[i],lock.rotation.x,u);
        lock.rotation.z*=u;
      }
      B.eye.position.x+=.17*u*sin(2*step.p);B.eye.position.y+=.13*u*cos(3*step.p);
      show=true;yaw=dir*.46;
    }else{
      if(!s.loose){
        s.loose=true;
        beginBlend(s.w);
      }
      stranded(J,t-.36,dir,false);
      J.wheel.rotation.z+=s.phase;
    }
  }else if(mode==='kneel'){
    if(B){
      show=true;
      const lift=ease(t,3.87,4.6);
      const p=kneel(B,(s.repeatKneel?1.1:.18)+t*1.52,2,dir,true,.075*lift);
      yaw=p.turn;
      B.head.rotation.z+=.053*lift*sin(20*t);
      B.jaw.rotation.x+=.23*lift;
      B.tailA.rotation.x+=.86*lift;
      B.mane0.rotation.x-=.21*lift;

    }else stranded(J,t,dir,true);
    dust=dustPulse(t,.45);
  }else if(s.land&&age<.75){
    hop(J,1.15+min(.45,age)+.5*ease(age,.45,.75),dir);
    dust=1-ease(age,0,.22);
  }else if(s.refold&&age<.75){
    const p=fold(B,J,.98+.25*clamp(age/.36)+.97*clamp((age-.36)/.39));
    show=p.who==='barley';yaw=p.turn;ox=p.x;dust=dustPulse(age,.36,.25);
  }else{
    idleWheel(J,s.refold?.38*(age-.75):s.phase+.38*age,b.round===0 ? age : time);
  }
  // The hidden rig waits in the matching compact pose. This is also the
  // transfer pose for a hit that cuts straight from wheel to live bull.
  if(B&&!show){
    reset(B);curl(B,1,PI/2);
  }else if(show){
    reset(J);wheel(J,PI/2,0,0,TIMES.closedAxle);deploy(J,0);
  }
  let mixIn=s.blend?ease(age,0,s.blend):1;
  // Unweight the hooves before a large, unplanned change of stance.
  // The arc begins before the turn and ends just after the feet line up.
  if(s.step&&age<.30)mixIn=ease(age,.033,.267);
  let wheelMix=s.loose&&!fresh?ease(t,.36,.57):mixIn,bullMix=mixIn;
  if(s.exitBull&&age<.30){
    bullMix=ease(age,0,.15);wheelMix=ease(age,.15,.30);
    show=age<.15;dust=max(dust,dustPulse(age,.15,.16));
  }
  if(s.switchRig&&age<.30){
    wheelMix=ease(age,0,.15);bullMix=ease(age,.15,.30);
    show=age>=.15;dust=max(dust,dustPulse(age,.15,.16));
    yaw*=bullMix;
  }

  const target=new Vector3(x+ox,y,z);
  if(mixIn<1){
    const from=s.from.clone();
    if(s.land)from.y=0;
    if(mode==='roll'||mode==='ride'||mode==='hop'){
      // The rules own travel and height. Blend only the residual pose offset.
      from.x+=target.x-s.entryX;from.z+=target.z;
      if(mode==='hop')from.y+=y;
    }
    target.lerp(from,1-mixIn);
    yaw=mix(s.yaw0,yaw,mixIn);
  }
  if(!fresh){
    blendPose(s.w,wheelMix,dt,mode==='roll'||mode==='ride');
    if(B)blendPose(s.bull,bullMix,dt,false);
  }
  if(show&&mode==='dizzy'){
    B.body.position.y+=.38*bump(t,.81,.883,1.012);
  }
  if(show&&s.step&&age<.30){
    const lift=s.prev==='dizzy'&&mode==='kneel'?.34:.59;
    B.body.position.y+=lift*sin(PI*age/.30)**2;
  }
  s.angle=J.wheel.rotation.z;s.time=time;s.x=x;s.pos.copy(target);s.yaw=yaw;s.wasBull=show;
  savePose(s.w);if(B)savePose(s.bull);
  f.root.visible=!show;
  if(old)old.root.visible=show;
  for(const g of old?[f,old]:[f]){
    g.root.position.copy(target);g.root.rotation.set(0,yaw,0);
  }
  const active=show?B:J;
  const out=f.facts??={};
  for(const key of ['eye','reinL','reinR']){
    const point=active[key].getWorldPosition(new Vector3());
    out[key]={x:point.x,y:point.y,z:point.z};
  }
  out.dust=clamp(dust);
  const low=s.land||mode==='hop'||mode==='kneel'||mode==='dizzy'&&t<.36;
  out.dustAt={x:target.x,y:target.y+(low?.16:2.1),z:target.z};
}

export function resetRoller(f){ playback.delete(f); reset(f.J); }
