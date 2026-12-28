// The island guard, the weather-maker and the invulnerable cat.
import {leg,step,kick} from './foe-gait.js';
const {sin,cos,min,max,sqrt,PI,abs,atan} = Math, TAU=2*PI;
const ease = x => (x=max(0,min(1,x)),x*x*(3-2*x));
const size = f => f.tough.value ? 1.1 : 1;
function slope(m,r) {
  return m.ground ? atan((floorAt(m.x+m.face*r)-floorAt(m.x-m.face*r))/(2*r)) : 0;
}
function flight(m) {
  const fall=max(0,floorAt(m.x)-m.y);
  const left=(sqrt(m.vy*m.vy+2*TUNE.gravity*fall)-m.vy)/TUNE.gravity;
  return ease((m.thrown-.045)/max(.1,m.thrown+left-.075));
}
function plant(J,i,m,f,phase,duty,stride,lift,reach=0) {
  const foot=step(phase,duty,stride), walk=f.life.go, z=foot.z*walk+reach;
  leg(J,i,f.life.height,z*cos(f.yaw)*m.face,foot.up*walk*lift,z*abs(sin(f.yaw)),foot.pitch*walk,m,f.yaw,size(f));
}
function ant(J,m,s,f) {
  const go=f.life.go,t=s.time,stride=SET.lamb.stride,phase=s.run/(stride*size(f)),w=TAU*phase;
  const crouch=s.warn?ease(1-m.t/.32):0, tossed=m.thrown>0, fly=!m.ground;
  const slip=m.mode==='rest'&&m.t<=.43?ease(m.t/.24):0;
  const stun=s.stun&&!tossed?ease(m.t/.35):0;
  J.body.position.y+=.114+go*(.047*abs(sin(w))-.028)-.289*crouch-.098*slip;
  J.body.rotation.x=tossed?TAU*flight(m):fly?1.13+.0018*m.vy:slope(m,5)+.32*crouch+.1*go;
  J.head.rotation.x=-.24*crouch-.19*slip+.052*sin(5*t);
  J.helm.position.y+=.048+.036*go*sin(2*w-1)-.168*(slip+stun)+.165*tossed;
  J.helm.rotation.x=.19*(slip+stun)-.16*crouch;
  J.helm.rotation.z=.39*stun*sin(29*t)+.21*tossed;
  J.base.scale.y=1-.16*crouch-.37*stun;
  for(let i=0;i<2;i++) {
    const sign=i?1:-1;
    const arm=i?J.arm1:J['arm-1'];
    arm.rotation.x=tossed?-2.22:fly?1.32:sign*.94*go*cos(w)+.9*crouch-1.6*slip;
    arm.rotation.z=sign*(tossed?1.24:.21);
    if(fly) kick(J,i,.36+sign*.68*sin(23*t),.41,-.35);
    else plant(J,i,m,f,phase+i*.5,.48,stride,.131);
  }
}
function seal(J,m,s,f) {
  const t=s.time,go=f.life.go,w=TAU*s.run/(SET.kid.stride*size(f)),tossed=m.thrown>0;
  const wind=s.warn?ease((.6-m.t)/.41):0, flick=s.warn?ease(1-m.t/.135):0;
  const follow=s.act?ease(m.t/.37):0, stun=s.stun&&!tossed?ease(m.t/.6):0;
  const swing=.085*go*sin(w)+.027*sin(t*4);
  J.body.rotation.x=tossed?-TAU*flight(m):slope(m,11)+swing-.18*wind+.28*flick+.31*follow;
  J.body.rotation.z=tossed?.43*sin(t*13):.052*go*sin(w);
  J.body.scale.y=1+.17*wind-.16*follow;
  J.body.position.y+=.098*wind+.025*go*cos(w);
  J.head.rotation.x=-swing-.43*wind+.47*flick+.36*follow;
  J.head.rotation.y=stun*.55*sin(t*31)+.071*go*sin(w);
  J.tail.rotation.x=.27*sin(w+.8)*go+.08*sin(4*t)+.66*wind+.79*tossed;
  J.base.scale.set(1+.26*stun,1-.49*stun,1+.22*stun);
  for(let i=0;i<2;i++){
    const fin=i?J.flipper1:J['flipper-1'];
    fin.rotation.x=go*.84*sin(w+i*PI)-.53*wind+.85*follow;
    fin.rotation.z=(i?1:-1)*(tossed?2.16+sin(t*22):.22+.24*go+.43*wind);
  }
  J.ball.scale.setScalar(wind);
  J.ball.rotation.y=t*11;
  J.ribbon.rotation.x=.21*sin(7*t)+.18*go+.53*wind+.54*tossed;
  const whisk=.38*wind-.21*follow-.11*sin(6*t)+.66*tossed;
  J.whisker1.rotation.x=J['whisker-1'].rotation.x=-whisk;
  J.eye1.scale.y=J['eye-1'].scale.y=tossed?1.34:1-.81*ease((cos(2.15*t+1)-.982)/.018);
  // Follow the moving nose in base space until the last flick.
  const at=J.ball.position;
  at.set(0,.54,.465).applyQuaternion(J.head.quaternion).add(J.head.position);
  at.multiply(J.body.scale).applyQuaternion(J.body.quaternion).add(J.body.position);
  at.y+=.092+.36*wind;
  at.y+=(3.1/size(f)-at.y)*flick;
  if(flick>0) {
    // The shared ember travels at z=0 even when the seal is in another lane.
    const x=.9*m.face, z=-f.root.position.z, a=cos(f.yaw), b=sin(f.yaw);
    at.x+=((x*a-z*b)/size(f)-at.x)*flick;
    at.z+=((x*b+z*a)/size(f)-at.z)*flick;
  }
}
function lion(J,m,s,f) {
  const t=s.time,stride=SET.brass.stride,phase=s.run/(stride*size(f)),w=TAU*phase, go=f.life.go;
  const roll=m.bare>0?ease((3.2-m.bare)/.46)*ease(m.bare/.44):0;
  const lift=s.warn?ease(1-m.t/.5):s.act?ease((m.t-.30)/.14):0;
  const impact=s.act?ease((.44-m.t)/.14)*ease(m.t/.25):0;
  // Pivot around the hind hips. The strike lands .14 s into the action.
  const rear=1.09*lift;
  J.body.rotation.x=slope(m,15)*(1-roll)-rear+.247*impact+.042*go*sin(2*w);
  J.body.position.z+=.81*(cos(rear)-1)-.125*sin(rear)+.41*impact;
  J.spark.scale.setScalar(lift>.53 ? .94+.126*sin(t*47) : 0);
  const wave=s.act?ease((.326-m.t)/.248):0;
  if(wave>0 && wave<1) J.ring.scale.set(wave*1.64,2.1*sin(PI*wave),wave*1.64);
  else J.ring.scale.setScalar(0);
  J.body.rotation.z=-m.face*roll*(2.52+.17*sin(t*12));
  J.body.position.y+=.81*sin(rear)+.125*(cos(rear)-1)-.192*impact-.037*go*(1+cos(2*w))-.16*roll;
  J.links.scale.setScalar(clock.part==='night'?1:0);
  J.belly.scale.set(1+.36*roll,1+1.35*roll,1+.12*roll);
  J.head.rotation.x=.79*lift+.096*impact-.23*roll+.037*sin(4*t);
  J.head.rotation.y=roll*.37*sin(17*t);
  J.jaw.rotation.x=.58*lift+.44*roll+.11*go;
  J.tail.rotation.x=.26*sin(5*t)+.34*lift-.67*roll;
  J.tail.rotation.y=.38*sin(4*t);
  J.mane.rotation.x=.13*sin(w)*go-.18*impact+.13*roll*sin(17*t);
  for(let i=0;i<4;i++){
    const front=i<2;
    if(roll) {
      const pedal=sin(14*t+i*2.7);
      kick(J,i,.51*pedal,(front?1:-1)*.52-.26*pedal,.42*pedal);
    } else if(front && lift) {
      const arm=i?J.hip1:J.hip0;
      arm.position.y-=.364*lift;
      arm.position.z+=.195*lift;
      kick(J,i,-(.83+i*.31)*lift,.127*lift,.54*lift);
    } else {
      plant(J,i,m,f,phase+(i%2)*.5+(front?0:.73),.65,stride,.166,front?1.06*impact:0);
    }
  }
}
export const SET = {
  lamb:{name:'Myrmidon',pose:ant,stride:1.04},
  kid:{name:'Telchin',pose:seal,stride:1.55},
  brass:{name:'Nemean Lion',pose:lion,stride:1.38}
};
