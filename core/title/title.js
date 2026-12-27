import {boots} from './pose.js'
import {alive} from './alive.js'
import {shootingStars} from './stars.js'
export const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -3 723 106" fill="#ffedcc" fill-rule="evenodd"><g transform="translate(0 0)"><path d="M0 100V32C0 11 11 0 32 0H56V6Q56 16 46 16H33Q19 16 19 32V42H50V48Q50 58 40 58H19V84H57V90Q57 100 47 100Z"/></g>
<g transform="translate(68 0)"><path d="M0 100V20Q0 0 19 0V84H55V90Q55 100 45 100Z"/></g>
<g transform="translate(131 0)"><path d="M0 100V32C0 11 11 0 32 0H56V6Q56 16 46 16H33Q19 16 19 32V42H50V48Q50 58 40 58H19V84H57V90Q57 100 47 100Z"/></g>
<g transform="translate(194 0)"><path d="M0 0H8Q20 0 22 12L36 76L51 12Q53 0 65 0H72L47 101H25Z"/></g>
<g transform="translate(268 0)"><path d="M0 100V32C0 11 11 0 32 0H56V6Q56 16 46 16H33Q19 16 19 32V42H50V48Q50 58 40 58H19V84H57V90Q57 100 47 100Z"/></g>
<g transform="translate(336 0)"><path d="M0 100V21Q0 0 18 0L52 63V19Q52 0 70 0V100H51L18 40V100Z"/></g>
<g transform="translate(417 0)"><path d="M0 100V32C0 11 11 0 32 0H56V6Q56 16 46 16H33Q19 16 19 32V42H50V48Q50 58 40 58H19V100Z"/></g>
<g transform="translate(477 0)"><path fill="#e07f3a" d="M16.5 50a35 35 0 1 0 70 0a35 35 0 1 0 -70 0Z"/><path fill="#f7ad4e" d="M26 53.4a25.5 25.5 0 1 0 51 0a25.5 25.5 0 1 0 -51 0Z"/><path fill="#ffdf98" d="M35.5 56.8a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z"/><path d="M0 50a51.5 51.5 0 1 0 103 0a51.5 51.5 0 1 0 -103 0ZM17.1 50a34.4 34.4 0 1 0 68.8 0a34.4 34.4 0 1 0 -68.8 0Z"/></g>
<g transform="translate(591 0)"><path d="M0 100V20Q0 0 19 0V84H55V90Q55 100 45 100Z"/></g>
<g transform="translate(654 0)"><path d="M0 100V25Q0 0 25 0H30C54 0 69 14 69 38V62C69 86 54 100 30 100Z M19 27V84H29C43 84 50 76 50 62V38C50 24 43 16 30 16Q19 16 19 27Z"/></g>
</svg>`
export const mark = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffc15e" d="M1 22a21 21 0 0 1 21-21v21Z"/><path fill="none" stroke="#142342" stroke-width="2" d="M10 22a12 12 0 0 1 12-12M6 6l16 16"/></svg>`
export const leave = 1.6
export const models = []

