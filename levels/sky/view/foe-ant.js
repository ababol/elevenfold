// The Myrmidon: one of the ants Zeus turned into warriors, in a helmet far too large for it.
import {leg,step,kick} from './foe-gait.js';
const {sin,cos,min,max,sqrt,PI,abs,atan} = Math, TAU=2*PI;
const STRIDE = 1.04;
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
  const go=f.life.go,t=s.time,stride=STRIDE,phase=s.run/(stride*size(f)),w=TAU*phase;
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
export const ANT = {name: 'Myrmidon', pose: ant, stride: STRIDE};
