import {clouds} from './cloud.js'
import {V,ease,bolt,burst,flash} from './bolt.js'
export const at=(m,x,y=0,z=0,s=1,ry=0)=>({m:'own/king-'+m,at:[x,y,z],s,ry})
export const path=(n=3)=>Array.from({length:2*n+1},(_,i)=>at('road',(i-n)*8))
export const rain=[{kind:'still',area:[-62,1.58,115,19],y:-.226,rough:.143,wave:1.04,tint:'#dae0e5',deep:'#243744',mirror:.48,glint:.08}]
export const sella=(x,y=0,z=.48,aim=[1,-1])=>({name:'sella',at:[x,y,z],do:{aim,drawn:.21,yaw:1.49,wind:1.27}})
export const lamp=(x,y,z,power,color='#ff9f45',reach=6)=>({at:[x,y,z],color,power,reach})
export function contact({add,T},x,z,r){
 const o=add(new T.Mesh(new T.PlaneGeometry(2*r,r),new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.008,.003,.021,.78*pow(max(0.,1.-dot(v,v)),2.));}'})))
 o.position.set(x,.012,z);o.rotation.x=-Math.PI/2;return o
}
export const play={
 camera:{pos:[0,3.46,16.7],look:[0,2.38,0],fov:33},shadow:13,still:3.17,
 items:[...path(),at('garden',-5,0,-1.92),at('garden',6.9,0,-1.91),at('garden',.36,0,-1.87,.71),at('wall',-8),at('mast',.85,0,-.17,1.035),
  
  at('ram',2.41,0,.37,.89,-.156),at('ram',6.01,0,-.21,1.17,-.233)],
 people:[sella(-3.23,0,.28),{name:'archer-mei',at:[-7.03,3.236,.32],do:{aim:[1,.28],drawn:.88}},{name:'knight-tobin',at:[-5.31,0,.22],do:{yaw:1.44}}],
 canals:rain,arrows:[{at:[0,3,0],dir:[1,1,-.1],color:'#ff3714',s:1.69,trail:0}],
 lamps:[lamp(-6.31,1.38,2.3,9),lamp(-7.48,1.94,1.97,3),lamp(-3.91,1.46,1.01,2.6)],
 async extra(c){
  const {stage,scene}=c
  const sky=await clouds(c,'play'),strike=bolt(c,132,.072,4),p=[.79,4.92,-.041],start=[-3.23,.9,.28]
  const spark=burst(c,p,22),key=flash(c,[1.41,4.84,1.88])
  const rams=scene.children.filter(g=>g.getObjectByName('ram')).map((g,i)=>({
    g,smoke:echo(c,i),step:trot(g),x:g.position.x,r:contact(c,g.position.x,g.position.z,1.43),shock:bolt(c,57+i,.052,1),pop:burst(c,[g.position.x-.64,1.36+i*.31,.91],253+i)
  }))
  const pools=rams.map(()=>c.add(new c.T.PointLight(0x87ceff,0,4)))
  const glint={value:0}
  for(const {g} of rams)g.traverse(o=>{
    if(!o.isMesh||!/burnished copper|flared bronze/.test(o.material.name))return
    const m=o.material=o.material.clone()
    m.customProgramCacheKey=()=>'bellLip'
    m.onBeforeCompile=s=>{
      s.uniforms.bell=glint
      s.fragmentShader='uniform float bell;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
        outgoingLight+=vec3(.39,1.61,3.8)*rim*bell;
        #include <opaque_fragment>`)
    }
  })
  const arrow=stage.shafts[0],bow=stage.actors[0].st
  contact(c,-3.23,.28,.677);contact(c,-5.31,.22,.76);contact(c,.85,-.17,.92)
  stage.tick=t=>{
    const f=(a,b)=>ease(t,a,b),shot=f(1.3,1.72),hit=f(2.94,3.03),power=hit*(1-f(3.12,3.62)),charge=f(1.65,2.97)*(1-f(3.17,4.41))
    sky.set(5-4.2*f(1.77,3.09),6.02,2.44,charge*.67+power*.65)
    glint.value=power
    key.intensity=power*183+charge*6
    bow.drawn=.16+.84*f(.3,1.2)-.84*f(1.27,1.33)
    arrow.visible=t>1.3
    arrow.position.copy(V(start).lerp(V(p),shot)).addScaledVector(V([1,1,-.1]).normalize(),.13-1.77*shot)
    arrow.userData.trail(1.27*shot*(1-f(1.73,2.13)))
    spark(.25+.14*Math.sin(6*t)+.62*hit,.87*(f(1.65,1.78)-f(3.14,3.71)))
    strike([2.62,8.74,-.45],p,power,f(3.12,3.43))
    rams.forEach(({g,x,r,shock,pop,step,smoke},i)=>{
      const s=t-i*.044,j=ease(s,3.029,3.39),k=j-ease(s,3.39,3.77)
      const roll=ease(s,3.083,3.88),bounce=ease(s,3.77,3.87)-ease(s,3.87,4.07)
      const angle=-roll*(3.28+.07*i)-k*.061+.218*bounce
      const size=g.scale.x
      step(t*10+i,1-hit)
      g.rotation.order='YXZ';g.rotation.z=angle
      r.position.x=x+4.74*(1-ease(t,-.6,3.38))+(.52+i*.14)*ease(s,3.03,4)
      g.position.x=r.position.x+size*Math.sin(angle)
      g.position.y=(.04+.04*Math.cos(20*t+i))*(1-hit)+k*(1.72-i*.51)+(.988*(1-Math.cos(angle))-.099*roll+.13*bounce)*size
      r.scale.setScalar(1-k*.53)
      const end=g.localToWorld(V([-.61,1.336,.749])).toArray()
      smoke(s,end)
      pop.mesh.position.set(...end);pools[i].position.set(end[0]+.31,end[1]+.62,end[2]-.65);pools[i].intensity=power*1.41;shock(p,end,ease(s,2.98,3.08)*(1-ease(s,3.14,3.67)),ease(s,3.16,3.54))
      pop(.14+j*.72,ease(s,3.02,3.13)*(1-ease(s,3.2,3.64)))
    })
  }
 }
}

