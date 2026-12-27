// What the wood does in the second and third part of the fight against the Root Hydra (models by Astra; the rules are in rules/breath.js).
//   part 2: the trees bow towards it, slabs of the road float on columns of wind
//   part 3: the trunks close over the road like the ribs of a breathing chest
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {M, figure} from './models.js';
import {flat, prepare} from './flat.js';
import {loadGlb} from './glb.js';
import {X, Y, S, rnd, clamp01, lerp, smooth} from './kit.js';

const {sin, cos, PI, abs, exp, min, max} = Math, soft = t => { t = clamp01(t); return t * t * (3 - 2 * t); };
const FILES = ['slab-a', 'slab-b', 'slab-c'], v1 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export async function loadPhases() {
  await loadGlb({...Object.fromEntries(FILES.map(n => [n, {url: `wood/${n}.glb`, kinds: {'*': 'enamel'}}])), 'lung-rib': {url: 'wood/lung-rib.glb', kinds: {'*': 'bark'}}, 'lung-fold': {url: 'wood/lung-fold.glb', joints: false, exact: true}});
  for (const n of FILES) prepare(M[n]);
}
export const changing = b => b.phase > 1 && b.mode === 'roar'; // the hydra goes into its next part
const firstBreath = t => smooth(.55, 2.85, t) + .53 * smooth(1.9, 3.1, t) * (1 - smooth(3.3, 4.2, t)); // the wood bends along with the first change
const follow = (a, b, rate, dt) => a + (b - a) * (1 - exp(-rate * dt));

