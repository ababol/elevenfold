import * as T from 'three'
export const V=p=>new T.Vector3(...p)
export const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
// A channel between moving endpoints. Noise stays locked to the stroke.
// Call draw(from,to,brightness,beads) each frame, in world metres.
export function bolt({rnd,add},seed,width=.04,forks=3,tint=[.195,.252,1.61]){
 const R=rnd(seed),v=[],uv=[],ix=[]
 function path(a,b,amp,n,w){
  let pts=[a,b]
  for(let k=0;k<n;k++){
   let fine=[a]
   for(let j=1;j<pts.length;j++){
    const p=pts[j-1].clone().lerp(pts[j],.5)
    p.y+=amp*(2*R()-1)
    fine.push(p,pts[j])
   }
   pts=fine;amp*=.483
  }
  for(let i=0;i<pts.length;i++){
   const q=pts[i],t=i/(pts.length-1)
   const off=v.length/3,scale=w*(1-(w===1?.26:.93)*t)*(.89+.22*R())
   for(let j of [-1,1]){
    v.push(q.x,q.y,j*scale)
    uv.push(j,t)
    if(i&&j===1)ix.push(off-2,off,off+1,off-2,off+1,off-1)
   }
  }
  return pts
 }
 const main=path(new T.Vector2(),new T.Vector2(1,0),forks?.097:.043,6,1)
 for(let i=0;i<forks;i++){
  const a=main[8+Math.floor(R()*38)]
  const q=path(a,new T.Vector2(a.x+.092+R()*.159,a.y+(i%2?-1:1)*(.063+R()*.162)),.042,5,.63)
  if(i%2===0)path(q[12],q[12].clone().add(new T.Vector2(-.063,.075)),.022,4,.27)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(ix)
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const u={a:{value:new T.Vector3()},b:{value:new T.Vector3()},power:{value:0},beads:{value:0},w:{value:width},hue:{value:V(tint)}}
 const mesh=add(new T.Mesh(geo,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.NormalBlending,uniforms:u,
 vertexShader:`varying vec2 v;uniform vec3 a,b;uniform float w;
 void main(){v=uv;vec3 d=b-a;vec3 n=normalize(vec3(-d.y,d.x,.00001));
 vec3 p=a+d*position.x+n*(position.y*length(d)+position.z*w*6.);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 v;uniform float power,beads;uniform vec3 hue;
 void main(){float x=abs(v.x);
 float glow=exp(-6.8*x);float f=sin(v.y*107.)+.62*sin(v.y*229.);
 float k=mix(1.,smoothstep(.2,1.48,f),beads);
 float core=1.-smoothstep(.018,.053,x);
 float edge=exp(-22.*x);
 vec3 c=vec3(7.4,8.2,9.)*core+hue*(.64+edge*2.7)+vec3(.11,.29,.37)*glow;
 gl_FragColor=vec4(c,power*k*min(1.,core+edge+.55*glow));}`
 })))
 mesh.renderOrder=5;mesh.frustumCulled=false
 return (a,b,p,d=0)=>{mesh.visible=p>.004;u.a.value.set(...a);u.b.value.set(...b);u.power.value=p;u.beads.value=d}
}
export function flash({add},p){
 const light=add(new T.SpotLight(0x84e7ff,0,17,1.14,.47,1.78))
 light.position.set(...p);light.castShadow=true;light.shadow.mapSize.setScalar(1024)
 light.shadow.bias=-.00031;light.shadow.normalBias=.014
 light.target.position.set(p[0],0,0);add(light.target)
 return light
}
export function burst({add,rnd},center,seed,n=35){
 const R=rnd(seed),v=[],cols=[]
 for(let i=0;i<n;i++){
  const a=R()*Math.PI*2,r=R()**2+.18,k=.007+R()*.02
  for(const [t,h] of [[.28,0],[.51,k],[r+1,0],[.51,-k]]){
   v.push(Math.cos(a)*r*t-h*Math.sin(a),Math.sin(a)*r*t+h*Math.cos(a),r*.17)
   cols.push(1,1.92,2.1,h?1:.1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(cols,4))
 g.setIndex(Array.from({length:n},(_,i)=>[0,1,2,2,3,0].map(j=>4*i+j)).flat())
 const mesh=add(new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})))
 mesh.position.set(...center);mesh.renderOrder=6
 const set=(s,p)=>{mesh.scale.setScalar(s);mesh.material.opacity=p;mesh.visible=p>.005};set.mesh=mesh;return set
}
