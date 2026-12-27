import * as T from 'three'
const V=a=>new T.Vector3(...a)
// Animate head (0..1) along the channel. Power fades the halo first, then breaks the core into beads.
export function bolt({rnd,add},seed=88,width=.5,forks=5,bend=1){
 const R=rnd(seed),v=[],uv=[],ix=[],attr=[]
 function channel(x,y,length,dy,n,w){
   let a=v.length/3, main=w===1
   const rough=Array.from({length:10},()=>R()-.5)
   for(let i=0;i<=n;i++){
     let t=i/n,f=t*8,h=Math.floor(f),d=rough[h]+(rough[h+1]-rough[h])*(f-h)
     const amp=(main?bend:.38)*Math.min(t*6,(1-t)*6,1)
     const px=x+t*length,py=y+t*dy+amp*(d*1.398+.147*(R()-.5)+.095*Math.sin(74*t))
     for(let k of [-1,1]){
       v.push(px,py,k*w*(main?1:1-.94*t));uv.push(k,px);attr.push(main?1:.72*(1-t))
     }
     let j=a+i*2
     if(i)ix.push(j-2,j-1,j,j,j-1,j+1)
     if(main&&i>0&&i<n&&i%Math.floor(n/(forks+1))===0)branches.push([px,py,.06+R()*.16,(branches.length%2?1:-1)*(.42+R()*1.23),12,.51])
   }
 }
 const branches=[]
 channel(0,0,1,0,84,1)
 branches.forEach(b=>channel(...b))
 const g=new T.BufferGeometry()
 for(const [key,data,size] of [['position',v,3],['uv',uv,2],['energy',attr,1]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
 g.setIndex(ix)
 const uniforms={start:{value:V([0,0,0])},end:{value:V([0,0,0])},state:{value:V([0,0,width])}}
 const mesh=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,premultipliedAlpha:true,blending:T.AdditiveBlending,uniforms,
 vertexShader:`uniform vec3 start,end,state;attribute float energy;varying vec3 f;
 void main(){
   vec3 norm=normalize(cross(end-start,cameraPosition-start));
   vec3 p=mix(start,end,position.x)+norm*state.z*(position.y*1.35+position.z);
   f=vec3(uv,energy);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`varying vec3 f; uniform vec3 state;
 void main(){
   float k=state.y*f.z*smoothstep(-.012,.003,state.x-f.y);
   float b=pow(.5+.5*cos(f.y*357.+sin(f.y*99.)*4.),6.);
   float r=abs(f.x);
   float core=1.-smoothstep(.013,.052+fwidth(r)*.52,r);
   vec3 c=vec3(5.2,5.7,5.7)*core*mix(b,1.,smoothstep(.0,.45,state.y))+vec3(.068,.92,.717)*exp(-r*7.54);
   gl_FragColor=vec4(c*k,0.);
 }`})))
 mesh.frustumCulled=false;mesh.renderOrder=7
 return (a,b,head,power)=>{
  mesh.visible=power>.003&&head>0
  uniforms.start.value.set(...a);uniforms.end.value.set(...b);uniforms.state.value.set(head,power,width)
 }
}
// A lens of light at the tip, not camera flare.
export function glint({add},size=1,warm=false){
 const mesh=add(new T.Mesh(new T.PlaneGeometry(size,size),new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.AdditiveBlending,
 uniforms:{power:{value:1},tint:{value:new T.Color(warm?'#ff8b16':'#50ffdb')}},
 vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform vec3 tint;uniform float power;
 void main(){float r=length(v);float star=exp(-abs(v.x*v.y)*104.)*exp(-r*5.);
 gl_FragColor=vec4((tint*exp(-r*4.5)+vec3(1.,.94,.76)*star*1.3)*power*(1.-smoothstep(.62,1.,r)),0.);}`})))
 mesh.renderOrder=8
 return (p,power)=>{mesh.visible=power>.001;mesh.position.set(...p);mesh.material.uniforms.power.value=power}
}
