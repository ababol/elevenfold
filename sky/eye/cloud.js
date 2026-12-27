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
// The opaque core keeps its shadow and covers the throne. Dense, soft billows
// are anchored in joint space. Their atlas stores sun, sky, depth and opacity.
export async function tempest(ctx,sky,{node}){
 const banks=await Promise.all([0,1,2].map(i=>new T.TextureLoader().loadAsync(new URL('billow'+i+'.png',import.meta.url).href)))
 const power={value:0},phase={value:0},time=ctx.stage.uT
 const scatter=`
 uniform float power,time,phase;
 uniform sampler2D cloud;
 vec3 scatterLight(vec3 b,float seed,vec2 uv){
   float direct=.58*b.r+.41*b.g;
   float turn=.5+.5*sin(seed+time*1.95);
   float path=length(uv-.5+vec2(.158*cos(time*1.85+seed),.17*sin(seed-time*1.36)));
   float pulse=exp(-path*6.)*(.46+.54*turn);
   vec3 c=vec3(.012,.019,.033)+direct*direct*vec3(.361,.451,.56)+direct*vec3(.046,.065,.09);
   c+=vec3(.342,.932,.782)*(.079+power*1.35)*pulse*(.17+.77*b.b+.62*b.r);
   return c;
 }`
 for(const part of ['torso','shoulder','cloak','elbow','hip','knee']){
  for(const suffix of part==='torso'?['']:['Cast','Rest']){
   node(part+suffix+'Mesh').traverse(o=>{
    if(!o.isMesh||/gold|glow|green bronze/.test(o.material.name))return
    if(part==='torso'&&!/black bronze|robe/.test(o.material.name))return
    if(part==='knee'&&!/antique bronze/.test(o.material.name))return
    if((part==='shoulder'||part==='elbow')&&!/ivory/.test(o.material.name))return
    const m=o.material=o.material.clone()
    m.customProgramCacheKey=()=> 'rain-mass'
    m.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{power,phase,time,cloud:{value:banks[2]}})
     s.vertexShader='varying vec3 localPos;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPos=position;')
     s.fragmentShader='varying vec3 localPos;\n'+scatter+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{
      vec2 uv=.5+.224*sin(localPos.xy*1.58+localPos.z*.81+time*.143);
      vec3 b=texture2D(cloud,uv).rgb;
      vec3 c=scatterLight(b,localPos.y*.31,uv);
      outgoingLight=mix(outgoingLight,c*.68,smoothstep(.04,.91,phase));
     }
     #include <opaque_fragment>`)
    }
   })
  }
 }
 const plane=new T.PlaneGeometry(1,1)
 let layer=0
 function puff(parent,x,y,z,w,h,angle=0,light=1,lift=0){
  const n=layer++,m=new T.ShaderMaterial({
   uniforms:{lift:{value:lift},cloud:{value:banks[n%3]},power,time,phase,seed:{value:n*2.39},size:{value:new T.Vector4(w,h,angle,light)}},
   transparent:true,depthWrite:false,
   vertexShader:`varying vec2 v;uniform vec4 size;uniform float seed,phase,time,lift;
    void main(){
     v=uv;
     vec4 origin=modelViewMatrix[3];
     float a=size.z+.066*sin(seed+time*.83);
     vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*size.xy);
     origin.xy+=q*length(modelMatrix[0].xyz)*(.69+.31*phase);
     origin.z+=lift*length(modelMatrix[0].xyz);
     gl_Position=projectionMatrix*origin;
    }`,
   fragmentShader:scatter+`varying vec2 v; uniform float seed;uniform vec4 size;
    void main(){
     vec2 q=v+.009*sin(18.*v.yx+time*.83+seed)+.009*cos(11.*v.xy-time);
     vec4 b=texture2D(cloud,q);
     vec3 col=scatterLight(b.rgb,seed,q)*size.w;
     float f=1.-smoothstep(.31,.5,length(q-.5));
     gl_FragColor=vec4(col,b.a*f*smoothstep(0.,.91,phase));
    }`})
  const o=new T.Mesh(plane,m)
  o.renderOrder=1+n*.04
  o.position.set(x,y,z);o.frustumCulled=false
  node(parent).add(o)
 }
 puff('neck',.87,.21,-.864,6.45,4.52,.16)
 puff('torso',1.73,3.54,-1.7,5.55,4.51,-.296,.96)
 puff('torso',.87,.22,-.91,9.21,6.51,-.14,.63)
 puff('torso',.369,-1.47,-1.18,7.44,6.02,-.26,.49)
 for(const s of [-1,1]){
  const side=s<0?'Cast':'Rest'
  puff('torso',s*2.23,2.38,-.253,4.42,5.67,-s*.426,.81)
  puff('torso',s*2.26,.05,-.063,4.32,4.69,.75,.69)
  puff('torso',s*1.9,-1.062,.114,4.28,4.7,-s*.69,.62)
  puff('torso',s*1.69,1.166,1.194,3.21,2.826,s*.489,.72)
  puff('shoulder'+side,.281*s,-.185,.318,4.12,3.69,.12)
  puff('shoulder'+side,.782*s,-1.19,.692,2.991,2.532,-s*.56)
  puff('elbow'+side,.096*s,-.074,.039,3.22,3.08,s*.343,.91,.94)
  puff('elbow'+side,.31*s,.086,.766,2.524,2.35,s*.925,1.08,.56)
  puff('knee'+side,.16*s,1.839,.584,3.706,4.32,-s*.16,.73)
  puff('knee'+side,.41*s,.89,.953,3.504,2.959,.223*s,.94,.22)
  puff('knee'+side,-.16*s,-.475,.484,3.435,2.99,-.58*s,.89,.32)
  puff('knee'+side,.34*s,-1.68,.375,3.357,3.519,.547*s,1.03,.27)
  puff('knee'+side,-.073*s,-2.324,.711,3.246,2.458,.155*s,.89,.216)
  puff('knee'+side,.557*s,-2.863,-.212,4.852,2.46,.06*s,.94)
 }
 puff('torso',-.795,.829,1.659,4.463,2.785,-.236,.79,.50)
 puff('torso',.327,-.219,1.462,5.183,3.52,.243,.74,.54)
 return (k,h)=>{
  phase.value=k;power.value=h
  for(const side of ['Cast','Rest'])node('cloak'+side).scale.y=1-k*.56
 }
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
