// Cloudlets, bell horns and the dew thief. All the moving details share one skin.
import {figure, M, load} from './models.js';
import {flat} from './flat.js';
import {leg, step, kick} from './foe-gait.js';
import {X, Y} from './kit.js';
import {views} from './view.js';
const {sin, cos, PI, min, max, abs, exp} = Math, TAU = 2*PI;
const clamp = x => max(0,min(1,x)), soft = x => { x = clamp(x); return x*x*(3-2*x); };
export const STRIDE = {lamb: 1.12, ram: 1.58, kid: 1.07, brass: 1.28};
export const file = kind => '../flock/' + kind;
const lambSize = 1.18;
// The arrow's origin is its tip. Put the beak one hand below it on the shaft.
const gripLift = size => 2.2-.12*cos(.5)-.71*size;

// hud.js projects the top of the hit box plus nine pixels. Match only those
// anchors and keep the bar clear of the fleece or the whole wing stroke.
function flockBars(project) {
  return (x,y,z=0) => {
    for (let i=0;i<mobs.length;i++) {
      const m = mobs[i];
      if (x !== X(m.x) || z !== (m.lane || 0) || (m.kind !== 'lamb' && m.kind !== 'finch')) continue;
      const size = m.tough ? 1.1 : 1, h = MOBS[m.kind].h*size;
      if (y !== Y(m.y-h-9)) continue;
      if (m.kind === 'lamb') {
        // The tough collar has two points above the wool.
        const height = m.tough || m.thrown > 0 ? 1.28 : 1.15;
        return project(x,Y(m.y-9)+height*lambSize*size,z);
      }
      const top = Y(m.y-9)+1.78*size;
      return m.holds ? project(x,top+gripLift(size),0) : project(x,top,z);
    }
    return project(x,y,z);
  };
}
export async function loadBeasts() {
  const names = Object.keys(FOES).map(file);
  await load(names);
  views.project = flockBars(views.project);
  return names;
}
export function foe(kind, tough) {
  const f = figure(file(kind));
  f.kind = kind;
  f.tough.value = tough ? 1 : 0;
  f.edge.value = .9;
  f.life = {of: null, go: 0, bob: 0, speed: 0, last: 0, height: f.J.body.position.y};
  return flat(f, M[f.model].solid);
}
function face(J, wide, jaw, t) {
  const blink = max(.12,1-140*max(0,cos(1.81*t)-.993));
  const h = wide ? 1.68 : blink;
  J.eye1.scale.set(1,h,wide ? 1.17 : 1);
  J['eye-1'].scale.copy(J.eye1.scale);
  J.jaw.rotation.x = jaw;
}
function bird(J, m, s, f) {
  const grip = !!m.holds, hover = m.robs && m.wind > 0;
  const diving = !grip && s.act && m.vy > 60, t = s.time;
  const flap = sin(t*23), wing = diving ? .24 : .34+flap*(s.warn ? 1.28 : 1.07);
  J.wing1.rotation.set(0,diving ? 1.09 : .21,wing,'YXZ');
  J['wing-1'].rotation.set(0,diving ? -1.09 : -.21,-wing,'YXZ');
  J.body.rotation.x = grip ? -.08 : diving ? 1.04 : s.warn ? -.39 : .16*sin(4*t)+.002*m.vy;
  J.tail.rotation.x = .27*sin(7*t)+.16*flap;
  J.head.rotation.x = hover ? .98 : grip ? -.055 : s.warn ? .64 : -.055;
  if (hover) J.body.position.y += .064*flap;
  J.bell.rotation.x = .26*flap;
  if (grip) {
    const size = f.tough.value ? 1.1 : 1;
    J.body.position.y += gripLift(size)/size;
    J.body.position.z += (.65-.12*sin(.5))/size-.717;
    J.body.position.x -= (m.face || 1)*f.root.position.z/size;
  }
}
function sheep(J, m, s, f) {
  const lamb = f.kind === 'lamb', kid = f.kind === 'kid', ram = f.kind === 'ram', brass = f.kind === 'brass';
  const o = f.life, h = o.height, t = s.time, scale = (f.tough.value ? 1.1 : 1)*(lamb ? lambSize : 1);
  const charge = ram && s.act, go = charge ? 1 : o.go;
  const stride = charge ? 3.18 : STRIDE[f.kind], phase = s.run/(stride*scale), w = phase*TAU;
  const warn = s.warn ? soft(1-m.t/MOBS[f.kind].warn) : 0;
  const thrown = m.thrown > 0, bare = m.bare > 0;
  const airborne = !m.ground && !thrown, rest = sin(t*3.4);
  let dy = .018*rest+o.bob*.05, lean = .012*rest, nod = -.044*rest, open = 0;
  if (lamb) dy += go*(.32*max(0,-sin(w))-.065);
  else if (charge) {
    dy -= .078*cos(w*2-.5)+.028;
    lean += .10*sin(w-.9);
  } else {
    dy -= go*(.046+.041*cos(2*w-1.45));
    lean += .042*go*sin(2*w);
  }
  if (s.warn || s.act) {
    if (ram) { lean += charge ? .073 : .145*warn; nod = charge ? .19 : .35*warn; dy -= .115*warn; }
    if (lamb) { dy -= .26*warn; nod = -.33*warn; open = .84*warn; }
    if (kid) {
      const butt = s.warn ? soft(1-m.t/.12) : 1;
      const follow = s.act ? soft(m.t/.37) : 1;
      lean += s.act ? .16*follow : -.16*warn+.32*butt;
      nod = s.act ? .48*follow : -.42*warn+.9*butt;
    }
    if (brass) {
      const blow = s.act ? soft((.44-m.t)/.14) : 0;
      lean += s.act ? -.32+.59*blow : -.32*warn;
      nod = s.act ? -.27+.52*blow : -.27*warn;
      dy += s.act ? .14-.36*blow : .14*warn;
    }
  }
  if (brass) {
    const expose = bare ? soft((3.2-m.bare)/.27)*soft(m.bare/.32) : 0;
    J.belly.scale.setScalar(expose);
  }
  if (ram) {
    const pulse = warn*(.86+.15*sin(t*34));
    J.air1.scale.setScalar(pulse);
    J['air-1'].scale.setScalar(pulse);
  }
  if (kid) {
    J.storm.scale.setScalar(.81+.21*sin(t*16));
    J.ball.scale.setScalar(warn);
    J.ball.rotation.y = t*12;
    const lob = s.warn ? soft(1-m.t/.12) : 0;
    // The rule hands the shot to the shared ember renderer 18 px ahead and 62 px high.
    J.ball.position.y += (3.1/scale-J.ball.position.y)*lob;
    J.ball.position.z += (.9/scale-J.ball.position.z)*lob;
  }
  if (airborne) {
    lean = max(-.48,min(.48,m.vy*.0017));
    nod = -.12;
    if (lamb) open = .46+.29*sin(22*t);
  }
  let squash = 0;
  if (J.threads) J.threads.scale.setScalar(0);
  if (thrown) {
    // Time left under gravity changes with both the launch and the hill beneath it.
    const drop = max(0,floorAt(m.x)-m.y);
    const left = (Math.sqrt(m.vy*m.vy+2*TUNE.gravity*drop)-m.vy)/TUNE.gravity;
    const u = soft((m.thrown-.03)/max(.1,m.thrown+left-.065));
    lean = -TAU*u;
    const strand = soft((.41-m.thrown)/.17)*soft(drop/18);
    if (strand>0 && J.threads) {
      const along = m.vx*m.face*m.thrown*.05/scale;
      const down = max(0,(floorAt(m.x-m.vx*m.thrown)-m.y)*.05/scale)+.33*h;
      J.threads.rotation.x = Math.atan2(along,down);
      J.threads.position.y = .33*h;
      J.threads.scale.set(strand,Math.hypot(along,down),strand*(.91+.2*sin(t*70)));
    }
    nod = -.53+.14*sin(16*t); open = .98;
    J.fleece.position.y += h*.128*sin(10*m.thrown-1);
    J.fleece.rotation.x = .24*sin(9*m.thrown);
  } else if (bare) {
    const roll = soft((3.2-m.bare)/.46), rise = soft(1-m.bare/.43);
    lean = -PI*(roll+rise)+.1*sin(t*12);
    dy = .38*sin(PI*(roll+rise))**2-.15*(roll-rise);
    nod = -.18; open = .82;
    J.body.rotation.z = .35*(roll-rise);
  } else if (s.stun && !airborne) {
    const age = .75-m.t;
    squash = age < 0 ? .25 : .6*exp(-age*3.65)*(.76+.24*cos(age*22));
    nod = .24; open = .45;
    J.head.rotation.y = .39*sin(34*t)*soft(m.t/.17);
  }
  if (m.ground && !bare && !thrown) {
    const reach = 10*scale*h*m.face;
    lean += Math.atan((floorAt(m.x+reach)-floorAt(m.x-reach))/(20*h*scale))*.91;
  }
  J.body.position.y += h*dy;
  J.body.rotation.x = lean;
  J.head.rotation.x = nod;
  J.tail.rotation.x = .28*sin(t*9+w)+.2*o.bob;
  J.bell.rotation.x = -.3*go*sin(w)+.27*sin(t*6)-nod;
  J.base.scale.set(1+squash*.35,1-squash,1+squash*.44);
  if (lamb) J.base.scale.multiplyScalar(lambSize);
  J.fleece.scale.y = 1+.028*rest-.076*go*sin(2*w)-.06*o.bob;
  face(J,thrown || bare,open,t+(m.spawnX || 0)*.017);
  for(let i=0;i<4;i++) {
    const fore = i<2, sign = fore ? 1 : -1, side = i%2;
    if (bare || thrown || airborne) {
      const pedal = sin(t*(bare ? 16 : 11)+i*2.6);
      if (thrown) {
        const stretch = .55+.45*cos(m.thrown*12);
        kick(J,i,-sign*(.58+.28*stretch)+.31*pedal,sign*(.45-.22*stretch+.19*pedal),-.23*pedal);
        continue;
      }
      kick(J,i,-sign*.29+.49*pedal,sign*(.39-.35*pedal),-.2+.23*pedal);
      continue;
    }
    const offset = lamb ? (fore ? 0 : .095) : charge ? (fore ? 0 : .47)+side*.116 : (side+(fore?0:1))*.5+(brass && !fore ? .24 : 0);
    const foot = step(phase+offset,charge ? .235 : lamb ? .38 : brass ? .68 : .51,stride, charge ? .32 : 0);
    const paw = ram && s.warn && i===1 ? warn : 0;
    const z = foot.z*go+paw*.25*cos(32*m.t);
    const y = foot.up*go*(charge ? .303 : lamb ? .27 : .185)+paw*.21*(1+sin(32*m.t));
    leg(J,i,h,z*cos(f.yaw)*m.face,y,z*abs(sin(f.yaw)),foot.pitch*go,m,f.yaw,scale);
  }
}
const hoof = {pose: sheep};
export const FOES = {lamb: hoof, ram: hoof, kid: hoof, brass: hoof, finch: {pose: bird}};
export function poseFoe(f,m,s,dt) {
  const o = f.life, fresh = o.of !== m || f.fresh || s.fresh, walk = s.moving && !s.warn && !s.act && !s.stun;
  const yaw = m.face*(PI/2-(m.holds ? 0 : s.act ? .18 : .31));
  if (fresh) {
    f.fresh = false; o.of = m; o.go = +walk; o.speed = o.bob = 0; o.last = m.vy;
    f.yaw = yaw;
  }
  o.go += (+walk-o.go)*(1-exp(-dt*20));
  f.yaw += (yaw-f.yaw)*(m.holds ? 1 : 1-exp(-dt*15));
  f.root.rotation.y = f.yaw;
  f.hot.value = s.warn ? .85 : 0;
  const steps = max(1,Math.ceil(dt*120)), d = dt/steps;
  if (dt) o.speed += max(-4,min(4,(m.vy-o.last)*.022));
  for(let i=0;i<steps;i++){
    o.speed -= (o.bob*156+o.speed*13)*d;
    o.bob += o.speed*d;
  }
  if (dt) o.last = m.vy;
  for (let i=0;i<f.joints.length;i++) {
    const j = f.joints[i], b = f.J[j.name];
    b.position.fromArray(j.at); b.quaternion.identity(); b.scale.setScalar(1);
  }
  f.J.collar.scale.setScalar(f.tough.value);
  FOES[f.kind].pose(f.J,m,s,f);
}
