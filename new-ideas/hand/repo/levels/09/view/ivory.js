// One rigid skin. All poses use the same local axes. The palm faces +Z,
// the four fingers rise along Y and d4 is the opposing thumb.
import * as T from 'three';
import {figure} from './models.js';
import {flat} from './flat.js';
import {X, smooth, lerp, clamp01} from './kit.js';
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

function march(f,t,k) {
  const speed=smooth(0,.35,t)*(1-smooth(1.7,2.1,t)), phase=t*10;
  for(let i=0;i<4;i++) {
    const w=phase+[2.3,5.25,.25,3.54][i], lift=max(0,sin(w))**2;
    const s=[-.49,-.13,.14,.46][i]-.165*cos(w)*speed;
    const a=[.91,.04,-.11,.29][i]-(i===0?-.46:.44)*lift;
    curl(f,i,s*(1-k),lerp(a,1.39,k),lerp([.19,1.01,1.21,.88][i]+lift*.64,1.61,k),lerp(.42+lift*.48,1.12,k));
  }
  curl(f,4,lerp(1.09+.13*sin(5*t),.14,k),lerp(-.18+.21*sin(5*t),1.1,k),lerp(.43,1.38,k),lerp(.42,.51,k),lerp(-.48,1.62,k));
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

const pressBlades=t=>smooth(5.28,5.61,t)*(1-smooth(6.07,6.45,t));

export function poseHand(f,b) {
  const {root}=f, t=b.t, e=(a,c)=>smooth(a,c,t);
  const recoil=b.flash>0 ? sin(PI*(1-b.flash/.48))*Math.exp((b.flash-.48)*3) : 0;
  let y=4.63,z=-1.85, pitch=-.24,yaw=-.15,turn=.07,veil=0,silver=0;
  let open=b.bloom, curlAll=0;
  const bye=b.mode==='farewell';
  if (bye) {
    const rest=e(1.15,2.52);
    open=1-.33*e(2.35,3.54);
    veil=.95*(1-e(.14,1.10));
    pitch=-.13-1.19*rest;
    yaw=-.08+.17*sin(PI*e(.13,2.04))-.08*rest;
    turn=.018+.34*sin(t*8.6)*e(0,.27)*(1-e(.95,1.49))+1.53*rest;
    y=4.26+1.65*sin(PI*e(0,2.48))+.18*sin(PI*e(1.47,2.2))-2.43*rest;
  } else if (b.phase===1) {
    const up=e(2.03,3.11), down=e(3.39,3.65)**2, roll=e(4.21,5.52);
    const bounce=sin(PI*e(3.74,4.08));
    y=5.95+.13*sin(t*20)*(1-up)-.6*sin(PI*e(1.85,2.31))+5.24*up-8.36*down+.12*bounce+1.84*roll+2.25*sin(PI*roll);
    z=-2.1+.89*up-.45*roll;
    pitch=lerp(2.1,-.28,up)-.19*down+.17*roll;
    yaw=lerp(-.31,-.49,up)+.35*roll;
    turn=3.16*up-2.65*roll;
    const fist=e(1.97,2.84)*(1-e(4.53,5.42));
    if (t<4.53) march(f,t,fist);
    else curlAll=fist;
  } else if (b.phase===2) {
    const dip=e(.19,1.65), rise=e(1.74,3.45), cut=e(4.85,5.52), back=e(6.09,7.53);
    const plunge=dip-rise;
    silver=e(1.12,2.39);
    open=1-e(.12,.72)+b.bloom;
    f.behind.value.lerp(front, e(.12,.72)*(1-e(2.72,3.46)));
    z=-1.82+6.75*(e(0,1.16)-e(2.12,3.63));
    y=4.67-5.44*plunge+2.44*rise-4.41*cut+2.0*back+.65*sin(PI*back);
    pitch=-.30+.68*dip-.65*rise+1.38*cut-1.41*back;
    yaw=-.14+.24*plunge-.25*rise+.16*back;
    turn=.51+1.04*dip-1.15*rise+.41*e(3.52,4.1)-.51*e(4.1,4.86)+1.25*cut-1.89*back;
    // Land on the heel first, then snap the long blades down against the road.
    const slap=pressBlades(t);
    pitch+=.59*slap;
    y-=.985*slap;
    z+=1.38*slap;
    curlAll=.17*plunge+.23*sin(PI*e(3.47,4.72));
    if ((t>1.14 && t<2.58) && (!f.ripple || t-f.ripple>.1)) {
      f.canal.ripple(X(b.x)+3*cos(t*16),5.5,.84); f.ripple=t;
    }
  } else {
    silver=1-e(.32,2.45);
    open=1-e(.03,.59)+b.bloom;
    const rise=e(.5,2.32), aim=e(4.52,5.55), stab=e(5.83,6.05), back=e(6.47,8.06);
    y=4.7+2.23*rise+5.73*aim-4.78*stab-3.25*back+1.62*sin(PI*back);
    turn=-.34+.35*rise+3.12*(aim-back);
    pitch=-.30+.19*rise-.16*(aim-back);
    yaw=-.22+.2*rise-.11*(aim-back);
    veil=e(1.24,2.36)*(1-e(4.17,4.75))+.95*e(7.57,8.44);
  }
  // The cuff leads the fall. For a beat the fingers are still reaching up
  // while the wrist is jammed against the deck. Recoil hinges on that edge.
  const timing=ivoryAttacks[b.phase-1], catchTime=timing.open-1.0;
  const magnetic=bye?0:e(catchTime-.47,catchTime-.02);
  const clamp=bye?0:e(catchTime-.17,catchTime+.04);
  const snap=bye?0:e(timing.release,timing.release+.26);
  const struggle=magnetic*(1-e(catchTime+.59,catchTime+.93));
  const shiver=sin(t*57)*struggle;
  const drag=bye?0:sin(PI*e(catchTime-.62,catchTime-.15));
  const jump=bye?0:sin(PI*e(timing.release,timing.release+.69));
  if (!bye) {
    const tilt=heldTilt[b.phase-1];
    turn=lerp(turn,tilt,magnetic)+.32*struggle*(b.phase===2?-1:1)+.046*shiver;
    pitch=lerp(pitch,-.13,magnetic)-.36*struggle+.05*shiver;
    yaw=lerp(yaw,-.08,magnetic);
    y+=2.45*drag;
    turn-=.55*snap;
    pitch+=.75*snap;
    curlAll=max(curlAll,.86*snap);
  }
  const impact=t-timing.strike;
  const compress=bye||b.phase===3?0:e(timing.strike-.074,timing.strike+.035)*(1-e(timing.strike+.035,timing.strike+.25));
  const rattle=impact>0 ? Math.exp(-7*impact)*sin(impact*43) : 0;
  f.J.cuff.rotation.z=.28*rattle+.052*shiver;
  f.J.cuff.position.y=-2.86+.25*rattle;
  const tall=b.phase!==3?0:bye?1-e(.64,1.9):e(.87,2.45)*(1-e(4.48,5.13))+e(7.64,8.42);
  for (let i=0;i<4;i++) f.digits[i][0].scale.y=1+.174*tall;
  if (bye || b.phase!==1 || t>=4.53) {
    for(let i=0;i<5;i++) {
      // Keep the countdown beats. Fold the middle before the ring.
      const thumb=i===4, delay=[2.92,3.79,3.33,4.2,4.14][i];
      const count=b.phase===3&&!bye&&i!==3 ? e(delay,delay+.52)*(1-e(6.67+i*.08,7.61+i*.08)) : 0;
      const flat=b.phase===2 ? e(4.64,5.26)*(1-e(6.21,7.4)) : 0;
      const point=b.phase===3&&!bye&&i===3 ? e(4.16,4.92)*(1-e(6.77,7.72)) : 0;
      // A travelling bend, with one shared release for the whole fan.
      const claw=struggle*(.50+.19*sin(t*14+.24*i)+.034*sin(t*47)+.05*(i===2));
      const order=[0,2,1,3,4][i];
      const sleep=bye?e(2.06+.095*order,3.12+.094*order):0;
      const k=max(count,curlAll,claw,sleep*(thumb?.48:.73));
      const flex=.065*shiver+[.268,.113,.146,.094,.18][i]+.04*sin(t*3+(thumb?i:.49*i))+recoil*.53;
      const relax = b.phase===3 && thumb ? (bye ? 1-e(.18,.79) : e(7.5,8.52)) : 0;
      const fan=(spread[i]+.37*relax)*(1-.84*flat)*(1-point);
      const beckon = b.phase===2 && i===3 ? .75*sin(PI*e(3.43,4.16)) : 0;
      curl(f,i,lerp(fan,thumb?.14:0,k),lerp((thumb?.29:flex)*(1-point-flat),thumb?1.1:1.39,k),
        lerp(beckon+flex*(1-point-flat),thumb?1.38:1.61,k),lerp(flex*(1-point-flat),thumb?.51:1.12,k),thumb?1.62*k:0);
      if (b.phase===2 && !thumb) {
        const force=pressBlades(t)*[.27,.33,.39,.49][i];
        const [base,middle,end]=f.digits[i];
        base.rotation.x+=force;
        middle.rotation.x-=.73*force;
        end.rotation.x-=.24*force;
      }
    }
  }
  // Ease in before the palm comes upright. On the slap, release the
  // coupling only once the palm faces the road, to preserve blade contact.
  const coupling=b.phase===1?e(2.04,2.34):b.phase===2?1-smooth(PI/2,1.68,pitch):1;
  coupleFingers(f.digits,coupling);
  const squash=1-.23*compress;
  if (b.phase===2) root.scale.set(1+.108*compress,1+.052*compress,squash);
  else root.scale.set(1+.108*compress,squash,1+.07*compress);
  const pinned=clamp*(1-snap), twist=turn-.29*recoil;
  root.rotation.set(pitch-.32*recoil,yaw+.18*recoil,twist,'YXZ');
  // Height of the bottom tangent of the elliptical brass band.
  const angle=pitch-.32*recoil;
  const pinnedY=4.18*cos(twist)*cos(angle)+Math.hypot(2.52*sin(twist)*cos(angle),1.68*sin(angle))+.085;
  const neutral=heldTilt[b.phase-1];
  const offset=.4*recoil+1.24*drag+1.48*jump+pinned*4.18*(sin(neutral)-sin(twist));
  root.position.set(X(b.x)+offset,lerp(y,pinnedY,pinned)*squash+2.96*jump+1.1*snap,z);
  f.coat(silver,b.phase===3?1-silver:0,open); f.veil(t,veil); shutter(f,open,recoil,t);
  const seat=b.phase===2?1.54*e(5.1,5.52)*(1-e(6.08,6.51)):0;
  if (seat) for(let i=0;i<6;i++) f.J['petal'+i].position.z-=seat;
}
