const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos
function ease(a,b,t){
  const u = Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const beat = (a,b,c,t) => ease(a,b,t)-ease(b,c,t)
export const clips = {
  idle:{time:4,loop:true}, come:{time:1}, go:{time:.8}, fly:{time:1,loop:true},
  point:{time:.5}, 'point-loop':{time:3,loop:true}, happy:{time:1.2}, warn:{time:1.6,loop:true}
}
export const light = '#fff5bf'

export function pose(J,clip,t,o={}){
  const R = o.rest
  for(const name in R){
    if(name==='base') continue
    const a=R[name].at,j=J[name]
    j.position.set(a[0],a[1],a[2])
    j.scale.setScalar(1)
    j.rotation.set(0,0,0,'YXZ')
  }
  const {body,head,arm,free,wood,grip,eyes,knot,mantle,legR,legL} = J
  // Both garden facings are three-quarter views. Open the presenting
  // shoulder into profile, keeping a three-quarter view of the face.
  let yaw = 0
  for(let root=body.parent;root;root=root.parent) yaw+=root.rotation.y
  const side = -sin(2*yaw)
  const idle=clip==='idle', pointing=clip==='point-loop', warn=clip==='warn'
  const f=clip==='fly' ? (o.speed ?? 1) : 0, wave=sin(TAU*t)*f, drag=sin(TAU*(t-.21))*f
  const point=clip==='point', down=o.down ?? 0
  const p=pointing ? 1 : point ? ease(.076,.426,t) : 0
  const look=pointing ? 1 : point ? ease(0,.27,t) : 0
  const shift=point ? ease(.016,.348,t) : p
  const swing=point ? beat(.087,.281,.425,t) : 0
  const cock=point ? beat(0,.08,.23,t) : 0
  const glance=pointing ? ease(1.34,1.81,t)-ease(2.16,2.77,t) : 0
  const joy=clip==='happy'
  const jump=joy ? beat(.14,.525,1.086,t) : 0
  const spring=joy ? beat(0,.146,.34,t) : 0
  const cheer=joy ? beat(.235,.54,.99,t) : 0
  const lag=joy ? beat(.31,.731,1.2,t) : 0
  const w=warn ? sin(TAU*t/1.6) : 0
  const alert=warn ? beat(.064,.239,.55,t)+.68*beat(.56,.71,1,t) : 0
  const breath=idle ? sin(t*TAU/4) : pointing ? sin(t*TAU/3)*.51 : 0
  const come=clip==='come', go=clip==='go'
  const unfold=come ? ease(.16,.762,t) : go ? 1-ease(.243,.682,t) : 1
  const opened=come ? ease(.34,1,t) : go ? 1-ease(.16,.585,t) : 1
  const bow=go ? beat(0,.21,.56,t) : 0
  const settle=come ? beat(.461,.742,1,t) : 0
  const tuck=1-opened
  const tilt=.075*p-.69*f+.061*wave+.15*jump-.16*spring-(warn ? .31-.119*alert : 0)-.36*tuck-.16*bow
  const turn=side*(.57+.095*p-.32*f)
  body.rotation.set(0,turn,tilt,'YXZ')
  body.position.set(-.363*shift-.354*f-.086*jump,
    .041*breath+.031*wave+.201*jump-.073*spring+.052*alert-.041*p+.053*settle+(warn ? .035 : 0),0)
  head.rotation.set(0,-side*(.793-.32*look+.32*glance-.47*f),
    .047-.13*tilt-look*(.13+.55*down)*(1-.9*glance)+.36*f+.192*cheer-.2*spring
    +.025*breath-.395*bow-.31*tuck+(warn ? .14+.16*alert : 0))
  const blink=idle ? beat(2.26,2.345,2.48,t) : 0
  const close=Math.max(blink,Math.min(1,cheer*1.35),tuck,bow)
  eyes.scale.y=1-.995*close
  J.lids.scale.setScalar(Math.max(.001,ease(.68,.94,close)))
  J.expression.scale.setScalar(warn ? .001 : 1)
  J.concern.scale.setScalar(warn ? 1 : .001)
  J.browR.rotation.x=warn ? .29+.11*alert : -.068*glance
  J.browL.rotation.x=-J.browR.rotation.x
  knot.rotation.z=.092*breath+.24*f-.124*drag-.17*lag+.18*settle
  mantle.rotation.z=-.109-.072*breath-.46*f+.129*drag+(warn ? 2.363+.057*w : 0)-.32*lag+.75*tuck
  legR.rotation.z=.038-.15*f-.075*breath-.58*lag-.52*tuck
  legL.rotation.z=-.069-.407*f+.06*breath+.21*lag+.39*tuck
  free.rotation.z=-.38-.63*f+.054*breath+1.79*cheer+(warn ? 1.46+.085*w : 0)+1.4*tuck
  if(warn) {
    // Cup the lamp from below, with the turned hem above the glove.
    mantle.rotation.z+=.305
    mantle.rotation.y=-.086
    mantle.scale.setScalar(.85)
    free.rotation.y=.77
    free.scale.x=1.23
  }

  // Aim along the line from fist to globe, including the offset of the hook.
  const steep=ease(.78,1.4,down)
  const x=.429-.108*p+.055*steep*p-.085*swing-.108*f-(warn ? .168 : 0)
  const y=-.09+.142*f+.106*cheer-.022*p+.089*steep*p+.012*breath-(warn ? .074 : 0)
  const z=-.135-.064*p-(.088+.087*sin(yaw)**2)*(1-p)*(1-f)*(warn ? 0 : 1)
  grip.position.set(x,y,z)
  const reach=Math.hypot(x,z+.135)
  arm.rotation.y=-Math.atan2(z+.135,x)
  arm.rotation.z=Math.atan2(y-.04,reach)
  arm.scale.x=Math.hypot(y-.04,reach)/.409
  const slide=(.078+.068*steep)*p-.063*f-.184*jump-.099*swing-(warn ? .137 : 0)
  wood.position.y=slide
  grip.rotation.z=-.012+.021*breath*(1-p)+.12*cock-.46*cheer+
    p*(-Math.atan2(.714+slide,.13)-down+.012-tilt)+f*(-.544+.058*wave)+(warn ? .12-.077*alert : 0)

  // The lamp bud is the first thing to open, and the last to disappear.
  const size=Math.max(.001,unfold+.048*settle)
  const lamp=come ? ease(0,.194,t) : go ? 1-ease(.633,.8,t) : 1
  body.scale.setScalar(size)
  J.glass.scale.setScalar(Math.max(.001,lamp)/size)
  J.lit.scale.setScalar(Math.max(.001,lamp))
  if(come || go){
    body.position.x+=.094*(1-unfold)
    body.position.y+=.19*(1-unfold)
  }
}

export const flight={
  time:d=>.48+d*.073,
  at(d,k){
    const dip=beat(0,.107,.253,k), arc=beat(.135,.488,.939,k)
    return {k:ease(.06,.983,k),up:Math.min(d*.1,.84)*(arc-.15*dip-.066*beat(.819,.924,1,k)),
            lean:.106*dip-.097*beat(.12,.292,.63,k)+.128*beat(.64,.855,1,k)}
  }
}

// One travelling thread with seed-like beads and one pool of light.
// The strip is expanded in view space to stay legible in the side camera.
export function makeLight(T){
  const group=new T.Group()
  const u={a:{value:new T.Vector3()},b:{value:new T.Vector3()},time:{value:0},reach:{value:0}}
  const common=`
    uniform vec3 a,b;
    uniform float time,reach;
    varying vec2 v;
  `
  const paints=`
    vec3 warm=vec3(1.,.80,.34);
    vec3 rim=vec3(.01,.12,.143);
    vec3 core=vec3(1.,.99,.84);
  `
  function draw(vertex,fragment){
    const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:common+vertex,fragmentShader:common+paints+fragment})
    const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material)
    mesh.frustumCulled=false
    group.add(mesh)
  }
  draw(`
    void main(){
      vec4 f=viewMatrix*vec4(a,1.), g=viewMatrix*vec4(b,1.);
      vec2 d=g.xy-f.xy;
      vec2 n=vec2(-d.y,d.x)/max(.001,length(d));
      vec4 p=mix(f,g,uv.x);
      p.xy+=n*position.y*.51;
      v=position.xy+vec2(.5,0.);
      gl_Position=projectionMatrix*p;
    }`,`
    void main(){
      float t=v.x;
      float y=v.y-.19*sin(3.141593*t);
      float pulse=fract(t*4.-time*(2./3.));
      float r=length(vec2((pulse-.5)*.65,y*.75));
      float pearl=1.-smoothstep(.094,.133,r);
      float thread=1.-smoothstep(.039,.081,abs(y));
      float mask=smoothstep(.03,.14,t)*(1.-smoothstep(.94,1.,t));
      float k=smoothstep(t-.07,t+.1,reach);
      float bright=1.-smoothstep(.059,.089,r);
      vec3 color=mix(rim,warm,max(bright, .88*(1.-smoothstep(.008,.04,abs(y)))));
      color=mix(color,core,1.-smoothstep(.016,.043,r));
      gl_FragColor=vec4(color,max(.86*thread,pearl)*mask*k);
    }`)
  draw(`
    void main(){
      vec4 p=viewMatrix*vec4(b,1.);
      p.xy+=position.xy*vec2(.99,.44)*(.89+.11*sin(time*4.1887902));
      p.z+=.048;
      v=position.xy*2.;
      gl_Position=projectionMatrix*p;
    }`,`
    void main(){
      float r=length(v);
      float edge=abs(r-.64);
      float band=1.-smoothstep(.133,.242,edge);
      float fill=1.-smoothstep(.0,1.,r);
      vec3 color=mix(rim,warm,1.-smoothstep(.029,.104,edge));
      gl_FragColor=vec4(mix(color,warm,fill*.43),max(band*.98,fill*.42)*smoothstep(.72,1.,reach));
    }`)
  return {group,update(s){
    group.visible=s.k>.01
    u.a.value.copy(s.tip)
    u.b.value.copy(s.to)
    u.time.value=s.clip==='point' ? s.t-.5 : s.t
    u.reach.value=s.k
  }}
}

