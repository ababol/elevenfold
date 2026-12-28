// The cymbal dance, the contrary wind and the little bronze sentinel.
import {leg,step,kick} from './foe-gait.js';
const {sin,cos,PI,max,min,abs,sqrt}=Math, tau=2*PI;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x);};
const size=f=>f.tough.value?1.1:1;
const phase=(s,f)=>s.run/(SET[f.kind].stride*size(f));
// Keep each planted ankle still on the road, even across a moving hill.
// On the downhill side, give the two links just enough reach for the drop.
function feet(J,m,s,f,duty,lift,fly){
  const scale=size(f),stride=SET[f.kind].stride,walk=f.life.go,cycle=phase(s,f);
  const c=cos(f.yaw),sn=sin(f.yaw),h=f.life.height;
  for(let i=0;i<2;i++){
    if(fly || !m.ground){
      const swing=sin(15*s.time+i*PI);
      kick(J,i,.08+.85*swing,.38+.32*swing,-.31);
      continue;
    }
    const foot=step(cycle+.5*i,duty,stride);
    const d=foot.z*walk,x=d*c*m.face,z=d*abs(sn);
    const hip=i?J.hip1:J.hip0,knee=i?J.knee1:J.knee0,toe=i?J.toe1:J.toe0;
    const wx=m.x+20*scale*((hip.position.x+x)*c+(hip.position.z+z)*sn);
    const y=lift*foot.up*walk+(floorAt(m.x)-floorAt(wx))*.05/scale;
    // Reuse the ankle's scale before assigning it below.
    const delta=toe.scale.copy(hip.position).applyQuaternion(J.body.quaternion).add(J.body.position);
    delta.x-=hip.position.x+x;
    delta.y-=hip.position.y+knee.position.y+toe.position.y+h+y;
    delta.z-=hip.position.z+z;
    const stretch=max(1,delta.length()/(knee.position.length()+toe.position.length()-.0001));
    hip.scale.setScalar(stretch);
    toe.scale.setScalar(1/stretch);
    leg(J,i,h,x,y,z,foot.pitch*walk,null,f.yaw,scale);
  }
}
function arc(m){
  const fall=max(0,floorAt(m.x)-m.y);
  const left=(sqrt(m.vy*m.vy+2*TUNE.gravity*fall)-m.vy)/TUNE.gravity;
  return smooth((m.thrown-.03)/max(.1,m.thrown+left-.065));
}
function blink(J,t,startled){
  const y=startled?1.45:max(.11,1-140*max(0,cos(1.81*t)-.993));
  J.eye1.scale.y=J['eye-1'].scale.y=y;
}
function dance(J,m,s,f){
  const t=s.time,w=tau*phase(s,f),go=f.life.go;
  const air=m.thrown>0, flat=s.stun&&!air?smooth(m.t/.74):0;
  const wind=s.warn?smooth(1-m.t/.35):s.act?smooth((m.t-.28)/.14):0;
  const clap=s.act?smooth((.37-m.t)/.23)*smooth(m.t/.07):0;
  const beat=sin(t*12)*(1-go)+go*sin(w);
  J.body.position.y+=go*(.12*abs(sin(w-.82))-.046)+.023*beat-.177*wind;
  const spin=air?tau*arc(m):0;
  J.body.rotation.x=air?-spin:-.18*wind+.25*clap+.064*beat;
  J.body.rotation.y=air?spin:.13*beat;
  J.head.rotation.set(-.27*wind,-.27*m.face+.17*beat,.18*beat);
  J.clash.scale.setScalar(s.act?smooth((.173-m.t)/.04)*smooth((m.t-.07)/.04):0);
  J.plume.rotation.x=.34*sin(13*t)+.47*wind-.48*clap;
  J.base.scale.set(1+.26*flat,1-.59*flat,1+.31*flat);
  for(let i=0;i<2;i++){
    const side=i?1:-1,arm=i?J.arm1:J['arm-1'],disc=i?J.disc1:J['disc-1'];
    const yaw=(-m.face*1.08+.15*beat)*(1-clap)-side*1.78*clap;
    const lift=(.18+.36*side*beat+.39*wind+.67*air)*(1-clap);
    const reach=.51+.19*wind+.14*clap;
    arm.rotation.set(0,yaw,side*lift,'YZX');
    arm.scale.x=reach/.315;
    disc.position.set(side*(.165+reach*cos(lift)*cos(yaw)),reach*sin(lift)-.095,-side*reach*cos(lift)*sin(yaw));
    disc.rotation.set(0,(.59*side+.12*beat)*(1-clap),.21*side*beat*(1-clap));
  }
  blink(J,t,air);
  feet(J,m,s,f,.34,.19,air);
}
function winds(J,m,s,f){
  const t=s.time,go=f.life.go,w=tau*phase(s,f),air=m.thrown>0;
  const flat=s.stun&&!air?smooth(m.t/.75):0;
  const sit=s.warn?smooth(1-m.t/.5):s.act?smooth(m.t/.37):0;
  const drop=s.warn?smooth(1-m.t/.185):s.act?smooth(m.t/.30):0;
  const bulge=sin(t*5.6)+.45*sin(t*9+w);
  const hop=(s.warn?.81:.38)*sin(PI*sit)+.53*sit-.24*drop;
  const heave=.06*go*cos(2*w-1.6)+.02*bulge;
  J.body.position.y+=hop+heave-.042*go;
  J.body.position.z-=.36*sit;
  J.body.rotation.x=.16+.063*bulge-.58*sit;
  J.head.rotation.set(-.19-.38*sit,-.22*m.face,.075*bulge);
  J.beard.rotation.x=-.19+.23*sin(12*t)+.59*air;
  J.bag.position.y+=.084*bulge+heave-.53*sit-.194*drop;
  J.bag.position.z+=.19*sit;
  J.bag.rotation.x=-.22+.12*bulge+.26*sit;
  J.bag.scale.set(1+.15*sit+.13*drop,1+.065*bulge-.32*sit-.28*drop,1-.04*bulge+.18*sit+.12*drop);
  J.puff0.position.y+=.129*sin(t*7);
  J.puff1.position.y-=.136*sin(t*7);
  J.puff0.scale.setScalar(.94-.12*bulge);
  J.puff1.scale.setScalar(.94+.12*bulge);
  J.neck.rotation.x=.17*sin(8*t)-.27*sit;
  J.arm1.rotation.x=-1.52*sit;
  J['arm-1'].rotation.x=-1.52*sit;
  const toss=air?arc(m):0;
  J.base.rotation.x=tau*toss;
  J.base.position.y=(1-cos(tau*toss))*.87;
  J.base.position.z=-.87*sin(tau*toss);
  J.bag.position.y+=.35*sin(toss*tau);
  J.base.scale.set(1+.19*flat,1-.44*flat,1+.3*flat);
  const swell=s.warn?smooth((.6-m.t)/.41):0, shot=s.warn?smooth(1-m.t/.19):0;
  J.ball.scale.setScalar(swell);
  J.ball.rotation.y=11*t;
  // Match the shared ember in world space, including tough size and lane offset.
  const z=.9*m.face/size(f), lane=f.root.position.z/size(f);
  J.ball.position.set((z*cos(f.yaw)+lane*sin(f.yaw))*shot,2.01+.31*swell+(3.1/size(f)-2.32)*shot,
    .68+.44*swell+(z*sin(f.yaw)-lane*cos(f.yaw)-1.12)*shot);
  // Carry the gust from the moving lip of the bag up to the storm.
  const lip=J.gust.position.set(0,.4,.75).applyQuaternion(J.neck.quaternion).add(J.neck.position);
  lip.multiply(J.bag.scale).applyQuaternion(J.bag.quaternion).add(J.bag.position);
  const emerge=smooth(swell*3);
  J.ball.position.lerp(lip,1-emerge);
  const dx=J.ball.position.x,dy=J.ball.position.y-lip.y,dz=J.ball.position.z-lip.z;
  const length=Math.hypot(dy,dz);
  J.gust.rotation.set(Math.atan2(dz,dy),0,-Math.atan2(dx,length));
  J.gust.scale.set(swell,Math.hypot(dx,length),swell);
  blink(J,t,air);
  feet(J,m,s,f,.59,.131,air||sit>.04);
}
function guard(J,m,s,f){
  const t=s.time,go=f.life.go,w=tau*phase(s,f),bare=m.bare>0;
  const roll=bare?smooth((3.2-m.bare)/.46):0, right=bare?smooth(1-m.bare/.49):0;
  const back=roll-right;
  const ready=s.warn?smooth(1-m.t/.58):s.act?1:0;
  const hit=s.act?smooth((.44-m.t)/.145):0;
  const settle=s.act?smooth(m.t/.26):1;
  J.body.position.y+=.021*sin(3*t)-go*(.065+.055*cos(2*w-1.83))-.13*hit*settle;
  J.body.position.z+=.45*hit*settle;
  J.body.rotation.x=(-.32*ready+.93*hit)*settle;
  J.body.rotation.z=.074*go*sin(w);
  J.head.rotation.set((.16*ready-.34*hit)*settle,-.32*m.face,.06*sin(4*t));
  if(bare){
    const rock=.32*sin(9*t)*back;
    J.body.position.y+=.41*sin(PI*back)**2-.22*back;
    J.body.rotation.set(-PI*(roll+right)+rock,.16*sin(13*t)*back,-.42*m.face*back,'XZY');
    J.head.rotation.y=sin(21*t)*.6;
  }
  for(let i=0;i<2;i++){
    const side=i?1:-1,arm=i?J.arm1:J['arm-1'],fist=i?J.fist1:J['fist-1'];
    const carry=-.12+.94*side+.24*go*sin(w)*side;
    arm.rotation.x=carry+(-2.93-carry+1.23*hit+.62*side*m.face*(1-hit))*ready*settle;
    fist.rotation.x=-.34+(-.39+.72*hit)*ready*settle;
    arm.scale.y=1+.84*hit*settle;
    const hand=i?J.hand1:J['hand-1'];
    hand.scale.y=1/arm.scale.y;
    if(bare){
      arm.rotation.x+=(-.22+side*1.84+.32*sin(10*t+side)-carry)*back;
      kick(J,i,.42+side*.79+.32*sin(14*t+side),-1.11+.43*cos(14*t+side),.15);
    }
  }
  if(bare) J.toe0.rotation.set(1.46,-m.face*.19,-m.face*.84);
  J.plug.scale.setScalar(back*(1+.12*sin(16*t)));
  blink(J,t,bare);
  if(!bare) feet(J,m,s,f,.65,.25,false);
}
export const SET = {
  lamb: {name:'Cymbal Dancer',pose:dance,stride:1.55},
  kid: {name:'Keeper of the Winds',pose:winds,stride:.89},
  brass: {name:'Little Talos',pose:guard,stride:1.25}
};
