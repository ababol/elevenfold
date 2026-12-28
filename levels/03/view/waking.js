import {X, Y, smooth, lerp} from './kit.js';
const {sin, cos} = Math;

// One breath under the whole pile. The front follows the Eye's exact sample.
// Keep the disturbed poses when the fourth knock arrives, until each neck lifts.
export function stir(m,b) {
  const h=m.brow=LEVEL.hydraBrow(b.lit||0);
  const t=h.second, u=h.third;
  m.list=h.fade*smooth(.06,.35,t)*(.18+.82*smooth(1.16,.41,t));
  m.peek=h.fade*smooth(.11,.47,u);
  m.stir=h.fade*smooth(.06,.26,u)*(.35+.65*smooth(.93,.34,u));
  m.bump=h.fade*(.38*smooth(.04,.14,t)*smooth(.58,.14,t)+.8*m.stir);
}

export function sleepingHead(n,m,i,bx,by) {
  const h=m.brow, drift=n.breath=sin(now*1.54-.53-i*.36);
  const bob=m.list, turn=m.peek, kick=m.stir;
  if (i===0) {
    n.x=X(h.x); n.y=Y(h.y);
    n.angle=h.pitch;
    n.look=-1;
    n.flick=h.twitch;
  } else if (i===1) {
    const sway=sin((h.second-.32)*6.8);
    n.x=bx-X(61-2.4*drift)+bob*(.96*sway-.87)-.58*kick;
    n.y=by+X(35+3.3*drift)+2.34*bob+.73*kick;
    n.angle=-.22+.058*drift+bob*(.28-.49*sway)+.22*kick;
    n.look=-1+.36*bob;
    n.flick=bob*sway;
  } else {
    n.x=bx-X(34-2.4*drift)+.92*kick-1.05*turn;
    n.y=by+X(43+3.3*drift)+1.59*kick+1.86*turn;
    n.angle=.17+.058*drift+.36*kick-.14*turn;
    n.look=1-1.97*turn;
    n.flick=kick;
  }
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

export function liftHead(n,m,i,h) {
  const age=n.ageUp=m.up-.2-.28*i;
  const rise=smooth(.015,.54,age), crest=smooth(.19,.56,age)*smooth(.98,.56,age);
  n.fold=1-rise;
  // Fan out past the resting silhouette so that the jaws never stack edge on.
  const fan=i===0 ? -1.42 : i===1 ? -.78 : 1.33;
  n.x=lerp(n.x,X(h.x),rise)+fan*crest-(i===1?1.38:.86)*m.shout;
  n.y=lerp(n.y,Y(h.y),rise)+(i===0?.52:.86+i*.17)*crest+(.21+i*.31)*m.shout;
  n.crest=crest;
  n.angle+=.29*crest;
  n.flick=n.fold*n.flick-.92*crest;
}

// Both eyes share a joint. Draw the far one inside the wood for the first peek.
// Follow the hinge of the upper jaw with the bough's existing sap halo.
export function eyes(n,m,i,x,y,z) {
  const {J,light}=n;
  const open=smooth(0,.068,n.ageUp);
  const slit=i===2?smooth(.39,.46,m.brow.third)*m.brow.fade*(1-open)*smooth(.18,.03,m.up):0;
  const spark=open*smooth(.52,.09,n.ageUp);
  const fade=smooth(2.19,1.81,m.up);
  const blink=J.eye.scale.y;
  J.eye.position.z=-.22*slit;
  J.eye.scale.set(open+slit,open+.58*slit,open+.7*slit).multiplyScalar(1+.36*spark);
  J.eye.scale.y=lerp(blink,J.eye.scale.y,fade);
  const a=J.maxilla.rotation.z;
  light.position.set(.37*cos(a)-.33*sin(a)-.49,.37*sin(a)+.33*cos(a),-.81)
    .multiplyScalar(J.head.scale.x).applyQuaternion(J.head.quaternion);
  light.position.x+=x; light.position.y+=y; light.position.z+=z;
  light.scale.setScalar(1.54+.88*spark+.42*m.shout);
  light.material.opacity=.88*slit+open*fade*(.39+.61*spark+.52*m.shout);
}

// A pressure wave travels down the struck bough, then out to the head that
// answers. The same sap and ring joints already swell when the wood regrows.
export function ripple(n,m,i) {
  const h=m.brow;
  const age=m.up>=0?m.up:h.third>=0?h.third:h.second>=0?h.second:h.first;
  const receiver=m.up>=0 || (i===1?h.second>=0 && h.third<0:h.third>=0);
  if(i && !receiver) return;
  const wave=i?(age-.14)/.31:age/.23;
  if(!h.fade || wave<=0 || wave>=1) return;
  n.sap.x=i?wave:1-wave;
  n.sap.y=h.fade*(i?.86:.64)*sin(Math.PI*wave);
}

// Reuse the green cut leaves and pale grit already bound to every neck.
// Fixed launch points on the folded bough, so a thrown leaf never chases a jaw.
export function shed(n,i) {
  for(let k=7;k<14;k++) {
    const age=n.ageUp-.26-(k%4)*.048;
    if(age<=0 || age>=1) continue;
    const leaf=n.chips[k], side=k%2?1:-1, u=age, spin=k*3.71+i*2;
    const x=-3.68+i*.91+cos(spin)*.66;
    const y=2.21+i*1.54;
    leaf.position.set(x+side*(3.92+1.19*sin(spin))*u+.24*sin(u*11+spin),
      y+(5.88+1.9*cos(spin))*u-10*u*u,.88+sin(spin)*.36+u);
    leaf.rotation.set(spin+u*7,k,u*11+spin);
    const scale=smooth(0,.064,u)*smooth(1,.69,u)*smooth(.04,.51,leaf.position.y);
    leaf.scale.set(2.1*scale,(k<9?1.38:2.74)*scale,.68*scale);
  }
}