// Bend just the shins, in diagonal pairs. The shadow sees the same stride.
function trot(group){
 const legs=[]
 group.traverse(o=>{
  if(!o.isMesh)return
  const p=(o.geometry=o.geometry.clone()).attributes.position
  const src=p.clone(),feet=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(y<.575)feet.push([i,Math.sign(x*z),1-ease(y,.13,.575)])
  }
  legs.push({p,src,feet})
 })
 return (phase,weight)=>{
  for(let {p,src,feet} of legs){
   for(let [i,d,k] of feet){
    p.setX(i,src.getX(i)+Math.sin(phase)*.137*d*weight*k)
    p.setY(i,src.getY(i)+Math.max(0,-d*Math.cos(phase))*.157*weight*k)
   }
   p.needsUpdate=true
  }
 }
}

// Soot and a diminishing pair of sound waves, anchored to the upturned bell.
function echo({add,T},index){
 const o=add(new T.Mesh(new T.PlaneGeometry(3,5),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{age:{value:0},offset:{value:index}},
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float age,offset;
  void main(){
   float a=age+.18*offset;
   float t=fract(age*2.05);
   float d=length(p);
   float ring=(1.-smoothstep(.012,.037,abs(d-.34-.77*t)))*smoothstep(.21,.59,abs(p.x)/d)*(1.-t)*(1.-smoothstep(.35,1.54,age));
   float x=p.x-.19*p.y-.092*sin(8.*p.y-a*5.)-.09*sin(4.*p.y-7.*a);
   float r=0.;
   for(int i=0;i<8;i++){
    float q=fract(a*.73+float(i)/8.);
    float k=distance(vec2(x,p.y),vec2(.07*cos(float(i)*27.),q*2.48))/(.192+.292*q);
    r+=pow(max(0.,1.-k*k),2.)*(1.-q);
   }
   vec3 c=mix(vec3(.032,.024,.044),vec3(.416,.384,.341),.5+.5*sin(p.y*14.-a*7.));
   gl_FragColor=vec4(mix(c,vec3(2.,1.32,.37),ring),smoothstep(0.,.07,age)*min(1.,1.29*ring+.795*r*smoothstep(-.05,.17,p.y)*smoothstep(0.,.44,age)));}`
 })))
 o.renderOrder=7
 return (t,p)=>{o.visible=t>3.74;o.position.set(...p);o.position.z+=.46;o.material.uniforms.age.value=t-3.74}
}
