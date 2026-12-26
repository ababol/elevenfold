const tau = 2*Math.PI
const ease = (a,b,t) => {const u=Math.max(0,Math.min(1,(t-a)/(b-a))); return u*u*(3-2*u)}
const mix = (a,b,u) => a+(b-a)*u
export const clips = {
  asleep:{time:5,loop:true}, wake:{time:1.5}, idle:{time:6,loop:true},
  charge:{time:1.2}, fire:{time:1,loop:true}, spent:{time:1},
  'spent-loop':{time:4,loop:true}, dark:{time:1.2}
}
export const light = '#cfe6ff'

// The two lids roll over the far hemisphere. Their leading edges meet in a bow.
export function pose(J,clip,t,o) {
  const e=(a,b)=>ease(a,b,t), sin=Math.sin, cos=Math.cos
  const w=t*tau/clips[clip].time
  let x=0, y=.34, up=1.48, down=1.52, pitch=0, yaw=0, roll=0
  let iris=1, shine=1, tips=0, orbit=0, lift=1, flex=0, fold=0, cant=0, pull=0, spread=0, sink=0, fall=0
  switch(clip) {
    case 'asleep':
      up=down=iris=shine=lift=0
      y=-.034+.012*(1-cos(w))
      roll=.022*sin(w)
      break
    case 'wake': {
      const rise=e(.19,1.14), settle=e(1.14,1.5)
      y=-.034-.036*e(0,.19)+.46*rise-.05*settle
      roll=-.068*(e(0,.23)-e(.23,.74))
      up=.31*e(.28,.83)+1.29*e(.77,1.08)-.12*e(1.09,1.32)
      down=.26*e(.39,.84)+1.36*e(.81,1.14)-.10*e(1.14,1.42)
      iris=e(.52,.84)
      shine=e(.69,.85)
      lift=e(.14,1.39)
      break
    }
    case 'idle': {
      y+=.025*sin(w*2)
      orbit=w-.52*sin(w)
      const glance=e(1.39,1.62)-e(2.24,2.67)
      pitch=-.20*glance
      yaw=-.13*glance
      up*=1-e(4.29,4.43)+e(4.48,4.74)
      down*=1-e(4.32,4.44)+e(4.47,4.69)
      break
    }
    case 'charge':
      flex=.062*e(.35,1.02)
      tips=e(0,.36)
      y-=.285*e(.14,.94)
      up-=1.328*e(.22,1.01)
      down-=1.34*e(.31,1.05)
      pull=e(.07,1.02)
      break
    case 'fire': {
      // The loop boundary is the compressed pose. Seal again just before the beat.
      const blast=e(0,.105)-e(.875,1)
      const kick=e(.015,.102)-.26*e(.105,.268)-.74*e(.875,1)
      flex=.062-.196*kick
      x=-.151*kick+.008*sin(13*w)*blast
      y=.055+.20*kick+.009*sin(9*w)*blast
      up=.152+(1.48+.017*sin(11*w))*blast
      down=.18+(1.47+.018*sin(12*w))*blast
      pull=1
      spread=e(.038,.19)-e(.81,1)
      tips=1-.99*(e(.015,.215)-e(.76,.994))
      break
    }
    case 'spent':
      pull=1
      flex=.062*(1-e(0,.36))
      sink=e(.14,.93)
      y=.055+.084*e(0,.18)-.141*e(.18,.84)+.032*e(.84,1)
      up=.152+.83*e(0,.13)-.59*e(.17,.8)
      down=.18+.75*e(0,.16)-.26*e(.28,.92)
      tips=1-e(0,.19)
      iris=1-.999*e(.08,.58)
      shine=1-.35*e(.15,.80)
      roll=-.16*e(.39,1)
      break
    case 'spent-loop':
      pull=sink=1
      y=.03+.011*(1-cos(w))
      up=.392+.032*sin(w)
      down=.67
      iris=.001
      shine=.65+.35*sin(w)
      roll=-.16
      break
    case 'dark': {
      const drop=e(.195,.558), rebound=e(.558,.69)-e(.69,.855)
      iris=1-.999*e(0,.22)
      shine=1-.999*e(.067,.27)
      up*=1-e(.075,.46)
      down*=1-e(.18,.54)
      // A hard landing, then the right tine gives way at its shoulder.
      flex=-.075*(e(.505,.68)-.40*e(.68,.87))
      cant=.91*e(.535,.785)
      fold=-2.76*e(.652,1.015)+.19*e(1.015,1.114)-.063*e(1.114,1.2)
      y-=.449*drop-.052*rebound
      x=.032*e(.52,.9)
      roll=-.25*drop-.99*e(.55,.90)+.15*e(.90,1.16)
      fall=e(.09,.95)
      break
    }
  }
  J.elbow.rotation.set(cant,0,fold,'ZYX')
  J.left.rotation.z=-flex
  J.right.rotation.z=flex
  J.floatMoon.position.set(x,y,0)
  J.floatMoon.rotation.z=roll
  J.beam.position.set(.646+x,y,0)
  J.gaze.rotation.set(0,yaw,pitch)
  J.lid.rotation.z=up
  J.jaw.rotation.z=-down
  J.halo.scale.setScalar(Math.max(.001,iris))
  J.glint.scale.setScalar(Math.max(.001,shine))
  J.west.scale.setScalar(Math.max(.001,tips))
  J.east.scale.setScalar(Math.max(.001,tips))

  // These stay with the cradle so their landing places don't tilt with the shot.
  for(const s of [-1,1]) {
    const stone=s>0?J.pearl:J.pebble
    const a=1.26+orbit
    let u=s*.892*cos(a), v=1.74+s*.98*sin(a), z=s*.672*cos(a)
    if(lift<1) {
      const f=s>0?ease(0,.94,lift):ease(.29,1,lift)
      u=mix(-.3*s,u,f)-(s>0?.36:.2)*sin(Math.PI*f)
      v=mix(s>0?.492:.522,v,f)
      z=mix(.39,z,f)+(s>0?.81:.27)*sin(Math.PI*f)
    }
    if(fall>0) {
      const f=s>0?ease(0,.88,fall):ease(.02,.53,fall)
      u=mix(u,-.28*s,f)+(s>0?.36:.14)*sin(Math.PI*f)
      z=mix(z,.426,f)+(s>0?.923:.57)*sin(Math.PI*f)
      const bounce=s>0?ease(.88,.94,fall)-ease(.94,1,fall):ease(.56,.68,fall)-ease(.68,.89,fall)
      v=mix(v,s>0?.492:.522,f*f)+.09*bounce
    }
    u=mix(u,.733,pull)-spread*(s>0?.49:1.04)
    v=mix(v,1.455+s*.352,pull)+spread*(.142+s*(.55+.054*sin(w*2)))
    z=mix(z,.41,pull)+spread*.28+.095*sin(Math.PI*spread)+(s>0?.09:.624)*sin(Math.PI*pull)
    const land=s>0?sink*sink:sink
    u=mix(u,.475*s,land)
    v=mix(v,.586,land)+(s>0?.14:.05)*sin(Math.PI*land)
    z=mix(z,.632,land)+(s>0?.55:.35)*sin(Math.PI*land)+.17*sin(Math.PI*sink)
    if(clip==='dark'){
      const slide=s>0?e(.735,1.16):e(.53,.948)
      u-=s*(s>0?.375:.268)*slide
      v+=slide*slide*(s>0?.327:-.021)+(s>0?0:.01)*sin(Math.PI*slide)
      z+=s>0?.195*slide-.055*slide**4:-.346*slide
      stone.rotation.z=s*slide*3.2
    }else stone.rotation.z=orbit
    stone.position.set(u,v-.55,z)
  }
}