/* ---------- the wood round the fight ---------- */
const DEG=PI/180, BREAK=5.8, ROCK=1.84, DIP=.034, DRIFT=.04;
const PAIR_DELAY=.142, SIDE_DELAY=.109, WAVE=.5, SKIN_LAG=.143;
const RELEASE=2.2, OUTWARD=.83, LOOSEN=.61;
const LEAN = [10.6, 14, 17, 20, 23, 26], TALL = [10.25, 12.59, 15.43, 18.9, 21, 24], DEEP = [-16, -14, -12, -11, -10, -9], NEAR = [0, 0, 0, 0, 0.65, 2.1], FOOT = [5, 10, 14.4, 18, 21, 24], FOOTZ = [-11, -9, -8, -8.4, -8.5, -8.7], THICK = [1.21, 1.16, 1.21, 1.33, 1.43, 1.58], LOW = [0, 4.9, 1.2, 0, 0.4, 0], SLOTS = [-9.62, -4.92, 2.1, 8.48];
const arch = (i, side, k, to) => { const t = k * PI / 12; return to.set(side * LEAN[i] * (cos(t) - 0.018), -1.05 + TALL[i] * sin(t), DEEP[i] + 2 * (1 - cos(t)) - NEAR[i] * cos(t) ** 4); };
export function createPhases({scene, shared, halo, wood}) {
  const activeSlabs=[], slabs3 = [], root = new T.Group(); scene.add(root); let ribs = null, folds, stripes, shut = 0, full = 0, frame = 0, lastBoss=null, lastPhase=0, head=0, pending=0; const swell = {value: 0}, glow = {value: 0};
  const mid = X((LEVEL.grates.filter(g => g.boss)[1] || {x: BOSS_HOME}).x);
  /* the lung */
  function build() {
    ribs = []; folds = []; root.position.x = mid;
    for (const side of [-1, 1]) { const row = []; for (let i = 0; i < 6; i++) { const f = figure('lung-rib'), mat = f.meshes[0].material; mat.color.set('#b9c6e6'); f.meshes[0].castShadow = false; f.meshes[0].frustumCulled = false; root.add(f.root); const rib={f,i,side,close:0,lag:WAVE*(5-i)/5+(side>0?.033:0),
        delay:i*PAIR_DELAY+(side>0?SIDE_DELAY:0),
        seam:Array.from({length:7},()=>new T.Vector3()),
        joints:[1,2,3,4,5,6].map(n => f.J['rib' + n])};
      row.push(rib); ribs.push(rib);
      if (i) { const src = M['lung-fold'].solid[0], g = src.clone(), m = new T.Mesh(g, skin); m.frustumCulled = false; m.layers.set(1); root.add(m); folds.push({m, g, rest: src.attributes.position, i, a: row[i - 1], b: rib, fresh:true}); } } }
    stripes = SLOTS.map(x => { const o = new T.Mesh(new T.PlaneGeometry(1.5, 15).rotateX(-PI / 2), beam); o.position.set(x, 0.03, 2.2); o.layers.set(1); o.renderOrder = 3; root.add(o); const s = new T.Mesh(new T.PlaneGeometry(1.7, 19), shaft); s.position.set(x + 3.1, 8.4, -6.5); s.rotation.z = -0.367; s.layers.set(1); s.renderOrder = 4; root.add(s); return [o, s]; });
  }
  const ADD = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: {k: glow}};
  const beam = new T.ShaderMaterial({...ADD, vertexShader: 'varying vec2 u;void main(){u=uv;vec3 q=position;q.x+=.14*q.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){float e=smoothstep(0.,.22,u.x)*smoothstep(1.,.78,u.x)*smoothstep(0.,.25,u.y)*smoothstep(1.,.85,u.y);gl_FragColor=vec4(.62,.78,1.,e*k*.42);}'});
  const shaft = new T.ShaderMaterial({...ADD, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){float e=smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)*smoothstep(0.,.2,u.y)*smoothstep(1.,.7,u.y);gl_FragColor=vec4(.62,.78,1.,e*k*.2);}'});
  const skin = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.9, side: T.DoubleSide}); skin.onBeforeCompile = s => { s.uniforms.swell = swell; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float swell;').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.r*vec3(1.05,.36,.12)*(.12+swell*1.25);\n#include <opaque_fragment>'); };
  const bend = new T.Vector3(), turnY = new T.Quaternion(), qa = new T.Quaternion(), qb = new T.Quaternion(), prev = new T.Quaternion(), P = new T.Vector3(), D = new T.Vector3();
  // Keep the actual breath, including interrupted draws, at 120 Hz.
  const history=new Float64Array(128);
  function sample(lag) {
    const n=max(0,(lag-pending)*120), i=Math.floor(n);
    return soft(lerp(history[(head-i)&127],history[(head-i-1)&127],n-i));
  }
  function breathe(closing, snap) {
    root.updateMatrixWorld(true);
    for(let n=0;n<ribs.length;n++) {
      const rib=ribs[n], {f,i,side,joints,seam}=rib;
      const t=(closing?shut:1)*2.6-rib.delay;
      // When the pressure breaks, keep the curve from the last
      // breath. The outer ribs give way first, pivoting at the foot.
      const free=closing?0:(1-shut)*RELEASE-LOOSEN*(PAIR_DELAY*5+SIDE_DELAY-rib.delay);
      const release=smooth(.045,1.04,free);
      if(closing || snap) {
        rib.height=smooth(.04,1.32,t);
        rib.bend=smooth(.43,1.34,t);
        rib.open=sample(rib.lag)*rib.height;
      }
      const rise=rib.height*(1-smooth(.83,1.77,free)), bendIn=rib.bend;
      const stop=max(0,t-1.29);
      const shiver=closing ? (.095*sin(12*stop)+.019*sin(53*stop))*exp(-6*stop)*(1-smooth(1.52,1.76,t))
        : -.031*sin(max(0,free)*19)*exp(-5*max(0,free));
      rib.close=rise;
      rib.slack=smooth(.08,.99,free);
      const open=rib.open, s=THICK[i], g=f.root;
      g.rotation.z=-side*(OUTWARD*release+.089*sin(PI*smooth(.44,1.24,free)));
      g.position.set(side*FOOT[i],-1.05,FOOTZ[i]).lerp(arch(i,side,0,P),open);
      g.position.y+=-28*(1-rise)+shiver*2;
      g.scale.set(.92*s,s,.92*s).lerp(v1.set(1,1,1),open);
      prev.identity();
      let size=1;
      turnY.setFromAxisAngle(UP,i*2.39+side);
      const a=.23+.63*(1-i/5)+.07*sin(i+side);
      bend.set(sin(a),0,side*cos(a));
      for(let j=0;j<6;j++){
        const angle=(bendIn+shiver)*(.12+.043*i+(1.01-.255*open)*sin(j*.32))+.05;
        qa.setFromAxisAngle(bend,angle).multiply(turnY);
        arch(i,side,j,P);
        arch(i,side,j+1,D).sub(P);
        const length=D.length();
        qb.setFromUnitVectors(UP,D.normalize()).multiply(turnY);
        qa.slerp(qb,open);
        joints[j].quaternion.copy(prev.invert().multiply(qa));
        const len=1+open*(length/3-1);
        joints[j].scale.setScalar(len/size);
        size=len; prev.copy(qa);
      }
      g.updateMatrixWorld(true);
      // Each seam belongs to both adjacent folds.
      for(let j=0;j<6;j++) seam[j].setFromMatrixPosition(joints[j].matrixWorld).sub(root.position);
      seam[6].set(0,3,0).applyMatrix4(joints[5].matrixWorld).sub(root.position);
    }
    for(let n=0;n<folds.length;n++) {
      const o=folds[n];
      fit(o,sample((o.a.lag+o.b.lag)*.5+SKIN_LAG),min(o.a.close,o.b.close),snap||((frame+n)&1)===0);
    }
  }
  // Area-weighted normals. Accumulate in the existing attribute.
  function normals(g) {
    const a=g.attributes.position.array, b=g.attributes.normal.array, ix=g.index.array;
    b.fill(0);
    for(let j=0;j<ix.length;j+=3){
      const i=ix[j]*3, k=ix[j+1]*3, l=ix[j+2]*3;
      const u=a[k]-a[i], v=a[k+1]-a[i+1], w=a[k+2]-a[i+2];
      const p=a[l]-a[i], q=a[l+1]-a[i+1], r=a[l+2]-a[i+2];
      const x=v*r-w*q, y=w*p-u*r, z=u*q-v*p;
      b[i]+=x; b[i+1]+=y; b[i+2]+=z;
      b[k]+=x; b[k+1]+=y; b[k+2]+=z;
      b[l]+=x; b[l+1]+=y; b[l+2]+=z;
    }
    for(let j=0;j<b.length;j+=3){
      const x=b[j], y=b[j+1], z=b[j+2], s=1/(Math.sqrt(x*x+y*y+z*z)||1);
      b[j]*=s; b[j+1]*=s; b[j+2]*=s;
    }
    g.attributes.normal.needsUpdate=true;
  }
  function fit(o,open,closing,relight) {
    const {m,g,rest,i,a,b}=o;
    const slack=.5*(a.slack+b.slack);
    m.visible=closing>.35&&slack<1;
    if(!m.visible){o.fresh=true;return;}
    const l=a.seam, r=b.seam, to=g.attributes.position;
    // Let the folds go flat and peel down from the crown.
    const deep=(.53+.74*open)*smooth(.51,1,closing)*(1-smooth(0,.64,slack));
    const from=LOW[i]+2.1*open, end=lerp(18+.85*open,from,smooth(.21,1,slack));
    for(let n=0;n<rest.count;n++){
      const u=rest.getX(n), v=(from+(end-from)*rest.getY(n)/18)/3;
      const j=min(5,max(0,Math.floor(v))), t=v-j;
      const A=l[j], B=l[j+1], C=r[j], E=r[j+1];
      to.setXYZ(n,lerp(lerp(A.x,B.x,t),lerp(C.x,E.x,t),u),
        lerp(lerp(A.y,B.y,t),lerp(C.y,E.y,t),u),
        lerp(lerp(A.z,B.z,t),lerp(C.z,E.z,t),u)+rest.getZ(n)*deep);
    }
    to.needsUpdate=true;
    if(relight||o.fresh) normals(g);
    o.fresh=false;
  }
  /* the slabs: each leaves a dark hole with bars in the road, and wind comes out of it */
  const dark = new T.MeshBasicMaterial({color: '#0b0f1a'}), iron = new T.MeshStandardMaterial({color: '#6a4632', metalness: 0.4, roughness: 0.55});
  const gust = (() => { const p = [], uv = [], id = [], ix = []; let n = 0; for (let i = 0; i < 13; i++) { const a0 = rnd(i, 31) * 2 - 1, z0 = rnd(i, 32) * 1.6 - 0.8, w = i < 3 ? 0.34 : 0.03 + rnd(i, 33) * 0.05; for (let j = 0; j <= 16; j++) { const t = j / 16, k = a0 * (0.46 - 0.16 * sin(t * PI)) + 0.03 * sin(t * 5 + i * 2); for (const e of [-1, 1]) { p.push(k + e * w * 0.3, t, z0 + 0.1 * sin(t * 6 + i)); uv.push(t, e); id.push(i < 3 ? -rnd(i, 34) : rnd(i, 34)); } if (j) ix.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('id', new T.Float32BufferAttribute(id, 1)); g.setIndex(ix); return g; })();
  const gustMat = new T.ShaderMaterial({...ADD, uniforms: {uTime: shared.uTime}, vertexShader: 'attribute float id;varying vec2 v;varying float k;void main(){v=uv;k=id;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 v;varying float k;void main(){float q=abs(k),run=fract(v.x*.8-uTime*(.9+q)-q*7.),a=k<0.?.16:.62*smoothstep(0.,.4,run)*smoothstep(1.,.5,run);gl_FragColor=vec4(.8,.94,1.,a*(1.-v.y*v.y)*smoothstep(0.,.08,v.x)*smoothstep(1.02,.75,v.x));}'});
  function slab3(s) {
    const f = flat(figure(s.w > 74 ? 'slab-c' : s.w > 56 ? 'slab-b' : 'slab-a'), M[s.w > 74 ? 'slab-c' : s.w > 56 ? 'slab-b' : 'slab-a'].solid), hole = new T.Group(), w = s.w * S; hole.add(new T.Mesh(new T.PlaneGeometry(w, 2.4).rotateX(-PI / 2), dark)); hole.children[0].position.y = 0.012;
    const bars = []; for (let i = 0; i < 9; i++) bars.push(new T.BoxGeometry(0.1, 0.06, 2.4).translate((i / 8 - 0.5) * (w - 0.1), 0.035, 0)); for (const z of [-1.2, 1.2]) bars.push(new T.BoxGeometry(w + 0.1, 0.07, 0.1).translate(0, 0.035, z)); hole.add(new T.Mesh(mergeGeometries(bars), iron)); /* one mesh: drawn at once */ hole.traverse(o => o.layers.set(1)); f.root.rotation.y = s.n % 2 ? PI : 0; const air = new T.Mesh(gust, gustMat); air.frustumCulled = false; air.renderOrder = 4; air.layers.set(1); hole.add(air); scene.add(f.root, hole); return {f, hole, air, w, planted:false, impact:1, up:0, sink:false};
  }
  // These models are each a single piece of paving. Rock the whole
  // piece about its centre, keeping the plane under the planted foot.
  function floatStone(o,s,dt,snap) {
    const slab=o.f.root;
    slab.visible=o.hole.visible=!!s&&s.up>0;
    if(!slab.visible){o.up=0; o.planted=false; o.impact=1; return;}
    activeSlabs.push(o.f);
    const u=s.up, cx=X(s.x+s.w/2), top=Y(s.y)+.02;
    const planted=p.on===s, side=s.n%2?-1:1;
    if(snap||!o.up) { o.impact=1; o.sink=false; }
    else if(planted!==o.planted) o.impact=0;
    o.impact=min(1,o.impact+dt/.19);
    if(u!==o.up) o.sink=u<o.up;
    o.up=u; o.planted=planted;
    const phase=now*1.35+s.n*1.9, wobble=sin(phase-.83)+.39*sin(phase*2.7+.6);
    const catchFoot=sin(PI*o.impact)*(1-o.impact)*1.71;
    let tilt=ROCK*.67*wobble;
    if(o.sink) {
      const t=1-u;
      tilt+=side*(2.5*sin(25*t)*exp(-6*t)+3.6*sin(75*t)*smooth(.81,.98,t));
      tilt*=smooth(0,.044,u);
    }else{
      const strain=smooth(0,.045,u)*(1-smooth(.11,.30,u));
      const crack=side*(4.7+.94*sin(93*u+s.n));
      tilt=lerp(tilt,crack,strain)+side*2.1*sin(49*u)*exp(-4*u);
    }
    const limit=planted?1.15:u>.3?ROCK:BREAK;
    tilt=min(limit,max(-limit,tilt+side*1.1*catchFoot))*DEG;
    const drift=planted?0:DRIFT*(.74*sin(phase*1.7)+.21*sin(phase*4.6))*smooth(0,.14,u);
    const dip=DIP*catchFoot*(planted?1:.64);
    const foot=planted?(X(p.x)-cx)*Math.tan(tilt):0;
    slab.position.set(cx+drift,top-dip-foot,0);
    slab.rotation.z=side*tilt;
    o.hole.position.set(cx,0,0);
    o.air.scale.set(o.w,max(.05,top-.37),1);
  }
  /* what the breath carries along: silver leaves */
  const N = 90, leafG = new T.BufferGeometry(); leafG.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0, 0.16, 0.05, 0.5, 0, 0, 0, -0.16, 0.05], 3)); leafG.setIndex([0, 1, 3, 1, 2, 3]); leafG.computeVertexNormals();
  const leaves = new T.InstancedMesh(leafG, new T.MeshBasicMaterial({color: '#e4f3fb', side: T.DoubleSide, fog: false}), N); leaves.frustumCulled = false; leaves.layers.set(1); scene.add(leaves); const fly = Array.from({length: N}, (_, i) => ({x: (rnd(i, 1) - 0.5) * 44, y: 0.3 + rnd(i, 2) ** 2 * 6, z: -1.8 + rnd(i, 3) * 3.6, r: rnd(i, 4), v: 0})), O = new T.Object3D();
  function stream(dt, b, x) {
    const cx = X(b.x), pull = b.mode === 'fallen' ? 0 : b.phase > 2 ? lung : 0, own = b.phase > 1 && b.breathing ? 1.2 : b.phase > 1 && b.slammed > 0 ? -2.2 : 0, k = own || pull; leaves.visible = b.phase > 1 && awake(); if (!leaves.visible) return;
    for(let i=0;i<fly.length;i++){ const q=fly[i], d = cx - q.x, s = Math.sign(d) || 1; q.v = follow(q.v, k * s * (6 + 7 * q.r), 4, dt); q.x += q.v * dt; const close = clamp01(1 - abs(d) / 9); if (k > 0) q.y = follow(q.y, 2.6, close * 3, dt); else q.y = max(0.2, q.y + (0.4 * sin(now * 1.3 + i) - 0.12) * dt);
      if (k > 0 && abs(d) < 1.5 || abs(q.x - x) > 24) { q.x = k > 0 ? cx - s * (4 + q.r * 22) : k < 0 ? cx + (i % 2 ? 1 : -1) * (1 + q.r * 4) : x + (q.r - 0.5) * 44; q.y = 0.3 + rnd(i, frame & 255) ** 2 * 6; }
      const speed = min(1, abs(q.v) / 6); O.position.set(q.x, q.y + 0.25 * sin(now * 2.2 + i * 1.7), q.z); O.rotation.set(now * (1 + q.r * 2) + i, 0, 0.25 * sin(now * 3 + i) * (1 - speed * 0.5)); O.scale.set((0.28 + 0.2 * q.r) * (1 + speed * 0.8), 0.34, 0.34); O.updateMatrix(); leaves.setMatrixAt(i, O.matrix); } leaves.instanceMatrix.needsUpdate = true;
  }
  build();
  for (const s of roadLayout()) slabs3.push(slab3(s));
  return {get shut() { return shut; }, get full() { return full; }, get slabs3() { return activeSlabs; },
    update(dt, x, snap) {
      const b=boss, p2=awake()&&b.phase>1&&b.mode!=='fallen', p3=p2&&b.phase===3;
      snap=!!snap||b!==lastBoss||b.phase<lastPhase;
      lastBoss=b; lastPhase=b.phase; frame++;
      const old=full, target=p3?.5+.5*lung:0;
      const closing=changing(b)&&p3;
      shut=b.mode==='fallen'?1-smooth(0,1.68,TUNE.boss.nest-(b.crumble||0)):closing?smooth(1.18,4.78,TUNE.boss.change[3]-b.t):snap?+p3:clamp01(shut+(p3?dt/2.6:-dt/RELEASE));
      full=closing?.5:snap?target:follow(full,target,4,dt);
      if(snap||closing){
        history.fill(full);
        pending=0;
      }else{
        pending+=dt;
        while(pending>=1/120-1e-10){
          pending-=1/120;
          head=(head+1)&127;
          history[head]=lerp(full,old,dt?clamp01(pending/dt):0);
        }
      }
      const bow=p2?1-shut*.6:0;
      wood.bow.value=changing(b)&&!p3?firstBreath(TUNE.boss.change[2]-b.t):snap||closing?bow:follow(wood.bow.value,bow,1.3,dt);
      wood.bowX.value=snap?X(b.x):follow(wood.bowX.value,X(b.x),.8,dt);
      wood.sink.value=soft(shut*1.3); wood.mid.value=mid;
      swell.value=full*shut; glow.value=shut*(.18+.82*full);

      root.visible=shut>0;
      if(root.visible&&(snap||dt>0||closing)) breathe(p3,snap||closing);

      activeSlabs.length=0;
      for(let i=0;i<slabs3.length;i++) floatStone(slabs3[i],slabs[i],dt,snap);
      stream(dt, b, x);
    }};
}
