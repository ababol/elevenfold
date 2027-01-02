// The same sockets carry both hides. Keep one local transform per joint
// from the blow, never integrate a second simulation in the picture.
import * as T from 'three';
import {figure,M} from './models.js';
import {X,Y,lerp as mix,smooth as e} from './kit.js';
import * as lion from './wyrm.js';
import * as coil from './eclipse.js';
import {dragon,poseDragon,skin3} from './dragon.js';
import {createSpine,createTells} from './dragon-tells.js';
import {createHeart} from './heart.js';
import {morning} from './areas.js';
const {sin,cos,PI,max,min,abs} = Math;
const v=new T.Vector3(), q=new T.Quaternion(), gold=new T.Color('#ff9d32'), ice=new T.Color('#5fd0ff');
const hump=(a,b,c,k)=>e(a,b,k)*(1-e(b,c,k));
function rig(D) {
  D.cast=[]; D.startHeat=new T.Vector3();D.startLight=new T.Vector3();
  for(const f of D.parts) {
    if(f.model.startsWith('wyrm-glass')) {f.root.visible=false; continue;}
    for(const o of [f.root,...Object.values(f.J)]) {
      const t=o.userData.struck={o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()};
      D.cast.push(t);
    }
  }
  D.root.visible=false;
  return D;
}
function save(D) {
  for(const t of D.cast) {
    t.p.copy(t.o.position); t.q.copy(t.o.quaternion); t.s.copy(t.o.scale);
  }
  D.damage=D.hurt.value;
  if(D.light)D.startLight.copy(D.light.position);
  if(D.heat)D.startHeat.copy(D.heat.value);
}
function restore(D) {
  for(const t of D.cast) {
    t.o.position.copy(t.p); t.o.quaternion.copy(t.q); t.o.scale.copy(t.s);
  }
  for(const f of D.parts) if(!f.model.startsWith('wyrm-glass')) f.root.visible=true;
}
function size(o,k) { o.scale.multiplyScalar(max(.0001,k)); }
function couple(o,p,r,t) {
  const a=o.userData.struck;
  o.position.lerpVectors(a.p,p,t);
  o.quaternion.slerpQuaternions(a.q,r,t);
}
function surface(D,b,behind,damage) {
  D.root.visible=true;
  behind(D.behind.value);
  for(const f of D.parts) {
    f.flash.w=b.flash>0?.55:0; f.hurt.value=damage;
    f.behind.value.copy(D.behind.value);
  }
}
// Evaluate the flight rig in a private idle pose. The same oscillators
// carry on at the end, but no attack, aim or gameplay heart is written.
const stand={mode:'idle',track:[],flash:0,shut:0,face:1};
function flight(L,b,d,k,fold,roar) {
  stand.x=b.x; stand.y=b.y; stand.face=d;
  if(L.of!==b){L.of=null; lion.motion(L,stand,0);}
  L.bends.fill(0); L.slope=0; L.recoil.fill(0);
  L.yaw=L.turn=d*PI/2; L.time=k*b.long;
  L.fold=fold; L.roar=roar;
  L.heat.value.set(1,1+.16*sin(L.time*6),L.time);
  lion.line(L,stand,1,0); lion.face(L,stand,1);
  lion.wings(L,stand); lion.paws(L,1); lion.lash(L,1);
  L.of=b; L.last='change'; L.plan=b;
}
function dawn(G,L,b,k,d) {
  const gather=e(.005,.31,k), bow=hump(.015,.265,.53,k);
  const proud=hump(.55,.78,.98,k), pulse=hump(.115,.285,.48,k);
  flight(L,b,d,k,1-e(.54,.815,k),proud*.81);
  L.head.root.rotateX(.64*bow);
  L.heat.value.y+=pulse*1.6;
  // Throat to haunch. Each old rib lifts and rolls over the ridge of
  // light, then tucks under a new one. Draw the tail in a hook below it.
  for(let i=0;i<34;i++){
    const o=G.stations[i], f=i/33, s=i, j=min(23,i), a=L.line[j];
    const t=e(.005+f*.08,.28+f*.205,k);
    const bend=max(0,s-23)*.55, angle=bend*.33*bow;
    v.copy(a.position);
    v.x-=d*bend*cos(angle); v.y+=bend*sin(angle)-bow*1.05*sin(f*PI);
    v.z=v.z*.42-.94;
    const onset=.245+abs(s-8)*(s<8?.026:.014);
    const lift=hump(onset-.09,onset+.012,onset+.116,k);
    couple(o,v,a.quaternion,t);
    o.rotateZ(.57*lift);
    const r=(1+.28*lift)*(1-e(onset,onset+.158,k));
    o.scale.lerp(v.setScalar(max(.0001,r)),e(0,.154,k));
  }
  for(let i=0;i<24;i++){
    const o=L.line[i], old=G.stations[i], start=.184+abs(i-8)*(i<8?.026:.014);
    const a=e(start,start+.17,k), release=e(.37,.69,k);
    o.position.x=mix(old.position.x,o.position.x,release);
    o.position.y=mix(old.position.y,o.position.y,release);
    o.scale.x*=max(.0001,a);o.scale.y*=max(.0001,a);o.scale.z=max(.0001,a);
  }
  G.body.root.visible=k<.755; L.body.root.visible=k>.184;
  const heart=e(.125,.305,k);
  for(const arm of L.shoulders){
    const c=arm.chest;
    v.copy(G.body.J.b8.position); v.z=arm.a*.86*(-d)-1;
    c.position.lerp(v,1-e(.29,.51,k));
    size(c,heart*(1+.16*pulse)); size(arm.heart,1+1.04*pulse);
    arm.vault.rotation.x-=.46*pulse; arm.keel.rotation.x+=.39*pulse;
    const offset=arm.a*d<0?.038:0, spread=e(.442+offset,.757+offset,k);
    size(arm.wing,spread*(1+.087*hump(.66,.79,.92,k)));
    arm.wing.rotateX(-.77*(1-spread));
    for(let i=0;i<4;i++){
      const u=e(.515+i*.042+offset,.716+i*.042+offset,k);
      size(arm.rays[i],u); size(arm.webs[i],u*u);
    }
  }
  L.chest.root.visible=k>.125; L.wings.root.visible=k>.442;
  for(const h of L.hips){
    h.claws.scale.setScalar(1);
    const o=G.legs.J[h.leg.name], start=(h.front?.282:.438)+(h.a*d<0?.035:0);
    const t=e(start,start+.184,k);
    v.copy(h.leg.position);v.z=v.z*.42-.94;
    couple(o,v,h.leg.quaternion,e(.03,start+.05,k));
    size(o,1-e(.31,1,t)); size(h.leg,e(0,.71,t));
    size(h.claws,e(.39,1,t));
  }
  L.legs.root.visible=k>.282; G.legs.root.visible=k<.658;
  const fan=G.tail.root, last=G.body.J.b33;
  couple(fan,last.position,last.quaternion,e(0,.14,k));
  size(fan,1-e(.59,.744,k));fan.visible=k<.744;
  L.tail.root.visible=k>.424;
  for(let i=0;i<5;i++) size(L.links[i],e(.424+.024*i,.626+.024*i,k));
  // Match the eye pivots, then close the old jaw inside the new skull.
  const h=G.head.root, n=L.head.root;
  v.copy(n.position); v.z=v.z*.42-.94;
  couple(h,v,n.quaternion,gather);
  const skull=e(.373,.565,k);
  size(n,e(0,.69,skull)); size(h,1-e(.31,1,skull));
  n.visible=k>.373; h.visible=k<.565;
  G.J.jaw.rotation.x=mix(G.J.jaw.rotation.x,L.J.jaw.rotation.x,gather);
  for(const name in G.J) if(name.startsWith('whisker')||name.startsWith('horn'))
    size(G.J[name],1-e(.357,.536,k));
  L.mane.root.visible=k>.386;
  for(let i=0;i<L.curls.length;i++) {
    const u=e(.386+.014*i,.577+.014*i,k);
    size(L.curls[i],u); L.curls[i].rotateX(-1.28*(1-u));
  }
  v.copy(G.body.J.b8.position);v.z+=1.4;
  G.light.position.lerpVectors(G.startLight,v,e(0,.15,k));
  G.light.color.copy(ice).lerp(gold,e(.08,.295,k));
  G.light.intensity=(7+10*pulse)*(1-e(.32,.68,k));
  skin3.value.set(k,0,0);
  G.root.visible=k<.755;
}

