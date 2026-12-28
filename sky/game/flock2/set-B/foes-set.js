// The imp rolls, the nymph glides and the temple walks on fallen columns.
import {step,leg} from './foe-gait.js';
const {sin,cos,PI,max,min,exp,sqrt,abs}=Math, turn=2*PI;
function smooth(x) {
  x=max(0,min(1,x));
  return x*x*(3-2*x);
}
// Estimate time to contact again, even if the cloud is still moving.
function tumble(m) {
  const fall=sqrt(m.vy*m.vy+2*TUNE.gravity*max(0,floorAt(m.x)-m.y));
  return smooth((m.thrown-.03)/max(.1,m.thrown+(fall-m.vy)/TUNE.gravity-.065));
}
function flatten(J,m,s,amount) {
  if (!s.stun || !m.ground || m.thrown) return;
  const age=max(0,.75-m.t), squash=amount*exp(-5*age)*(.65+.35*cos(26*age));
  J.base.scale.set(1+.36*squash,1-squash,1+.47*squash);
  J.head.rotation.y+=.46*sin(32*age)*smooth(m.t/.17);
}
function imp(J,m,s,f) {
  const t=s.time, go=f.life.go, w=s.run*turn/SET.lamb.stride;
  const breath=s.warn?smooth(1-m.t/.4):0, fly=s.act?smooth(m.t/.095):0;
  const roll=m.thrown?tumble(m):0, fling=sin(PI*roll);
  const hop=go*(.162*max(0,-sin(w))-.026), bob=.022*sin(6*t);
  J.body.position.y+=hop+bob-.201*breath+.071*fly;
  J.body.position.z+=.073*fly-.079*breath;
  J.body.rotation.x=.114*go-.36*breath+fly*(.26+.0016*m.vy)-turn*roll;
  J.head.rotation.x=.13*breath-.21*fly+.09*sin(w)*go-.42*fling;
  const puff=.49*breath-.24*fly+.21*fling;
  J.cheeks.scale.set(1+.7*puff,1+puff,1+puff);
  J.breath.scale.setScalar(breath*(.87+.16*cos(t*33)));
  J.lips.scale.setScalar(1+.44*breath+.2*fly);
  J.cape.rotation.x=.19*sin(t*16+w)+.24*breath+.31*fly-.85*fling;
  J.curl.rotation.x=s.run/.241+.26*sin(t*4)+turn*roll;
  J.curl.position.y+=hop-.089*breath+.13*fling;
  J.curl.position.z-=.38*fly+.52*fling;
  J.curl.scale.set(1,1-.34*breath,1-.34*breath);
  J.jet.scale.setScalar(fly*(.91+.1*sin(t*58)));
  flatten(J,m,s,.59);
}
const streams=['stream0','stream1','stream2','stream3','stream4'];
function nymph(J,m,s,f) {
  const t=s.time, go=f.life.go, size=f.tough.value?1.1:1;
  const wave=sin(s.run*turn/SET.kid.stride)*go;
  const u=s.warn?1-m.t/.6:0, lift=s.warn?smooth((u-.52)/.48):s.act?smooth(m.t/.37):0;
  const spin=smooth((u-.045)/.81), swing=sin(PI*spin);
  const roll=m.thrown?tumble(m):0, fling=sin(PI*roll);
  J.body.position.y+=.037*wave+.024*sin(t*3)-.103*swing+.083*lift;
  J.body.rotation.y=f.root.rotation.y>0?-turn*(spin+roll):turn*(spin+roll);
  J.body.rotation.x=.087*go-.041*lift-.44*fling;
  J.gown.rotation.x=.17*go+.08*wave-.28*fling+.041*lift;
  J.gown.scale.set(1+.38*swing,1,1+.38*swing);
  J.rain.rotation.x=.16*go+.09*sin(t*4)+.44*swing-1.11*fling;
  J.rain.rotation.z=(.84*swing+.71*fling)*m.face;
  J.head.rotation.x=-.19*lift+.06*sin(t*4)-.51*fling;
  const angle=-1.02*lift+.057*sin(t*4)+.42*swing-1.2*fling;
  J.carry.rotation.x=angle;
  J.jar.rotation.x=-angle+.27*lift+.033*sin(t*53)*u;
  J.foam.scale.setScalar(smooth(u*4)*(1+.053*sin(t*48)));
  for(let i=0;i<5;i++){
    J[streams[i]].rotation.x=.091*sin(5*t+i*1.6)+.28*fling*sin(i);
    J[streams[i]].scale.y=1+.067*sin(6*t+i);
  }
  J.carry.position.z+=.154*lift;
  J.carry.position.y+=.126*lift;
  J.carry.scale.z+=.12*lift+.1*swing;
  // Follow the rim through the spin, then meet the real shot at (+18,-62).
  const ball=J.ball, lob=smooth((u-.68)/.32);
  ball.scale.setScalar(smooth((u-.12)/.65)*(.98+.08*sin(t*41)));
  if(s.warn) {
    ball.position.set(0,.471,.01).applyQuaternion(J.jar.quaternion).add(J.jar.position).multiply(J.carry.scale)
      .applyQuaternion(J.carry.quaternion).add(J.carry.position)
      .applyQuaternion(J.body.quaternion).add(J.body.position);
    const dx=.9*m.face/size, dz=-f.root.position.z/size;
    ball.position.x+=(dx*cos(f.yaw)-dz*sin(f.yaw)-ball.position.x)*lob;
    ball.position.y+=(3.1/size-ball.position.y)*lob;
    ball.position.z+=(dx*sin(f.yaw)+dz*cos(f.yaw)-ball.position.z)*lob;
    ball.rotation.y=t*16;
  }
  flatten(J,m,s,.43);
}
const arms=['arm0','arm1'], fists=['fist0','fist1'], hips=['hip0','hip1'], knees=['knee0','knee1'];
function giant(J,m,s,f) {
  const t=s.time, go=f.life.go, size=f.tough.value?1.1:1;
  const stride=SET.brass.stride, phase=s.run/(stride*size), w=turn*phase;
  const warn=s.warn?smooth((.62-m.t)/.51):0, blow=s.act?smooth((.44-m.t)/.14):0;
  const follow=s.act?smooth(m.t/.142):0, raised=warn+follow*(1-blow), hit=follow*blow;
  const left=m.bare||0, age=3.2-left, down=smooth(age/.48)*smooth(left/.49);
  const scatter=smooth((age-.16)/.49)*smooth((left-.36)/.47);
  const shake=sin(21*age)*scatter, bounce=sin(PI*down), face=m.face||1;
  const body=J.body;
  if(down>0) {
    // Roll the loose drums down the tangent of the swelling cloud.
    const run=27*size*face;
    const slope=down*Math.atan((floorAt(m.x+run)-floorAt(m.x-run))/(54*size))*.87;
    J.base.rotation.x=slope;
    J.base.position.set(0,.71*(1-cos(slope)),-.71*sin(slope));
  }
  const elapsed=.316-m.t;
  if(s.act && elapsed>0){
    const spread=smooth(elapsed/.298), radius=.48+1.23*spread;
    J.impact.scale.set(radius,(1-spread)*1.75,radius);
    J.impact.rotation.y=spread*.43;
  } else J.impact.scale.setScalar(0);
  body.rotation.x=-PI*.51*down-.138*raised+.356*hit+.037*go*sin(2*w);
  body.rotation.z=.041*go*sin(w)+.046*shake;
  body.position.y+=.36*bounce-.444*down-.36*hit-.145*go*(.5+.5*cos(2*w-1));
  J.head.rotation.x=.14*raised+.13*hit+.29*down+.037*sin(3*t);
  J.head.rotation.y=-face*.334;
  J.trail.rotation.x=.114*sin(t*4)-.19*go;
  J.trail.scale.z=1-.86*down;
  J.plate.position.y-=1.54*scatter;
  J.plate.position.z-=.64*scatter;
  J.plate.rotation.y=-face*(.445+.43*scatter);
  J.light.scale.setScalar(scatter*(1+.06*sin(t*12)));
  J.light.position.x-=face*.876*scatter;
  J.light.rotation.x=.32*sin(t*4);

  // Drag the broken capital. Catch the shaft with the second hand at the apex.
  const club=J.column, grip=raised+hit;
  const carrying=1-grip-down;
  club.position.set(-face*1.02*carrying,1.14+.1*go*sin(w)-.74*down+2.01*raised-.042*hit,
    .175+.29*raised+1.045*hit-2.37*down);
  club.rotation.x=-1.882*carrying-.49*raised+1.917*hit+1.55*down;
  club.scale.y=1+.168*raised+.087*carrying;
  for(let i=0;i<2;i++){
    const side=i?1:-1, holds=face*side<0;
    const arm=J[arms[i]], hand=J[fists[i]];
    arm.position.y-=1.34;
    arm.position.applyQuaternion(body.quaternion).add(body.position);
    arm.position.z-=side*1.09*scatter;
    arm.position.y-=.271*scatter;
    hand.position.set(.182*side,0,0).add(club.position);
    if(!holds){
      hand.position.x+=side*.9*carrying-club.position.x;
      hand.position.y+=carrying*(.17+.11*go*sin(w));
      hand.position.z+=carrying*(.72+.35*go*cos(w));
    }
    hand.position.y+=(.463-hand.position.y)*down;
    hand.position.z+=(-side*1.99-hand.position.z)*down;
    hand.position.x+=((side*.834)-hand.position.x)*down;
    // One arm drum drops onto the capital before the cloud snatches it back.
    const wrong=i?smooth((.86-left)/.36)*smooth((left-.046)/.283):0;
    if(wrong>0){
      const high=body.position.y+.39+1.52*cos(body.rotation.x)-.27*sin(body.rotation.x);
      const back=.27*cos(body.rotation.x)+1.52*sin(body.rotation.x);
      arm.position.x*=1-wrong;
      arm.position.y+=(high+.826-arm.position.y)*wrong;
      arm.position.z+=(back-arm.position.z)*wrong;
      hand.position.x*=1-wrong;
      hand.position.y+=(high-.198-hand.position.y)*wrong;
      hand.position.z+=(back-hand.position.z)*wrong;
    }
    hand.rotation.x=side*scatter*5;
    const dx=hand.position.x-arm.position.x,dy=hand.position.y-arm.position.y,dz=hand.position.z-arm.position.z;
    arm.rotation.set(Math.atan2(-dz,-dy),0,Math.atan2(dx,Math.hypot(dy,dz)),'XYZ');
    arm.scale.y=Math.hypot(dx,dy,dz)/1.076;
    const foot=step(phase+.5*i,.64,stride), z=foot.z*go;
    leg(J,i,1.34,z*cos(f.yaw)*face,.23*foot.up*go,z*abs(sin(f.yaw)),foot.pitch*go,m,f.yaw,size);
    if(left>0){
      J[hips[i]].rotation.x=down*(-.42+.22*side*shake);
      J[knees[i]].rotation.x=down*(.29-.19*side*shake);
    }
  }
}
export const SET = {
  lamb: {name:'Gale Imp', pose:imp, stride:1.55},
  kid: {name:'Jar Nymph', pose:nymph, stride:1.68},
  brass: {name:'Temple Giant', pose:giant, stride:1.7}
};
