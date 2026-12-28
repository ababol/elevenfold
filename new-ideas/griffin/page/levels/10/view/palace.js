// Cut and print the sheet in metres. The thin ink strokes are strips of
// geometry. Give the reverse a different print: it faces up after the slam.
import * as T from 'three';
import {rnd} from './kit.js';
const {sin, cos, PI} = Math;
const ink = 0x341939, teal = 0x164264, jade = 0x328794, light = 0x73c6bb,
  gold = 0xf49b33, foil = 0xffdf84, white = 0xfff2cd, card = 0xffce98,
  shade = 0xcf795e, red = 0xb02146, ruby = 0xee4540;

class Print {
  positions = []; colours = [];
  face(c, ...points) {
    const col = new T.Color(c);
    for (let i = 2; i < points.length; i++) {
      for (const p of [points[0], points[i-1], points[i]]) {
        this.positions.push(...p);
        // Ochre in the lower folds, a cool penumbra under the eaves.
        const h = Math.min(1, p[1]/6.6), edge = Math.min(1,Math.abs(p[0])*.48);
        const light = (.73+.39*h)*(1-.18*edge);
        this.colours.push(col.r*light, col.g*light*(.67+.34*h), col.b*light*(.86+.25*h));
      }
    }
  }
  rect(c, x, y, w, h, z) {
    this.face(c, [x,y,z], [x+w,y,z], [x+w,y+h,z], [x,y+h,z]);
  }
  strip(c, a, b, w, z) {
    const dx = b[0]-a[0], dy = b[1]-a[1], k = w*.5/Math.hypot(dx,dy);
    this.face(c,...[a,b,b,a].map(([x,y],i) => [x+dy*(i<2?k:-k),y-dx*(i<2?k:-k),z]));
  }
  star(c,x,y,r,z,n=4) {
    const point = i => [x+sin(i*PI/n)*r*(i%2?.32:.78),y+cos(i*PI/n)*r*(i%2?.32:1),z];
    for(let i=0;i<2*n;i++) this.face(c,[x,y,z],point(i),point(i+1));
  }
  mesh(options={}) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colours,3));
    const m = new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide, vertexColors:true, fog:false, ...options}));
    m.layers.set(1);
    return m;
  }
}