export function changes(scene,forms,behind,rings,camera,sky,halo,seen) {
  let G,L,E,owner,old,d,exit;
  function prepare(){
    if(G)return G;
    G=rig(dragon()); L=forms[2]=rig(lion.make()); E=forms[3]=rig(coil.make());
    // Use the glass shader's molten colour, with a different arrival
    // time at every cut along the original (straight) piece of glass.
    for(const f of G.parts) {
      const m=f.mesh.material, before=m.onBeforeCompile;
      const delay=f===G.body?'abs(vP.z+4.1)*.025':f===G.legs?'abs(vP.z+3.)*.03':f===G.tail?'.36':'.17';
      m.onBeforeCompile=(s,r)=>{
        before(s,r);
        s.fragmentShader=s.fragmentShader.replace('if (skin3.x +',`
          float melt=smoothstep(.15,.295,skin3.x-(${delay}));
          if (skin3.x +`).replace('1. - skin3.x','1. - melt').replace('sun3 * skin3.x','sun3 * melt');
      };
      m.customProgramCacheKey=()=>f.model;
    }
    G.previewSpine=createSpine(T,34); G.previewTells=createTells();
    G.stations=Array.from({length:34},(_,i)=>G.body.J['b'+i]);
    scene.add(G.root,L.root,E.root);
    exit=moonStair(E,scene,halo,behind,seen);
    return G;
  }
  function show(b){
    const active=b.mode==='change';
    if(owner && (owner!==b||!active||old!==(b.phase===2?G:L))){
      restore(old);old.root.visible=false;
      if(old===L)L.heat.value.copy(L.startHeat);
      for(const f of E.parts) f.root.visible=f!==E.shed;
      E.J.arc0.scale.setScalar(1); E.J.arc1.scale.setScalar(1);
      G.light.color.copy(ice); skin3.value.setScalar(0);
      owner=null;
    }
    if(exit && exit(b)){
      G.root.visible=L.root.visible=false;
      return true;
    }
    if(!active)return false;
    prepare();
    const k=b.change, day=b.phase===2;
    if(!owner){
      const incoming=day?L:E;
      incoming.hurt.value=0;
      for(const f of incoming.parts)f.fade.value=0;
      owner=b; old=day?G:L; d=b.cast.face;
      if(day && G.of!==b) { G.hurt.value=0; preview(G,b); }
      if(!day && L.of!==b) {
        L.hurt.value=0;
        flight(L,b,d,0,0,0);
        for(const hip of L.hips)hip.claws.scale.setScalar(1);
      }
      save(old);
      d=Math.sign(v.set(0,0,1).applyQuaternion(old.head.root.quaternion).x)||d;
    }
    restore(old);
    surface(old,b,behind,old.damage*(1-e(.055,.34,k)));
    const next=day?L:E;
    surface(next,b,behind,0);
    window.BODY=next;
    if(day) {
      E.root.visible=false; dawn(G,L,b,k,d);
      ray.copy(G.light.position).sub(camera.position).normalize();
      flyRings(rings.sets,L,camera,sky,b,k,d);
    } else {
      G.root.visible=false;
      eclipse(L,E,b,k,d);
    }
    return true;
  }
  return {prepare,show};
}

