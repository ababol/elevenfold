import * as T from 'three'
const V=p=>new T.Vector3(...p)
export const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
// A strip in local coordinates. Longitudinal UV controls the retreat into beads.
function ribbon(owner,path,width,warm=false){
 const v=[],uv=[],ix=[],g=new T.BufferGeometry()
 for(let i=0;i<path.length;i++){
  const t=i/(path.length-1)
  const n=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).cross(V([0,0,1])).normalize()
  for(let k of [-1,1]){
    v.push(...path[i].clone().addScaledVector(n,width*8*k*(.75+.25*Math.sin(t*21))).toArray());uv.push(k,t)
  }
  const j=i*2
  if(i)ix.push(j-2,j-1,j,j,j-1,j+1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 const m=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
 uniforms:{power:owner.power,beads:owner.beads,halo:{value:warm?V([1,.21,.019]):V([.043,.39,1])}},
 vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 p;uniform vec3 halo;uniform float power,beads;
 void main(){
 float r=abs(p.x)*8.;float k=1.-smoothstep(.24,1.,r);
 float a=1.-smoothstep(.0,.4,beads*1.65-.53-.33*sin(p.y*134.)-.18*cos(p.y*293.));
 gl_FragColor=vec4((vec3(3.2)*k+halo*(1.9*exp(-r*1.35)+.26*exp(-.58*r)))*a*power,1.);}
 `})
 const o=new T.Mesh(g,m);o.renderOrder=1500;owner.add(o)
}
function group(add){
 const g=add(new T.Group());g.power={value:1};g.beads={value:0}
 g.set=(a,b=0)=>{g.visible=a>.001;g.power.value=a;g.beads.value=b}
 return g
}
// Generated once. Supply world space endpoints and animate intensity, then bead breakup.
export function bolt({rnd,add},start,end,width=.07,seed=1,branches=4,warm=false,detail=4){
 const g=group(add),R=rnd(seed)
 function trace(a,b,w,n){
   const ps=[a],l=b.distanceTo(a)
   function split(u,v,i){
    if(i===0){ps.push(v);return}
    const m=u.clone().lerp(v,.5).addScaledVector(V([R()-.5,(R()-.5)*.51,R()-.5]),u.distanceTo(v)*(i===6?.19:.39))
    split(u,m,i-1);split(m,v,i-1)
   }
   split(a,b,n?6:detail)
   ribbon(g,ps,w,warm)
   for(let j=0;j<n;j++){
     const x=ps[6+Math.floor((j+R())*49/n)]
     trace(x,x.clone().addScaledVector(b.clone().sub(a),.12+.19*R()).addScaledVector(V([j%2?1:-1,.1,.05]),l*(.06+R()*.12)),w*.36,0)
   }
 }
 trace(V(start),V(end),width,branches);return g
}
export function impact({rnd,add},p,r=1){
 const g=group(add),R=rnd(821);g.position.set(...p)
 for(let j=0;j<21;j++){
  const a=R()*Math.PI,dir=V([Math.cos(a),Math.sin(a),R()-.5]).multiplyScalar(r*(.18+R()))
  ribbon(g,[dir.clone().multiplyScalar(.09+.46*R()),dir],r*(.017+.023*R()))
 }
 return g
}
export function flight({stage,add},from,to,launch,hit,length=1.6){
 const g=group(add),shaft=stage.shafts[0],a=V(from),b=V(to),d=b.clone().sub(a).normalize()
 shaft.quaternion.setFromUnitVectors(V([0,0,1]),d);shaft.scale.setScalar(length)
 const end=b.clone().addScaledVector(d,-length)
 ribbon(g,[a,end],.038,true)
 g.position.copy(a);g.children[0].position.copy(a).negate()
 return t=>{
  const q=T.MathUtils.clamp((t-launch)/(hit-launch),0,1)
  shaft.position.copy(a).lerp(end,q);shaft.visible=t>=launch&&t<hit+.38
  g.scale.setScalar(Math.max(.001,q));g.set(q>0?1-ease(t,hit+.13,hit+.47):0)
 }
}
export function strikeLight({add},x,y,z){
 const p=add(new T.SpotLight(0x63cfff,0,27,1.27,.39,1.65))
 p.position.set(x,y,z);p.target.position.set(x,0,0);add(p.target)
 p.castShadow=true;p.shadow.mapSize.set(1024,1024);p.shadow.bias=-.0006;p.shadow.normalBias=.023
 return p
}
// The same fine ribbons as lightning, drawn out in the updraft.
export function lift(ctx){
 const g=group(ctx.add),R=ctx.rnd(22)
 for(let i=0;i<16;i++){
  const x=R()*2.2-1.1,h=1.19+R()*1.41,start=R()*.69
  const path=[]
  for(let j=0;j<=16;j++){
   let t=start+(1-start)*j/16
   path.push(V([.48+x*(.81+.44*Math.sin(3*t))+.77*t*t,1.59+h*t-.54*x*x,.77+.15*Math.sin(6*t)]))
  }
  ribbon(g,path,.006+.014*R(),i%3!==0)
 }
 g.set(.59);return g
}
// One tree grows from a real position in the meadow. Reveal by world
// height so the branches begin only when current reaches their fork.
export function lightningTree(ctx,root,height,lean,seed){
 const R=ctx.rnd(seed),g=group(ctx.add),front={value:0}
 g.position.set(...root)
 function limb(start,h,run,depth,w){
  const n=depth===2?64:16,pts=[start]
  for(let i=1;i<=n;i++){
   let t=i/n
   const x=run*(1-(1-t)**1.62)+h*(.049*Math.sin(10*t)+.024*Math.sin(21*t)+.036*(R()-.5))
   pts.push(start.clone().add(V([x,t*h,.21*Math.sin(t*7)])))
  }
  ribbon(g,pts,w,depth!==2)
  if(depth===0)return
  const count=depth===2?7:3
  for(let i=0;i<count;i++){
   let k=Math.floor(n*(.24+.668*(i+R()*.65)/count)),dir=i%2?1:-1
   const len=h*(.93-k/n)*(.49+.48*R())
   limb(pts[k],len,dir*h*(.13+.159*R()),depth-1,w*(.38+.21*R()))
  }
 }
 limb(V([0,0,0]),height,lean,2,.056)
 for(let o of g.children){
  const m=o.material
  m.uniforms.front=front
  m.vertexShader='varying float level;'+m.vertexShader.replace('p=uv;','p=uv;level=position.y;')
  m.fragmentShader='varying float level;uniform float front;'+m.fragmentShader.replace('float r=','if(level>front)discard;float r=')
 }
 return (t,start)=>{
  front.value=height*1.12*ease(t,start,start+.35)
  g.set(ease(t,start,start+.08)*(1-ease(t,start+.42,start+1.22)),ease(t,start+.51,start+1.2))
 }
}
