// Storm gate. The hand and tide also use ribbon and halo.
import * as T from 'three';
import {X,Y,S,smooth} from './kit.js';
import {figure} from './models.js';
export const LIGHT = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
// A ribbon that always faces us, along points [x, y]; u runs from 0 to 1 along it.
export function ribbon(points, wide) { const n = points.length, pos = [], uv = [], idx = []; points.forEach(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * wide, ny = (b[0] - a[0]) / l * wide; pos.push(x + nx, y + ny, 0, x - nx, y - ny, 0); uv.push(i / (n - 1), 1, i / (n - 1), 0); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export const halo = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({map: glowTex, color, ...LIGHT})); s.scale.setScalar(size); return s; };
const ice = '#73faff';
function light(parent,geometry,color=ice) {
  const mesh = new T.Mesh(geometry,new T.MeshBasicMaterial({...LIGHT,color}));
  mesh.renderOrder=23;
  parent.add(mesh);
  return mesh;
}
// Vertices carry the fade. No scrolling texture or shader.
function curtain() {
  const pos=[], colours=[], indices=[];
  for (let i=0;i<=36;i++) {
    const x=i/36, h=4.87-.68*Math.sin(Math.PI*x)+.12*Math.sin(10*x);
    const v=Math.sin(x*Math.PI)**.45*(.75+.25*Math.cos(i*1.6));
    for (let j=0;j<4;j++) {
      const k=i*4+j, amount=v*[0,.38,1,0][j];
      pos.push((x-.5)*2.56,[.48,h-.8,h,h+.24][j],0);
      colours.push(amount*.16,amount,amount*(.68+x*.67));
      if (i && j) indices.push(k-5,k-1,k,k-5,k,k-4);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geo.setIndex(indices);
  return geo;
}
const veilGeo=curtain();
const boltGeo=ribbon([[0,0],[.32,.11],[.43,-.13],[.67,.09],[.74,-.08],[1,0]],.035);
function gateModel(scene) {
  const f=figure('magnet'), root=f.root;
  root.visible=false; scene.add(root);
  const veil=light(root,veilGeo,'white');
  veil.material.vertexColors=true;
  const h=halo('#46fbec',3.6), arc=light(root,boltGeo,'#b3ffff');
  h.position.set(0,4.48,.44); root.add(h);
  return (g,t)=>{
    root.visible=!!g;
    if (!g) return;
    const power=g.flash, call=g.call>0 && !boss.jam, k=1-power;
    const size=g.boss ? .98 : 1;
    root.scale.setScalar(size);
    root.position.set(X(g.x),-6*g.away**2,-1.42);
    const flex=.073*smooth(0,.21,k)-.24*smooth(.21,.41,k)+.167*smooth(.41,.98,k);
    f.J.west.rotation.z=-flex; f.J.east.rotation.z=flex;
    veil.material.opacity=.115+.035*Math.sin(t*3)+(call ? .36 : 0)+power*.58;
    veil.scale.set(1-flex,1+.03*Math.sin(t*4),1);
    h.material.opacity=.03+power*.85+(call ? .23 : 0);
    const span=1.02-flex*8.5;
    arc.position.set(-span/2,4.97,.42);
    arc.scale.set(span,1.35*Math.sign(Math.cos(t*62)),1);
    arc.visible=power>.24; arc.material.opacity=power;
  };
}
const beadGeo=new T.IcosahedronGeometry(.245,1);
function arrowModel(scene) {
  const root=new T.Group(), glow=halo('#29dbff',2.55);
  root.add(glow); root.visible=false; scene.add(root);
  light(root,beadGeo,'#ecffff');
  const tail=light(root,boltGeo);
  tail.position.x=-2.5;
  return (a,t)=>{
    root.visible=!!a;
    if (!a) return;
    root.position.set(X(a.x),Y(a.y),.52);
    root.rotation.z=-a.a;
    tail.scale.set(2.5,Math.sin(t*85)>0?1.4:-1.6,1);
  };
}
// Two tapered bands skim the compressed bodies. The feather on either
// edge and the transition between pole colours are baked into the mesh.
function claspBands() {
  const pos=[], rgb=[], faces=[];
  for (const sign of [-1,1]) {
    for (let i=0;i<=36;i++) {
      const t=i/36, x=2*t-1;
      const bend=Math.sqrt(1-.92*x*x);
      const y=sign*(.09+.78*bend)+x*.19;
      const fade=Math.sin(Math.PI*t)**.54;
      const l=smooth(.12,.88,t);
      for (let j=0;j<5;j++) {
        const f=[0,.24,1,.24,0][j]*fade;
        const k=pos.length/3;
        pos.push(x,y+(j-2)*.072*fade,0);
        rgb.push(f*(1.22-l),f*(.29+.91*l),f*(.22+1.15*l));
        if (j && i) faces.push(k-6,k-1,k,k-6,k,k-5);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(faces);
  return geo;
}
const bandsGeo=claspBands(), sparksGeo=new T.OctahedronGeometry(1);
const pulseGeo=new T.RingGeometry(.84,1,64);
function stormModel(scene) {
  const flash=halo('#acffff',4), clamp=new T.Group();
  const knot=light(clamp,beadGeo,'#ecffff'), shine=halo('#45efff',2.2);
  const bands=light(clamp,bandsGeo,'white');
  bands.material.vertexColors=true;
  clamp.add(shine);
  const west=halo('#ff7058',1), east=halo('#4dfaff',1);
  clamp.add(west,east);
  const sparks=Array.from({length:8},(_,i)=>light(clamp,sparksGeo,i%2 ? '#ffce79' : '#fffcde'));
  const pulse=light(scene,pulseGeo,'#87fff1');
  pulse.rotation.x=-Math.PI/2;
  scene.add(flash,clamp);
  return e=>{
    flash.visible=!!e && e.age<.16;
    clamp.visible=pulse.visible=false;
    if (!e) return;
    if (flash.visible) {
      flash.position.set(X(e.x),Y(e.y),1.6);
      flash.scale.setScalar(2+4*smooth(0,.14,e.age));
      flash.material.opacity=1.5*(1-smooth(.03,.16,e.age));
    }
    if (e.count<2) return;
    const t=e.age-CLASH, split=e.broke==null ? -1 : e.age-e.broke;
    if (split>=0 && split<.42) {
      const f=split/.42;
      pulse.visible=true;
      pulse.position.set(X(e.cx),.135,0);
      pulse.scale.set(.55+3.45*(1-(1-f)**3),.46+1.36*(1-(1-f)**3),1);
      pulse.material.opacity=1-smooth(.08,.42,split);
    }
    if (t<-.075 || t>MAG.hold+.12 || split>.15) return;
    clamp.visible=true;
    clamp.position.set(X(e.cx+e.jolt),Y(e.cy-e.bob)+.125,1.34);
    clamp.rotation.z=-e.turn;
    const level=smooth(-.075,.01,t)*(1-smooth(MAG.hold-.1,MAG.hold+.12,t))*(1-smooth(0,.15,split));
    const thump=1-smooth(.01,.18,t);
    const power=level*(1+.11*Math.sin(t*9)+.52*thump+(split>=0 ? 1 : 0));
    const w=(e.width+8)*S, h=(e.height+9)*S;
    bands.scale.set(w,h,1);
    bands.material.opacity=level*.67;
    knot.scale.setScalar(power*.79);
    shine.scale.setScalar(1.46*power);
    shine.material.opacity=.75*level;
    west.position.set(-w*.39,.04,0);
    east.position.set(w*.39,.04,0);
    west.scale.setScalar(1.22*w);
    east.scale.copy(west.scale);
    west.material.opacity=east.material.opacity=.28*power;
    for (let i=0;i<sparks.length;i++) {
      const spark=sparks[i];
      spark.visible=t>=0 && t<.2;
      if (!spark.visible) continue;
      const a=Math.floor(i/2), q=a*Math.PI/2+.63, ray=q+(i%2 ? .24 : -.29);
      const f=t/.2, travel=f*(i%2 ? 1.55 : 1.1);
      spark.position.set(.56*w*Math.cos(q)+travel*Math.cos(ray),.54*h*Math.sin(q)+travel*Math.sin(ray)-f*f*.28,.14);
      spark.rotation.z=ray;
      spark.scale.set(.33*(1-f),.062*(1-f),.05);
    }
  };
}
// In 64 m at most five gates fit. Reuse slots for volleys and impacts.
export function makeMagnets(scene) {
  const pool=(n,make)=>Array.from({length:n},()=>make(scene));
  const gates=pool(6,gateModel), bolts=pool(16,arrowModel), effects=pool(8,stormModel);
  return {update(list,x,dt,t) {
    let n=0;
    for (const g of list) if (g.away<.99 && Math.abs(X(g.x)-x)<32 && n<gates.length) gates[n++](g,t);
    while (n<gates.length) gates[n++](null);
    if (list!==magnets) return; // the title has its own machine
    n=0;
    for (const group of [arrows,shots]) for (const a of group)
      if (a.storm && (a.mode==='fly'||a.ally) && Math.abs(X(a.x)-x)<32 && n<bolts.length) bolts[n++](a,t);
    while (n<bolts.length) bolts[n++](null);
    n=0;
    for (let i=0;i<storms.length;i++) {
      const e=storms[i];
      if (e.age>=3.4 || Math.abs(X(e.x)-x)>=32 || n>=effects.length) continue;
      if (e.age>.16 && e.broke==null && !mobs.some(m=>m.storm === i+1)) continue;
      effects[n++](e,t);
    }
    while (n<effects.length) effects[n++](null);
  }};
}