// The glasshouse. Turned cornices, a ribbed lantern roof and a little cupola.
// The warm glass and its cast-iron tracery use the same local coordinates.
function lantern(T,opening) {
  const house = new T.Group()
  const bronze = new T.MeshStandardMaterial({color:0x384459,metalness:.4,roughness:.43})
  const gilt = new T.MeshStandardMaterial({color:0xb87837,metalness:.18,roughness:.78})
  const stone = new T.MeshStandardMaterial({color:0x928e95,roughness:.94})
  function mesh(geo,mat){
    const m = new T.Mesh(geo,mat)
    house.add(m)
    return m
  }
  function lathe(profile,mat){
    mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96),mat)
  }
  lathe([[2.56,-.1],[2.56,.135],[2.52,.16],[2.31,.16],[2.31,.28],[2.27,.31],[2.08,.31],[2.08,.43],[2.03,.46],[1.96,.46]],stone)
  lathe([[2,1.83],[2.07,1.87],[2.07,1.95],[2.12,2],[2.12,2.04],[1.94,2.07]],bronze)
  lathe([[2.08,1.94],[2.08,1.97],[2.11,1.99]],gilt)
  const roof = [[2,.42],[2,1.9],[2,2]]
  for(let i=1;i<=20;i++){
    const a=1.415*i/20
    roof.push([2*Math.cos(a),2+1.53*Math.sin(a)])
  }
  lathe(roof,new T.ShaderMaterial({
    uniforms:{opening},
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p; uniform float opening;
      float hash(vec2 p){return fract(sin(dot(p,vec2(37.1,81.7)))*2145.67);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float line(float d,float w){float a=max(.001,fwidth(d)*.54);return 1.-smoothstep(w-a,w+a,abs(d));}
      // Curved leaves behind the glass, in small fans on either side.
      float plant(vec2 p,float seed){
        float leaf=0.;
        for(int i=0;i<7;i++){
          float id=float(i), a=(id-3.)*.45;
          float size=.64+.43*hash(vec2(id,seed));
          vec2 d=vec2(sin(a),cos(a));
          float t=dot(p,d)/size;
          float width=.096*sqrt(max(0.,4.*t*(1.-t)));
          float off=dot(p,vec2(d.y,-d.x))-.23*a*t*t;
          leaf=max(leaf,(1.-smoothstep(width,width+.013,abs(off)))*step(.001,width));
        }
        return leaf;
      }
      void main(){
        float angle=atan(p.x,p.z), u=angle*5.092958; // 32 meridians
        float y=p.y, x=(fract(u*.5+.5)-.5)*.7854;
        float h=y-1.42;
        float r=length(vec2(x,max(0.,h)));
        float shaft=abs(fract(u*.5+.5)-.5);
        float b=line(.5-shaft,.034);
        float bars=max(line(x,.012),line(h,.018));
        bars=max(bars,line(y-.76,.012));
        if(h>0.){
          bars=max(bars,line(abs(x)-h,.012));
          bars=max(bars,line(r-.168,.012));
        }
        bars=max(bars,line(r-.351,.022));
        float n=noise(p.xy*3.)*.45+noise(p.xy*9.)*.3+noise(p.xy*23.)*.25;
        float k=exp(-angle*angle*1.58);
        float centre=exp(-2.2*angle*angle-1.6*(y-.74)*(y-.74));
        vec3 glow=mix(vec3(.29,.084,.028),vec3(1.02,.405,.071),k*.61+.39*n);
        glow+=vec3(1.7,1.,.34)*centre;
        glow*=.73+.41*n;
        if(y>1.92){
          float t=atan((y-2.)/1.53,length(p.xz)*.5)*3.2;
          bars=max(line(fract(u+.5)-.5,.034),line(fract(t+.5)-.5,.046));
          glow=mix(vec3(.81,.324,.08),vec3(.038,.085,.177),smoothstep(1.83,3.27,y+.45*n-.19));
          glow*=.38+.53*k+.38*hash(vec2(floor(u),floor(t)));
          glow+=vec3(.07,.105,.15)*smoothstep(2.8,3.52,y)*n;
        }
        // Low shadows behind the glass. The central double door has
        // a taller bronze reveal, a fanlight and paired brass handles.
        if(y<1.92){
          float entry=1.-step(.19635,abs(angle));
          if(entry<.5){
            float side=sign(angle);
            vec2 herb=vec2(abs(angle)*2.,y-.42);
            float leaves=plant((herb-vec2(.88,.02))*vec2(1.67,1.28+side*.21),side*5.);
            leaves=max(leaves,plant((herb-vec2(1.93,0.))*vec2(1.4,1.12-side*.19),side*7.));
            glow*=mix(1.,.105,leaves);
            glow*=.71+.38*hash(vec2(floor(u),floor(y*2.)));
          }else{
            glow+=vec3(.26,.17,.06);
            // The fan and both leaves slide clear of a single arched reveal.
            float edge=abs(x)-.35*opening;
            float gap=smoothstep(.0,.04,opening)*(1.-smoothstep(-.009,.009,edge))*(1.-smoothstep(.315,.331,r));
            if(h<-.018){
              bars=max(line(edge,.013),line(y-.76,.012));
              bars=max(bars,line(length(vec2(edge-.06*(1.-opening),y-.99)),.021));
            }
            if(opening>0.){
              // A second bay beyond the threshold, with a warm stone floor.
              vec2 inner=vec2(x,h+.23);
              float arch=length(vec2(inner.x,max(inner.y,0.)));
              float floorY=.51+.44*abs(x);
              float floorShade=1.-smoothstep(floorY,floorY+.022,y);
              vec3 interior=mix(vec3(2.05,1.32,.56),vec3(.98,.42,.095),smoothstep(.09,.34,arch));
              interior*=1.-.39*line(arch-.224,.012);
              interior+=vec3(.62,.44,.28)*exp(-14.*dot(inner,inner));
              interior*=1.-.55*plant(vec2((x+.305)*5.,(y-.55)*2.1),2.);
              interior*=1.-.48*plant(vec2((x-.30)*5.,(y-.55)*2.9),4.);
              interior=mix(interior,vec3(.86,.43,.115)+vec3(.69,.49,.28)*exp(-42.*x*x),floorShade);
              glow=mix(glow,interior,gap);
              bars*=1.-gap;
            }
            bars=max(bars,line(r-.36,.034));
          }
        }
        vec3 iron=mix(vec3(.015,.021,.036),vec3(.046,.025,.02),k);
        gl_FragColor=vec4(mix(glow,iron,max(b,bars)),1.);
      }`
  }))
  lathe([[.29,3.47],[.35,3.52],[.35,3.58],[.25,3.61],[.25,3.79],[.32,3.8],[.22,3.92],[.10,3.97],[.03,4.12],[0,4.17]],bronze)
  lathe([[.26,3.62],[.26,3.76]],new T.MeshBasicMaterial({color:0xffbf5c}))
  mesh(new T.SphereGeometry(.067,10,8),gilt).position.y=4.09
  const posts=new T.InstancedMesh(new T.CylinderGeometry(.036,.054,1.48,8),bronze,16)
  for(let i=0;i<16;i++){
    let a=(i+.5)*Math.PI/8
    posts.setMatrixAt(i,new T.Matrix4().makeTranslation(2*Math.sin(a),1.16,2*Math.cos(a)))
  }
  house.add(posts)
  return house
}

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// Rehang the two existing ribbons along a common curve. Cloth and
// embroidery share the mapping. The source rig remains untouched.
function scarf(T,sella){
  const copies=new Map()
  sella.root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh || !['cloth','line'].includes(mesh.material.name))return
    const original=mesh.geometry, geometry=original.clone()
    const {position:p,skinIndex:j,normal}=geometry.attributes
    const tails=['sway_scarfA','sway_scarfB'].map(name=>mesh.skeleton.bones.indexOf(sella.J[name]))
    const n=new T.Vector3(), rotation=new T.Quaternion(), turn=rotation.clone()
    const oldNormal=new T.Vector3(-.44,-.38,.81).normalize()
    const face=new T.Vector3()
    for(let i=0;i<p.count;i++){
      let tail=tails.indexOf(j.getX(i))
      // The vertices nearest the collar share their weight with the chest.
      if(tail<0 && geometry.attributes.skinWeight.getY(i)>0)tail=tails.indexOf(j.getY(i))
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
      if(tail<0){
        // Tuck the lower wrap up under the chin. Leave the tunic, bow
        // and quiver alone. The red pin follows the front of the wrap.
        const co=geometry.attributes.color
        if(mesh.skeleton.bones[j.getX(i)]===sella.J.chest && y>1.026 && z>-.17 &&
           ((co.getY(i)>2*co.getX(i) && co.getZ(i)>2*co.getX(i)) ||
            (z>.074 && x<-.045 && x>-.14 && y>1.053 && y<1.18))){
          const k=1-smooth((y-1.071)/.155)
          p.setXYZ(i,x*(1-.2*k),y+.081*k,z*(1-.17*k))
        }
        continue
      }
      // Distance along the cloth in bind pose and its centre seam.
      const u=tail ? .80*(1.11-y)-.56*(x+.106) : .96*(1.112-y)-.36*(x+.126)-.4*(z+.143)
      const cx=tail ? -.105-.43*Math.sin(u*1.95)
        : -.31-.085*Math.exp(-62*(u-.34)**2)+.18*(1-smooth(u/.24))
      const cz=tail ? -.216+.41*(u-.39)**2 : -.118-.48*u
      const width=x-cx, depth=z-cz-width*(tail ? .55 : .36)
      const d=u*(tail?1.06:.91)
      const blend=smooth((u-.018)/.13)
      const height=1.124-.145*smooth(d/.77)-.052*Math.sin((d-.04)*7.9)-tail*.104*smooth(d/.34)
      const taper=1-.39*smooth((u-(tail ? .5 : .72))/.25)
      p.setXYZ(i,
        x+blend*(-.126-.64*d-.54*depth-x),
        y+blend*(height-.71*width*taper-y),
        z+blend*(-.143-.77*d+.47*depth-z))
      // Carry the soft folds along the curve without changing the
      // packed vertex normals elsewhere on Sella.
      face.set(-.65,.10+.16*Math.cos(d*7.9),.77).normalize()
      turn.setFromUnitVectors(oldNormal,face)
      n.fromBufferAttribute(normal,i).applyQuaternion(rotation.identity().slerp(turn,blend))
      normal.setXYZ(i,n.x,n.y,n.z)
    }
    copies.set(original,geometry)
  })
  // Keep the outline and surface on the same vertices.
  sella.root.traverse(o=>{if(copies.has(o.geometry))o.geometry=copies.get(o.geometry)})
  return copies
}

export function dress(c,life){
  const {T,sella}=c, cloth=scarf(T,sella), rig=boots(T,sella)
  // Her stance at home: weight on the back foot, the chest counters the tilt
  // of the pelvis. It fades out while she walks, jumps or sits.
  const STANCE={hips:[.012,-.11,-.065],chest:[null,.20,.12],legR:[.07,0,.11],shinR:[.015],legL:[-.25,.12,.23],
    shinL:[.21],armL:[-.22,.04,.11],foreL:[-.34,.04,.035],armR:[null,null,-.20]}
  const hips=new T.Vector3(-.073,.744,0)
  c.after=(sella,dt,clock)=>{
    const J=sella.J, w=life.me.home
    J.hips.position.lerp(hips,w)
    for(const name in STANCE) STANCE[name].forEach((v,i)=>{
      if(v===null)return
      const r=J[name].rotation, axis='xyz'[i]
      r[axis]+=(v-r[axis])*w
    })
    const lift=c.still?0:.034*Math.sin(clock*.84)
    J.sway_scarfA.rotation.x=lift
    J.sway_scarfB.rotation.x=lift
    life.after(sella,dt)
    rig.sleeves()
  }
  return ()=>{
    rig.dispose()
    for(const geometry of cloth.values())geometry.dispose()
  }
}

export async function setup(c){
  if(c.shared.uFine.value) return garden(c)
  const origin=c.origin||177.3
  c.pose={mode:'stand',yaw:.58,wind:.6}
  const life=await alive(c,origin,.58)
  const {T,group,camera,lamps,W}=c
  // Use a low shore with a clear view over the treetops. Restore
  // level transforms when the stage switches to another title.
  const submergedOrDistant=new Set(['wood-a','wood-b','wood-c','reeds'].flatMap(n=>[...c.M[n].solid,...c.M[n].leaf]))
  const lowered=c.scene.children.filter(g=>{
    const mesh=g.children[0]
    if(submergedOrDistant.has(mesh?.geometry))return true
    // Tiny tufts on the submerged shore rocks protrude through the water.
    return mesh?.isInstancedMesh && c.M['rock-a'].solid.includes(mesh.geometry)
      && mesh.instanceMatrix.array[14]>3.6 && mesh.instanceMatrix.array[14]<7
  })
  const heights=lowered.map(g=>g.position.y)
  for(const g of lowered) g.position.y-=4.6
  const oldLamps=lamps.map(l=>[l.position.clone(),l.color.clone(),l.intensity])
  const first=W.castle.userData.first.value, motes=W.motes.visible
  const white=c.screen.last.uniforms.white
  const oldWhite=white.value
  const releaseCloth=dress(c,life)
  // Suppress just the star contribution around the two type areas.
  // Leave the cloud colour, night lighting and environment map alone.
  const sky=c.sky.mesh.material
  const clearSky=new T.ShaderMaterial({
    side:sky.side,depthWrite:false,fog:false,
    uniforms:{...sky.uniforms,portrait:{value:0}},
    vertexShader:'varying vec3 clipPos;\n'+sky.vertexShader.replace('gl_Position=p.xyww;', 'clipPos=p.xyw;gl_Position=p.xyww;'),
    fragmentShader:`varying vec3 clipPos;uniform float portrait;
      float starVisibility(){
        vec2 st=.5+vec2(.5,-.5)*clipPos.xy/clipPos.z;
        float cap=max(abs(st.y-mix(.27,.115,portrait))-mix(.12,.088,portrait),
                      st.x-mix(.601,.965,portrait));
        float menu=max(abs(st.y-mix(.43,.26,portrait))-.103,st.x-mix(.27,.41,portrait));
        return smoothstep(0.,.035,min(cap,menu));
      }
    `+sky.fragmentShader.replace('*night*(1.-k)*1.6','*night*(1.-k)*1.6*starVisibility()')
  })
  c.sky.mesh.material=clearSky
  // Mown paths at the water's edge and from the road to the steps.
  const grass=W.grass.material, lawn=grass.clone()
  lawn.customProgramCacheKey=()=> 'garden-lawn'
  lawn.onBeforeCompile=shader=>{
    grass.onBeforeCompile(shader)
    shader.vertexShader=shader.vertexShader.replace('float c=cos(spot',`
      float side=smoothstep(3.2,6.,abs(gx-uCam-1.6));
      float garden=smoothstep(1.,2.,abs(gx-uCam-5.8));
      float wild=mix(garden,side,step(0.,spot.y));
      float trim=mix(.30,.81,wild)*(.58+.84*vn(gq*2.7));
      trim+=.46*smoothstep(1.,2.,abs(gx-uCam-1.42))*(1.-smoothstep(1.7,2.4,spot.y))*step(.5,spot.y);
      if(spot.y>0.)trim*=mix(.39,1.,smoothstep(.24,.72,abs(gx-uCam-.94)));
      keep*=trim*step(.29*(1.-wild),fract(spot.w*9.));
      float c=cos(spot`).replace('vT=position.y;',`
      transformed.xz=mix(gq,transformed.xz,mix(.215,.71,wild));
      vT=position.y;`)
    shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.rgb=vG*mix(.42,1.38,vT);',
      'diffuseColor.rgb=vG*vec3(.50,.78,.99)*mix(.52,1.06,vT);')
  }
  W.grass.material=lawn
  // Local contact shadows from the boots in the ground material. The
  // higher moon shadow is cast in the opposite direction to the lamps.
  const earth=W.ground.material, bank=earth.clone()
  bank.customProgramCacheKey=()=> 'garden-bank'
  bank.onBeforeCompile=shader=>{
    earth.onBeforeCompile(shader)
    shader.uniforms.feet={value:c.at}
    shader.fragmentShader='uniform vec3 feet;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 offset=vW.xz-feet.xz;
      float sole=length((offset-vec2(.165,-.062))*vec2(1.,.72));
      sole=min(sole,length((offset-vec2(-.132,.105))*vec2(1.,.72)));
      float near=exp(-max(0.,feet.y+.016)*5.);
      outgoingLight*=1.-(.72*exp(-sole*sole*63.)+.2*exp(-dot(offset,offset)*6.))*near;
      #include <opaque_fragment>`)
  }
  W.ground.material=bank
  // Give the sparse bank grid a single slope where it crosses the river.
  // Keep the dry lawn and the land beyond the shot as they are.
  const land=W.ground.geometry, shore=land.clone(), pos=shore.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)-177.3, z=pos.getZ(i)
    if(Math.abs(x)>14 || z<2.6 || z>3.7)continue
    const edge=3.08+.085*Math.sin(.33*x)
    const profile=-Math.max(0,z-edge+.19)*(1+Math.max(0,z-edge)*1.6)
    pos.setY(i,T.MathUtils.lerp(profile,pos.getY(i),smooth((Math.abs(x)-9)/5)))
  }
  shore.computeVertexNormals()
  W.ground.geometry=shore
  // Break up the mirror with short horizontal facets. Both the moon and
  // the glasshouse catch the wave tips in the existing river pass.
  const level=W.water.position.y, river=W.water.material
  const glimmer=new T.ShaderMaterial({
    uniforms:{...river.uniforms,lightsXZ:{value:new T.Vector3()},
      ...Object.fromEntries(['fogColor','deep','shallow','glint'].map(k=>[k,{value:river.uniforms[k].value.clone()}]))},
    vertexShader:river.vertexShader,
    fragmentShader:'uniform vec3 lightsXZ;\n'+river.fragmentShader
      .replace('n*=.055','n*=.073')
      .replace('vec4 uv=vUv4;', `
        vec2 st=p*vec2(5.5,23.);
        st.y+=.58*vn(p*3.+t*.08);
        float wave=vn(st+vec2(-.19*t,.28*t))*.67+vn(st*vec2(1.7,2.1)-t*.23)*.33;
        n+=vec2(.1,.182)*(wave-.5);
        vec4 uv=vUv4;`)
      .replace('gl_FragColor=vec4(c,1.);',`
        vec3 dx=vec3(-v.x/v.z)+lightsXZ;
        dx+=.14*(wave-.5)+.043*(h-.55);
        vec3 pools=exp(-dx*dx*vec3(155.,360.,600.));
        float facet=smoothstep(.57,.76,wave);
        c*=vec3(.48,.54,.67);
        c+=vec3(1.,.43,.074)*pools.x*(.085+1.16*facet);
        c+=vec3(.64,.82,1.)*pools.y*(.033+.62*facet);
        c+=vec3(1.,.61,.24)*pools.z*(.027+.48*facet);
        gl_FragColor=vec4(c,1.);`)
  })
  W.water.material=glimmer
  W.water.position.y=-.19
  function restore(){
    group.removeEventListener('removed',restore)
    life.end()
    releaseCloth()
    stars.end()
    lowered.forEach((g,i)=>g.position.y=heights[i])
    oldLamps.forEach(([at,col,power],i)=>{
      lamps[i].position.copy(at)
      lamps[i].color.copy(col)
      lamps[i].intensity=power
    })
    W.castle.userData.first.value=first
    W.motes.visible=motes
    white.value=oldWhite
    c.sky.mesh.material=sky
    clearSky.dispose()
    W.grass.material=grass
    lawn.dispose()
    W.ground.material=earth
    bank.dispose()
    W.ground.geometry=land
    shore.dispose()
    W.water.position.y=level
    W.water.material=river
    glimmer.dispose()
    // Dispose only the geometry owned by this title.
    const materials=new Set()
    for(const model of [moon,house,spill]) model.traverse(o=>{
      o.geometry?.dispose()
      if(o.isInstancedMesh)o.dispose()
      if(o.material)materials.add(o.material)
    })
    for(const m of materials)m.dispose()
  }
  group.addEventListener('removed',restore)
  c.focus=origin
  c.clear(origin,40)
  c.hour=2
  c.mood={top:'#091942',mid:'#143375',low:'#578cef',cloud:'#254981',sunC:'#000000',
    sun:'#759fff',dir:[-.7,.7,-.32],strength:1.55,above:'#7299ef',below:'#465486',power:.98,
    fog:'#183981',mist:[5,72],far:'#5267ae',stars:.37,lit:1,
    water:{deep:'#173872',shallow:'#132e59',glint:'#adcaff'}}
  c.shadows=12
  W.motes.visible=false
  W.castle.userData.first.value=.25
  const moon=new T.Mesh(new T.CircleGeometry(1,128),new T.ShaderMaterial({
    vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      float rnd(vec2 p){return fract(sin(dot(p,vec2(41.2,73.5)))*27123.61);}
      float dust(vec2 p){vec2 a=floor(p),b=smoothstep(0.,1.,fract(p));
        return mix(mix(rnd(a),rnd(a+vec2(1,0)),b.x),mix(rnd(a+vec2(0,1)),rnd(a+1.),b.x),b.y);}
      void main(){
        float n=dust(v*4.)*.52+dust(v*9.)*.28+dust(v*23.)*.2;
        float m=smoothstep(.48,.74,n)*.245+.08*length(v-.3);
        gl_FragColor=vec4(vec3(1.11,1.08,1.02)-m*vec3(1.,.90,.69),1.);
      }`
  }))
  group.add(moon)
  const opening={value:0}
  const house=lantern(T,opening)
  group.add(house)
  house.position.set(origin+7.05,.07,-7.3)
  house.rotation.y=-.41
  house.scale.setScalar(.91)
  c.sella.yaw=.58
  c.at.set(origin+.9,-.016,2.44)
  // Let the hair cast its own soft shadow against the cheek.
  for(const [ink,mesh] of c.sella.look.hulls){
    if(mesh.material.name==='hair')ink.material.visible=false
  }
  const atHome={value:1}
  // The moon key is on the left. Catch just the high-angle normals on
  // the other side with a warm edge from the glasshouse.
  c.sella.root.traverse(({material:m})=>{
    if(!m?.isMeshStandardMaterial || m.name==='line')return
    const base=m.onBeforeCompile, key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-garden'+m.name
    m.onBeforeCompile=(shader,renderer)=>{
      base.call(m,shader,renderer)
      shader.uniforms.atHome=atHome
      shader.fragmentShader='uniform float atHome;\n'+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edgeLight=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
        outgoingLight+=edgeLight*${m.name==='cloth'?'mix(.06,1.,atHome)*':''}smoothstep(.15,.83,normal.x+.34*normal.y)*vec3(.79,.34,.084);
        #include <opaque_fragment>
        // A dot on a seam now and then comes out without a colour and shows white: it takes the surface's own.
        float seam=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
        if(!(seam<2.5&&seam>=0.))gl_FragColor.rgb=diffuseColor.rgb*.5;`)
    }
  })
  function lamp(i,x,y,z,p,color){
    lamps[i].position.set(origin+x,y,z)
    lamps[i].color.set(color)
    lamps[i].intensity=p
  }
  lamp(0,2.08,1.94,2.48,7.8,'#ffb174')
  if(c.phone)lamp(1,5.98,.82,-4.42,6.15,'#ffbc72') // both lamps of the glasshouse in one: the other one is the camp fire (alive.js)
  else{
    lamp(1,6.16,.84,-4.78,3.8,'#ffba71')
    lamp(2,5.68,.78,-3.84,2.35,'#ffc075')
  }
  lamp(3,-.14,1.74,3.48,4.7,'#a8cfff')
  c.add('flower-b',origin-1.66,0,2.08,{s:1.15})
  c.add('flower-a',origin+3.26,0,1.93,{s:.86})
  c.add('bush-a',origin+4.51,0,-4.95,{s:.86})
  c.add('bush-c',origin+8.69,0,-5.45,{s:1.07})
  c.add('tree-a',origin+10.55,0,-6.5,{s:.8})
  c.add('tree-b',origin-12.4,0,-9.6,{s:.48})
  c.add('flower-c',origin-1.91,0,1.89,{s:.96})
  c.add('flower-d',origin+3.13,0,2.06,{s:.95})
  c.add('flower-d',origin-1.78,0,2.15,{s:.7})
  c.add('bush-c',origin+7.31,0,-2.58,{s:.44})
  const mix=T.MathUtils.lerp
  // Add radiance to the existing HDR image before the stage tone maps it.
  // The bright area follows the doorway as it approaches the lens.
  const light={value:0}, door={value:new T.Vector3()}, aspect={value:1}
  const spill=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{light,door,aspect},transparent:true,depthWrite:false,depthTest:false,
    blending:T.AdditiveBlending,
    vertexShader:`varying vec2 uv0; void main(){uv0=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 uv0; uniform float light,aspect; uniform vec3 door;
      void main(){
        vec2 d=(uv0-door.xy)*vec2(aspect,1.);
        float rad=.15+1.48*light;
        float warmth=exp(-dot(d,d)/(rad*rad));
        gl_FragColor=vec4(vec3(1.,.63+.13*light,.205+.25*light)*warmth*light*(1.+light*5.),1.);
      }`
  }))
  spill.frustumCulled=false
  spill.layers.set(1)
  spill.renderOrder=10
  group.add(spill)
  const stars=shootingStars(T,group)
  let play=-1
  return {
    on(e){if(e==='play')play=0;if(e==='begin'||e==='key')life.begin()},
    life,stars,
    frame(dt){
      if(play>=0)play+=dt
      const t=Math.max(0,Math.min(play/leave,1))
      const q=c.still?0:smooth(t)
      // Lead with a lateral arc, then close the distance as she leaves frame.
      const forward=c.still?0:Math.pow(smooth(t/.967),1.68)
      const side=1-Math.pow(1-q,1.41)
      opening.value=c.still?0:smooth((t-.48)/.25)
      light.value=c.still?smooth(t):.036*smooth((t-.75)/.105)+.964*smooth((t-.84)/.16)
      spill.visible=light.value>0
      // Keep the lens level so the uprights stay parallel. Shift the
      // horizon down to leave room for the name in portrait.
      const a=camera.aspect, tall=a<=1.2?1:0
      clearSky.uniforms.portrait.value=tall
      const z=mix(8.95,12,tall), h=.85+tall*.12, horizon=.628+tall*.077
      const cx=origin+.73*(1-smooth((a-1.25)/.53))+tall*1.93, cy=.547
      camera.position.set(mix(cx,origin+5.58,side),mix(cy,1.06,q)+.26*Math.sin(q*Math.PI),mix(z,-5.04,forward))
      const eye=camera.position
      eye.x=mix(eye.x,origin+6.32-.435*(eye.z+5.64),smooth((forward-.64)/.30))
      const turn=Math.atan2(origin+6.32-eye.x,eye.z+5.64)
      camera.rotation.y=-turn*smooth(t*1.31)
      camera.fov=Math.atan(h*.5)*360/Math.PI
      camera.setViewOffset(a,1,0,(.5-horizon)*(1-q),a,1)
      aspect.value=a
      if(spill.visible){
        camera.updateMatrixWorld()
        door.value.set(origin+6.32,.985,-5.64).project(camera)
        if(c.still)door.value.set(0,0,0)
      }
      const x=.747-tall*.025, y=.218+tall*.179, size=.325-.076*tall
      const d=410
      Object.assign(c.castle,{x:cx+(x-.5)*a*h*d,y:cy+(horizon-y-.12*size)*h*d,z:z-d,size:size*d*h/140,turn:-.35,haze:.065,bob:.42})
      moon.position.set(cx+((x-.5)*a-.103+tall*.062)*h*730,cy+(horizon-y+.080)*h*730,z-730)
      moon.scale.setScalar(.086*h*730)
      const place=(sx,sy,far,out)=>out.set(cx+(sx-.5)*a*h*far,cy+(horizon-sy)*h*far,z-far)
      place.high=h*745
      if(!c.still)stars.update(dt,play<0,tall===1,place)
      life.layout(cx,a*h*(z-2.44)*.5,origin+.83+.22*(1-smooth((a-1.25)/.53)))
      atHome.value=life.me.home
      const me=life.update(dt,play>=0), dx=me.x+origin-(origin+.94), dz=me.z-2.44
      // Her two small lights go with her, so she is lit the same everywhere.
      lamps[0].position.set(origin+2.08+dx,1.94,2.48+dz)
      lamps[3].position.set(origin-.14+dx,1.74,3.48+dz)
      glimmer.uniforms.lightsXZ.value.set((eye.x-house.position.x)/(eye.z-house.position.z),(eye.x-moon.position.x)/(eye.z-moon.position.z),(eye.x-c.castle.x)/(eye.z-c.castle.z))
    },
    last(s){s.last.uniforms.white.value=smooth((play/leave-.928)/.072)}
  }
}

