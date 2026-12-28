// The harbour cranes, plus shared helpers for the hand.
import * as T from 'three';
import {X, Y, S, smooth, lerp} from './kit.js';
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
function canLift(g) {
  if (!readyCrane(g)) return false;
  if (LEVEL.pull(g)) return true;
  for (const m of mobs) if (underCrane(m,g)) return true;
  return false;
}

function rigAt(scene,site,curtain,foot) {
  const f=figure('crane'), shaft=lightMesh(curtain), ground=lightMesh(foot), dust=filings();
  const coil=halo('#44ffe7',6), arc=halo('#bffffa',1), current=halo('#63ffec',2.4);
  const contacts=site.boss ? Array.from({length:5},()=>{
    const s=halo('#9bfffa',1.4);
    f.root.add(s);
    return s;
  }) : null;
  const eyes=[f.J.lens,f.J.portGlass,f.J.footGlass].map(glass=>{
    const glow=halo('#50ffea',3.55);
    f.root.add(glow);
    return {glass,glow};
  });
  const arm=sideOf(site)*S, height=site.boss ? 7.55 : 5.8;
  const J=f.J;
  // The hand is reprojected into [-5.5,-.3]. Flatten the bell in depth
  // behind that interval. Keep the arena posts behind the walking fingers too.
  const depth=site.boss ? 6.65 : 2.35;
  const footZ=site.boss ? 0 : depth-2.28;
  J.rail.position.z=J.port.position.z=J.foot.position.z=footZ;
  J.rail.scale.x=arm/5;
  J.port.position.x=-arm;
  J.foot.position.x=J.mast.position.x=arm;
  J.mast.position.z=footZ;
  J.mast.rotation.x=Math.atan2(-.84-footZ,height-1.78);
  J.mast.scale.y=Math.hypot(height-1.78,.84+footZ)/4.02;
  J.boom.position.set(arm,height,-.84);
  J.boom.scale.z=.7;
  J.boom.scale.x=arm/5;
  J.bell.scale.x=site.boss ? 1.24 : 1;
  J.bezel.scale.x=1/J.bell.scale.x;
  J.bell.scale.z=site.boss ? .4 : 1;
  dust.position.z=1.42;
  f.root.add(arc,current,ground,shaft,coil,dust);
  scene.add(f.root);
  return {f,contacts,arc,current,ground,shaft,coil,dust,eyes,arm,height,depth,footZ};
}

// The rules discard the arrow on impact. The previous array still holds
// its final tip, including shots from the second player and wall archers.
function impactEye(r,g,last) {
  r.source=p.x<g.x ? 1 : 2;
  r.owner=p;
  let best=55;
  for (const a of last) {
    if (!a.gone || a.ghost || a.free) continue;
    if (a.mode==='orbit' && a.crane===g.id) {
      r.owner=null;
      r.source=0;
      return;
    }
    if (a.mode!=='fly') continue;
    for (let i=0;i<3;i++) {
      const dx=a.x-g.x-(i ? (i===1?-1:1)*sideOf(g) : 0);
      const d=Math.hypot(dx,a.y-(i ? GROUND_Y-MAG.low : craneY(g)));
      if (d>=best) continue;
      best=d;
      r.source=i;
      r.owner=team && a.of!==undefined ? heroes().find(h=>h.who===a.of) : p;
    }
  }
}

function spark(r,g,last) {
  const {arc,current,eyes,arm,f,height}=r, t=g.t;
  const start=g.part==='lift' && t<.34 && !(g.cover && boss.rung>=0);
  if (start && (!r.active || r.site!==g)) impactEye(r,g,last);
  r.site=g;
  r.active=start;
  arc.visible=current.visible=false;
  if (!start) return;
  const from=eyes[r.source].glow.position;
  if (r.owner) {
    const u=t/.34, bow=Math.sin(Math.PI*u);
    arc.visible=true;
    arc.position.set(lerp(from.x,X(r.owner.x-g.x),u),lerp(from.y,Y(r.owner.y)+1,u)+1.4*bow,
      lerp(from.z,.5-f.root.position.z,Math.min(1,4*u)));
    arc.scale.set(.51+.57*bow,.32,1);
    arc.material.rotation=Math.atan2(Y(r.owner.y)+1-from.y+4.4*Math.cos(Math.PI*u),X(r.owner.x-g.x)-from.x);
    arc.material.opacity=2.8*(1-smooth(.26,.34,t));
  }
  // Light follows the moving corners of the rail, kingpost and jib.
  if (!r.source || t>.28) return;
  const tip=f.J.ropes.position, bell=eyes[0].glow.position;
  current.visible=true;
  const u=r.source===1 ? t/.28 : .32+.68*t/.28;
  if (u<.32) current.position.set(lerp(-arm,arm,u/.32),.34,r.footZ+.92);
  else if (u<.6) current.position.set(arm,lerp(1,height,(u-.32)/.28),lerp(r.footZ+.92,.54,(u-.32)/.28));
  else if (u<.86) current.position.set(lerp(arm,tip.x,(u-.6)/.26),lerp(height,tip.y,(u-.6)/.26),.5);
  else current.position.set(tip.x,lerp(tip.y,bell.y,(u-.86)/.14),.6);
  current.material.opacity=1.6;
}

