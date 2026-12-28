// A spun brass shade with a scalloped skirt of peacock glass.
// Each strip has three palettes — night, flame and soot.
import * as T from 'three';
import {X,Y,smooth} from './kit.js';
const {sin,cos,PI}=Math, tau=2*PI;
const brass=['#ef9834','#ffe593','#844137'], lip=['#ffda79','#fffed6','#b55e3c'],
  line=['#723031','#ea6224','#3a182d'], black=['#230e2c','#9e361b','#130d20'],
  pane=['#155668','#ffc427','#231530'], blue=['#27888a','#ffec80','#35213b'],
  glint=['#89e9cd','#fffdd9','#61303b'], spark=['#ffd05b','#ffffff','#180f23'];

function bell(){
  const pos=[], night=[], flame=[], soot=[];
  function face(a,b,c,d,pal){
    for(const v of [a,b,c,a,c,d]){
      pos.push(...v);
      night.push(...new T.Color(pal[0]).toArray());
      flame.push(...new T.Color(pal[1]).multiplyScalar(1.7).toArray());
      soot.push(...new T.Color(pal[2]).toArray());
    }
  }
  const point=(r,y,i)=>[r*sin(tau*i/24),y,r*cos(tau*i/24)];
  function band(r,y,R,Y,pal,drop=0,next=0){
    for(let i=0;i<24;i++){
      const a=i%2,b=1-a;
      face(point(r,y-a*drop,i),point(R,Y-a*next,i),point(R,Y-b*next,i+1),
        point(r,y-b*drop,i+1),pal===pane&&i%2?blue:pal);
    }
  }
  // Alternate broad and edge-on chain links.
  for(let i=0;i<20;i++){
    const p=(j,r)=>[r*sin(j*PI/4)*(i%2?.54:1),1.75+i*.48+r*1.78*cos(j*PI/4),0];
    for(let j=0;j<8;j++) face(p(j,.205),p(j,.1),p(j+1,.1),p(j+1,.205),j<4?brass:line);
  }
  band(.1,1.58,.29,1.44,lip);
  band(.29,1.44,.24,1.2,brass);
  band(.24,1.2,.65,1.05,black);
  band(.65,1.05,.68,.94,lip);
  band(.68,.94,1.15,.66,brass);
  band(1.15,.66,1.23,.54,line,0,.25);
  band(1.23,.54,1.24,.47,lip,.25,.25);
  band(1.24,.47,1.54,-.27,pane,.25,.12);
  band(1.54,-.27,1.97,-.72,pane,.12,.17);
  band(1.97,-.72,2.06,-.8,lip,.17,.17);
  band(2.06,-.8,2.02,-.96,brass,.17,.17);
  band(2.02,-.96,0,-.96,black,.17,0);
  for(let i=0;i<24;i+=2){
    face(point(1.25,.47,i-.09),point(1.56,-.27,i-.05),point(1.56,-.27,i+.05),point(1.25,.47,i+.09),lip);
    face(point(1.56,-.27,i-.05),point(2,-.74,i-.08),point(2,-.74,i+.08),point(1.56,-.27,i+.05),brass);
    face(point(1.33,.24,i+.2),point(1.57,-.27,i+.15),point(1.55,-.2,i+.42),point(1.33,.21,i+.51),glint);
  }
  const wick=pos.length;
  band(.44,-.93,.36,-1.34,spark);
  band(.36,-1.34,.04,-1.55,spark);
  const end=pos.length;
  // Brass lozenges at the joints between the panes.
  for(let i=1;i<24;i+=2){
    face(point(1.37,.1,i),point(1.63,-.43,i-.34),point(1.91,-.76,i),point(1.63,-.43,i+.34),brass);
    face(point(1.37,.1,i),point(1.63,-.43,i-.34),point(1.91,-.76,i),point(1.68,-.43,i),lip);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(night,3));
  const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
  let prev;
  return {mesh,light(k,wake){
    if(k===prev)return;
    prev=k;
    const c=geom.attributes.color, dest=k<0?soot:flame, f=Math.abs(k);
    for(let i=0;i<night.length;i++)c.array[i]=night[i]+(dest[i]-night[i])*f;
    if(wake)for(let i=wick;i<end;i++)c.array[i]*=1+3*wake;
    c.needsUpdate=true;
  }};
}

