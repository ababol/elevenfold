// The same skull, tongue, crest and bell ride all three trains.
// Distances here, like the water rig, are in metres from the nape.
import {tooFar} from './nearest.js';
import {createSerpent} from './serpent-motion.js';
const {min,max,sin,cos,PI}=Math;
const mix=(a,b,k)=>a+(b-a)*k;
function ease(x,a,b) {
  const u=max(0,min(1,(x-a)/(b-a)));
  return u*u*(3-2*u);
}
const beat=(x,a,b,c)=>ease(x,a,b)*ease(x,c,b);
const progress=b=>1-b.t/b.len;
// These two reflections are view objects. Keep them out of the saved
// world, even if a friend joins as the ceiling is descending.
const reflected=[{i:90,full:1,boss:true,lo:{},hi:{}}], empty=[];
export function upperHoops(ring,cx) {
  if(!ring) return empty;
  const h=reflected[0];
  Object.assign(h.lo,ring.lo); Object.assign(h.hi,ring.hi);
  h.lo.x-=cx; h.hi.x-=cx;
  return reflected;
}
export function smallHoop(o) {
  if (boss.mode==='fallen' && o.pair?.i===90) return 3*ease(fallProgress(boss),.024,.29);
  if (!boss.morph) return 0;
  const k=progress(boss);
  if (o.pair?.i===90) return 3*(1-ease(k,.38,.72));
  return boss.act===2 && !hoops.includes(o.pair) ? 9*ease(k,.02,.36) : 0;
}
export function pools(h,b,k) {
  const g=h.g;
  g.rotation.x=0;
  if (!b.morph) return;
  const first=b.act===2, near=h.side===b.side;
  const rise=first ? ease(k,near ? .055 : .13,near ? .35 : .43) : 1-ease(k,.19,.56);
  g.visible=rise>0;
  g.position.set(b.cx*.05+h.side*10.4,5.1-12.5*(1-rise),-1.8);
  if(first && near) g.position.z-=2.2*beat(k,.12,.28,.46);
  if (!first) {
    g.rotation.x=-1.24*ease(k,.23,.55);
    g.position.z-=1.4*beat(k,.15,.35,.57);
  }
  h.u.hot.value=first ? 0 : (near?1:0)*ease(k,.2,0);
  if (first) h.u.wave.value=.7*ease(k,near ? .51 : .94,near ? .32 : .76)*ease(k,near ? .30 : .73,near ? .32 : .76);
}

// Put the two permanent ends together at the back of the index buffer.
// Every swallowed fossil can then be dropped with a single draw range.
export function arrange(mesh,bags) {
  // compose inserts exactly one merged solid per file.
  const indices=mesh.index.array, head=bags[0][0].index.count;
  const front=indices.slice(0,head);
  indices.copyWithin(0,head);
  indices.set(front,indices.length-head);
  const cuts=mesh.userData.rings=new Uint32Array(47);
  for(let i=0;i<46;i++) cuts[i+1]=cuts[i]+bags[i+1][0].index.count;
}
export function showRings(f,count) {
  const g=f.mesh.geometry, at=g.userData.rings[46-count];
  g.setDrawRange(at,g.index.count-at);
}