// Both the painted shell and the expanded ink hull need the same rest-space
// falloff. The cape curves back at the sides, so follow its elliptical hem.
export function dress(figure, T) {
  const joint = name => figure.joints.findIndex(j => j.name === name).toFixed(1)
  const varying = 'varying vec4 ghostRest; varying float ghostFold;\n'
  const coverage = `
    vec3 rest = ghostRest.xyz;
    float bone = ghostRest.w;
    float alpha = 1.;
    if (abs(bone-${joint('mantle')}) < .5) {
      float r = length(vec2(rest.x+.143, rest.z*1.27));
      alpha = smoothstep(.028,.313,.50-r+.68*(rest.y+.33));
      // In Warn the far corner wraps around the fist. Fade both wings
      // together, measured from the clasp instead of along the curved hem.
      float fromClasp = length(rest-vec3(0.,.08,0.));
      alpha *= 1. - ghostFold * smoothstep(.215,.362,fromClasp);
    }
    if (abs(bone-${joint('legR')}) < .5 || abs(bone-${joint('legL')}) < .5)
      alpha = smoothstep(-.655,-.287,rest.y);
    // Even the vanishing edge occludes its own lining in the depth pass.
  `
  // Use the garden's existing sun strength, shared by the body and ink.
  // Leave daytime and snowy scenes on the original colour path.
  const nightInk = `
    gl_FragColor.rgb = mix(gl_FragColor.rgb,vec3(.39,.72,.98),nightLift);
  `
  const blue = `
    if (abs(bone-${joint('lit')}) > .5) {
      vec3 paint = diffuse * vColor.rgb;
      float rim = 1. - clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.);
      float frost = rim*rim*smoothstep(.03,.38,paint.b);
      vec3 moon = gl_FragColor.rgb * vec3(.46,.51,.55) + paint*.76;
      moon += frost * vec3(.118,.237,.28);
      // Keep facial features and the lamp untouched. Raise the darker
      // cloth and pole more than the pale collar, with a narrow ice rim.
      if (nightLift > 0. && (bone < ${joint('head')} - .5 || (bone > ${joint('knot')} + .5 && bone < ${joint('glass')} - .5))) {
        // Separate the sleeve crossing the tunic from the hand on the staff.
        vec3 lift = vec3(.044,.144,.316);
        if (bone > ${joint('arm')} - .5) lift = vec3(.087,.245,.415);
        if (abs(bone-${joint('wood')}) < .5) lift = vec3(.193,.44,.662);
        else lift *= mix(.5,1.,smoothstep(.12,.37,paint.b));
        lift = mix(lift,vec3(.064,.107,.094),smoothstep(.20,.57,paint.g));
        lift += rim*rim * vec3(.185,.25,.31);
        moon += nightLift * diffuse * lift;
      }
      // Soften the painted detail into a single blue at the misty ends.
      float mist = 1. - smoothstep(.02,.93,alpha);
      moon = mix(moon, diffuse * vec3(.14,.41,.92), mist*.94);
      gl_FragColor.rgb = min(moon, vec3(.79,.94,.995));
    }
  `
  function layer(mesh, ink) {
    const mat = mesh.material
    const compile = mat.onBeforeCompile
    const key = mat.customProgramCacheKey() + '-ghost'
    if (ink) mat.color.set('#102d69')
    mat.transparent = true
    mat.forceSinglePass = true
    // Draw the solid parts first. In Warn the hem crosses the staff, so
    // drawing depth for the entire character first would cut a hole in it.
    const depth = mat.clone()
    const mist = ink ? mat : mat.clone()
    mist.color = mat.color
    mist.depthWrite = false
    mist.depthFunc = T.EqualDepth
    depth.depthWrite = true
    depth.depthFunc = T.LessEqualDepth
    depth.colorWrite = false
    if (!ink) {
      mat.depthWrite = true
      mat.defines = {...mat.defines, GHOST_SOLID:1}
      mist.defines = {...mist.defines, GHOST_MIST:1}
      depth.defines = {...depth.defines, GHOST_MIST:1}
    }
    for (const material of ink ? [mat,depth] : [mat,mist,depth]) {
      material.onBeforeCompile = function(shader, renderer) {
        compile.call(this,shader,renderer)
        const main = /void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/
        const attr = /attribute\s+vec4\s+_kj\b/.test(shader.vertexShader) ? '' : 'attribute vec4 _kj;\n'
        // Each triangle belongs to one joint. Cull the other set before
        // skinning rather than shading the whole character three times.
        shader.vertexShader = attr + varying + shader.vertexShader.replace(main, `
          void main(){
            ghostRest = vec4(position, _kj.y);
            ghostFold = 0.;
            if (abs(_kj.y-${joint('mantle')}) < .5) {
              // Only the raised cape has its local up direction inverted.
              vec3 up = getBoneMatrix(skinIndex.x)[1].xyz;
              ghostFold = smoothstep(.1,.45,-up.y / max(.0001,length(up)));
            }
            bool softPart = abs(_kj.y-${joint('mantle')}) < .5 ||
                            abs(_kj.y-${joint('legR')}) < .5 ||
                            abs(_kj.y-${joint('legL')}) < .5;
            #ifdef GHOST_SOLID
              if (softPart) { gl_Position = vec4(2.,2.,2.,1.); return; }
            #endif
            #ifdef GHOST_MIST
              if (!softPart) { gl_Position = vec4(2.,2.,2.,1.); return; }
            #endif
          `)
        shader.uniforms.ghostSun = shader.uniforms.uSunLum
        shader.fragmentShader = varying + 'uniform float ghostSun;\n' + shader.fragmentShader.replace(main,
          'void gardenMain() {') + `
          void main(){
            ${coverage}
            gardenMain();
            float nightLift = 1. - smoothstep(.92,1.90,ghostSun);
            ${ink ? nightInk : blue}
            gl_FragColor.a = ${ink ? 'alpha * alpha' : 'alpha'};
          }`
      }
      material.customProgramCacheKey = () => key
      material.needsUpdate = true
    }
    // Children inherit the original transform, skeleton, LOD and camera layer.
    function pass(material,order) {
      const m = new T.SkinnedMesh(mesh.geometry,material)
      m.layers.mask = mesh.layers.mask
      m.bindMode = mesh.bindMode
      m.bind(mesh.skeleton,mesh.bindMatrix)
      m.frustumCulled = mesh.frustumCulled
      m.matrixAutoUpdate = false
      m.renderOrder = order
      mesh.add(m)
      return m
    }
    mesh.renderOrder = ink ? 21 : 19
    const nearest = pass(depth,20)
    const blend = ink ? null : pass(mist,21)
    let geometry = mesh.geometry
    Object.defineProperty(mesh,'geometry',{
      get:()=>geometry,
      set:g=>{
        geometry = nearest.geometry = g
        if (blend) blend.geometry = g
      }
    })
  }
  for(const mesh of figure.meshes) layer(mesh,false)
  for(const [ink] of figure.look.hulls) layer(ink,true)
}
