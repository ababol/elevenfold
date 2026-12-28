// Vertex-painted light. Two folds of one moving veil, no texture or light source.
import * as T from 'three';
import {smooth,lerp} from './kit.js';
const {sin,cos,PI}=Math;
export function veil(f){
  const n=72, m=9, geo=new T.BufferGeometry(), rgba=[], tri=[];
  const pos=new T.BufferAttribute(new Float32Array(2*(n+1)*m*3),3);
  const c=new T.Color(), tip=new T.Color('#9564ef'), sea=new T.Color('#26b7bb');
  for(let fold=0;fold<2;fold++) for(let i=0;i<=n;i++) {
    const u=i/n;
    c.set('#53eaa3').lerp(sea,smooth(.1,.62,u)).lerp(tip,smooth(.39,.89,u));
    for(let j=0;j<m;j++){
      const v=j/(m-1), a=rgba.length/4;
      const opacity=sin(PI*v)**1.35*(.52+.12*cos(3.14*v*6)+.06*sin(i*1.72))*smooth(0,.15,u)*(1-smooth(.59,1,u));
      rgba.push(c.r,c.g,c.b,opacity);
      if(j<m-1 && i<n) tri.push(a,a+1,a+m,a+m,a+1,a+m+1);
    }
  }
  geo.setAttribute('position',pos);
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  geo.setIndex(tri);
  const silk=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending}));
  silk.frustumCulled=false;
  f.J.hip.add(silk);
  const brow=new T.Vector3(), hump=new T.Vector3();
  return (t,free,leap,sleep,impact)=>{
    const {head,spine}=f.J;
    brow.set(0,1.31,1.41).multiply(head.scale).applyQuaternion(head.quaternion).add(head.position).applyQuaternion(spine.quaternion);
    hump.set(0,3.54,4.27).applyQuaternion(spine.quaternion);
    silk.material.opacity=(.71+.28*free)*(1-.94*sleep);
    for(let fold=0;fold<2;fold++) for(let i=0;i<=n;i++){
      const u=i/n, a=Math.min(1,u/.3), b=Math.max(0,(u-.3)/.7);
      const x=lerp(brow.x,1.18*fold,smooth(0,.35,u))+.2*sin(t*2-8*u);
      const y=lerp(brow.y,hump.y,smooth(0,1,a))+.37*sin(a*PI)-b*(.67+1.3*fold)
        +(.17+.5*u)*sin(2.42*t-9*u+fold)+.52*free*u-.62*impact*sin(PI*u);
      const z=lerp(brow.z,hump.z,a)-b*(7.4+3*free+9*leap);
      const h=(.34+smooth(0,.3,u)*1.12+u*free+leap*b*1.85)*(1-.25*fold);
      for(let j=0;j<m;j++){
        const v=2*j/(m-1)-1;
        pos.setXYZ((fold*(n+1)+i)*m+j,x-.32*v,y+h*v,z+.5*v*sin(7*u-t));
      }
    }
    pos.needsUpdate=true;
  };
}

// Amber bounce is painted into the throat, chin and inner curves of the ribs.
// Only update those vertices while the stone is exposed.
export function bounce(f){
  const patches=[];
  for(const geo of new Set([f.mesh.geometry])){
    const {position:p,color,_kj:k}=geo.attributes, vertices=[];
    for(let i=0;i<p.count;i++){
      const name=f.joints[k.getY(i)].name, x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      let weight=0;
      if(name.startsWith('rib'))weight=.78*smooth(.91,0,Math.abs(x));
      if(name==='neck'||name==='spine')weight=smooth(3.9,1.8,y)*smooth(2.5,4.4,z);
      if(name==='head'||name==='jaw')weight=smooth(4.22,3.04,y)*smooth(9,6.1,z)*.82;
      if(weight>0) vertices.push([i,weight,color.getX(i),color.getY(i),color.getZ(i)]);
    }
    patches.push({color,vertices});
  }
  let previous=0;
  return amount=>{
    if(Math.abs(previous-amount)<.011 && amount>0 || amount===previous)return;
    previous=amount;
    for(const {color,vertices} of patches){
      for(const [i,w,r,g,b] of vertices){
        const t=w*amount;
        color.setXYZ(i,lerp(r,1,t),lerp(g,.37,t),lerp(b,.044,t));
      }
      color.needsUpdate=true;
    }
  };
}

// A low fan on each side of the impact. Each patch fades to zero at its rim.
export function dust(scene){
  const pos=new T.BufferAttribute(new Float32Array(16*11*3),3), tri=[],rgba=[];
  for(let i=0;i<16;i++){
    const base=i*11;
    rgba.push(.86,.64,.34,.47);
    for(let j=0;j<10;j++){
      rgba.push(.46,.51,.5,0);
      tri.push(base,base+j+1,base+1+(j+1)%10);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',pos);
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  geo.setIndex(tri);
  const clouds=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,vertexColors:true}));
  clouds.frustumCulled=false;
  scene.add(clouds);
  return (x,t)=>{
    clouds.visible=t>=0 && t<.96;
    if(!clouds.visible)return;
    clouds.position.set(x,0,1.3);
    clouds.material.opacity=1-smooth(.09,.92,t);
    for(let i=0;i<16;i++){
      const d=i%2?1:-1,k=(i>>1)/8;
      const a=smooth(0,.52,t-.13*k),r=.95+.6*a;
      const cx=d*(.4+1.6*k+a*(3+3*k)),cy=.085+a*(.14+.51*sin(i*7)**2);
      const base=i*11;
      pos.setXYZ(base,cx,cy,0);
      for(let j=0;j<10;j++){
        const theta=.2*PI*j;
        pos.setXYZ(base+j+1,cx+1.64*r*cos(theta),Math.max(.05,cy+r*(.26+.45*k)*sin(theta)),0);
      }
    }
    pos.needsUpdate=true;
  };
}
