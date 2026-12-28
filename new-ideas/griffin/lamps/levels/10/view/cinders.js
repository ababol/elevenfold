// The shadow's seven overlapping pinions fuse into three broader leaves
// per wing. Their outer folds and the burnt cutouts share a radial strip.
import * as T from 'three';
import {smooth,rnd} from './kit.js';
const {sin,cos,PI}=Math;

function leaf(joint,s,n,borders) {
  const N=20, pos=[], colors=[], idx=[], rest=[];
  const length=[4.84,4.18,3.54][n], width=[.79,.74,.66][n];
  const yaw=[.57,.235,-.125][n];
  const root=length*.61;
  for(let i=0;i<N;i++){
    const a=2*PI*i/N, u=sin(a),v=cos(a);
    const barb=i===3||i===N-3;
    const y=length*(v>0?.39:.61)*v-(barb?.34:0);
    const x=width*u*(1-.69*v**4)*(barb?.57:1);
    const k=.74+.25*rnd(i,n);
    for(let r=0;r<6;r++){
      const edge=r>=3, radius=r===0?.73:1;
      const X=edge?x*(r===5?1:.87):.72*width*u*radius*k;
      const Y=edge?y*(r===5?1:.946):.21*length*v*radius*k;
      const ridge=.13*(1-Math.abs(u));
      pos.push(0,0,0);
      rest.push(s*(sin(yaw)*Y+cos(yaw)*X),ridge,-cos(yaw)*Y+sin(yaw)*X);
      colors.push(0,0,0);
      if(r===1||r===3||r===5){
        const j=i*6+r,l=((i+1)%N)*6+r;
        idx.push(j-1,j,l,l,l-1,j-1);
      }
    }
  }
  const outline=[];
  for(let i=5;i<pos.length/3;i+=6)
    outline.push(s*root*sin(yaw)+rest[3*i],rest[3*i+1],-root*cos(yaw)+rest[3*i+2]);
  borders.push({joint,outline});
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(idx);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}));
  joint.add(mesh);
  mesh.visible=false;
  mesh.frustumCulled=false;
  const P=geo.attributes.position,C=geo.attributes.color;
  return (on,holes,burn,now)=>{
    mesh.visible=on;
    if(!on)return;
    const h=smooth(n,n+1,holes);
    for(let i=0;i<P.count;i++){
      const r=i%6, k=r<3?h:1;
      P.setXYZ(i,s*root*sin(yaw)+rest[3*i]*k,rest[3*i+1]*k,-root*cos(yaw)+rest[3*i+2]*k);
      const f=.85+.15*sin(now*9+.18*i);
      if(r<2)C.setXYZ(i,3*f,1.3*f,.14);
      else if(r>=4)C.setXYZ(i,1,.48,.12);
      else {
        const heat=burn*(r===2?1.44:.34);
        C.setXYZ(i,.003+heat,.0004+heat*.21,.008+heat*.065);
      }
    }
    P.needsUpdate=C.needsUpdate=true;
  };
}

export function pinions(g,shadow){
  const fans=[],borders=[];
  for(const s of [-1,1])for(let n=0;n<3;n++)fans.push(leaf(g.J['prim'+(s===1?'L':'R')+3*n],s,n,borders));
  const all=shadow.index, K=shadow.attributes._kj;
  const body=all.array.filter(i=>!g.joints[K.getY(i)].name.startsWith('prim'));
  const cut=new T.BufferAttribute(body,1);
  const draw=(on,holes,burn,now)=>{
    shadow.index=on?cut:all;
    for(const fan of fans)fan(on,holes,burn,now);
  };
  draw.borders=borders;
  return draw;
}

