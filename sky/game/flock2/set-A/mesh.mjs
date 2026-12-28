// Sweep painted profiles and pack the three distances in ElevenFold's joint format.
import {Vector3, Color} from '../../../../core/vendor/three.core.min.js';
import {existsSync,writeFileSync} from 'node:fs';
// Run node sky/game/flock2/set-A/build.mjs from repo. Use the existing offline
// encoder in either workshop layout, or set MESHOPT_ENCODER to its absolute path.
const tool = 'level-6/node_modules/meshoptimizer/meshopt_encoder.js';
const path = process.env.MESHOPT_ENCODER || [6,7,8,9].map(n=>new URL('../'.repeat(n)+tool,import.meta.url)).find(p=>existsSync(p));
if (!path) throw Error('Set MESHOPT_ENCODER to the local meshopt_encoder.js');
const {MeshoptEncoder: encoder} = await import(path);
await encoder.ready;
const vec = a => new Vector3(...a), {cos,sin,PI,round,max,min} = Math;
let joints, origins, bone, P,N,C,K,I,scale;
export function joint(name,parent,p) {
  bone=joints.length;
  origins[name]=vec(p).multiplyScalar(scale);
  joints.push([name,parent,...origins[name].clone().sub(origins[parent] || new Vector3()).toArray()]);
}
export function use(name) { bone=joints.findIndex(j=>j[0]===name); if(bone<0) throw Error(name); }
function point(p,n,paint) {
  const [hex,kind]=paint.split('/');
  const c=new Color('#'+hex), light=.74+.25*n.y+.09*n.z;
  if(!kind || kind==='14') c.multiplyScalar(light);
  if(kind==='bank') {
    c.multiplyScalar(.48+.29*n.y+.09*n.z+.41*(p.y-.48));
    const rim=max(0,n.y*.93-n.z*.29)**3;
    c.r+=rim*.41; c.g+=rim*.37; c.b+=rim*.32;
  }
  if(kind==='3' || kind==='14') {
    const glint=max(0,.82*Math.abs(n.x)+.54*n.y+.19*n.z)**10;
    c.multiplyScalar(.62+.39*n.y+.22*n.z+.5*glint);
    c.r+=.29*glint; c.g+=.21*glint; c.b+=.16*glint;
  }
  P.push(...p.multiplyScalar(scale).toArray().map(x=>round(4096*x)/4096));
  N.push(...n.toArray().map(x=>round(256*x)/256));
  C.push(...c.toArray().map(x=>min(255,round(x*255))),255);
  K.push(kind==='bank' ? 0 : +(kind||0),bone);
}
function bridge(sides,pole,end) {
  const start=P.length/3-2*sides;
  for(let i=0;i<sides;i++){
    const a=start+i,b=start+(i+1)%sides;
    if(!pole) I.push(a,b,a+sides);
    if(!end) I.push(b,b+sides,a+sides);
  }
}
export function egg(col,p,r,n=7,h=4,tilt=0) {
  const axis=new Vector3(1,0,0);
  for(let j=0;j<=h;j++) {
    const t=PI*j/h, a=-cos(t), b=sin(t);
    for(let i=0;i<n;i++) {
      const x=b*cos(2*PI*i/n),z=-b*sin(2*PI*i/n);
      point(vec([x*r[0],a*r[1],z*r[2]]).applyAxisAngle(axis,tilt).add(vec(p)),
        vec([x/r[0],a/r[1],z/r[2]]).normalize().applyAxisAngle(axis,tilt),col);
    }
    if(j) bridge(n,j===1,j===h);
  }
}
// Trace one continuous skin through a bank of overlapping ellipsoids.
export function bank(center,bulges,n,h) {
  function field(x,y,z) {
    let d=10;
    for(const [cx,cy,cz,w,a,b] of bulges) {
      const t=(Math.hypot((Math.abs(x)-cx)/w,(y-cy)/a,(z-cz)/b)-1)*min(w,a,b);
      const blend=max(0,.069-Math.abs(d-t));
      d=min(d,t)-blend*blend/.276;
    }
    return d;
  }
  for(let j=0;j<=h;j++) {
    const t=PI*j/h;
    for(let i=0;i<n;i++) {
      const lon=2*PI*i/n+.16*sin(3*t), dir=vec([sin(t)*cos(lon),-cos(t),-sin(t)*sin(lon)]);
      const p=vec(center);
      let lo=0,hi=1.6;
      for(let k=0;k<16;k++){
        const mid=(lo+hi)/2;
        p.set(...center).addScaledVector(dir,mid);
        if(field(p.x,p.y,p.z)<0) lo=mid; else hi=mid;
      }
      const {x,y,z}=p,e=.035;
      const normal=new Vector3(field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e));
      point(p,normal.normalize(),'8b94ab/bank');
    }
    if(j) bridge(n,j===1,j===h);
  }
}
// Rows are [x,y,z,radius,optional paint]. Carry the frame around tight curls.
export function tube(col,rows,n=6,flat=1,axis=[1,0,0]) {
  let u=vec(axis);
  for(let j=0;j<rows.length;j++){
    const row=rows[j],p=vec(row),lo=vec(rows[j-1]||row),hi=vec(rows[j+1]||row);
    const d=hi.sub(lo).normalize();
    if(Math.abs(d.dot(u))>.995) u=vec(Math.abs(d.y)<.8?[0,1,0]:[0,0,1]);
    const v=d.clone().cross(u).normalize();
    u=v.clone().cross(d);
    for(let i=0;i<n;i++){
      const a=i*2*PI/n, r=row[3], s=sin(a), c=cos(a);
      point(p.clone().addScaledVector(u,r*c*flat).addScaledVector(v,r*s),
        u.clone().multiplyScalar(c/flat).addScaledVector(v,s).normalize(),row[4]||col);
    }
    if(j)bridge(n,!rows[j-1][3],!row[3]);
  }
}
export function write(name,size,draw,depth=1) {
  scale=size;
  const ext='EXT_meshopt_compression', mesh=[],accessors=[],bufferViews=[],chunks=[];
  let length=0,raw=0;
  function data(a,type,componentType,byteStride,more={}) {
    const mode=type==='SCALAR'?'TRIANGLES':'ATTRIBUTES',count=a.byteLength/byteStride;
    const bytes=encoder.encodeGltfBuffer(new Uint8Array(a.buffer),count,byteStride,mode);
    const view={buffer:1,byteOffset:raw,byteLength:a.byteLength,extensions:{[ext]:{buffer:0,byteOffset:length,byteLength:bytes.length,byteStride,count,mode}}};
    const pad=(-bytes.length)&3;
    chunks.push(bytes,Buffer.alloc(pad)); length+=bytes.length+pad; raw+=(a.byteLength+3)&~3;
    return accessors.push({bufferView:bufferViews.push(view)-1,type,count,componentType,...more})-1;
  }
  for(let lod=0;lod<3;lod++) {
    joints=[]; origins={}; P=[];N=[];C=[];K=[];I=[];
    joint('base',null,[0,0,0]); draw(lod);
    if(depth!==1) {
      for(let i=0;i<P.length;i+=3){
        P[i+2]=round(4096*P[i+2]*depth)/4096;
        const normal=vec([N[i],N[i+1],N[i+2]/depth]).normalize();
        for(let j=0;j<3;j++) N[i+j]=round(normal.getComponent(j)*256)/256;
      }
    }
    const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
    P.forEach((v,i)=>{const a=i%3; bounds.min[a]=min(bounds.min[a],v); bounds.max[a]=max(bounds.max[a],v);});
    const attributes={POSITION:data(new Float32Array(P),'VEC3',5126,12,bounds),NORMAL:data(new Float32Array(N),'VEC3',5126,12),
      COLOR_0:data(new Uint8Array(C),'VEC4',5121,4,{normalized:true}),_KJ:data(new Uint16Array(K),'VEC2',5123,4)};
    mesh.push({primitives:[{attributes,indices:data(new Uint16Array(I),'SCALAR',5123,2)}]});
    console.log(name,lod,I.length/3,'tris',P.length/3,'points',bounds.min[2],bounds.max[2],bounds.max[1]);
    if(P.length/3>=65536 || !P.every(Number.isFinite) || !N.every(Number.isFinite)) throw Error(name);
  }
  for(const j of joints) j[4]*=depth;
  const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0,1,2],extras:{joints}}],nodes:mesh.map((_,i)=>({mesh:i,name:'solid'+i})),meshes:mesh,
    buffers:[{byteLength:length},{byteLength:raw,extensions:{[ext]:{fallback:true}}}],bufferViews,accessors,extensionsUsed:[ext],extensionsRequired:[ext]};
  let json=JSON.stringify(doc); json+=' '.repeat((-json.length)&3);
  const words=(...n)=>Buffer.from(new Uint32Array(n).buffer);
  writeFileSync(new URL('./'+name+'.glb',import.meta.url),Buffer.concat([words(0x46546c67,2,28+json.length+length,json.length,0x4e4f534a),Buffer.from(json),words(length,0x004e4942),...chunks]));
}