export function makeChange(T,w,path,uniforms,emit,seam,bones,fins,sail,film) {
  const vec=()=>new T.Vector3(), quat=()=>new T.Quaternion();
  const vectors=n=>Array.from({length:n},vec);
  const a=vec(),d=vec(),normal=vec(),axis=vec(),mat=new T.Matrix4(),q=quat(),tmp=quat();
  const start=createSerpent(T), old=vectors(47), oldRot=Array.from({length:46},quat);
  const skull=quat(),bell=quat(), joint=Array(46);
  let pose, opening, tongue, jaw;
  // Save the rig's own solved splines, including its curvature limits and
  // extra underwater length. Mirror by sampling the actual opposite pose.
  function line() {
    const points=vectors(200),dist=new Float64Array(200);
    return {points,dist,n:0,length:0,
      save(n) {
        this.n=n;
        for(let i=0;i<=n;i++) {
          points[i].copy(path[i]);
          if(i) dist[i]=dist[i-1]+points[i].distanceTo(points[i-1]);
        }
        this.length=dist[n];
      },
      at(x,p) {
        let i=1,j=this.n;
        while(i<j) { const mid=(i+j)>>1; if(dist[mid]<x)i=mid+1; else j=mid; }
        return p.lerpVectors(points[i-1],points[i],(x-dist[i-1])/(dist[i]-dist[i-1]));
      }
    };
  }
  function rest(phase,mode,side,pole=1) {
    const r={neck:line(),tail:line(),face:quat(),cuff:quat()};
    let first=true;
    w.record=n=>{ (first?r.neck:r.tail).save(n); first=false; };
    w.reset({phase,mode,side,pole,cx:0,t:99,length:99});
    r.pole=pole;
    w.record=null;
    r.jaw=w.jaw; r.lid=w.lid; r.crest=w.crest;
    r.face.copy(w.head.quaternion); r.cuff.copy(w.tail.quaternion);
    return r;
  }
  const right=rest(2,'guard',1),left=rest(2,'guard',-1);
  // From the intake down the near bank, around the back of the bend
  // and into the small return curl at the top.
  const trail=line();
  const curve=new T.CatmullRomCurve3([
    vec().set(10.4,4.48,-1.8),vec().set(8.7,2.4,.15),vec().set(4,1.52,.62),
    vec().set(-3,1.62,.4),vec().set(-7.3,4,.3),vec().set(-7.6,8.5,.4),
    vec().set(-4,12.3,.25),vec().set(1,12.6,.15),vec().set(4,10.4,.4),
    vec().set(4,7.3,.7),vec().set(1.7,5.4,.65),vec().set(-1,5.6,.3),vec().set(-3,7.6,0)
  ]);
  for(let i=0;i<=180;i++) curve.getPoint(i/180,path[i]);
  trail.save(180);
  const state={mode:'open',phase:1,ringY:6.6,length:99};
  function remember(f,b) {
    pose=b.morph;
    const live=f.was===b && f.mode==='open';
    state.ringX=pose.x*.05; state.t=99-pose.age;
    if(!live) start.reset(state);
    const J=f.J;
    jaw=live?J.jaw.rotation.x:start.jaw;
    tongue=live?J.tongue.position.z:0;
    skull.copy(live?J.skull.quaternion:start.head.quaternion);
    bell.copy(live?J.rattle.quaternion:start.tail.quaternion);
    old[0].copy(live?J.skull.position:start.head.position);
    for(let i=0;i<46;i++) {
      joint[i]=J['bone'+i];
      const bone=live?joint[i]:start.bones[i];
      old[i+1].copy(bone.position).multiplyScalar(2).sub(old[i]);
      oldRot[i].copy(bone.quaternion);
    }
    opening=live?J.crest0.rotation.x:.146-.464*start.crest;
  }
  const rope=vectors(47);
  function fossil(f,b,k,cx,s) {
    if(pose!==b.morph) remember(f,b);
    const wound=beat(k,0,.086,.25), stretch=ease(k,.025,.32);
    const run=47*ease(k,.30,.776);
    w.rings=max(0,46-Math.floor(run));
    for(let i=0;i<=46;i++) {
      const t=ease(k,.015+i*.0016,.30+i*.001);
      const v=trail.at(max(0,i-run),rope[i]);
      if(s>0) {
        v.x+=cx;
        v.lerp(old[i],1-t);
      } else {
        // A left exit needs half a revolution, not a reflection through
        // a flat coil. Lift the low bank as it passes over the crown.
        const turn=PI*ease(k,.02,.30), c=cos(turn), h=sin(turn);
        const x=mix(old[i].x-state.ringX-2.6,v.x,t);
        const y=mix(old[i].y-6.3,v.y-6.7,t);
        v.x=mix(state.ringX+2.6,cx,t)+x*c-y*h;
        v.y=mix(6.3,6.7,t)+x*h+y*c;
        v.y+=max(0,1.3-v.y);
        v.z=mix(old[i].z,v.z,t);
      }
      v.x+=.65*wound*ease(i,12,0);
      v.y+=1.9*wound*ease(i,14,0);
      const lead=beat(k,.125,.31,.41)*ease(i,3,0);
      v.z+=1.95*lead; v.y+=.9*lead;
    }
    for(let i=0;i<46;i++) {
      const j=joint[i], size=ease(i+1-run,0,1);
      if(!size) continue;
      j.position.lerpVectors(rope[i],rope[i+1],.5);
      d.subVectors(rope[i],rope[i+1]);
      const len=d.length();
      d.normalize(); normal.set(-d.y,d.x,0).normalize();
      q.setFromRotationMatrix(mat.makeBasis(a.crossVectors(normal,d),normal,d));
      q.multiply(tmp.setFromAxisAngle(axis.set(0,0,1),PI*ease(i,17,29)));
      j.quaternion.copy(oldRot[i]).slerp(q,ease(k,0,.18));
      const r=size*mix(1,.86+.14*ease(i,0,5)-.55*ease(i,23,46),stretch);
      j.scale.set(r,r,max(.001,len));
    }
    const guard=s===1?right:left;
    const neck=guard.neck, tail=guard.tail, out=ease(k,.30,.63), pull=ease(k,.77,.955);
    const H=w.head,R=w.tail;
    H.scale=1+.18*ease(k,.27,.54); R.scale=1;
    H.position.copy(rope[0]); R.position.copy(rope[46]);
    const pitch=.37*wound+.28*ease(k,.09,.3);
    q.setFromAxisAngle(axis.set(0,1,0),-s*1.26).multiply(tmp.setFromAxisAngle(axis.set(1,0,0),-pitch));
    H.quaternion.copy(skull).slerp(q,stretch).slerp(guard.face,ease(k,.33,.64));
    if(run<46) R.quaternion.copy(bell).slerp(joint[45].quaternion,stretch);
    else {
      d.subVectors(trail.points[0],trail.points[1]).normalize(); d.x*=s;
      normal.set(-d.y,d.x,0).normalize();
      R.quaternion.setFromRotationMatrix(mat.makeBasis(a.crossVectors(normal,d),normal,d));
      R.quaternion.multiply(q.setFromAxisAngle(axis.set(0,0,1),PI));
    }
    const throat=beat(k,.38,.575,.78);
    const cut=(neck.length-2.6)*(1-out);
    const reach=beat(k,.125,.31,.52);

    if(k>.25) {
      for(let i=0;i<=40;i++) {
        const v=neck.at(mix(cut,neck.length,i/40),path[i]);
        v.x+=cx; v.y+=(throat*1.33+.9*reach)*ease(i,32,0); v.z+=1.95*reach*ease(i,24,0);
      }
      H.position.lerp(path[0],ease(k,.30,.36));
      w.sheath=ease(k,.25,.345);
      emit(40,-s,0);
    }
    seam();
    if(k>.745) {
      // The bell disappears *into* the water before crossing between sheets.
      const dip=beat(k,.745,.77,.797);
      R.scale=1-dip;
      if(k>=.77) {
        const end=mix(2.6,tail.length,pull);
        for(let i=0;i<=36;i++) {
          const v=tail.at(end*i/36,path[i]); v.x+=cx;
          v.y+=.64*beat(k,.80,.91,1)*ease(i,3,36);
        }
        R.position.copy(path[36]); d.subVectors(path[34],path[36]).normalize();
        q.setFromUnitVectors(axis.set(0,0,1),d);
        R.quaternion.copy(q).slerp(guard.cuff,ease(k,.81,.94));
        emit(36,-s,34-end);
      }
    }
    w.jaw=mix(jaw,-.122,ease(k,.1,.36))+.55*wound+.81*throat;
    w.crest=mix((.146-opening)/.464,.33,stretch)+.58*wound+.51*throat;
    w.lid=max(beat(k,0,.028,.105),.42*ease(k,0,.1));
    f.J.tongue.position.z=mix(tongue,f.tongue??tongue,ease(k,0,.19));
    const A=uniforms.cutA.value,B=uniforms.cutB.value;
    A.set(sin(.59),0,cos(.59),(10.4-cx)*sin(.59)+1.8*cos(.59));
    B.set(-sin(.59),0,cos(.59),(10.4+cx)*sin(.59)+1.8*cos(.59));
  }
  const openRight=rest(2,'open',1),openLeft=rest(2,'open',-1);
  const wheelRight=rest(3,'guard',1),wheelLeft=rest(3,'guard',-1);

  // The travelling seam is measured on the very same distance axis as the ribs.
  // The unused homogeneous element carries each rib's position to its shader.
  const wave={value:-20}, seal={value:0};
  for(const m of [film.material,bones.material]) {
    const tube=m!==bones.material;
    m.uniforms.front=wave;
    if(tube) {
      // The opaque pool can be between the two walls of the translucent
      // tube as it tips. Carry the garnet lining on the near wall there.
      m.uniforms.seal=seal;
      m.fragmentShader='uniform float seal;\n'+m.fragmentShader.replace('gl_FragColor=vec4(c/max(.001,a),a);', `
        float cover=seal*(1.-smoothstep(3.,6.,h));
        c+=vec3(.078,.001,.012)*cover*(1.-a);
        a+=cover*(1.-a);
        gl_FragColor=vec4(c/max(.001,a),a);`);
    }
    m.vertexShader='varying float station;\n'+m.vertexShader.replace('void main(){',
      'void main(){station='+(tube?'uv.x':'instanceMatrix[3].w')+';');
    m.fragmentShader='varying float station; uniform float front;\n'+m.fragmentShader.replace('void main(){',
      'void main(){float gold=max(fire,smoothstep(-4.,3.,front-station));').replaceAll('fire*','gold*');
  }
  const sails=new T.InstancedMesh(sail,fins.material,42);
  sails.visible=false; sails.frustumCulled=false; sails.renderOrder=fins.renderOrder;
  w.group.add(sails);
  let swell=0, blades=0;
  function clear() {
    w.ending=w.molting=false; wave.value=-20; seal.value=0; sails.visible=false;
  }
  function radius(l) {
    if(w.ending)return petrify(l);
    return 1.15*(1-.59*ease(l,mix(26,57,swell),mix(34,73,swell)));
  }
  function rib(l,index,x,y,z,p,r) {
    bones.instanceMatrix.array[index*16+15]=l;
    if(w.ending)return finalRib(l,x,y,z,p,r);
    if(l<=1)return;
    const size=r/1.15, fire=wave.value-l, fold=ease(fire,0,6);
    a.copy(p).addScaledVector(y,r-.04);
    if(fold<1) {
      mat.makeBasis(x,y,z).scale(axis.setScalar(size*(1-fold))).setPosition(a);
      fins.setMatrixAt(blades++,mat);
    }
    if(fire>-1 && Math.round(l-.5)%2===0) {
      const height=(.88+.17*sin(l*.57))*ease(l,0,4)*ease(l,72,61);
      const rise=ease(fire,-1,8)+.19*beat(fire,4,8,14);
      mat.makeBasis(x,y,z).scale(axis.set(size*rise,size*height*rise,size*rise)).setPosition(a);
      sails.setMatrixAt(sails.count++,mat);
    }
  }
  function wheel(k,cx,s) {
    const from=openingPose, goal=s<0?wheelLeft:wheelRight;
    const H=w.head,R=w.tail,rim=goal.neck;
    const recoil=beat(k,0,.073,.22), climb=ease(k,.12,.74), arch=beat(k,.14,.50,.84);
    const draw=ease(k,.13,.61);
    H.scale=1.18; R.scale=1;
    // Turn the nose through the audience, keeping the crest above the eye.
    const nod=.435-.35*recoil-.17*ease(k,.15,.45)+.96*ease(k,.47,.70);
    q.setFromAxisAngle(axis.set(0,1,0),s*mix(-1.64,1.57,ease(k,.28,.66)));
    q.multiply(tmp.setFromAxisAngle(axis.set(1,0,0),nod));
    H.quaternion.copy(from.face).slerp(q,ease(k,0,.07)).slerp(goal.face,ease(k,.57,.76));
    R.quaternion.copy(from.cuff).slerp(goal.cuff,ease(k,.09,.59));
    w.jaw=mix(from.jaw,.207,ease(k,0,.09))+.53*recoil+.59*ease(k,.24,.67)-.386*ease(k,.77,.89);
    w.crest=mix(from.crest,.93,ease(k,0,.09))-.38*recoil-.14*climb; w.lid=max(from.lid*ease(k,.06,0),.42*ease(k,0,.09),beat(k,0,.026,.097));
    w.molting=true; swell=draw; blades=sails.count=0;
    wave.value=-7+96*ease(k,.085,.93);
    seal.value=ease(k,.12,.22)*ease(k,.58,.41);
    const A=uniforms.cutA.value,B=uniforms.cutB.value;
    // Rotate the cut into the road as the two pools fall over.
    const tip=1.24*ease(k,.23,.55), sink=12.5*ease(k,.19,.56), bank=ease(k,.26,.45);
    const X=sin(.59)*(1-bank),Y=mix(cos(.59)*sin(tip),1,bank),Z=cos(.59)*cos(tip)*(1-bank);
    if(k<.45) {
      const base=10.4*X+(1.8+1.4*beat(k,.15,.35,.57))*Z-(5.1-sink)*Y*(1-bank);
      A.set(X,Y,Z,base-cx*X); B.set(-X,Y,Z,base+cx*X);
    } else {
      A.set(0,1,0,0); B.set(0,-1,0,19+17*(1-ease(k,.1,.8)));
    }
    // The two submerged ends meet at the nadir. Leave the nape and
    // the gold collar free to move until the last beat.
    const split=.775, head=from.neck, tail=from.tail;
    const submerge=beat(k,.125,.31,.52);
    for(let i=0;i<=84;i++) {
      const u=i/84, v=head.at(u*head.length,path[i]);
      const lead=ease(u,1,.46), rear=ease(u,.54,1);
      const reach=mix(climb,draw,rear);
      v.lerp(rim.at(u*split*rim.length,d),reach);
      v.x+=cx+s*(recoil*.75*lead+arch*1.35*lead);
      v.y+=recoil*1.1*lead+arch*(1.72*lead-3.1*rear);
      v.z+=arch*lead*1.5+submerge*(2.3*beat(u,.26,.69,.94)-5*ease(u,.85,1));
    }
    H.position.copy(path[0]);
    emit(84,s,0); seam();
    for(let i=0;i<=36;i++) {
      const u=i/36, v=tail.at(u*tail.length,path[i]);
      const cuff=ease(u,.12,1), hook=beat(k,.14,.45,.87);
      v.lerp(rim.at((split+u*(1-split))*rim.length,d),draw);
      v.x+=cx+s*hook*cuff*2.35;
      v.y+=hook*cuff*(-3.24)+.52*recoil*cuff-arch*3.1*(1-cuff);
      v.z+=hook*cuff*.96+submerge*(1.9*beat(u,.10,.53,1)-4*ease(u,.23,0));
    }
    R.position.copy(path[36]);
    emit(36,s,mix(34-tail.length,rim.length*split,draw));
    sails.visible=true; sails.instanceMatrix.needsUpdate=true;
    fins.count=blades;
  }
  // A second shot may land during the first one's recoil. Retain the
  // actual two curves from that opening, including its lid and jaw.
  const live={neck:line(),tail:line(),face:quat(),cuff:quat()};
  let openingPose;
  function capture(n,offset,b,pole,spin) {
    if(b.phase===3) {
      dying.neck.save(n);
      for(let i=0;i<=n;i++) dying.neck.points[i].x-=b.cx;
      dying.face.copy(w.head.quaternion); dying.cuff.copy(w.tail.quaternion);
      dying.jaw=w.jaw; dying.lid=w.lid; dying.crest=w.crest; dying.side=b.side;
      dying.pole=pole; dying.flow=spin;
      return;
    }
    const part=offset===0?live.neck:live.tail;
    part.save(n);
    for(let i=0;i<=n;i++)part.points[i].x-=b.cx;
    live.face.copy(w.head.quaternion); live.cuff.copy(w.tail.quaternion);
    live.jaw=w.jaw; live.crest=w.crest; live.lid=w.lid; live.side=b.side;
  }
  // Lay the loop across the road without ever reflecting its winding.
  // The return strand climbs in front of the descending strand. From
  // the top step the tail makes one more turn inside the arch.
  function landing(sign) {
    const pts=sign>0 ? [
      [0,8.35,0],[-2.23,7.23,-.5],[-2.63,4.4,-.78],[-4.7,2.1,-.66],
      [-8.65,.45,-.55],[-9.26,.55,.09],[-8.75,1,1.05],[-5,2.79,1.05],
      [-2.7,4.16,.65],[.5,3.54,.15],[2.5,4.44,-.45],[2.52,6.53,-.42],
      [.7,7.94,-.35],[-1.42,7.12,-.29],[-1.42,5.32,-.27],[0,4.89,-.26],
      [.89,5.94,-.24],[0,6.54,-.22],[-.37,5.96,-.2],[0,5.82,-.19]
    ] : [
      [0,8.35,0],[2.27,7.45,-.5],[2.53,4.42,-.8],[.37,1.89,-.85],
      [-4.6,.88,-.85],[-8.65,.45,-.55],[-9.26,.55,.09],[-8.75,1,1.05],
      [-5,2.79,1.05],[-2.7,4.16,.65],[-2.45,6.4,-.45],[-1.34,7.65,-.42],
      [.67,7.92,-.35],[1.55,6.72,-.29],[1.35,5.24,-.27],[0,4.89,-.26],
      [-.89,5.94,-.24],[0,6.54,-.22],[.37,5.96,-.2],[0,5.82,-.19]
    ];
    const arc=new T.CatmullRomCurve3(pts.map(p=>vec().fromArray(p)));
    const shape=line();
    for(let i=0;i<=190;i++) arc.getPoint(i/190,path[i]);
    shape.save(190);
    return shape;
  }
  const exitR=landing(1), exitL=landing(-1);
  const woundR=rest(3,'open',1), woundL=rest(3,'open',-1);
  const invertedR=rest(3,'open',1,-1), invertedL=rest(3,'open',-1,-1);
  const dying={neck:line(),face:quat(),cuff:quat()};
  let stoneTime=0, flow=0, stonePath;
  // Pay the lower strand out into a helix with three front-facing turns.
  // Keep the material distance of the rest of the train even as the
  // extra turns change its length. The two ends remain on the live path.
  const unrolled=line(), spacing=new Float64Array(200), station=new Float64Array(200);
  let rows=0, hip=0, foot=0;
  function wind(n,cx,sign) {
    rows=0;
    if(stoneTime<=.537)return n;
    unrolled.save(n);
    hip=stonePath.dist[sign<0?20:100]/stonePath.length;
    foot=stonePath.dist[sign<0?35:80]/stonePath.length;
    const start=min(hip,foot),end=max(hip,foot);
    rows=188;
    const lo=Math.round(124*start),hi=lo+64;
    for(let i=0;i<=rows;i++) {
      const u=i<lo ? start*i/lo : i>hi ? end+(1-end)*(i-hi)/(rows-hi) : mix(start,end,(i-lo)/64);
      station[i]=u;
      const v=unrolled.at(u*unrolled.length,path[i]);
      if(i>lo && i<hi) {
        const h=(u-hip)/(foot-hip), angle=5*PI*h;
        const leave=ease(h,0,.063)*ease(h,1,.941);
        const arrive=ease(stoneTime,.537+.036*(1-h),.60+.028*(1-h));
        const seal=ease(stoneTime,.617+.06*(1-h),.687+.054*(1-h));
        const r=mix(1,.77,seal);
        v.lerp(d.set(cx+.12+2.10*r*cos(angle),4.21-3.49*h,-.49+1.66*r*sin(angle)),leave*arrive);
      }
      if(i) spacing[i]=spacing[i-1]+v.distanceTo(path[i-1]);
    }
    return rows;
  }
  function materialAt(u) {
    if(!rows)return u;
    const x=u*spacing[rows];
    let i=1,j=rows;
    while(i<j) { const mid=(i+j)>>1; if(spacing[mid]<x)i=mid+1; else j=mid; }
    return mix(station[i-1],station[i],(x-spacing[i-1])/max(.000001,spacing[i]-spacing[i-1]));
  }
  function petrify(l) {
    const u=materialAt(l/w.extent);
    if(rows && u>min(hip,foot) && u<max(hip,foot)) {
      const h=(u-hip)/(foot-hip);
      const end=.696+.045*(1-h);
      return .82*ease(stoneTime,end,end-.061);
    }
    const tail=ease(u,.72,1);
    const t=sealTime(u,stonePath.at(u*stonePath.length,d));
    const shrink=ease(stoneTime,.18,.57);
    return 1.15*(1-.59*ease(u*w.extent,57,73))*(1-shrink*(.26+.2*tail))*ease(stoneTime,t,t-.106);
  }
  function sealTime(u,v) {
    // At rest each link has a partner in the stone. The step front
    // follows the slope, while the two jambs close up toward the head.
    const step=.534+.023*(v.x+9.9);
    const arch=.738+.052*ease(v.y,3.8,8)+.025*ease(u,.13,0);
    return mix(mix(arch,step,ease(v.x,-1.7,-3.63)),.705,ease(u,.72,1));
  }
  function finalRib(l,x,y,z,p,r) {
    if(l<1||Math.round(l-flow-.5)%2!==0||r<.005) return;
    const size=r/1.15, fold=ease(stoneTime,.70-.21*l/w.extent,.36-.16*l/w.extent);
    if(!fold) return;
    const h=(.88+.17*sin((l-flow)*.57))*ease(l,0,4)*ease(l,72,61);
    a.copy(p).addScaledVector(y,r-.04);
    mat.makeBasis(x,y,z).scale(axis.set(size*fold,size*h*fold,size*fold)).setPosition(a);
    fins.setMatrixAt(blades++,mat);
  }
  function fall(f,b,k) {
    const s=b.side, cx=b.cx*.05;
    // Each roll exchanges the upper and lower roads. A joining view
    // can recover the winding from the completed four-move cycles.
    const inverted=upsideDown(b);
    const fallback=inverted ? (s<0?invertedL:invertedR) : (s<0?woundL:woundR);
    const start=f.wboss===b && f.wmode==='open' && dying.side===s ? dying : fallback;
    const rim=start.neck, pole=start.pole||1, sign=pole*s, goal=sign>0?exitR:exitL;
    const H=w.head,R=w.tail;
    const recoil=beat(k,0,.074,.21), gather=ease(k,.048,.367), turn=s*1.57*gather;
    const bank=beat(k,.12,.34,.55), bow=ease(k,.57,.79);
    const X=mix(-4*s,-2,gather), Y=mix(9.5,6.38,gather);
    stonePath=goal; stoneTime=k; flow=start.flow||0;
    w.ending=w.molting=true; w.extent=rim.length; sails.visible=false; blades=0;
    wave.value=mix(rim.length+6,-6,ease(k,.268,.811));
    uniforms.cutA.value.set(0,1,0,0);
    uniforms.cutB.value.set(0,-1,0,19+17*ease(k,.015,.42));
    const unfurl=ease(k,.321,.582);
    const length=goal.length*mix(sign>0 ? .671 : .599,1,unfurl);
    for(let i=0;i<=rim.n;i++) {
      const u=rim.dist[i]/rim.length, v=path[i], from=rim.points[i];
      const tx=from.x+4*s, ty=from.y-9.5;
      const angle=PI*.5+sign*(.095+5.23*u);
      const x=mix(tx*cos(turn)-ty*sin(turn),10.75*cos(angle),gather);
      const y=mix(tx*sin(turn)+ty*cos(turn),5.24*sin(angle),gather);
      const neck=ease(u,.21,0), tip=ease(u,.8,1);
      const settle=ease(k,.212,.445+.14*neck+.022*tip);
      v.set(X+x,Y+y,from.z+bank*(1.74*neck+2*tip));
      v.lerp(goal.at(u*length,d),settle);
      // Seat the last glint *inside* the relief as the radius closes.
      const close=sealTime(u,d), tuck=ease(k,close-.093,close+.005);
      const stair=ease(d.x,-1.85,-3.15);
      v.z=mix(v.z,mix(-1.83,0,stair),tuck);
      v.y-=tuck*(.27+.54*stair);
      v.x+=cx+neck*(.71*s*recoil+sign*bank);
      v.y+=neck*(1.32*pole*recoil+.91*bank+.87*beat(k,.38,.55,.75))-.66*tip*pole*recoil;
      v.z+=neck*recoil*.57;
    }
    const soft=beat(k,.211,.37,.548);
    for(let pass=0;pass<6 && soft;pass++) {
      a.copy(path[0]);
      for(let j=1;j<rim.n;j++) {
        d.lerpVectors(a,path[j+1],.5);
        a.copy(path[j]); path[j].lerp(d,.82*soft);
      }
    }
    H.position.copy(path[0]); R.position.copy(path[rim.n]);
    H.scale=1.18*(1-.23*ease(k,.18,.56));
    H.position.y+=.76*ease(k,.571,.71);
    H.position.z+=1.84*ease(k,.66,.79);
    R.scale=(1-.48*ease(k,.32,.6))*ease(k,.72,.62);
    q.setFromAxisAngle(axis.set(0,1,0),sign*mix(1.34,.02,bow));
    q.multiply(tmp.setFromAxisAngle(axis.set(1,0,0),.17+.15*bow));
    H.quaternion.copy(start.face).slerp(q,ease(k,.056,.41));
    R.quaternion.copy(start.cuff).slerp(tmp.setFromAxisAngle(axis.set(0,1,0),-sign*1.5),ease(k,.074,.42));
    R.quaternion.premultiply(q.setFromAxisAngle(axis.set(0,0,1),sign*5.4*ease(k,.33,.68)));
    w.jaw=mix(start.jaw,-.12,ease(k,.094,.515))+.3*recoil;
    w.crest=mix(start.crest,0,ease(k,.33,.78));
    w.lid=mix(start.lid,1,ease(k,.02,.254)); f.scowl=0;
    seam(); emit(wind(rim.n,cx,sign),sign,0,flow); fins.count=blades;
    uniforms.time.value=k*b.len;
  }
  function play(f,b) {
    if(b.mode==='fallen') return fall(f,b,fallProgress(b));
    w.ending=false;
    const k=progress(b);
    if(b.act===3) {
      if(pose!==b.morph) {
        pose=b.morph;
        openingPose=f.wboss===b && f.wmode==='open' && live.side===-b.side ? live : b.side<0?openRight:openLeft;
      }
      wheel(k,b.cx*.05,b.side);
    }
    else { clear(); fossil(f,b,k,b.cx*.05,b.side); }
    f.scowl=.42*ease(k,0,.12);
    uniforms.time.value=(k-1)*b.len;
  }
  return {play,radius,rib,clear,capture};
}

