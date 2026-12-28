import {Euler, Quaternion} from 'three';

const {sin, cos, sqrt, min, max, atan2, hypot, PI} = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = t => max(0, min(1, t));
function ease(t) { t = clamp(t); return t * t * (3 - 2 * t); }
const arc = (t, peak, end) => ease(t / peak) * ease((end - t) / (end - peak));
const acos = x => Math.acos(max(-1, min(1, x)));

// Distances here are in the unscaled model. Z points out through his nose.
// Feet store four forward/lift pairs, then four side offsets.
function pose() {
  return {y:0, z:0, pitch:0, roll:0, neck:0, bend:0, head:0, yaw:0, twist:0, jaw:0,
    mane:0, tail:0, swing:0, tuck:0, feet:new Float64Array(12)};
}
const keys = Object.keys(pose()).filter(k => k !== 'feet');
function blend(q, a, t) {
  for (const k of keys) q[k] = mix(q[k], a[k], t);
  for (let i = 0; i < q.feet.length; i++) q.feet[i] = mix(q.feet[i], a.feet[i], t);
}
function setup(f) {
  const legs = ['FL','FR','BL','BR'].map((name, i) => {
    const leg = f.J['leg'+name], shin = f.J['shin'+name], hoof = f.J['hoof'+name];
    const a = leg.position, v = shin.position, w = hoof.position;
    return {leg, shin, hoof, x:a.x, y:a.y, z:a.z, sign:i<2 ? -1 : 1,
      l:v.length(), m:w.length(), up:atan2(-v.z,-v.y), down:atan2(-w.z,-w.y)};
  });
  return {legs, q:pose(), start:pose(), base:pose(), e:new Euler(), inv:new Quaternion(),
    rider:0, buck:1, top:0, age:1, mode:'', active:false};
}

function ordinary(f, q) {
  const P = f.P;
  q.y = P[0]*3.6; q.pitch = P[1]; q.neck = P[2]; q.head = P[3]; q.jaw = P[4];
  for (let i=0; i<8; i++) q.feet[i] = P[i+5]*3.6;
}

// Solve in the vertical plane of each leg, undoing the barrel's roll first.
function apply(f, s) {
  const {q,legs,e,inv} = s, J = f.J, body = J.body, R = f.rest.body;
  body.position.set(0, R[1]+q.y, R[2]+q.z);
  body.rotation.set(q.pitch,0,q.roll);
  inv.copy(body.quaternion).invert();
  const c = cos(q.pitch), d = sin(q.pitch), u = cos(q.roll), v = sin(q.roll);
  for (let i=0; i<4; i++) {
    const a = legs[i], y = a.y*u + a.x*v, x = a.x*(1-u) + a.y*v + q.feet[8+i];
    const h = body.position.y + y*c - a.z*d - .54 - q.feet[i*2+1];
    const z = a.z*(1-c) + q.feet[i*2] - q.z - y*d;
    const bank = atan2(x,h), angle = atan2(-z,hypot(x,h));
    const r = min(a.l+a.m-.001, max(.001,hypot(h,z,x)));
    const up = angle + a.sign*acos((a.l*a.l+r*r-a.m*a.m)/(2*a.l*r)) - a.up;
    const down = angle - a.sign*acos((a.m*a.m+r*r-a.l*a.l)/(2*a.m*r)) - a.down;
    a.leg.quaternion.setFromEuler(e.set(up,0,bank,'ZXY')).premultiply(inv);
    a.shin.rotation.x = down-up;
    a.hoof.quaternion.setFromEuler(e.set(-down,0,-bank,'XYZ'));
    if (i<2 && q.tuck) a.hoof.rotateX(q.tuck*ease(q.feet[i*2+1]/.75));
  }
  J.neck.rotation.set(q.neck,q.bend,0);
  J.head.rotation.set(q.head,q.yaw,q.twist);
  J.jaw.rotation.x = q.jaw;
  J.tailA.rotation.x += q.tail;
  J.tailB.rotation.x = q.tail*.65;
  J.guard.rotation.z += q.swing*.24;
  J.ringL.rotation.z += q.swing; J.ringR.rotation.z -= q.swing;
  J.mane0.rotation.x += q.mane*.55;
  J.mane1.rotation.x += q.mane;
  J.mane2.rotation.x += q.mane*.8;
}

