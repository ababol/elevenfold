import * as T from 'three'
// Lift the king from his wing feathers. A falling streak and its surface
// share the same vertical coordinate. charge.x = height, charge.y = draw.
export function aureate({stage,rnd,add},root){
 const pulse={value:new T.Vector3()},pin={value:new T.Vector3()}
 pulse.value.pin=pin.value
 root.traverse(o=>{
  if(!o.isMesh)return
  let n=o
  while(n.parent!==root&&!/^(neck|jaw|clasp|cape[012])$/.test(n.name))n=n.parent
  const m=o.material=o.material.clone(),hair=/ivory|quicksilver|blue curls/.test(m.name)
  const head=['neck','jaw'].includes(n.name)
  const iris=m.name==='iris'
  const face=/iris|orbit|lip|enamel|glow/.test(m.name)
  const skin=/skin|nails/.test(m.name)
  const plume=n.name.startsWith('cape')
  const clasp=n.name==='clasp'
  m.customProgramCacheKey=()=>['kingRain',iris,hair,face,skin,plume,clasp,head].join('-')
  m.onBeforeCompile=s=>{
   s.uniforms.pin=pin;s.uniforms.hours=pulse;s.uniforms.clock=stage.uT
   s.vertexShader='varying vec3 place;uniform float clock;\n'+s.vertexShader.replace('#include <project_vertex>',`
    ${hair?`float wind=smoothstep(.22,.79,max(-position.z,-position.y));
    transformed.x+=wind*(.11+.073*sin(clock*4.1+position.y*6.+position.z*2.));
    transformed.y+=wind*.041*sin(clock*3.1+position.x*5.);`:''}
    #include <project_vertex>
    place=(modelMatrix*vec4(transformed,1.)).xyz;`)
   s.fragmentShader=`varying vec3 place;uniform vec3 hours,pin;uniform float clock;
    float rainH(vec2 v){vec3 a=fract(v.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float rainN(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(rainH(i),rainH(i+vec2(1,0)),u.x),mix(rainH(i+vec2(0,1)),rainH(i+1.),u.x),u.y);
    }
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
     if(hours.z>0.){
     float front=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
     float key=max(0.,dot(normal,normalize(vec3(-.84,.93,.43))));
     float spec=pow(max(0.,dot(normal,normalize(vec3(-.48,.61,.87)))),12.);
     float edge=pow(1.-front,3.);
     float lum=dot(outgoingLight,vec3(.31,.56,.13));
     float l=lum/(.33+lum);
     vec3 bronze=vec3(.039,.008,.006);
     vec3 amber=vec3(.91,.194,.009);
     vec3 gold=vec3(1.76,.752,.071);
     vec3 white=vec3(3.21,2.38,1.14);
     // Reflected strips of bright morning and a dark bank across the metal.
     vec3 r=reflect(-normalize(vViewPosition),normal);
     float sky=smoothstep(.15,.55,r.y);
     float band=exp(-abs(r.y-.13-.13*r.x)*22.);
     float shine=pow(max(0.,dot(r,normalize(vec3(-.69,.75,.22)))),10.);
     float light=.48*key+.52*l;
     vec3 c=bronze+amber*(.025+.32*l+light*.23)+gold*(sky*.51+light*light*light*.71)
            +white*(.42*band+.92*shine+.27*edge);
     float d=distance((place.xy-pin.xy)*vec2(1.13,.97),vec2(0.));
     float core=exp(-1.45*d*d)*(.92+.41*hours.y);
     ${skin?`c=bronze+amber*(.028+.31*front*front+.21*l)+gold*(.75*key*key*key+.135*front*front+.19*sky)+white*(.71*spec+.18*edge+.08*band);`:''}
     ${head&&skin?`c=mix(c,outgoingLight*vec3(1.16,.83,.5),.44);`:''}
     ${hair?`c=bronze+vec3(.78,.32,.052)*(.09+.65*l)+vec3(1.87,1.32,.56)*(.63*key*key+.46*edge+spec+.28*sky);`:''}
     ${face||clasp?'c=outgoingLight;':''}
     ${iris?'c=vec3(.32,2.4,4.7);':''}
     ${!plume&&!head&&!skin&&!clasp?'c=mix(c,bronze,.93*(1.-smoothstep(.27,.57,d)))+white*core*(.14+front*1.25)*smoothstep(.27,.61,d);':''}
     ${clasp&&!face?'c=bronze+.28*amber*light+gold*(light*light+.38*spec);':''}
     float outer=${plume?'smoothstep(6.6,13.8,place.x)':'0.'};
     float hem=1.-smoothstep(-1.27,1.75,place.y-hours.x);
     // A moving torn edge, independent of the trajectories of falling beads.
     vec2 q=vec2(place.x+.18*place.z,place.y+.41*clock);
     float f=rainN(q*vec2(2.6,1.7))*.42+rainN(q*vec2(8.5,5.7))*.32+rainN(q*vec2(23.,17.))*.26;
     float cut=max(outer*.91,hem)+f-.99;
     if(cut>0.||place.y>hours.z*14.-3.+(f-.5)*3.2)discard;
     c+=mix(gold,white,.29)*smoothstep(-.103,0.,cut);
     outgoingLight=c;
     }else{
     ${head&&skin?'outgoingLight+=vec3(.34,.202,.095)*max(0.,dot(normal,normalize(vec3(-.62,.28,1.))));':''}
     ${iris?'outgoingLight+=vec3(.035,.61,1.9);':''}
     }
     #include <opaque_fragment>`)
  }
 })
 // Fine tumbling drops with a rounded bright head and a tapered tail.
 const r=rnd(607),v=[],a=[],ix=[]
 for(let i=0;i<4400;i++){
  const cape=i>1550
  const x=cape?6+r()*7:1+r()*6.7,z=r()*5-3,y=r()*12
  const width=.008+.032*r()**3,len=.065+1.12*r()**4
  for(const [u,t] of [[-1,0],[1,0],[1,1],[-1,1]]){
    v.push(x,y,z);a.push(u,t,width,len)
  }
  ix.push(...[0,1,2,2,3,0].map(j=>i*4+j))
 }
 const g=new T.BufferGeometry()
 g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('bead',new T.Float32BufferAttribute(a,4))
 const rain=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{hours:pulse,t:stage.uT},
 vertexShader:`uniform float t;uniform vec3 hours;attribute vec4 bead;varying float a;varying vec2 v;
 void main(){
   vec3 p=position;
   float h=mod(p.y-t*(2.08+bead.w*3.47+bead.z*42.)+120.,12.);
   float wind=sin(p.x+p.z+t*.7);
   p.y=h+bead.y*bead.w;
   p.x+=.22*wind+.093*bead.w*bead.y+bead.x*bead.z*(1.-.77*bead.y);
   float outer=smoothstep(6.4,10.4,p.x);
   float ceiling=mix(hours.x+1.6,9.34,outer)+wind*.8;
   float floorY=mix(.08,1.5+max(0.,p.x-9.)*1.63,outer);
   a=hours.z*(1.-smoothstep(ceiling-.9,ceiling+1.35,h))*smoothstep(floorY,floorY+1.75,h);
   v=bead.xy;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying float a;varying vec2 v;void main(){
   float k=(1.-smoothstep(.08,1.,abs(v.x)))*smoothstep(0.,.11,v.y)*pow(1.-v.y,2.);
   gl_FragColor=vec4(4.1,2.15,.42,a*k*1.38);
 }`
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