// Only the lit title changes. Both scenes use the same lettering and controls.
function moonLantern(T,opening) {
  const house = new T.Group()
  const bronze = new T.MeshStandardMaterial({color:0x384459,metalness:.4,roughness:.43})
  const gilt = new T.MeshStandardMaterial({color:0xb87837,metalness:.18,roughness:.78})
  const stone = new T.MeshStandardMaterial({color:0x928e95,roughness:.94})
  function mesh(geo,mat){
    const m = new T.Mesh(geo,mat)
    house.add(m)
    return m
  }
  function lathe(profile,mat){
    mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96),mat)
  }
  stone.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 stepPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstepPos=position;')
    s.fragmentShader='varying vec3 stepPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float lit=exp(-.79*stepPos.x*stepPos.x)*smoothstep(1.4,1.9,stepPos.z);
      outgoingLight+=vec3(1.05,.56,.14)*lit*(.14+.62*stepPos.y+.45*abs(normal.y));
      #include <opaque_fragment>`)
  }
  lathe([[2.56,-.1],[2.56,.135],[2.52,.16],[2.31,.16],[2.31,.28],[2.27,.31],[2.08,.31],[2.08,.43],[2.03,.46],[1.96,.46]],stone)
  lathe([[2,1.83],[2.07,1.87],[2.07,1.95],[2.12,2],[2.12,2.04],[1.94,2.07]],bronze)
  lathe([[2.08,1.94],[2.08,1.97],[2.11,1.99]],gilt)
  const roof = [[2,.42],[2,1.9],[2,2]]
  for(let i=1;i<=20;i++){
    const a=1.415*i/20
    roof.push([2*Math.cos(a),2+1.53*Math.sin(a)])
  }
  lathe(roof,new T.ShaderMaterial({
    uniforms:{opening},
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p; uniform float opening;
      float hash(vec2 p){return fract(sin(dot(p,vec2(37.1,81.7)))*2145.67);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float line(float d,float w){float a=max(.001,fwidth(d)*.54);return 1.-smoothstep(w-a,w+a,abs(d));}
      // Curved leaves behind the glass, in small fans on either side.
      float plant(vec2 p,float seed){
        float leaf=0.;
        for(int i=0;i<7;i++){
          float id=float(i), a=(id-3.)*.45;
          float size=.64+.43*hash(vec2(id,seed));
          vec2 d=vec2(sin(a),cos(a));
          float t=dot(p,d)/size;
          float width=.096*sqrt(max(0.,4.*t*(1.-t)));
          float off=dot(p,vec2(d.y,-d.x))-.23*a*t*t;
          leaf=max(leaf,(1.-smoothstep(width,width+.013,abs(off)))*step(.001,width));
        }
        return leaf;
      }
      void main(){
        float angle=atan(p.x,p.z), u=angle*5.092958; // 32 meridians
        float y=p.y, x=(fract(u*.5+.5)-.5)*.7854;
        float h=y-1.42;
        float r=length(vec2(x,max(0.,h)));
        float shaft=abs(fract(u*.5+.5)-.5);
        float b=line(.5-shaft,.034);
        float bars=max(line(x,.012),line(h,.018));
        bars=max(bars,line(y-.76,.012));
        if(h>0.){
          bars=max(bars,line(abs(x)-h,.012));
          bars=max(bars,line(r-.168,.012));
        }
        bars=max(bars,line(r-.351,.022));
        float n=noise(p.xy*3.)*.45+noise(p.xy*9.)*.3+noise(p.xy*23.)*.25;
        float k=exp(-angle*angle*1.58);
        float centre=exp(-2.2*angle*angle-1.6*(y-.74)*(y-.74));
        vec3 glow=mix(vec3(.29,.084,.028),vec3(1.02,.405,.071),k*.61+.39*n);
        glow+=vec3(1.86,1.56,.63)*centre;
        glow*=.73+.41*n;
        if(y>1.92){
          float t=atan((y-2.)/1.53,length(p.xz)*.5)*3.2;
          bars=max(line(fract(u+.5)-.5,.034),line(fract(t+.5)-.5,.046));
          glow=mix(vec3(.611,.271,.082),vec3(.032,.068,.129),smoothstep(1.95,3.06,y+.28*n-.12));
          glow*=.38+.53*k+.38*hash(vec2(floor(u),floor(t)));
          glow+=vec3(.07,.105,.15)*smoothstep(2.8,3.52,y)*n;
        }
        // Low shadows behind the glass. The central double door has
        // a taller bronze reveal, a fanlight and paired brass handles.
        if(y<1.92){
          float entry=1.-step(.19635,abs(angle));
          if(entry<.5){
            float side=sign(angle);
            vec2 herb=vec2(abs(angle)*2.,y-.42);
            float leaves=plant((herb-vec2(.88,.02))*vec2(1.49,.89+side*.18),side*5.);
            leaves=max(leaves,plant((herb-vec2(1.93,0.))*vec2(1.4,.84-side*.14),side*7.));
            float farPlant=plant((herb-vec2(1.42,.01))*vec2(1.89,.8),side+8.);
            glow*=mix(1.,.39,farPlant);
            glow*=mix(1.,.068,leaves);
            glow*=.71+.38*hash(vec2(floor(u),floor(y*2.)));
          }else{
            glow+=vec3(.26,.17,.06);
            // The fan and both leaves slide clear of a single arched reveal.
            float edge=abs(x)-.35*opening;
            float gap=smoothstep(.0,.04,opening)*(1.-smoothstep(-.009,.009,edge))*(1.-smoothstep(.315,.331,r));
            if(h<-.018){
              bars=max(line(edge,.013),line(y-.76,.012));
              bars=max(bars,line(length(vec2(edge-.06*(1.-opening),y-.99)),.021));
            }
            if(opening>0.){
              // A second bay beyond the threshold, with a warm stone floor.
              vec2 inner=vec2(x,h+.23);
              float arch=length(vec2(inner.x,max(inner.y,0.)));
              float floorY=.51+.44*abs(x);
              float floorShade=1.-smoothstep(floorY,floorY+.022,y);
              vec3 interior=mix(vec3(2.05,1.32,.56),vec3(.98,.42,.095),smoothstep(.09,.34,arch));
              interior*=1.-.39*line(arch-.224,.012);
              interior+=vec3(.62,.44,.28)*exp(-14.*dot(inner,inner));
              interior*=1.-.55*plant(vec2((x+.305)*5.,(y-.55)*2.1),2.);
              interior*=1.-.48*plant(vec2((x-.30)*5.,(y-.55)*2.9),4.);
              interior=mix(interior,vec3(.86,.43,.115)+vec3(.69,.49,.28)*exp(-42.*x*x),floorShade);
              glow=mix(glow,interior,gap);
              bars*=1.-gap;
            }
            bars=max(bars,line(r-.36,.034));
          }
        }
        // The outer face reflects a blue sky. A second edge catches light
        // inside the thickness of each pane.
        float bevel=exp(-92.*abs(.337-r))+exp(-110.*abs(x-.022));
        float gleam=pow(abs(sin(angle)),5.);
        glow*=vec3(1.12,1.08,.82);
        glow+=vec3(.48,.215,.042)*bevel*(1.-opening);
        glow+=vec3(.19,.109,.029)*gleam*(1.-smoothstep(2.,2.8,y))+vec3(.10,.31,.64)*(.39*smoothstep(3.17,3.54,y))*(.47+n);
        vec3 iron=mix(vec3(.012,.019,.045),vec3(.068,.031,.007),k);
        iron+=vec3(.28,.11,.015)*smoothstep(.76,1.,n)*(1.-opening);
        gl_FragColor=vec4(mix(glow,iron,max(b,bars)),1.);
      }`
  }))
  lathe([[.29,3.47],[.35,3.52],[.35,3.58],[.25,3.61],[.25,3.79],[.32,3.8],[.22,3.92],[.10,3.97],[.03,4.12],[0,4.17]],bronze)
  lathe([[.26,3.62],[.26,3.76]],new T.MeshBasicMaterial({color:0xffbf5c}))
  mesh(new T.SphereGeometry(.067,10,8),gilt).position.y=4.09
  const posts=new T.InstancedMesh(new T.CylinderGeometry(.036,.054,1.48,8),bronze,16)
  for(let i=0;i<16;i++){
    let a=(i+.5)*Math.PI/8
    posts.setMatrixAt(i,new T.Matrix4().makeTranslation(2*Math.sin(a),1.16,2*Math.cos(a)))
  }
  house.add(posts)
  return house
}

async function garden(c){
  const origin=c.origin||177.3
  c.pose={mode:'stand',yaw:.58,wind:.6}
  const life=await alive(c,origin,.58)
  const {T,group,camera,lamps,W}=c
  // Use a low shore with a clear view over the treetops. Restore
  // level transforms when the stage switches to another title.
  const submergedOrDistant=new Set(['wood-a','wood-b','wood-c','reeds'].flatMap(n=>[...c.M[n].solid,...c.M[n].leaf]))
  const lowered=c.scene.children.filter(g=>{
    const mesh=g.children[0]
    if(submergedOrDistant.has(mesh?.geometry))return true
    // Tiny tufts on the submerged shore rocks protrude through the water.
    return mesh?.isInstancedMesh && c.M['rock-a'].solid.includes(mesh.geometry)
      && mesh.instanceMatrix.array[14]>3.6 && mesh.instanceMatrix.array[14]<7
  })
  const heights=lowered.map(g=>g.position.y)
  for(const g of lowered) g.position.y-=4.6
  const oldLamps=lamps.map(l=>[l.position.clone(),l.color.clone(),l.intensity])
  const first=W.castle.userData.first.value, motes=W.motes.visible
  const white=c.screen.last.uniforms.white
  const oldWhite=white.value
  const releaseCloth=dress(c,life)
  // Suppress just the star contribution around the two type areas.
  // Leave the cloud colour, night lighting and environment map alone.
  const sky=c.sky.mesh.material
  const clearSky=new T.ShaderMaterial({
    side:sky.side,depthWrite:false,fog:false,
    uniforms:{...sky.uniforms,portrait:{value:0}},
    vertexShader:'varying vec3 clipPos;\n'+sky.vertexShader.replace('gl_Position=p.xyww;', 'clipPos=p.xyw;gl_Position=p.xyww;'),
    fragmentShader:`varying vec3 clipPos;uniform float portrait;
      float h2(vec2 p);
      float starVisibility(){
        vec2 st=.5+vec2(.5,-.5)*clipPos.xy/clipPos.z;
        float cap=max(abs(st.y-mix(.27,.115,portrait))-mix(.12,.088,portrait),
                      st.x-mix(.601,.965,portrait));
        float menu=max(abs(st.y-mix(.43,.26,portrait))-.103,st.x-mix(.27,.41,portrait));
        float type=max(abs(st.x-.225)-.175,abs(st.y-.265)-.185);
        return smoothstep(0.,.035,min(type,min(cap,menu)));
      }
      // Stars are fixed on the sky as the camera travels through the door.
      float starsAt(vec2 st,float density,float chance){
        vec2 g=st*density;
        vec2 id=floor(g),r=fract(g)-.18-.64*vec2(h2(id+11.),h2(id+73.));
        float w=length(fwidth(g))*.57;
        float z=h2(id+vec2(.1,5.));
        float size=.045+.058*pow(z,6.);
        return step(chance,h2(id))*(1.-smoothstep(.0,size+w,length(r)))*(.17+1.6*pow(z,7.));
      }
    `+sky.fragmentShader.split('vec3 c=skyAt(q,1.-flat_);')[0]+`
      vec2 st=vec2(atan(q.x,-q.z),asin(clamp(q.y,-1.,1.)));
      float clear=starVisibility();
      vec2 delta=q.xy-sunD.xy;
      float radius=length(delta);
      float halo=exp(-8.*radius);
      float horizon=1.-smoothstep(.06,.48,q.y);
      vec3 c=mix(vec3(.003,.009,.05),vec3(.025,.107,.40),horizon*horizon);
      vec2 drift=st*vec2(3.2,9.)+vec2(.0016*t,0.);
      float shelf=fb(drift+fb(drift*1.35)*.54);
      float veil=fb(st*vec2(7.,24.)+shelf);
      float cloud=smoothstep(.43,.75,shelf+.17*(veil-.45));
      float silk=exp(-125.*pow(abs(st.x-.45+.46*(st.y-.31)),2.));
      float dust=fb(st*22.+veil*2.);
      c+=clear*silk*vec3(.195,.146,.323)*smoothstep(.28,.78,dust+.2*veil);
      // The low-resolution mirror cannot resolve star points.
      if(cameraPosition.y>0.)c+=clear*vec3(.72,.86,1.)*(starsAt(st,57.,.914)+.62*starsAt(st,110.,.949-.17*silk));
      vec3 vapour=mix(vec3(.035,.08,.23),vec3(.29,.49,.9),halo);
      float edge=smoothstep(.41,.6,veil)*(1.-smoothstep(.53,.79,shelf));
      // The type mask belongs to the stars only. Light clouds radially.
      c=mix(c,vapour*(.41+edge*.94),cloud*(.11+.48*(1.-smoothstep(.10,.36,radius))));
      c+=vec3(.22,.44,.89)*(.30*halo+.42*exp(-65.*abs(radius-.068)));
      // High peaks, then a lower wooded ridge behind the real trees.
      if(st.y<.29){
        float x=st.x;
        float mountains=.139+.103*fb(vec2(x*4.8,4.7))+.009*n2(vec2(x*36.,7.));
        float treeline=.09+.085*fb(vec2(x*7.,9.2))+.006*n2(vec2(x*139.,8.));
        treeline+=.003*n2(vec2(x*395.,8.));
        float slope=fb(vec2((x+.73*st.y)*13.,st.y*19.));
        float air=1.-smoothstep(.085,.225,st.y);
        vec3 peaks=mix(vec3(.018,.05,.171),vec3(.062,.164,.41),air);
        peaks+=vec3(.012,.036,.088)*(slope-.47)*(2.+halo);
        c=mix(c,peaks,1.-smoothstep(mountains-.002,mountains+.002,st.y));
        vec3 woods=mix(vec3(.008,.028,.093),vec3(.042,.119,.292),1.-smoothstep(.057,.148,st.y));
        c=mix(c,woods,1.-smoothstep(treeline-.001,treeline+.001,st.y));
      }
      gl_FragColor=vec4(c,1.);
    }`
  })
  c.sky.mesh.material=clearSky
  // Mown paths at the water's edge and from the road to the steps.
  const grass=W.grass.material, lawn=grass.clone()
  lawn.customProgramCacheKey=()=> 'garden-lawn'
  lawn.onBeforeCompile=shader=>{
    grass.onBeforeCompile(shader)
    shader.vertexShader=shader.vertexShader.replace('float c=cos(spot',`
      float side=smoothstep(3.2,6.,abs(gx-uCam-1.6));
      float garden=smoothstep(1.,2.,abs(gx-uCam-5.8));
      float wild=mix(garden,side,step(0.,spot.y));
      float trim=mix(.30,.81,wild)*(.58+.84*vn(gq*2.7));
      trim+=.46*smoothstep(1.,2.,abs(gx-uCam-1.42))*(1.-smoothstep(1.7,2.4,spot.y))*step(.5,spot.y);
      if(spot.y>0.)trim*=mix(.39,1.,smoothstep(.24,.72,abs(gx-uCam-.94)));
      keep*=trim*step(.29*(1.-wild),fract(spot.w*9.));
      // Clumps of rushes grow out of the slope below the grass line.
      float reed=smoothstep(2.84,3.04,gq.y)*smoothstep(.5,.71,vn(vec2(gx*2.35,3.7)));
      reed*=smoothstep(.5,.93,abs(gx-uCam-.94));
      keep=max(keep,reed*(.96+.94*fract(spot.w*5.)));
      float c=cos(spot`).replace('vT=position.y;',`
      transformed.xz=mix(gq,transformed.xz,mix(.215,.71,wild));
      transformed.y-=smoothstep(2.86,3.16,spot.y)*.217;
      vT=position.y;`)
    shader.vertexShader='varying vec2 lawnXZ;\n'+shader.vertexShader.replace('vT=position.y;', 'vT=position.y;lawnXZ=gq;')
    shader.fragmentShader='varying vec2 lawnXZ;uniform float uHouse;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float tip=pow(clamp(vT,0.,1.),4.);
      vec2 d=lawnXZ-vec2(uHouse,-5.2);
      float gold=exp2(-.14*dot(d,d));
      float rush=smoothstep(2.86,3.12,lawnXZ.y);
      float bankLight=1.-smoothstep(1.,2.63,abs(d.x+3.6));
      outgoingLight+=bankLight*smoothstep(1.,2.4,lawnXZ.y)*vec3(.135,.145,.041)*vT;
      outgoingLight+=rush*tip*(vec3(.067,.181,.235)+vec3(.72,.31,.047)*exp(-.51*(d.x+3.6)*(d.x+3.6)));
      outgoingLight+=tip*(vec3(.018,.07,.155)*(.15+vG.g)+vec3(.94,.39,.066)*gold);
      #include <opaque_fragment>`)
  }
  W.grass.material=lawn
  // Local contact shadows from the boots in the ground material. The
  // higher moon shadow is cast in the opposite direction to the lamps.
  const earth=W.ground.material, bank=earth.clone()
  bank.customProgramCacheKey=()=> 'garden-bank'
  bank.onBeforeCompile=shader=>{
    earth.onBeforeCompile(shader)
    shader.uniforms.feet={value:c.at}
    shader.fragmentShader='uniform vec3 feet;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Radiance falls off along the path and picks out the damp edge.
      vec2 path=vW.xz-vec2(uHouse,-5.7);
      float ray=path.x+.42*path.y;
      float lit=exp(-.42*ray*ray-.212*max(0.,path.y));
      float rib=abs(fract(ray*1.04+.5)-.5);
      // Broaden the pool toward the steps without changing the shadow beyond Sella.
      vec3 spill=vec3(.81,.298,.05)*exp(-.69*ray*ray-.18*max(0.,path.y))*(.42+.58*smoothstep(.02,.135,rib));
      vec3 lantern=vec3(.616,.312,.035)*lit*(.82+.18*smoothstep(.02,.135,rib));
      outgoingLight+=mix(spill,lantern,smoothstep(-5.95,-4.72,path.x))*(.54+.7*gc);
      float wetBank=smoothstep(2.69,3.15,vW.z);
      outgoingLight*=mix(vec3(1.),vec3(.37,.57,.72),wetBank);
      outgoingLight+=wetBank*vec3(.018,.051,.098)*smoothstep(.32,.84,vn(vec2(vW.x*6.,vW.z*9.-vW.y*17.)));
      // Veins of light between long shadows on the damp verge.
      outgoingLight*=1.-wetBank*.37*vn(vec2(vW.x*4.+vW.z*3.,vW.z*3.));;
      vec2 offset=vW.xz-feet.xz;
      float sole=length((offset-vec2(.165,-.062))*vec2(1.,.72));
      sole=min(sole,length((offset-vec2(-.132,.105))*vec2(1.,.72)));
      float near=exp(-max(0.,feet.y+.016)*5.);
      outgoingLight*=1.-(.72*exp(-sole*sole*63.)+.2*exp(-dot(offset,offset)*6.))*near;
      #include <opaque_fragment>`)
  }
  W.ground.material=bank
  // Give the sparse bank grid a single slope where it crosses the river.
  // Keep the dry lawn and the land beyond the shot as they are.
  const land=W.ground.geometry, shore=land.clone(), pos=shore.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)-origin, z=pos.getZ(i)
    if(Math.abs(x)>14 || z<2.6 || z>3.7)continue
    const edge=3.06+.048*Math.sin(.64*x)
    const profile=-Math.max(0,z-edge+.19)*(1+Math.max(0,z-edge)*1.6)
    pos.setY(i,T.MathUtils.lerp(profile,pos.getY(i),smooth((Math.abs(x)-9)/5)))
  }
  shore.computeVertexNormals()
  W.ground.geometry=shore
  // Break up the mirror with short horizontal facets. Both the moon and
  // the glasshouse catch the wave tips in the existing river pass.
  const level=W.water.position.y, river=W.water.material
  // On intervening phone frames reproject the saved mirror toward the
  // glasshouse. The displacement is zero at the instant of capture.
  const captured=new T.Vector3(), shift={value:new T.Vector3()}
  const glimmer=new T.ShaderMaterial({
    uniforms:{...river.uniforms,shift,lightsXZ:{value:new T.Vector3()},bankRoll:{value:new T.Vector2()},
      ...Object.fromEntries(['fogColor','deep','shallow','glint'].map(k=>[k,{value:river.uniforms[k].value.clone()}]))},
    vertexShader:c.phone?'uniform vec3 shift;'+river.vertexShader.replace('vW=w.xyz;',`
      vW=w.xyz;
      float travel=(w.z+5.)/max(.1,cameraPosition.z+5.);
      vUv4-=textureMatrix*vec4(shift*travel,0.);`):river.vertexShader,
    fragmentShader:'uniform vec2 bankRoll;uniform vec3 lightsXZ;\n'+river.userData.evening
      .replace('n*=.055','n*=.037')
      .replace('vec4 uv=vUv4;', `
        vec2 st=p*vec2(5.5,23.);
        st.y+=.58*vn(p*3.+t*.08);
        float wave=vn(st+vec2(-.19*t,.28*t))*.67+vn(st*vec2(1.7,2.1)-t*.23)*.33;
        n+=vec2(.058,.096)*(wave-.5);
        vec4 uv=vUv4;
        // A broad slope in the foreground catches the high sky at the
        // bottom of the picture. Hold the bank contact in place.
        vec3 eye=cameraPosition-vW;
        float reach=smoothstep(.12,bankRoll.y,eye.y/max(.1,eye.z));
        uv.y-=bankRoll.x*reach*mirrorScale*uv.w;`)
      .replace('gl_FragColor=vec4(c,1.);',`
        vec3 dx=vec3(-v.x/v.z)+lightsXZ;
        dx+=.14*(wave-.5)+.043*(h-.55);
        vec3 pools=exp(-dx*dx*vec3(155.,360.,600.));
        float facet=smoothstep(.57,.76,wave);
        c=mix(vec3(.004,.022,.146),refl,.50-.23*reach);
        c*=vec3(.8,.85,.96);
        c*=1.-.44*smoothstep(.33,1.23,refl.g)*(1.-facet);
        c+=vec3(.015,.031,.067)*(1.-smoothstep(3.1,3.8,vW.z))*(.12+vn(p*2.7+.065*t));
        c+=vec3(1.,.603,.151)*pools.x*(.035+1.38*facet);
        // Amber facets scatter through the blue surface below the lantern.
        c*=1.-vec3(.16,.27,.68)*pools.x*(1.-.5*facet);
        c.r+=.107*pools.x*refl.r;
        c+=vec3(.64,.82,1.)*pools.y*(.007+.133*facet);
        c+=vec3(1.,.61,.24)*pools.z*(.009+.14*facet);
        gl_FragColor=vec4(c,1.);`)
  })
  // Widen the mirror's vertical field for the foreground waves.
  const before=c.screen.before
  c.screen.before=eye=>{
    const lens=eye.projectionMatrix.elements, scale=lens[5]
    lens[5]*=.55
    try {
      before(eye)
      captured.copy(eye.position)
      shift.value.set(0,0,0)
    } finally { lens[5]=scale }
  }
  W.water.material=glimmer
  W.water.position.y=-.19
  function restore(){
    group.removeEventListener('removed',restore)
    life.end()
    releaseCloth()
    stars.end()
    lowered.forEach((g,i)=>g.position.y=heights[i])
    oldLamps.forEach(([at,col,power],i)=>{
      lamps[i].position.copy(at)
      lamps[i].color.copy(col)
      lamps[i].intensity=power
    })
    W.castle.userData.first.value=first
    W.motes.visible=motes
    white.value=oldWhite
    c.sky.mesh.material=sky
    clearSky.dispose()
    W.grass.material=grass
    lawn.dispose()
    W.ground.material=earth
    bank.dispose()
    W.ground.geometry=land
    shore.dispose()
    c.screen.before=before
    W.water.position.y=level
    W.water.material=river
    glimmer.dispose()
    // Dispose only the geometry owned by this title.
    const materials=new Set()
    for(const model of [moon,house,spill]) model.traverse(o=>{
      o.geometry?.dispose()
      if(o.isInstancedMesh)o.dispose()
      if(o.material)materials.add(o.material)
    })
    for(const m of materials)m.dispose()
  }
  group.addEventListener('removed',restore)
  c.focus=origin
  c.clear(origin,40)
  c.hour=2
  c.mood={top:'#091942',mid:'#143375',low:'#578cef',cloud:'#254981',sunC:'#000000',
    sun:'#759fff',dir:[-.7,.7,-.32],strength:1.55,above:'#7299ef',below:'#465486',power:.98,
    fog:'#143678',mist:[8,105],far:'#5267ae',stars:.37,lit:1,
    water:{deep:'#173872',shallow:'#132e59',glint:'#adcaff'}}
  c.shadows=12
  W.motes.visible=false
  W.castle.userData.first.value=.25
  const moon=new T.Mesh(new T.CircleGeometry(1,128),new T.ShaderMaterial({
    vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      float rnd(vec2 p){return fract(sin(dot(p,vec2(41.2,73.5)))*27123.61);}
      float dust(vec2 p){vec2 a=floor(p),b=smoothstep(0.,1.,fract(p));
        return mix(mix(rnd(a),rnd(a+vec2(1,0)),b.x),mix(rnd(a+vec2(0,1)),rnd(a+1.),b.x),b.y);}
      void main(){
        float n=dust(v*4.)*.52+dust(v*9.)*.28+dust(v*23.)*.2;
        // The maria are broad basalt plains with a ragged highland boundary.
        vec2 p=v+(vec2(n,dust(v*7.))-.5)*.24;
        float sea=min(length((p-vec2(-.34,.25))*vec2(.82,1.13))-.41,
                      length((p-vec2(.31,.18))*vec2(.96,1.3))-.32);
        sea=min(sea,length(p-vec2(-.58,-.19))-.22);
        sea=min(sea,length(p-vec2(.64,.42))-.115);
        sea=min(sea,length((p-vec2(.34,-.16))*vec2(.78,1.))-.16);
        sea=min(sea,length(p-vec2(-.21,-.37))-.11);
        float tycho=length(v-vec2(-.12,-.685));
        float maria=1.-smoothstep(-.105,.035,sea+.2*(dust(v*15.)-.5));
        float rim=sqrt(max(0.,1.-dot(v,v)));
        float albedo=(1.025+.51*n+.15*dust(v*61.)-.863*maria-.25*exp(-125.*abs(tycho-.055)))*(.62+.4*rim);
        gl_FragColor=vec4(vec3(1.04,1.05,1.08)*albedo,1.);
      }`
  }))
  group.add(moon)
  const opening={value:0}
  const house=moonLantern(T,opening)
  group.add(house)
  house.position.set(origin+7.05,.07,-7.3)
  house.rotation.y=-.41
  house.scale.setScalar(.91)
  c.sella.yaw=.58
  c.at.set(origin+.9,-.016,2.44)
  // Let the hair cast its own soft shadow against the cheek.
  for(const [ink,mesh] of c.sella.look.hulls){
    if(mesh.material.name==='hair')ink.material.visible=false
  }
  const atHome={value:1}
  // Cool skylight bounces onto the left side. Catch the glasshouse on
  // the other side with a warm edge from the glasshouse.
  c.sella.root.traverse(({material:m})=>{
    if(!m?.isMeshStandardMaterial || m.name==='line')return
    const base=m.onBeforeCompile, key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-garden'+m.name
    m.onBeforeCompile=(shader,renderer)=>{
      base.call(m,shader,renderer)
      shader.uniforms.atHome=atHome
      shader.fragmentShader='uniform float atHome;\n'+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edgeLight=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
        ${m.name==='face'?'':`
        // The highlight runs across the locks. Garment fibres stay
        // attached to the original pattern as she turns and sits.
        ${m.name==='hair'?`
        float lock=sin(183.*dress.x+69.*dress.z+sin(28.*dress.y));
        outgoingLight*=vec3(.72,.76,.87)*(.94+.132*lock);
        outgoingLight+=vec3(.114,.205,.41)*exp(-23.*pow(abs(normal.y-.47),2.))*(.67+.33*lock);
        `:m.name==='cloth'?`
        outgoingLight*=1.+.69*(fibre.b-.5);
        float polish=pow(max(0.,dot(normal,normalize(vec3(-.58,.65,1.)))),18.);
        outgoingLight+=vec3(.091,.15,.25)*polish*(1.-smoothstep(.07,.24,dress.y));
        `:''}
        float cool=smoothstep(-.19,.88,-normal.x+.48*normal.y);
        float grazing=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),1.48);
        outgoingLight+=vec3(.21,.49,1.08)*cool*(.05+grazing)*${m.name==='hair'?'.92':'1.08'};
        `}
        outgoingLight+=edgeLight*${m.name==='cloth'?'mix(.06,1.,atHome)*':''}smoothstep(.15,.83,normal.x+.34*normal.y)*vec3(.58,.26,.061);
        #include <opaque_fragment>
        // A dot on a seam now and then comes out without a colour and shows white: it takes the surface's own.
        float seam=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
        if(!(seam<2.5&&seam>=0.))gl_FragColor.rgb=diffuseColor.rgb*.5;`)
    }
  })
  function lamp(i,x,y,z,p,color){
    lamps[i].position.set(origin+x,y,z)
    lamps[i].color.set(color)
    lamps[i].intensity=p
  }
  lamp(0,2.08,1.94,2.48,7.8,'#ffb174')
  if(c.phone)lamp(1,5.98,.82,-4.42,6.15,'#ffbc72') // both lamps of the glasshouse in one: the other one is the camp fire (alive.js)
  else{
    lamp(1,6.16,.84,-4.78,3.8,'#ffba71')
    lamp(2,5.68,.78,-3.84,2.35,'#ffc075')
  }
  lamp(3,-.14,1.74,3.48,4.7,'#a8cfff')
  c.add('flower-b',origin-1.66,0,2.08,{s:1.15})
  c.add('flower-a',origin+3.26,0,1.93,{s:.86})
  c.add('bush-a',origin+4.51,0,-4.95,{s:.86})
  c.add('bush-c',origin+8.69,0,-5.45,{s:1.07})
  c.add('tree-a',origin+10.55,0,-6.5,{s:.8})
  c.add('tree-b',origin-12.4,0,-9.6,{s:.48})
  c.add('flower-c',origin-1.91,0,1.89,{s:.96})
  c.add('flower-d',origin+3.13,0,2.06,{s:.95})
  c.add('flower-d',origin-1.78,0,2.15,{s:.7})
  c.add('bush-c',origin+7.31,0,-2.58,{s:.44})
  const mix=T.MathUtils.lerp
  // Add radiance to the existing HDR image before the stage tone maps it.
  // The bright area follows the doorway as it approaches the lens.
  const light={value:0}, door={value:new T.Vector3()}, aspect={value:1}
  const spill=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{light,door,aspect},transparent:true,depthWrite:false,depthTest:false,
    blending:T.AdditiveBlending,
    vertexShader:`varying vec2 uv0; void main(){uv0=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 uv0; uniform float light,aspect; uniform vec3 door;
      void main(){
        vec2 d=(uv0-door.xy)*vec2(aspect,1.);
        float rad=.175+1.48*light;
        float warmth=exp(-dot(d,d)/(rad*rad));
        gl_FragColor=vec4(vec3(1.,.52+.24*light,.116+.32*light)*warmth*(.18+light*(.85+light*5.)),1.);
      }`
  }))
  spill.frustumCulled=false
  spill.layers.set(1)
  spill.renderOrder=10
  group.add(spill)
  const stars=shootingStars(T,group)
  let play=-1
  return {
    on(e){
      if(e==='play'){play=0;c.screen.fresh=true}
      if(e==='begin'||e==='key')life.begin()
    },
    life,stars,
    frame(dt){
      if(play>=0)play+=dt
      const t=Math.max(0,Math.min(play/leave,1))
      const q=c.still?0:smooth(t)
      // Lead with a lateral arc, then close the distance as she leaves frame.
      const forward=c.still?0:Math.pow(smooth(t/.967),1.68)
      const side=1-Math.pow(1-q,1.41)
      opening.value=c.still?0:smooth((t-.48)/.25)
      light.value=c.still?smooth(t):.036*smooth((t-.75)/.105)+.964*smooth((t-.84)/.16)
      spill.visible=true
      // Keep the lens level so the uprights stay parallel. Shift the
      // horizon down to leave room for the name in portrait.
      const a=camera.aspect, tall=a<=1.2?1:0
      clearSky.uniforms.portrait.value=tall
      const z=mix(8.95,12,tall), h=.85+tall*.12, horizon=.628+tall*.077
      const cx=origin+.73*(1-smooth((a-1.25)/.53))+tall*1.93, cy=.547
      camera.position.set(mix(cx,origin+5.58,side),mix(cy,1.06,q)+.26*Math.sin(q*Math.PI),mix(z,-5.04,forward))
      const eye=camera.position
      eye.x=mix(eye.x,origin+6.32-.435*(eye.z+5.64),smooth((forward-.64)/.30))
      // Reflect the camera displacement and express it in the water plane's axes.
      shift.value.set(eye.x-captured.x,captured.z-eye.z,captured.y-eye.y)
      const turn=Math.atan2(origin+6.32-eye.x,eye.z+5.64)
      camera.rotation.y=-turn*smooth(t*1.31)
      camera.fov=Math.atan(h*.5)*360/Math.PI
      camera.setViewOffset(a,1,0,(.5-horizon)*(1-q),a,1)
      aspect.value=a
      if(spill.visible){
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        door.value.set(origin+6.32,1.27,-5.64).project(camera)
        if(c.still && play>=0)door.value.multiplyScalar(1-smooth(t))
      }
      const x=.747-tall*.025, y=.218+tall*.179, size=.325-.076*tall
      const d=410
      Object.assign(c.castle,{x:cx+(x-.5)*a*h*d,y:cy+(horizon-y-.12*size)*h*d,z:z-d,size:size*d*h/140,turn:-.35,haze:.065,bob:.42})
      moon.position.set(cx+((x-.5)*a-.103+tall*.062)*h*730,cy+(horizon-y+.080)*h*730,z-730)
      moon.scale.setScalar(.086*h*730)
      const place=(sx,sy,far,out)=>out.set(cx+(sx-.5)*a*h*far,cy+(horizon-sy)*h*far,z-far)
      place.high=h*745
      if(!c.still)stars.update(dt,play<0,tall===1,place)
      life.layout(cx,a*h*(z-2.44)*.5,origin+.83+.22*(1-smooth((a-1.25)/.53)))
      atHome.value=life.me.home
      const me=life.update(dt,play>=0), dx=me.x+origin-(origin+.94), dz=me.z-2.44
      // Her two small lights go with her, so she is lit the same everywhere.
      lamps[0].position.set(origin+2.08+dx,1.94,2.48+dz)
      lamps[3].position.set(origin-.14+dx,1.74,3.48+dz)
      glimmer.uniforms.bankRoll.value.set((tall?.099:.104)*(1.-q),tall?.285:.32)
      glimmer.uniforms.lightsXZ.value.set((eye.x-house.position.x)/(eye.z-house.position.z),(eye.x-moon.position.x)/(eye.z-moon.position.z),(eye.x-c.castle.x)/(eye.z-c.castle.z))
    },
    last(s){s.last.uniforms.white.value=smooth((play/leave-.928)/.072)}
  }
}