// One batch of curling flecks, born along the quills. The last few come
// from the shade as its wick expires. None travels along the floor.
export function embers(group,g){
  const count=52, geo=new T.BufferGeometry(), idx=[];
  const P=new T.BufferAttribute(new Float32Array(count*12),3);
  const C=new T.BufferAttribute(new Float32Array(count*12),3);
  const tip=new T.Vector3(), joints=[];
  for(let i=0;i<count;i++){
    const a=4*i;
    idx.push(a,a+1,a+2,a,a+2,a+3);
    joints.push(g.J['prim'+(i%2?'R':'L')+(i%3)*3]);
    C.setXYZ(a,2,.19,.016); C.setXYZ(a+1,2,.84,.09);
    C.setXYZ(a+2,3,2,.6); C.setXYZ(a+3,1,.28,.05);
  }
  geo.setAttribute('position',P); geo.setAttribute('color',C);
  geo.setIndex(idx);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,forceSinglePass:true}));
  mesh.frustumCulled=false;
  group.add(mesh);
  return (now,b,dark,burn,target)=>{
    let n=0;
    for(let i=0;i<count;i++){
      const a=n*4, r=rnd(i,4), q=rnd(i,3);
      let k,size;
      if(target && i>=32){
        const t=b.long-b.t;
        k=(t*(1.25+.84*r)+q)%1;
        tip.set(target.x*.05+.73*sin(t*11)-1.68*b.face*k*k+(q-.5)*(.87+1.6*k),
            5.86-2.27*k*k+.12*r,.83);
        size=(.067+.065*r)*sin(k*PI);
      }else if(i<32){
        if(!dark||i>11+burn*20)continue;
        k=(now*(1.4+r)+q)%1;
        tip.set((i%2?-1:1)*(1.6-i%3*.96)*r,0,-1-r*2.7).applyMatrix4(joints[i].matrixWorld);
        tip.x+=sin(7*k+i)*k*.69;
        tip.y+=k*(1.6+r);
        size=(.07+burn*.089)*sin(k*PI)*dark;
      }else{
        const t=b.long-b.t;
        if(b.mode!=='t-hurt'||t<1.27)continue;
        let l;
        for(const lamp of b.lamps)if(lamp.out&&Math.abs(lamp.x-b.x)<62)l=lamp;
        if(!l)continue;
        k=(t-1.27)/.23;
        tip.set(l.x*.05+cos(77*r)*k*2.6,6.45+sin(77*r)*k*1.65-k*k,1);
        size=.18*sin(k*PI);
      }
      const x=tip.x,y=tip.y,z=tip.z;
      const w=size*cos(now*17+i),d=size*sin(now*17+i);
      P.setXYZ(a,x-w,y-d,z);P.setXYZ(a+1,x+d*.53,y-w*.53,z);
      P.setXYZ(a+2,x+w,y+d,z);P.setXYZ(a+3,x-d*.53,y+w*.53,z);
      n++;
    }
    geo.setDrawRange(0,n*6);
    P.needsUpdate=true;
    mesh.visible=n>0;
  };
}

// Two tufts of torn pile and chips under the planted wrists. Keep their
// ends anchored in the carpet while the fibres pull up against the claws.
export function snags(group,g){
  const pos=[],colour=[],geo=new T.BufferGeometry();
  const straw=new T.Color('#ffbf62'),silk=new T.Color('#ff7652'),edge=new T.Color('#ffe3a2');
  const paws=[g.J.foreL4,g.J.foreR4], foot=new T.Vector3();
  for(let i=0;i<2;i++)for(let j=0;j<10;j++){
    const s=j%2?1:-1, k=rnd(j,1+i), x=s*(.12+.32*k), h=.18+.37*rnd(j,3+i);
    const w=j<4?.094:.035;
    const c=j<4?straw:j%3?silk:edge;
    const root=x*1.81, top=x+s*(j<4?.29:-.13);
    for(const v of [[root-w,0],[root+w,0],[x+w,.36*h],[x+w,.36*h],[x-w,.36*h],[root-w,0],
      [x-w,.36*h],[x+w,.36*h],[top,h]]){
      pos.push(v[0],v[1],0);
      colour.push(c.r,c.g,c.b);
    }
  }
  const P=new T.Float32BufferAttribute(pos,3);
  geo.setAttribute('position',P);geo.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}));
  group.add(m);m.frustumCulled=false;
  return (b,t)=>{
    m.visible=b.mode==='t-land';
    if(!m.visible)return;
    for(let j=0;j<2;j++){
      foot.setFromMatrixPosition(paws[j].matrixWorld);
      const tug=Math.max(0,(j?1:-1)*sin(7.6*(t-.15)));
      const lift=smooth(0,.07,t)*(.72+.42*tug);
      for(let i=j*90;i<(j+1)*90;i++)
        P.setXYZ(i,foot.x+b.face*.39+pos[3*i]-.18*b.face*tug*pos[3*i+1],.11+pos[3*i+1]*lift,.61);
    }
    P.needsUpdate=true;
  };
}
