// Lay out banks in metres on the road plane. Return one movable inner light.
export async function clouds({T,stage,add},kind){
 const entry=kind==='arrive', giant=kind==='wrath', play=kind==='play'
 // One vein field across the marble, layered below the shared stone relief.
 stage.scene.traverse(o=>{
  const m=o.material
  if(!m || m.name!=='wet marble'||m.userData.vein)return
  m.userData.vein=true;m.customProgramCacheKey=()=>'kingMarble'
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 slab;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n slab=(modelMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader='varying vec3 slab;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=slab.xz;
    float v=sin(p.x*3.4+p.y*5.+sin(6.*p.x+sin(11.*p.y))+.23*sin(17.*p.y+3.*p.x)+.05*sin(82.*p.x+17.*p.y));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.31,.23),.58*(1.-smoothstep(.0,.075+fwidth(v),abs(v)))/(1.+4.*fwidth(v)));
   `)
  }
 })
 const maps=await Promise.all([0,1,2].map(i=>new T.TextureLoader().loadAsync('pitches/king/bank'+i+'.png')))
 const pulse=new T.Vector4(0,0,3,0), eye=stage.cam.position, depth=entry?10:eye.z
 let id=0
 function card(x,y,w,h,shade=0,fog=0,mode=0,tex=id%3){
  let dist=11-id++*.22
  const mesh=add(new T.Mesh(new T.PlaneGeometry(w*dist,h*dist),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{bank:{value:maps[tex]},t:stage.uT,lamp:{value:pulse},shade:{value:shade},air:{value:fog},mode:{value:mode},rect:{value:new T.Vector4(x,y,w,h)}},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform sampler2D bank;uniform vec4 rect,lamp;uniform float shade,air,t,mode;
   float sat(float a){return clamp(a,0.,1.);}
   void main(){
    vec2 p=rect.xy+(v-.5)*rect.zw;
    vec2 u=v+vec2(.002*sin(p.y*2.+t*.42)+.003*t,.0013*sin(p.x*3.+t*.53));
    vec4 k=texture2D(bank,u);
    float a=k.a*smoothstep(0.,.061,min(min(v.x,v.y),min(1.-v.x,1.-v.y)));
    float f=smoothstep(.105,1.12,k.r*.84+k.g*.28+.18*(v.y-.5)-.055*k.b);
    vec3 c=mix(vec3(.041,.098,.192),vec3(.31,.34,.46),smoothstep(.0,.52,f));
    c=mix(c,vec3(1.,.427,.273),smoothstep(.29,.685,f));
    c=mix(c,vec3(1.26,.83,.615),smoothstep(.59,1.0,f));
    c+=vec3(.82,.84,.83)*smoothstep(.791,1.,f)*(1.-k.b);
    c=mix(c,vec3(.026,.072,.118)+c*.16,shade);
    c=mix(c,vec3(.57,.839,.78),air);
    float r=distance(p,lamp.xy)/lamp.z;
    c+=lamp.w*vec3(.32,1.15,2.1)*exp(-r*r*2.)*(.25+1.4*k.g)*(1.2-.93*k.b);
    if(mode>0.){
      float q=v.x-.26*v.y;
      float b=smoothstep(.0,.21,q)*(1.-smoothstep(.43,.74,q));
      float rip=texture2D(bank,vec2(q,.45+t*.006)).r;
      c=vec3(1.,.78,.41)*(.55+.55*rip);
      a=b*pow(sin(v.y*3.14159),.7)*(.34+.22*sin(29.*q)+.09*sin(150.*q)+.12*sin(370.*q))*shade;
    }
    gl_FragColor=vec4(c,a);
   }`
  })))
  mesh.renderOrder=-100+id
  mesh.position.set(...entry?[eye.x+dist*depth,eye.y+dist*(y-eye.y),eye.z+x*dist]:[eye.x+dist*(x-eye.x),eye.y+dist*(y-eye.y),eye.z-dist*depth])
  if(entry)mesh.rotation.y=-Math.PI/2;return mesh
 }
 if(giant){
  card(0,0,42,19,.17,.27)
  card(-14,4,19,21,.065,.09)
  card(13,3,18,19,.15,.13)
  card(4,-2,23,11,.42,.16)
  card(.3,7.36,26,19,.874)
  card(11,7,9,17,.46,0,1)
  return pulse
 }
 if(entry){
   card(-5,1.2,16,12,.11,.44)
   card(7,1,16,10,.05,.57)
   card(-10,3.8,14,16,.061,.14)
   card(11,3,14,19,0,.17)
   card(-3,-.93,14,6,0,.39)
   card(2,-1,12,6,0,.28)
   card(-7,1,9,10,.18)
   card(9,.12,14,8,.04,.32)
   card(-3,4,9,12,.11,0,1)
   return pulse
 }
 card(-4,.2,16,12,kind==='boss'?.54:.12,kind==='boss'?.16:.43)
 card(7,1,16,14,0,.57)
 card(-9,3,14,16,0,.21)
 card(9,4,12,17,0,.19)
 card(-3,-.8,14,6,0,.39)
 card(2,-.6,12,6,0,.28)
 card(-7,1,9,10,.15)
 card(7,.12,14,8,.04,.32)
 card(-2,4,6,10,.32,0,1)
 if(play||giant)card(4,8.17,22,12,.94)
 if(kind==='boss'){
   for(let [x,y,z,w] of [[.28,.31,-.23,2.38],[4.29,.37,.21,3.54],[5.98,.68,-.63,2.23]]){
    const puff=card(x,y,w,1.12,.18,.21,0,x>3?0:1)
    puff.position.set(x,y,z);puff.scale.setScalar(1/(11-(id-1)*.22))
   }
 }
 return pulse
}
