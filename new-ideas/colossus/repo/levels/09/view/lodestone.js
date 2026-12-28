import {makeField} from './lode-field.js';
import {makeDust} from './lode-dust.js';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {X, S, smooth, lerp, clamp01} from './kit.js';
import {storm} from './areas.js';

const {sin, cos, PI, abs, max, min, floor} = Math;
const sides = [-1,1], R = 3.6, H = 5.6, bow = 5.02;
// Height of the curved top edge of the brow over its axle at a given
// roll. The two halves stay together as they rock across the road.
function crownSupport(roll,shift) {
  const x = abs(sin(roll)), y = cos(roll);
  const u = clamp01(Math.cbrt(2.14*x/(1.84*y)));
  return max(bow+.09,(5.09+shift-.46*u**4)*y+2.14*u*x);
}
const pulse = (t,a,b,c) => smooth(a,b,t)-smooth(b,c,t);
export function makeLodestone(halo) {
  const f = flat(figure('lodestone'), M.lodestone.solid);
  f.field = makeField(f.rig);
  f.dust = makeDust(f.root);
  f.glow = halo('#ff8519',6.9);
  f.root.add(f.glow);
  f.parts = sides.map(s => {
    const k = s<0?'L':'R';
    return {s, arch:f.J['arch'+k], pole:f.J['pole'+k], lid:f.J['lid'+k],
            gear:f.J['gear'+k], gaze:f.J['gaze'+k], eye:f.J['eye'+k]};
  });
  f.wheels = [f.J.wheel0,f.J.wheel1,f.J.wheel2];
  return f;
}
export function poseLodestone(f,b) {
  const t = b.u, part = b.phase;
  // Load up, wrench both doors off their seats, then keep the casting
  // under tension until the pulse lets go.
  const fall = b.mode==='spent' ? t-b.fallAt : 0;
  const sleep = smooth(1.58,2.13,fall);
  const lift = smooth(0,.68,b.open)*(1-smooth(.16,.71,fall));
  const open = smooth(.34,.81,b.open);
  const spring = pulse(b.open,.57,.81,1);
  const strain = lift*(sin(60*t)+.47*sin(97*t));
  const flinch = pulse(.55-b.flash,0,.09,.55);
  const impact = t-(part===1 ? 3.86 : part===2 ? 2.14 : 6.64);
  const thump = pulse(impact,-.025,.105,.32)-.29*pulse(impact,.14,.29,.49)
    +.15*pulse(impact,.31,.48,.68);
  const echo = max(0,impact-.065);
  const rattle = sin(echo*37)*Math.exp(-5.4*echo);
  const windUp = part===1 ? pulse(t,2.4,3.54,4.14) : part===2
    ? pulse(t,4.66,6.03,6.64) : pulse(t,5,6.21,6.91);
  const straight = lift*(1-smooth(.25,.55,fall));
  f.rig.scale.y = 1-.16*sleep-thump*(part===3 ? .13 : .18)+.009*strain;
  f.dust(impact,part===1 ? -6.27 : 0,part===1 ? 5.85 : 8.56);
  let roll = 0, high = H, dx = 0, hx = 0, hy = 4, reach = 0, squeeze = 0;
  storm.tide = smooth(0,1,b.tide);
  storm.bloom = smooth(0,1,b.storm);
  f.root.position.set(X(b.x),0,-.8);
  f.root.rotation.y=-.205+.08*open+.045*sin(t*3)*(1-open)+.009*strain;
  f.flash.w = .14*smooth(.42,.55,b.flash);
  for (const w of f.wheels) w.scale.setScalar(.0001);
  // Tip onto the far toe. The free pole folds up and fans out before
  // the bow swings through. The planted foot stays on the road.
  const walk = min(4,max(0,(t-.22)/.54));
  const beat = walk-floor(walk), step = sin(PI*beat);
  const wind = smooth(2.42,3.35,t)-smooth(3.55,3.86,t);
  const stamp = smooth(3.36,3.85,t)-smooth(3.92,4.46,t);
  if (part===1) {
    roll = .085*sin(walk*PI)-.54*wind+.157*pulse(t,3.69,3.95,4.21)-.069*pulse(t,3.99,4.24,4.61)-.15*flinch;
    dx = R*(1-cos(roll))-H*sin(roll);
    high = H*cos(roll)-R*sin(roll)+.24*step;
    dx -= .68*stamp;
    hy += high-H+.39*wind;
    hx = dx+1.6*sin(roll)-wind;
  }

  // A half somersault. The bow now rolls like the foot of a rocking chair.
  if (part===2) {
    const flip = smooth(.62,2.1,t), jump = sin(PI*clamp01((t-.52)/1.62));
    const rock = .15*pulse(t,0,.49,.87)+.28*pulse(t,1.71,2.14,2.63)
      -.19*pulse(t,2.14,2.53,3.01)+.06*pulse(t,2.61,3.02,3.49) - .68*(smooth(4.74,5.92,t)-smooth(6.02,6.53,t))
      + .93*pulse(t,6.07,6.58,7.53)-.17*pulse(t,6.62,7.57,8.52)-.2*flinch;
    roll = PI*flip+rock;
    dx = -bow*rock*.77;
    high = lerp(H,bow,flip)+jump*3.86-.48*pulse(t,.07,.5,.75);
    high += flip*(crownSupport(rock,.112*rattle-.148*windUp)-bow);
    hx = dx + 1.57*sin(roll);
    hy = high-1.6*cos(roll)-.22*flip;
    squeeze = pulse(t,2.6,3.08,4.26)*.21 - (smooth(3.91,4.42,t)-smooth(6.18,6.65,t))*.075;
    cast(f,b,rock,dx);
  }
  // The split is at the visor seam. Both halves orbit the same shutter.
  const split = smooth(.78,1.66,t);
  const orbit = PI*(1+smooth(1.43,4.52,t));
  const apart = smooth(4.92,6.12,t)-smooth(6.32,6.64,t);
  const clap = smooth(6.27,6.64,t)-smooth(6.92,7.99,t);
  if (part===3) {
    const hop = pulse(t,.05,.79,1.44);
    high = bow + .135*(1-split) + 1.65*split + 1.2*hop + 1.65*sin(orbit)**2 - 1.41*clap;
    hx = sin((t-1.6)*4.3)*3.2*pulse(t,1.5,2.95,5.08);
    hy = lerp(6.4,5.4,split)+hop+4*pulse(t,5.32,6.58,7.96)+.45*sin(5*t)*pulse(t,1,3,5)+3.19*sin(orbit)**2;
    reach = split*(4.15+1.65*sin(orbit)**2+2.42*apart+1.26*clap+flinch);
  }
  // The enclosure swings as one, with a damped lag after each footfall.
  let swing = 0;
  if (part===1) for (let i=1;i<=4;i++) {
    const age=t-.22-.54*i;
    if (age>0) swing += (i%2 ? 1 : -1)*.52*sin(age*7.9)*Math.exp(-age*3.1);
  }
  const lag = max(0,impact-.038);
  swing += .72*sin(lag*10.4)*Math.exp(-lag*2.45);
  hx += swing+.23*rattle;
  hy += .29*rattle;
  for (const o of f.parts) {
    const {arch,pole,s,eye,gaze,gear} = o;
    let x = dx, y = high, z = 0, angle = roll, pivot = s*squeeze, length = 1;
    if (part===1) {
      const kick = s<0 ? stamp : 0;
      const moving = floor(walk)%2 ? 1 : -1;
      // Stance foot travels back at road speed. On the first and last
      // strides one foot only needs to cover half the usual distance.
      if (walk<4) {
        const offset = beat + (floor(walk)%2 ? s : 0)
          - (moving===s ? 2*smooth(0,1,beat) : 0);
        const swing = 1.35*offset-dx+s*R*(1-cos(roll));
        pivot = Math.asin(swing/H)-roll;
      } else {
        pivot = -.56*kick-(s<0 ? .39*wind : 0)+s*(open*.156+spring*.084+flinch*.18);
      }
      const foot = roll+pivot;
      const clear = (s===moving ? 1.76*step : 0)+.36*wind*(s<0);
      length = (high+s*R*sin(roll)-clear-1.42*abs(sin(foot)))/(H*max(.79,cos(foot)));
      length = min(1.09,max(.68,length));
    } else if (part===3) {
      x = s*(cos(orbit)*reach+.26*rattle);
      y += s*2.88*sin(orbit)+.34*sin(t*3+s)*split*(1-clap)*(1-open);
      z = -s*1.64*sin(orbit);
      angle = orbit-s*(.52*split*cos(orbit)**2-.39*apart+1.051*clap-.18*lift-.23*flinch+.086*rattle);
      // Constrain the swept corners and the rounded back to the stage.
      const toe = s*R*sin(angle)-H*cos(angle), edge = 1.52*abs(sin(angle));
      const low = max(bow,-toe+edge), top = 16.4-max(bow,toe+edge);
      y = max(low,min(top,y));
      if (t>4.5) y = lerp(y,low+.02+.135*clap,smooth(4.5,5,t)*(1-open));
      y += 1.62*pulse(t,2.18,2.86,3.98)*(s>0);

    }
    // The attraction survives the last shot. First the worn edges kiss,
    // then both shoulders roll over the toes until the crown mates.
    if (fall>0) {
      const touch = smooth(.23,1.05,fall), join = smooth(1.05,1.87,fall);
      const tilt = 1.08*(1-join), rest = 2*PI-s*tilt;
      const across = H*sin(tilt)-R*cos(tilt)+1.4*cos(tilt);
      angle = lerp(angle,rest,touch);
      x = lerp(x,s*max(3.83*(1-join),across),touch);
      const floorY = H*cos(tilt)+(R+1.32)*sin(tilt)+max(0,.25*sin(tilt)-.17*cos(tilt));
      const actual = abs(angle-2*PI);
      const support = H*cos(actual)+(R+1.32)*sin(actual)+max(0,.25*sin(actual)-.17*cos(actual));
      y = max(support,lerp(y,floorY,touch));
      pivot = 0;
    }
    y += .75*straight+.035*strain;
    x += .04*strain;
    arch.position.set(x,y,z);
    // Expose the capped inner faces of the twins in three-quarter view.
    const twin = part===3 ? split*(1-smooth(.34,1.31,fall))*(1-clap) : 0;
    arch.rotation.order = 'ZYX';
    arch.rotation.z = angle;
    arch.rotation.y = twin*(.16*cos(angle)+s*.23);
    pole.rotation.z = pivot + (part===2 ? s*(open*.156+spring*.084+flinch*.18) : 0);
    pole.rotation.z += s*(.08*rattle+.006*strain);
    pole.rotation.order = 'ZXY';
    pole.rotation.x = part===1 && s<0 ? -.62*wind : 0;
    pole.scale.y = length;
    // Tilt the bearing in the cuff's local frame before counter-rotating
    // the pinion. Its outer race must clear the iron lip at full lift.
    gear.position.z = 1.57+.87*abs(pole.rotation.x);
    gear.rotation.set(.82*pole.rotation.x,0,pole.rotation.z,'ZXY');
    gear.rotateZ(-2.78*pole.rotation.z-.28*angle);
    // Aim in the frame of the face, so the two eyes keep tracking
    // independently after the split and throughout the somersault.
    const tx = (p.x-b.x)*S-x, ty = (312-p.y)*S+1-y;
    const ax = tx*cos(angle)+ty*sin(angle)-s*.88;
    const ay = ty*cos(angle)-tx*sin(angle)-3.306;
    const distance = max(1,Math.hypot(ax,ay));
    const blink = (1-.575*windUp)*(1-.7*flinch)*(1-sleep);
    gaze.position.x = s*.88+.273*ax/distance;
    gaze.position.y = 3.306+.119*ay/distance+.064*lift;
    gaze.rotation.z = s*(.098+.065*windUp-.054*lift);
    gaze.scale.y = max(.001,blink*(1+.94*lift));
    gaze.scale.x = 1-.08*lift-.999*sleep;
    eye.position.y = 3.54 + .31*lift-.148*windUp-.13*flinch+.112*rattle-.56*sleep;
    eye.rotation.z = s*(.045*windUp-.013*lift+.025*rattle);
    eye.position.x = s*.75;
  }
  // Release the two iron doors. Turn them edge-on as they dock.
  hx += .28*flinch;
  hy += .57*flinch+.13*sin(t*3.1)*(1-open)+2.1*pulse(fall,0,.32,1);
  for (const {s,lid} of f.parts) {
    const dock = part===3 ? 4.65 : 2.99;
    const fold = smooth(.15,.64,fall);
    lid.position.set(hx+s*(dock*open+.5*spring+.06*strain),hy+.18*rattle,
                     open*1.52-fold*2.9);
    lid.rotation.y = -s*open*.99;
    lid.rotation.z = s*(.12*open+.21*spring+.03*strain)+swing*.21+.146*rattle;
    lid.scale.setScalar((1-.22*open)*(1-.999*fold));
  }
  f.field(f.parts,hx,hy,t,open);
  const size = (.68+.32*open+.11*spring+.018*sin(t*5)-.16*flinch)*(1+.29*pulse(fall,0,.22,.52)-.999*smooth(.28,.65,fall));
  f.J.gem.position.set(hx,hy,open*.92);
  f.J.gem.rotation.set(.13*sin(t*1.32),.58*sin(t*1.7),.12*sin(t*2.1)+swing*.34);
  f.J.gem.scale.setScalar(size);
  f.glow.position.set(hx,hy*f.rig.scale.y,2.2);
  f.glow.material.opacity = open*(.18+.04*sin(t*5)+flinch)*(1-smooth(.36,.86,fall));
  f.glow.scale.setScalar(7.5+5*flinch);
}

