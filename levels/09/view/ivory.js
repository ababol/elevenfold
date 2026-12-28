// One rigid skin. All poses use the same local axes. The palm faces +Z,
// the four fingers rise along Y and d4 is the opposing thumb.
import * as T from 'three';
import {figure} from './models.js';
import {wakeOf} from './eye.js';
import {flat} from './flat.js';
import {S, X, Y, smooth, lerp, clamp01} from './kit.js';
const {sin,cos,PI,max,min} = Math;
const front = new T.Vector2(1,0);
const stepOffset = [2.3,5.25,.25,3.54];
const spread = [-.525,-.19,.095,.395,1.08];
const reach = [1.52,1.71,1.84,1.66,1.98];

// Painted reflection bands follow the convex plates. The existing Works
// alloy surface adds the moving highlights. Skip uploads while the finish is steady.
function quicksilver(f) {
  const {color,position,normal,_kj:k} = f.mesh.geometry.attributes;
  const clay = color.array.slice(), silver = clay.slice(), rest = position.array.slice(), blade = rest.slice();
  const palette = ['#594392','#a993e0','#effdff','#8194be','#3f527b','#71dccd','#eeffff','#828fda','#493d71'].map(c=>new T.Color(c));
  const metal = new Float32Array(color.count), lamp = new Float32Array(color.count);
  const nail = new Int8Array(color.count).fill(-1);
  const band = new Float32Array(color.count), kind = new Uint8Array(color.count);
  for (let i=0;i<color.count;i++) {
    const j = f.joints[k.getY(i)], id = j.name, x = position.getX(i), y = position.getY(i);
    const z=position.getZ(i), digit=id[0]==='d', petal=id.startsWith('petal');
    const material=kind[i]=k.getX(i);
    if (/^d[0-4]2$/.test(id)) {
      nail[i]=4-id[1];
      const u = clamp01((y-j.world[1])/reach[+id[1]]);
      blade[3*i] = j.world[0]+(x-j.world[0])*(1-u*u*.94);
      blade[3*i+1] += 1.22*u;
      blade[3*i+2] *= 1-.86*u;
    }
    band[i]=.64*clamp01((y+3)/12);
    if (material===0) {
      if (petal) lamp[i]=.53*(1-smooth(.05,1.36,y));
      if (digit) lamp[i]=smooth(-.2,.51,z)*(1-smooth(2,5.44,Math.hypot(x,y)))*.41;
    }
    // The last glove drains into the knuckles, gold fillets and outside edges.
    const nx=normal.getX(i), ny=normal.getY(i);
    if (digit && material!==0) metal[i]=1;
    else if (digit || id==='palm' && !material) metal[i]=smooth(.34,.80,Math.abs(nx))*.98;
    if (petal && material===23) metal[i]=1;
    const h = clamp01(.49 + .35*nx+.33*ny+.11*sin(x*2+y*1.5));
    const a = min(7,Math.floor(h*8));
    for (let c=0;c<3;c++) {
      const key = 'rgb'[c];
      silver[3*i+c] = lerp(palette[a][key],palette[a+1][key],h*8-a)*1.24;
    }
  }
  let last=-1, lastVein=-1, lastLight=-1, lastKey=-1;
  return (amount,vein,light,note=-1) => {
    if (amount===last && vein===lastVein && light===lastLight && note===lastKey) return;
    const reshape=last!==amount;
    last = amount; lastVein=vein; lastLight=light; lastKey=note;
    for (let i=0;i<color.count;i++) {
      const q = smooth(band[i],band[i]+.36,amount), m=max(kind[i]===0?q:0,vein*metal[i]);
      const heat=light*lamp[i];
      for (let c=3*i;c<3*i+3;c++) {
        const base=lerp(clay[c],silver[c],m);
        color.array[c]=lerp(base,c%3===0?1.34:c%3===1?.44:.023,heat);
        if(reshape) position.array[c]=lerp(rest[c],blade[c],q);
      }
      k.setX(i,m>.6?23:kind[i]);
      // Keep the enamel dark around the luminous inlay, even in the aurora.
      if(note>=0 && nail[i]===note) {
        if(kind[i]) {
          k.setX(i,13);
          color.setXYZ(i,.045,1.12,.92);
        } else {
          k.setX(i,0);
          const edge=.38+.62*Math.abs(normal.getX(i));
          color.setXYZ(i,.013*edge,.44*edge,.52*edge);
        }
      }
    }
    if(reshape) position.needsUpdate=true;
    color.needsUpdate=k.needsUpdate=true;
  };
}

