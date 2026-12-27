// node tests/title-check.js BUILD. Measure the rendered rig, including the
// title's ankle joints. Keep the scene running between measured frames.
'use strict';
const {open}=require('./browser.js'), path=require('path');

function measure({second,mute,exitAt}) {
  window.CLOCK=1e6;
  window.menuBeat=()=>mute || time<0 ? null : time*1.5%192;
  let time=-1;
  if(menu.mode!=='title') menu.open('title');
  V.quality.set(3);
  const dt=1/60;
  function step(){ CLOCK+=1000*dt; V.draw3(dt,true); }
  for(let i=0;i<18;i++) step();
  const {watch,me,base,J,glove,banjo,drum,c,NOTES,lights}=window.evening;
  const {T,camera}=c, p=new T.Vector3(), q=new T.Quaternion(), soles={L:[],R:[]};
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
  const events=NOTES.map(([b])=>({b,best:Infinity}));
  const start=second?128:0;
  window.SKIP=true;
  const render=c.screen.render;
  const skip=()=>{}; c.screen.render=skip;
  V.titleOn('begin');
  // Advance the first loop normally so the second includes its handoff.
  let index=0, previous=0, strokes=0, replies=0;
  for(let frame=1;frame<=(start+128)*60;frame++){
    time=frame*dt;
    if(frame===300) JOINED.push(12);
    step();
    if(frame===465 && lights.light[11]<.99) throw Error('lamp 12 stayed dark');
    if(frame===1){
      if(lights.seats.length!==12)throw Error('missing seat');
      for(const r of lights.seats)for(const d of [-1,1])for(const y of [0,1.2]){
        p.set(base+r.x+r.scale*.8*d,y*r.scale,r.z).project(camera);
        test('seat bounds',Math.max(Math.abs(p.x),Math.abs(p.y)),1);
        if(camera.aspect>1.2 ? p.x<-.2 && p.y>.1 : p.y>.56 || p.x<-.14 && p.y>.3)throw Error('seat covers title');
      }
    }
    if(time<start)continue;
    const t=time-start;
    for(const [name,w] of objects){
      const o=w.obj;
      for(const side of ['L','R'])if(w[side])
        test(name+' '+side+' cm',100*glove(J,side,p).distanceTo(side==='L'?w.left:w.right),3);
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
    test('sparks',lights.sparks.count,10);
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
      }else if(e.b>=64 && e.b<=78){
        const stick=(index%2 ? watch.right : watch.left);
        if(!stick.held)continue;
        stick.obj.localToWorld(p.set(0,.185,0));
        drum.worldToLocal(p);
        gap=Math.abs(p.y-.375);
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
      if(e.b>=64 && e.b<=78){
        if(NOTES[index][1]>=.75 && lights.embers.count<2)throw Error('missing embers '+e.b);
      }else if(!lights.sparks.count)throw Error('missing spark '+e.b);
      strokes++;
      if(e.best>.012 || Math.abs(e.ms)>25) errors.set('beat '+e.b,[e.best,e.ms]);
      if(e.ms!=null)test('stroke ms',Math.abs(e.ms),25);
      index++;
    }
  }
  if(strokes!==112 || replies!==14)throw Error('missing beats');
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
  const round=o=>JSON.parse(JSON.stringify(o,(k,v)=>typeof v==='number'?+v.toFixed(5):v));
  return round({strokes,replies,metrics,errors:[...errors].slice(0,14)});
}
async function run(size,second=false,mute=false){
  const before=`window.KEEP=true;window.JOINED=[1,2,3];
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
Promise.all([run('1280x720'),run('390x844'),run('890x780',true,true)]).catch(e=>{console.error(e.message.slice(0,500));process.exit(1);});
