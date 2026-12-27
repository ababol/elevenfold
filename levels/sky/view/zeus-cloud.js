// The layered relief of the dawn banks, baked once for the beard and mantle.
import * as T from 'three'
// Periodic relief shared by locks, prints and the meadow. One tile holds
// fused lobes, their light-facing slope and the occlusion in their hollows.
let tile
function fleece(){
 if(tile)return tile
 const N=512,R=rnd(381),H=new Float32Array(N*N),tex=new Uint8Array(N*N*4)
 const k=(i,j)=>(i&511)+N*(j&511)
 function puff(x,y,r,z,d){
  for(let i=Math.floor(x-r);i<x+r;i++)for(let j=Math.floor(y-r);j<y+r;j++){
   let l=r*r-(i-x)**2-(j-y)**2
   if(l<0)continue
   let h=z+Math.sqrt(l)*.84,n=k(i,j),b=r*.29
   H[n]=Math.max(H[n],h)+.25*b*Math.max(0,1-Math.abs(h-H[n])/b)**2
  }
  if(d)for(let i=0;i<8;i++){
   const a=R()*6.28,h=.18+R()*.71,u=Math.sqrt(1-h*h)*r*.9
   puff(x+Math.cos(a)*u,y+Math.sin(a)*u,r*(.19+R()*.27),z+r*h*.72,d-1)
  }
 }
 for(let i=0;i<100;i++)puff(N*R(),N*R(),29+R()*41,R()*15,3)
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const n=k(i,j),v=H[n]
  let dx=0,dy=0,ao=0
  for(const s of [1,3,7,15,32]){
   dx+=(H[k(i-s,j)]-H[k(i+s,j)])/(s*9)
   dy+=(H[k(i,j-s)]-H[k(i,j+s)])/(s*9)
   ao=Math.max(ao,(H[k(i-s,j+s)]-v)/(s+5))
  }
  const m=122/Math.hypot(dx,dy,1)
  tex.set([128+m*dx,128+m*dy,255*Math.exp(-ao*.89),Math.min(255,v*2.7)],4*n)
 }
 tile=new T.DataTexture(tex,N,N)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.generateMipmaps=true;tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter;tile.needsUpdate=true
 return tile
}
function relief(){
 const R=rnd(54), w=512,h=256,d=new Float32Array(w*h),pixels=new Uint8Array(w*h*4)
 function puff(x,y,z,r,depth){
   for(let j=Math.max(0,Math.floor(y-r));j<=y+r&&j<h;j++)for(let i=Math.max(0,Math.floor(x-r));i<=x+r&&i<w;i++){
     let a=r*r-(x-i)**2-(y-j)**2
     if(a<0)continue
     let k=i+j*w,v=z+Math.sqrt(a),s=Math.max(0,1-Math.abs(d[k]-v)/9)
     d[k]=Math.max(d[k],v)+2.25*s*s
   }
   if(!depth)return
   for(let i=0;i<10;i++){
    const a=6.28*R(),b=R()*.94+.06,l=Math.sqrt(1-b*b)*r
    puff(x+Math.cos(a)*l*.91,y+Math.sin(a)*l*.89,z+b*r*.86,r*(.16+.255*R()),depth-1)
   }
 }
 for(let i=-5;i<=5;i++){
   let size=1-Math.abs(i)/6,r=43+size*(34+R()*46)
   puff(256+i*39,75+.54*r+R()*16,-6,r*.666,3)
 }
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
   const k=i+j*w,v=d[k]
   if(!v)continue
   let x=0,y=0,light=0
   for(const s of [1,3,7,15]){
     x+=(d[k-s]-d[k+s])/(8*s)
     y+=((d[k-w*s]||0)-(d[k+w*s]||0))/(8*s)
   }
   for(let s=5;s<230;s=Math.ceil(s*1.35)){
     if(i<s||j+.61*s>=h)break
     light=Math.max(light,(d[k-s+w*Math.floor(.61*s)]-v+.32*s)/(s+14))
   }
   pixels[4*k]=127+124*(-.82*x+.57*y)/Math.hypot(x,y,1)
   pixels[4*k+1]=255*Math.exp(-2.8*light)
   pixels[4*k+2]=Math.min(255,2.49*v)
   pixels[4*k+3]=255*Math.min(1,v/8)
 }
 const tex=new T.DataTexture(pixels,w,h)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