function plant(f, s, b) {
  const yaw = f.rig.rotation.y, z = f.rest.body[2], q = s.q;
  // Bring the planted feet back into rig space as he backs up and finishes turning.
  const travel = (s.x-b.x)/16, turn = max(-.3,min(.3,s.yaw-yaw));
  for (let i=0; i<4; i++) {
    const a = s.legs[i], j = 2*i, at = a.z+z+s.start.feet[j];
    const side = a.x+s.start.feet[8+i];
    q.feet[8+i] = travel*cos(yaw) + cos(turn)*side + sin(turn)*at - a.x;
    q.feet[j] = s.start.feet[j] + travel*sin(yaw) + (cos(turn)-1)*at - sin(turn)*side;
    q.feet[j+1] = s.start.feet[j+1]*ease(1-s.t/.12);
  }
}

function coil(s) {
  const {q,t,duration,rider,side} = s;
  const drop = ease(t/.225), bow = ease((t-.025)/.25);
  const stroke = clamp((t-.065)/max(.2,duration-.11));
  const reach = arc(stroke-.077,.22,.46), strike = arc(stroke-.29,.2,.39);
  const pull = .46*ease((stroke-.34)/.43)+.54*ease((stroke-.76)/.24);
  q.z = (-1.94*drop+.84*reach-.43*pull)*(1-.56*rider);
  q.y = -1.08*drop+.19*reach-.25*strike-.48*pull+.095*arc(stroke-.52,.19,.41);
  q.pitch = .28*drop-.08*reach+.02*strike-.069*pull;
  q.neck = (.26+.25*rider)*bow-.14*reach-.085*strike-.086*pull;
  q.twist = side*(-.13*reach+.07*strike);
  q.head = .5*ease((t-.04)/.27)+.14*pull-.07*reach;
  q.mane = .45*ease((t-.052)/.19)-.36*arc(stroke,.38,.58)+.19*arc(stroke-.41,.19,.52);
  q.tail = .55*bow+.36*arc(stroke,.5,1);
  q.swing = .32*arc(t,.29,.55)-.29*strike+.18*pull;

  // The far leg clears the nose in profile. Strike, then rake without bearing weight.
  const k = side>0 ? 2 : 0, lift = arc(stroke,.275,.48);
  const out = ease((stroke-.042)/.248), rake = ease((stroke-.514)/.36);
  const toe = mix(4.05,2.34,ease((stroke-.28)/.16));
  q.feet[k] += (toe-s.start.feet[k]-.45)*out-4.9*rake;
  q.feet[k+1] += 2.45*lift+.102*ease((stroke-.48)/.041)*ease((.97-stroke)/.114);
  q.tuck = -.46*lift;
}

// Drop across the forelegs. The outside horn skims the road as he rows back.
function plough(s) {
  const {q,t,side} = s;
  const brace = ease(t/.32), sink = ease((t-.085)/.345);
  const cut = ease((t-.12)/.31), rake = ease((t-.45)/.55);
  q.y = -.36*brace-.99*sink-.15*rake;
  q.z = 1.55*sink-2.95*rake;
  q.pitch = .51*sink+.05*rake;
  q.roll = side*(.035*sink+.015*rake);
  q.neck = -.33*sink-.18*rake;
  q.bend = side*(.18*sink+.31*rake);
  q.head = .04*cut+.18*rake;
  q.yaw = side*(.57*cut-.41*rake);
  q.twist = side*(.95*cut+.04*rake);
  q.mane = .42*arc(t,.36,.68)-.28*rake;
  q.tail = .86*brace+.32*rake;
  q.swing = .4*cut-.58*rake;
  for (let i=0; i<2; i++) {
    const near = (i===0)===(side>0), step = clamp((t-(near ? 0 : .11))/.21);
    q.feet[2*i] = mix(q.feet[2*i],near ? -.95 : 2.45,ease(step));
    q.feet[2*i+1] += .86*sin(PI*step);
    q.feet[8+i] = mix(q.feet[8+i],(i ? -1 : 1)*1.12,ease(step));
  }
}

