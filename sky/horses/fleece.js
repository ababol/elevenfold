import * as T from 'three'
// Periodic relief shared by locks, prints and the meadow. One tile holds
// fused lobes, their light-facing slope and the occlusion in their hollows.
let tile
export function fleece(rnd){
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
export const weave=`
uniform sampler2D wool;
vec4 pile(vec3 p,vec3 n){
 vec3 w=n*n;w/=dot(w,vec3(1));
 vec4 a=texture2D(wool,p.xy),b=texture2D(wool,p.zy),c=texture2D(wool,p.xz);
 return a*w.z+b*w.x+c*w.y;
}
vec3 vapour(vec3 p,vec3 n,float light){
 vec4 a=pile(p*.32,n),b=pile(p*.83+a.a*.075,n);
 vec4 d=mix(a,b,.31);
 float l=(d.y-d.x)*.83+.58*d.z+.36*light+.19*d.w;
 vec3 shade=mix(vec3(.091,.091,.221),vec3(.39,.336,.525),.58*d.a+.27*d.z+.15*light);
 vec3 c=mix(shade,vec3(.84,.5,.386),smoothstep(.37,1.12,l));
 return c+vec3(.452,.44,.36)*smoothstep(.82,1.35,l);
}`