// Feed two loops into the crest. The outer loop climbs into the solar halo.
function flyRings(sets,L,camera,sky,b,k,d){
  for(const s of sets){
    const g=s.of;
    if(!g)continue;
    let rank=0;
    for(const x of BOWLS) if(abs(x-b.cast.x)<abs(g.x-b.cast.x) ||
      abs(x-b.cast.x)===abs(g.x-b.cast.x)&&x<g.x) rank++;
    if(!g.boss)rank=g.x>4500?3:4;
    const sun=rank>=2, t=k-.135-rank*.058, rise=e(0,.177,t);
    const f=e(.044,sun?.563:.363,t), lock=e(.29,.456,t);
    const r=s.ring,u=s.u;
    r.visible=true; s.beams.visible=rise<1;
    s.bowl.position.y=s.up*(1-e(0,.136,k))-2*e(.045,.201,t);
    s.bowl.visible=t<.201;
    s.beams.scale.y*=1-rise;
    u.on.value=1;
    u.call.value=max(g.x===b.cast.called?1-e(0,.15,k):0,e(.023,.22,t));
    let tx=L.head.root.position.x-d*(rank?.48:1.04), ty=L.head.root.position.y+(rank?1.49:.53);
    let radius=rank?.94:1.36;
    if(sun){
      const dir=sky.now.dir, z=-camera.position.z/min(-.1,dir.z);
      tx=camera.position.x+dir.x*z; ty=camera.position.y+dir.y*z;
      radius=z*.112;
    }
    const arc=4*f*(1-f);
    r.position.set((tx-X(g.x))*f, mix(1+ringR(g)*.05,ty,f)+1.15*rise*(1-f)+arc*(sun?.43+(rank-2)*1.6:1.16),arc*(sun?-3.2:1.6));
    r.scale.setScalar(mix(ringR(g)*.05,radius,f));
    r.rotation.set(.65*arc, d*(.87*arc+(sun?0:.51*lock)),d*(f*3.1+lock*2.7));
    u.wind.value=sun?e(.54,.614,t):e(.354,.477,t);
    r.visible=u.wind.value<1; s.root.visible=r.visible;
  }
}
export const falling=()=>boss?.mode==='fallen' && gate && !gate.open;
const fallTime=()=>1-boss.crumble/boss.fell;
export function heavens(){
  if(falling()){
    morning.eclipse=1-e(.155,.744,fallTime());
    morning.noon=0;
    return true;
  }
  if(boss?.mode!=='change')return false;
  const k=boss.change;
  morning.eclipse=boss.phase===3?e(.185,.55,k):0;
  morning.noon=boss.phase===2?e(.17,.802,k):1-morning.eclipse;
  return true;
}

// Sail the towers round their own pivots. On the way to the globe,
// clear the skyline before the road is carried to the round map.
export function skyline(W,dial,lotus) {
  const active=boss?.mode==='change', day=boss?.phase===2,k=boss?.change;
  const sink=falling()?1-e(.52,.92,fallTime()):active&&!day?e(.125,.539,k):0;
  const down=active&&day?1-e(.55,.885,k):sink;
  if(lotus)lotus.position.y=-1.9*down;
  if(dial?.root.visible)dial.root.position.y-=58*down;
  for(const m of W.marks) {
    if(m.turn3===undefined)m.turn3=m.y;
    if(m.far===110) {
      const t=active&&day?e(.204+.066*m.seed,.795+.074*m.seed,k):+!!other.noon;
      m.g.rotation.z=PI*t;
      m.y=mix(m.turn3,(other.hold?21:13.5)-m.turn3*.4,t)+sink*(falling()?-36:43);
    } else m.y=m.turn3-55*sink;
  }
}