// At release the horn has just broken the surface. The shoulder pulls first,
// then the head unrolls and the weight of the rings catches up.
function cast(s,t) {
  const {q,side} = s;
  const heave = 1-(1-clamp(t/.145))**2, whip = ease(t/.155);
  q.y = -1.05+1.26*heave;
  q.z = -.66+1.83*heave;
  q.pitch = .34-.49*heave;
  q.roll = -.06*side*heave;
  q.neck = -.214-.13*heave;
  q.bend = side*(.47-.52*whip);
  q.head = .29-.43*whip;
  q.yaw = side*(.12-.33*whip);
  q.twist = side*(1-1.22*whip);
  q.jaw = .25*whip;
  q.tail = 1.18-.92*whip;
  q.mane = -.28-.55*arc(t,.09,.2);
  q.swing = -.18-.46*heave+.99*ease((t-.085)/.15);
  // The forefeet catch him. Short, crosswise shake on the snort.
  const catchWeight = ease((t-.155)/.127);
  const nod = arc(t-.165,.142,.407);
  const shake = arc(t-.189,.117,.198)-.76*arc(t-.387,.065,.167);
  q.y -= .78*catchWeight;
  q.z -= .62*catchWeight;
  q.pitch += .29*catchWeight;
  q.neck += .46*nod;
  q.head += .31*nod;
  q.jaw += .14*nod;
  q.mane += .53*nod;
  q.swing -= .75*arc(t-.24,.104,.225);
  // Blend the torso first, leaving time for a second, smaller flick of the horns.
  const settle = ease((t-.24)/.35);
  for (const key of keys) q[key] = mix(q[key],s.base[key],settle);
  q.twist += side*.59*shake;
  q.yaw += side*.29*shake;
  q.bend += side*.13*shake;
  for (let i=0; i<2; i++) {
    const near = (i===0)===(side>0), step = ease((t-(near ? .32 : .41))/.18);
    const lift = heave*(1-ease((t-.134)/(near ? .118 : .094)));
    const land = ease((t-.04)/.172);
    const planted = near ? -.95+1.23*land : 2.45-1.28*land;
    q.feet[2*i] = mix(planted,s.base.feet[2*i],step);
    q.feet[2*i+1] = (near ? .74 : .53)*lift+.36*sin(PI*step)+step*s.base.feet[2*i+1];
    q.feet[8+i] = (i ? -1 : 1)*(1.12-.73*land)*(1-step);
  }
}

function launch(s,b) {
  const {q,t,start,rider} = s, drive = ease(t/.172);
  blend(q,start,1);
  q.z = mix(start.z,2.22,drive);
  q.y = mix(start.y,-1.05+.81*rider,drive);
  q.pitch = mix(start.pitch,.124-.07*rider,drive);
  q.neck = mix(start.neck,.46+.1*rider,drive);
  q.head = mix(start.head,.55,drive);
  q.tail += .45*drive;
  q.mane -= .42*ease((t-.045)/.175);
  const travel = (s.x-b.x)/16;
  for (let i=0; i<4; i++) {
    const k = i*2;
    q.feet[k] += travel*sin(s.yaw);
    q.feet[8+i] += travel*cos(s.yaw);
    if (i<2) {
      const leading = (i===0)===(s.side<0);
      const reach = ease((t-(leading ? .014 : .042))/.163);
      q.feet[8+i] *= 1-reach;
      q.feet[k] = mix(q.feet[k],leading ? 5.25 : 3.65,reach);
      q.feet[k+1] += (leading ? 1.65 : 1.04)*arc(t,.154,.346);
    }
  }
  blend(q,s.base,ease((t-.178)/.195));
  // Gather the hind legs while the stride catches up with the push.
  const gather = .71*arc(t-.174,.087,.199);
  q.feet[5] += gather; q.feet[7] += gather;
}

