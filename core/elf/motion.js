const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos
function ease(a,b,t){
  const u = Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const beat = (a,b,c,t) => ease(a,b,t)-ease(b,c,t)
export const clips = {
  idle:{time:4,loop:true}, come:{time:1}, go:{time:.8}, fly:{time:5,loop:true},
  point:{time:.5}, 'point-loop':{time:4.6,loop:true}, happy:{time:2.1}, warn:{time:1.6,loop:true}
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
  const u=o.clock ?? t, down=o.down ?? 0
  const p=o.point ?? (clip==='point-loop' ? 1 : clip==='point' ? ease(0,.5,t) : 0)
  const warn=o.warn ?? (clip==='warn' ? 1 : 0)
  const joy=o.happy ?? (clip==='happy' ? sin(Math.PI*t/clips.happy.time)**2 : 0)
  const glance=p*(o.glance ?? beat(1.34,2,2.77,t))
  const breath=sin(u*1.32-.38), drag=sin(u*1.32-.96)
  const come=clip==='come', go=clip==='go'
  const open=come ? t/clips.come.time : go ? 1-t/clips.go.time : 1
  const unfold=ease(.16,.76,open), tuck=1-ease(.18,1,open)

  // Project the road onto the shoulders so the loose ends keep trailing through a turn.
  const turn=side*(.57+.095*p)
  const along=cos(yaw+turn), across=sin(yaw+turn)
  const glide=o.glide ?? (clip==='fly' ? (o.speed ?? 1)*side : 0)
  const trail=o.trail ?? glide, f=glide*along, lag=trail*along, rise=o.rise ?? 0
  const tilt=.06*p-.17*f+.07*joy-.18*warn-.25*tuck+.021*breath
  body.rotation.set(.17*glide*across,turn,tilt,'YXZ')
  body.position.set(-.17*p-.11*f,.016*breath-.024*p,0)
  head.rotation.set(0,-side*(.79-.32*p+.32*glance-.08*warn),
    .047-.26*tilt-(p-.9*glance)*(.13+.55*down)+.13*joy+.033*breath-.22*tuck+.12*warn)
  const blink=beat(2.26,2.355,2.52,u%5.3)*(1-joy)
  const close=Math.max(blink,joy,tuck)
  eyes.scale.y=1-.995*close
  J.lids.scale.setScalar(Math.max(.001,ease(.68,.94,close)))
  J.expression.scale.setScalar(Math.max(.001,1-warn))
  J.concern.scale.setScalar(Math.max(.001,warn))
  J.browR.rotation.x=.32*warn-.068*glance
  J.browL.rotation.x=-J.browR.rotation.x
  knot.rotation.x=-.22*trail*across
  knot.rotation.z=.09*drag+.22*lag-.09*joy+.1*rise
  mantle.rotation.z=-.109-.09*drag-.38*lag+2.668*warn-.14*joy+.65*tuck+.12*rise
  mantle.rotation.x=.38*trail*across
  mantle.rotation.y=-.086*warn
  mantle.scale.setScalar(1-.15*warn)
  legR.rotation.z=.038-.24*lag-.075*drag-.16*joy-.42*tuck+.09*rise
  legL.rotation.z=-.069-.41*lag+.06*drag+.12*joy+.32*tuck-.07*rise
  legR.rotation.x=.24*trail*across
  legL.rotation.x=.41*trail*across
  free.rotation.z=-.38-.36*lag+.054*breath+1.64*joy+1.46*warn+1.2*tuck
  free.rotation.y=.77*warn
  free.scale.x=1+.23*warn

  // Aim along the line from fist to globe, including the offset of the hook.
  const steep=ease(.78,1.4,down)
  const x=.429-.108*p+.055*steep*p-.168*warn
  const y=-.09+.06*f*(1-p)+.106*joy-.022*p+.089*steep*p+.012*breath-.074*warn
  const z=-.135-.064*p-(.088+.087*sin(yaw)**2)*(1-p-warn)
  grip.position.set(x,y,z)
  const reach=Math.hypot(x,z+.135)
  arm.rotation.y=-Math.atan2(z+.135,x)
  arm.rotation.z=Math.atan2(y-.04,reach)
  arm.scale.x=Math.hypot(y-.04,reach)/.409
  const slide=(.078+.068*steep)*p-.1*joy-.137*warn
  wood.position.y=slide
  grip.rotation.z=(-.012+.021*breath)*(1-p)-.36*joy+.12*warn+
    p*(-Math.atan2(.714+slide,.13)-down-tilt)

  // The lamp bud is the first thing to open, and the last to disappear.
  const size=Math.max(.001,unfold), lamp=Math.max(.001,ease(0,.194,open))
  body.scale.setScalar(size)
  J.glass.scale.setScalar(lamp/size)
  J.lit.scale.setScalar(lamp)
  body.position.x+=.094*(1-unfold)
  body.position.y+=.14*(1-unfold)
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