function shaft(){
  const pos=[],col=[];
  function v(x,y,z,f){
    pos.push(x,y,z);
    col.push(f,f*.51,f*.105);
  }
  function strip(a,b,f,g,z){
    const h=.09, w=3;
    v(1.91*a,6.17,z,f);v(w*a,h,z,f*.48);v(w*b,h,z,g*.48);
    v(1.91*a,6.17,z,f);v(w*b,h,z,g*.48);v(1.91*b,6.17,z,g);
  }
  for(const z of [-5.7,.1]){
    const f=z<0?1:.11;
    for(const s of [-1,1]){
      strip(0,s*.91,1.35*f,.65*f,z);
      strip(.91*s,s,.65*f,.2*f,z);
      strip(s,1.08*s,.2*f,0,z);
      strip(.98*s,s,.7*f,.72*f,z);
      strip(.39*s,.48*s,.16*f,0,z);
    }
  }
  for(let i=0;i<48;i++){
    v(0,.1,0,2.9);
    for(const j of [i,i+1])v(3.12*sin(j*tau/48),.1,1.57*cos(j*tau/48),.62);
  }
  // A sputtering wick casts a short wash which dies out on the back.
  // Keep the full shaft and road pool exclusively for a real arrow hit.
  const first=pos.length/3;
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const a=s*i*.25,b=s*(i+1)*.25,f=(1-i*.25)**2,h=(.75-i*.25)**2;
      v(a*.81,5.91,.54,1.3*f);v(2.46*a,2.52,.54,0);v(2.46*b,2.52,.54,0);
      v(a*.81,5.91,.54,1.3*f);v(2.46*b,2.52,.54,0);v(.81*b,5.91,.54,1.3*h);
    }
  }
  const g=new T.BufferGeometry();
  g.userData.first=first;
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,forceSinglePass:true}));
}

export function makeLamp(group,i,camera){
  const shade=bell(), beam=shaft(), m=shade.mesh;
  group.add(m,beam);
  const position=beam.geometry.attributes.position, rest=position.array.slice();
  beam.frustumCulled=false;
  const first=beam.geometry.userData.first;
  return (l,b,target,now,wake)=>{
    const t=b.long-b.t, finale=b.mode==='t-last', start=b.mode==='t-begin';
    const awake=target?.x===l.x;
    const shake=awake?sin(t*11)*.143:0;
    const power=finale?smooth(1.52,1.22,t):smooth(0,.12,l.lit);
    const sway=(target?0:.017*sin(now*2+i*2.7))+shake;
    m.position.set(X(l.x)+sway*5,Y(l.y)+(start?11*smooth(1.73,.63,t):finale?11*smooth(1.46,1.8,t):0),.32);
    m.rotation.z=sway;
    if(shake)m.position.y+=.105*sin(44*t);
    m.scale.setScalar(1+Math.abs(shake)*.58);

    if(awake && !power){
      shade.light(.22+.39*wake,wake);
      for(let j=first;j<position.count;j++){
        const drop=5.91-rest[j*3+1];
        position.setX(j,rest[j*3]-.77*b.face*drop);
      }
      position.needsUpdate=true;
      beam.visible=true;
      beam.position.x=m.position.x;
      beam.geometry.setDrawRange(first,position.count-first);
      beam.material.opacity=.64*wake;
      return;
    }
    shade.light(power||(l.out?-1:0),0);
    beam.visible=power>0;
    if(!power)return;
    beam.geometry.setDrawRange(0,first);
    beam.position.x=X(l.x);
    // Put the stronger sheet beyond the whole animal. Project it down
    // the same camera rays as the near sheet, even at the screen edges.
    const eye=camera.position;
    for(let j=0;j<position.count;j++){
      if(rest[3*j+2]>0)break;
      const x=rest[3*j], y=rest[3*j+1];
      // Bring the foot forward past the back edge of the road.
      const z=y<1?-1.35:-5.7, k=(.1-z)/(eye.z-.1);
      position.setXYZ(j,x+(X(l.x)+x-eye.x)*k,y+(y-eye.y)*k,z);
    }
    position.needsUpdate=true;
    beam.material.opacity=power*(.95+.05*sin(32*now));
  };
}