function rear(s, left) {
  const {q,t,rider} = s;
  const climb = ease((t-.235)/.27), hang = ease((t-.51)/.14);
  const rise = .69*ease(t/.247)+.31*climb;
  // The last simulation tick can still be in the warning at nearly zero.
  const fall = clamp(1-(left+.012)/.173)**2;
  const high = rise*(1-fall), stretch = (.48*ease((t-.035)/.27)+.52*climb)*(1-fall);
  q.pitch = -(.82-.035*hang)*high+.06*fall;
  q.z = -1.17*high+.44*fall;
  q.y = 2.905*sin(-q.pitch)-.33*high-.23*fall;
  q.neck = .27*rise-.21*stretch+.08*hang-.168*fall-.46*high*rider;
  q.head = .3*rise-.09*stretch-.075*fall-.2*stretch*rider;
  q.jaw = .19*stretch;
  q.tail = .68*stretch; q.mane = -.32*stretch+.24*fall;
  q.swing = -.37*stretch+.27*fall;
  for (let i=0; i<2; i++) {
    const k = 2*i, near = (i===0)===(s.side>0);
    const lift = (.63*ease(t/.255)+.37*climb)*(1-fall);
    q.feet[k+1] = (near ? 6.6 : 6.13)*lift*(1-.41*rider);
    // Stagger the legs in depth so both soles line up with the wave.
    q.feet[8+i] *= 1-rise;
    const land = near ? 2.33 : .27;
    q.feet[k] = mix(mix(q.feet[k],(near ? 1.43 : 1.22)-.8*climb,ease((t-.028)/.26)),land,ease(1-left/.16));
  }
  q.tuck = .96*stretch*ease(left/.127);
}

function impact(s, t) {
  const {q,start} = s;
  const give = arc(t,.103,.58), nod = arc(t,.155,.67);
  q.y = -.4*ease(1-t/.27)-.69*give;
  q.z = .44*ease(1-t/.58)+.53*give;
  q.pitch = .06*ease(1-t/.32)+.18*arc(t,.113,.58);
  q.neck = .183*ease(1-t/.38)+.225*nod;
  q.head = .225*ease(1-t/.48)+.15*arc(t,.19,.65);
  q.jaw = .17*nod;
  q.mane = .24*ease(1-t/.28)+.34*nod-.14*arc(t,.49,.79);
  q.swing = .21*ease(1-t/.21)+.53*arc(t,.17,.34)-.31*arc(t,.34,.61);
  q.tail = .62*nod;
  for (let i=0; i<2; i++) {
    const near = (i===0)===(s.side>0), step = clamp((t-(near ? .32 : .53))/.25);
    q.feet[2*i] = (near ? 2.33 : .27)*(1-ease(step));
    q.feet[2*i+1] = .86*sin(PI*step);
  }
  for (let i=2; i<4; i++) {
    const k = 2*i, step = clamp((t-(i===2 ? .56 : .69))/.18);
    q.feet[k] = start.feet[k]*(1-ease(step));
    q.feet[8+i] = start.feet[8+i]*(1-ease(step));
    const distance = hypot(start.feet[k],start.feet[8+i]);
    q.feet[k+1] = min(.34,2*distance)*sin(PI*step);
  }
}

function flick(phase,count,lag) {
  const x = phase-lag;
  const lift = ease((.15+x)/.195)/ease(.15/.195);
  return count===3 ? lift : lift*ease((.192-x)/.131);
}

function toss(s, left, count) {
  const {q,side,t} = s;
  const since = s.interval-left, rider = s.rider;
  const dig = count ? 1 : .95*ease(t/.212)+.05*ease(t/.7);
  const wind = count ? 1 : ease((t-.012)/.242);
  // Pass through the release with speed, follow through, dip and repeat.
  const release = count===3 || (count && since<.192);
  const phase = release ? since : -left;
  const up = flick(phase,count,0);
  const trail = flick(count && since<.227 ? since : phase,count,.035);
  const scoop = dig-up;
  const work = max(.15,s.duration-.41), beat = (t-.21)/work;
  const thrust = count ? 0 : arc(beat,.37,1)*(1-rider);
  const windup = count ? 0 : arc(left,.195,.47)*(1-rider);
  const lean = count ? 0 : .46*arc(t,.19,.4)*(1-rider);
  q.y = -1.806*dig+.77*up-.19*thrust-.06*windup;
  q.z = (1.98-.72*rider)*scoop+.15*(1-rider)*up+lean+.63*thrust-.65*windup;
  q.pitch = -.04*up+.052*thrust-.036*windup;
  q.roll = side*(-.15*dig+.09*up);
  q.neck = .1*dig-.14*up+.15*rider*dig-.05*thrust+.17*windup;
  q.head = .49*wind-.29*up+.04*rider*scoop;
  q.bend = side*(.5*dig-.6*up-.19*thrust+.23*windup);
  q.yaw = side*(.5*wind-.76*up);
  q.twist = side*(.795*wind-.275*up+.028*rider*wind+.009*thrust-.243*windup);
  q.jaw = .14*wind+.1*up;
  q.mane = -.28*wind+.32*trail+.22*thrust-.32*windup;
  q.tail = .44*wind-.23*trail; q.swing = .42*wind-.69*trail;
}

