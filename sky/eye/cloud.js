import * as T from 'three'
// Perspective coordinates on the storm wall. Set pulse.xy to move the inner light, z to change power.
export async function storm({stage},wide=false,centre=-.286){
 const m=stage.sky.material
 const banks=await Promise.all([0,1,2].map(i=>new T.TextureLoader().loadAsync(new URL('bank'+i+'.png',import.meta.url).href)))
 banks.forEach((value,i)=>m.uniforms['B'+i]={value})
 const pulse=new T.Vector3(-.34,.14,.4)
 Object.assign(m.uniforms,{pulse:{value:pulse},wide:{value:+wide},centre:{value:centre}})
 m.fragmentShader=m.fragmentShader.split('void main()')[0]+`
 uniform sampler2D B0,B1,B2;
 uniform vec3 pulse;
 uniform float wide,centre;
 vec2 p;
 float beam;
 void bank(inout vec3 c,sampler2D tex,vec4 rect,float light,float depth){
   vec2 v=(p-rect.xy)/rect.zw+.5;
   vec2 wind=vec2(t*.004,0.);
   v+=vec2(.004*sin(v.y*31.+t*.41),.003*cos(v.x*33.+t*.32))+wind*sign(rect.z)*depth;
   vec4 b=texture2D(tex,clamp(v,.0,1.));
   float sun=b.r*.81+b.g*.19;
   vec3 col=mix(vec3(.011,.018,.036),vec3(.16,.233,.324),sun);
   col+=vec3(.8,.59,.29)*sun*sun*light;
   col+=vec3(.047,.064,.086)*(1.-depth);
   float e=length(vec3((p-pulse.xy)*vec2(.83,1.2),.1*(b.b-.62)));
   col+=vec3(.165,.789,.578)*pulse.z*exp(-e*13.)*(.25+b.r*1.1+.44*b.g);
   c=mix(c,col,b.a);
 }
 void main(){
   vec3 q=normalize(d);
   p=wide>.5?q.zy/max(q.x,.01):q.xy/max(-q.z,.01);
   p/=1.+wide*.42;p.x-=wide*.182;
   float x=p.x,y=p.y;
   float vortex=fbm(vec2(x*4.+t*.015,(y-.35*x*x)*18.));
   beam=x-centre-.045*(.345-y);
   vec3 c=mix(vec3(.211,.28,.346),vec3(.039,.069,.112),smoothstep(-.19,.25,y+.22*vortex));
   c+=vec3(.165,.113,.065)*exp(-abs(beam)*4.);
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
   // View up through three successively higher shelves. A warm lip hides the sun.
   float stripe=fbm(vec2(beam*43.+t*.04,y*.9));
   vec2 well=vec2(x-centre,y-.351);
   float r=length(well*vec2(.51,1.));
   float roll=fbm(well*vec2(23.,47.)+vec2(.021*t,0.));
   float fine=fbm(well*vec2(94.,123.)-vec2(.031*t,0.));
   float u=r+.036*(roll-.5)+.009*(fine-.5);
   vec3 crown=vec3(.014,.022,.038)*(.49+vortex)+vec3(.326,.27,.189)*exp(-abs(u-.079)*43.);
   c=mix(c,crown,smoothstep(.196,.329,y+vortex*.057-.23*x*x));
   bank(c,B2,vec4(-.543,.48,.67,-.39),.37,.64);
   bank(c,B0,vec4(.155,.536,-.94,-.65),.23,.71);
   float warm=1.-smoothstep(-.043,.05,well.x+.017);
   c+=vec3(.45,.32,.164)*exp(-abs(u-.066)*74.)*(.25+fine+warm*.39);
   for(int i=0;i<3;i++){
    float stepUp=float(i);
    vec2 high=well-vec2(.009,.005)*stepUp;
    float lip=length(high*vec2(.51,1.))+.034*(roll-.51)+.013*(fine-.5)+.007*(fbm(high*66.)-.48)-(.062-stepUp*.016);
    vec3 wall=mix(vec3(.104,.126,.159),vec3(.518,.592,.687),stepUp*.29);
    wall*=.64+.54*roll+.43*fine;
    wall+=vec3(.39,.254,.118)*(.27+warm)*(.58+fine)*exp(-abs(lip)*133.);
    if(i==2){
     float cirrus=fbm(vec2(high.x*17.+t*.024,high.y*146.-t*.056));
     wall=mix(vec3(.217,.356,.568),vec3(.668,.741,.858),smoothstep(.21,.875,cirrus-high.y*9.));
     wall+=vec3(.53,.417,.258)*exp(-length(high+vec2(.045,.012))*43.);
    }
    c=mix(c,wall,1.-smoothstep(-.004,.003,lip));
    c+=vec3(1.,.75,.39)*(.18+.64*warm)*exp(-abs(lip-.002)*581.);
   }
   vec3 mid=c;
   bank(c,B2,vec4(centre-.135,.365,.23,.141),1.18,.36);
   bank(c,B1,vec4(centre+.135,.4,-.199,-.119),1.26,.37);
   c=mix(mid,c,.713);
   c+=vec3(.75,.466,.199)*exp(-length(well+vec2(.065,.027))*56.);
   float shaft=(1.-smoothstep(.021,max(.043,.124-y*.154),abs(beam)))*(.17+.86*stripe);
   c+=vec3(.71,.438,.164)*shaft*smoothstep(-.29,.21,y)*(1.-smoothstep(.287,.341,y));
   // Preserve the hue in the toes of the display curve, which otherwise crushes red.
   float peak=max(c.r,max(c.g,c.b)),valley=min(c.r,min(c.g,c.b));
   float grey=dot(c,vec3(.216,.715,.069));
   float limit=.624-.309*smoothstep(.03,.46,peak);
   float greyMix=max(.0,peak*limit-valley);
   c=mix(c,vec3(grey),greyMix/(greyMix+(1.-limit)*grey+.00001));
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
   vec3 col=vec3(.014,.021,.044)+vec3(.099,.163,.239)*light*(.28+1.72*b.r)+r*vec3(.244,.44,.54);
   col+=vec3(.25,.79,.78)*(power*.74+.185)*(.18*b.g+r*.44+(1.-smoothstep(.0,.115,spark))*.46);
   outgoingLight=mix(outgoingLight,col,smoothstep(.04,.9,phase*1.35-.41*b.r));
   }
   #include <opaque_fragment>`)
  }
  return m
 }
 const parts=['torso','shoulderCast','shoulderRest','cloakCast','cloakRest','elbowCast','elbowRest','neck','hipCast','hipRest','kneeCast','kneeRest']
 for(const name of parts){
  node(name+'Mesh').traverse(o=>{
   if(!o.isMesh||/gold|glow|green bronze/.test(o.material.name))return
   if(name.startsWith('knee')&&!/bronze/.test(o.material.name))return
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
     col+=vec3(.214,.824,.664)*(power*.246+.036)*(b.r*.58+b.g*.59+.33*(1.-b.b));
     gl_FragColor=vec4(col,b.a*min(1.,phase*1.04));}`})
  const o=new T.Mesh(new T.PlaneGeometry(w,h),m)
  o.renderOrder=1+.1*layer++
  o.position.set(x,y,z);o.rotation.z=angle;o.rotation.y=.32
  node(parent).add(o)
 }
 // Wind escapes from the seams and streams out behind the limbs.
 for(const s of [-1,1]){
  const side=s<0?'Cast':'Rest'
  puff('torso',s*2.15,2.27,-.82,5.08,4.25,s>0?1:0,-s*.35)
  puff('torso',s*2.34,.09,-.34,4.04,3.864,1,-s*.938)
  puff('shoulder'+side,.77*s,-.69,.65,2.952,2.282,1,-s*.49)
  puff('elbow'+side,.24*s,.21,.724,2.86,2.122,2,.52*s)
  puff('knee'+side,.377*s,1.126,.651,3.024,2.319,2,.34*s)
  puff('knee'+side,.38*s,-1.446+.32*s,.545,3.164,1.91,s>0?1:0,1.12*s)
  puff('knee'+side,.473*s,-2.681,.018,4.482,2.32,s>0?0:1,.366*s)
 }
 puff('torso',.43,1.06,1.31,5.92,1.78,1,.26)
 puff('neck',.66,.57,-.61,6.01,3.84,2,.18)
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
  void main(){v=uv;vec3 p=vec3(position.x*(7.-v.y*3.)-.045*height*v.y,height*v.y,0.);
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
 pool.position.set(x-.45,10,z-.08);pool.target.position.set(x,0,z+1.04);add(pool.target)
}
