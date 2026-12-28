// Cherry trees and flower garlands of the festival town: makeFestival() plants the trees, hangGarlands() dresses houses, walls and gate.
import * as T from 'three';
import {mats} from './models.js';
import {PHONE} from './mat.js';
import {rnd, lerp, clamp01} from './kit.js';

const tau = 2 * Math.PI, {sin, cos} = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const ink = c => new T.Color(c);

// A single indexed mesh, including the shoots on the far side of the tree.
class Batch {
  p = []; n = []; c = []; uv = []; ix = [];
  point(p, n, c, u = 0, v = 0) {
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.c.push(c.r, c.g, c.b);
    this.uv.push(u, v);
    return this.p.length / 3 - 1;
  }
  quad(a, b, c, d) { this.ix.push(a,b,c, a,c,d); }
  done() {
    const g = new T.BufferGeometry();
    for (const [k, a, n] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]])
      g.setAttribute(k, new T.Float32BufferAttribute(a,n));
    g.setIndex(this.ix);
    g.computeBoundingSphere();
    g.boundingSphere.radius += .13;
    return g;
  }
}

// Small petals recessed among the raised ones. Tile the brush marks over
// the lobes in metres so the interior grain matches the size of the fringe.
function blossomGrain() {
  const page = document.createElement('canvas');
  page.width = page.height = 256;
  const g = page.getContext('2d');
  g.fillStyle = '#585058';
  g.fillRect(0,0,256,256);
  for (let i=0; i<235; i++) {
    const x=rnd(i,1)*256, y=rnd(i,2)*256, r=4+4*rnd(i,3);
    for (let j=0; j<5; j++) {
      const a=i+tau*j/5, light=114+105*rnd(i,j+13);
      for (const dx of [0,x<128?256:-256]) for (const dy of [0,y<128?256:-256]) {
        const u=x+dx+r*cos(a), v=y+dy+r*sin(a);
        if(u < -10 || v < -10 || u>266 || v>266) continue;
        const grad=g.createLinearGradient(0,v-r,0,v+r);
        grad.addColorStop(0,'white');
        grad.addColorStop(.52,`rgb(${light},${light},${light})`);
        grad.addColorStop(1,'#655465');
        g.fillStyle=grad;
        g.beginPath(); g.ellipse(u,v,r,r*.65,a,0,tau); g.fill();
      }
    }
  }
  const map=new T.CanvasTexture(page);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

function cherryMaterial(plantMat) {
  const m=plantMat.clone();
  m.name='Cherry';
  m.map=blossomGrain();
  m.customProgramCacheKey=()=> 'willow/cherry';
  m.onBeforeCompile=(s,r)=>{
    plantMat.onBeforeCompile(s,r);
    s.vertexShader=s.vertexShader.replace('step(color.r*1.12,color.g)','step(.1,color.r)');
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      // Soft scattered skylight in the cups. Let the hour extinguish it.
      outgoingLight *= mix(vec3(1.),vec3(1.09,1.07,1.02),vLeaf*(1.-uNight));
      // Petals gather the light at their edges. Keep the flowers below the
      // value of faces, even when the broad side catches the moon.
      if(vLeaf>.5){
        float lum=dot(outgoingLight,vec3(.27,.58,.15));
        vec3 ink=vec3(1.86,.63,.79)*uCanalHour.x+
                 vec3(1.02,.37,1.21)*uCanalHour.y+vec3(1.16,.155,.38)*uCanalHour.z;
        outgoingLight=outgoingLight*(1.-dot(uCanalHour,vec3(1.)))+
          ink*((lum+.023*uCanalHour.x+.009*uCanalHour.y)/(1.+lum*dot(uCanalHour,vec3(1.65,4.,5.))));
      }
      #include <opaque_fragment>`).replace('#include <map_fragment>',`
      if(vLeaf>.5){
        if(vMapUv.x>0.) diffuseColor.rgb*=pow(texture2D(map,vMapUv).rgb,vec3(1.86))*1.46;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15)))*vec3(.34,.48,.72),uNight);
      }`).replace('#include <common>','#include <common>\nuniform float uNight;uniform vec3 uCanalHour;');
  };
  return m;
}

// A bent leader with stratified, spreading side shoots. Coordinates are
// [x,height,depth,radius] along the stem, [x,height,depth,width,height] at tips.
const shapes = [{
  stem:[[0,-.08,0,.37],[.18,1.3,0,.23],[-.19,2.4,.15,.19],[.24,3.8,0,.15],
    [.09,4.7,.12,.12],[.38,5.55,.18,.09],[-.07,6.22,.66,.056],[-.03,6.58,.59,.04],[.18,7.12,.06,.012]],
  tips:[
    [3,-2.16,4.7,.3,1.13,.68],[3,1.55,4.24,-.32,1.32,.82],
    [4,-1.23,5.13,-.37,1.68,.97],[4,2.25,5.33,.1,1.14,.96],
    [5,-1.66,6.03,.22,1.48,.65],[5,1.51,5.88,.21,1.02,.61],
    [6,-.33,7.09,-.13,.91,.62],[6,.69,6.76,-.33,.66,.46]
  ]
}, {
  // A leaning trunk with a long, low flowering bough.
  stem:[[0,-.08,0,.39],[-.46,1.3,0,.26],[-.35,2.52,-.13,.207],[.55,3.54,.02,.17],
    [.76,4.35,.17,.13],[1.61,4.97,.23,.095],[1.57,5.94,.37,.056],[1.26,6.41,.2,.028]],
  tips:[
    [2,-2.72,3.64,-.22,.96,.53],[3,-1.78,4.69,.2,1.52,.72],
    [3,-.48,4.02,-.58,1.01,.64],[4,2.46,4.36,-.23,1.13,.7],
    [4,-.54,5.34,-.16,.93,.6],[5,.32,5.88,.18,.96,.63],
    [5,2.5,5.63,.18,1.39,.8],[6,1.25,6.68,-.06,.87,.61]
  ]
}, {
  // Open vase, two rising arms and a single low spray on the right.
  stem:[[0,-.09,0,.34],[.24,1.18,.06,.24],[.14,2.72,.1,.19],[-.25,3.35,.13,.14],
    [-1.04,3.91,.1,.115],[-1.28,4.91,.29,.073],[-1.76,5.73,.14,.05],[-1.56,6.27,0,.014]],
  tips:[
    [2,2.37,3.94,.01,.95,.6],[3,1.61,4.92,-.13,1.29,.83],
    [4,-.42,4.32,-.61,1.15,.82],[4,-2.37,4.46,.29,1.02,.76],
    [5,-.51,5.4,.51,1.08,.67],[5,-2.44,5.67,-.29,1.13,.61],
    [6,-1.32,6.33,-.13,1.14,.73],[3,1.02,5.97,.11,.86,.61]
  ]
}];

function cherry(type, far) {
  const b=new Batch(), {stem,tips}=shapes[type];
  let seed=345+type*800;
  const roll=()=>rnd(++seed,72), jitter=()=>roll()-.5;
  const small=far || PHONE;
  function branch(points, sides) {
    let last;
    points.forEach(([x,y,z,r],i)=>{
      const dir=V(...points[Math.min(i+1,points.length-1)]).sub(V(...points[Math.max(0,i-1)])).normalize();
      const right=V(0,0,1).cross(dir).normalize(), front=dir.clone().cross(right);
      const row=[];
      for(let j=0;j<sides;j++){
        const a=tau*j/sides, n=right.clone().multiplyScalar(cos(a)).addScaledVector(front,sin(a));
        const col=ink(j%3===0?'#512c39':'#341e30');
        row.push(b.point(V(x,y,z).addScaledVector(n,r),n,col));
      }
      if(last) for(let j=0;j<sides;j++){
        const k=(j+1)%sides;
        b.quad(last[j],last[k],row[k],row[j]);
      }
      last=row;
    });
  }
  branch(stem,small?5:8);
  const rose=ink('#ff91af'), violet=ink('#e883b7'), blush=ink('#ffd3d1');
  function tint(h) {
    return h<0 ? rose.clone().lerp(violet,clamp01(-h*1.35)) :
      rose.clone().lerp(blush,clamp01(h*1.26)).multiplyScalar(1+h*.19);
  }
  function flower(p,n,size,h) {
    const right=V(0,1,0).cross(n).normalize(), up=n.clone().cross(right);
    const start=roll()*tau, center=b.point(p,n,tint(h-.72).multiplyScalar(.49));
    for(let i=0;i<5;i++){
      const a=start+i*tau/5+jitter()*.25, l=size*(.81+roll()*.35);
      const dir=right.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a));
      const side=n.clone().cross(dir), tip=n.clone().addScaledVector(dir,.43).lerp(V(0,.33,1),.42).normalize();
      const col=tint(h+.28+jitter()*.79).multiplyScalar(.67+roll()*.74);
      const corner=(u,v,d)=>b.point(p.clone().addScaledVector(dir,u*l).addScaledVector(side,v*l).addScaledVector(n,d*l),tip,col);
      if (small) b.quad(center,corner(.63,-.37,.1),corner(1,0,.26),corner(.63,.37,.11));
      else {
        const a1=corner(.61,-.31,.08), a2=corner(.94,-.195,.25);
        const a3=corner(.95,.19,.29), a4=corner(.62,.31,.1);
        b.quad(center,a1,a2,a3);
        b.ix.push(center,a3,a4);
      }
    }
  }
  function cushion(x,y,z,w,h) {
    const d=w*.63, phase=roll()*tau;
    function shell(t,a) {
      const r=1+Math.min(1,3*cos(t))*(.088*sin(5*a+phase+t*2)+.066*cos(t*7+a*3)+.038*sin(a*10-t*4+phase));
      const u=cos(t)*cos(a), v=sin(t), f=cos(t)*sin(a);
      const p=V(x+w*r*u,y+h*(v*r+.14*u*sin(phase)),z+d*f*r);
      const n=V(u,v*1.22,f).normalize();
      return {p,n,v};
    }
    const rows=small?5:8, cols=PHONE && far ? 8 : small?10:17;
    for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++) {
      const {p,n,v}=shell((i/rows-.5)*Math.PI,j/cols*tau);
      const k=b.point(p,n.lerp(V(0,.37,1),.47).normalize(),tint(v-.35+jitter()*.32),5+(p.x+p.z*.41)*.53,5-p.y*.54+p.z*.1);
      if(i && j) {
        if(i>1) b.ix.push(k-cols-2,k,k-cols-1);
        if(i<rows) b.ix.push(k-cols-2,k-1,k);
      }
    }
    const count=Math.round((w+h)*(PHONE?(far?6:15):(far?24:49)));
    for(let i=0;i<count;i++){
      // Give the silhouette its own sprays, then scatter across the domes.
      const a=roll()*tau, edge=i<count*.38;
      const {p,n,v}=shell(edge?Math.asin(sin(a)) : Math.asin(2*roll()-1),
        edge?(cos(a)<0?Math.PI:0)+jitter()*.93 : roll()*3.65-.25);
      p.addScaledVector(n,.018+roll()**4*.225);
      const face=V(n.x*.52+jitter()*.94,n.y*.54+jitter()*.95,.52+roll()*.49).normalize();
      flower(p,face,(small ? .169 : .149)*(.66+roll()*.65),v*.8-.12+jitter()*.43);
    }
  }
  tips.forEach(([i,x,y,z,w,h],j)=>{
    const [sx,sy,sz]=stem[i], sign=Math.sign(x-sx);
    const elbow=[lerp(sx,x,.64),lerp(sy,y,.32)-.13,lerp(sz,z,.45)+.28,.042];
    branch([[sx,sy,sz,.08],elbow,[x-sign*.13,y-.36,z,.027],[x,y,z,.014]],small?4:6);
    for(const s of (PHONE && far ? [sign] : [-1,1])) {
      const end=[x+w*s*.82,y+.15,z+.16,.009];
      branch([elbow,[x+s*w*.48,y-.33,z+.46,.023],end],4);
    }
    cushion(x,y,z,w,h);
    if (j%2===0 || j===tips.length-1) {
      const q=V(x+sign*(w+.38),y+.21,z+.19);
      branch([elbow,[x+sign*.8*w,y-.16,z+.38,.02],[q.x-sign*.12,q.y-.21,q.z,.014],[q.x,q.y,q.z,.006]],4);
      for(let f=0;f<4;f++)
        flower(q.clone().add(V(jitter()*.37,jitter()*.28,jitter()*.3)),V(jitter(),jitter(),1).normalize(),.14,.42+jitter());
    }
  });
  // Small clusters facing out on the bare forks, below the upper cushions.
  if (!small) for (const [i,s] of [[4,-1],[5,1],[6,-1]]) {
    const [x,y,z]=stem[i];
    const end=V(x+s*.43,y+.61,z+.41);
    branch([[x,y,z,.043],[x+s*.21,y+.23,z+.18,.034],[x+s*.24,y+.48,z+.28,.02],[end.x,end.y,end.z,.007]],4);
    for(let j=0;j<5;j++) flower(end.clone().add(V(jitter()*.48,jitter()*.37,jitter()*.22)),
      V(jitter(),jitter(),1).normalize(),.11+.047*roll(),jitter()+.21);
  }
  return b.done();
}

export function makeFestival({scene,plantMat}) {
  breeze(mats().solid);
  const material=cherryMaterial(plantMat);
  // Travel doors are built by ways.js after the world, then moved and
  // scaled at the root. Hang from the fixed lintel, clear of the two leaves.
  const lintel=festoon([-1.26,0,1.26],2.985,.413,1.02,true);
  scene.addEventListener('childadded',({child})=>{
    if(!child.getObjectByName('ray0') || !child.getObjectByName('doorL')) return;
    const g=new T.Mesh(lintel,mats().solid);
    g.castShadow=g.receiveShadow=true;
    child.add(g);
  });
  // Fixed detail by planting site. The frustum trims individual trees,
  // never changing their silhouette while the player pans or zooms.
  const cache=new Map();
  function plant(type,x,z,width,height,turn=0,far=false) {
    const key=type+(far?3:0);
    if(!cache.has(key)) cache.set(key,cherry(type,far));
    const tree=new T.InstancedMesh(cache.get(key),material,1);
    const m=new T.Matrix4().makeRotationY(turn).scale(V(width,height,width)).setPosition(x,0,z);
    tree.setMatrixAt(0,m);
    tree.castShadow=tree.receiveShadow=true;
    scene.add(tree);
  }
  plant(1,-16.81,-12.1,.94,.924,.13);
  plant(2,-5.02,-13.1,.57,.707,.34,true);
  plant(1,8.31,-12.5,.55,.666,-.24,true);
  plant(2,18.55,-12.64,.66,.718,-.33,true);
  plant(0,24.45,-12.1,.93,.878);
  plant(2,50.9,-11.9,1.06,.93,.13);
  plant(1,65.8,-9.4,.87,.84,-.35,true);
  plant(0,107.8,-9.6,.72,.74,.19,true);
  plant(1,175.3,-10.9,.95,.89,-.22,true);
  plant(2,191.2,-9.3,.77,.87,.18,true);
}

// Negative joint indices are reserved for loose hems on static models.
// The rest of the building (including the pins) keeps its original vertices.
function breeze(material) {
  const before=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'/hems';
  material.onBeforeCompile=function(s,r) {
    before.call(this,s,r);
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      if(vK==9.125){
        float silk=dot(outgoingLight,vec3(.27,.58,.15));
        vec3 dye=vec3(1.58,.65,.63)*uCanalHour.x+vec3(.99,.44,1.08)*uCanalHour.y+vec3(1.14,.135,.29)*uCanalHour.z;
        outgoingLight=outgoingLight*(1.-dot(uCanalHour,vec3(1.)))+
          dye*silk/(1.+silk*dot(uCanalHour,vec3(1.23,3.8,4.)));
      }
      #include <opaque_fragment>`);
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
      if(_kj.y<0.) {
        float t=1.74*uTime+modelMatrix[3].x+position.x*.76;
        transformed.xyz-=uWind*_kj.y*vec3(.077*sin(t),.017*cos(t*1.25),.077*cos(t));
      }
      #include <project_vertex>`);
  };
}