// Start the walk in diagonal pairs. Keep the other pair on the same planks.
function stepOut(f,s,b) {
  const {q,base} = s;
  plant(f,s,b);
  for (let i=0; i<4; i++) {
    const step = clamp((s.walk-(i===0 || i===3 ? 0 : .21))/.21);
    const k = ease((step-.1)/.8);
    q.feet[2*i] = mix(q.feet[2*i],base.feet[2*i],k);
    q.feet[2*i+1] = base.feet[2*i+1]*k+.57*sin(PI*step);
    q.feet[8+i] *= 1-k;
  }
}

function ride(s, b) {
  const {q,rider,side} = s, t = clamp(1+((b.onTop || 0)-TUNE.boss.topTime)/.62);
  const rock = sqrt(t)*sin(t*3*PI)*(b.mode==='rockWarn' ? .14 : 1);
  const buck = ease((t-.82)/.18)*.55 + arc(s.buck+.065,.1,.435);
  q.y *= 1-.86*rider; q.pitch *= 1-.84*rider; q.roll *= 1-.78*rider;
  if (rider && p.on?.boss) {
    const seat = ((p.x ?? b.x)-b.x)*b.face/16;
    q.y += max(-.18,min(.18,seat*q.pitch))*rider;
  }
  q.roll += side*.185*rock;
  q.bend -= side*.43*rock; q.twist += side*.34*rock;
  q.mane += .25*rock; q.tail += .55*(t+ease(1-s.buck/.23));
  q.y += .76*buck; q.pitch += .33*buck;
  // Keep the low horn clear when the buck overlaps a scoop.
  q.neck -= (b.mode==='rockWarn' ? .4 : .12)*buck;
  q.tail += .75*buck;
  for (let k=5; k<8; k+=2) q.feet[k] += 2.08*buck;
}

// The toss timer hands off to the idle timer after the first .3 seconds.
export function castTime(b) {
  return b.tossed>0 ? .3-b.tossed : TUNE.boss.gap[0]+.4-b.t;
}

