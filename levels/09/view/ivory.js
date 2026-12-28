// One rigid skin. All poses use the same local axes. The palm faces +Z,
// the four fingers rise along Y and d4 is the opposing thumb.
import * as T from 'three';
import {figure} from './models.js';
import {flat} from './flat.js';
import {X, smooth, lerp, clamp01} from './kit.js';
import {pose as fist} from './ivory-1.js'; // part 1 'Fist', and roam, roar, fallen
import {pose as darts} from './ivory-2.js'; // part 2 'Flying fingers', and drink
import {pose as piano} from './ivory-3.js'; // part 3 'Piano', and rise
const {sin,cos,PI,max,min} = Math;
const front = new T.Vector2(1,0);
const spread = [-.525,-.19,.095,.395,1.08];
const heldTilt=[.33,-.28,.018];
const reach = [1.52,1.71,1.84,1.66,1.98];

// Painted reflection bands follow the convex plates. The existing Works
// alloy surface adds the moving highlights. Only upload on the two changes.
function quicksilver(f) {
  const {color,position,normal,_kj:k} = f.mesh.geometry.attributes;
  const clay = color.array.slice(), silver = clay.slice(), rest = position.array.slice(), blade = rest.slice();
  const palette = ['#594392','#a993e0','#effdff','#8194be','#3f527b','#71dccd','#eeffff','#828fda','#493d71'].map(c=>new T.Color(c));
  const metal = new Float32Array(color.count), lamp = new Float32Array(color.count);
  const band = new Float32Array(color.count), kind = new Uint8Array(color.count);
  for (let i=0;i<color.count;i++) {
    const j = f.joints[k.getY(i)], id = j.name, x = position.getX(i), y = position.getY(i);
    const z=position.getZ(i), digit=id[0]==='d', petal=id.startsWith('petal');
    const material=kind[i]=k.getX(i);
    if (/^d[0-3]2$/.test(id)) {
      const u = clamp01((y-j.world[1])/reach[+id[1]]);
      blade[3*i] = j.world[0]+(x-j.world[0])*(1-u*u*.94) - .32*u*u;
      blade[3*i+1] += 1.94*u;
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
  let last=-1, lastVein=-1, lastLight=-1;
  return (amount,vein,light) => {
    if (amount===last && vein===lastVein && light===lastLight) return;
    const reshape=last!==amount;
    last = amount; lastVein=vein; lastLight=light;
    for (let i=0;i<color.count;i++) {
      const q = smooth(band[i],band[i]+.36,amount), m=max(kind[i]===0?q:0,vein*metal[i]);
      const heat=light*lamp[i];
      for (let c=3*i;c<3*i+3;c++) {
        const base=lerp(clay[c],silver[c],m);
        color.array[c]=lerp(base,c%3===0?1.34:c%3===1?.44:.023,heat);
        if(reshape) position.array[c]=lerp(rest[c],blade[c],q);
      }
      k.setX(i,m>.6?23:kind[i]);
    }
    if(reshape) position.needsUpdate=true;
    color.needsUpdate=k.needsUpdate=true;
  };
}

// Three connected swags. Each pin is the end of a moving finger, in
// palm space. Dropping a pin extinguishes its fold from the outside in.
function drape(root,digits,camera) {
  const N=24, H=12, W=3*N;
  const geo=new T.PlaneGeometry(1,1,W,H), pos=geo.attributes.position;
  const rgba=new T.BufferAttribute(new Float32Array(pos.count*4),4);
  geo.setAttribute('color',rgba);
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
  m.material.forceSinglePass=true;
  m.frustumCulled=false; root.add(m);
  const pins=Array.from({length:4},()=>new T.Vector3());
  const inverse=new T.Matrix4(), eye=new T.Vector3(), point=new T.Vector3(), drop=[0,0,0,0];
  return (t,k) => {
    m.visible=k>.001;
    if (!m.visible) return;
    m.material.opacity=k;
    root.updateWorldMatrix(true,false);
    inverse.copy(root.matrixWorld).invert();
    eye.copy(camera.position).applyMatrix4(inverse);
    for(let i=0;i<4;i++) {
      const index=3-i, tip=digits[index][2];
      tip.updateWorldMatrix(true,false);
      pins[i].set(0,.82*reach[index],0).applyMatrix4(tip.matrixWorld).applyMatrix4(inverse);
      drop[i]=smooth(.14,.66,tip.rotation.x);
    }
    for(let i=0;i<pos.count;i++) {
      const x=i%(W+1), u=x/W, j=min(2,Math.floor(x/N)), a=x/N-j, v=Math.floor(i/(W+1))/H;
      const A=pins[j], B=pins[j+1], sag=sin(PI*a);
      const pleat=.53+.25*cos(u*34+v*1.1-t*1.6)+.14*sin(u*89-t*2+v);
      const fold=1-smooth(.06,.68,lerp(drop[j],drop[j+1],a));
      const hem=Math.exp(-90*(v-.83)**2);
      const light=(.14+.55*pleat+.46*hem)*fold*smooth(0,.1,v)*(1-smooth(.81,1,v));
      const violet=smooth(.12,.89,u+.11*sin(t*1.28+v*2));
      rgba.setXYZW(i,.035+.71*violet+.24*hem,1.35-1.10*violet,.68+1.02*violet,light);
      point.set(lerp(A.x,B.x,a)+.32*sin(t*1.85+v*3+9*u)*v,
        lerp(A.y,B.y,a)+.25-(1.45+.23*sin(t*1.7+j))*sag-v*(4.67+.55*sin(u*9+t))+.17*pleat,
        lerp(A.z,B.z,a)-.6+.35*pleat-.5*v);
      // The game compresses boss depth behind the road. Move the fabric
      // along the sightline to keep it behind the fingers in that pass.
      point.lerp(eye,-.19);
      pos.setXYZ(i,point.x,point.y,point.z);
    }
    pos.needsUpdate=rgba.needsUpdate=true;
  };
}

export function hand(halo, canal, camera) {
  const f=flat(figure('ivory'));
  f.canal=canal;
  f.glow=halo('#ffa21c',6.1);
  f.glow.position.z=2.8;
  f.root.add(f.glow);
  f.coat=quicksilver(f);
  f.digits=Array.from({length:5},(_,i)=>[0,1,2].map(n=>f.J['d'+i+n]));
  f.veil=drape(f.root,f.digits,camera);
  return f;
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

// Curl around X, splay around Z. Roll the thumb's saddle to lay it over the fist.
function curl(f,i,splay,base,mid,tip,roll=0) {
  const [a,b,c]=f.digits[i];
  a.rotation.set(base,roll,splay,'ZXY');
  b.rotation.x=mid;
  c.rotation.x=tip;
}

// The knuckles run little, ring, middle, index. Couple all three hinges
// after blending so recoil, release and the last part of a step obey the
// same rule. Only the inverted walk and the flat slap need independent contact.
function coupleFingers(digits,weight) {
  const [,ring,middle,index]=digits;
  for(let j=0;j<3;j++) {
    const bend=middle[j].rotation;
    const floor=max(ring[j].rotation.x,index[j].rotation.x);
    if(bend.x<floor) bend.x=lerp(bend.x,floor,weight);
  }
}

// One file for each part of the fight. Each poses the hand from nothing: before pose(f, b, now, dt) is called every joint is back in its rest pose and P below has its rest values.
export {curl, coupleFingers, spread, reach};
const TURN = new T.Quaternion();
const PARTS = [fist, darts, piano];
// What a part sets besides the joints. ease: seconds in which the shown pose flows from the one before into this one after a change of mode (0 = at once).
const REST = {silver: 0, vein: 0, open: 0, veil: 0, recoil: 0, ease: .18};
export function poseHand(f,b,now,dt) {
  const {root}=f, all=f.all ||= [root,...Object.values(f.J)], P=f.P ||= {};
  f.rest ||= all.map(j=>[j.position.clone(),j.quaternion.clone(),j.scale.clone()]);
  f.shown ||= all.map(j=>[j.position.clone(),j.quaternion.clone(),j.scale.clone()]);
  f.from ||= all.map(j=>[j.position.clone(),j.quaternion.clone(),j.scale.clone()]);
  if (f.mode!==b.mode || b.t<f.t || f.of!==b) { // the pose on screen is where the next movement begins
    if (f.of!==b) f.first=true; else { f.first=false; for(let i=0;i<all.length;i++) for(let k=0;k<3;k++) f.from[i][k].copy(f.shown[i][k]); }
    f.mode=b.mode; f.of=b; f.since=0;
  } else f.since+=dt;
  f.t=b.t;
  for(let i=0;i<all.length;i++) { all[i].position.copy(f.rest[i][0]); all[i].quaternion.copy(f.rest[i][1]); all[i].scale.copy(f.rest[i][2]); }
  Object.assign(P,REST); P.free ||= new Set(); P.free.clear(); // free: joints that must be exactly where the part puts them, without flowing (a finger in the air)
  PARTS[b.phase-1](f,b,now,dt);
  const k=f.first || !P.ease ? 1 : smooth(0,P.ease,f.since);
  for(let i=0;i<all.length;i++) {
    const j=all[i], [p,q,s]=f.from[i], shown=f.shown[i];
    if (k<1 && !P.free.has(j)) { j.position.lerpVectors(p,j.position,k); j.quaternion.slerpQuaternions(q,TURN.copy(j.quaternion),k); j.scale.lerpVectors(s,j.scale,k); }
    shown[0].copy(j.position); shown[1].copy(j.quaternion); shown[2].copy(j.scale);
  }
  f.coat(P.silver,P.vein,P.open); f.veil(now,P.veil); shutter(f,P.open,P.recoil,now);
}
