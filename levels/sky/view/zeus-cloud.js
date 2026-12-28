// The layered relief of the dawn banks, baked once for the beard and mantle.
import * as T from 'three'
// Periodic relief shared by locks, prints and the meadow. One tile holds
// fused lobes, their light-facing slope and the occlusion in their hollows.
let tile
export function fleece(){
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
      vec3 c=mix(vec3(.215,.292,.492),vec3(.744,.772,.864),l);
      gl_FragColor=vec4(c+vec3(.246,.139,.032)*pow(l,4.),1.);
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
// Shared by the cheeks and the long locks, with light travelling down each lock.
function billows(root,wool,flash){
  const stamp=new T.Object3D(), tint=new T.Color();
  const shapes=[new T.SphereGeometry(1,11,8),new T.SphereGeometry(1,9,7),new T.SphereGeometry(1,7,5)];
  const hair=new T.InstancedMesh(shapes[0],new T.ShaderMaterial({
    uniforms:{wool:{value:wool},flash},
    vertexShader:`
    varying vec3 n,local,dye;
    void main(){
      dye=instanceColor;
      local=position;
      mat3 m=mat3(instanceMatrix);
      n=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    varying vec3 n,local,dye;
    uniform sampler2D wool;
    uniform float flash;
    void main(){
      vec4 f=texture2D(wool,local.xy*.32+local.z*.08+dye.b);
      vec3 N=normalize(n);
      float l=dot(N,normalize(vec3(-.69,.84,.57)));
      float d=.52*l+.25*f.a+.19*f.z+.17*(f.g-f.r);
      float light=smoothstep(-.22,1.03,d);
      vec3 c=mix(vec3(.21,.265,.44),vec3(1.,.921,.84),light);
      c+=vec3(.22,.12,.065)*pow(1.-abs(N.z),3.)*light;
      c*=mix(vec3(.52,.63,.82),vec3(1.),dye.r);
      c=mix(c,c*vec3(.31,.52,1.16)+vec3(.035,.089,.49),dye.g);
      gl_FragColor=vec4(c+flash*vec3(.115,.21,.45)*light,1.);
    }`
  }),64);
  hair.frustumCulled=false;
  hair.setColorAt(0,tint);
  root.add(hair);
  function puff(x,y,z,r,h,angle,light,heat,seed){
    stamp.position.set(x,y,z);
    stamp.scale.set(r,h,r*.78);
    stamp.rotation.z=angle;
    stamp.updateMatrix();
    hair.setMatrixAt(hair.count,stamp.matrix);
    hair.setColorAt(hair.count++,tint.setRGB(light,heat,seed));
  }
  function begin(lod){
    hair.count=0;
    hair.geometry=shapes[lod];
  }
  function finish(){
    hair.instanceMatrix.needsUpdate=hair.instanceColor.needsUpdate=true;
  }
  return {begin,puff,finish};
}
export function banks(root) {
  const flash={value:0}, wool=fleece(), R=rnd(411), geo=new T.PlaneGeometry(), tint=new T.Color(), stamp=new T.Object3D();
  const mesh=new T.InstancedMesh(geo,new T.ShaderMaterial({
    uniforms:{flash,tex:{value:relief()},wool:{value:wool}},
    vertexShader:`
    varying vec2 p;
    varying vec3 dye;
    void main(){
      p=uv; dye=instanceColor;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    uniform sampler2D tex,wool;
    uniform float flash;
    varying vec2 p;
    varying vec3 dye;
    void main(){
      vec4 f=texture2D(wool,p*vec2(4.,2.));
      vec4 m=texture2D(tex,p+.033*(f.xy-.5));
      vec2 edge=min(p,1.-p);
      if(m.a<.45 || min(edge.x,edge.y)<.018+.086*(1.-f.a)) discard;
      float l=m.r+.2*(f.g-f.r), light=m.g;
      vec3 c=mix(vec3(.123,.193,.342),vec3(.51,.612,.817),.24*l+.62*p.y+.18*m.b);
      c+=vec3(.17,.089,.073)*light;
      c=mix(c,vec3(1.,.91,.824),pow(light,1.3)*smoothstep(.39,.92,l));
      c+=vec3(1.54,1.08,.56)*light*exp(-4.3*m.b)*(.45+l);
      gl_FragColor=vec4(c*dye+vec3(.116,.21,.45)*flash*light,1.);
    }`
  }),288);
  mesh.frustumCulled=false;
  mesh.setColorAt(0,tint);
  root.add(mesh);
  const hair=billows(root,wool,flash);
  const fall=mantle(root,wool), locks=[], v=new T.Vector3(), {sin,cos}=Math;
  for(const side of [-1,1]) for(let i=0;i<32;i++){
    const a=R(), x=side*(i<13?2.29+1.19*a:.51+2.01*a);
    const y=i<13?-1.65+R()*3.32:i<25?-2.07-R()*1.23:2.33+.54*R()-.08*x*x;
    locks.push({x,y,z:i<13?1.87:i<25?2.51:1.55,w:1.08+R()*1.32,h:.79+R()*.43,a:R()-.5});
  }
  let n=0;
  function put(x,y,z,w,h,angle=0,r=1,g=1,b=1){
    if(w<.01 || h<.01 || n>=288)return;
    stamp.position.set(x,y,z);
    stamp.scale.set(w,h,1);
    stamp.rotation.z=angle;
    stamp.updateMatrix();
    mesh.setMatrixAt(n,stamp.matrix);
    mesh.setColorAt(n++,tint.setRGB(r,g,b));
  }
  function draw(head,t,s,lod) {
    const {awake,sit,stand,wind}=s;
    flash.value=s.light;
    const shelter=s.offer;
    hair.begin(lod);
    n=0;
    for(let i=0;i<locks.length;i++){
      if(lod===2&&i%3===0)continue;
      const q=locks[i], wag=.09*sin(t*1.6+i);
      const cheek=Math.abs(q.x)>2 && q.y>-1.9;
      const sweep=cheek ? .39 : .24;
      v.set(q.x+Math.sign(q.x)*sweep*s.laugh,q.y+wag+(cheek ? .09:-.28)*s.laugh,q.z).applyMatrix4(head.matrix);
      // Tuck the low curls behind the forearm instead of piercing its surface.
      if(shelter)v.z-=shelter*Math.max(0,4.52-v.y)*.86;
      const w=(i%32>=13&&i%32<25?s.beard:1)*q.w*head.scale.x*(1-.18*s.laugh);
      const a=q.a*1.27+head.rotation.z*.69;
      if(i%32<25)hair.puff(v.x,v.y,v.z-.32,w*.43,w*q.h*.39,a,1,0,i*.16);
      else put(v.x,v.y,v.z,w,w*q.h,a);
    }
    // Let the arm rest in front of the bank as the hand unfolds.
    for(let i=-5;i<=5;i++){
      const x=i*2.7;
      put(x, -.12+.51*sin(i*43+t*.53),-2.51+.2*cos(i)-3*shelter,8.4+1.76*sin(i*32),4.48+1.13*cos(i*46)+(2.4+.98*sin(4*i))*(1-awake));
    }
    // The last fold of the robe disappears into the cloud at his feet.
    put(-1.24,.29,-2.14-3*shelter,12.7,3.54+.28*stand,.023);
    const crest=.6+sit*4.3+stand*7.33+1.68*wind;
    fall(t,crest,lod);
    for(let i=-1;i<=1;i+=2){
      for(let j=0;j<6;j++){
        const f=j<3 ? .05*j:.68+(j-3)*.13;
        const x=-1.24+i*(6.7+f*1.48+.38*sin(t+f*5));
        put(x,crest*(1-f),-9+f,6.47+1.16*sin(j*3),j<3?4.7:6.44,i*.34*cos(j*4),.877,.928,1.04);
        if(stand>.01){
          const v=(j/6+t*.21)%1;
          put(x+i*(.8+.91*sin(j)),crest*(1-v),-9.22,3.8,7.89*stand*sin(v*3.14),i*.25,.806,.886,1.01);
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
    if(s.b.mode==='fallen')return;
    for(let i=0;i<5;i++){
      const k=(i*.2+t*.31)%1;
      v.set(-.6-k*3,-1+2*k,3).applyMatrix4(head.matrix);
      put(v.x,v.y,v.z,(1-awake)*1.8*sin(k*3.14),.88*sin(k*3.14),k);
    }
  }
  function finish(){
    hair.finish();
    mesh.count=n;
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  return {draw,put,puff:hair.puff,finish,wool};
}