// A warm front centred on the breast, a setting crescent and a second,
// rising disc. At totality the little moon catches up with the sun.
const skyLens={value:new T.Vector2()},skyCue={value:new T.Vector4()}, ray=new T.Vector3(), sunDir=new T.Vector3();
export function installSky(mat) {
  mat.uniforms.castSky=skyCue;
  mat.uniforms.castLens=skyLens;
  mat.vertexShader='uniform vec2 castLens;\n'+mat.vertexShader.replace('vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);',
    'vec4 p=mat4(mat3(viewMatrix))*vec4(position,1.); if(castLens.x>0.)p.xy*=castLens; p=projectionMatrix*p;'); // before the projection: on phones the far land is drawn in strips, each with its middle elsewhere (core/view/backdrop.js)
  mat.fragmentShader='uniform vec4 castSky;\n'+mat.fragmentShader
    .replace('float l=length(m)',`vec2 orig=m;
      if(castSky.x>0.) {
        float a=castSky.x;
        float spread=distance(q.xy,castSky.yz);
        float heat=smoothstep(.13,.33,a)*(1.-smoothstep(.48,.73,a));
        c+=vec3(.39,.091,.014)*heat*exp(-abs(spread-(a-.2)*1.32)*7.);
        vec2 moon=m*mix(.040,.085,noon)/.04+vec2(-2.2,9.)*smoothstep(.13,.59,a);
        float rim=smoothstep(.86,.90,length(moon-mix(vec2(.40,.24),vec2(2.4,1.),night)));
        c+=sunC*(1.-smoothstep(.97,1.01,length(moon)))*rim*(1.-smoothstep(.34,.58,a))*mix(2.3,1.7,night)*glow;
        m.y+=5.8*(1.-smoothstep(.19,.72,a));
      }
      float l=length(m)`)
    .replace('c+=face*','if(castSky.x>0.)bite=smoothstep(.16,.4,castSky.x); c+=face*')
    .replace('}else c=mix(c,ground',`
      if(castSky.w>0.){
        float cover=smoothstep(.014,.374,castSky.w);
        float edge=length(orig-vec2(4.4,.51)*(1.-cover));
        c=mix(c,vec3(.004,.003,.014),(1.-smoothstep(.97,1.006,edge))*smoothstep(.04,.19,castSky.w)*(1.-smoothstep(.39,.55,castSky.w)));
      }
    }else c=mix(c,ground`);
}
export function skyPath(u,light){
  skyCue.value.setScalar(0);
  if(falling()){
    const t=1-e(.11,.602,fallTime());
    u.sunD.value.lerp(sunDir.set(0,-.21,-1).normalize(),t).normalize();
    light.lerp(sunDir.set(.45,.62,.65).normalize(),t).normalize();
    return true;
  }
  if(boss?.mode!=='change')return false;
  const k=boss.change;
  if(boss.phase===2)skyCue.value.set(k,ray.x,ray.y,0);
  else {
    skyCue.value.w=k;
    u.noon.value=1;
    const t=e(.194,.55,k);
    u.sunD.value.lerp(sunDir.set(0,-.21,-1).normalize(),t).normalize();
    light.lerp(sunDir.set(.45,.62,.65).normalize(),t).normalize();
  }
  return true;
}

