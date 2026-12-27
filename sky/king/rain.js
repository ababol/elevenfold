import * as T from 'three'
// Lift the king from his wing feathers. A falling streak and its surface
// share the same vertical coordinate. charge.x = height, charge.y = draw.
export function aureate({stage,rnd,add},root){
 const pulse={value:new T.Vector3()}
 root.traverse(o=>{
  if(!o.isMesh)return
  let n=o
  while(n.parent!==root&&!/^(neck|jaw|clasp|cape[012])$/.test(n.name))n=n.parent
  const m=o.material=o.material.clone(),hair=/ivory|quicksilver|blue curls/.test(m.name)
  const head=['neck','jaw'].includes(n.name)
  const face=/iris|orbit|lip|enamel|glow/.test(m.name)
  const skin=/skin|nails/.test(m.name)
  const plume=n.name.startsWith('cape')
  const clasp=n.name==='clasp'
  m.customProgramCacheKey=()=>['kingRain',hair,face,skin,plume,clasp,head].join('-')
  m.onBeforeCompile=s=>{
   s.uniforms.hours=pulse;s.uniforms.clock=stage.uT
   s.vertexShader='varying vec3 place;uniform float clock;\n'+s.vertexShader.replace('#include <project_vertex>',`
    ${hair?`float wind=smoothstep(.22,.79,max(-position.z,-position.y));
    transformed.x+=wind*(.11+.073*sin(clock*4.1+position.y*6.+position.z*2.));
    transformed.y+=wind*.041*sin(clock*3.1+position.x*5.);`:''}
    #include <project_vertex>
    place=(modelMatrix*vec4(transformed,1.)).xyz;`)
   s.fragmentShader='varying vec3 place;uniform vec3 hours;uniform float clock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     if(hours.z>0.){
     float col=place.x*24.+place.z*1.2+.67*sin(place.y*2.7+clock*2.+place.x*3.);
     float a=fract(sin(floor(col)*31.722)*2104.329);
     float drop=fract(.21*place.y+clock*(.32+.25*a)+a);
     float shine=smoothstep(.57,.98,drop)*smoothstep(.42,.49,.5-abs(fract(col)-.5));
     float melt=1.-smoothstep(-2.,3.,place.y-hours.x);
     float outer=${plume?'smoothstep(6.1,12.6,place.x)':'0.'};
     if(melt+.18*outer>.41+.29*a+.32*drop||place.y>hours.z*14.-3.+(a-.5)*1.61+drop)discard;
     float front=abs(dot(normal,normalize(vViewPosition)));
     float luma=clamp(dot(outgoingLight,vec3(.31,.56,.13)),0.,1.);
     float d=distance(place.xy,vec2(3.43,6.53));
     float core=exp(-d*d*.74);
     vec3 amber=vec3(1.,.349,.024),honey=vec3(1.87,1.02,.24);
     float sun=clamp(dot(normal,normalize(vec3(-.64,.8,.39))),0.,1.);
     float edge=pow(1.-front,2.);
     float value=.029+.085*front+.71*sun*sun+.52*luma+.295*edge+.09*outer;
     vec3 c=vec3(.046,.016,.026)+amber*(.037+value*.28)+honey*value*value*1.17;
     c+=vec3(4.5,3.54,2.22)*core*core*(.05+.74*front)+vec3(2.,1.4,.51)*pow(edge,3.);
     ${skin?'c=amber*(.13+.42*front)+vec3(1.82,1.13,.37)*(.63*sun+.18*front+.14*luma);':''}
     ${head?'c=mix(c,outgoingLight*vec3(1.75,1.34,.59),.48);':''}
     ${hair?'c+=vec3(.81,.72,.56)*(.18+.86*sun);':''}
     ${face||clasp?'c=outgoingLight;':''}
     ${plume?'float mist=fract(sin(floor(col)*87.211+floor(place.y*2.2+clock*4.32)*77.37)*1917.4); if(outer*.85>.39*a+.23*drop+.49*mist) discard; c+=vec3(1.7,.87,.13)*outer*(.22+drop*drop+.81*mist);':''}
     outgoingLight=c+amber*(1.37*shine+melt*(.38+2.18*shine+drop*drop)+outer*(.069+3.45*shine));
     }
     #include <opaque_fragment>`)
  }
 })
 const r=rnd(607),v=[],a=[],ix=[]
 for(let i=0;i<1430;i++){
  const x=1+r()*11.82,z=r()*5-3,y=r()*11,w=.004+.017*r()**4,len=.071+1.19*r()**6
  for(const [u,t] of [[-1,0],[1,0],[1,1],[-1,1]]){
    v.push(x+w*u,y,z);a.push(t,len)
  }
  ix.push(...[0,1,2,2,3,0].map(j=>i*4+j))
 }
 const g=new T.BufferGeometry()
 g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(a,2))
 const rain=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{hours:pulse,t:stage.uT},
 vertexShader:`uniform float t;uniform vec3 hours;varying float a;void main(){
 vec3 p=position;p.y=mod(p.y-t*(1.9+uv.y*3.)+99.+hours.x*.6,11.)+uv.x*uv.y;
 p.x+=.22*sin(t+p.z)-.081*p.y;
 a=hours.z*(1.-uv.x)*(1.-smoothstep(hours.x+1.,hours.x+6.,p.y))*smoothstep(0.,.48,p.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying float a;void main(){gl_FragColor=vec4(3.,1.24,.146,a);}`
 })))
 rain.frustumCulled=false;rain.renderOrder=1
 return pulse.value
}
// Spectral limb, with gold tips and a single strand running to the drawing hand
export function greatBow({add}){
 const geom=new T.PlaneGeometry(1,1,1,84),pos=geom.attributes.position
 const limb=add(new T.Mesh(geom,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{lit:{value:0}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float lit;varying vec2 v;void main(){
 float x=v.x*2.-1.;vec3 c=.54+.5*cos(vec3(.4,2.4,4.4)+x*3.65);
 float k=smoothstep(.68,.77,abs(x));
 c=mix(c*(1.3+lit),vec3(1.7,.67,.092),k);
 gl_FragColor=vec4(c+vec3(.54,.44,.28)*pow(abs(x),5.),(1.-smoothstep(.92,1.,abs(x)))*.94);}`
 })))
 limb.renderOrder=3;limb.frustumCulled=false
 const strings=[-1,1].map(()=>add(new T.Mesh(new T.CylinderGeometry(.013,.013,1,6),new T.MeshBasicMaterial({color:new T.Color(1.08,.61,.164)}))))
 return (p,q,power,form=1)=>{
  limb.visible=!!p&&form>.18
  for(const s of strings)s.visible=limb.visible
  if(!limb.visible)return
  limb.material.uniforms.lit.value=power
  for(let i=0;i<85;i++){
   const k=1-i/42
   const x=p[0]+(2.1*k*k-.54*k)*form,y=p[1]+3.86*k*form,z=p[2]-.87*k*k
   for(let j=0;j<2;j++)pos.setXYZ(i*2+j,x+(j-.5)*(.74-.647*k*k)*form,y,z)
   if(i===0||i===84){
    const s=strings[i/84],d=new T.Vector3(x,y,z),e=new T.Vector3(...q);e.z-=.62
    s.position.copy(e).lerp(d,.5);s.scale.y=d.distanceTo(e)
    s.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.sub(e).normalize())
   }
  }
  pos.needsUpdate=true
 }
}
