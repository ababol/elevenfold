// Plant a hoof in road space and solve the two links above it in body space.
import {Vector3, Quaternion} from 'three';
const {sin, cos, PI, max, min, sqrt, abs, floor} = Math;
const a = new Vector3(), b = new Vector3(), goal = new Vector3(), bend = new Vector3(), shin = new Vector3(), inv = new Quaternion(), lower = new Quaternion();
const hips = ['hip0','hip1','hip2','hip3'], knees = ['knee0','knee1','knee2','knee3'], toes = ['toe0','toe1','toe2','toe3'];
export function kick(J, i, swing, tuck, tip) {
  J[hips[i]].rotation.x = swing;
  J[knees[i]].rotation.x = tuck;
  J[toes[i]].rotation.x = tip;
}
const sole = {z: 0, up: 0, pitch: 0};
export function step(phase, duty, stride, reach = 0) {
  const p = phase - floor(phase);
  if (p < duty) {
    sole.z = (.5*duty-p)*stride;
    sole.up = sole.pitch = 0;
  } else {
    const t = (p-duty)/(1-duty);
    sole.z = (t*t*(3-2*t)-.5)*duty*stride-reach*sin(2*PI*t);
    sole.up = sin(PI*t);
    sole.pitch = .65*sole.up*cos(PI*t);
  }
  return sole;
}
export function leg(J, i, height, x, y, z, pitch, m, yaw, scale) {
  const hip = J[hips[i]], knee = J[knees[i]], toe = J[toes[i]], body = J.body;
  a.copy(knee.position); b.copy(toe.position);
  goal.copy(hip.position).add(a).add(b);
  goal.y += height + y;
  goal.x += x;
  goal.z += z;
  if (m && m.ground) {
    const wx = m.x + 20*scale*(goal.x*cos(yaw)+goal.z*sin(yaw));
    goal.y += (floorAt(m.x)-floorAt(wx))*.05/scale;
  }
  inv.copy(body.quaternion).invert();
  goal.sub(body.position).applyQuaternion(inv).sub(hip.position);
  const l = a.length(), r = b.length(), d = min(l+r-.0001,max(abs(l-r)+.001,goal.length()));
  const f = (l*l-r*r+d*d)/(2*d);
  goal.normalize();
  bend.set(0,0,i < 2 ? 1 : -1);
  bend.addScaledVector(goal,-bend.dot(goal)).normalize().multiplyScalar(sqrt(max(0,l*l-f*f))).addScaledVector(goal,f);
  shin.copy(goal).multiplyScalar(d).sub(bend);
  hip.quaternion.setFromUnitVectors(a.normalize(),bend.normalize());
  lower.setFromUnitVectors(b.normalize(),shin.normalize());
  knee.quaternion.copy(hip.quaternion).invert().multiply(lower);
  toe.quaternion.copy(lower).invert().multiply(inv);
  toe.rotateX(pitch);
}
