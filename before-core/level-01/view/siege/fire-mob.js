import {soft, frac} from './tools.js';
const {sin, cos, PI, max} = Math;
export const clips = {
  catch: {time: .4, next: 'burn'},
  burn: {time: 1, loop: true},
  out: {time: .5}
};

// Heights measured up from the monster's feet. The leading edge faces -X.
export function pose(J, clip, t, s) {
  const {w=1.3, h=1.9} = s;
  const start = clip === 'catch', end = clip === 'out';
  if (end && t >= clips.out.time) J.base.scale.setScalar(.001);
  const u = frac(start ? t - clips.catch.time : t);
  const a = 2*PI*u;
  // The flying body sits above its collision box's lower edge.
  const flying = Math.abs(h-1.8)<.04 && Math.abs(w-1.3)<.04;
  const stilts = h > 3, broad = w > 2.3, squat = h < 1.5;
  const ankle = flying ? .415*h : .052;
  const spine = stilts ? .036 : broad ? .321 : .212;
  const roots = [
    [(flying ? -.053 : -.134)*w, ankle, .56],
    [(stilts ? .032 : .148)*w, ankle+(flying ? .133 : .068), .55],
    [spine*w, (flying ? .439 : .331)*h, .51],
    [(spine+.037)*w, (flying ? .456 : .398)*h, -.29],
    [(stilts ? .24 : .376)*w, .542*h, -.32],
    [.24*w, .726*h, -.315],
    [.022*w, h-(stilts ? .038 : broad ? .347 : .242), -.3],
    [-.138*w, h-(stilts ? .096 : broad || squat ? .389 : .301), -.33]
  ];
  // Anchor the low pair to the mass of the thighs, above the stride.
  if (broad) {
    roots[0] = [-.109*w, .297*h, .56];
    roots[1] = [.248*w, .279*h, .55];
  } else if (w >= 1.9) {
    roots[0] = [-.066*w, .162*h, .56];
    roots[1] = [.114*w, .21*h, .55];
  } else if (stilts) {
    // Close the long gaps between shin, hip and lantern.
    for (let i=0; i<8; ++i) {
      roots[i][0] *= .76;
      roots[i][1] = [.14,.59,1.10,1.47,1.86,2.426,3.396,3.216][i] * h/3.5;
    }
  }
  for (let i=0; i<8; ++i) {
    const f = J['lick'+i], [x,y,z] = roots[i];
    const b = a - 1.05*i;
    const gain = start ? soft((t-.034*i)/.158) : end ? 1-soft((t-.043*i)/.19) : 1;
    f.position.set(x+.025*cos(b*2),y+.024*sin(b*3),z);
    f.scale.setScalar(max(.001,gain*(1.043+.163*sin(3*a-i*1.72)+.073*cos(2*b))));
    f.rotation.z = (i === 7 ? .215 : 0) + .17*sin(2*b)+.09*cos(3*a-i);
  }
  for (let i=0; i<2; ++i) {
    const p = J['ember'+i], k = frac(u+.46*i);
    p.position.set((i ? .4 : .02)*w+.37*k, (i ? .67 : 1)*h+.14+.73*k,-.22);
    const gain = start ? soft((t-.29)/.11) : end ? 1-soft(t/.17) : 1;
    p.scale.setScalar(max(.001,gain*sin(PI*k)**2));
  }
}
