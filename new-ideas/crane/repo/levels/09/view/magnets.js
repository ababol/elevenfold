// The harbour cranes, plus shared helpers for the hand.
import * as T from 'three';
import {X, S, smooth} from './kit.js';
import {figure} from './models.js';
export const LIGHT = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
export function ribbon(points, wide) { const n = points.length, pos = [], uv = [], idx = []; points.forEach(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * wide, ny = (b[0] - a[0]) / l * wide; pos.push(x + nx, y + ny, 0, x - nx, y - ny, 0); uv.push(i / (n - 1), 1, i / (n - 1), 0); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export const halo = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({map: glowTex, color, ...LIGHT})); s.scale.setScalar(size); return s; };

// Vertex-painted veils. The bright folds taper to the pole and fade at the edges.
// Local y runs downward from the bell, z=0 is the plane behind the load.
function veil(behind=false) {
  const pos=[], colours=[], idx=[], cols=48;
  for (const [y,light] of [[0,1.3],[.08,.72],[.28,.45],[.59,.32],[.87,.39],[1,behind ? 0 : .68]]) {
    for(let i=0;i<=cols;i++){
      const u=i/cols*2-1, a=Math.abs(u), n=pos.length/3;
      const w=(.6+.18*Math.cos(23*u+y)+.14*Math.cos(49*u-2*y)+.21*Math.sin(10*u-3*y))*
        (1-smooth(.79,1,a))*light;
      pos.push(u*(2.3+4.1*y**1.35),-y,0);
      colours.push((.06+.34*a*a)*w, (1.2-.74*a*a)*w, (.74+.65*a*a)*w);
      if (i && y) idx.push(n-cols-2,n-cols-1,n,n,n-1,n-cols-2);
    }
  }
  return painted(pos,colours,idx);
}
function painted(pos,colours,idx) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  g.setIndex(idx);
  return g;
}
// Little glints speed up towards the pole. One preallocated batch per crane.
function filings() {
  const pos=[], colours=[], idx=[];
  for(let i=0;i<18;i++) {
    const n=pos.length/3;
    pos.push(0,0,0, 0,0,0, 0,0,0, 0,0,0);
    colours.push(.04,.15,.25, .6,1.3,1, .04,.15,.25, .2,.7,.9);
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  const m=lightMesh(painted(pos,colours,idx));
  m.frustumCulled=false;
  return m;
}
function rise(dust,t,h,power) {
  const p=dust.geometry.attributes.position;
  for(let i=0;i<18;i++) {
    const u=(t*(.68+.13*(i%4))+i*.618)%1, k=u*u;
    const x=(i%2?1:-1)*(.46+.46*Math.sin(i*37)**2)*(5.6-3.85*k);
    const y=.1+k*(h-1.1), r=.057*Math.sin(Math.PI*u);
    const n=4*i;
    p.setXYZ(n,x-r,y,0);
    p.setXYZ(n+1,x,y+r*2,0);
    p.setXYZ(n+2,x+r,y,0);
    p.setXYZ(n+3,x*(1+.07*r),y-r*(2+u*5),0);
  }
  p.needsUpdate=true;
  dust.material.opacity=power;
}
function pool() {
  const pos=[], colours=[], idx=[];
  for(const [r,w] of [[0,.35],[.45,.29],[.72,.2],[.9,.06],[1,0]]) {
    for(let i=0;i<=32;i++) {
      const t=i*Math.PI/16, n=pos.length/3;
      pos.push(Math.cos(t)*r,.06,.36*Math.sin(t)*r);
      colours.push(.19*w,1.45*w,1.2*w);
      if(i && r) idx.push(n-34,n-33,n,n,n-1,n-34);
    }
  }
  return painted(pos,colours,idx);
}
const lightMesh=geo => {
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({...LIGHT,vertexColors:true}));
  m.material.forceSinglePass=true;
  return m;
};
export function makeMagnets(scene) {
  const curtain=veil(), back=veil(true), foot=pool(), asleep=new T.MeshBasicMaterial({color:'#0c2c44'});
  const rigs = LEVEL.magnets.map(site => {
    const f=figure('crane'), shaft=lightMesh(site.boss ? back : curtain), ground=lightMesh(foot), dust=filings();
    const eye=halo('#58ffef',3), coil=halo('#44ffe7',6);
    dust.position.z=1.42;
    f.root.add(ground,shaft,eye,coil,dust);
    scene.add(f.root);
    return {f,park:1,paint:f.mesh.material,ground,shaft,eye,coil,dust};
  });
  return {update(list,x,dt,now) {
    for(let i=0;i<rigs.length;i++){
      const {f,paint,ground,shaft,eye,coil,dust}=rigs[i],g=list[i];
      f.root.visible=!!g && g.away<.99 && Math.abs(X(g.x)-x)<31;
      if(!f.root.visible) continue;
      const J=f.J, t=g.t || 0, on=g.part==='lift', off=g.part==='rest';
      const selected=g.call>0 && boss.magnet===g;
      // Park the other two cranes in silhouette, out of the hand's plane.
      const waiting=g.boss && !on && (off || !selected && !mobs.some(m => underCrane(m,g)));
      const rig=rigs[i];
      rig.park += ((waiting ? 1 : 0)-rig.park)*(1-Math.exp(-dt*11));
      const nod=on ? smooth(0,.27,t)-smooth(.31,.6,t) : 0;
      const jerk=on ? smooth(.33,.56,t)-smooth(.6,.91,t) : 0;
      const raise=g.boss ? (MAG.high-MAG.eye)*S+1.12 : 0;
      const a=.105*nod-.046*jerk, stretch=g.boss ? 1.15 : 1;
      const arm=g.boss ? 8.65 : 6, depth=g.boss ? 2.55 : 1.2;
      const sx=arm*(1-Math.cos(a))-stretch*5.05*Math.sin(a);
      const sy=5.8+raise-arm*Math.sin(a)+stretch*5.05*Math.cos(a);
      const h=craneHeight(g), cx=.7*sx*(1-smooth(.3,.48,t));
      f.root.position.set(X(g.x),-14*g.away,g.boss ? -4.5-4*rig.park : -2.35);
      J.mast.position.set(arm,0,-depth);
      J.boom.scale.z=depth/1.2;
      J.boom.scale.x=arm/5;
      J.mast.scale.y=1+raise/5.8;
      J.boom.scale.y=stretch/J.mast.scale.y;
      J.boom.rotation.z=a;
      J.ropes.position.set(sx,sy,0);
      J.ropes.rotation.z=Math.atan2(cx-sx,sy-h-1);
      J.ropes.scale.y=(sy-h-1)/2.5;
      J.bell.position.set(cx,h,0);
      J.bell.rotation.z=.065*nod*(1-smooth(.3,.46,t));
      f.mesh.material=waiting ? asleep : paint;
      eye.visible=!waiting;
      f.mesh.castShadow=!waiting;
      const lid=off ? .025+.975*smooth(.65,MAG.rest,t) : waiting ? .035 : 1;
      J.lens.scale.y=lid;
      const power=on ? smooth(.08,.27,t) : off ? 1-smooth(0,.14,t) : 0;
      const pulse=on ? Math.exp(-((t-.36)**2)/.024)+jerk*.36 : 0;
      eye.position.set(cx,h,2.58);
      eye.material.opacity=(g.cover ? .37 : 1)*lid*(selected ? .43+.1*Math.sin(now*6) : .09)+power*(g.cover ? .13 : .43);
      eye.scale.setScalar(3+2*power);
      shaft.visible=ground.visible=coil.visible=power>.001;
      dust.visible=on && !g.cover && t>.33;
      if(dust.visible) rise(dust,t,h,smooth(.33,.56,t));
      if(!shaft.visible) continue;
      const reach=on ? smooth(.13,.35,t) : 1;
      shaft.position.set(cx,h-1,g.cover ? -2.4 : -.6);
      // The top stays behind the load. Let the foot reach the deck.
      const forward=g.boss ? 0 : 2.7;
      shaft.rotation.x=-Math.atan2(forward,h-1);
      shaft.scale.set(g.cover ? .64 : 1,Math.hypot(h-1,forward),1);
      shaft.material.opacity=power*reach*((g.cover ? .39 : .76)+pulse*.62+.08*Math.sin(t*7));
      coil.position.set(cx,h-1,g.cover ? -1.5 : -.36);
      coil.scale.set(7,2.8+pulse*2,1);
      coil.material.opacity=power*((g.cover ? .33 : .67)+pulse*.75);
      ground.position.z=-f.root.position.z;
      ground.scale.setScalar((g.cover?4:6.25)*(.85+.15*reach));
      ground.material.opacity=power*reach*((g.cover ? .18 : .61)+pulse*.7);
    }
  }};
}