// A section through the cloth, from the top red piping down across
// two rounded ivory folds to the turned-under vermilion hem.
const silk=[
  [0,0,'#812238'],[.065,.032,'#ed4e31'],[.17,.028,'#a62720'],
  [.19,.033,'#e69652'],[.31,.064,'#fff5ce'],[.45,.048,'#dc9c65'],
  [.57,.073,'#fff3c8'],[.71,.033,'#cc854d'],
  [.748,.025,'#89151c'],[.87,.048,'#d82d23'],[1,.008,'#650e21']
];

function festoon(xs,y,z,s=1,ends=false) {
  const b=new Batch(), wall=xs.length===2, simple=wall && PHONE;
  // The cloth material rounds to 9. Use the fraction to distinguish silk from flags.
  const point=(x,y,z,n,c,w=0)=>b.point(V(x,y,z),n,ink(c),9.125,-w);
  function pin(x,y,z,r,depth,c,w=0) {
    const n=simple?4:PHONE?6:9;
    const center=point(x,y,z+depth,V(0,.35,1),c,w);
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      point(x+r*cos(a),y+r*sin(a),z,V(cos(a),sin(a),.33),c,w);
      b.ix.push(center,center+1+i,center+1+(i+1)%n);
    }
  }
  function tassel(x) {
    // Braided drop, bead and flared silk skirt
    let last;
    const n=wall?4:PHONE?5:9;
    for(const [h,r,c] of [[.06,.014,'#df8a34'],[.285,.022,'#ba4623'],[.30,.063,'#ffc460'],[.38,.04,'#b04b20'],[.42,.067,'#ffb032'],[.74,.117,'#ffcb59']]){
      const row=[];
      for(let j=0;j<n;j++){
        const a=tau*j/n;
        row.push(point(x+s*r*cos(a),y-s*h,z+.092+s*r*sin(a),V(cos(a),.12,sin(a)),ink(c).multiplyScalar(j%2 ? .46 : 1.48),h*1.6));
      }
      if(last) for(let j=0;j<n;j++){
        const k=(j+1)%n;
        b.quad(last[j],last[k],row[k],row[j]);
      }
      last=row;
    }
  }
  function rosette(x) {
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      const petal=(u,v,d,c)=>point(x+s*(v*cos(a)-u*sin(a)),y+s*(u*cos(a)+v*sin(a)),z+s*d,V(v*6*cos(a),.28+v*5*sin(a),1),c);
      const center=petal(.168,0,.215,'#fff9de');
      const outline=[[.025,0,.156,'#ba2724'],[.122,-.082,.141,'#c54a45'],[.205,-.085,.15,'#ffb298'],
        [.247,-.05,.17,'#ffe0b6'],[.26,0,.166,'#fff2c3'],[.247,.05,.17,'#ffd9b5'],[.205,.085,.15,'#ffc399'],[.12,.082,.14,'#c64443']];
      if(simple) outline.splice(3,3,[.26,0,.166,'#fff2c3']);
      outline.forEach((v,j)=>{
        petal(...v);
        b.ix.push(center,center+1+(j+1)%outline.length,center+1+j);
      });
    }
    pin(x,y,z+.19*s,.104*s,.045*s,'#9b2519');
    pin(x,y,z+.231*s,.055*s,.062*s,'#ffcd56');
  }
  for(let i=1;i<xs.length;i++) {
    const l=xs[i-1],r=xs[i], count=wall?(PHONE?5:9):(PHONE?8:16);
    const profile=simple ? [silk[0],silk[2],silk[4],silk[6],silk[9],silk[10]] : PHONE || wall ?silk.filter((_,k)=>![1,3,7].includes(k)):silk;
    for(let j=0;j<=count;j++) {
      const t=j/count, sag=4*t*(1-t), fullness=.12+.88*sag;
      profile.forEach(([h,d,c],k)=>{
        const lift=profile[Math.min(k+1,profile.length-1)][1]-profile[Math.max(0,k-1)][1];
        const n=V((1-2*t)*lift*8,lift*16,.85).normalize();
        const q=point(lerp(l,r,t),y-sag*(.135*s+.056*(r-l))-h*fullness*s*.312,
          z+(.065*sag+d*fullness)*s,n,ink(c).multiplyScalar(.52+.70*fullness),sag*.62);
        if(k && j) b.quad(q-profile.length-1,q-profile.length,q,q-1);
      });
    }
  }
  xs.forEach((x,i)=>{
    // A peg passes through the gathered cloth into the timber.
    for(let j=0;j<4;j++){
      const a=j*tau/4;
      for(const depth of [-.175,.032]) point(x+.05*cos(a),y+.05*sin(a),z+depth,V(cos(a),sin(a),0),'#963226');
      const q=b.p.length/3-2, next=j===3?q-6:q+2;
      b.quad(q,next,next+1,q+1);
    }
    pin(x,y,z+.016,.098*s,.082,'#bd5128');
    if(wall ? i===0 : i>0 && i<xs.length-1) {
      tassel(x);
      rosette(x);
    } else {
      pin(x,y,z+.077,.052*s,.045,'#ffb84f');
      if(ends) tassel(x);
    }
  });
  const g=b.done();
  g.setAttribute('_kj',g.attributes.uv);
  g.deleteAttribute('uv');
  return g;
}

