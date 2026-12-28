// Exercise the recorded controls against the same rules as the films.
const fs = require('fs'), vm = require('vm'), read = f => fs.readFileSync(f,'utf8');
const extra = require('../repo/levels/09/level.json').rules.map(s=>'<script src="'+s+'"></script>').join('');
const files = read('repo/core/index.html').replace('{{rules}}',extra).matchAll(/src="(rules\/.*?\.js)"/g);
const rules = Array.from(files, ([,p])=>read((fs.existsSync('repo/levels/09/'+p)?'repo/levels/09/':'repo/core/')+p)).join('\n');
const env = {...require('./rig.cjs').env,console, matchMedia:()=>({matches:true}), setTimeout:()=>0, performance, navigator:{},
  localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, document:{addEventListener(){}},
  addEventListener(){}, panel(){}, won(){}, throughPortal(){}, keyName:k=>k};
// Take every rigid vertex from the exported hand. Run the actual silver
// deformation once, before the rig is posed, then keep joint-local points.
function digitGeometry({T,rig}) {
  const bytes=fs.readFileSync('repo/levels/09/aurora/ivory.glb'), len=bytes.readUInt32LE(12);
  const model=JSON.parse(bytes.toString('utf8',20,20+len));
  const attr=(idx,ArrayType,n)=>{
    const a=model.accessors[idx], view=model.bufferViews[a.bufferView];
    const off=bytes.byteOffset+28+len+view.byteOffset+(a.byteOffset||0);
    return new T.BufferAttribute(new ArrayType(bytes.buffer,off,n*a.count),n);
  };
  rig.root.updateMatrixWorld(true);
  const joints=model.skins[0].joints.map(index=>{
    const name=model.nodes[index].name;
    rig.J[name].name=name;
    return {name,world:rig.J[name].getWorldPosition(new T.Vector3()).toArray()};
  });
  const result={};
  const source=read('repo/levels/09/view/ivory.js');
  const kit=read('repo/core/view/kit.js').split('/* ---------- shapes')[0];
  const paint=vm.runInNewContext((kit+source.split('function shutter')[0]+'\nquicksilver')
    .replace(/^import .*$/gm,'').replaceAll('export ',''),{T});
  for(const {attributes:a} of model.meshes[0].primitives) {
    const position=attr(a.POSITION,Float32Array,3), ids=attr(a.JOINTS_0,Uint8Array,4);
    const _kj=new T.BufferAttribute(new Float32Array(2*position.count),2);
    for(let i=0;i<ids.count;i++) _kj.setY(i,ids.getX(i));
    const attributes={position,_kj,normal:attr(a.NORMAL,Float32Array,3),color:attr(a.COLOR_0,Float32Array,3)};
    paint({mesh:{geometry:{attributes}},joints})(1,0,0);
    for(let i=0;i<position.count;i++){
      const {name,world:[x,y,z]}=joints[ids.getX(i)];
      if(/^d[0-4][0-2]$/.test(name)) (result[name]??=[]).push(position.getX(i)-x,position.getY(i)-y,position.getZ(i)-z);
    }
  }
  if(Object.keys(result).length!==15) throw Error('missing digit mesh');
  return result;
}
env.verts=digitGeometry(env);
env.window = env;
vm.runInNewContext(rules+'\n'+require('./rig.cjs').source+read('show/scenes.js')+`
// Project the entire mesh at 29 m and look for a separating line between
// neighbours. The line can lean with the fan, even when the tips touch
// the same horizontal coordinates as the heels in another row.
function bounds(d,cx,tilt) {
  let left=Infinity, right=-Infinity;
  for(const {j} of d.parts) {
    const pts=verts[j.name], m=j.matrixWorld.elements;
    for(let i=0;i<pts.length;i+=3) {
      const x=pts[i], y=pts[i+1], z=pts[i+2];
      const u=m[0]*x+m[4]*y+m[8]*z+m[12]-cx;
      const depth=m[2]*x+m[6]*y+m[10]*z+m[14];
      const v=m[1]*x+m[5]*y+m[9]*z+m[13]-5;
      const screen=(u+tilt*v)*29/(29-depth);
      if(screen<left) left=screen;
      if(screen>right) right=screen;
    }
  }
  return {left,right};
}
function catchTest(offsets) {
  held.clear(); reset(); state='play'; devJump('boss2'); devBoss(2);
  const g=magnets.find(g=>g.x===5310);
  boss.x=g.x+100; boss.call=99; turnTo('bare'); boss.t=.5;
  for(const f of boss.fingers) Object.assign(f,{mode:'stuck',x:g.x+offsets[f.n],to:g.x+offsets[f.n],y:GROUND_Y,t:.65+f.n*.48,k:1});
  updatePose(boss);
  const order=rig.digits.slice().sort((a,b)=>offsets[a.i]-offsets[b.i]);
  if(!energise(g)) throw Error('missed catch');
  let overlaps=0, gap=Infinity;
  for(let frame=0;frame<TUNE.boss.jam[1]*60;frame++){
    updatePose(boss); rig.root.updateMatrixWorld(true);
    let margin=Infinity;
    for(const camera of [-6,0,6]){
      for(let j=1;j<5;j++){
        const a=order[j-1], b=order[j];
        const slope=d=>(d.pins[0].x-d.pins[3].x)/Math.max(1,d.pins[3].y-d.pins[0].y);
        const angle=(slope(a)+slope(b))*.5, cx=g.x/20+camera;
        const clearance=k=>bounds(b,cx,k).left-bounds(a,cx,k).right;
        margin=Math.min(margin,Math.max(clearance(0),clearance(angle)));
      }
    }
    if(boss.fingers[0].k<1) overlaps+=+(margin<=0);
    else gap=Math.min(gap,margin);
    stepMagnets(1/60); stepBoss(1/60);
  }
  console.log('Catch',offsets,'pull overlaps at 60 Hz',overlaps,'held clearance',gap.toFixed(3));
  if(overlaps>3 || !(gap>=.15 && Number.isFinite(gap))) throw Error('dart outlines too close');
}
for(const places of [[-80,-40,0,40,80],[80,40,0,-40,-80],[0,105,-122,48,-55],[-365,76,15,209,-115],[160,40,120,0,80]]) catchTest(places);
const played=new Set();
function inspectGesture(b) {
  const d=rig.digits, m=d[2], limb=q=>q.pins[3].clone().sub(q.pins[0]);
  const straight=q=>{
    const a=q.pins;
    return limb(q).length()/(a[1].distanceTo(a[0])+a[2].distanceTo(a[1])+a[3].distanceTo(a[2]));
  };
  if(b.phase===2 && ['throw','bare','held'].includes(b.mode)) {
    if(b.fingers[2].mode!=='on') return;
    if(![0,1,3].some(i=>b.fingers[i].mode==='on')) throw Error('last dart');
  }
  const neighbors=[d[0],d[1],d[3]], axis=limb(m).normalize();
  const rel=limb(m).length()-Math.max(...neighbors.map(q=>limb(q).dot(axis)));
  const rise=limb(m).y-Math.max(0,...neighbors.map(q=>limb(q).y));
  const alone=straight(m)>.94 && neighbors.every(q=>straight(q)<.89);
  if(alone || rise>1.8 || rel>2 && straight(m)>.94) {
    throw Error('isolated middle finger in '+b.phase+' '+b.mode+' at '+b.t);
  }
}
function verify(b) {
  inspectGesture(b);
  if(b.mode==='play') played.add(b.run);
  if(gate?.open && rig.root.visible) throw Error('hand left in gateway');
  const close=(a,c)=>{if(!(Math.abs(a-c)<.002)) throw Error(b.mode+' '+a+' != '+c);};
  for(const d of rig.digits) {
    const f=b.fingers[d.i];
    if(!Number.isFinite(d.tip.length())) throw Error('bad tip');
    if(b.mode==='play'||b.mode==='chord'||b.mode==='stuck'&&b.phase===3) {
      const [a,m,h,z]=d.pins;
      if(z.y>=h.y || z.y>=m.y) throw Error('upward tip '+d.i+' '+b.mode+' '+b.t);
      if(b.hole===4-d.i && b.mode==='stuck' && (d.tip.y<2.5 || h.z<z.z || m.z<h.z))
        throw Error('unfolded hole '+b.hole);
    }
    if(f.mode==='fly' && f.k<.13) {
      // The first travel must stay on the last attached joint's tangent.
      close(d.tip.distanceTo(d.start.clone().addScaledVector(d.axis,1.35*f.k/.13)),0);
    }
    if(b.phase===2 && f.mode==='stuck') {
      close(d.tip.x,f.x/20); close(d.tip.y,(GROUND_Y-f.y)/20);
    }
    if(b.mode==='held' && b.t>.72) close(d.tip.y,craneHeight(b.jam)-1.04);
    if(b.mode==='held' && b.phase===2 && f.k===1) {
      close(d.tip.y,craneHeight(b.jam)-1.04);
      if(Math.abs(d.tip.x-b.jam.x/20)>2.5) throw Error('missed plate');
    }
    for(const k of keys) if(k.n===4-d.i && k.struck && k.struck<.08) {
      close(d.tip.x,k.x/20); close(d.tip.y,0);
    }
  }
  if(bareNow()){
    rig.J.palm.updateWorldMatrix(true,false);
    const gem=new T.Vector3(0,0,2.16).applyMatrix4(rig.J.palm.matrixWorld);
    close(gem.x,b.x/20); close(gem.y,b.hover/20); close(gem.z,0);
  }
}
function replay(name,run,hz,stop) {
  const sc=SCENES[name],dt=1/hz;
  held.clear(); state='ready'; reset(); state='play'; devJump(sc.jump); sc.start();
  if(run>=0){
    const rnd=Math.random;
    Math.random=()=>boss.mode==='float'?(run+.1)/5:rnd();
  }
  const hits=[];
  for(let i=0;i<sc.seconds*hz;i++){
    sc.step(i*dt,dt);
    if(!stop) freeze=0;
    const before=boss.hits;
    step(dt); updatePose(boss); verify(boss);
    if(p.hurt>0 || p.hp<K.maxHp) throw Error(name+' hit at '+i*dt+' run '+run);
    if(before!==boss.hits) hits.push((i*dt).toFixed(2));
  }
  if(hits.length!==(name==='end'?1:2)) throw Error(name+' missed '+hits+' in '+boss.mode);
  if(name==='end' && !gate?.open) throw Error('gate');
  console.log(name,run,hz,stop?'pauses':'continuous',hits.join(', '));
}
for(const [hz,stop] of [[120,false],[60,true],[120,true]]) {
  for(const n of ['one','two','end']) replay(n,-1,hz,stop);
  for(let run=0;run<RUNS.length;run++) replay('three',run,hz,stop);
}
// Catch each dart at a different point. Check continuity at the instant
// the rules switch modes, including when a quick volley forces a release.
function interrupt(phase,at,finish,playerX=5310) {
  const sc=SCENES[['one','two','three'][phase-1]];
  held.clear(); reset(); state='play'; devJump(sc.jump); sc.start();
  devBoss(phase); boss.call=99; p.x=playerX;
  if(phase===1) boss.turn=2;
  let caught=false;
  for(let i=0;i<1100;i++) {
    const b=boss;
    const mode=phase===2?['throw','bare']:['stuck'];
    if(!caught && mode.includes(b.mode) && (b.t>=at || b.mode==='bare' && at<5)) {
      const g=magnets.find(g=>readyCrane(g) && LEVEL.pull(g));
      if(g) {
        const before=rig.digits.map(d=>d.tip.clone());
        energise(g); caught=true; updatePose(b);
        for(const d of rig.digits) if(d.tip.distanceTo(before[d.i])>.03)
          throw Error('catch jump '+phase+' '+d.i+' '+at);
      }
    }
    if(finish && bareNow()) {
      b.hits=LEVEL.hits[phase-1]-1; hitCore(); finish=false;
    }
    p.hp=K.maxHp; p.safe=2; stepMagnets(1/60); stepBoss(1/60); updatePose(b); verify(b);
    if(caught && (b.mode==='idle' || gate?.open)) return;
    if(at>5 && b.mode==='free' && b.t>.88) return;
  }
  throw Error('missing release '+phase);
}
for(const phase of [1,2,3]){
  interrupt(phase,.01,true); interrupt(phase,.34,false); interrupt(phase,9,false);
}
for(const t of [.11,.47,.74,.98,1.31,1.77,2.13,2.7]) interrupt(2,t,true);
interrupt(2,9,false,5460);
for(let hole=0;hole<5;hole++) for(const catchIt of [true,false]) {
  reset();state='play';devJump('boss3'); SCENES['hole'+hole].start();
  const g=magnets.find(g=>g.x===5310);
  for(let i=0;i<(catchIt?810:510);i++){
    if(catchIt && i===132 && !energise(g)) throw Error('no chord catch');
    stepMagnets(STEP);stepBoss(STEP);updatePose(boss);verify(boss);
  }
}
calmBoss();
for(let i=0;i<120;i++){boss.lit=i/120;updatePose(boss);}
turnTo('roar');
for(let i=0;i<115;i++){stepBoss(1/60);updatePose(boss);verify(boss);}
if(!RUNS.every(r=>played.has(r))) throw Error('missing run');
console.log('All runs, holes and releases passed');
console.log('Interruptions, timeout, wake and three blows passed');
`,env);
