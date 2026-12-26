import {soft, clamp, frac} from './tools.js';
const {PI, sin, cos, max, abs} = Math;
export const clips = {
  burn: {time: 1.6, loop: true},
  burst: {time: .5, next: 'burn', look: .098},
  out: {time: .9}
};

export function pose(J, clip, t, s) {
  const burst = clip === 'burst', out = clip === 'out';
  const a = 2*PI*frac((burst ? t - clips.burst.time : t) / clips.burn.time);
  if (out && t >= clips.out.time) J.base.scale.setScalar(.001);
  const mark = burst ? soft(t/.375) : out ? 1-soft((t-.665)/.235) : 1;
  J.patch.scale.setScalar(max(.001, mark));
  for (let i=0; i<5; i++) {
    const f = J['surge'+i];
    if (!burst) {
      f.scale.setScalar(.001);
      continue;
    }
    const peak = [.119,.077,.101,.143,.098][i];
    const push = soft(t/peak);
    const fall = soft((t-peak)/[.23,.206,.21,.176,.244][i]);
    const low = i === 0 || i === 4;
    const width = (.297+.703*push)*(1-fall)*(1+(low ? .24 : 1)*fall);
    const height = ([.17,.23,.295,.144,.226][i]*(1-push)+push)*(1-fall);
    // Each foot spreads along the surface. Its tip folds down before
    // the base contracts, overlapping the incoming burn.
    if (fall < 1) f.position.x *= .238+.762*push+.56*fall;
    f.scale.set(max(.001,width),max(.001,height),max(.001,width));
  }
  for (let i=0; i<14; ++i) {
    const f = J['flame'+i], x = f.position.x, d = abs(x)/1.53;
    const b = 3*a - 3.92*x + (i<8 ? 0 : 1.68);
    const lit = burst ? soft((t-.058-.171*d)/.189)
              : out ? 1-soft((t-.461+.417*d)/.265) : 1;
    f.rotation.z = (.072*sin(b+.7) + .061*sin(4*a-3*x)) * (i<8 ? 1 : .45);
    f.position.x += (d>.89 ? .008 : .027)*cos(b);
    f.position.y += .009*sin(5*a+i);
    f.scale.set(max(.001,lit*(1-.092*sin(b))),
                max(.001,lit*(.889+.144*sin(b)+.052*cos(5*a+i))),
                max(.001,lit));
  }
  for (let i=0; i<3; i++) {
    const c = J['coal'+i];
    const k = burst ? clamp(t/[.375,.306,.411][i]) : 1;
    c.position.x *= k;
    c.position.z *= k*k;
    c.position.y += k*(1-k)*[1.68,1.27,1.95][i];
    c.rotation.y = (1-k)*5;
    c.scale.setScalar(max(.001, out ? 1-soft((t-.425-.068*i)/.178) : soft(k*4)));
  }
}
