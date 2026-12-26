import {soft, clamp} from './tools.js';
export const clips = {hit: {time: .9, look: .165}};

// Landing x/z, time of flight, spin, rock centre above the lowest
// edge at the landing angle, and the moment it starts to sink.
const paths = [
  [.672, .155, .323, -5.73, .1543, .611],
  [.503,-.16,  .508,  3.25, .1855, .708],
  [-.731, .128, .394,  2.67, .191,  .641],
  [-.424,-.202, .458,  3.47, .1743, .688],
  [-.18, .213, .273, -5,    .1932, .591],
  [.013, -.07, .364, -5.98, .1685, .724]
];
const arc = k => 4*k*(1-k);
export function pose(J, clip, t, s) {
  if (t >= clips.hit.time) J.base.scale.setScalar(.001);
  for (const [i,[x,z,time,spin,foot,fade]] of paths.entries()) {
    const p = J['piece'+i], k = clamp(t/time);
    const bounce = clamp((t-time)/(.268*time));
    const distance = .91*k+.09*bounce+.197*arc(k);
    const size = Math.max(.001,(1+.215*soft(t/.103))*(1-soft((t-fade)/.176)));
    const rise = 2.43*time*time*(arc(k)+.072*arc(bounce));
    p.position.set(x*distance,(.19+(foot-.19)*soft(k))*size+rise,z*distance);
    p.rotation.z = spin*k;
    p.rotation.y = Math.sign(spin)*(.71*k+.29*bounce);
    p.scale.setScalar(size);
  }
  for (let i=0; i<5; ++i) {
    const d = J['dust'+i], theta = 1.257*i+.221;
    const k = clamp((t-.007*i)/(.336+.039*(i%3)));
    const size = Math.max(.001,soft(k/.155)*(1-soft((k-.375)/.625)));
    const r = .137+.501*(1-(1-k)**3);
    d.position.set(r*Math.sin(theta),.009+.036*k,.598*r*Math.cos(theta));
    d.scale.set(size,Math.max(.001,size*(1.21-k)),size);
    d.rotation.y = theta;
  }
}
