import * as T from 'three'
// Perspective coordinates on the storm wall. Set pulse.xy to move the inner light, z to change power.
export async function storm({stage},wide=false){
 const m=stage.sky.material
 const banks=await Promise.all([0,1,2].map(i=>new T.TextureLoader().loadAsync(new URL('bank'+i+'.png',import.meta.url).href)))
 banks.forEach((value,i)=>m.uniforms['B'+i]={value})
 const pulse=new T.Vector3(-.34,.14,.4)
 Object.assign(m.uniforms,{pulse:{value:pulse},wide:{value:+wide}})
 m.fragmentShader=m.fragmentShader.split('void main()')[0]+`
 uniform sampler2D B0,B1,B2;
 uniform vec3 pulse;
 uniform float wide;
 vec2 p;
 float beam;
 void bank(inout vec3 c,sampler2D tex,vec4 rect,float light,float depth){
   vec2 v=(p-rect.xy)/rect.zw+.5;
   vec2 wind=vec2(t*.004,0.);
   v+=vec2(.004*sin(v.y*31.+t*.41),.003*cos(v.x*33.+t*.32))+wind*sign(rect.z)*depth;
   vec4 b=texture2D(tex,clamp(v,.0,1.));
   float sun=b.r*.81+b.g*.19;
   vec3 col=mix(vec3(.006,.021,.036),vec3(.11,.29,.26),sun);
   col+=vec3(.8,.59,.29)*sun*sun*light;
   col+=vec3(.032,.086,.093)*(1.-depth);
   float e=length(vec3((p-pulse.xy)*vec2(.83,1.2),.1*(b.b-.62)));
   col+=vec3(.26,1.,.79)*pulse.z*exp(-e*13.)*(.25+b.r*1.1+.44*b.g);
   c=mix(c,col,b.a);
 }
 void main(){
   vec3 q=normalize(d);
   p=wide>.5?q.zy/max(q.x,.01):q.xy/max(-q.z,.01);
   p/=1.+wide*.42;p.x-=wide*.182;
   float x=p.x,y=p.y;
   float vortex=fbm(vec2(x*4.+t*.015,(y-.35*x*x)*18.));
   beam=x+.44*y+.065+wide*(.115-.299*y);
   vec3 c=mix(vec3(.22,.39,.33),vec3(.033,.095,.105),smoothstep(-.19,.25,y+.22*vortex));
   c+=vec3(.26,.185,.092)*exp(-abs(beam)*4.);
   bank(c,B0,vec4(.04,.04,.86,.27),.55,.18);
   bank(c,B2,vec4(-.47,.12,.87,.39),1.,.45);
   bank(c,B1,vec4(.39,.14,-.96,.48),.82,.5);
   bank(c,B0,vec4(.66,.02,-.88,.39),.25,.78);
   bank(c,B1,vec4(-.58,.01,.77,.31),.42,.84);
   vec3 base=c;
   bank(c,B1,vec4(.03,-.218,-1.34,.258),.51,.27);
   bank(c,B2,vec4(-.44,-.215,.92,.289),.6,.33);
   bank(c,B0,vec4(.54,-.205,-.87,.31),.82,.3);
   c=mix(base,c,.54);
   float r=length(vec2((x+.242)*.397,y-.371));
   float u=r+.084*(vortex-.5);
   float eye=1.-smoothstep(.061,.092,u);
   float stripe=fbm(vec2(beam*43.+t*.04,y*.9));
   c=mix(c,vec3(.013,.041,.046)*(.44+vortex)+vec3(.49,.38,.18)*exp(-abs(u-.087)*60.),smoothstep(.19,.34,y+vortex*.057-.23*x*x));
   c+=vec3(.86,.619,.319)*eye*(1.68-.93*vortex);
   vec3 crown=c;
   bank(c,B2,vec4(-.543,.48,.67,-.39),.37,.64);
   bank(c,B0,vec4(.155,.536,-.94,-.65),.23,.71);
   c=mix(crown,c,.91);
   float rim=exp(-abs(u-.075)*73.)*smoothstep(.258,.34,y);
   c+=vec3(.62,.421,.173)*rim;
   c+=vec3(.41,.235,.085)*eye*stripe;
   c+=vec3(.32,.213,.086)*exp(-length(vec2(x+.242,y-.37))*8.);
   float shaft=(1.-smoothstep(.035,max(.043,.154-y*.18),abs(beam)))*(.17+.86*stripe);
   c+=vec3(.91,.67,.32)*shaft*smoothstep(-.24,.35,y)*(1.-smoothstep(.325,.406,y));
   gl_FragColor=vec4(c,1.);
 }`
 m.needsUpdate=true
 return {banks,pulse}
}
// The same banks cling to the moving skeleton. mix controls the continuous change of material.
export function tempest(ctx,{banks},judge){
 const power={value:0},phase={value:0},time=ctx.stage.uT
 const {node}=judge
 // Mix into the original lit surface, so that the plates can open in any order.
 const skin=m=>{
  m.customProgramCacheKey=()=> 'rain-skin'
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{power,phase,time,cloud:{value:banks[0]}})
   s.vertexShader='varying vec3 localPos;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPos=position;')
   s.fragmentShader='varying vec3 localPos; uniform float power,time,phase; uniform sampler2D cloud;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{
   vec3 p=localPos;
   vec2 q=vec2(p.x*.42+p.z*.21,p.y*.65)+.016*time;
   vec3 b=texture2D(cloud,.5+.28*sin(q*3.1)).rgb;
   vec3 N=normal;float r=pow(max(0.,1.-abs(dot(N,normalize(vViewPosition)))),2.1);
   float light=max(0.,dot(N,normalize(vec3(-.8,1.,.19))));
   float spark=abs(sin(q.y*3.+q.x*6.+4.*b.r+1.68*b.g));
   vec3 col=vec3(.007,.023,.04)+vec3(.076,.189,.186)*light*(.28+1.72*b.r)+r*vec3(.16,.55,.49);
   col+=vec3(.25,.79,.78)*(power*.74+.185)*(.18*b.g+r*.44+(1.-smoothstep(.0,.115,spark))*.84);
   outgoingLight=mix(outgoingLight,col,smoothstep(.04,.9,phase*1.35-.41*b.r));
   }
   #include <opaque_fragment>`)
  }
  return m
 }
 const parts=['torso','shoulderCast','shoulderRest','cloakCast','cloakRest','elbowCast','elbowRest','neck','hipCast','hipRest']
 for(const name of parts){
  node(name+'Mesh').traverse(o=>{
   if(!o.isMesh||/gold|glow|green bronze/.test(o.material.name))return
   if(name==='neck'&&!/silver|steel/.test(o.material.name))return
   if(name.startsWith('elbow')&&!/ivory/.test(o.material.name))return
   o.material=skin(o.material.clone())
  })
 }
 let layer=0
 function puff(parent,x,y,z,w,h,i,angle=0){
  const m=new T.ShaderMaterial({uniforms:{a:{value:banks[i]},power,time,phase,lower:{value:parent.startsWith('knee')?1:0}},transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float power,time,phase,lower;uniform sampler2D a;
     void main(){vec4 b=texture2D(a,v+.012*sin(15.*v.yx+time*.9));
     vec3 col=vec3(.005,.016,.034)+vec3(.143,.279,.344)*b.r+vec3(.179,.312,.31)*b.g;
     col+=vec3(.19,1.,.77)*(power*.326+.036)*(b.r*.58+b.g*.59+.33*(1.-b.b));
     gl_FragColor=vec4(col,b.a*min(1.,phase*1.07+lower*.79));}`})
  const o=new T.Mesh(new T.PlaneGeometry(w,h),m)
  o.renderOrder=1+.1*layer++
  o.position.set(x,y,z);o.rotation.z=angle;o.rotation.y=.32
  node(parent).add(o)
 }
 puff('torso',2.76,2.14,-1.34,14,7,0,-.331)
 puff('torso',3.21,.1,-.93,16,6.1,1,-.231)
 puff('torso',4.46,-2.619,-1.39,15.87,5.139,2,-.017)
 puff('torso',1.53,-2.043,2.36,9.21,6.44,1,-.47)
 puff('torso',-.14,.035,1.83,8.52,4.14,2,-.194)
 puff('torso',2.5,3.8,.12,7,4.87,1,.44)
 puff('shoulderCast',-.83,-.69,.53,5.641,3.38,1,.28)
 puff('elbowCast',-.27,.24,.68,3.41,2.36,0,-.655)
 puff('torso',1.81,-.55,1.56,7.37,4.1,0,.48)

 puff('kneeRest',.89,-1.263,1.95,6.866,5.946,2,-.683)

 puff('kneeRest',2.2,-2.974,1.965,10.651,3.575,1,-.066)

 puff('neck',.48,.526,-.346,6.2,3.72,2,.18)
 puff('neck',1.76,-.266,.35,4.51,2.58,0,-.047)
 puff('neck',-1,.413,.18,2.37,2.254,1,-.185)
 return (k,h)=>{power.value=h;phase.value=k}
}
// Continue the shaft down from the infinite wall, to a pool on the paving.
export function sunbreak({add,stage},x,z,h,energy=1){
 const beam=add(new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,premultipliedAlpha:true,depthWrite:false,
  uniforms:{clock:stage.uT,energy:{value:energy},height:{value:h}},
  vertexShader:`varying vec2 v;uniform float height;
  void main(){v=uv;vec3 p=vec3(position.x*(7.-v.y*3.)-.425*height*v.y,height*v.y,0.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 v;uniform float clock,energy;
  void main(){
   float a=abs(v.x-.5)*2.;
   float x=v.x+.005*clock;
   float rays=.63+.19*sin(46.*x)+.12*sin(105.*x)+.05*sin(328.*x);
   float fall=(1.-smoothstep(.42,1.,a))*(1.-smoothstep(.29,1.,v.y));
   gl_FragColor=vec4(vec3(.091,.059,.022)*energy*fall*rays,0.);
  }`
 })))
 beam.position.set(x,0,z);beam.frustumCulled=false
 const pool=add(new T.SpotLight('#ffe3a2',energy*143,19,.269,.84,1.64))
 pool.position.set(x-4.25,10,z-.08);pool.target.position.set(x,0,z+1.04);add(pool.target)
}