// Turn the folded ribs into successive fins. Grow by paying out length
// along the path. All stations ahead of the tip stay at the tip, including
// the sting, so a hidden bone cannot draw a thread across the sky.
const orbit={mode:'idle',t:1,track:[],turn:0,shut:0,flash:0,thrown:0};
const pitch=new T.Quaternion(), axis=new T.Vector3(0,1,0), yaw=new T.Quaternion(), pivot=new T.Vector3();
const vertical=new T.Vector3(), lateral=new T.Vector3(), frame=new T.Matrix4();
function eclipse(L,E,b,k,d) {
  const side=b.wind||-b.face, t=k*b.long, lift=e(.008,.296,k);
  const tilt=hump(.035,.232,.493,k);
  // Start at the idle solution at this exact time. No inherited angular
  // lag on a seek, including across the 810 pixel seam.
  orbit.x=b.x; orbit.y=b.y; orbit.wind=side;
  E.J.arc0.scale.setScalar(1); E.J.arc1.scale.setScalar(1);
  if(E.owner!==b){
    E.owner=null; coil.pose(E,orbit,t,0);
  }
  E.owner=orbit; E.d=side; E.turn=E.reverse=0;
  E.time=t; E.armed=false; E.sunReady=false; E.jaw=-.16+.04*sin(t*3.1);
  coil.pose(E,orbit,t,0);
  E.owner=b; E.mode='change';
  const face=mix(d,-side,e(.08,.33,k));
  yaw.setFromAxisAngle(axis,face*PI/2);
  const h=L.head.root,n=E.head.root;
  pivot.set(X(b.x)-face*.54,Y(b.y)+.54*tilt,-1);
  const chin=e(.29,.488,k);
  pivot.lerp(n.position,chin);
  q.copy(yaw); v.set(1,0,0); q.multiply(pitch.setFromAxisAngle(v,-.64*tilt));
  q.slerp(n.quaternion,chin);
  couple(h,pivot,q,lift); couple(L.mane.root,pivot,yaw,lift);
  L.J.jaw.rotation.x+=.59*tilt;
  const skull=e(.194,.41,k);
  size(h,1-e(.31,1,skull));
  size(n,e(0,.71,skull));
  n.position.lerp(h.position,1-chin); n.quaternion.slerp(h.quaternion,1-chin);
  h.visible=k<.41;n.visible=k>.194;
  E.J.jaw.rotation.x+=.55*tilt;
  size(E.J.arc0,e(.28,.432,k)); size(E.J.arc1,e(.296,.469,k));
  // The last ember climbs from the vault into the fork of the horns.
  const ember=e(.244,.414,k);
  v.copy(L.line[8].userData.struck.p);
  v.lerp(h.position,lift); v.x-=face*1.65; v.y-=.68;
  v.sub(n.position).applyQuaternion(q.copy(n.quaternion).invert());
  E.J.sun.position.lerp(v,1-ember);
  size(E.J.sun,e(.222,.374,k));
  for(let i=0;i<L.curls.length;i++)size(L.curls[i],1-e(.21+i*.008,.371+i*.008,k));
  L.mane.root.visible=k<.48;
  L.heat.value.set(e(0,.152,k),1.85*(1-e(.175,.385,k)),t).lerp(L.startHeat,1-e(0,.145,k));
  for(let i=0;i<24;i++) {
    const o=L.line[i], s=i/23, a=.264+.125*s;
    v.copy(pivot); v.x-=face*6.85*s; v.y-=2.14*sin(s*1.93)*tilt;
    couple(o,v,yaw,lift);
    size(o,1-e(a,a+.115,k));
  }
  L.body.root.visible=k<.505;
  for(const arm of L.shoulders){
    const w=arm.wing;
    v.copy(L.line[11].position);v.y+=.57; v.z-=face*.64*arm.a;
    couple(w,v,yaw,lift);
    const fold=e(.096,.369,k);
    w.rotateX(-1.36*fold+.32*tilt);
    w.rotateZ(arm.a*(.32-.89*fold)*lift);
    size(w,1-e(.292,.475,k));
    for(let i=0;i<4;i++){
      const a=e(.123+.037*i,.302+.037*i,k);
      size(arm.webs[i],1-a); size(arm.rays[i],1-.93*a);
      arm.rays[i].rotateX((i-1.5)*.49*a);
    }
    const c=arm.chest;
    v.copy(L.line[8].position);v.z-=arm.a*face*.86;
    couple(c,v,yaw,lift);
    size(c,1-e(.213,.394,k));
  }
  L.chest.root.visible=k<.394; L.wings.root.visible=k<.475;
  for(const hip of L.hips){
    const a=hip.front?.286:.379;
    v.copy(L.line[hip.front?13:20].position); v.z-=hip.a*face*.65;
    couple(hip.leg,v,yaw,lift);hip.leg.rotateX(.58*lift);
    size(hip.leg,1-e(a,a+.134,k));
  }
  L.legs.root.visible=k<.513;
  L.links[0].position.copy(L.line[23].position);
  L.links[0].quaternion.slerp(yaw,lift);
  for(let i=0;i<5;i++)size(L.links[i],1-e(.42-i*.015,.546-i*.009,k));
  L.tail.root.visible=k<.546; L.root.visible=k<.546;

  const path=E.line, reach=8+46.05*e(.29,.89,k);
  const wrap=e(.555,.937,k);
  const cool=1.025*(1-e(.31,.82,k));
  E.head.hot.value=E.body.hot.value=E.crown.hot.value=E.legs.hot.value=E.tail.hot.value=cool;
  E.body.root.visible=k>.182;
  for(let i=0;i<=50;i++){
    const a=path[i], s=i*1.081, r=min(s,reach);
    const curve=e(.288,.625,k), angle=r*.093*curve;
    v.set(n.position.x+side*mix(r,10.75*sin(angle),curve),
      n.position.y-2.14*sin(min(r,10)*.282)*tilt-10.75*(1-cos(angle)),
      mix(-1.36,-4.27,e(0,8,r)));
    a.p.lerp(v,1-wrap);
    if(i && s>reach+1.081)a.p.copy(path[i-1].p);
    const grow=e(.182+.017*min(8,s),.302+.017*min(8,s),k);
    const taper=e(-1.1,2.4,reach-s+3.6*e(.802,.925,k));
    a.size=max(.0001,grow*taper);
    a.pack=mix(1,a.pack,wrap);
  }
  for(let i=0;i<=50;i++){
    const a=path[i],o=a.bone;
    if(wrap<1){
      v.subVectors(path[max(0,i-1)].p,path[min(50,i+1)].p);
      if(v.lengthSq()>.00001){
        v.normalize(); vertical.set(side*v.y,-side*v.x,0).normalize();
        lateral.crossVectors(vertical,v);
        a.q.setFromRotationMatrix(frame.makeBasis(lateral,vertical,v));
      }
    }
    o.position.copy(a.p);o.quaternion.copy(a.q);
    const r=a.size*a.wide;
    o.scale.set(r,r,a.size*a.pack);
  }
  for(const band of E.bands)coil.mount(E,band.eye,band.s);
  // Restore the idle hinge rotations on the new backbone.
  for(let i=0;i<15;i++){
    const a=E.bands[i],start=.29+.033*i;
    const fin=e(start,start+.147,k),flare=hump(start+.073,start+.145,start+.223,k);
    const flutter=sin(t*2.95-i*.89);
    coil.mount(E,a.ray,a.s);coil.mount(E,a.door,a.s);
    a.ray.rotateX(.10*flutter-.91*(1-fin));
    size(a.ray,fin*(1+.19*flare));
    a.door.translateY(.055*flutter*a.ray.scale.x);a.door.rotateX(.035*flutter);
    a.door.scale.z*=min(1.1,max(.62, min(i?a.eye.position.distanceTo(E.bands[i-1].eye.position):4,
      i<14?a.eye.position.distanceTo(E.bands[i+1].eye.position):4)/3.15));
    size(a.door,e(start-.046,start+.09,k));a.eye.scale.y*=.003;
  }
  E.crown.root.visible=k>.244;
  for(let i=0;i<4;i++){
    const foot=E.feet[i], ph=t*2.55+i*2.04;
    coil.mount(E,foot.leg,foot.s);
    foot.leg.rotateX(.21*sin(ph)+(i<2?.19:-.19));
    foot.leg.rotateZ((i%2?-1:1)*.23);
    size(foot.leg,(i>1?1.06:.89)*e(i<2?.295:.626,i<2?.445:.787,k));
  }
  E.legs.root.visible=k>.295;
  coil.mount(E,E.tail.root,54.05);
  E.tail.root.visible=k>.792; size(E.tail.root,e(.792,.935,k));
}

