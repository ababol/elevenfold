import {X, Y, smooth, lerp} from './kit.js';
const {sin, cos} = Math;
const peek = .11; // the last head sees the dart coming

// A falling lit is a release, not a backwards replay of the three blows.
// lastLit belongs to the rules, so a new view can reconstruct a half-folded pile.
export function stir(m,b) {
  const lit=b.lit||0, peak=Math.max(lit,b.lastLit||0);
  m.fire=peak*EYE.wake;
  m.release=(peak-lit)*4;
  const struck=peak>=EYE.knocks[2]?2:peak>=EYE.knocks[1]?1:0;
  m.last=m.fire>EYE.knocks[2]*EYE.wake-peek ? 2 : struck;
  const age=m.fire-EYE.knocks[struck]*EYE.wake;
  m.bump=.56*smooth(.06,.18,age)*smooth(.58,.2,age)*smooth(.55,0,m.release);
}

// The feet spread under the first compression. Rise from the stock, then
// unroll the three tips. Leave enough time for one shared, forward roar.
export function uncoil(m,up) {
  m.up=up;
  m.grip=smooth(0,.14,up)*smooth(1.63,.65,up);
  m.brace=smooth(0,.09,up)*smooth(.46,.20,up);
  m.heave=smooth(.2,.72,up)*smooth(1.27,.72,up);
  m.shout=smooth(1.19,1.43,up)*smooth(2.19,1.72,up);
  m.sleep=1-smooth(.2,.79,up);
}

export function liftHead(n,m,i,h,bx,by) {
  const pose=n.pose=LEVEL.hydraBrow(i,m.fire,m.release-.62*Math.max(0,m.last-i));
  const age=n.ageUp=m.up-.24;
  const rise=smooth(.015,.72,age), crest=smooth(.19,.74,age)*smooth(1.09,.74,age);
  n.fold=1-rise;
  n.breath=pose.breath;
  n.look=pose.look;
  n.angle=pose.pitch+.29*crest;
  n.flick=n.fold*(pose.shake+.55*pose.lift*sin(now*3+i))-.92*crest;
  const fan=i===0 ? -1.5 : i===1 ? -.78 : 1.33;
  n.x=lerp(bx+pose.x,X(h.x),rise)+fan*crest-(i===1?1.38:.86)*m.shout;
  n.y=lerp(by+pose.y-.72*m.brace,Y(h.y),rise)+(i===0?1.53:1.04+i*.17)*crest+(.21+i*.31)*m.shout;
  n.crest=crest;
}

// Both eyes share a joint. Draw the far one inside the wood for the first peek.
// Follow the hinge of the upper jaw with the bough's existing sap halo.
export function eyes(n,m,i,x,y,z) {
  const {J,light}=n;
  const {age,fade:held}=n.pose;
  const awake=(i===2?smooth(-peek,-.035,age):smooth(.015,.10,age))*held;
  const slit=i===1 ? awake*smooth(.51,.28,age) : 0;
  const open=awake-slit;
  const spark=awake*smooth(.69,.31,age)+.63*smooth(.18,.26,m.up)*smooth(.76,.33,m.up);
  const fade=smooth(2.19,1.81,m.up);
  const blink=J.eye.scale.y;
  J.eye.position.z=-.22*slit;
  J.eye.scale.set(awake,open+.58*slit,open+.7*slit).multiplyScalar(1+.36*spark);
  J.eye.scale.y=lerp(blink,J.eye.scale.y,fade);
  const a=J.maxilla.rotation.z;
  light.position.set(.37*cos(a)-.33*sin(a)-.49,.37*sin(a)+.33*cos(a),-.81)
    .multiplyScalar(J.head.scale.x).applyQuaternion(J.head.quaternion);
  light.position.x+=x; light.position.y+=y; light.position.z+=z;
  light.scale.setScalar(1.92+.59*spark+.31*m.shout);
  light.material.opacity=fade*(.52*slit+.86*open+.22*spark+.10*m.shout);
}

// A pressure wave travels down the struck bough, then out to the head that
// answers. The same sap and ring joints already swell when the wood regrows.
export function ripple(n,m) {
  const outward=m.up>=0;
  const wave=outward?m.up/.32:(n.pose.age+m.release)/.34;
  if((!outward && n.pose.age<0) || wave<=0 || wave>=1) return;
  n.sap.x=outward?wave:1-wave;
  n.sap.y=n.pose.fade*(outward?1.18:.81)*sin(Math.PI*wave);
}

// Reuse the green cut leaves and pale grit already bound to every neck.
// Fixed launch points on the folded bough, so a thrown leaf never chases a jaw.
export function shed(n,i,m) {
  const shake=i===2 && m.up<.52;
  if(shake && n.pose.age<.42) return;
  const start=shake ? n.pose.age-.42+Math.max(0,m.up)+m.release : n.ageUp-.26;
  if(start<=0 || start>1.15) return;
  for(let k=7;k<14;k++) {
    const delay=(k%4)*.048;
    if(shake && n.pose.age<.42+delay) continue;
    const age=start-delay;
    if(age<=0 || age>=1) continue;
    const leaf=n.chips[k], side=k%2?1:-1, u=age, spin=k*3.71+i*2;
    const x=(shake?-1.35:-4.8+i*1.52)+cos(spin)*.66;
    const y=shake?3.7:2.63+i*1.33;
    leaf.position.set(x+side*(3.92+1.19*sin(spin))*u+.24*sin(u*11+spin),
      y+(5.88+1.9*cos(spin))*u-10*u*u,.88+sin(spin)*.36+u);
    leaf.rotation.set(spin+u*7,k,u*11+spin);
    const scale=n.pose.fade*smooth(0,.064,u)*smooth(1,.69,u)*smooth(.04,.51,leaf.position.y);
    leaf.scale.set(2.1*scale,(k<9?1.38:2.74)*scale,.68*scale);
  }
}