function shutter(f,k,pulse,t) {
  for(let i=0;i<6;i++) {
    const a=i*PI/3, p=f.J['petal'+i], q=smooth(0,1.0,k+(i%2?.052:0)*sin(PI*k));
    const r=lerp(1.53,1.87,q);
    p.position.set(-sin(a)*r,cos(a)*r,1.63+.05*(i%2));
    p.rotation.set(lerp(2.40+(i%2)*.13,.29+.13*(i%2),q),.12*(1-q),a+.24*(1-q),'ZXY');
  }
  f.J.heart.scale.setScalar(max(.001,smooth(.13,.74,k)*(1+.018*sin(5*t)-.15*pulse)));
  f.glow.visible=k>.12;
  f.glow.material.opacity=k*(.056+.012*sin(5*t)+pulse*.32);
}

const up=new T.Vector3(0,1,0), v=new T.Vector3(), w=new T.Vector3();
const euler=new T.Euler(), turn=new T.Quaternion();
const point=()=>new T.Vector3();
const remembered=j=>({j,q:new T.Quaternion(),s:point()});
function save(a) { a.q.copy(a.j.quaternion); a.s.copy(a.j.scale); }
function blend(a,k) {
  if(k>=1) return;
  a.j.quaternion.slerp(a.q,1-k);
  a.j.scale.lerp(a.s,1-k);
}

// Keep the bind matrices. Independent segment transforms let a digit stretch
// between two pins without passing a nonuniform scale down to the next hinge.
export function hand(halo, canal) {
  const f=flat(figure('ivory'));
  f.canal=canal;
  f.glow=halo('#ffa21c',6.1);
  f.J.palm.add(f.glow);
  f.glow.position.z=2.8;
  f.note=halo('#50ffea',5.4);
  f.root.add(f.note);
  f.coat=quicksilver(f);
  f.palm=remembered(f.J.palm);
  f.origin=point(); f.pivot=point();
  f.slide={from:0,launch:0,age:0,land:0,drive:0,gather:0};
  f.digits=reach.map((r,i)=>{
    const parts=[0,1,2].map(n=>remembered(f.J['d'+i+n]));
    const length=[parts[1].j.position.y,parts[2].j.position.y,r];
    for(const a of parts) f.rig.add(a.j);
    return {i,parts,length,seat:f.J['seat'+i],pins:[point(),point(),point(),point()],
      knuckle:point(),hinge:point(),tip:point(),start:point(),axis:point(),mode:'',socket:0,depart:0};
  });
  return f;
}