function rnd(seed) {
  return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
}
// A pleated sheet under the crest ties the falling wisps to the cloud below.
function mantle(root,wool) {
  const shape=[new T.PlaneGeometry(1,1,10,12),new T.PlaneGeometry(1,1,6,6),new T.PlaneGeometry(1,1,4,4)];
  const rise={value:0}, time={value:0};
  const cape=new T.InstancedMesh(shape[0],new T.ShaderMaterial({
    uniforms:{rise,time,wool:{value:wool}}, side:T.DoubleSide,
    vertexShader:`
    varying vec2 p;
    varying float fold;
    uniform float rise,time;
    void main(){
      float f=1.-uv.y, x=uv.x*2.-1., t=f*5.-time*1.65;
      float a=sin(t+2.*x)+.54*cos(2.3*t-5.*x);
      float b=sin(9.4*x+1.23*a)+.46*cos(17.*x-.77*a);
      vec3 q=vec3(6.6+x*(2.93+1.35*f+.23*a)+1.62*f*f+.21*a,
        mix(rise-.85*x*x,-.5,f),-9.83-b*.39-x*x+.87*f*f);
      q.x=instanceMatrix[0].x*q.x-1.24;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      p=vec2(x,f); fold=.5-.26*b+.13*a;
    }`,
    fragmentShader:`
    uniform sampler2D wool;
    uniform float time;
    varying vec2 p;
    varying float fold;
    void main(){
      vec4 d=texture2D(wool,p*vec2(.73,.38)-vec2(0.,time*.085));
      if(abs(p.x)>.86+.13*d.a)discard;
      float l=smoothstep(.08,1.14,fold+.29*d.z+.28*(d.g-d.r)-.23*p.y);
      vec3 c=mix(vec3(.124,.102,.23),vec3(.65,.53,.63),l);
      gl_FragColor=vec4(c+vec3(.26,.17,.1)*pow(l,4.),1.);
    }`
  }),2);
  cape.frustumCulled=false;
  cape.setMatrixAt(0,new T.Matrix4());
  cape.setMatrixAt(1,new T.Matrix4().makeScale(-1,1,1));
  root.add(cape);
  return (t,y,lod)=>{
    cape.visible=y>1;
    cape.geometry=shape[lod];
    rise.value=y;
    time.value=t;
  };
}
// The little orchards on his shoulders rise out of the cape with him.
function orchard(root) {
  const shape=new T.BufferGeometry(), vertices=[], index=[];
  function limb(x,y,r,a,b,d){
    const i=vertices.length/3;
    vertices.push(x-r,y,0,x+r,y,0,a-d,b,0,a+d,b,0);
    index.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  limb(0,0,.38,-.16,1.3,.19);
  limb(-.16,1.22,.19,.28,2.52,.11);
  for(const sign of [-1,1]){
    limb(-.1,1.04,.22,sign*1.14,1.72,.085);
    limb(sign*1.14,1.69,.097,sign*1.66,2.79,.047);
    limb(sign*.8,1.51,.1,sign*.91,2.46,.06);
  }
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shape.setIndex(index);
  const wood=new T.InstancedMesh(shape,new T.MeshBasicMaterial({color:'#984d61'}),2);
  const transform=new T.Matrix4();
  wood.frustumCulled=false;
  root.add(wood);
  return (put,t,crest,stand)=>{
    wood.visible=stand>.01;
    if(!wood.visible)return;
    for(let i=0;i<2;i++){
      const side=i*2-1,x=-1.24+side*7.56, y=crest+.21, scale=stand*(.94+.08*i);
      wood.setMatrixAt(i,transform.makeScale(scale,scale,1).setPosition(x,y,-10.04));
      for(let j=0;j<7;j++){
        const a=j*2.39,dx=1.79*Math.cos(a);
        put(x+scale*dx,y+(2.57+.56*Math.sin(a)-.11*dx*dx)*scale,-9.84+j*.043,
          (3.44+.49*Math.cos(a*2))*scale,(2.57+.68*Math.sin(a))*scale,
          .32*Math.cos(a)+.11*Math.sin(t+a),1.52,.48,.69);
      }
    }
    wood.instanceMatrix.needsUpdate=true;
  };
}
export function banks(root) {
  const wool=fleece(), R=rnd(411), geo=new T.PlaneGeometry(), tint=new T.Color(), stamp=new T.Object3D();
  const mesh=new T.InstancedMesh(geo,new T.ShaderMaterial({
    uniforms:{tex:{value:relief()},wool:{value:wool}},
    vertexShader:`
    varying vec2 p;
    varying vec3 dye;
    void main(){
      p=uv; dye=instanceColor;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    uniform sampler2D tex,wool;
    varying vec2 p;
    varying vec3 dye;
    void main(){
      vec4 f=texture2D(wool,p*vec2(4.,2.));
      vec4 m=texture2D(tex,p+.033*(f.xy-.5));
      vec2 edge=min(p,1.-p);
      if(m.a<.45 || min(edge.x,edge.y)<.018+.086*(1.-f.a)) discard;
      float l=m.r+.2*(f.g-f.r), light=m.g;
      vec3 c=mix(vec3(.108,.083,.194),vec3(.39,.32,.5),.24*l+.62*p.y+.18*m.b);
      c+=vec3(.17,.089,.073)*light;
      c=mix(c,vec3(.966,.764,.61),pow(light,1.3)*smoothstep(.39,.92,l));
      c+=vec3(1.54,1.08,.56)*light*exp(-4.3*m.b)*(.45+l);
      gl_FragColor=vec4(c*dye,1.);
    }`
  }),160);
  mesh.frustumCulled=false;
  mesh.setColorAt(0,tint);
  root.add(mesh);
  const trees=orchard(root), fall=mantle(root,wool), locks=[], v=new T.Vector3(), {sin,cos}=Math;
  for(const side of [-1,1]) for(let i=0;i<32;i++){
    const a=R(), x=side*(i<13?2.29+1.19*a:.51+2.01*a);
    const y=i<13?-1.65+R()*3.32:i<25?-2.07-R()*1.23:2.33+.54*R()-.08*x*x;
    locks.push({x,y,z:i<13?1.87:i<25?2.51:1.55,w:1.08+R()*1.32,h:.79+R()*.43,a:R()-.5});
  }
  let n=0;
  function put(x,y,z,w,h,angle=0,r=1,g=1,b=1){
    if(w<.01 || h<.01 || n>=160)return;
    stamp.position.set(x,y,z);
    stamp.scale.set(w,h,1);
    stamp.rotation.z=angle;
    stamp.updateMatrix();
    mesh.setMatrixAt(n,stamp.matrix);
    mesh.setColorAt(n++,tint.setRGB(r,g,b));
  }
  function draw(head,sun,t,s,lod) {
    const {awake,sit,stand,open,wind}=s;
    n=0;
    for(let i=0;i<locks.length;i++){
      const q=locks[i], wag=.09*sin(t*1.6+i);
      v.set(q.x,q.y+wag,q.z).applyMatrix4(head.matrix);
      const w=q.w*head.scale.x;
      put(v.x,v.y,v.z,w,w*q.h,q.a*1.27+head.rotation.z*.69);
    }
    // A curl on either side of the amber centre draws back at the opening.
    for(let i=-1;i<=1;i+=2){
      const cover=s.jewel*(1-open);
      put(sun.x+i*(1.13+open),sun.y+.29+.06*sin(t*2+i),-.31+i*.014,2.64*cover,3.04*cover,i*.72,1.05,.95,1.);
      put(sun.x+i*(1.58+open),sun.y+.85,-.37+i*.016,2.31*cover,2.37*cover,-i*.38);
      put(sun.x+i*.65,sun.y+1.14,-.42+i*.021,2.94*cover,2.61*cover,i*.12);
    }
    for(let i=-5;i<=5;i++){
      const x=i*2.7;
      put(x, -.12+.51*sin(i*43+t*.53),-2.51+.2*cos(i),8.4+1.76*sin(i*32),4.48+1.13*cos(i*46)+(2.4+.98*sin(4*i))*(1-awake));
    }
    // The last fold of the robe disappears into the cloud at his feet.
    put(-1.24,.29,-2.14,12.7,3.54+.28*stand,.023);
    const crest=.6+sit*4.3+stand*7.33+1.68*wind;
    fall(t,crest,lod);
    trees(put,t,crest,stand);
    for(let i=-1;i<=1;i+=2){
      for(let j=0;j<6;j++){
        const f=j<3 ? .05*j:.68+(j-3)*.13;
        const x=-1.24+i*(6.7+f*1.48+.38*sin(t+f*5));
        put(x,crest*(1-f),-9+f,6.47+1.16*sin(j*3),j<3?4.7:6.44,i*.34*cos(j*4),.84,.85,1.1);
        if(stand>.01){
          const v=(j/6+t*.21)%1;
          put(x+i*(.8+.91*sin(j)),crest*(1-v),-9.22,3.8,7.89*stand*sin(v*3.14),i*.25,.73,.77,1.02);
        }
      }
    }
    if(wind>.001) for(let j=0;j<12;j++){
      const sign=j%2?1:-1, f=(t*.47+j*.307+sin(j)*.29)%1;
      put(sign*(5.2+f*6),(.6+sit*6+stand*4)*(1-f*f),-3.63,5.7*wind*sin(f*3.14),4.13*wind*sin(f*3.14),sign*f);
    }
    if(s.offer>0){
      const cover=sin(s.offer*Math.PI);
      for(let j=0;j<6;j++){
        put(-8.1+1.79*sin(j*6.92),1.03+cos(j*3.89),-1.11-j*.07,7.37*cover,5.1*cover,j*.29);
      }
    }
    if(s.inhale>0) for(let j=0;j<15;j++){
      const f=(t*.74+j*.37)%1;
      put(s.lip.x-(1-f)*(5+j*.98),s.lip.y*f*f+1+.83*sin(j*4),-.79,
        2.76*sin(f*3.14)*s.inhale,.72*s.inhale,.7*f);
    }
    for(let i=0;i<5;i++){
      const k=(i*.2+t*.31)%1;
      v.set(-.6-k*3,-1+2*k,3).applyMatrix4(head.matrix);
      put(v.x,v.y,v.z,(1-awake)*1.8*sin(k*3.14),.88*sin(k*3.14),k);
    }
  }
  function finish(){
    mesh.count=n;
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  return {draw,put,finish,wool};
}