// Last coil. An already opened save has no time left to play.
const upsideDown=b=>Math.floor(b.turn/4)%2===1;
export const fallProgress=b=>b.crumble>0 ? 1-b.crumble/b.len : 1;

// Give each connected carving one rigid joint. Weld the split normals at
// material boundaries, keeping the two leaves on their own sliding hinges.
function carvings(model) {
  const mesh=model.solid[0],{position:p,skinIndex:skin,_kj}=mesh.attributes;
  const ix=mesh.index.array, links=new Uint32Array(p.count), weld=new Map(),parts=new Map();
  function root(i) {
    while(links[i]!==i) i=links[i]=links[links[i]];
    return i;
  }
  for(let i=0;i<p.count;i++) {
    const key=skin.getX(i)+'/'+p.getX(i)+'/'+p.getY(i)+'/'+p.getZ(i);
    if(!weld.has(key)) weld.set(key,i);
    links[i]=weld.get(key);
  }
  for(let i=0;i<ix.length;i+=3) {
    const r=root(ix[i]);
    links[root(ix[i+1])]=r; links[root(ix[i+2])]=r;
  }
  for(let i=0;i<p.count;i++) {
    const r=root(i);
    if(!parts.has(r)) parts.set(r,{parent:model.joints[skin.getX(i)],index:model.joints.length+parts.size,
      left:Infinity,right:-Infinity,top:-Infinity,bottom:Infinity,z:0,n:0,indices:[]});
    const o=parts.get(r);
    o.left=min(o.left,p.getX(i)); o.right=max(o.right,p.getX(i));
    o.top=max(o.top,p.getY(i)); o.bottom=min(o.bottom,p.getY(i));
    o.n++; o.z+=p.getZ(i); o.indices.push(i);
    skin.setX(i,o.index); _kj.setY(i,o.index);
  }
  for(const o of parts.values()) {
    const {parent,left,right,top,bottom}=o;
    let owner=parent;
    while(owner.parent && !['ramp','frame','wayout','doorL','doorR'].includes(owner.name))
      owner=model.joints.find(j=>j.name===owner.parent);
    o.kind=owner.name;
    let x=(left+right)/2,y=(bottom+top)/2,z=o.z/o.n;
    o.angle=0; o.landing=false; o.rise=0; o.depth=0; o.roll=0; o.cap=false;
    if(parent.name==='ramp') {
      // Put the hinge through the corresponding rib on the incline.
      const backing=right-left>7.5, tread=o.n>500 && !backing;
      if(tread) { x=left+.65; y=top-.36; }
      o.begin=backing ? .50 : .404+.024*x+(tread?0:.036);
      o.end=backing ? .68 : o.begin+.114;
      o.angle=.52; o.rise=backing?0:.4;
    } else if(o.kind==='doorL'||o.kind==='doorR') {
      o.roll=o.n>500 ? 1 : 0;
      x=9.9; y=5.94;
      o.begin=o.roll ? .619 : .583; o.end=o.roll ? .738 : .715; o.depth=1.6;
    } else if(o.kind==='wayout') {
      o.begin=.85; o.end=.91;
    } else if(o.kind==='frame' && bottom<1 && top>6) {
      // The rear slab unfolds as a rigid sheet behind the upper turn.
      o.rear=true; o.begin=.687; o.end=.853;
      o.shift=.3*(9.9-x); o.rise=3.53-y; o.depth=-1.26-z;
    } else if(bottom<1) {
      // Landing and rear wall spread from the belly.
      o.begin=top>6 ? .602 : .536; o.end=top>6 ? .806 : .696;
      o.depth=top>6?3:.4;
      if(top<6) { o.landing=true; o.angle=.12; }
    } else if(bottom>7) {
      o.begin=.717; o.end=.824; o.rise=.72; o.depth=2; o.cap=true;
    } else {
      o.begin=top<5 ? .587 : Math.abs(x-9.9)>1 ? .618 : .675;
      o.end=o.begin+.14; o.rise=-.5; o.depth=.9;
    }
    const world=[x,y,z], at=world.map((v,i)=>v-parent.world[i]);
    o.name='carving'+o.index;
    model.joints.push({name:o.name,parent:parent.name,at,world});
    o.at=at;
  }
  return Array.from(parts.values());
}
export function prepareGate(model,figure,scene,halo,openWay) {
  const parts=carvings(model), f=figure('way-out'), light=halo('#ffd9a0',5);
  light.position.set(9.9,6,-1); f.root.add(light); scene.add(f.root);
  f.root.visible=false; openWay(f,0);
  for(const o of parts) o.j=f.J[o.name];
  const setBands=stoneBands(f.mesh.geometry,parts);
  let crown;
  function show(g,b) {
    const k=fallProgress(b);
    if(crown) crown.value.set(g?k:0,g?g.x*.05:0);
    f.root.visible=!!g && k>.4;
    if(!f.root.visible) return;
    f.root.position.x=g.foot*.05;
    const winding=(upsideDown(b) ? -1 : 1)*(b.side||-1);
    setBands(k,winding);
    for(let i=0;i<parts.length;i++) {
      const o=parts[i], j=o.j;
      if(o.flex) continue;
      const t=ease(k,o.begin,o.end);
      if(o.rear && t>0) {
        j.scale.set(.7+.3*t,t,t);
        j.position.set(o.at[0]+o.shift*(1-t),o.at[1]+o.rise*(1-t),o.at[2]+o.depth*(1-t));
        continue;
      }
      j.scale.setScalar(max(.00001,t)+(o.cap ? .046*beat(k,.785,.824,.86) : 0));
      const rise=o.landing ? (winding>0 ? 1.24 : -1.24) : o.rise;
      j.position.set(o.at[0],o.at[1]+rise*(1-t),o.at[2]+o.depth*(1-t));
      j.rotation.z=t===1 ? 0 : (o.angle-winding*o.roll*3.1)*(1-t);
    }
    const lit=ease(k,.87,.966);
    light.visible=lit>.05; light.scale.setScalar(5*lit);
    openWay(f,ease(k,.888,1));
  }
  show.pair=(T,head,count)=>{ crown=pairCrown(T,head,count,f.mesh.geometry,parts.find(o=>o.cap && o.flex)); };
  return show;
}


