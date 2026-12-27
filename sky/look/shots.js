/*
PLAY   Moonlight from the left on a single rising span in empty space.
       Read the hit, follow its trail back to Sella, then see the Midge
       coming up behind. Gold dome passage at left against a violet sky.
       Below the open truss the canal mirrors the bowl and the guards.
ARRIVE Look past Sella through the parted roof. Follow the floating
       bridge through its first crescent to the observatories. The
       bright windows on the right spill into the long channel.
BOSS   Broadside, low over the channel. The Long Comet is one dark
       continuous S against blue. Find the eye on the ring, the arrow,
       then the stars in the tail. The jaw and eye repeat in the water.
*/
export const look={
  shade:'real',tone:'aces',sky:['#0e1749','#3767bc','#acbbee'],clouds:0,
  sun:{dir:[-.73,.77,.34],power:3.74,color:'#b5e3ff'},
  fill:{sky:'#8dafff',ground:'#98558f',power:.93},envPower:.42,
  fog:{color:'#345898',near:18,far:78},
  bloom:{threshold:.86,radius:.56,strength:.37},
  motes:null
}
const item=(name,x=0,y=0,z=0,s=1,ry=0)=>({m:'own/orbit-'+name,at:[x,y,z],s,ry})
const dome=(x,y,z,s,ry)=>({...item('dome',x,y,z,s,ry),shadow:false})
const light=(x,y,z,color,power,reach=7)=>({at:[x,y,z],color,power,reach})
function paving(stage){
  // Mineral variation runs through the paving, independent of tile seams.
  const surfaces=new Set()
  stage.scene.traverse(o=>{if(o.isMesh && /^labradorite/.test(o.material.name))surfaces.add(o.material)})
  for(const mat of surfaces){
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;')
      s.fragmentShader='varying vec3 wp;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st=wp.xz*vec2(4.,11.);
        float vein=sin(st.x+sin(st.y*.62)+cos(.5*st.x-st.y)*.4);
        float grain=sin(st.x*14.+cos(st.y*11.))*sin(st.y*7.+sin(st.x*18.));
        diffuseColor.rgb*=.87+.05*vein+.068*grain+.034*sin(vein*15.+st.y);
        `)
    }
    mat.customProgramCacheKey=()=>'orbitstone'
  }
}
// The crescent, star field, dust lane and cloud deck live on the sky
// sphere, so the water sees the same sky in the reverse camera.
function sky({stage,T},direction,radius,dawn=false){
  paving(stage)
  const m=stage.sky.material
  m.needsUpdate=true
  m.uniforms.moonD.value=new T.Vector3(...direction).normalize()
  m.uniforms.moonR.value=radius
  m.fragmentShader=m.fragmentShader.split('void main()')[0]+`
    float lights(vec2 p,float odds,float r){
      vec2 i=floor(p);
      vec2 v=fract(p)-.5+.62*(vec2(h(i+1.),h(i+4.))-.5);
      float a=h(i);
      return step(odds,a)*(1.-smoothstep(.0,r,length(v)))*(.2+.8*h(i+8.));
    }
    void main(){
      vec3 u=normalize(d);
      vec2 p=vec2(atan(u.z,u.x),asin(u.y));
      float y=u.y;
      float f=fbm(p*8.+13.);
      float lane=exp(-abs(p.y-.34*sin(p.x*3.+.84)-.21+.19*(f-.5))*13.);
      vec3 col=mix(vec3(.067,.16,.41),vec3(.003,.008,.055),smoothstep(-.16,.19,y));
      col+=vec3(.058,.024,.18)*f*f;
      col+=vec3(.029,.34,.49)*pow(f,2.)*lane;
      col+=vec3(.15,.16,.22)*smoothstep(.42,.88,fbm(p*27.))*lane*f;
      vec2 w=p*vec2(5.,17.);
      float cloud=fbm(w+fbm(w*1.6)+8.);
      col=mix(col,vec3(.09,.15,.41)+vec3(.044,.094,.12)*cloud,
         smoothstep(.5,.71,cloud-y*2.7-.16));
      col+=vec3(.48,.78,1.)*(lights(p*54.,.954,.106)*2.1+lights(p*163.,.892,.17)*.72+
        lights(p*326.,.86,.19)*(.21+lane))*smoothstep(-.14,.11,y);
      vec2 q=vec2(dot(u,cross(moonD,vec3(0,1,0))),u.y-moonD.y)/moonR;
      float l=length(u-moonD)/moonR;
      if(${dawn?'true':'false'}){
        float blue=smoothstep(-.11,.302,y);
        col=mix(col*.35+vec3(.054,.187,.412),col*.51+vec3(.002,.013,.067),blue);
      }
      float crescent=(1.-smoothstep(.976,1.,l))*smoothstep(.9,.923,length(q-vec2(.36,.22)));
      col+=vec3(.49,1.11,1.56)*(crescent*1.8+exp(-l*.94)*.39);
      gl_FragColor=vec4(col,1.);
    }`
}
const series=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const {sin,cos,PI}=Math
function streak({T,add,stage},points,tint,width,opacity){
  const geom=new T.BufferGeometry(),v=[],c=[],idx=[]
  const ps=points.map(p=>new T.Vector3(...p))
  ps.forEach((p,i)=>{
    const t=i/(ps.length-1)
    const tangent=ps[Math.min(ps.length-1,i+1)].clone().sub(ps[Math.max(0,i-1)])
    const side=tangent.cross(stage.cam.position.clone().sub(p)).normalize()
    for(const k of [-1,0,1]){
      v.push(...p.clone().addScaledVector(side,k*width(t)).toArray())
      c.push(...tint,k?0:opacity(t))
    }
    if(i)for(let j=i*3;j<i*3+2;j++)idx.push(j-3,j,j-2,j-2,j,j+1)
  })
  geom.setIndex(idx)
  for(const [key,data,n] of [['position',v,3],['color',c,4]])geom.setAttribute(key,new T.Float32BufferAttribute(data,n))
  add(new T.Mesh(geom,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,
    vertexColors:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})))
}
function orbit(ctx,x,z,r,turn=0,incline=0,base=1.65){
  const R=ctx.rnd(813)
  const point=(a,b=0,h=0)=>[x+cos(a)*(r+b)*cos(turn),base+r+sin(a)*(r+b),z-cos(a)*(r+b)*sin(turn)+h-incline*Math.max(0,sin(a)+.34)]
  const path=series(160,t=>point(t*2*PI,0,-.076))
  streak(ctx,path,[.04,1.6,1.68],()=>.049,()=>.83)
  streak(ctx,path,[.02,.52,.79],()=>.24,()=>.28)
  for(let i=0;i<94;i++){
    const a=R()*PI*2,b=(R()-.5)*.49,len=R()**3*.62+.018,h=R()*.38-.2
    streak(ctx,series(16,t=>point(a+t*len,b,h)),[.16,2.45,2.14],()=>.014+len*.015,t=>sin(PI*t)*.78)
  }
  for(let i=0;i<10;i++){
    const w=R()-.5
    streak(ctx,series(18,t=>[x+w*(1.15-t),.32+t*(base-.32),z+(.57-t)*w-.4*(1-t)]),[.06,1.4,1.56],()=>.047,()=>.36)
  }
}
// Use a chord for the rigid arrow. The trail ends at its nock.
function shot(x,z,r,angle,size,start,base=1.65){
  const a=angle-2*Math.asin(size/(2*r))
  const point=t=>[x+cos(t)*r,base+r+sin(t)*r,z]
  const end=point(angle),at=point(a)
  return {end,arrow:{at,dir:end.map((p,i)=>p-at[i]),s:size,trail:0,color:'#ff5d13'},
    trail(ctx){
      const path=series(54,t=>[start+(x-start)*t,base,z]).concat(series(110,t=>point(-PI/2+(a+PI/2)*t)).slice(1))
      streak(ctx,path,[3.2,.22,.006],t=>.071+.081*t,t=>.5+.5*t)
      streak(ctx,path,[6,1.4,.15],t=>.028+.039*t,()=>.97)
    }}
}
function sparks(ctx,[x,y,z],k=1){
  const R=ctx.rnd(14)
  for(let i=0;i<19;i++){
    const a=R()*2*PI,r=(.21+R()**2*.75)*k
    streak(ctx,series(6,t=>[x+r*cos(a)*(.18+.82*t),y+r*sin(a)*(.18+.82*t),z+.19+t*.13]),[3.5,1.45,.29],t=>(1-t)*.038*k,()=>.83)
  }
}
function contact({T,add},x,y,z,r){
  const patch=add(new T.Mesh(new T.PlaneGeometry(2*r,1.24*r),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.003,.006,.02,.78*pow(max(0.,1.-dot(p,p)),2.));}'
  })))
  patch.rotation.x=-PI/2
  patch.position.set(x,y+.009,z)
}
// The bridge and watercourse have separate shells. Set the origin at
// the centre of a bowl. Each span rises 62 cm to the point of release.
function spans(x,pitch,first,count,y=-.44,depth=7){
  const items=[]
  for(let i=first;i<first+count;i++){
    const u=x+(i+.5)*pitch
    items.push(item('bridge',u,0,0,[pitch/12,1,1]),item('channel',u,y,2.7+depth/2,[pitch/12,1,depth/7]))
  }
  return {items,canals:[{kind:'light',area:[x+first*pitch,2.7,x+(first+count)*pitch,2.7+depth],y:y-.067,
    deep:'#1379a1',mirror:.73,rough:.061,wave:1.55,hot:['#078fba','#43ffff'],crust:.86,heat:.51,glint:.03}]}
}
const lane=spans(1.82,9,-3,6)
const hit=shot(1.82,.22,2.38,.68,2.02,-2.16)
const play={
  camera:{pos:[-.5,3.21,17.83],look:[-.5,2.17,0],fov:35.8},shadow:18,night:.34,look:{sun:{dir:[-.82,.92,.21]}},
  items:[...lane.items,item('gate',-7.18,.35,0,.873,.12),item('crescent',1.82,0,-.17,[.94,.72,.9]),
    item('midge',3.90,5.75,.023,.82,-.36),{...item('midge',6.72,3.6,-.4,.74,-.62),rz:-.21},
    dome(-12.93,-9.54,-47,.61,-.46),dome(21.3,-7.12,-26,1.08,-.28)],
  people:[
    {name:'sella',at:[-2.68,.62,.22],do:{aim:[1,0],drawn:.25,wind:.88,yaw:1.27}},
    {name:'mender-marta',at:[-8.42,.355,.99],do:{mode:'work',yaw:1.15}},
    {name:'archer-noor',at:[-6.72,.595,-.72],do:{aim:[1,-.41],drawn:.83}}],
  arrows:[hit.arrow],canals:lane.canals,
  lamps:[light(-1.85,1.52,1.52,'#ffc384',1.63),light(1.82,1,.6,'#29ffea',5),
    light(3.43,5.47,1.15,'#ff9244',2.4),light(6.73,3.32,.93,'#ffd7b3',6),
    light(-7.23,1.91,.73,'#ffbd67',8),light(-5,1.66,2.65,'#ffc460',3)],
  extra(ctx){
    sky(ctx,[-.17,.136,-1],.037)
    orbit(ctx,1.82,.22,2.38)
    hit.trail(ctx)
    sparks(ctx,hit.end,.86)
    contact(ctx,-2.68,.62,.22,.59)
  }
}
const entry=spans(4,12,-2,7)
const arrive={
  camera:{pos:[-11,2.6,3.69],look:[10,4.57,1.77],fov:60},shadow:24,night:.42,
  look:{motes:null,sun:{dir:[.5,.71,-.81],power:4.24},fog:{near:18,far:105,color:'#36549d'}},
  items:[...entry.items,item('shutter',-8.51,0,2.67,[-1,1,1],-PI/2),
    item('shutter',-8.21,0,4.64,1,-PI/2),
    item('crescent',4,0,.03,.98,-.637),item('gate',40,.21,0,.75,0),
    dome(10,-.07,14.38,1.05,-2.99),dome(15,-3.52,-18.96,.84,-1.08),
    dome(63,0,8.35,1.45,1.82),dome(47,-1.76,23,1.08,-1.95),
    item('crescent',28,0,0,.88,-.96),item('crescent',52,0,0,.92,-.74)],
  people:[{name:'sella',at:[-5,.31,.24],do:{yaw:1.58,wind:1.55}}],
  canals:entry.canals,
  lamps:[light(-4.3,1.5,-1.4,'#67ffed',2.5),light(-5.4,2.86,1.73,'#ffc386',6.6),
    light(4,1,0,'#31ffea',5),light(7.1,2.8,10.1,'#ffc075',55,10)],
  extra(ctx){
    sky(ctx,[1,.317,-.514],.076)
    orbit(ctx,4,.03,2.38,-.637)
    // Only the first bowl has filled on arrival.
    contact(ctx,-5,.31,.24,.65)
  }
}
function crystal({scene}){
  scene.getObjectByName('dragon').traverse(o=>{
    if(!o.isMesh || !/^(zircon|blue spinel|opal|sapphire|moonstone|midnight)/.test(o.material.name))return
    const m=o.material
    m.onBeforeCompile=s=>{
      s.vertexShader='varying float axial;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\naxial=position.x;')
      s.fragmentShader='varying float axial;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float edge=${m.name.startsWith("moonstone")?".45":"1."}*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.1);
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float glimmer=smoothstep(.72,.76,ray.y)*(1.-smoothstep(.76,.87,ray.y));
        outgoingLight+=vec3(.12,.93,1.42)*edge+vec3(.18,.31,.54)*glimmer;
        vec3 moon=normalize(vec3(-.69,.75,.32));
        float facet=dot(ray,moon);
        outgoingLight+=smoothstep(1.3,3.8,axial)*vec3(.21,.6,1.)*(smoothstep(.72,.93,facet)*.47+smoothstep(.93,.99,facet));
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey=()=>'orbitglass'+m.name
  })
}
const pool=spans(-3.26,9.6,-2,6,.042,18)
const last=shot(-3.26,.43,3.26,-.132,2.35,-7.53)
last.arrow.dir[2]=-.42
last.end[2]=.04
const boss={
  camera:{pos:[-.34,2.12,25.16],look:[3.81,2.89,0],fov:37.5},night:.4,shadow:21,shadowAt:[0,4,0],
  look:{sun:{dir:[-.6,.89,-.64],power:4.32},bloom:{threshold:1.05,strength:.26,radius:.4},fog:{near:33,far:85},motes:null},
  items:[...pool.items,item('crescent',-3.26,0,.05,[.97,.755,.97]),{...item('dragon',.412,4.598,-1.52,1.105,-.253),rz:-.086,rx:-.16}],
  people:[{name:'sella',at:[-8.06,.62,.43],do:{yaw:1.55,aim:[1,0],drawn:.25,wind:.94}}],
  canals:pool.canals.map(c=>({...c,rough:.04,heat:.29})),arrows:[last.arrow],
  lamps:[light(-6.9,2,1.14,'#ffc386',7),light(-3.26,1,.62,'#41fbff',6),
    light(-.35,5.64,1.63,'#ff912a',2.4),light(4.55,3.22,3.13,'#61edff',7,9),light(3.12,1.6,2.66,'#917be0',4,6)],
  extra(ctx){
    sky(ctx,[-.255,.259,-1],.038,true)
    orbit(ctx,-3.26,.43,3.26,0,1.93)
    crystal(ctx)
    last.trail(ctx)
    sparks(ctx,last.end,.4)
    contact(ctx,-8.06,.62,.43,.65)
  }
}
import {day} from './day.js'
import {strike} from './strike.js'
export const shots={arrive,play,boss,day,strike}
for(const [key,scene] of Object.entries(shots))shots[key+'off']={...scene,aaa:false}