// In the hand's moving frame. From either end, set the three joints
// consecutively so the pieces stay connected even halfway through a turn.
function link(d,reverse) {
  const {parts,length,pins}=d;
  for(let n=0;n<3;n++) {
    const i=reverse?2-n:n, j=parts[i].j;
    v.copy(up).applyQuaternion(j.quaternion).multiplyScalar(j.scale.y*length[i]);
    if(reverse) pins[i].subVectors(pins[i+1],v);
    else pins[i+1].addVectors(pins[i],v);
    j.position.copy(pins[i]);
  }
}
function curl(d,palm,splay,base,mid,end,roll=0) {
  const [a,b,c]=d.parts;
  a.j.quaternion.copy(palm.quaternion).multiply(turn.setFromEuler(euler.set(base,roll,splay,'ZXY')));
  b.j.quaternion.copy(a.j.quaternion).multiply(turn.setFromEuler(euler.set(mid,0,0)));
  c.j.quaternion.copy(b.j.quaternion).multiply(turn.setFromEuler(euler.set(end,0,0)));
}
function span(d,back) {
  for(let i=0;i<3;i++) {
    const j=d.parts[i].j;
    v.subVectors(d.pins[i+1],d.pins[i]);
    j.scale.y=max(.02,v.length()/d.length[i]);
    j.rotation.set(Math.atan2(v.z,Math.hypot(v.x,v.y)),back?PI:0,Math.atan2(-v.x,v.y),'ZXY');
  }
}
function fan(d,palm,k,fold) {
  const thumb=d.i===4;
  curl(d,palm,lerp(spread[d.i],thumb?.14:0,fold),
    lerp(k,thumb?1.1:1.39,fold),lerp(k,thumb?1.38:1.61,fold),
    lerp(.22,thumb?.51:1.12,fold),thumb?1.62*fold:0);
}
// The clock in play runs across tunes. Keep the takeoff mark through
// the first beat, even when the tune changes on the last moving frame.
function slide(s,b) {
  const Tm=TUNE.boss, chord=b.mode==='chord';
  if(!chord && !b.rest && (!b.line || b.beat>.38)) {
    s.from=b.x;
    return null;
  }
  if(chord && (!b.rest || b.t>.32)) return null;
  if(!chord && b.rest) {
    s.launch=b.t-b.rest+Tm.lift;
    if(b.rest<Tm.lift) s.from=b.x;
  }
  const age=s.age=chord ? b.rest-Tm.lift+b.t : b.t-s.launch;
  const distance=b.x-s.from;
  const aim=!chord && b.rest ? inHand(p.x)-s.from : distance;
  s.drive=max(-1,min(1,aim/128));
  s.land=age-Math.abs(distance)/Tm.leap;
  s.gather=smooth(-.098,.055,age);
  return s;
}
// Looking at the back of the hand, the thumb is on the leftmost key.
// Build each arch from the socket and the tip so wrist motion never lifts a pressed key.
function plant(d,b,y,piano,move) {
  const {i,pins:[a,m,h,z]}=d, n=4-i, t=b.t;
  if(!piano) {
    const phase=b.step*.097+now*2.15+stepOffset[i], lift=max(0,sin(phase));
    z.set(3.48-i*2.4-b.side*.68*cos(phase),.05-y+1.65*lift*lift,2.3+(i%2)*.43);
    m.copy(a).lerp(z,.4); m.z+=1.04; m.y+=.6+.4*lift;
    h.copy(z); h.y+=1.57; h.z+=.49;
  } else {
    const chord=b.mode==='chord'||b.mode==='stuck', rest=chord && n===b.hole;
    const idle=3.09+.37*sin(b.step*.023+1.3*i+t*3);
    let height=idle, lift=0, previous=0;
    for(const k of keys) if(k.n===n) {
      const raised=smooth(0,k.all*.56,k.all-k.t);
      const down=smooth(0,1,1-k.t/(k.last?.235:.185));
      const release=k.last?0:smooth(.085,!chord && b.rest ? TUNE.boss.lift-.02 : TUNE.boss.keyUp,k.struck);
      // HER can repeat a key while its first warning is still active.
      // Finish the first strike, then rebound into the second wind-up.
      const rebound=previous?smooth(.085,.225,previous):1;
      lift=raised*(1-down)*rebound;
      height=lerp(height,lerp(idle+lift*(k.last?1.35:3.85),0,down*(1-release)),rebound);
      if(!k.struck) break;
      previous=k.struck;
    }
    if(b.mode==='stuck' && !rest) height=0;

    z.set((n-2)*HAND.key*S,height-y,3.15);
    m.copy(a).lerp(z,.47); m.x+=(n-2)*.35; m.y+=1.47; m.z+=1.92;
    h.copy(z); h.y+=2.72-1.62*lift; h.z+=.57+1.28*lift; h.x+=(n-2)*.18;
    // The wrist drops around the spare nail. Keep it facing the camera
    // and fixed in world space above the archer.
    const tuck=chord ? .23*lift : lift;
    if(chord) m.x=lerp(m.x,z.x,b.mode==='stuck'?1:smooth(0,.42,t));
    if(rest) {
      const lane=z.x, u=b.mode==='stuck'?1:smooth(0,.32,t);
      m.lerp(v.set(lane,5.84-y,5.58),u);
      if(i===4) for(const {j} of d.parts) j.scale.x*=1-.14*u;
      h.lerp(v.set(lane,5.28-y,3.98),u);
      z.lerp(v.set(lane,3.28-y,3.15),u);
    } else if(tuck>0) {
      const row=-2.95, lane=(n-2)*HAND.key*S;
      m.lerp(v.set(lerp(a.x,lane,.8),row,5.55),tuck);
      h.lerp(v.set(lane,row-1.2,3.76),tuck);
      z.lerp(v.set(lane*.94,row-1.65,1.42),tuck);
    }
    if(move) {
      const {age,land,drive,gather}=move, strength=Math.abs(drive);
      const lag=(2+(i-2)*drive)*.027;
      const swing=smooth(lag-.03,lag+.105,land);
      const settle=1-smooth(lag+.105,lag+(chord?.205:.255),land);
      // The leading finger curls first. Let the nails fall behind the
      // knuckles, then swing through their lanes as the wrist brakes.
      const air=chord ? 0 : gather*(1-swing);
      const wave=sin(15*(age-lag*2.35));
      const trail=drive*air*smooth(-.04,.12,age);
      const past=drive*swing*settle*(chord?2.45:1.28);
      const gatherX=(2-n)*.43*strength*air;
      const high=air*(.31+strength*(1.47+1.31*wave));
      z.x+=gatherX-1.82*trail+past; z.y+=high;
      if(!chord && age>=0 && b.rest) z.y=max(z.y,2.85-y);
      h.x+=gatherX*.78-.94*trail+.66*past; h.y+=high*.74;
      h.x=max(z.x-.56,min(z.x+.56,h.x));
      m.x+=gatherX*.4+.29*past; m.y+=high*.47;
      h.z+=strength*air*.72; m.z+=strength*air*.55;
    }
    // Keep a downward tangent when the wrist rolls through a raised
    // knuckle. A span aimed directly at the camera loses its roll axis.
    if(b.mode==='play') m.y=min(m.y,a.y-.64);
  }
  span(d,true);
}
function hang(d,b,y,z) {
  const {i,pins:[a,m,h,end]}=d;
  const sway=sin(43*b.t+i)*.075;
  end.set((2-i)*.94,craneHeight(b.jam)-1.04-y,-4.25-z);
  m.copy(a).lerp(end,.41); h.copy(a).lerp(end,.72);
  m.x+=(1.5-i)*.76+sway; h.x+=(1.5-i)*.41-sway;
  m.z+=.57; h.z+=.45;
  if(i===4) { m.x-=1.28; h.x-=1.07; m.z-=1.8; m.y+=1.15; }
  // Peel from the actual planted pose. The struck nail leads with a
  // hooked knuckle, then the pull travels outwards along the keyboard.
  if(b.phase===3 && b.rung>=0 && b.t<.68) {
    const distance=Math.abs(4-i-b.rung), delay=distance?.037+.028*distance:0;
    const u=smooth(delay,distance?.305+.037*distance:.263,b.t);
    const pull=X(b.at-b.x);
    if(b.rung===0 && i===4) for(const part of d.parts) part.j.scale.x*=.86+.14*u;
    end.x+=pull; m.x+=.41*pull; h.x+=.72*pull;
    w.set(X(b.x),y,z);
    end.lerp(v.copy(d.start).sub(w),1-u);
    m.lerp(v.copy(d.knuckle).sub(w),1-u);
    h.lerp(v.copy(d.hinge).sub(w),1-u);
    const bend=sin(PI*smooth(delay,.48,b.t));
    m.z+=3.2*bend; h.z+=1.85*bend;
    h.y+=1.45*bend;
    // Carry the roll through vertical, then settle into the hanging pose.
    if(b.t<.48) {
      for(let n=0;n<3;n++) {
        const part=d.parts[n], j=part.j;
        v.copy(up).applyQuaternion(part.q);
        w.subVectors(d.pins[n+1],d.pins[n]);
        j.scale.y=max(.02,w.length()/d.length[n]);
        j.quaternion.copy(part.q).premultiply(turn.setFromUnitVectors(v,w.normalize()));
        part.q.copy(j.quaternion);
      }
    } else {
      span(d,false);
      const settle=smooth(.48,.68,b.t);
      for(const part of d.parts) {
        const q=part.j.quaternion;
        w.copy(up).applyQuaternion(q);
        q.slerp(part.q,1-settle);
        v.copy(up).applyQuaternion(q);
        q.premultiply(turn.setFromUnitVectors(v,w));
      }
    }
    return;
  }
  span(d,false);
}
// A short tangent out of the socket, then a cubic down to the road.
// The final control point is directly over the mark. The tail follows
// the same turn slightly later than the point, like a flexing spring.
const nose=point(), bow=point(), above=point(), mark=point();
function along(d,k,tip) {
  const u=clamp01((k-.13)/.87), r=1-u;
  if(tip) {
    if(k<.13) tip.copy(d.start).addScaledVector(d.axis,1.35*k/.13);
    else tip.copy(nose).multiplyScalar(r*r*r).addScaledVector(bow,3*r*r*u)
      .addScaledVector(above,3*r*u*u).addScaledVector(mark,u*u*u);
  }
  return v.subVectors(bow,nose).multiplyScalar(r*r)
    .addScaledVector(w.subVectors(above,bow),2*r*u)
    .addScaledVector(w.subVectors(mark,above),u*u).normalize();
}
function dart(d,f,b,origin) {
  const {i,parts,pins}=d, t=f.t, tip=pins[3];
  if(f.mode==='fly') {
    nose.copy(d.start).addScaledVector(d.axis,1.35);
    bow.copy(nose).addScaledVector(d.axis,3);
    mark.set(X(f.to),0,-.25);
    above.copy(mark); above.y=min(3.35,max(1.3,nose.y*.45));
    for(let n=0;n<3;n++) {
      const j=parts[n].j;
      along(d,f.k-.07*(2-n)*sin(PI*f.k),n===2?tip:null);
      j.rotation.set(Math.asin(v.z),0,Math.atan2(-v.x,v.y),'ZXY');
      j.scale.y=1-.13*smooth(.06,.32,f.k);
    }
    tip.sub(origin);
    return;
  }
  tip.set(X(f.to),0,-.25).sub(origin);
  let lean=0;
  for(const other of b.fingers) if(other!==f && other.mode==='stuck') {
    const gap=f.to-other.to;
    lean-=Math.sign(gap || i-other.n)*.16*(1-smooth(0,37,Math.abs(gap)))
      *smooth(0,.22,min(t,other.t));
  }
  const shake=.21*sin(t*39)*Math.exp(-5*t)+.035*sin(t*14+i)*smooth(0,.18,t);
  for(let n=0;n<3;n++) {
    const j=parts[n].j;
    j.rotation.set(.05*sin(t*10+i+n)*smooth(0,.1,t),0,PI+lean+shake*(1+.42*n),'ZXY');
    j.scale.y=.87;
  }
}

