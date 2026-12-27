// The neck sections themselves become the arch. The two sides climb in opposite
// directions, pass the keystone and wrap the third strand as it turns a full circle.
import {lerp, smooth} from './kit.js';
const {sin,cos,PI,atan2,hypot}=Math;

export function weave(n,i,clock,offset,bx) {
  const {rings,J,light}=n;
  const sign=i===0?-1:1, span=i===2?2*PI:PI*1.23;
  const settle=smooth(.08,1.15+.14*i,clock);
  const rise=smooth(.92+.39*i,3.54+.23*i,clock);
  for(let j=0;j<=16;j++){
    const t=j/16, bone=rings[j], v=bone.position;
    const turn=t*span*(.42+.58*rise), twist=turn*4+i*2.08;
    const r=3.64+.35*cos(twist);
    const x=sign*(sin(turn)*r*.96+t*(1-rise)*(1.2+sin(5*clock+2*i)));
    const y=.32+rise*(3.62-r*cos(turn))+(1-rise)*(.76*sin(PI*t)+.47*t*(1+sin(6*clock+i)));
    const z=-1.52-.21*x+.53*sin(twist);
    const gather=smooth(.02+.23*t,.94+.37*t+i*.08,clock);
    v.x=lerp(v.x,offset+x,gather);
    v.y=lerp(v.y,y,gather);
    v.z=lerp(v.z,z,gather);
    const width=lerp(1.32,1.05+.71*t,settle);
    bone.scale.x=bone.scale.z=width;
  }
  // Recover the local frame from the actual plait, including its changing depth.
  for(let j=0;j<=16;j++){
    const u=rings[j?j-1:0].position, v=rings[j===16?16:j+1].position;
    const dx=v.x-u.x, dy=v.y-u.y, dz=v.z-u.z;
    const bone=rings[j];
    bone.rotation.set(atan2(dz,hypot(dx,dy)),0,atan2(-dx,dy),'ZXY');
    bone.scale.y=hypot(dx,dy,dz)/(j===0 || j===16 ? .75 : 1.5);
  }
  const end=rings[16].position;
  J.tip.position.copy(end);
  J.tip.rotation.x+=settle*.54;
  const mist=smooth(3.38,4.63,clock);
  light.position.copy(end);
  light.position.x+=bx;
  light.position.z+=.57;
  light.position.lerp(n.centre.set(bx+offset,3.8,-1.34),mist);
  light.scale.setScalar(1.92+mist*5.4);
  light.material.opacity=.24-mist*.086;
}

export function threshold(J,clock,offset) {
  const open=smooth(3.28,4.64,clock);
  // Unfold the reservoir from a horizontal slit under the bark.
  J.pool.position.set(offset,.14+open*3.59,-1.13);
  J.pool.rotation.set(0,.206,-.52*(1-open),'YXZ');
  J.pool.scale.set(.32+open*3.13,.052+open*3.57,.65);
}
