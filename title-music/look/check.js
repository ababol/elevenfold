// CHROME=1 node astra-moves/check.js   (MUTE=1 for the silent clock)
// A pass covers 290 seconds on each of the three layouts. Set FPS=60
// to use the same time step as film.js.
const fs = require('fs'), path = require('path'), root = path.resolve(process.env.ROOT || path.join(__dirname, '../kit'));
const types = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp'};
module.exports = measure;
if (require.main === module) (async () => {
  let pw; try { pw = require('playwright'); } catch { try { pw = require('playwright-core'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); } }

  const b = await pw.chromium.launch(process.env.CHROME === '1' ? {channel: 'chrome'} : process.platform === 'linux' ? {args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']} : {args: ['--use-angle=metal', '--ignore-gpu-blocklist']});
  for (const size of ['1280x720','390x844','890x780']) {
    const [width,height] = size.split('x').map(Number);
    const p = await b.newPage({viewport:{width,height},deviceScaleFactor:1});
    p.on('pageerror', e => { console.error('ERROR',e); process.exitCode = 1; }); await p.addInitScript(() => { window.KEEP = true; Object.defineProperty(navigator, 'getGamepads', {value: () => [], configurable: true, writable: true}); });
    await p.route('**/*', r => { const f = path.join(root, decodeURIComponent(new URL(r.request().url()).pathname)), g = f.endsWith(path.sep) ? path.join(f, 'index.html') : f; if (!g.startsWith(root) || !fs.existsSync(g)) return r.fulfill({status: 404, body: ''}); r.fulfill({path: g, contentType: types[path.extname(g)] || 'application/octet-stream'}); });
    await p.goto('http://s.test/?t=a1'); await p.waitForFunction('window.stage?.menu', null, {timeout: 90000});
    const quiet = () => p.evaluate(() => { const S = stage.screen, r = S.render; S.render = () => {}; for (let i = 0; i < 15; i++) draw(1 / 30); S.render = r; }); await quiet(); await p.keyboard.press('KeyX');
    const result = await p.evaluate(measure,{mute:!!process.env.MUTE,fps:Number(process.env.FPS||30)});
    console.log(size,result.report);
    if (!result.pass) process.exitCode = 1;
    await p.close();
  }
  await b.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });

async function measure({mute,fps}, local) {
  const {blows} = local?.song || await import('/titles/a1/song.js');
  const {glove} = local?.pose || await import('/titles/a1/pose.js');
  const S = stage.screen, render = S.render, {T,sella:{J}} = stage.ctx, me = stage.mod.life.me;
  const {watch,timber,angler} = me.inspect, V = () => new T.Vector3(), dt = 1/fps;
  window.SIM = 0; window.menuBeat = () => mute ? null : SIM*1.5%192;
  S.render = () => {};
  const log = [], failures = [], maxima = new Map(), prev = {}, hands = {L:V(),R:V()}, feet = {}, seen = new Set();
  // Check all four channels, including outlines and hidden mesh variants.
  // Force the same skinning path the renderer uses to initialise its bounds.
  let skins = 0;
  stage.scene.updateMatrixWorld(true);
  stage.scene.traverse(o => {
    if (!o.isSkinnedMesh) return;
    skins++;
    const indices = o.geometry.attributes.skinIndex, bones = o.skeleton.bones;
    for (let i=0;i<indices.count;i++) for (let k=0;k<indices.itemSize;k++) {
      const index = indices.getComponent(i,k);
      if (!bones[index]) {
        const source = stage.ctx.sella.look.hulls.find(([ink])=>ink===o)?.[1] || o;
        throw Error('Invalid skinIndex '+index+' of '+bones.length+' on '+(source.material.name||source.name||o.uuid)+(o.userData.noInk?' outline':'')+' vertex '+i+' channel '+k);
      }
    }
    o.computeBoundingSphere();
    if (!Number.isFinite(o.boundingSphere.radius)) throw Error('Invalid bounds on '+o.name);
  });
  log.push(skins+' skinned meshes checked including outlines');
  const time = () => SIM.toFixed(5)+'s';
  const fail = why => { if (failures.length<15) failures.push(time()+' '+why); };
  let scene = '', lastBlow = 0, beats = [], count = 0, held = '';
  function peak(label,value,limit=Infinity) {
    if (!Number.isFinite(value)) return fail(label+' invalid');
    if (!maxima.has(label) || value>maxima.get(label).value)
      maxima.set(label,{value,limit,at:time(),scene});
  }
  // Measure both translation and rotation. An unmoving pivot alone
  // would miss a spinning log or a rod waving about a fixed grip.
  // Chord length keeps near-identical rotations accurate at high frame rates.
  function angle(a,b) {
    const sign = a.dot(b)<0 ? -1 : 1;
    return 4*Math.asin(Math.min(1,Math.hypot(a.x-sign*b.x,a.y-sign*b.y,a.z-sign*b.z,a.w-sign*b.w)/2));
  }
  function sample(name,pos,quat,held,visible=true) {
    const old = prev[name];
    if (visible && old?.visible && !held) {
      peak('free m/s '+name,old.p.distanceTo(pos)*fps,1e-6);
      if (quat) peak('free rad/s '+name,angle(old.q,quat)*fps,1e-5);
    }
    const now = prev[name] ??= {p:V(),q:new T.Quaternion()};
    now.visible = visible; now.p.copy(pos); if (quat) now.q.copy(quat);
  }
  // Follow the raw mesh itself through the two changes of parent. Its
  // model-space nose points along +x. The cooked variants share that frame.
  const {byWater,things} = me.inspect, carp = watch.fish.obj, twig = watch.stick.obj;
  const raw = things.meal.children[0], last = {p:V(),q:new T.Quaternion(),size:V()};
  let colours;
  raw.traverse(o=>{ if (o.material?.name==='cloth') colours=o.geometry.attributes.color.array; });
  const fresh = colours.slice();
  function colourChange() {
    let delta = 0;
    for (let i=0;i<fresh.length;i++) delta+=Math.abs(colours[i]-fresh[i]);
    return delta/fresh.length;
  }
  const visible = obj => { for (;obj;obj=obj.parent) if (!obj.visible) return false; return true; };
  const degrees = 180/Math.PI, distances = {line:0,hand:0,stick:0};
  // Sample the centre of the painted open mouth on the posed face.
  // Its UV is fixed even while the eyelids and mouth canvas change.
  let lips;
  stage.ctx.sella.root.traverse(o=>{
    if (o.material?.name!=='face') return;
    const {index,attributes:{uv}} = o.geometry;
    for (let i=0;i<(index?.count||uv.count);i+=3) {
      const ids = [i,i+1,i+2].map(j=>index?index.getX(j):j);
      const triangle = ids.map(j=>V().set(uv.getX(j),uv.getY(j),0));
      // Skip the back seam and collapsed UVs along the chin.
      if (triangle.some(v=>Math.abs(v.x-.5)>.06 || Math.abs(v.y-649/768)>.06)) continue;
      const bary = T.Triangle.getBarycoord(V().set(.5,649/768,0),...triangle,V());
      if (!bary || Math.min(bary.x,bary.y,bary.z)<0) continue;
      lips = () => {
        const v = V();
        ids.forEach((j,k)=>v.addScaledVector(o.getVertexPosition(j,V()),bary.getComponent(k)));
        return o.localToWorld(v);
      };
      break;
    }
  });
  let cooked=false, colourChecks=0;
  function checkGold(model,stageName){
    const sum=V();
    let count=0, bad=0;
    model.traverse(o=>{
      if(!o.isMesh || o.userData.noInk) return;
      const a=o.geometry.attributes.color;
      for(let i=0;i<a.count;i++){
        const r=a.getX(i),g=a.getY(i),b=a.getZ(i);
        sum.x+=r; sum.y+=g; sum.z+=b; count++;
        if(!(r>g && g>b)) bad++;
      }
    });
    sum.divideScalar(count);
    log.push(time()+' '+stageName+' linear RGB '+sum.toArray().map(x=>x.toFixed(4)).join(' ')+
      ' out of order '+bad+'/'+count);
    if(bad || !(sum.x>sum.y && sum.y>sum.z)) fail(stageName+' fish colour');
    colourChecks++;
  }
  let eaten=0;
  let owner = 'line', meals = 0, lastBite = 0, fingers = 0, portion = 0, bites = 0, brown = 0;
  function water() {
    const on = byWater.on, fish = watch.fish, meal = watch.meal, stick = watch.stick;
    const held = fish.L || fish.R || meal.L || meal.R, supported = stick.L || stick.R;
    if (me.rod>=1 && !watch.rod.L && !watch.rod.R) fail('rod released early');
    if (me.spit>=1 && me.spit<=8 && !supported) fail('stick released early');
    if (supported) {
      // Measure the actual glove against the finite shaft, even after
      // the second hand has left the meal and during the return to grass.
      const side = stick.L?'L':'R', hand = twig.worldToLocal(hands[side].clone());
      const distance = Math.hypot(hand.x,hand.z,hand.y-T.MathUtils.clamp(hand.y,-.12,.78))*100;
      peak('shaft to glove cm '+side,distance,3);
      if (on==='stick') peak('meal via stick to glove cm '+side,distance,3);
    }
    if (on==='line' && !angler.prey.visible) {
      if (me.off || fingers) fail('fish disappeared before release');
      owner=on;
      return;
    }
    const model = things.meal.children[things.portion];
    if (!visible(model) || things.meal.children.filter(o=>o.visible).length!==1) fail('fish visibility');
    if (on==='bowl') {
      peak('bones scale error',model.getWorldScale(V()).distanceTo(V().setScalar(byWater.size)),1e-5);
      if(!byWater.sinking && carp.getWorldPosition(V()).y>.22) fail('bones above embers');
      if (owner==='stick') {
        if (me.bite!==3 || things.portion!==2 || !supported) fail('meal not delivered from stick after three bites');
        log.push(time()+' bones in bowl');
        meals++; eaten=fingers=lastBite=portion=0;
      }
      owner=on;
      return;
    }
    const pos = raw.getWorldPosition(V()), rot = raw.getWorldQuaternion(new T.Quaternion()), scale = raw.getWorldScale(V());
    if (on==='line') {
      const hook = things.fish.getWorldPosition(V());
      peak('hook to fish nose cm',hook.distanceTo(raw.localToWorld(V().set(.104,0,0)))*100,.1);
      if (held) fingers++;
      if (me.catch===1 && !held) fail('fish not gripped on line');
    }
    if (on==='hand' && (!held || !me.off || angler.prey.visible)) fail('fish not held between hook and stick');
    if (on==='stick') {
      if (!supported || carp.parent!==twig) fail('meal without held skewer');
      const seat = twig.localToWorld(V().set(0,byWater.mount,0));
      peak('meal to stick cm',seat.distanceTo(pos)*100,.1);
      peak('meal rotation on stick deg',carp.getWorldQuaternion(new T.Quaternion()).angleTo(twig.getWorldQuaternion(new T.Quaternion()))*degrees,.01);
      if (me.toast>0 && me.toast<1) {
        const change = colourChange();
        if (me.spit!==4 || change<brown) fail('fish changing colour away from fire or cooling');
        brown=change;
      }
      if(me.toast===1 && !cooked){
        checkGold(model,'cooked');
        cooked=true;
      }
      if (me.bite!==lastBite) {
        if (me.bite===1) {
          const change = colourChange();
          log.push(time()+' cooked fish mean colour change '+change.toFixed(5));
          if (!(change>=brown && brown>.02)) fail('fish did not brown over the fire');
        }
        log.push(time()+' bite '+me.bite);
        if (me.bite!==lastBite+1 || me.toast<.99) fail('bite before cooking or out of sequence');
        lastBite=me.bite;
      }
      if (me.eat<.36 && me.eat+dt/1.05>=.36) {
        if (me.open<.97 || me.lift<.99) fail("bite outside open mouth");
        // SkinnedMesh updates its inverse bind matrix here, even with rendering paused.
        stage.scene.updateMatrixWorld(true);
        const mouth = lips(), v = V();
        log.push(time()+' bite '+me.bite+' lip local mm '+model.worldToLocal(mouth.clone()).toArray().map(x=>Math.round(x*1000)).join(' '));
        let nearest = Infinity;
        // Measure the piece being bitten, just before it is removed.
        const before=things.meal.children[me.bite===1?0:1];
        before.traverse(o=>{
          if (!o.isMesh || o.userData.noInk) return;
          for (let i=0;i<o.geometry.attributes.position.count;i++)
            nearest=Math.min(nearest,mouth.distanceTo(o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld)));
        });
        peak('meal vertex to lips cm bite '+me.bite,nearest*100,3);
        bites++;
      }
      if (eaten!==things.bites) {
        if (things.bites!==eaten+1 || things.bites!==me.bite || me.open<.99 || me.lift<.99)
          fail('fish changed outside open mouth at bite '+me.bite);
        eaten=things.bites;
        checkGold(model,'after bite '+eaten);
        log.push(time()+' bite '+eaten+' mesh change, mouth '+me.open.toFixed(3)+' lift '+me.lift.toFixed(3));
      }
      if (portion!==things.portion) {
        if (things.portion!==portion+1) fail('meal skipped a portion');
        portion=things.portion;
        log.push(time()+' meal '+(portion===1?'half':'bones'));
      }
    }
    if (held && (fish.L && stick.L || fish.R && stick.R || meal.L && stick.L || meal.R && stick.R)) fail('same hand on fish and stick');
    if (owner!==on) {
      if (on==='hand') {
        brown=0; cooked=false;
        if (colourChange()!==0) fail('fish already cooked on line');
      }
      if (on==='hand' && (owner!=='line' || !fingers) || on==='stick' && (owner!=='hand' || !held)) fail('fish handoff without contact');
      const label = owner+' to '+on, cm = 100*pos.distanceTo(last.p), angle = degrees*rot.angleTo(last.q), size = scale.distanceTo(last.size);
      log.push(time()+' fish '+label+' frame change '+cm.toFixed(5)+' cm, '+angle.toFixed(5)+' deg, scale '+size.toFixed(7));
      peak(label+' position cm',cm,.75);
      peak(label+' turn deg',angle,2);
      peak(label+' size',size,1e-5);
    }
    distances[on]++;
    peak('fish size error',scale.distanceTo(V().setScalar(byWater.size)),1e-5);
    last.p.copy(pos); last.q.copy(rot); last.size.copy(scale); owner=on;
  }
  // Project the reappearing log and Sella through the same level lens.
  // Depth-test both silhouettes at a finer pitch than the film, including
  // gaps between the knees. Ignore grass and decorative outlines.
  const body=stage.ctx.sella.root, camera=stage.ctx.camera.position;
  function exposure(object,centre,occluders) {
    stage.scene.updateMatrixWorld(true);
    const f=(camera.z-centre.z)*640, width=320;
    const px=v=>160+f*((v.x-camera.x)/(camera.z-v.z)-(centre.x-camera.x)/(camera.z-centre.z));
    const py=v=>160+f*((v.y-camera.y)/(camera.z-v.z)-(centre.y-camera.y)/(camera.z-centre.z));
    function raster(group) {
      const buf=new Float32Array(width*width).fill(-Infinity);
      group.traverse(o=>{
        if (!o.isMesh || o.userData.noInk || !visible(o)) return;
        const {index,attributes:{position}}=o.geometry, v=V();
        const pts=Array.from({length:position.count},(_,i)=>{
          o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);
          return [px(v),py(v),v.z];
        });
        const get=i=>pts[index?index.getX(i):i];
        for(let i=0;i<(index?.count||position.count);i+=3){
          const [x,y,z]=get(i),[u,v,b]=get(i+1),[h,k,c]=get(i+2);
          const d=(u-x)*(k-y)-(h-x)*(v-y);
          if(Math.abs(d)<1e-8)continue;
          for(let j=Math.max(0,Math.ceil(Math.min(y,v,k)));j<=Math.min(width-1,Math.max(y,v,k));j++)
            for(let a=Math.max(0,Math.ceil(Math.min(x,u,h)));a<=Math.min(width-1,Math.max(x,u,h));a++){
              const s=((a-x)*(k-y)-(j-y)*(h-x))/d, t=((u-x)*(j-y)-(v-y)*(a-x))/d;
              if(s<0||t<0||s+t>1)continue;
              const n=j*width+a;
              buf[n]=Math.max(buf[n],z+s*(b-z)+t*(c-z));
            }
        }
      });
      return buf;
    }
    const pile=raster(object), other=occluders.map(raster);
    let exposed=0,total=0;
    for(let i=0;i<pile.length;i++) if(Number.isFinite(pile[i])) {
      total++; if(other.every(buf=>buf[i]<=pile[i])) exposed++;
    }
    return {exposed,total};
  }
  function refill(){
    const {exposed,total}=exposure(timber.log,timber.stack,[body]);
    log.push(time()+' stack refill exposed samples '+exposed+'/'+total);
    if(!total || exposed) fail('stack log visible at refill '+exposed+'/'+total);
    refills++;
  }
  function checkHalves(){
    for(const name of ['halfL','halfR']){
      const half=watch[name].obj, centre=half.localToWorld(V().set(.035,.14,0));
      const {exposed,total}=exposure(half,centre,[body,timber.block,timber.axe,watch.banjo.obj,watch[name==='halfL'?'halfR':'halfL'].obj]);
      minimum(name+' visible at rest %',100*exposed/total,50);
    }
  }
  let refills=0, hadLog=true, landed=false;
  const minima=new Map();
  function minimum(key,value,limit=0){
    if (!Number.isFinite(value)) fail(key+' invalid');
    if (!minima.has(key) || minima.get(key).value>value)
      minima.set(key,{value,limit,at:time(),scene});
  }
  // Sole vertices are rigidly attached to the added ankles. Evaluate
  // the actual support vertices in the title's shore profile.
  const soles={L:[],R:[]}, base=me.inspect.base;
  body.traverse(o=>{
    if(o.material?.name!=='cloth')return;
    const {position,skinIndex}=o.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const n=skinIndex.getX(i), bone=o.skeleton.bones[n];
      if ((bone===J.footL||bone===J.footR) && position.getY(i)<.022)
        soles[bone.name.slice(-1)].push(V().fromBufferAttribute(position,i).applyMatrix4(o.skeleton.boneInverses[n]));
    }
  });
  const point=V(),camp=me.inspect.camp.position;
  // Include the little shoot that protrudes beyond the shaft's radius.
  const twigs=[];
  things.stick.traverse(o=>{
    if(!o.isMesh || o.userData.noInk) return;
    const pos=o.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const v=twig.worldToLocal(o.localToWorld(V().fromBufferAttribute(pos,i)));
      if(Math.hypot(v.x,v.z)>.024) twigs.push(v);
    }
  });
  // Pose the visible skin, including both moving hair locks. Use the full
  // handle capsule and stepped cylinders around the stump, roots and shoots.
  const surfaces={head:[],torso:[],'upper arm':[],forearm:[],glove:[]}, haft=new T.Matrix4(), tip=V();
  const far=camp.x>timber.spot.x?'L':'R';
  const blade=new T.Box3(V().set(-.02,.37,-.045),V().set(.02,.48,.105));
  body.traverse(o=>{
    if(!o.isSkinnedMesh || o.userData.noInk) return;
    const {skinIndex}=o.geometry.attributes;
    for(const i of new Set(o.geometry.index.array)){
      const bone=o.skeleton.bones[skinIndex.getX(i)];
      if(bone===J.head || o.material.name==='hair') surfaces.head.push({o,i});
      else if(bone===J.chest || bone===J.hips) surfaces.torso.push({o,i});
      else if(bone===J['arm'+far]) surfaces['upper arm'].push({o,i}); // includes the rolled cuff
      else if(bone===J['fore'+far]){
        // The glove shares the forearm joint. Split at the wrist in bind space.
        const part=o.geometry.attributes.position.getY(i)<.705?'glove':'forearm';
        surfaces[part].push({o,i});
      }
    }
  });
  const pickups=new Set();
  function pickupClearance(){
    const t=SIM%128, start=t<80?54.5:86.5;
    if(t<start || t>start+1.5) return;
    const windowStart=Math.floor(SIM/128)*128+start;
    pickups.add(windowStart);
    stage.scene.updateMatrixWorld(true);
    haft.copy(timber.axe.matrixWorld).invert();
    const gap=(r,y,radius,top)=>Math.max(0,r-radius)**2+Math.max(0,y-top)**2;
    for(const [part,samples] of Object.entries(surfaces)){
      if(!samples.length) fail('no '+part+' vertices');
      const arm=part!=='head' && part!=='torso';
      let handle=Infinity, block=Infinity, iron=Infinity;
      for(const {o,i} of samples){
        o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld);
        tip.copy(point).applyMatrix4(haft);
        if(arm) iron=Math.min(iron,blade.distanceToPoint(tip));
        tip.y-=T.MathUtils.clamp(tip.y,-.096,.394);
        handle=Math.min(handle,tip.lengthSq());
        const r=Math.hypot(point.x-timber.spot.x,point.z-timber.spot.z);
        const y=point.y;
        block=Math.min(block,gap(r,y,.445,.015),gap(r,y,.285,.06),gap(r,y,.225,.10),
          gap(r,y,.19,.14),gap(r,y,.17,.28),gap(r,y,.112,.335));
      }
      // The glove deliberately grips the haft through the return and release.
      if(part!=='glove' || me.work>=7.35)
        minimum(windowStart+'s '+part+' to handle cm',100*(Math.sqrt(handle)-.022));
      if(arm) minimum(windowStart+'s '+part+' to blade cm',100*iron,.1);
      minimum(windowStart+'s '+part+' to block cm',100*Math.sqrt(block),.1);
    }
  }
  function clearance(){
    pickupClearance();
    if(!hadLog && timber.log.visible) refill();
    hadLog=timber.log.visible;
    if(timber.state!=='fall') landed=false;
    if(!landed && timber.state==='fall' && !timber.falling){
      checkHalves();
      landed=true;
    }
    if(me.mode==='sit') for(const side of ['L','R']){
      const foot=J['foot'+side];
      foot.updateWorldMatrix(true,false);
      let low=Infinity;
      for(const v of soles[side]){
        point.copy(v).applyMatrix4(foot.matrixWorld);
        const edge=3.08+.085*Math.sin(.33*(point.x-base));
        const ground=-Math.max(0,point.z-edge+.19)*(1+Math.max(0,point.z-edge)*1.6);
        low=Math.min(low,point.y-ground);
      }
      minimum('seated sole above shore cm '+side,100*low,-.1);
    }
    if(me.spit || !minima.has('stick to bowl cm')){
      // Enclose the ring and bowl by separate solid cylinders. Include
      // the twig radius, the crook in its shaft and the sampling interval.
      twig.updateWorldMatrix(true,false);
      let bowl=Infinity,ring=Infinity;
      for(let i=0;i<=180;i++){
        point.set(0,i*.005-.12,0).applyMatrix4(twig.matrixWorld).sub(camp);
        const r=Math.hypot(point.x,point.z);
        bowl=Math.min(bowl,Math.hypot(Math.max(0,r-.338),Math.max(0,point.y-.295)));
        ring=Math.min(ring,Math.hypot(Math.max(0,r-.382),Math.max(0,point.y-.135)));
      }
      bowl-=.027; ring-=.027;
      for(const v of twigs){
        point.copy(v).applyMatrix4(twig.matrixWorld).sub(camp);
        const r=Math.hypot(point.x,point.z);
        bowl=Math.min(bowl,Math.hypot(Math.max(0,r-.338),Math.max(0,point.y-.295))-.003);
        ring=Math.min(ring,Math.hypot(Math.max(0,r-.382),Math.max(0,point.y-.135))-.003);
      }
      minimum('stick to bowl cm',100*bowl);
      minimum('stick to stones cm',100*ring);
    }
  }
  const parked = new Map();
  try {
    for (let i=1;i<=290*fps;i++) {
      window.SIM = i/fps;
      draw(dt);
      const b = SIM*1.5%192, cut = me.task==='chop', impact = cut && lastBlow<1 && me.blow===1;
      const current = me.mode+'/'+(me.task||'-'), occupied = Object.keys(watch).filter(n=>watch[n].L||watch[n].R).join('+');
      if (current!==scene || occupied!==held) {
        if (cut && !scene.endsWith('/chop')) { beats = blows(b); feet.L = feet.R = null; }
        if (!cut && beats.length) { fail('missing axe beats '+beats.join(',')); beats=[]; }
        scene=current; held=occupied;
        log.push(time()+' '+scene+' '+held);
      }
      if (impact) {
        const at = beats.shift(), off = (b-at)/1.5, edge = timber.axe.localToWorld(V().set(0,.42,.105));
        const depth = timber.top+.28-edge.y, radius = Math.hypot(edge.x-timber.spot.x,edge.z-timber.spot.z);
        count++;
        log.push(time()+' *axe beat '+b.toFixed(4)+' expected '+at?.toFixed(2)+' off '+(off*1000).toFixed(2)+'ms depth '+(depth*100).toFixed(2)+'cm');
        if (!(Math.abs(off)<=dt+1e-6 && depth>0 && depth<.1 && radius<.075)) fail('axe beat or edge');
      }
      lastBlow=me.blow;
      for (const side of ['L','R']) {
        const hand = glove(J,side,V());
        if (i>1) peak('hand step m '+side,hand.distanceTo(hands[side]));
        hands[side].copy(hand);
        if (cut) {
          const foot = J['foot'+side].getWorldPosition(V());
          feet[side] ??= foot.clone();
          peak('planted drift m '+side,foot.distanceTo(feet[side]),.003);
          if (!watch.axe[side]) fail('axe missing '+side);
        }
      }
      water(); clearance();
      for (const [name,w] of Object.entries(watch)) {
        const obj = w.obj;
        for (const side of ['L','R']) if (w[side]) {
          const food = name==='fish' || name==='meal';
          const point = food ? carp.localToWorld(V().copy(byWater.grip)) : side==='L' ? w.left : w.right;
          if (!visible(obj)) fail(name+' hidden in '+side);
          seen.add(name);
          peak('gap cm '+name+' '+side,hands[side].distanceTo(point)*100,3);
        }
        // The split opens only on the frame driven by the blade. The
        // fish after threading is carried by the stick.
        const driven = w.L || w.R || w.free || name==='float' && (watch.rod.L||watch.rod.R) || impact && name.startsWith('half');
        if (name==='fish' || name==='meal') {
          // A fish on the line or skewer is constrained even when her
          // second hand has let go. Gravity drives the bones into the coals.
          const attached = byWater.sinking || byWater.on==='line' || watch.fish.L || watch.fish.R ||
            byWater.on==='stick' && (watch.stick.L||watch.stick.R);
          sample(name,obj.getWorldPosition(V()),obj.getWorldQuaternion(new T.Quaternion()),driven||attached,visible(obj));
        } else {
          sample(name,obj.position,obj.quaternion,driven,obj.visible);
          if (!driven && ['stick','rod','axe','banjo','float','bow'].includes(name)) {
            if (!parked.has(name)) parked.set(name,{p:obj.position.clone(),q:obj.quaternion.clone()});
            const home = parked.get(name);
            peak('rest position cm '+name,home.p.distanceTo(obj.position)*100,.001);
            peak('rest angle deg '+name,angle(home.q,obj.quaternion)*degrees,.001);
          }
        }
      }
      const fishing = watch.rod.L||watch.rod.R;
      sample('line tip',angler.tip,null,fishing);
      sample('line knot',angler.tied,null,fishing);
    }
  } finally { S.render = render; }
  for (const key of Object.keys(watch)) if (key!=='float' && key!=='bow' && !seen.has(key)) fail(key+' never held');
  if(pickups.size!==4) fail('missing pickup clearance window');
  if(refills!==4) fail('expected four covered refills, got '+refills);
  for(const [name,{value,limit,at,scene}] of minima) {
    const line=name+' '+value.toFixed(5)+' at '+at+' '+scene;
    if(value<limit) failures.push(line);
    log.push(line);
  }
  if (meals!==3) fail('expected three complete meals, got '+meals);
  if(colourChecks!==12) fail('missing fish colour readings');
  if (bites!==9) fail('expected nine bites, got '+bites);
  log.push('fish frames '+JSON.stringify(distances));
  if (count!==20) fail('expected 20 axe blows in two rounds, got '+count);
  for (const [name,{value,limit,at,scene}] of maxima) {
    const line = name+' '+value.toFixed(6)+' at '+at+' '+scene;
    if (value>=limit) failures.push(line);
    log.push(line);
  }
  log.unshift((mute?'mute':'song')+' '+fps+' fps');
  log.push(failures.length?'FAILED\n'+failures.join('\n'):'PASS');
  return {pass:!failures.length,report:log.join('\n')};
}