// The arc starts at the right springer. Keep the full clear width across
// the whole walking strip, even when the facade is flat.
const arc = (r,y,i,n=16) => [r*cos(PI*i/n), y+r*sin(PI*i/n)];
function arch(p,c,x,y,r,z) {
  const edge = i => [x+arc(r,y,i)[0],arc(r,y,i)[1],z];
  for(let i=0;i<16;i++) p.face(c,[x,y,z],edge(i),edge(i+1));
}
function parapet(p,w,h) {
  p.rect(ink,-w,0,2*w,h,0);
  p.rect(0xe4aa74,-w,.04,2*w,h-.1,-.09);
  for(const s of [-1,1]) {
    const x=s*w;
    p.face(gold,[x,0,0],[x,h,0],[x,h,-.09],[x,0,-.09]);
    p.rect(foil,x-.025,0,.05,h,-.105);
  }
  // Blind-stamped reverse and a double rule around the gilded margin.
  p.face(0xffcc89,[-w,.05,-.10],[w,.05,-.10],[w,h-.06,-.10]);
  for(let i=0;i<5;i++) p.star(foil,(i-2)*.74,h-.53,.18,-.116);
  p.star(0xd28353,0,h*.53,1.58,-.113,8);
  p.star(foil,0,h*.53,1.4,-.115,8);
  p.star(0xffbd78,0,h*.53,.92,-.118);
  for(const y of [.12,.26,h-.16]) p.rect(foil,-w,y,2*w,.07,-.105);
  p.face(gold,[-w,h,0],[w,h,0],[w,h,-.09],[-w,h,-.09]);
}
function bay(tower) {
  const p = new Print(), e = 6.72;
  parapet(p,2,e);
  p.rect(card,-1.97,.1,3.94,6.45,.02);
  p.face(white,[-1.95,.1,.03],[-1.95,6.45,.03],[1.94,6.45,.03]);
  for(const s of [-1,1]) {
    const x = s*1.78;
    p.rect(shade,x-.15,.42,.3,5.72,.05);
    p.rect(white,x-.12,.42,.18,5.72,.065);
    p.rect(gold,x-.2,5.74,.4,.21,.08);
    for(let i=0;i<4;i++) p.star(foil,x,1.15+i*1.27,.13,.09);
  }
  // Twin lancets, closed and cross-barred, in a deep carved recess.
  for(const [r,c,z] of [[1.52,shade,.05],[1.44,gold,.06],[1.36,ink,.07],[1.29,teal,.08]]) {
    arch(p,c,0,4.14,r,z);
    p.rect(c,-r,1.84,2*r,2.3,z);
  }
  for(const x of [-.61,.61]) {
    for(const [r,c,z] of [[.55,light,.09],[.48,ink,.1],[.41,jade,.11]]) {
      arch(p,c,x,3.84,r,z);
      p.rect(c,x-r,1.95,r*2,1.89,z);
    }
    p.face(teal,[x-.41,2,.12],[x+.41,3.8,.12],[x+.41,2,.12]);
    p.rect(ink,x-.046,1.98,.092,2.19,.13);
    p.rect(ink,x-.47,3.38,.94,.096,.13);
    p.star(foil,x,3.38,.17,.14);
    p.star(shade,x,.91,.32,.09);
  }
  p.star(foil,0,4.85,.395,.12,8);
  for(const [y,h,c] of [[0,.28,ink],[.26,.15,foil],[.44,.05,shade],[1.49,.34,shade],[5.98,.58,teal],[5.88,.12,ink],[6.5,.18,gold],[6.64,.07,white]]) p.rect(c,-2,y,4,h,.15);
  for(let j=-3;j<=3;j++) p.star(foil,j*.52,6.26,.15,.17);
  // A folded paper balcony. Its return and the two brackets flatten on impact.
  p.face(shade,[-1.52,1.65,.18],[1.52,1.65,.18],[1.52,1.65,.94],[-1.52,1.65,.94]);
  for(const s of [-1,1]) {
    const x=s*1.24;
    p.face(red,[x,.79,.07],[x,1.68,.07],[x,1.68,.97]);
    p.face(gold,[x,1,.09],[x,1.66,.09],[x,1.66,.74]);
  }
  p.rect(ink,-1.56,1.55,3.12,.34,.95);
  p.rect(foil,-1.56,1.69,3.12,.13,.98);
  p.rect(ink,-1.51,2.31,3.02,.16,.96);
  p.rect(gold,-1.52,2.42,3.04,.07,.98);
  for(let j=-4;j<=4;j++) {
    p.rect(ink,j*.343-.065,1.88,.13,.45,.95);
    p.star(foil,j*.343,2.12,.16,.97);
  }
  if(tower) {
    p.face(teal,[-2,6.68,0],[0,8.48,.21],[2,6.68,0]);
    p.face(jade,[-2,6.68,0],[0,8.48,.21],[0,6.68,.23]);
    for(const s of [-1,1]) {
      p.strip(foil,[s*2,6.69],[0,8.48],.12,.26);
      p.strip(light,[s*.93,6.72],[0,8.28],.06,.27);
    }
    p.star(gold,0,8.5,.38,.28);
  }
  return p.mesh();
}
function portal() {
  const p = new Print();
  for(const s of [-1,1]) {
    const x = s>0?1.7:-2.8;
    p.rect(card,x,0,1.1,7.15,0);
    p.rect(gold,x,0,1.1,7.15,-.09);
    p.face(gold,[s*1.7,1.6,.24],[s*1.7,4.85,.24],[s*1.7,4.85,-.09],[s*1.7,1.6,-.09]);
  }
  p.rect(card,-1.7,0,3.4,1.6,0);
  p.rect(foil,-1.7,0,3.4,1.6,-.09);
  for(let i=0;i<16;i++) {
    const v = (k,r,z) => [...arc(r,4.85,k),z];
    const a=arc(1.7,4.85,i), b=arc(1.7,4.85,i+1);
    p.face(card,[...a,0],[...b,0],[b[0],7.15,0],[a[0],7.15,0]);
    p.face(gold,v(i,1.7,.24),v(i+1,1.7,.24),v(i+1,1.7,-.09),v(i,1.7,-.09));
    for(const [r,t,c,z] of [[1.7,2.57,ink,.04],[1.7,2.45,gold,.08],[1.7,2.32,red,.1],[1.7,2.2,i%2?foil:gold,.16],[1.7,1.9,white,.24]]) {
      p.face(c,v(i,r,z),v(i+1,r,z),v(i+1,t,z),v(i,t,z));
      if(!i) for(const s of [-1,1]) p.rect(c,s<0?-t:r,.96,t-r,3.89,z);
    }
  }
  p.rect(ink,-2.8,0,5.6,1.35,.27);
  for(const s of [-1,1]) {
    p.rect(white,s*1.78-.065,0,.13,4.9,-.12);
    p.rect(foil,s*2.6-.06,0,.12,7.14,-.12);
  }
  p.rect(red,-2.8,.15,5.6,.9,.28);
  p.rect(gold,-2.77,1.05,5.54,.5,.3);
  p.rect(white,-2.77,1.39,5.54,.21,.33);
  for(let i=-4;i<=4;i++) p.star(foil,i*.59,.58,.23,.31);
  for(const s of [-1,1]) {
    p.rect(foil,s*2.15-.62,4.7,1.24,.26,.27);
    p.rect(ink,s*2.15-.62,4.61,1.24,.09,.27);
    p.face(teal,[0,7.14,.28],[s*2.8,7.14,.28],[0,9,.28]);
    p.strip(ink,[s*2.92,7.11],[0,9.12],.33,.32);
    p.strip(foil,[s*2.92,7.11],[0,9.12],.17,.35);
    p.strip(gold,[s*2.3,7.16],[0,8.76],.045,.35);
  }
  p.star(ink,0,7.5,1.04,.37,8);
  p.star(gold,0,7.5,.9,.4,8);
  p.star(white,0,7.5,.61,.41);
  return p.mesh();
}
function shutter() {
  const p = new Print();
  p.rect(ink,0,0,1.7,3.34,0);
  for(let i=0;i<3;i++) {
    const x=i*.54+.06;
    p.rect(red,x,.06,.5,3.22,.03);
    p.face(ruby,[x,.06,.04],[x,3.28,.04],[x+.5,3.28,.04]);
  }
  for(const y of [.27,2.86]) p.rect(gold,0,y,1.66,.18,.06);
  p.star(foil,.84,1.65,.61,.08);
  p.rect(red,.03,.03,1.64,3.28,-.02);
  for(const x of [.15,.78,1.45]) p.rect(ruby,x,.09,.11,3.16,-.04);
  for(const y of [.23,2.93]) p.rect(foil,0,y,1.68,.15,-.06);
  p.star(foil,.84,1.65,.53,-.075);
  return p.mesh();
}
function rent() {
  const p = new Print();
  for(let i=0;i<66;i++) {
    const x = 24*(i/66-.5), w=24/66, y=8.1+rnd(i)*.56, h=8.1+rnd(i+1)*.56;
    p.face(0x171137,[x,0,0],[x,y,0],[x+w,h,0],[x+w,0,0]);
    const dawn=new T.Color(0x813656);
    for(let n=p.positions.length-18;n<p.positions.length;n+=3) {
      if(!p.positions[n+1]) dawn.toArray(p.colours,n);
    }
    p.face(i%2?card:shade,[x,y,0],[x+w,h,0],[x+w*.85,h+rnd(i,1)*.44,0]);
    p.star(i%3?0x72527c:foil,x,rnd(i,2)*7.5,.04+.1*rnd(i,3),.08);
  }
  // Another layer of the book, visible through the rip. A nocturne
  // cut from two strips, in the same peaked shapes as the library.
  for(let j=0;j<2;j++) for(let i=0;i<26;i++) {
    const x=-12+i*.92, w=.92, y=.55+rnd(i,6+j)*(j?1.5:2.48);
    const z=.11+j*.03, c=j?0x251437:0x432051;
    p.rect(c,x,0,w,y,z);
    p.face(c,[x-.02,y,z],[x+.46,y+.25+rnd(i,9+j)*.87,z],[x+w+.02,y,z]);
    if(i%3) p.rect(j?0xcc6944:0xd5996f,x+.38,y-.28,.095,.2,z+.01);
  }
  for(const s of [-1,1]) for(let i=0;i<24;i++) {
    const y=i*.35;
    p.face(0x301738,[s*12,y,.18],[s*12,y+.35,.18],[s*(11.98-rnd(i,9)*.39),y+.26,.18]);
    p.face(i%2?card:shade,[s*12,y,0],[s*12,y+.35,0],[s*(12+rnd(i,7)*.5),y+.24,0]);
  }
  return p.mesh();
}
export function palace(root) {
  const hinge = new T.Group(), main = portal(), wings = [bay(true),bay(false),bay(false),bay(false),bay(true)];
  const doors = [shutter(),shutter()], gap = rent();
  const pool = new Print();
  pool.rect(0xffbb39,-1.7,-1.25,3.4,2.5,0);
  pool.rect(white,-1.68,-1.22,3.36,.18,.01);
  const mark = pool.mesh({transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  mark.rotation.x=-PI/2;
  const sun = new Print();
  for(const [x,w] of [[-1.68,3.36],[-1.65,.18],[-1.3,.09],[1.07,.27],[.78,.07],[-.7,.32]]) {
    sun.face(0xffcd6e,[x,5,-4],[x+w,5,-4],[x+w,0,0],[x,0,0]);
  }
  const ray = sun.mesh({transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  // A soft edge on the light shaft, with brighter slivers at the jambs.
  for(const m of [mark,ray]) {
    const {position,color}=m.geometry.attributes;
    for(let i=0;i<color.count;i++) {
      const t=position.getY(i);
      if(m===ray) {
        const k=i<6?1:.45;
        color.setXYZ(i,k*(t>0?2:.85),k*(t>0?1.18:.44),k*(t>0?.47:.09));
      }
      else color.setXYZ(i,1.6,.89,.26);
    }
  }
  root.add(hinge,gap,mark,ray);
  hinge.add(main,...wings,...doors);
  return {hinge,main,wings,doors,gap,mark,ray};
}

// The overlapping folds of the bib spring out as he starts running.
export function trimmings(root) {
  const p=new Print();
  // A fan of turquoise coverts rooted under the ivory ruff.
  for(const [x,y,a,l] of [[-.7,.45,-.58,1.52],[.7,.45,.58,1.52],[-.34,.83,-.35,1.93],[.34,.83,.35,1.93],[0,1.08,0,2.38]]) {
    const z=.24-.29*Math.abs(x);
    const v=(u,t,d)=>[x+cos(a)*u+sin(a)*t,y+sin(a)*u-cos(a)*t,z+d];
    for(const s of [-1,1]) {
      const col=s<0?0x8ffff9:0x00e2da;
      for(const [r,d,c] of [[1,0,ink],[.94,.04,foil],[.81,.09,col]]) {
        const h=l*(.53+.47*r);
        p.face(c,v(0,0,d+.24),v(s*.59*r,.19,d),v(s*.51*r,h*.71,d),v(0,h,d+.06));
      }
    }
  }
  const bib=p.mesh();
  // Concertina of crushed card over the back. The lower edge leaves
  // room to see the splayed foreleg and the flattened ruff.
  const q=new Print();
  let prev;
  for(const [x,h] of [[-3.6,.01],[-2.65,.83],[-1.85,.72],[-1.29,1.52],[-.92,1.24],[.24,1.42],[1.32,1.05],[1.78,1.19],[2.43,.62],[3.3,.01]]){
    const row=[[x,0,-2],[x,h*1.1,-.28],[x,h,1.3],[x,h*.68,2.52],[x,h*.68-.08,2.52]];
    if(prev) for(let j=0;j<4;j++){
      const c=j===3?gold:prev[j][1]>row[j][1]?shade:j===2?foil:white;
      q.face(c,prev[j],prev[j+1],row[j+1]);
      q.face(j===3?ink:card,prev[j],row[j+1],row[j]);
    }
    if(prev) {
      // Continue the gilded rule of the flat page over the ridge.
      const trim=(v,t)=>[v[0][0],v[2][1]*(1-t)+v[3][1]*t+.012,1.3+1.22*t];
      for(const t of [.65,.84]) q.face(foil,trim(prev,t),trim(row,t),trim(row,t+.07),trim(prev,t+.07));
    }
    prev=row;
  }
  const crimp=q.mesh();
  root.add(bib,crimp);
  return {bib,crimp};
}

// A single batch of torn, V-folded chips for both the rip and the landing.
export function debris(root) {
  const p=new Print();
  p.face(white,[-.5,0,0],[0,-.52,.19],[0,.5,.19],[-.42,.25,0]);
  p.face(card,[0,-.52,.19],[.62,-.09,0],[.34,.42,0],[0,.5,.19]);
  const chip=p.mesh(), scraps=new T.InstancedMesh(chip.geometry,chip.material,84);
  scraps.layers.set(1);
  scraps.frustumCulled=false;
  const col=new T.Color();
  for(let i=0;i<scraps.count;i++) scraps.setColorAt(i,col.set(i%7===0?ruby:i%3===0?foil:0xffffff));
  root.add(scraps);
  return {scraps,chip};
}
