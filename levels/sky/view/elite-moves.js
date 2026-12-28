// The Golden Fleece gathers a storm in its curls and lands on the red mark.
import {kick, step, leg} from './foe-gait.js';
const rule = ATTACKS.sky, {sin, cos, PI, max, min, exp} = Math;
export const size = {hw: 34, h: 66, aim: 36}, stride = 1.86;
export const hits = {strike: .7, special: rule.down, drop: .82};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride/1.9},
  strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .08},
  hurt: {time: .35, blend: .04}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};
export function pose(J, clip, t, s, H) {
  const clock = s.time, walk = clip === 'walk', w = s.run/stride, beat = 2*PI*w;
  const height = J.body.position.y;
  let dy = .026*sin(3*clock), lean = 0, nod = -.12+.035*cos(3*clock), paw = 0;
  let storm = .76+.13*sin(11*clock), tuck = 0, stretch = 0, open = 0;
  if (walk) {
    dy = -.065-.058*cos(beat*2-1.6);
    lean = .052*sin(beat*2);
    nod += .056*sin(beat*2-.6);
    J.body.position.x += .048*sin(beat);
  } else if (clip === 'arrive' || clip === 'strike') {
    const strike = clip === 'strike', hit = strike ? hits.strike : 1.18;
    const rear = H.ramp(t,0,hit-.22)-H.ramp(t,hit-.18,hit);
    const slam = H.ramp(t,hit-.17,hit)-H.ramp(t,hit+.1,hit+.48);
    dy = .21*rear-.32*slam;
    lean = -.48*rear+.21*slam;
    nod = -.26*rear+.31*slam;
    open = rear;
    paw = rear*.65;
    storm += rear*.24;
    J.body.position.z += -.15*rear+.41*slam;
  } else if (clip === 'special') {
    const crouch = H.ramp(t,0,.94)-H.ramp(t,.96,rule.up);
    const air = H.clamp((t-rule.up)/(rule.down-rule.up));
    const land = H.ramp(t,rule.down,rule.down+.075)-H.ramp(t,rule.down+.1,rule.down+.53);
    const shake = crouch*sin(t*53);
    storm = .24+.84*crouch+.65*(H.ramp(t,.93,rule.up)-H.ramp(t,rule.down,2.4));
    dy = -.48*crouch+.046*shake-.49*land;
    lean = .13*crouch-.52*sin(2*PI*air)+.15*land;
    nod = .24*crouch+.11*shake-.26*sin(PI*air)+.29*land;
    open = .84*sin(PI*air);
    J.head.rotation.y = .14*shake;
    J.fleece.rotation.z = .12*shake;
    J.fleece.position.y += .095*shake;
    tuck = sin(PI*air);
    stretch = sin(2*PI*air);
  } else if (clip === 'hurt') {
    const jolt = H.ring(t);
    nod -= .4*jolt;
    J.body.position.z -= .24*jolt;
  } else if (clip === 'dazed') {
    dy -= .32;
    nod = .45+.09*sin(8*t);
    lean = .11;
    J.head.rotation.z = .26*sin(t*5);
    storm = 0;
    open = .72;
  } else if (clip === 'fall') {
    const drop = H.ramp(t,.14,hits.drop);
    J.body.rotation.z = 1.38*drop;
    dy = -.59*drop+.12*max(0,H.ring(t-hits.drop));
    nod = .32*drop;
    storm = 0;
    tuck = drop;
  }
  J.body.position.y += dy;
  J.body.rotation.x = lean;
  J.head.rotation.x = nod;
  J.jaw.rotation.x = open;
  J.bell.rotation.x = -lean-nod+.18*sin(6*clock);
  J.tail.rotation.x = .25*sin(7*clock);
  J.storm.scale.setScalar(storm*(.98+.11*sin(41*clock)));
  J.fleece.scale.y = 1+.038*sin(4*clock)+.045*storm*cos(39*clock);
  for (let i=0;i<4;i++) {
    const front = i<2, dir = front ? 1 : -1;
    if (tuck>0) {
      kick(J,i,-dir*(.78*tuck+.42*stretch),dir*1.29*tuck,.47*tuck);
    } else {
      const foot = step(w+.5*(i%2)+(front?0:.73),.645,stride);
      leg(J,i,height,0,walk ? .28*foot.up : front ? paw : 0,walk ? foot.z : 0,walk ? foot.pitch : 0);
    }
  }
}

// The white core sits on both faces of the copper stroke. Both fronts
// bend with the road. Only the landing hurts until 2.05, even as ring() starts.
export function effect(T, kit) {
  const root = new T.Group(), bolts = kit.many(new T.PlaneGeometry(1,1).rotateY(PI/2),kit.paint(0xffffff),240);
  root.add(bolts);
  const a = new T.Vector3(), b = new T.Vector3(), mid = new T.Vector3();
  const axis = new T.Vector3(0,1,0), dir = new T.Vector3(), scale = new T.Vector3();
  const turn = new T.Quaternion(), matrix = new T.Matrix4(), colour = new T.Color();
  let count;
  function stroke(width, depth, tint) {
    mid.x = depth;
    scale.x = scale.z = width;
    matrix.compose(mid,turn,scale);
    bolts.setMatrixAt(count,matrix);
    bolts.setColorAt(count++,colour.set(tint));
  }
  function line(z,y,width,blue) {
    b.set(0,y,z);
    mid.lerpVectors(a,b,.5);
    scale.y = dir.subVectors(b,a).length()+.018;
    turn.setFromUnitVectors(axis,dir.normalize());
    stroke(width,0,blue ? 0x6683cf : 0xf75c34);
    const core = blue ? 0xe7fbff : 0xfff6bd;
    stroke(width*.48,.012,core);
    stroke(width*.48,-.012,core);
    a.copy(b);
  }
  return {root, draw(t,s) {
    count = 0;
    const land = t>=rule.down && t<2.05, r = rule.ring(t), seed = Math.floor(t*23);
    if (land || r!==null) {
      for (let side=-1;side<=1;side+=2) {
        const centre = s.at[0]+side*(land ? 1.29 : r);
        const height = land ? 2.38 : .97;
        for (let j=-1;j<=1;j++){
          const start = centre+j*(land ? .14 : .39);
          a.set(0,s.ground(start)+.03,start);
          for (let i=1;i<=8;i++){
            const k = i/8;
            const z = start+(kit.rand(seed+j,side*i)-.5)*.232-side*k*(land ? .4 : .085)-j*sin(k*PI)*.21;
            line(z,s.ground(z)+k*height*(j===0 ? 1 : .79),j===0 ? .127 : .073,j!==0);
          }
        }
        const radius = land ? 1.48 : .54;
        const x = land ? s.at[0] : centre-radius;
        a.set(0,s.ground(x)+.07,x);
        for(let i=1;i<=12;i++){
          const z = x+(land ? side : 2)*radius*i/12;
          line(z,s.ground(z)+.07+.134*kit.rand(seed,i),.105,false);
        }
      }
    }
    bolts.count = count;
    bolts.instanceMatrix.needsUpdate = bolts.instanceColor.needsUpdate = true;
  }};
}