export function hangGarlands(models,merge) {
  const tie=(name,cloth)=>{
    const m=models[name];
    m.solid=m.solid.map(g=>merge([g,cloth]));
  };
  tie('hall-2',festoon([-2.73,-1.13,1.13,2.73],3.61,2.366,.94));
  tie('hall-3',festoon([-2.81,-1.18,1.18,2.81],3.61,2.405,.94));
  // Only the first hall has its vane IN the line of cloth. Leave it
  // a half-metre clear on either side. The second has a high tiled eave.
  tie('hall-0',merge([festoon([-2.27,-1.62,-.75],2.705,2.27,.63),
    festoon([.55,1.41,2.27],2.705,2.27,.63)]));
  tie('hall-1',festoon([-2.72,-1.23,1.23,2.72],3.75,2.27,.86));
  const cottage=festoon([-1,.34,1.67],2.32,2.117,.81);
  const shop=festoon([-1.69,.24,2.17],2.649,2.096,.85);
  for(const name of ['home-a','home-b']) tie(name+'-0',cottage);
  for(const name of ['builder-hut','bowmaker','armourer','workshop']) tie(name+'-0',shop);

  // The cut ends of the wall panels face the water. Stay within one
  // panel, even when the adjoining stage is still rising.
  for(let i=0;i<4;i++){
    const [l,r,h]=[[-.065,.409,2.02],[-.47,.56,3.24],[-.49,.56,4.04],[-.49,.56,4.68]][i];
    const scale=.68+.06*i;
    tie('town-wall-'+i,festoon([l*1.36,r*1.36],h*scale,.795,.52));
    tie('gate-wall-'+i,festoon([l,r],h,-1.51,.39));
  }
}
