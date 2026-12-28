// Lay a single gold stroke behind the opaque shadow. The triangles of a
// folded bird have many split normals, so weld by joint and position and
// keep only edges where the two adjacent faces turn away from one another.
import * as T from 'three';
export const RIM_EDGES=6500;
const LIMIT=RIM_EDGES, SKIN_Z=-.36, LEAF_Z=-5.5;

export function makeRim(group,g,geometry,camera,borders){
  const pos=geometry.attributes.position, joint=geometry.attributes._kj;
  const weld=new Map(), id=new Uint32Array(pos.count), points=[], parts=[], fine=[];
  for(let i=0;i<pos.count;i++){
    const j=joint.getY(i), bone=g.joints[j];
    if(bone.name.startsWith('prim'))continue;
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const key=j+':'+Math.round(x*2000)+','+Math.round(y*2000)+','+Math.round(z*2000);
    if(!weld.has(key)){
      weld.set(key,parts.length);
      const at=bone.world;
      points.push(x-at[0],y-at[1],z-at[2]);
      parts.push(g.J[bone.name].matrixWorld.elements);
      fine.push(bone.name==='tail4'||bone.name.startsWith('crest')?2:bone.name==='head'?1:0);
    }
    id[i]=weld.get(key);
  }
  const adjacent=new Map(), edges=[], triangles=[], count=parts.length;
  function edge(a,b,f){
    const key=Math.min(a,b)*count+Math.max(a,b);
    const i=adjacent.get(key);
    if(i===undefined){
      adjacent.set(key,edges.length);
      edges.push(a,b,f,-1);
    }else edges[i+3]=f;
  }
  const I=geometry.index.array;
  for(let i=0;i<I.length;i+=3){
    if(g.joints[joint.getY(I[i])].name.startsWith('prim'))continue;
    const a=id[I[i]], b=id[I[i+1]], c=id[I[i+2]], f=triangles.length/3;
    if(a===b||b===c||a===c)continue;
    triangles.push(a,b,c);
    edge(a,b,f);edge(b,c,f);edge(c,a,f);
  }
  // The cut leaves have fixed outer edges, even as the holes open.
  // Keep the entire fork and brow. Those folds are double-sided and
  // have short edges which would otherwise fall below the stroke cutoff.
  const bodyEdges=edges.length, detail=new Uint8Array(bodyEdges/4);
  for(let i=0;i<bodyEdges;i+=4)detail[i/4]=fine[edges[i]];
  for(const {joint,outline} of borders){
    const first=parts.length;
    for(let i=0;i<outline.length;i+=3){
      const a=parts.length;
      parts.push(joint.matrixWorld.elements);
      edges.push(a,i+3===outline.length?first:a+1,0,-1);
    }
    points.push(...outline);
  }
  const p=new Float32Array(points), xy=new Float32Array(parts.length*2);
  const F=new Uint32Array(triangles), E=new Int32Array(edges), front=new Uint8Array(F.length/3);
  const shape=new T.BufferGeometry(), indices=[];
  const P=new T.BufferAttribute(new Float32Array(LIMIT*12),3);
  const C=new T.BufferAttribute(new Float32Array(LIMIT*12),3);
  for(let i=0;i<LIMIT*4;i+=4)indices.push(i,i+1,i+2,i+2,i+3,i);
  shape.setIndex(indices);shape.setAttribute('position',P);shape.setAttribute('color',C);
  const rim=new T.Mesh(shape,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}));
  rim.frustumCulled=false;
  rim.layers.set(1);
  group.add(rim);
  return (on,wake,light)=>{
    rim.visible=on;
    if(!on)return;
    const eye=camera.position;
    for(let i=0;i<parts.length;i++){
      const z=i<count?SKIN_Z:LEAF_Z;
      const m=parts[i], x=p[3*i], y=p[3*i+1], h=p[3*i+2];
      const k=(eye.z-z)/(eye.z-(m[2]*x+m[6]*y+m[10]*h+m[14]));
      xy[2*i]=eye.x+(m[0]*x+m[4]*y+m[8]*h+m[12]-eye.x)*k;
      xy[2*i+1]=eye.y+(m[1]*x+m[5]*y+m[9]*h+m[13]-eye.y)*k;
    }
    for(let i=0;i<F.length;i+=3){
      const a=2*F[i],b=2*F[i+1],c=2*F[i+2];
      front[i/3]=(xy[b]-xy[a])*(xy[c+1]-xy[a+1])>(xy[b+1]-xy[a+1])*(xy[c]-xy[a]);
    }
    let n=0;
    for(let i=0;i<E.length&&n<LIMIT*4;i+=4){
      if(!detail[i/4]&&E[i+3]>=0&&front[E[i+2]]===front[E[i+3]])continue;
      const a=2*E[i], b=2*E[i+1], x=xy[a],y=xy[a+1], u=xy[b],v=xy[b+1];
      const dx=u-x,dy=v-y,len=Math.sqrt(dx*dx+dy*dy);
      if(len<(detail[i/4]===2?.002:.041))continue;
      const heat=wake*Math.max(0,1-Math.abs(x-light)*.42)*Math.min(1,Math.max(0,y-1.6));
      const z=i<bodyEdges?SKIN_Z:LEAF_Z;
      const w=((i<bodyEdges?.103:.086)+.055*heat)/len, r=dx*w,s=dy*w;
      P.setXYZ(n,x-s-.87*r,y+r-.87*s,z);
      P.setXYZ(n+1,x+s-.87*r,y-r-.87*s,z);
      P.setXYZ(n+2,u+s+.87*r,v-r+.87*s,z);
      P.setXYZ(n+3,u-s+.87*r,v+r+.87*s,z);
      for(let j=0;j<4;j++)C.setXYZ(n+j,1+3.4*heat,.62+.24*heat,.185-.12*heat);
      n+=4;
    }
    shape.setDrawRange(0,n*1.5);
    P.needsUpdate=C.needsUpdate=true;
  };
}