// Carve in the gate's bind space. Each vertex goes from the matching
// turn of the serpent to its own place on the original carved surface.
function stoneBands(mesh,parts) {
  const {position:p,color:c}=mesh.attributes;
  const xyz=p.array.slice(), rgb=c.array.slice();
  const moving=parts.filter(o=>o.kind==='frame' && !o.rear);
  const stops=new Float32Array(p.count), layers=new Float32Array(p.count);
  for(const o of moving) {
    o.flex=true;
    o.post=o.top<8 && Math.abs((o.left+o.right)*.5-9.9)>1;
    o.start=o.landing ? .584 : o.cap ? .73 : o.post ? .61 : .678;
    o.finish=o.landing ? .734 : o.cap ? .86 : .793;
    o.last=-1;
    for(const i of o.indices) {
      const x=xyz[3*i]-9.9,y=xyz[3*i+1],z=xyz[3*i+2];
      if(o.landing) {
        // Three courses, separated at the two overhanging lips.
        const level=y<1.6 ? 0 : y<3.19 ? 1 : 2;
        layers[i]=level;
        stops[i]=.593+.024*level-.008*x/2.5;
      } else if(o.cap) stops[i]=.734+.024*(y-7.62)+.008*Math.abs(x);
      else stops[i]=.591+.091*ease(y,4,8)+.012*Math.abs(x);
      if(o.post) o.finish=max(o.finish,stops[i]+.094);
    }
  }
  return function set(k,sign) {
    let dirty=false;
    for(let n=0;n<moving.length;n++) {
      const o=moving[n];
      if(k<o.start) { o.j.scale.setScalar(.00001); continue; }
      o.j.scale.setScalar(1);
      const time=min(k,o.finish);
      if(time===o.last && sign===o.sign)continue;
      const last=o.sign===sign ? o.last : -1;
      o.last=time; o.sign=sign;
      dirty=true;
      for(let j=0;j<o.indices.length;j++) {
        const i=o.indices[j],a=i*3;
        const x=xyz[a]-9.9,y=xyz[a+1],z=xyz[a+2],run=time-stops[i];
        if(o.landing && run>=.081 && last>=stops[i]+.081) continue;
        if(o.post && ((run<=0 && last>=0 && last<=stops[i]) ||
            (run>=.093 && last>=stops[i]+.093))) continue;
        let X,Y,Z,t,tone;
        if(o.landing) {
          const h=layers[i], r=x/2.6;
          // The lower strand doubles back. Seat each lip inside its
          // matching loop before widening it into the original bevel.
          const f=ease(run,0,.052),cy=1.07+1.395*h;
          const bulge=1+.13*(1-min(1,Math.abs(y-cy)/.78));
          const lift=ease(time,.584,.601+.014*h);
          X=mix(x*.65,x*bulge,f); Y=mix(1.07,cy,lift)+.27*r+(y-cy-.03*r)*f;
          Z=mix(-.57+(z+.6)*.58,-.57+(z+.6)*bulge,f);
          t=ease(run,.032,.081); tone=ease(run,.008,.063);
        } else if(o.cap) {
          X=x*.46; Y=8.49+.51*(y-8); Z=.16+.18*(z+2);
          t=ease(run,0,.079); tone=t;
        } else {
          const high=ease(y,5.9,8.35), side=x<0?-1:1;
          const curve=side*(2.44-1.42*high);
          X=mix(curve,x,high); Y=max(4.23,y); Z=-.54;
          // The centre of the jamb follows the vertical turn. Its
          // high end bends over the door with the same radius as the neck.
          if(!o.post) {
            const arc=ease(y,5.65,7.88);
            X=mix(side*2.15,x,arc); Y=mix(max(4.31,y),8-.26*x*x,arc);
            Z=-.73;
          }
          t=ease(run,0,.093); tone=ease(run,.008,.087);
          if(!o.post) { t=ease(time,.678,.793); tone=ease(time,.666,.75);
            Y=mix(4.45,Y,ease(time,.678,.722)); }
        }
        if(t===1)p.setXYZ(i,xyz[a],y,z);
        else p.setXYZ(i,9.9+mix(X,x,t),mix(Y,y,t),mix(Z,z,t));
        const bone=.29+.21*sin(14*y+1.3*x);
        c.setXYZ(i,mix(bone,rgb[a],tone),mix(bone*.35,rgb[a+1],tone),mix(.047,rgb[a+2],tone));
      }
    }
    if(dirty) p.needsUpdate=c.needsUpdate=true;
  };
}