export function tellBarley(f,b,dt) {
  const s = f.tell ||= setup(f), {q,base,start} = s, mode = b.mode;
  const dig = mode==='ploughWarn';
  const warn = dig || mode==='chargeWarn' || mode==='slamWarn' || mode==='rockWarn';
  const changed = mode!==s.mode || b!==s.boss;
  ordinary(f,base);
  if (changed) {
    if (s.boss!==b) {
      blend(q,base,1); s.active = false; s.top = 0; s.buck = 1; s.rider = p.on?.boss ? 1 : 0;
    }
    blend(start,q,1);
    s.prev = s.boss===b ? s.mode : '';
    s.fromPlough = mode==='idle' && (s.prev==='ploughWarn' || b.tossed>0);
    s.mode = mode; s.boss = b; s.age = 0;
    s.duration = dig ? TUNE.boss.ploughWarn : max(.001,b.t);
    if (!s.prev && warn && !dig) {
      const tune = TUNE.boss;
      const full = mode==='slamWarn' ? tune.slamWarn*.75 : mode==='rockWarn' ? tune.rockWarn : tune.lower?.[b.phase-1];
      if (full>b.t) s.duration = full;
    }
    s.x = b.x; s.yaw = dig && s.prev ? s.lastYaw : f.rig.rotation.y; s.side = -b.face;
    if (dig) s.ploughStep = b.step;
    s.exit = s.active;
    s.walk = 1;
    if (mode==='idle' && s.prev==='rockWarn') s.walk = 0;
    if (s.walk===0 || (mode==='charge' && s.prev==='chargeWarn')) {
      s.x = s.lastX; s.yaw = s.lastYaw;
    }
  } else s.age += dt;
  s.t = warn ? max(0,s.duration-b.t) : s.age;
  s.rider += ((p.on?.boss ? 1 : 0)-s.rider)*(1-Math.exp(-dt*14));
  const thrownOff = s.top>=TUNE.boss.topTime-.11 && !b.onTop && mode!=='kneel';
  s.buck = thrownOff ? 0 : s.buck+dt;
  if (mode==='idle' && thrownOff && !b.slammed) {
    s.walk = 0;
    s.x = b.x; s.yaw = f.rig.rotation.y;
    s.start.feet.set(q.feet);
  }
  s.top = b.onTop;
  if (s.walk<.42 && (s.walk>0 || b.x!==s.x)) s.walk += dt;
  s.lastX = b.x; s.lastYaw = f.rig.rotation.y;
  if (mode==='rockWarn' && (changed || b.thrown!==s.count)) {
    s.count = b.thrown; s.interval = changed && b.thrown ? .35 : b.t;
  }
  const shake = b.onTop>TUNE.boss.topTime-.62 || s.buck<.37;
  const stamp = mode==='idle' && (s.prev==='slamWarn' || b.slammed>0) && s.age<.88;
  const push = mode==='charge' && s.prev==='chargeWarn' && s.age<.373;
  const last = mode==='idle' && s.prev==='rockWarn' && s.age<.42;
  const since = castTime(b);
  const casting = mode==='idle' && s.fromPlough && since<.6;
  s.cast = casting ? since : -1;
  const cut = !casting && s.exit && !warn && !stamp && !push && !last && s.age<.27;
  const step = s.walk<.42 && (s.walk>0 || last);
  s.active = warn || casting || stamp || push || last || cut || shake || step;
  const riding = s.rider>.001 && push;
  blend(q,base,1);
  if (!s.active) {
    f.J.body.position.z = f.rest.body[2]; f.J.body.rotation.z = 0;
    f.J.neck.rotation.y = f.J.tailB.rotation.x = 0;
    for (const a of s.legs) {
      a.leg.rotation.y = a.leg.rotation.z = 0;
      a.hoof.rotation.y = a.hoof.rotation.z = 0;
    }
    return;
  }
  if (dig) {
    // Finish turning before the blade touches, even if the player just crossed him.
    f.rig.rotation.y = mix(s.yaw,b.face*(PI/2-.36),ease(s.t/.31));
    f.shown.turn = f.rig.rotation.y/(PI/2-.36);
  }
  if (warn) {
    q.jaw = 0;
    plant(f,s,b);
    if (dig) plough(s);
    else if (mode==='chargeWarn') coil(s);
    else if (mode==='slamWarn') rear(s,b.t);
    else toss(s,b.t,b.thrown);
    if (!b.thrown || mode!=='rockWarn') {
      const k = ease(1-s.t/.16);
      for (const key of keys) q[key] += start[key]*k;
    }
  } else if (casting) {
    cast(s,since);
  } else if (stamp) {
    impact(s,b.slammed>0 ? .3-b.slammed : s.age);
    const k = ease((s.age-.58)/.21);
    for (const key of keys) q[key] = mix(q[key],base[key],k);
  } else if (push) {
    const k = ease(1-s.t/.2);
    f.J.tailA.rotation.x = mix(f.J.tailA.rotation.x,.18,k);
    launch(s,b);
  } else if (last) {
    toss(s,s.interval-s.age,3);
    const k = ease((s.age-.055)/.365);
    for (const key of keys) q[key] = mix(q[key],base[key],k);
  } else if (cut) {
    const k = ease(1-s.age/.27);
    blend(q,start,k);
    if (mode==='kneel') {
      q.swing -= .6*k;
      f.J.guard.rotation.z *= 1-k;
    }
  }
  if (step) stepOut(f,s,b);
  if (warn || casting || stamp || last || shake) ride(s,b);
  if (riding) q.y = mix(q.y,max(-.32,q.y),s.rider*ease((.373-s.t)/.12));
  if (dig || casting) {
    const k = dig ? ease(s.t/.4) : ease(1-since/.6);
    const J = f.J;
    J.tailA.rotation.y *= 1-k;
    J.mane0.rotation.x *= 1-k;
    J.mane1.rotation.x *= 1-k;
    J.mane2.rotation.x *= 1-k;
  }
  apply(f,s);
}