// Match the sky's angular field before switching to the wide frustum
// reserved for the bent road. Leave the actual planet camera alone.
export function lens(camera,actors){
  skyLens.value.set(0,0);
  if((boss?.mode!=='change'&&!falling())||boss.phase!==3||other.globe)return;
  const k=boss.change, t=falling()?1-e(.51,.875,fallTime()):e(.185,.55,k);
  const P=camera.projectionMatrix.elements;
  skyLens.value.set(1/mix(1,1.6*max(1,camera.aspect)*P[0],t),1/mix(1,1.6*P[5],t));
  if(falling()){
    for(const animal of beasts){
      const a=actors.get(animal);
      if(a?.used)a.root.position.x+=t*(animal.x<gate.foot?-29:29);
    }
    return;
  }
  for(const u of units){
    const a=actors.get(u);
    if(!a?.used)continue;
    // Leave the company on the distant bridge as Sella rises.
    const fall=e(.181+.043*(u.seed||0),.539,k);
    a.root.position.z-=fall*58;
    a.root.position.x-=fall*18;
    a.root.position.y-=fall*34;
  }
}
export function frameChange(at) {
  if(falling()){
    const k=fallTime(), hold=1-e(.77,1,k);
    at.high*=e(.51,.845,k);
    at.cx=mix(at.cx,X(gate.x)-1.9,hold);
    at.cy=mix(at.cy,4.54,hold);
    at.dist=mix(at.dist,25,hold);
    return at;
  }
  if(boss?.mode!=='change')return at;
  const k=boss.change;
  if(boss.phase===3) {
    const t=e(.235,.55,k);
    at.high*=1-t;
    at.cx=mix(at.cx,X(p.x),t);
  } else {
    const t=hump(.018,.415,.99,k);
    at.dist*=1-.106*t;
    at.cx=mix(at.cx,X(boss.x)-boss.cast.face*2.7,.53*t);
  }
  return at;
}

export function raiseGlobe(W,shine){
  const k=falling()?1-e(.314,.51,fallTime()):boss?.mode==='change'?e(.55,.728,boss.change):1;
  W.spokes.position.y=-9*(1-k);
  W.canal.uniforms.style.value.x=shine*(1-.94*k);
}

// A developer jump or a late arrival may have no previous drawing.
// Reconstruct a private track rather than decorating the rules' samples.
const ghost={track:[],mode:'idle',phase:1,arm:true,v:0,shut:0,flash:0};
const trail=Array.from({length:130},()=>({x:0,y:0}));
function preview(G,b){
  ghost.track.length=b.track.length;
  for(let i=0;i<b.track.length;i++){
    const a=ghost.track[i]=trail[i], p=b.track[i];
    a.x=p.x; a.y=p.y; a.up=null;
  }
  ghost.x=b.cast.x;ghost.y=b.cast.y;ghost.face=b.cast.face;
  G.time=G.walk=G.lids=G.jaw=0;G.z=-1.2;
  const spine=G.spine,tells=G.tells;
  G.spine=G.previewSpine;G.tells=G.previewTells;
  poseDragon(G,ghost,0,0);
  G.spine=spine;G.tells=tells;
}

// The last moon. Bind the existing gate to the same 51 stations as the
// serpent. Two weights per vertex keep the chased lines on the rim intact.
// The seventeen treads are separate rigid islands in the GLB.
function bindMoon(){
  const m=M['way-out'];
  if(m.moon)return m.moon;
  const ring=[],steps=[];
  function joint(name,x,y,z){
    const world=[x,y,z], index=m.joints.length;
    m.joints.push({name,world,at:world,parent:null});
    return {name,index,at:new T.Vector3(x,y,z)};
  }
  for(let i=0;i<=50;i++){
    const a=3.11-4.22*i/50, r=3.22+.6*Math.pow(abs(i/25-1),2);
    ring.push(joint('rim'+i,-.34+r*sin(a),4.2-r*cos(a),-1.94));
  }
  for(let i=0;i<17;i++) steps.push(joint('rise'+i,-4.03+i*.36,.14+i*.273,.62-.0103*i*i));
  const pier=joint('quay',-2.59,.16,-1.52);
  for(const g of m.solid){
    const {position:p,skinIndex:s,skinWeight:w}=g.attributes;
    for(let i=0;i<p.count;i++){
      const tag=m.joints[s.getX(i)].name;
      if(tag.startsWith('stair')) s.setX(i,steps[Math.round((p.getY(i)-.14)/.273)].index);
      else if(tag.startsWith('crescent')){
        const u=max(0,min(49.9999,(3.11-Math.atan2(p.getX(i)+.34,4.2-p.getY(i)))*50/4.22));
        const j=Math.floor(u),weight=Math.round(255*(u-j));
        s.setXY(i,ring[j].index,ring[j+1].index);
        w.array[i*4]=255-weight;w.array[i*4+1]=weight;
      } else s.setX(i,pier.index);
    }
    s.needsUpdate=w.needsUpdate=true;
  }
  return m.moon={ring,steps,pier};
}