// Project the jaw onto the lower lip, the paired crests onto the wings
// and the brow onto the face of the keystone. Use the actual triangles
// of the cornice, including their vertex paint, for the destination.
function pairCrown(T,head,count,gate,cap) {
  const mesh=head.mesh, g=mesh.geometry, {position:p,skinIndex}=g.attributes;
  const target=new T.BufferAttribute(new Float32Array(p.count*4),4);
  const paint=new T.BufferAttribute(new Uint8Array(p.count*3),3,true);
  const {position, color, skinIndex:joint}=gate.attributes, ix=gate.index.array;
  const triangles=[], cache=new Map();
  const point=i=>new T.Vector3().fromBufferAttribute(position,i);
  for(let n=0;n<ix.length;n+=3) {
    const i=ix[n],j=ix[n+1],k=ix[n+2];
    if(joint.getX(i)!==cap.index) continue;
    const face=new T.Triangle(point(i),point(j),point(k));
    if(face.getArea()>.000001) triangles.push({face,i,j,k});
  }
  const query=new T.Vector3(), hit=query.clone(), best=query.clone(), bary=query.clone();
  const tone=query.clone(), temp=query.clone();
  for(let i=0;i<count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i), id=skinIndex.getX(i);
    const key=id+'/'+x+'/'+y+'/'+z;
    const duplicate=cache.get(key);
    if(duplicate!==undefined) {
      target.copyAt(i,target,duplicate); paint.copyAt(i,paint,duplicate); continue;
    }
    cache.set(key,i);
    let part=head.joints[id];
    while(part.parent!=='skull' && part.parent && part.name!=='skull')
      part=head.joints.find(j=>j.name===part.parent);
    const jaw=part.name==='jaw', horn=part.name.startsWith('crest') || (part.name==='brow' && Math.abs(x)>.65);
    const brow=part.name==='brow' && !horn;
    const u=horn ? x*1.41 : brow ? x*.92 : jaw ? x*2.35 : x*1.58;
    const v=horn ? 8.19+.105*y : jaw ? 7.79+.134*y : 7.96+.237*y;
    query.set(9.9+u,v,-1.23+.085*z);
    let nearest, distance=Infinity;
    for(const tri of triangles) {
      if(tooFar(tri.face,query,distance)) continue;
      tri.face.closestPointToPoint(query,hit);
      const d=query.distanceToSquared(hit);
      if(d<distance) { nearest=tri; best.copy(hit); distance=d; }
    }
    nearest.face.getBarycoord(best,bary);
    tone.fromBufferAttribute(color,nearest.i).multiplyScalar(bary.x);
    tone.addScaledVector(temp.fromBufferAttribute(color,nearest.j),bary.y);
    tone.addScaledVector(temp.fromBufferAttribute(color,nearest.k),bary.z);
    const cue=.644+.039*ease(y,-1,2.4)+.036*ease(z,-1,4)+(horn ? .009 : 0);
    target.setXYZW(i,best.x-9.9,best.y,best.z,cue);
    paint.setXYZ(i,tone.x,tone.y,tone.z);
  }
  g.setAttribute('crown',target); g.setAttribute('stonePaint',paint);
  // One interpolation after the live joint pose for solid, ink and shadow.
  // Both attributes are immutable. Only the progress and origin move.
  const state={value:new T.Vector2()};
  function patch(mat,solid) {
    const compile=mat.onBeforeCompile, key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+'CanyonCrown';
    mat.onBeforeCompile=(shader,renderer)=>{
      compile.call(mat,shader,renderer);
      shader.uniforms.seat=state;
      shader.vertexShader='attribute vec4 crown; attribute vec3 stonePaint; uniform vec2 seat;\n'+shader.vertexShader.replace(
        '#include <skinning_vertex>', `#include <skinning_vertex>
        if(crown.w>0. && seat.x>crown.w) {
          float press=smoothstep(crown.w,.857,seat.x);
          vec3 dst=crown.xyz+vec3(seat.y,0.,0.);
          transformed=mix(transformed,dst,press);
          transformed.x+=.39*crown.x*smoothstep(8.05,8.48,crown.y)*sin(3.14159265*press);
          ${solid ? 'vColor.rgb=mix(vColor.rgb,stonePaint,smoothstep(.15,.92,press)); if(press>.45)vK=0.;' : ''}
        }`);
    };
  }
  patch(mesh.material,true);
  patch(head.look.hulls[0][0].material,false);
  mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  patch(mesh.customDepthMaterial,false);
  return state;
}
