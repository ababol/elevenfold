import * as T from 'three';
import {X, Y, S, clamp01, smooth} from './kit.js';
import {still} from './models.js';
export const LIGHT = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
// A ribbon that always faces us, along points [x, y]; u runs from 0 to 1 along it.
export function ribbon(points, wide) { const n = points.length, pos = [], uv = [], idx = []; points.forEach(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * wide, ny = (b[0] - a[0]) / l * wide; pos.push(x + nx, y + ny, 0, x - nx, y - ny, 0); uv.push(i / (n - 1), 1, i / (n - 1), 0); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export const halo = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({map: glowTex, color, ...LIGHT})); s.scale.setScalar(size); return s; };
// A ribbon with a pearl spine, mint leading edge and violet folds. Vertex
// alpha feathers both edges. Reuse the same strip bent round the spindle.
const TAU = Math.PI * 2;
// Soft pools of light made from vertex colours only. The older halo helper
// above is retained for the Hand and Tide, which share this module.
function poolLight(color, size) {
  const pos=[0,0,0], rgba=[1,1,1,1], idx=[];
  for (let j=0;j<2;j++) {
    const radius=size*(j ? .5 : .175);
    for (let i=0;i<12;i++) {
      const t=TAU*i/12, a=1+i, b=1+(i+1)%12;
      pos.push(radius*Math.cos(t),radius*Math.sin(t),0);
      rgba.push(1,1,1,j ? 0 : .35);
      if (j) idx.push(a,a+12,b,b,a+12,b+12);
      else idx.push(0,a,b);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  geo.setIndex(idx);
  return new T.Mesh(geo,new T.MeshBasicMaterial({...LIGHT,vertexColors:true,color}));
}
const CURL_STEPS=24, STRIP_WIDTH=7;
function wake(curl) {
  const N = curl ? CURL_STEPS : 18, rows = [
    [-1,.24,.08,1,0],[-.65,.32,.12,1,.48],[-.32,.08,.54,1,.72],
    [-.09,.12,1,.86,.98],[0,.88,1,.95,1],[.12,.36,1,.78,.96],
    [.38,.02,.95,.56,.67],[1,.04,.62,.44,0]
  ];
  const xyz = [], rgba = [], indices = [];
  for (let i=0; i<=N; i++) {
    const u=i/N, theta=u*TAU*.82, fold=Math.sin(9*u)*Math.sin(Math.PI*u);
    for (let j=0; j<rows.length; j++) {
      const [v,r,g,b,a]=rows[j], w=v*(.26+.74*Math.sin(2.6*u))+.18*fold;
      const radius = MAG.radius*S + w*.51;
      if (curl) xyz.push(-Math.sin(theta)*radius,-Math.cos(theta)*radius,0);
      else xyz.push(-u,w*.68,0);
      const alpha = a*(1-u)**.75;
      rgba.push(r*1.35,g*1.35,b*1.35,alpha);
      const k=i*rows.length+j, l=k-rows.length;
      if (i && j) indices.push(k,l,k-1,k-1,l,l-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  geo.setIndex(indices);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({...LIGHT,vertexColors:true}));
  mesh.visible=false; mesh.renderOrder=23;
  return mesh;
}
// Six tapered flecks of light scatter from the mouth along the outgoing shot.
function muzzle() {
  const pos=[], rgba=[], idx=[];
  for (const [x,y,length,h] of [[1.9,.56,1.51,.13],[2.5,-.4,1.1,.1],[1.38,-.7,1.4,.15],
                               [1.32,.19,1.7,.19],[2.77,.89,.7,.085],[2.2,-1,.6,.07]]) {
    const k=pos.length/3, slope=y/x*.57;
    pos.push(x-length,y-slope*length,0, x,y+h,0, x+length*.43,y+slope*length*.43,0, x,y-h,0);
    rgba.push(.05,.81,.65,0, .35,1.4,1.2,.9, .85,1.5,1.26,1, .2,1.2,.88,.75);
    idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  geo.setIndex(idx);
  return new T.Mesh(geo,new T.MeshBasicMaterial({...LIGHT,vertexColors:true}));
}
// The solver tests the central ray. The shafts and their wakes travel in
// parallel on either side, closing up only on contact with a petal or seed.
export function spread(position,a) {
  const b=a.bent;
  if (!b.lane || a.mode !== 'slung') return;
  const close=b.to.boss || b.to.seed ? smooth(0,40,Math.hypot(a.x-b.to.x,a.y-b.to.y)) : 1;
  const lane=b.lane*S*close;
  position.x-=Math.sin(a.a)*lane;
  position.y-=Math.cos(a.a)*lane;
}
function makeTails(scene) {
  const pool=Array.from({length:12},()=>{
    const strip=wake(false);
    scene.add(strip);
    return {strip,arrow:null,fade:0};
  });
  return dt=>{
    for (const w of pool) {
      if (!w.arrow) continue;
      if (w.arrow.mode!=='slung' || w.arrow.gone || !arrows.includes(w.arrow)) {
        w.fade=Math.max(0,w.fade-dt*4.8);
        w.strip.material.opacity=w.fade;
        w.strip.scale.y=w.width*w.fade;
        if (!w.fade) { w.strip.visible=false; w.arrow=null; }
      }
    }
    for (const a of arrows) {
      if (a.mode!=='slung') continue;
      let w=pool.find(q=>q.arrow===a);
      if (!w) {
        w=pool.find(q=>!q.arrow);
        if (!w) continue;
        w.arrow=a;
      }
      const m=w.strip;
      m.visible=true; w.fade=1; m.material.opacity=.95;
      m.position.set(X(a.x),Y(a.y),.46);
      spread(m.position,a);
      w.width=a.bent.volley>1 ? .61 : 1;
      m.rotation.z=-a.a;
      m.scale.set(Math.min(12.5,a.bent.flight*S),w.width,1);
    }
  };
}
export function makeMagnets(scene) {
  const tails=makeTails(scene);
  const sets = LEVEL.magnets.map(() => {
    const root = new T.Group(), ring = still('sling'), foot = still('sling-foot');
    root.add(foot, ring); scene.add(root);
    const coils = Array.from({length:4},(_,i)=>{
      const t=(i+.5)*TAU/4, arc=new T.RingGeometry(1.38,2.06,8,1,t-.195,.39);
      const lit=new T.Mesh(arc,new T.MeshBasicMaterial({...LIGHT,color:0x65ffe1}));
      lit.position.z=.38;
      const h=poolLight(0x33ffdc,2.65);
      h.position.set(1.72*Math.cos(t),1.72*Math.sin(t),.46);
      ring.add(lit,h);
      return {lit,h};
    });
    const trace=wake(true), flash=poolLight(0x51ffd5,5);
    const jet=muzzle();
    root.add(trace,flash,jet);
    return {root,ring,coils,trace,flash,jet};
  });
  return {sets, update(list,x,dt) {
    for (let i=0;i<sets.length;i++) {
      const g=list[i], {root,ring,coils,trace,flash,jet}=sets[i];
      root.visible=!!g && g.away<.995 && Math.abs(X(g.x)-x)<32;
      if (!root.visible) continue;
      root.position.set(X(g.x),-g.away*g.away*4.6,-1.13);
      const k=g.lap ? 1-g.lap/MAG.lap : 0, d=g.dir || 1, fire=g.flash;
      const arm=smooth(.6,1,k), kick=Math.sin((1-fire)*10)*fire*fire;
      ring.position.set(-d*(k*.17+kick*.88),2.15+.09*k-.18*kick*Math.sin(g.pitch||0),0);
      ring.rotation.set(-(g.pitch||0)*(arm+fire),d*(.16+.63*(arm+fire)),d*(.16*k+.32*kick),'ZXY');
      for (let j=0;j<4;j++) {
        const {lit,h}=coils[d===1?(j+3)%4:(6-j)%4];
        const on=Math.max(fire,smooth(.06+j*.25,.14+j*.25,k));
        lit.visible=h.visible=on>0;
        lit.material.opacity=on*.91; h.material.opacity=.91*on;
      }
      trace.visible=k>0;
      trace.geometry.setDrawRange(0,6*STRIP_WIDTH*Math.ceil(CURL_STEPS*clamp01(k/.82)));
      trace.position.set(0,2.15,1.31); trace.scale.x=d;
      trace.rotation.z=d*TAU*k; trace.material.opacity=clamp01(6*k);
      flash.visible=fire>0;
      flash.position.set(0,2.15,1.25); flash.material.opacity=fire*fire*1.1;
      const burst=clamp01((1-fire)*2.1);
      jet.visible=burst<1;
      jet.position.set(0,2.15,1.37);
      jet.rotation.z=d*(g.pitch||0);
      jet.scale.set(d*(.42+burst*1.18),.22+burst*1.23,1);
      jet.material.opacity=1-smooth(.16,.96,burst);
    }
    if (arrows && list === magnets) tails(dt);
  }};
}