function moonStair(E,scene,halo,behind,seen){
  const heart=createHeart(scene), from=new T.Vector4();
  const {ring,steps,pier}=bindMoon(), F=figure('way-out'), root=F.root;
  for(const a of [...ring,...steps,pier]) a.bone=F.J[a.name];
  for(const m of F.meshes)m.material.defines={...m.material.defines,STRAIGHT:1};
  const light=halo('#ffe2b0',9), sun=new T.Vector3(), origin=root.position;
  light.position.set(1.7,6,-2.4);root.add(light);scene.add(root);root.visible=false;
  const silver={value:0}, H=E.head.root, J=E.J;
  for(const f of E.parts){
    if(f===E.shed)continue;
    const m=f.mesh.material,before=m.onBeforeCompile;
    const u=f===E.head?'0.':f===E.tail?'1.':'clamp(-vP.z/54.05,0.,1.)';
    m.onBeforeCompile=(s,r)=>{
      before(s,r);s.uniforms.uSilver=silver;
      s.fragmentShader='uniform float uSilver;\n'+s.fragmentShader.replace('if (crack > 0.)',`
        float frost=smoothstep(.285,.418,uSilver-.406*(1.-${u}));
        if(frost>0. && ki!=13){
          float edge=1.-abs(dot(normal,normalize(vViewPosition)));
          vec3 enamel=vec3(.19,.42,.68)*(.64+.55*normal.y)+vec3(.68,.95,1.)*edge;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,enamel,frost);
          gl_FragColor.rgb+=vec3(1.,.55,.14)*frost*(1.-frost)*2.;
        }
        if (crack > 0.)`);
    };
    m.customProgramCacheKey=()=> 'eclipseMoon'+u;
  }
  let owner,anchor,side,complete=false;
  const line=E.line;
  function capture(b){
    if(E.owner!==b){
      orbit.x=b.x;orbit.y=b.y;orbit.wind=b.wind||-b.face;
      E.owner=null;coil.pose(E,orbit,0,0);
    }
    // Preserve the struck silhouette in the planet camera's frame, even
    // across a lap or a change of player, then settle on the fixed site.
    save(E);owner=b;side=E.d;
    anchor=origin.x+(other.globe?E.cx-X(p.x):0);
    for(const f of E.parts)f.initialReveal=f.reveal.value;
    sun.copy(J.sun.position).multiply(H.scale).applyQuaternion(H.quaternion).add(H.position);
    sun.x-=anchor;
  }
  // Bring the whole coil into view. The tail sweeps under the muzzle,
  // then the neck settles to the upper horn as the earth flattens.
  function bow(k){
    const dx=origin.x-anchor, nod=hump(.015,.142,.332,k);
    const meet=e(.242,.503,k),width=1+.64*(1-meet);
    const lift=hump(.065,.25,.455,k),reach=hump(.045,.246,.452,k);
    for(let i=0;i<=50;i++){
      const a=line[i],o=a.bone,t=o.userData.struck,u=i/50;
      const bend=e(.07+.053*u,.51-.13*u,k),at=ring[i].at;
      a.p.copy(t.p);a.p.x+=dx;
      a.p.y-=nod*(1-e(0,.27,u))*.84;
      v.set(at.x*width,4.2+(at.y-4.2)*width+.84*(1-meet),at.z).add(origin);
      a.p.lerp(v,bend);
      a.p.y+=lift*4.7*sin(PI*u);
      a.p.x+=side*reach*1.62*sin(PI*u);
      // A left-hand coil turns through depth to face the fixed stair.
      if(side<0)a.p.z-=6.4*sin(PI*u)*reach;
      o.position.copy(a.p);
    }
    for(let i=0;i<=50;i++){
      const a=line[i],o=a.bone,u=i/50,lock=e(.05,.313,k);
      v.subVectors(line[max(0,i-1)].p,line[min(i+1,50)].p).normalize();
      vertical.set(side*v.y,-side*v.x,0).normalize();lateral.crossVectors(vertical,v);
      q.setFromRotationMatrix(frame.makeBasis(lateral,vertical,v));
      if(side<0)q.multiply(yaw.setFromAxisAngle(pivot.set(0,0,1),PI*e(.11,.454,k)));
      a.q.copy(o.quaternion).slerp(q,lock);o.quaternion.copy(a.q);
      const front=k-.406*(1-u), close=e(.374,.518,front);
      o.scale.lerp(v.set(.81,.81,.29),e(.15,.43,k));
      size(o,1-.997*close);
    }
    H.position.copy(line[0].p);
    H.rotateX(.43*nod);
    yaw.setFromAxisAngle(axis,-PI/2);H.quaternion.slerp(yaw,e(.123,.489,k));
    size(H,(1-.34*e(.13,.5,k))*(1-.996*e(.668,.866,k)));
    J.jaw.rotation.x=mix(J.jaw.rotation.x,-.16,e(.015,.193,k));
    J.eyeL.scale.y=J.eyeR.scale.y=max(.014,J.eyeL.scale.y*(1-e(.065,.21,k)));
    size(J.arc0,1-e(.58,.8,k));size(J.arc1,1-e(.62,.834,k));
    size(J.wound,1-e(.04,.23,k));size(J.gullet,1-e(.04,.194,k));
  }
  // Carry sockets with the spine, preserving the struck hinge offsets at
  // the start. Only the ray leaves the socket, travelling with its tread.
  function socket(o,s,k){
    const u=min(49.9999,s*50/54.05),i=Math.floor(u),a=line[i],b=line[i+1];
    const t=e(.025,.24,k);
    v.lerpVectors(a.bone.userData.struck.p,b.bone.userData.struck.p,u-i);
    o.position.sub(v).multiplyScalar(1-t);
    o.position.add(v.lerpVectors(a.p,b.p,u-i));
    o.quaternion.slerp(q.slerpQuaternions(a.q,b.q,u-i),t);
  }
  // Pull the smallest apical fins down behind the jaw so the dark disc
  // remains legible between the last two moving steps.
  function tread(j,o,k){
    const a=steps[j],r=a.bone,age=k-.353-.0248*j;
    const turn=e(0,.169,age), bloom=e(.023,.132,age);
    r.position.copy(o.position).sub(origin).lerp(a.at,turn);
    r.position.y+=(.38+.48*sin(PI*j/16))*sin(PI*turn)-.047*hump(.117,.168,.218,age);
    r.position.z+=1.43*sin(PI*turn);
    r.rotation.z=(1-turn)*1.34;
    r.scale.set(max(.0001,bloom),max(.0001,turn),max(.0001,bloom));
    if(j>0&&j<16){
      o.position.copy(r.position).add(origin);
      o.rotateX(2.26*turn);
      o.scale.x*=1+.64*turn;
      size(o,1-e(.029,.133,age));
    }
  }
  function stairs(k){
    const end=E.tail.root;
    socket(end,54.05,k);size(end,1-e(.27,.477,k));end.visible=k<.477;
    for(const f of E.feet){
      socket(f.leg,f.s,k);const tuck=e(.12,.38,k-f.s*.002);
      f.leg.rotateX(tuck*1.6);size(f.leg,1-tuck);
    }
    E.legs.root.visible=k<.47;
    const base= pier.bone, plant=e(.341,.506,k);
    base.position.copy(end.position).sub(origin).lerp(pier.at,plant);
    base.scale.setScalar(max(.0001,plant));
    tread(0,end,k);
    for(let i=0;i<15;i++){
      const a=E.bands[i],age=k-.0248*(15-i);
      socket(a.eye,a.s,k);socket(a.door,a.s,k);socket(a.ray,a.s,k);
      size(a.eye,1-e(.06,.262,age));size(a.door,1-e(.278,.438,age));
      const crown=1-e(0,6,i);
      a.ray.rotateX((1.06-.7*crown)*e(.218,.395,age));
      size(a.ray,(1-(.24+.44*e(5,14,i))*e(.115,.36,k))*(1-.64*crown*e(.41,.669,k)));
      tread(15-i,a.ray,k);
    }
    E.crown.root.visible=k<.862;
    tread(16,H,k);
    // Fold all of the still unmade arc inside the advancing silver edge.
    const tip=50*(1-e(.358,.828,k));
    const j=min(49,Math.floor(tip));
    pivot.lerpVectors(ring[j].at,ring[j+1].at,tip-j);
    for(let i=0;i<=50;i++){
      const a=ring[i],grow=e(-1,5,i-tip+5*e(.815,.87,k));
      a.bone.position.copy(pivot).lerp(a.at,grow);
      a.bone.scale.setScalar(max(.0001,grow));
    }
    E.body.root.visible=k<.924;
  }
  function roll(k,t){
    v.set(-1.11,6.78,.9).add(origin);
    pivot.copy(sun);pivot.x+=origin.x;
    v.lerp(pivot,1-e(.059,.409,k));
    v.y+=.57*hump(.072,.203,.389,k);
    // Stay in the stair's moving frame through the last lap. The rim
    // in eclipse-head has radius .664 before the sun bone scales it.
    if(t>=1.75){
      from.set(v.x,v.y,v.z,.664*mix(J.sun.userData.struck.s.x,1.16,e(.11,.506,k)));
      J.sun.scale.setScalar(.0001);
      return;
    }
    J.sun.position.copy(v).sub(H.position).applyQuaternion(q.copy(H.quaternion).invert()).divide(H.scale);
    J.sun.scale.setScalar(max(.0001,mix(J.sun.userData.struck.s.x,1.16,e(.11,.506,k))*(1-e(.865,.983,k))/H.scale.x));
    E.head.hot.value=-e(.768,.917,k);
  }
  return b=>{
    const on=b.mode==='fallen'&&gate;
    if(owner&&(!on||b!==owner||gate.open)){
      restore(E);E.root.visible=E.shed.root.visible=false;E.owner=null;owner=null;silver.value=0;
      E.head.hot.value=0;
    }
    const t=on&&mate?mate.age:-1, x=on&&mate?(mate.from?.x??mate.x):0;
    if(t<1.75)heart.draw(-1);
    if(!on){root.visible=false;morning.k=0;return false;}
    const k=gate.open?1:fallTime();
    morning.k=e(.682,1,k);
    origin.set(X(gate.foot)+4.33,Y(floorAt(gate.foot)),0);
    root.visible=gate.open?seen(gate.x,120):k>.341;
    light.visible=k>.803;
    light.scale.setScalar(.01+9*e(.803,.977,k)+1.2*hump(.843,.928,1,k));
    if(gate.open){
      if(t>=1.75)heart.draw(t,X(x),Y(floorAt(x)),-.35,from.set(origin.x-1.11,origin.y+6.78,.9,.77));
      E.root.visible=false;window.BODY=null;
      if(complete)return true;
      complete=true;
      for(const a of ring){a.bone.position.copy(a.at);a.bone.scale.setScalar(1);}
      for(const a of steps){a.bone.position.copy(a.at);a.bone.scale.setScalar(1);a.bone.rotation.z=0;}
      pier.bone.position.copy(pier.at);pier.bone.scale.setScalar(1);
      return true;
    }
    complete=false;
    if(!owner)capture(b);
    restore(E);surface(E,b,behind,E.damage*(1-e(.02,.3,k)));
    for(const f of E.parts)f.reveal.value=f.initialReveal*(1-e(.03,.257,k));
    E.shed.root.visible=false;window.BODY=E;silver.value=k;
    bow(k);stairs(k);roll(k,t);
    if(t>=1.75)heart.draw(t,X(x),Y(floorAt(x)),-.35,from);
    return true;
  };
}
