import {V,ease,bolt} from './bolt.js'
// Transform around the two breast pins. Both sets of feathers coexist during
// the upswing. Roll closes the primaries against the king's back.
export function flight(c,king){
 const {scene,T,add,rnd}=c
 const get=n=>scene.getObjectByName(n),e=get('breast').parent
 e.updateMatrixWorld(true)
 get('raptor').attach(get('bill'))
 const phase={value:0},glide={value:0}
 e.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material=o.material.clone()
  m.customProgramCacheKey=()=>'flight'
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{dissolve:phase,banking:glide})
   s.vertexShader='varying vec3 plume;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nplume=position;')
   s.fragmentShader=`varying vec3 plume;uniform float dissolve,banking;
    float quillHash(vec2 p){
      vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
    }
    float quillNoise(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(quillHash(i),quillHash(i+vec2(1,0)),u.x),mix(quillHash(i+vec2(0,1)),quillHash(i+1.),u.x),u.y);
    }
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
    float outer=smoothstep(3.,11.,abs(plume.x));
    float edgeLight=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
    outgoingLight+=outer*(vec3(.21,.36,.48)*(.2+edgeLight)+vec3(1.,.51,.21)*smoothstep(.72,1.,outer)*(.4+edgeLight)*banking);
    if(dissolve>0.){
      vec2 q=plume.xy+vec2(.48,-.39)*plume.z;
      float grain=.32*quillNoise(q*2.7)+.4*quillNoise(q*vec2(10.3,8.2))+.28*quillNoise(q*vec2(26.,18.));
      float fade=dissolve*1.41+.38*outer+.69*(grain-.5)-.763;
      if(fade>0.)discard;
      outgoingLight+=vec3(3.21,1.71,.29)*smoothstep(-.156,0.,fade);
    }
    #include <opaque_fragment>`)
  }
 })
 const staff=bolt(c,95,.076,4),point=bolt(c,302,.088,3)
 const group=king.root,kn=king.get
 const beam=add(new T.PointLight(0x9acfff,0,9))
 const scatter=shower(c,e,group)
 // Extra contact shade under the bird in addition to the directional shadow.
 const shade=add(new T.Mesh(new T.PlaneGeometry(19,3.54),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{amount:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform float amount;void main(){gl_FragColor=vec4(.023,.026,.067,amount*(1.-smoothstep(.18,1.,abs(p.x)))*(1.-smoothstep(.43,1.,abs(p.y))));}'
 })))
 shade.rotation.x=-Math.PI/2
 return t=>{
  const f=(a,b)=>ease(t,a,b),crouch=f(.22,.72)-f(.72,1.09),leap=f(.7,1.63)
  const open=f(1.05,2.18),change=f(1.3,1.99),sweep=f(2.05,3.81),bank=f(3.43,4.52),burst=f(4.05,4.99)
  e.visible=t>1.05&&t<5
  e.position.set(4.8-1.42*leap-4.45*sweep+3.03*bank,4.28+3.19*leap-2.65*sweep+2.32*bank,-1.34+.84*sweep-1.37*bank)
  e.rotation.set(-.04,-.101+.26*bank,-.127+.026*sweep+.41*bank)
  e.scale.setScalar(.41+.59*open)
  phase.value=burst;glide.value=.66+.29*Math.sin(t*3)
  const wingBeat=f(1.1,2.1)-f(2.11,2.87)+f(2.73,3.4)-f(3.54,4.29)
  for(const s of [-1,1]){
   const wing=get('wing'+s)
   wing.rotation.set(.16-.24*wingBeat,s*1.31*(1-open),s*(-.17+.57*wingBeat))
   wing.scale.set(.01+open*(s<0?1.19:1.034),.14+.86*open,1)
   get('foot'+s).scale.setScalar(.02+.98*change)
  }
  get('raptor').rotation.set(.08,-.49+.12*bank,-.053)
  get('bill').scale.set(1,1,.01+.99*f(1.52,1.89))
  get('breast').scale.setScalar(.01+.99*change)
  get('raptor').scale.setScalar(.01+.99*f(1.38,1.88))
  shade.position.set(e.position.x+1.6,.019,-.2);shade.material.uniforms.amount.value=open*(1-burst)*(.21+.63*(sweep-bank))
  if(t<4.03){
   group.visible=change<1
   group.position.set(4.8-1.42*leap,.21+3.15*leap-.42*crouch+1.67*change,-1.05)
   group.rotation.y=-.51+.32*open
   group.scale.setScalar(1.32-.28*open)
   king.body.rotation.y=0;king.body.rotation.z=.092+.19*crouch-.14*leap
   kn('neck').rotation.set(.17+.16*crouch,-.27,.022)
   kn('jaw').rotation.x=-.19-.24*change
   kn('neck').scale.setScalar((1-.99*f(1.58,1.85))/(1-.81*change))
   kn('shoulder1').rotation.set(.05,.56-.61*open,-.56+1.23*open)
   kn('elbow1').rotation.set(.52,-.35,-.32)
   kn('shoulder-1').rotation.z=.22-.99*open
   for(let s of [-1,1]){
    kn('shoulder'+s).scale.setScalar(1-change*.99)
    kn('stride'+s).scale.setScalar((1-f(1.32,1.79)*.99)*(1-.235*crouch))
   }
   for(let i=0;i<3;i++){
    const cape=kn('cape'+i)
    cape.rotation.set(0,i===2?2.54*open:0,.07+i*.04+open*.47)
    cape.scale.set((1+open*.45)*(1-change*.94),1-change*.94,1)
   }
   king.body.scale.setScalar(1-.97*f(1.44,1.93))
  }
  const talon=e.localToWorld(V([0,-2.84,1.53])),hand=king.grip(-1)
  const center=V(hand).lerp(talon,change),angle=1.07-1.05*f(1.19,1.97)+e.rotation.z
  const a=V([Math.cos(angle),Math.sin(angle),.05])
  const p=center.clone().addScaledVector(a,-4.43).toArray(),q=center.clone().addScaledVector(a,3.14).toArray()
  p[1]=Math.max(.06,p[1]);q[1]-=2.42*Math.sin(change*Math.PI)
  staff(p,center.toArray(),1-burst,burst);point(center.toArray(),q,1-burst,burst)
  beam.position.copy(center);beam.position.z+=.61;beam.intensity=(1-burst)*(4+23*open)
  scatter(t)
 }
}
// Surface samples travel between moving poses. Only the transfer interval
// uploads positions. Droplets follow a low arc before rising into the new body.
function shower({T,rnd,add},e,king){
 const r=rnd(918),N=6700
 function samples(root){
  const pool=[]
  root.traverse(o=>{if(o.isMesh){
   const a=o.geometry.attributes.position
   for(let j=0;j<a.count;j+=4)pool.push([o,new T.Vector3().fromBufferAttribute(a,j)])
  }})
  return Array.from({length:N},()=>pool[Math.floor(r()*pool.length)])
 }
 const from=samples(e),to=samples(king),d=Array.from({length:N},()=>[r(),r(),r(),r()])
 const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(N*6),3),b=new T.BufferAttribute(new Float32Array(N*8),4)
 g.setAttribute('position',p);g.setAttribute('color',b)
 const o=add(new T.LineSegments(g,new T.LineBasicMaterial({transparent:true,blending:T.AdditiveBlending,vertexColors:true,depthWrite:false})))
 o.frustumCulled=false;o.renderOrder=4
 const a=new T.Vector3(),z=new T.Vector3()
 return t=>{
  o.visible=t>4.06&&t<6.45
  if(!o.visible)return
  e.updateMatrixWorld(true);king.updateMatrixWorld(true)
  for(let i=0;i<N;i++){
   let [u,v,w,h]=d[i],q=ease(t,4.16+.5*u,5.56+.86*v)
   a.copy(from[i][1]).applyMatrix4(from[i][0].matrixWorld)
   z.copy(to[i][1]).applyMatrix4(to[i][0].matrixWorld)
   let k=Math.sin(q*Math.PI)
   a.lerp(z,q);a.y=Math.max(.08,a.y-k*(1+w*4.68));a.x+=k*(h-.43)*8
   p.setXYZ(i*2,a.x,a.y,a.z);p.setXYZ(i*2+1,a.x+.015,a.y+.07+.47*k*w,a.z)
   b.setXYZW(i*2,3.2,1.42,.21,Math.min(1,k*6));b.setXYZW(i*2+1,2,.81,.11,0)
  }
  p.needsUpdate=b.needsUpdate=true
 }
}