// View-facing cross section. All distances in metres, including the two pools
// of light, so neither the width nor the speed depends on the shot length.
export function makeBeam(T) {
  const group=new T.Group(), axis=new T.Vector3(1,0,0), dir=new T.Vector3()
  const uniforms={len:{value:1},time:{value:0},power:{value:0},moon:{value:new T.Color(light)}}
  const head=`
    uniform float len,time,power;
    uniform vec3 moon;
    varying vec2 p;
    varying float alpha;
  `
  const vertex=head+`
    void main(){
      vec4 origin=modelViewMatrix[3];
      vec3 along=modelViewMatrix[0].xyz;
      vec2 right=normalize(along.xy+vec2(.000001,0.));
      vec2 up=vec2(-right.y,right.x);
      float x,y;
      alpha=1.;
      #ifdef BURN
        origin.xyz+=along*len;
        p=position.xy;
        origin.xy+=power*(right*p.x+up*p.y);
        gl_Position=projectionMatrix*origin;
        return;
      #endif
      #ifdef DUST
        float id=position.z;
        float seed=fract(id*.618034);
        float speed=7.+7.*fract(id*.4781);
        float run=fract(seed+time*speed/len);
        float size=.022+.029*fract(id*.841);
        float drift=sin(id*33.1+time*2.7)*(.16+.27*seed);
        p=position.xy;
        x=run*len;
        y=drift*power;
        alpha=smoothstep(0.,.04,run)*(1.-smoothstep(.93,1.,run))*(.67+.33*sin(id+time*9.));
        origin.xy+=size*power*(right*p.x*(1.6+seed*2.)+up*p.y);
      #else
        x=mix(-1.,len+1.,position.x*.5+.5);
        y=position.y;
        p=vec2(x,y);
      #endif
      origin.xyz+=along*x;
      origin.xy+=up*y;
      gl_Position=projectionMatrix*origin;
    }
  `
  const fragment=head+`
    float bell(float v){return exp(-v*v);}
    float flare(vec2 q,float r){
      float a=length(q)/r;
      float rays=bell(q.y*32./r)*bell(q.x/r)+bell(q.x*29./r)*bell(q.y/r);
      return .85*bell(a*3.1)+.26*bell(a*1.35)+.67*rays;
    }
    void main(){
      #ifdef BURN
        float r=length(p);
        float wave=fract(time*2.35+.44);
        float ring=bell((r-.19-.57*wave)*38.)*(1.-wave);
        float rays=bell(p.y*18.)*bell(p.x*2.2)+bell(p.x*34.)*bell(p.y*1.65);
        float a=.83*ring+.77*rays+.4*bell(3.2*r)+bell(8.*r);
        gl_FragColor=vec4(mix(moon,vec3(1.),bell(5.*r)),min(1.,a)*power);
      #elif defined(DUST)
        float g=max(0.,1.-abs(p.x)-abs(p.y));
        gl_FragColor=vec4(moon,min(1.,g*3.)*alpha*power);
      #else
        float x=p.x, y=abs(p.y)/max(.001,power);
        float edge=min(x,len-x);
        float flow=fract(x*.181-time*1.9);
        float tide=bell(8.*(flow-.5));
        float w=.38+.07*tide+.026*sin(3.*x-time*12.);
        float core=1.-smoothstep(.038,.066,y);
        float shaft=core+.46*bell(y*8.)+.22*bell(y/w);
        shaft+=(.095+.26*tide)*bell((y-w*.68)*62.);
        shaft*=smoothstep(-.05,.05,edge);
        float r=.69*power+.001;
        float glow=flare(p,r*.87);
        gl_FragColor=vec4(mix(moon,vec3(1.),min(1.,core*step(.0,edge)+glow)),min(1.,shaft+glow)*power);
      #endif
      #include <colorspace_fragment>
    }
  `
  for(const pass of ['beam','dust','burn']) {
    const dust=pass==='dust', burn=pass==='burn'
    const pos=[], index=[]
    for(let i=0;i<(dust?68:1);i++) {
      const n=i*4
      pos.push(-1,-1,i, 1,-1,i, 1,1,i, -1,1,i)
      index.push(n,n+1,n+2,n,n+2,n+3)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setIndex(index)
    const mat=new T.ShaderMaterial({uniforms,defines:dust?{DUST:1}:burn?{BURN:1}:{},depthTest:!burn,vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending})
    const mesh=new T.Mesh(geo,mat)
    if(burn) mesh.renderOrder=10
    mesh.frustumCulled=false
    group.add(mesh)
  }
  return {group,update(from,to,t,k) {
    dir.subVectors(to,from)
    const distance=dir.length()
    group.visible=k>.001 && distance>.001
    if(!group.visible)return
    group.position.copy(from)
    group.quaternion.setFromUnitVectors(axis,dir.normalize())
    uniforms.len.value=distance
    uniforms.time.value=t
    uniforms.power.value=k
  }}
}

// Between shots the lids seal and the moon waxes from its sunward edge.
// The shell mesh and the rig share this vertical motion, in metres above look.
function moonLift(k,t,r) {
  const life=.011*Math.sin(tau*(t-1)/3.9)*Math.sin(Math.PI*k)
  const seated=.021+.175*ease(.06,1,k)+life
  const lift=ease(.055,.327,r)
  return mix(seated,.389,lift)-.049*ease(.327,.6,r)
}

export function refill(J,k,t,o={}) {
  const r=o.ready || 0
  // Keep the tilted rig inside the root-space shell during the rise.
  J.floatMoon.scale.setScalar(1-.175*ease(.84,1.22,t)*ease(.15,.95,k)*(1-ease(.112,.242,r)))
  if(r>=.6) return pose(J,'idle',0,o)
  // Follow the original recoil exactly until the exhausted eye starts to shut.
  pose(J,'spent',Math.min(1,t),o)
  J.halo.scale.setScalar(mix(J.halo.scale.x,.001,ease(0,.09,t)))
  if(t<=.39) return
  const shut=ease(.39,.92,t)
  const y=mix(J.floatMoon.position.y,moonLift(k,t,r),shut)
  J.floatMoon.position.y=J.beam.position.y=y
  J.floatMoon.rotation.z*=1-shut
  J.lid.rotation.z=J.lid.rotation.z*(1-shut)+1.61*ease(.111,.253,r)-.13*ease(.253,.45,r)
  J.jaw.rotation.z=J.jaw.rotation.z*(1-ease(.53,.98,t))-1.61*ease(.136,.281,r)+.09*ease(.281,.485,r)
  const lit=ease(.056,.174,r)
  J.halo.scale.setScalar(mix(J.halo.scale.x,1,lit))
  J.glint.scale.setScalar(mix(mix(J.glint.scale.x,.001,shut),1,lit))

  // The stones leave their resting places one at a time. The larger one
  // stays low, the smaller one follows the sunward horn into its orbit.
  const roll=ease(.91,1.54,t)
  const a=1.26
  const low=ease(.27,.96,k)*roll
  const trail=ease(.14,.57,r)
  J.pebble.position.set(
    mix(mix(J.pebble.position.x,-.18,low),-.892*Math.cos(a),trail),
    mix(mix(J.pebble.position.y,.086,low),1.19-.98*Math.sin(a),trail),
    mix(mix(J.pebble.position.z,.32,low*low),-.672*Math.cos(a),trail))
  const climb=ease(.09,.965,k)*roll
  const arc=Math.PI*climb
  const launch=ease(.044,.54,r)
  const u=mix(.475,.93,climb)+.365*Math.sin(arc)
  const v=.586+1.61*climb
  const z=mix(.632,.073,climb)-.295*Math.sin(arc)
  J.pearl.position.set(
    mix(mix(J.pearl.position.x,u,roll),.892*Math.cos(a),launch),
    mix(mix(J.pearl.position.y,v-.55,roll),1.19+.98*Math.sin(a),launch)+.19*Math.sin(Math.PI*launch),
    mix(mix(J.pearl.position.z,z,roll),.672*Math.cos(a),launch))
}

export function makeRefill(T) {
  const group=new T.Group()
  const uniforms={
    phase:{value:0}, shade:{value:0}, release:{value:0},
    pulse:{value:0}, moon:{value:new T.Color(light)}
  }
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec3 normalView;
      varying vec3 sight;
      void main(){
        normalView=normalMatrix*normal;
        vec4 v=modelViewMatrix*vec4(position,1.);
        sight=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float phase,shade,release;
      uniform vec3 moon;
      varying vec3 normalView;
      varying vec3 sight;
      float hollow(vec2 p,vec2 c,vec2 radii){
        vec2 local=(p-c)/radii;
        float d=length(local);
        float shade=1.-smoothstep(.74,.92,d);
        float lip=1.-smoothstep(.08,.2,abs(d-.90));
        return (.18+.105*local.y)*shade-.105*lip;
      }
      void main(){
        vec3 N=normalize(normalView), V=normalize(sight);
        vec3 U=normalize(cross(vec3(0.,1.,0.),V));
        vec2 p=vec2(dot(N,U),dot(N,cross(V,U)));
        float radius=length(p);
        float front=max(0.,dot(N,V));
        // At every latitude, k of the chord is lit. The projected lit
        // area therefore follows k even close to new or full moon.
        vec2 q=mat2(.978,.208,-.208,.978)*p/.92;
        float line=q.x-(1.-2.*phase)*sqrt(max(0.,1.-q.y*q.y));
        float w=max(.006,.55*fwidth(line));
        float sun=smoothstep(-w,w,line);
        float rim=smoothstep(.907,.94,radius);
        float daylight=clamp(.20+.58*front+.40*p.y-.19*p.x,0.,1.);
        vec3 slate=mix(vec3(.005,.012,.030),vec3(.042,.10,.197),daylight);
        slate+=moon*.057*exp(-abs(line)*12.);
        vec3 face=moon*(.38+.55*front+.21*p.y)+vec3(.11,.096,.065);
        face+=moon*.21*smoothstep(.72,.925,radius);
        float seaA=hollow(p,vec2(.34,.36),vec2(.176,.154));
        float seaB=hollow(p,vec2(.54,.18),vec2(.075,.067));
        float seaC=hollow(p,vec2(-.37,-.34),vec2(.23,.185));
        face*=1.-seaA-seaB-.66*seaC;
        face+=vec3(.19,.16,.12)*exp(-abs(line)*17.);
        vec3 color=mix(slate,face,sun);
        color=mix(color,vec3(.008,.022,.051),rim);
        // The full face thins into a flash, opening first at the pupil.
        float reveal=length(p-vec2(.34,-.03));
        float keep=smoothstep(-.35,.35,reveal-mix(-.36,1.72,release));
        color=mix(color,moon,smoothstep(.0,.35,release));
        gl_FragColor=vec4(color,shade*keep);
        #include <colorspace_fragment>
      }`
  })
  const shell=new T.Mesh(new T.SphereGeometry(.753,36,20),material)
  shell.renderOrder=2
  group.add(shell)
  const aura=new T.Mesh(new T.PlaneGeometry(3.2,3.2),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        vec4 v=modelViewMatrix[3];
        v.xy+=p;
        v.z+=.77;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform vec3 moon;
      uniform float pulse;
      varying vec2 p;
      void main(){
        float d=length(p);
        float x=(d-.42-1.11*pulse)/(.26+.18*pulse);
        float y=(d-.60-.97*pulse)/(.045+.035*pulse);
        float gleam=.82*exp(-4.*d*d)*(1.-smoothstep(.0,.58,pulse));
        float wave=.32*exp(-x*x)+.34*exp(-y*y)*smoothstep(.05,.81,abs(p.y));
        float a=sin(3.14159265*pulse)*(wave+gleam)*(1.-smoothstep(1.33,1.60,d));
        gl_FragColor=vec4(moon,a);
        #include <colorspace_fragment>
      }`
  }))
  aura.renderOrder=3
  group.add(aura)
  return {group,update(k,t,ready=0) {
    group.position.y=1.4+moonLift(k,t,ready)
    uniforms.phase.value=k
    uniforms.shade.value=ease(.63,.98,t)
    uniforms.release.value=ease(.09,.249,ready)
    uniforms.pulse.value=ease(.09,.555,ready)
    // During the solid phase the stone also occludes the glasshouses.
    // Avoid writing depth while either edge of the transition is translucent.
    const solid=t>=.98 && ready<=.09
    material.depthWrite=solid
    material.transparent=!solid
    shell.visible=t>.63 && ready<.249
    aura.visible=ready>.09 && ready<.555
  }}
}
