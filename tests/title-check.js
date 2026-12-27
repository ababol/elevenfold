// node tests/title-check.js BUILD. Measure the rendered rig, including the
// title's ankle joints. Keep the scene running between measured frames.
'use strict';
const {open}=require('./browser.js'), path=require('path');

async function measure({second,mute,exitAt}) {
  window.CLOCK=1e6;
  window.menuBeat=()=>mute || time<0 ? null : time*1.5%192;
  let time=-1;
  if(menu.mode!=='title') menu.open('title');
  V.quality.set(3);
  const dt=1/60;
  function step(elapsed=dt){ CLOCK+=1000*elapsed; V.draw3(elapsed,true); }
  for(let i=0;i<18;i++) step();
  const {watch,me,base,J,glove,banjo,drum,camp,c,NOTES,lights}=window.evening;
  const {T,camera}=c, p=new T.Vector3(), q=new T.Quaternion(), soles={L:[],R:[]};
  const {music,bench}=lights, {mesh,players,flights}=music;
  if(bench.count || bench.visible)throw Error('empty garden has a seat');
  window.SKIP=true;
  const render=c.screen.render;
  const skip=()=>{}; c.screen.render=skip;
  // Check a live arrival before filling the garden. Wait for the actual rigs.
  JOINED.push(1,9);
  async function load(){
    for(let i=0;i<600;i++){
      step(.1);
      if(JOINED.every(n=>players[n]))return;
      await new Promise(resolve=>setTimeout(resolve,30));
    }
    throw Error('missing players '+JOINED.filter(n=>!players[n]));
  }
  await load();
  for(let i=0;i<24;i++)step(.1);
  if(bench.count!==1 || !bench.visible || lights.light[8]<.99)throw Error('arrival');
  if(lights.stage.some(v=>Math.abs(v.y)>.015))throw Error('floating lamp');
  for(let n=2;n<=12;n++)if(n!==9)JOINED.push(n);
  await load();
  for(let i=0;i<24;i++)step(.1);
  const {phrases}=await import('/title/notes.js');
  const real=Performance.prototype.now.bind(performance);
  let cost=0, frames=0;
  for(const name of ['begin','stroke','player','draw']){
    const fn=music[name];
    music[name]=(...args)=>{
      const start=real();
      fn(...args);
      cost+=real()-start;
      if(name==='draw')frames++;
    };
  }
  const moon=c.group.children.find(o=>o.geometry?.type==='CircleGeometry');
  if(!moon)throw Error('moon missing');
  const resources=[mesh,mesh.geometry,mesh.material,mesh.material.uniforms.sheet.value];
  const disposed=new Set();
  for(const o of resources)o.addEventListener('dispose',()=>disposed.add(o));
  c.sella.root.traverse(o=>{
    if(o.material?.name!=='cloth') return;
    const {position,skinIndex}=o.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const n=skinIndex.getX(i), bone=o.skeleton.bones[n];
      if((bone===J.footL || bone===J.footR) && position.getY(i)<.022)
        soles[bone.name.slice(-1)].push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(o.skeleton.boneInverses[n]));
    }
  });
  const errors=new Map(), metrics={}, objects=Object.entries(watch);
  function test(key,v,max){
    if(!Number.isFinite(v))throw Error(key+' not finite');
    if(!metrics[key] || metrics[key][0]<v)metrics[key]=[v,time];
    if(v>max)errors.set(key,metrics[key]);
  }
  for(const [,o] of objects){o.p=p.clone();o.q=q.clone();}
  for(const side of ['L','R'])if(!soles[side].length)throw Error('missing sole '+side);
  // Sella rests on beats 62,64,77,78 during the two exchanges.
  if(NOTES.some(([b])=>[62,64,77,78].includes(b)))throw Error('unexpected transfer note');
  // Compare to triangles in instrument space, independently of the IK
  // targets. The mallets are rigid skinned islands, each with its own bind.
  const surfaces={banjo:[],left:[],right:[]}, V3=()=>new T.Vector3(), near=V3(), local=V3();
  function triangles(root,sticks){
    root.traverse(o=>{
      if(!o.isSkinnedMesh || o.userData.noInk)return;
      const {index,attributes:{position,skinIndex}}=o.geometry;
      const points=Array.from({length:position.count},(_,i)=>{
        const v=V3().fromBufferAttribute(position,i);
        return sticks?v.applyMatrix4(o.skeleton.boneInverses[skinIndex.getX(i)]):v;
      });
      for(let j=0;j<index.count;j+=3){
        const i=index.getX(j), name=sticks?o.skeleton.bones[skinIndex.getX(i)].name:'banjo';
        if(!surfaces[name])continue;
        const tri=new T.Triangle(points[i],points[index.getX(j+1)],points[index.getX(j+2)]);
        const box=new T.Box3().setFromPoints([tri.a,tri.b,tri.c]);
        // Only the strings and pegs move in the banjo's local frame.
        const live=!sticks && (o.material.name==='line' || box.max.y>.4);
        const ids=live?[i,index.getX(j+1),index.getX(j+2)]:null;
        if(live)box.expandByScalar(.012);
        surfaces[name].push({tri,box,ids,o});
      }
    });
  }
  triangles(banjo.root,false); triangles(drum,true);
  // Closest triangle search. Visit the nearer bounding box first.
  function tree(list){
    const box=new T.Box3();
    for(const f of list)box.union(f.box);
    if(list.length<10)return {box,list};
    const s=box.getSize(V3()), k=s.x>s.y && s.x>s.z?'x':s.y>s.z?'y':'z';
    list.sort((a,b)=>a.box.min[k]-b.box.min[k]);
    const n=list.length>>1;
    return {box,left:tree(list.slice(0,n)),right:tree(list.slice(n))};
  }
  for(const name in surfaces)surfaces[name]=tree(surfaces[name]);
  const liveTri=new T.Triangle();
  function closest(node,best){
    if(node.box.distanceToPoint(local)>best)return best;
    if(node.list){
      for(const f of node.list){
        if(f.box.distanceToPoint(local)>best)continue;
        let tri=f.tri;
        if(f.ids){
          tri=liveTri;
          f.o.getVertexPosition(f.ids[0],tri.a);
          f.o.getVertexPosition(f.ids[1],tri.b);
          f.o.getVertexPosition(f.ids[2],tri.c);
        }
        best=Math.min(best,tri.closestPointToPoint(local,near).distanceTo(local));
      }
      return best;
    }
    const l=node.left,r=node.right;
    return l.box.distanceToPoint(local)<r.box.distanceToPoint(local)
      ? closest(r,closest(l,best)):closest(l,closest(r,best));
  }
  function surface(name,object,point){
    object.worldToLocal(local.copy(point));
    test(name+' surface cm',closest(surfaces[name],Infinity)*100,6);
  }
  // Recover the painted eye and lip centres from the deformed face's UVs.
  let face;
  const ribbons=[];
  c.sella.root.traverse(o=>{
    if(o.material?.name==='face')face=o;
    if(o.material?.name!=='cloth')return;
    const {index,attributes:{skinIndex}}=o.geometry;
    const ids=new Map(), tris=[];
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),d=index.getX(i+2);
      if(![a,b,d].some(j=>o.skeleton.bones[skinIndex.getX(j)].name.startsWith('sway_scarf')))continue;
      for(const j of [a,b,d])if(!ids.has(j))ids.set(j,V3());
      tris.push(new T.Triangle(ids.get(a),ids.get(b),ids.get(d)));
    }
    if(!ids.size)return;
    const boxes=new Map(), attr=o.geometry.attributes;
    for(const i of ids.keys())for(let j=0;j<4;j++){
      if(!attr.skinWeight.getComponent(i,j))continue;
      const k=skinIndex.getComponent(i,j), bone=o.skeleton.bones[k];
      if(!boxes.has(bone))boxes.set(bone,new T.Box3());
      boxes.get(bone).expandByPoint(V3().fromBufferAttribute(attr.position,i).applyMatrix4(o.skeleton.boneInverses[k]));
    }
    ribbons.push({o,ids:[...ids],tris,boxes:[...boxes]});
  });
  function marker(x,y){
    const {index,attributes:{uv}}=face.geometry;
    for(let i=0;i<index.count;i+=3){
      const ids=[i,i+1,i+2].map(j=>index.getX(j));
      const points=ids.map(j=>V3().set(uv.getX(j),uv.getY(j),0));
      if(points.some(v=>Math.abs(v.x-x/768)>.1))continue;
      const w=T.Triangle.getBarycoord(V3().set(x/768,y/768,0),...points,V3());
      if(!w || Math.min(w.x,w.y,w.z)<0)continue;
      const v=V3(), tmp=V3();
      return ()=>{
        v.setScalar(0);
        for(let j=0;j<3;j++)v.addScaledVector(face.getVertexPosition(ids[j],tmp),w.getComponent(j));
        return face.localToWorld(v);
      };
    }
    throw Error('missing face sample');
  }
  const eyes=[marker(244,481),marker(523,481)], lips=marker(384,643);
  const ray=new T.Ray(), hit=V3(), a=V3(), b=V3(), mask=new T.Box3(V3().set(-.04,.133,-.05),V3().set(.04,.49,.024));
  let covered=0;
  const bounds=new T.Box3(), transformed=new T.Box3();
  function aim(point){
    ray.origin.copy(camera.position);ray.direction.subVectors(point,ray.origin).normalize();
    return point.distanceTo(ray.origin);
  }
  // Test in screen space, allowing no overlap even if the drum is behind
  // the banjo. Sum of the three intersections bounds the area from above.
  const tools=[watch.left.obj,watch.right.obj,drum], corners=V3();
  const drumBox=new T.Box3(V3().set(-.265,0,-.129),V3().set(.265,.282,.129));
  const mask2=new T.Box3(), banjoBox=new T.Box3(), faceBox=new T.Box3(), screen=new T.Matrix4();
  function projectBox(o,box,out){
    o.updateWorldMatrix(true,false);
    screen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);
    out.makeEmpty();
    for(let i=0;i<8;i++){
      corners.set((i&1?box.min:box.max).x,(i&2?box.min:box.max).y,(i&4?box.min:box.max).z);
      out.expandByPoint(corners.applyMatrix4(screen));
    }
  }
  const cheek=marker(384,475), tip=V3();
  function clearView(){
    const held=watch.banjo.L || watch.banjo.R;
    if(held){
      projectBox(banjo.root,surfaces.banjo.box,banjoBox);
      const centre=cheek(), half=1/((camera.position.z-centre.z)*Math.tan(camera.fov*Math.PI/360));
      faceBox.min.copy(centre).project(camera);
      faceBox.max.copy(faceBox.min);
      faceBox.expandByVector(corners.set(.18*half/camera.aspect,.19*half,1));
    }
    let area=0;
    for(const o of tools){
      if(o!==drum){
        o.localToWorld(tip.set(0,.233,0));
        for(const mark of features){
          aim(mark());
          // Allow 5.2 cm of wrap and 3.8 cm around the eye or lips.
          test('mallet over feature cm',100*(.09-ray.distanceToPoint(tip)),0);
        }
      }
      if(!held)continue;
      projectBox(o,o===drum?drumBox:surfaces[o.name].box,mask2);
      if(mask2.intersectsBox(faceBox))throw Error('drum or stick over face '+time);
      mask2.min.z=banjoBox.min.z;
      mask2.max.z=banjoBox.max.z;
      mask2.intersect(banjoBox).getSize(corners);
      area+=corners.x*corners.y;
    }
    if(held){
      banjoBox.getSize(corners);
      test('banjo covered %',100*area/(corners.x*corners.y),9.9999);
    }
  }
  const features=[...eyes,lips];
  function sight(){
    for(const eye of eyes){
      const dist=aim(eye());
      for(const side of ['L','R']){
        glove(J,side,a);
        if(ray.distanceToPoint(a)<.052 && a.distanceTo(ray.origin)<dist)throw Error('glove on eye '+time);
      }
      banjo.root.worldToLocal(a.copy(ray.origin));
      banjo.root.worldToLocal(b.copy(ray.direction).add(ray.origin));
      ray.set(a,b.sub(a).normalize());
      if(ray.intersectBox(mask,hit) && hit.distanceTo(a)<dist)throw Error('neck on eye '+time);
    }
    const distance=aim(lips());
    let blocked=false;
    for(const {o,ids,tris,boxes} of ribbons){
      bounds.makeEmpty();
      for(const [bone,box] of boxes)bounds.union(transformed.copy(box).applyMatrix4(bone.matrixWorld));
      if(!ray.intersectBox(bounds,hit) || hit.distanceTo(ray.origin)>distance)continue;
      for(const [i,v] of ids)o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);
      for(const tr of tris)if(ray.intersectTriangle(tr.a,tr.b,tr.c,false,hit) && hit.distanceTo(ray.origin)<distance){blocked=true;break;}
    }
    covered=blocked?covered+dt:0;
    test('scarf s',covered,.15001);
  }
  function band(){
    if(lights.seats.length!==12)throw Error('missing seat');
    // The local box surrounds both end caps. The stone rim is 38.2 cm
    // from the centre of the fire, a little farther out than the bowl.
    const fire=drum.worldToLocal(camp.getWorldPosition(V3()));
    const clearance=Math.hypot(Math.max(0,Math.abs(fire.x)-.265),Math.max(0,Math.abs(fire.z)-.129))-.382;
    if(clearance<.30)throw Error('drum too close to fire');
    test('clear grass cm',clearance*100,Infinity);
    // Whether the musicians themselves can be seen: tests/title-band.js
  }
  // Check visible instances, not just the stroke queue. Project the ink
  // from its world matrix independently of the paths in the animation.
  const due=new Map(), firstSeen=new Set(), mat=new T.Matrix4(), pos=V3(), scl=V3();
  const maskMoon=V3(), faces=Array.from({length:13},()=>V3()), counts=new Uint8Array(15);
  for(const [b,h] of NOTES){
    const who=b>=110 && b<126?14:b>=65 && b<=76?13:0;
    if(who!==13 || h>=.75)due.set(who*192+b,h);
  }
  // Independent landmarks on the bound models, in millimetres from a joint.
  const markers=[null,['pick4',126,-54,-25],['fold6',0,120,87],['flute',-608,-109,28],
    ['tapR1',55,-37,71],['handR',65,-79,117],['pick4',0,0,0],['horn',541,20,525],
    ['stepCourse',0,0,0],['base',278,1003,106],['cello',205,760,-20],
    ['horn',-410,-306,185],['jaw',-13,101,164]];
  const centres=[[0,150,35],[38,201,74],[-36,237,11],[-32,209,53],[14,215,67],
    [-16,227,23],[4,200,85],[26,213,35],[125,128,28],[8,206,69],[-27,272,-14],
    [-1,218,14],[-21,196,48]];
  for(let n=1;n<=12;n++)for(let b=0;b<192;b+=16)
    for(const [beat,h] of phrases[n])due.set(n*192+b+beat,h);
  const lastShown=new Float64Array(13), traces=new Map();
  let fewest=99;
  function written(t){
    counts.fill(0);
    const ar=camera.aspect, lens=2*Math.tan(camera.fov*Math.PI/360);
    moon.getWorldPosition(maskMoon).project(camera);
    for(let i=0;i<13;i++){
      const actor=i?players[i]:c.sella;
      const v=actor.J.head.localToWorld(faces[i].fromArray(centres[i]).multiplyScalar(.001));
      const radius=.213*actor.root.scale.x/((camera.position.z-v.z)*lens);
      v.project(camera);v.z=radius;
    }
    let count=0;
    for(const f of flights){
      if(!(f.slot>=0))continue;
      if(f.slot!==count++ || f.slot>=mesh.count)throw Error('invalid note instance');
      const key=f.who*192+f.beat;
      mesh.getMatrixAt(f.slot,mat);mat.decompose(pos,q,scl);
      if(!scl.x || !(mesh.geometry.attributes.tone.getW(f.slot)%1))throw Error('invisible note '+key);
      if(t<127.999 && t>f.beat/1.5-.02 && !firstSeen.has(key)){
        if(due.get(key)!==f.high)throw Error('unexpected note '+key);
        firstSeen.add(key);
        const ms=Math.abs(t-f.beat/1.5)*1000;
        test('note ms',ms,16.67);

        if(f.who>0 && f.who<=12){
          const ref=f.who===6 && f.beat%16===6?['pick0',0,0,0]:markers[f.who];
          players[f.who].J[ref[0]].localToWorld(a.fromArray(ref,1).multiplyScalar(.001));
          test('birth '+f.who,a.distanceTo(f.start)*100,6);
          // Nerys's mouth is inside her face. Only the ink starts at its rim.
          if(f.who===12){
            const v=pos.clone().project(camera), mask=faces[12];
            test('lip edge',Math.hypot((v.x-mask.x)*ar,v.y-mask.y)/2-mask.z,.019);
          }else test('ink cm '+f.who,a.distanceTo(pos)*100,6);
        }
        if(!f.who)test('banjo birth cm',banjo.joints.strum.localToWorld(a.set(0,0,.016)).distanceTo(pos)*100,3);
        if(f.who===14){
          let gap=Infinity;
          for(let j=0;j<lights.windows.count;j++){
            lights.windows.getMatrixAt(j,mat);
            gap=Math.min(gap,a.setFromMatrixPosition(mat).distanceTo(pos));
          }
          test('window birth cm',100*gap,1);
        }
        if(f.who===13){
          const l=watch.left.obj.localToWorld(a.set(0,.233,0)).distanceTo(pos);
          const r=watch.right.obj.localToWorld(a.set(0,.233,0)).distanceTo(pos);
          test('drum birth cm',100*Math.min(l,r),.1);
        }
      }
      counts[f.who]++;
      const r=.45*scl.x/((camera.position.z-pos.z)*lens);
      pos.project(camera);
      const x=.5+.5*pos.x,y=.5-.5*pos.y;
      const prior=traces.get(key);
      if(prior && t-prior.t>0 && t-prior.t<.017)
        test('step '+(f.who===0?'lead':'others'),Math.hypot((x-prior.x)*ar,y-prior.y),Infinity);
      traces.set(key,{x,y,t});
      if(ar>1.2?x+r/ar>.05 && x-r/ar<.4 && y+r>.08 && y-r<.45:
        x-r/ar<.43 && y-r<.35 || x-r/ar<.73 && x+r/ar>.08 && y+r>.08 && y-r<.22)
        throw Error('note over menu '+t);
      if(Math.hypot((pos.x-maskMoon.x)*ar,pos.y-maskMoon.y)/2<r+.086)throw Error('note over moon '+t);
      for(const v of faces)if(Math.hypot((pos.x-v.x)*ar,pos.y-v.y)/2<r+v.z)test('face '+f.who,1000*(r+v.z-Math.hypot((pos.x-v.x)*ar,pos.y-v.y)/2),0);
    }
    if(count!==mesh.count)throw Error('stray notes');
    test('lead notes',counts[0]+counts[13]+counts[14],7);
    let total=0;
    for(let i=1;i<=12;i++){
      test('guest notes',counts[i],3);
      total+=counts[i];
      if(counts[i])lastShown[i]=t;
      test('absent s',t-lastShown[i],11);
    }
    fewest=Math.min(fewest,total);
    test('band notes',total,9);
    test('shortfall',4-total,0);
  }
  const lastHead=p.clone();
  const events=NOTES.map(([b])=>({b,best:Infinity}));
  const start=second?128:0;
  time=0;V.titleOn('begin');
  // Only fast-forward the unmeasured lead-in on the silent page.
  // The handoff and all three measured rounds still run at 60 Hz.
  let index=0, previous=0, strokes=0, replies=0;
  if(!second){step(0);written(0);}
  for(let frame=0;frame<(start+128)*60;){
    const stride=second && frame>=8*60 && frame<120*60 ? 6 : 1;
    frame+=stride;
    time=frame*dt;
    step(stride*dt);
    if(frame===1)band();
    if(time<start)continue;
    const t=time-start;
    if(!second && t>=4.07 && t<=4.46)
      test('brace cm',100*glove(J,me.x<0?'L':'R',a).y,7);
    J.head.getWorldPosition(p);
    if(me.mode==='sit' && previous){
      test('head speed',p.distanceTo(lastHead)*60,1);
      const axis=J.head.getWorldPosition(new T.Vector3()).sub(J.hips.getWorldPosition(new T.Vector3())).normalize().applyQuaternion(c.sella.root.quaternion.clone().invert());
      test('lean',Math.asin(Math.abs(axis.x))*180/Math.PI,24);
    }
    lastHead.copy(p);
    sight();
    clearView();
    for(const [name,w] of objects){
      const o=w.obj;
      for(const side of ['L','R'])if(w[side]){
        surface(name,o,glove(J,side,p));
        test(name+' '+side+' cm',100*glove(J,side,p).distanceTo(side==='L'?w.left:w.right),3);
      }
      o.getWorldPosition(p);o.getWorldQuaternion(q);
      if(previous && !w.L && !w.R && !w.held){
        test('free mm',p.distanceTo(w.p)*1000,.001);
        test('free radians',q.angleTo(w.q),.00001);
      }
      w.p.copy(p);w.q.copy(q);w.held=w.L||w.R;
    }
    previous=1;
    for(const side of ['L','R']){
      const foot=J['foot'+side];
      foot.updateWorldMatrix(true,false);
      let low=Infinity;
      for(const v of soles[side]){
        p.copy(v).applyMatrix4(foot.matrixWorld);
        const edge=3.08+.085*Math.sin(.33*(p.x-base));
        const ground=-Math.max(0,p.z-edge+.19)*(1+Math.max(0,p.z-edge)*1.6);
        low=Math.min(low,p.y-ground);
      }
      test('sole high '+side+' cm',low*100,2);
      test('sole low '+side+' cm',-low*100,0);
    }
    written(t);
    for(const joint of [J.head,J.footR,J.footL,J.foreR,J.foreL]){
      joint.getWorldPosition(p);
      if(joint===J.head)p.y+=.38;
      p.project(camera);
      test('frame',Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z)),1);
    }
    const e=events[index];
    if(!e)continue;
    const delta=t-e.b/1.5;
    if(Math.abs(delta)<.134){
      let gap;
      if(e.b>=110 && e.b<126){
        if(delta>.022){
          if(!lights.windows.count)throw Error('missing answer '+e.b);
          replies++;index++;
        }
        continue;
      }else if(e.b>=65 && e.b<=76){
        const stick=(index%2 ? watch.left : watch.right);
        if(!stick.held)continue;
        stick.obj.localToWorld(p.set(0,.233,0));
        drum.worldToLocal(p);
        gap=Math.abs(p.y-.322);
        if(Math.abs(p.x)>.17 || Math.abs(p.z)>.079)gap+=.1;
      }else{
        if(me.play<.999)continue;
        glove(J,me.x<0?'R':'L',p);
        banjo.joints.strum.worldToLocal(p);
        gap=Math.hypot(p.x,p.y,p.z-.016);
      }
      if(gap<e.best){e.best=gap;e.ms=delta*1000;}
    }
    if(delta>=.134){
      if(e.b>=65 && e.b<=76){
        if(NOTES[index][1]>=.75 && lights.embers.count<2)throw Error('missing embers '+e.b);
      }
      strokes++;
      if(e.best>.012 || Math.abs(e.ms)>25) errors.set('beat '+e.b,[e.best,e.ms]);
      if(e.ms!=null)test('stroke ms',Math.abs(e.ms),25);
      index++;
    }
  }
  test('notes cost ms',cost/frames,.2);
  const missing=[...due.keys()].filter(k=>!firstSeen.has(k));
  if(missing.length)errors.set('missing notes',missing.slice(0,20));
  if(strokes!==108 || replies!==14)throw Error('missing beats');
  // Hold a beat, then try the stationary illustration on a fresh timeline.
  const snapshot=()=>mesh.instanceMatrix.array.slice(0,16*mesh.count);
  const same=before=>before.length===16*mesh.count && before.every((v,i)=>v===mesh.instanceMatrix.array[i]);
  if(!mute){
    const paused=snapshot();
    step();
    if(!same(paused))throw Error('notes moved while paused');
  }
  c.still=true;
  music.begin(5);music.draw();
  const still=snapshot();
  music.begin(5);music.draw();
  if(!same(still) || mesh.count<1 || mesh.count>2)throw Error('still notes');
  c.still=false;
  // Leave from a different action in each layout, including the silent one.
  for(let i=0;i<exitAt*60;i++){time+=dt;step();}
  V.titleOn('play');
  for(let i=0;i<103;i++){
    if(i===46 || i===102){c.screen.render=render;window.SKIP=false;}
    time+=dt;step();
    window.SKIP=true;c.screen.render=skip;
  }
  if(Math.abs(camera.position.z+5.04)>.01)throw Error('camera missed glasshouse');
  c.screen.render=render;window.SKIP=false;
  c.group.removeFromParent();
  if(mesh.parent || disposed.size!==resources.length)throw Error('note resources leaked');
  const round=o=>JSON.parse(JSON.stringify(o,(k,v)=>typeof v==='number'?+v.toFixed(5):v));
  return round({strokes,replies,fewest,notes:firstSeen.size,metrics,errors:[...errors].slice(0,14)});
}
async function run(size,second=false,mute=false){
  const before=`window.KEEP=true;window.JOINED=[];
    for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const f=WebGL2RenderingContext.prototype[k];
      WebGL2RenderingContext.prototype[k]=function(...args){if(!window.SKIP) f.apply(this,args);};
    }`;
  const {page,bad,close}=await open(path.resolve(process.argv[2]),{size,before});
  try{
    const r=await page.evaluate(measure,{second,mute,exitAt:second?78:size.startsWith('390')?42.25:33});
    console.log(size,JSON.stringify(r),bad.slice(0,2));
    if(r.errors.length || bad.length)process.exitCode=1;
  }finally{await close();}
}
const started=Date.now();
Promise.all([run('1280x720'),run('390x844'),run('890x780',true,true)]).then(()=>console.log('Three pages in',Date.now()-started,'ms')).catch(e=>{console.error(e.message.slice(0,500));process.exit(1);});