// Two smaller wheels lock onto the hub. All three follow the same
// ballistic path after release, and roll away beyond the marked place.
function cast(f,b,rock,dx) {
  const t = b.u;
  if (t<2.8 || t>8.34) return;
  const catchUp = smooth(2.8,3.98,t), lock = smooth(3.76,4.46,t);
  const fly = clamp01((t-6.38)/.58), after = max(0,t-6.96);
  const aim = (b.target-b.x)*S;
  const hand = t<=6.38 ? rock : .617, radius = 4.35;
  const x = lerp((t<=6.38?dx:-bow*hand*.77)-radius*sin(hand),aim,fly)-after*13;
  const y = lerp(bow+radius*cos(hand),1.92,fly)+5*fly*(1-fly)+1.4*abs(sin(after*6))*max(0,1-after);
  for (let i=0;i<3;i++) {
    const w = f.wheels[i], s = i===0 ? 0 : i===1 ? -1 : 1;
    w.position.set(x+s*(13*(1-catchUp)+2.5*(1-lock)),y+(1-catchUp)*(s? -5:7),2.16+s*lock*.87);
    w.rotation.z = t*2.7 + s*(1-lock)*t*2 + 3.8*fly + 4*after;
    w.rotation.y = (1-lock)*s*.36;
    w.scale.setScalar(max(.001,smooth(2.8,3.22,t)-smooth(7.87,8.34,t)));
  }
}
