// The same skull, tongue, crest and bell ride all three trains.
// Distances here, like the water rig, are in metres from the nape.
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
  function rest(phase,mode,side) {
    const r={neck:line(),tail:line(),face:quat(),cuff:quat()};
    let first=true;
    w.record=n=>{ (first?r.neck:r.tail).save(n); first=false; };
    w.reset({phase,mode,side,cx:0,t:99,length:99});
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
    w.molting=false; wave.value=-20; seal.value=0; sails.visible=false;
  }
  function radius(l) {
    return 1.15*(1-.59*ease(l,mix(26,57,swell),mix(34,73,swell)));
  }
  function rib(l,index,x,y,z,p,r) {
    bones.instanceMatrix.array[index*16+15]=l;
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
  function capture(n,offset,b) {
    const part=offset===0?live.neck:live.tail;
    part.save(n);
    for(let i=0;i<=n;i++)part.points[i].x-=b.cx;
    live.face.copy(w.head.quaternion); live.cuff.copy(w.tail.quaternion);
    live.jaw=w.jaw; live.crest=w.crest; live.lid=w.lid; live.side=b.side;
  }
  function play(f,b) {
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