// Rank the frozen catch positions, never the moving tips. The rules send
// those to numbered slots which can be in the opposite order to the road.
function laneOf(f,b) {
  let lane=-2;
  for(const other of b.fingers) {
    const dx=other.from[0]-f.from[0];
    if(dx<0 || (dx===0 && other.n<f.n)) lane++;
  }
  return lane;
}
const widths=[.78,.68,.66,.67,.53];
function hoist(d,f,b,origin) {
  const {parts,length,i}=d, t=f.t, k=f.k, lane=laneOf(f,b);
  // Tip the points away from the camera, in a ripple. All lanes travel
  // sideways on the same clock, even for a catch across the whole arena.
  const wave=.038*min(1,Math.abs(f.from[0]-b.jam.x)/130);
  const airborne=f.from[1]<GROUND_Y;
  const flip=airborne ? 1 : smooth(.105+wave,.425+wave,t);
  const angle=(lane*.091+.064*sin(7*t)*Math.exp(-.32*t))*smooth(.55,1,flip);
  const total=length[0]+length[1]+length[2];
  const scale=lerp(.87,4.07/total,smooth(.01,.32,t));
  const width=widths[i], tip=d.pins[3], top=craneHeight(b.jam)-1.04;
  // Pivot about the centre. Foreshorten in depth during the turn so
  // even a distant heel cannot sweep sideways across the next lane.
  const vertical=-cos(PI*flip), back=.56*sin(PI*flip);
  const pitch=Math.atan2(-back,-vertical);
  const gather=smooth(.10,.51,t);
  tip.copy(d.start).lerp(mark.set(X(b.jam.x)+lane*1.21,top,-4.25),k);
  tip.x+=lane*.88*sin(PI*gather)**2;
  if(airborne) {
    // Peel off the remaining fingers and join the same lanes directly.
    // A dart already in flight starts exactly where it was drawn.
    const join=smooth(0,.27,t)*(1-k);
    tip.x+=join*(X(f.from[0])-d.start.x);
    tip.y+=join*(top-d.start.y)*.64;
  } else {
    tip.y+=.5*scale*total*(1+vertical-2*k);
    tip.z=lerp(-.25,-4.25,smooth(.38,.57,t));
  }
  tip.sub(origin);
  const stretch=scale*Math.hypot(vertical,back);
  turn.setFromEuler(euler.set(pitch,PI*flip,PI+angle,'ZXY'));
  for(const a of parts) {
    a.j.quaternion.copy(turn);
    a.j.scale.set(width,stretch,width);
  }
}
export function poseHand(f,b) {
  const {mode,phase,t,big}=b, Tm=TUNE.boss, palm=f.J.palm;
  // A catch can interrupt any part of a throw. Remember the actual last
  // transforms once per transition. Repeated frames do not advance a blend.
  const fresh=f.boss!==b;
  if(fresh || f.mode!==mode) {
    f.boss=b; f.mode=mode; f.first=fresh;
    save(f.palm); f.origin.copy(f.root.position); f.pivot.copy(palm.position);
    f.side=b.side;
    f.dx=fresh?0:f.origin.x-X(b.was);
    f.dy=fresh?0:f.origin.y-b.from*S;
    for(const d of f.digits) {
      for(const a of d.parts) save(a);
      d.start.copy(d.tip); d.turned=false;
      if(phase===3 && mode==='held') {
        d.knuckle.addVectors(d.pins[1],f.origin); d.hinge.addVectors(d.pins[2],f.origin);
      }
    }
  }
  const piano=phase===3, held=mode==='held', stuck=mode==='stuck', bye=mode==='fallen';
  const move=piano && (mode==='play'||mode==='chord') ? slide(f.slide,b) : null;
  const hit=sin(PI*b.flash/.48)*Math.exp((b.flash-.48)*3);
  const stomp=b.slammed?sin(b.slammed*35)*b.slammed:0;
  let y=b.hover*S,z=-2.25,x=X(b.x),pitch=-.13,yaw=-.14,roll=.1;
  let time=.28,fold=0,size=1+.69*big,open=b.bloom;
  let wristX=0,wristY=0;
  if(bye) {
    time=.52;
    const rest=smooth(1.34,2.52,t), wave=smooth(.08,.47,t)*(1-smooth(1.04,1.72,t));
    // Keep the closed hand solid. It folds into a small bud that floats
    // through the gate, with no screen-door fade or orphaned outline.
    const bud=smooth(3.03,4.18,t), enter=smooth(3.39,4.56,t);
    size=lerp(1.4,.78,smooth(.05,.81,t))*(1-.82*bud)*(1-.999*smooth(4.14,4.56,t));
    x+=5.76*smooth(.28,2.32,t); y+=1.55*sin(PI*smooth(0,2.48,t))-.94*rest;
    x=lerp(x,X(gate.x),enter);
    y=lerp(y,2.52,bud)+.53*sin(PI*enter);
    z-=4.6*enter;
    roll=.48*sin(8*t)*wave+1.57*rest; pitch=-.16-1.11*rest;
    fold=.68*smooth(1.9,3.15,t)+.26*bud; open=1-smooth(2.07,3.49,t);
  } else if(held) {
    time=.47;
    size=1+.4*big; z=-2.18*size;
    yaw=.09*sin(t*7)*Math.exp(-t); pitch=-.06;
    roll=.11*sin(t*6)*Math.exp(-t*.6)-.28*hit;
    open=smooth(.39,HAND.bare,t);
  } else if(mode==='roam'||mode==='roar') {
    const wake=wakeOf(b);
    fold=.92-.22*wake.jolt;
    if(mode==='roar') fold*=1-smooth(.06,.68,t);
    pitch=-.24-.24*wake.jolt; roll=.15+.17*wake.jolt;
  } else if(mode==='drink') {
    // The rule switches glide origins underwater at 1.5. Carry the
    // submerged height across that switch and meet it again on surfacing.
    if(t>=1.5) y-=(b.from+(HAND.driftY-b.from)*.5+20)*S*(1-smooth(1.5,2.24,t));
    const dip=smooth(0,1.16,t)-smooth(1.87,3.18,t);
    z+=6.98*dip; roll=.33+1.27*dip; pitch+=.39*dip;
    f.behind.value.lerp(front,smooth(.12,.72,t)*(1-smooth(2.46,3.12,t)));
    if(t>1 && t<2.35 && (!f.ripple || t<f.ripple || t-f.ripple>.1)) {
      f.canal.ripple(x+3*cos(t*16),5.5,.84); f.ripple=t;
    }
  } else if(mode==='rise') {
    time=.74; roll=-.46+.46*smooth(0,1.8,t);
    pitch=lerp(-.18,2.25,smooth(.93,2.46,t));
    z-=.9*smooth(.85,2.38,t);
  } else if(phase===1) {
    if(mode==='raise'||mode==='slam'||stuck) {
      time=mode==='raise'?(b.quick?.16:Tm.raise*.6):.09;
      fold=1; pitch=-.28; yaw=-.49; roll=PI;
      if(mode==='raise' && b.quick) {
        const wind=sin(PI*smooth(0,Tm.raise2,t));
        roll-=.29*wind; pitch-=.18*wind;
      }
      if(stuck) {
        const tug=max(0,sin(5*t-1))**4;
        pitch-=.19*tug; roll+=.18*tug+.12*stomp; yaw+=.23*tug;
      }
    } else {
      time=mode==='free'?.68:.31;
      pitch=2.1+.043*sin(now*5); yaw=-.21; roll=.068*sin(b.step*.16+now*3);
    }
  } else if(phase===2) {
    const bare=mode==='bare', aim=mode==='aim'||mode==='throw';
    time=bare?.49:mode==='throw'?.095:aim?Tm.aim*.67:.53;
    const snap=mode==='throw'?Math.exp(-10*max(0,t-(b.thrown-1)*Tm.every)):0;
    const cock=mode==='aim'?sin(PI*smooth(.05,Tm.aim,t)):0;
    roll=bare?.43:aim?-f.side*(1.53-.48*cock-.12*snap):-f.side*.53;
    if(bare) {
      const shy=smooth(0,.49,t);
      y+=3.8*shy; x-=f.side*1.52*shy;
      z-=1.1*shy;
    }
    yaw=bare?2.63:-.19;
    pitch=aim?.06+.34*cock:-.15;
  } else {
    time=mode==='free'?.71:.3;
    pitch=2.25; yaw=.025; roll=.03*sin(t*4); z=-3.15;
    // Roll the wrist towards the next melody note. The endpoints stay pinned.
    if(mode==='play') {
      let weight=0;
      for(const key of keys) weight+=(2-key.n)*sin(PI*key.t/key.all);
      roll+=.082*weight;
      pitch-=.063*cos(PI*2*t/Tm.beat);
    }
    if(mode==='chord'||stuck) pitch-=.26*(stuck?1:smooth(0,.64,t));
    if(move) {
      const {age,land,drive}=move;
      const lift=smooth(-Tm.lift,-.005,age)*(1-smooth(0,.18,land));
      const lead=smooth(-.09,.12,age)*(1-smooth(.015,.19,land));
      const wind=sin(PI*smooth(-Tm.lift,.025,age));
      const check=sin(PI*smooth(.04,.31,land));
      const strength=Math.abs(drive);
      roll+=drive*(-.17*wind+.28*lead-.12*check);
      yaw+=drive*(-.09*lead+.08*wind);
      pitch-=lift*(.04+.095*strength);
      wristX=drive*(.84*lead-.55*wind);
      wristY=(.32+.92*strength)*lift-.28*strength*check;
    }
  }
  const k=f.first?1:smooth(0,time,t);
  if(!f.first) z=lerp(f.origin.z,z,k);
  if(held || mode==='free') { x+=f.dx*(1-k); y+=f.dy*(1-k); }
  f.root.position.set(x,y,z);
  palm.rotation.set(pitch-.28*hit,yaw+.14*hit,roll,'YXZ');
  palm.scale.setScalar(size);
  blend(f.palm,k);
  size=palm.scale.x;
  f.J.cuff.rotation.z=.29*stomp+.07*sin(t*6)*big;
  f.J.cuff.position.y=-2.86+.25*stomp;
  // Pivot recoil about the face of the gem.
  palm.position.set(0,0,0);
  if(held) {
    const lock=smooth(.34,.58,t);
    palm.position.set(0,0,-2.16*size).applyQuaternion(palm.quaternion);
    palm.position.z-=z;
    palm.position.multiplyScalar(lock);
  }
  if(piano && (mode==='chord'||stuck)) {
    // Drop around the centre of the hidden heart, leaving the sockets
    // above the playable lanes.
    palm.position.y=2.16*size*sin(pitch)*(stuck?1:smooth(0,.6,t));
  }
  if(move) { palm.position.x=wristX; palm.position.y+=wristY; }
  if(!f.first) palm.position.lerp(f.pivot,1-k);
  f.root.visible=!bye || t<HAND.fall-.08;
  f.flash.w=.34*hit;

  const note=piano && (mode==='chord'||stuck) ? b.hole : -1;
  const spark=piano && held && b.rung>=0 && t<.24;
  f.note.visible=note>=0 || spark;
  f.coat(b.tide,b.storm,open,note);
  shutter(f,open,hit,t);
  // Assemble attached chains out from the palm. Loose chains run backwards
  // from the rule's moving tip. Stagger the last part of the trip home.
  for(const d of f.digits) {
    const {parts,i,seat,pins}=d, finger=b.fingers[i];
    const flying=(phase===2 && mode!=='drink'||mode==='rise') && finger.mode!=='on';
    const home=flying && finger.mode==='home';
    if(finger.mode==='fly' && d.mode!=='fly') {
      d.axis.copy(up).applyQuaternion(parts[2].j.quaternion);
    }
    if(finger.mode!==d.mode) {
      if(flying) {
        for(const a of parts) save(a);
        d.start.copy(d.tip);
      }
      d.depart=d.socket; d.mode=finger.mode;
    }
    const away=d.socket=flying?(home?1-finger.k:lerp(d.depart,1,smooth(0,.2,finger.t))):0;
    seat.rotation.set(away*1.28,0,i===4?1.38:0,'ZXY');
    seat.position.z=(i===4?.47:0)+away*.71;
    pins[0].copy(seat.position).multiplyScalar(size).applyQuaternion(palm.quaternion).add(palm.position);
    for(const a of parts) a.j.scale.setScalar(size);
    d.length[2]=reach[i]+1.22*smooth(.42,1,b.tide);
    let mix=k;
    if(flying && !home) {
      if(finger.mode==='caught') {
        hoist(d,finger,b,f.root.position);
        mix=smooth(0,finger.from[1]<GROUND_Y?.32:.075,finger.t);
      } else {
        dart(d,finger,b,f.root.position);
        mix=finger.mode==='stuck'?1:smooth(0,.075,finger.t);
      }
    } else if(held) {
      hang(d,b,y,z);
      const order=i===2?2.85:i;
      mix=f.first || piano?1:smooth(.022*order,.46+.045*order,t);
    } else if(phase===2 && (mode==='aim'||mode==='throw')) {
      const until=mode==='aim'?Tm.aim-t:Tm.every*b.thrown-t;
      const twitch=ORDER[b.thrown]===i?sin(PI*smooth(0,.235,until)):0;
      // As the ring finger leaves, keep the last pair pointing together.
      const pair=i===0 && mode==='throw' ? .19*smooth(Tm.every*.75,Tm.every*1.25,t) : 0;
      const splay=spread[i]*.88-f.side*.045+pair;
      const brace=ORDER[b.thrown]===i?smooth(.33,.07,until):0;
      if(i===4) curl(d,palm,splay,.45,.75,.49+.34*twitch,-.38);
      else curl(d,palm,splay+f.side*.14*twitch,.12-twitch*.21,.045,.02);
      // The thumb must swing out too. Cock the next dart on a straight
      // axis before release so it cannot start by cutting across the flower.
      if(brace) {
        const a=-f.side*(1.53+.085*(2-i));
        turn.setFromEuler(euler.set(.055,0,a,'ZXY'));
        for(const part of parts) {
          part.j.quaternion.slerp(turn,brace);
          part.j.scale.y=1-.12*twitch;
        }
      }
    } else if(piano && !bye && (mode!=='rise'||t>=.94)) {
      if(mode==='rise') {
        if(!d.turned) { for(const a of parts) save(a); d.turned=true; }
        mix=smooth(.94,2.38,t);
      }
      plant(d,b,y,true,move);
      if(stuck) mix=1;
    } else if(phase===1 && (mode==='walk'||mode==='idle'||mode==='free')) {
      if(i===4) curl(d,palm,1.12+.09*sin(now*4),-.1,.42,.42,-.45);
      else plant(d,b,y,false);
    } else {
      if(mode==='raise' && !b.quick) {
        const delay=(i===2?1:i)*.069;
        mix=smooth(delay,delay+Tm.raise*.43,t);
      }
      fan(d,palm,.165+.059*sin(t*4+i),fold);
    }
    // When the plate lets go, retain the lanes until the palm masks
    // the exchange into socket order. Unfold from behind the rising hand.
    const released=home && finger.from[1]<GROUND_Y;
    const returnTime=home ? finger.t/Tm.home : 0;
    if(released) mix=smooth(.19,.62,returnTime);
    for(const a of parts) blend(a,mix);
    if(flying && !home) {
      link(d,true);
    } else {
      link(d,false);
      if(home) {
        const delay=i===2?.18:.047*i;
        const snap=released ? smooth(.34+delay*.45,.77+delay,returnTime)
          : smooth(delay,.71+delay,returnTime);
        w.copy(d.start).sub(f.root.position);
        if(released) {
          const sink=smooth(0,.39,returnTime);
          w.y=lerp(w.y,1.35,sink);
          w.z=lerp(w.z,-3.35,sink);
          w.x*=1-.29*sink;
        }
        pins[3].lerp(w,1-snap);
        link(d,true);
      }
    }
    d.tip.addVectors(pins[3],f.root.position);
    if(f.note.visible && 4-i===(spark?b.rung:note)) {
      f.note.position.copy(pins[3]).lerp(pins[2],.48);
      f.note.position.z+=1.14;
      f.note.material.opacity=spark ? 2.8*(1-smooth(.02,.24,t)) : stuck ? .98 : .42*smooth(0,.23,t);
    }
  }
}