function pose(r,g,now) {
  const {f,eyes,arm,height}=r, J=f.J, t=g.t, on=g.part==='lift', off=g.part==='rest';
  const hold=g.cover && on;
  const nod=on ? smooth(0,.27,t)-smooth(.31,hold ? .54 : .6,t) : 0;
  const jerk=on ? smooth(.33,.56,t)-smooth(.6,.91,t) : 0;
  // The bell and fingertips share the winch height, including the kick.
  const load=hold ? smooth(.36,.67,t) : 0;
  const recoil=off && g.cover ? Math.exp(-5*t)*Math.cos(15*t) : 0;
  const shake=load*(.017*Math.sin(t*35)+.009*Math.sin(t*67));
  // Solve the tie from the kingpost to the moving tip in boom space.
  const a=.105*nod-.046*jerk+.045*(load+recoil)+shake;
  const bend=.117*(load+recoil)+shake*.6;
  J.jib.rotation.z=bend;
  const dx=-2.5-2.5*Math.cos(bend)-2.525*Math.sin(bend);
  const dy=2.525-2.5*Math.sin(bend)+2.525*Math.cos(bend);
  J.stay.rotation.z=Math.atan2(dy-2.1,dx)-Math.atan2(2.95,-5);
  J.stay.scale.x=J.stay.scale.y=Math.hypot(dx,dy-2.1)/Math.hypot(5,2.95);
  const sx=arm+dx*arm/5*Math.cos(a)-dy*Math.sin(a);
  const sy=height+dx*arm/5*Math.sin(a)+dy*Math.cos(a);
  const h=craneHeight(g);
  const cx=.7*sx*(1-smooth(.3,.48,t));
  f.root.position.set(X(g.x),-14*g.away,-r.depth);
  J.boom.rotation.z=a;
  // Only the loaded plate comes forward to cap the five fingertips.
  // Leave the feet and the mast in the rear plane throughout.
  const plate=g.boss && g.cover ? 2.8*(on ? smooth(.16,.5,t) : 1-smooth(0,.52,t)) : 0;
  J.ropes.position.set(sx,sy,plate);
  J.ropes.rotation.z=Math.atan2(cx-sx,sy-h-1);
  J.ropes.scale.y=Math.hypot(sy-h-1,cx-sx)/2.5;
  J.bell.position.set(cx,h,plate);
  J.bell.rotation.z=.065*nod*(1-smooth(.3,.46,t));
  J.ropes.scale.x=1+.09*(load+recoil);
  const lit=!(g.boss && boss.phase===3) && canLift(g);
  const blink=on ? smooth(0,.075,t)-smooth(.10,.23,t) : 0;
  const sleeping=off ? smooth(0,.09,t)-smooth(.65,MAG.rest,t) : 0;
  const lid=1-.97*(blink+sleeping);
  for(let i=0;i<3;i++) {
    const {glass,glow}=eyes[i];
    glass.scale.y=lid;
    const contact=i===0 && g.boss && hold;
    glow.visible=lit || contact || (on && t<.4 && !(g.boss && boss.phase===3));
    glow.position.set(i ? (i===1?-arm:arm) : cx,i ? MAG.low*S : h,i ? r.footZ+1.02 : plate+2.58*J.bell.scale.z);
    glow.material.opacity=lid*(contact ? .66 : lit ? .87+.10*Math.sin(now*6) : .49*(1-smooth(.22,.40,t)));
  }
  // All five tips have one rule clock. Ripple the reaction across the shoes
  // without moving the fingers off their paths or adding another hand.
  if(r.contacts) for(let i=0;i<5;i++) {
    const glint=r.contacts[i], finger=boss.fingers[i];
    const age=t-.51-.038*i;
    glint.visible=hold && finger.mode==='caught' && finger.k>.9 && age>=0 && age<.21;
    if(glint.visible) {
      glint.position.set(X(finger.x-g.x),h-1.04,plate+1.7);
      glint.material.opacity=1.5*(1-smooth(0,.21,age));
      glint.scale.set(1.7,.64+age*3,1);
    }
  }
  return h;
}

function field(r,g,h) {
  const {f,shaft,ground,dust,coil}=r, t=g.t, on=g.part==='lift', off=g.part==='rest';
  const cx=f.J.bell.position.x;
  const power=on ? smooth(.15,.31,t) : off ? 1-smooth(0,.14,t) : 0;
  const pulse=on ? Math.exp(-((t-.36)**2)/.024) : 0;
  shaft.visible=ground.visible=coil.visible=power>.001;
  dust.visible=on && !g.cover && t>.33;
  if(dust.visible) rise(dust,t,h,smooth(.33,.56,t));
  if(!shaft.visible) return;
  const reach=on ? smooth(.13,.35,t) : 1;
  shaft.position.set(cx,h-1,g.cover ? .42 : -.6);
  const forward=g.boss ? 0 : 2.7;
  shaft.rotation.x=-Math.atan2(forward,h-1);
  shaft.scale.set(g.cover ? .64 : 1,Math.hypot(h-1,forward),1);
  shaft.material.opacity=power*reach*((g.cover ? .39 : .76)+pulse*.62+.08*Math.sin(t*7));
  coil.position.set(cx,h-1,g.cover ? f.J.bell.position.z+1.16 : -.36);
  coil.scale.set(7,2.8+pulse*2,1);
  coil.material.opacity=power*((g.cover ? .33 : .67)+pulse*.75);
  ground.position.z=-f.root.position.z;
  ground.scale.setScalar((g.cover?4:6.25)*(.85+.15*reach));
  ground.material.opacity=power*reach*((g.cover ? .18 : .61)+pulse*.7);
}
export function makeMagnets(scene) {
  const curtain=veil(), back=veil(true), foot=pool();
  const rigs=LEVEL.magnets.map(site=>rigAt(scene,site,site.boss?back:curtain,foot));
  let last=[];
  return {update(list,x,dt,now) {
    for(let i=0;i<rigs.length;i++){
      const r=rigs[i],g=list[i];
      r.f.root.visible=!!g && g.away<.99 && Math.abs(X(g.x)-x)<31;
      if(!r.f.root.visible) continue;
      field(r,g,pose(r,g,now));
      spark(r,g,last);
    }
    last=arrows;
  }};
}
