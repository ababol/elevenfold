// Whisker, level six. +Z snout, +X anatomical left. The wrapper owns yaw.
const {sin,cos,min,max}=Math,H=1/240
const duration={roar:1.35,lashWarn:1,lash:.42,dive:.7,rise:.45,suckWarn:1,suck:2,spitWarn:1,spit:.3,washWarn:.6,gulp:.3,hurt:.5,fallen:1.6}
function ramp(t,a,b){
  const u=(t-a)/(b-a)
  return u<=0?0:u>=1?1:u*u*(3-2*u)
}
function beat(t,a,b,c){return ramp(t,a,b)*ramp(t,c,b)}
function mix(a,b,t){return a+(b-a)*t}

// Uniform Catmull-Rom in the local frame of each link. A span depends on
// just three successive displacements. Store Hermite weights and derivatives
// for its nine intervals once. No scene traversal or world matrices at runtime.
function bend(T,links,deltas){
  const V=()=>new T.Vector3(),Q=()=>new T.Quaternion()
  const turns=links.map(Q),inv=Q(),v=V(),normal=V()
  const a=V(),b=V(),c=V(),center=V(),point=V(),tangent=V()
  const spans=[],pieces=[]
  function basis(i){
    inv.copy(turns[min(i,4)]).invert()
    // The final three intervals are all children of the hook.
    a.copy(deltas[max(0,i-1)]).applyQuaternion(turns[min(max(0,i-1),4)]).applyQuaternion(inv)
    b.copy(deltas[i])
    c.copy(deltas[min(6,i+1)]).applyQuaternion(turns[min(4,i+1)]).applyQuaternion(inv)
  }
  function evaluate(f){
    point.copy(center).addScaledVector(a,f.a).addScaledVector(b,f.b).addScaledVector(c,f.c)
    tangent.copy(a).multiplyScalar(f.da).addScaledVector(b,f.db).addScaledVector(c,f.dc).normalize()
  }
  for(let i=0;i<7;i++){
    if(i<=4)center.set(0,0,0)
    basis(i)
    const frames=[]
    for(let k=0;k<=(i<4||i===6?9:8);k++){
      const u=k/9,h=.5*u*(1-u),dh=.5-u
      const f={a:h*(1-u),b:u-h*(1-2*u),c:-h*u,da:dh*(1-u)-h,db:1-dh*(1-2*u)+2*h,dc:-dh*u-h}
      evaluate(f)
      f.origin=point.clone();f.axis=tangent.clone();f.to=V();f.q=Q()
      frames.push(f)
    }
    spans.push(frames)
    center.add(b)
  }
  links.forEach((link,i)=>{
    const frames=i===4?spans.slice(4).flat():spans[i]
    link.traverse(o=>{
      if(!o.isMesh||o.parent!==link&&(o.parent.parent!==link||links.includes(o.parent)))return
      const old=o.geometry,geo=old.clone(),src=old.attributes,n=src.position.count
      // Promote only the dynamic streams. Normalized int8 normals can round
      // beyond 127 after rotation. All source reads go through the accessors.
      const pos=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
      const nor=src.normal?new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage):null
      geo.setAttribute('position',pos)
      if(nor)geo.setAttribute('normal',nor)
      const offsets=new Float32Array(6*n),rings=[]
      for(let k=0;k<n;k++){
        v.fromBufferAttribute(src.position,k)
        let nearest=Infinity,ring
        for(const f of frames){
          const d=v.distanceToSquared(f.origin)
          if(d<nearest){nearest=d;ring=f}
        }
        rings.push(ring)
        v.sub(ring.origin).toArray(offsets,k*6)
        if(nor)normal.fromBufferAttribute(src.normal,k).normalize().toArray(offsets,k*6+3)
      }
      for(let k=0;k<n;k++){
        pos.setXYZ(k,src.position.getX(k),src.position.getY(k),src.position.getZ(k))
        if(nor)nor.setXYZ(k,src.normal.getX(k),src.normal.getY(k),src.normal.getZ(k))
      }
      geo.computeBoundingSphere()
      geo.boundingSphere.radius+=1
      geo.boundingBox=null
      o.geometry=geo
      pieces.push({o,old,geo,pos,nor,offsets,rings})
    })
  })
  let active=true
  function update(enabled){
    for(let i=0;i<5;i++){
      const link=links[i]
      if(!link.visible||i&&link.parent!==links[i-1])enabled=false
      if(i)turns[i].multiplyQuaternions(turns[i-1],link.quaternion)
    }
    if(enabled!==active){
      for(let i=0;i<pieces.length;i++){
        const p=pieces[i]
        p.o.geometry=enabled?p.geo:p.old
      }
      active=enabled
    }
    if(!enabled)return
    for(let i=0;i<7;i++){
      if(i<=4)center.set(0,0,0)
      basis(i)
      const span=spans[i]
      for(let k=0;k<span.length;k++){
        const f=span[k]
        evaluate(f)
        f.to.copy(point);f.q.setFromUnitVectors(f.axis,tangent)
      }
      center.add(b)
    }
    for(let j=0;j<pieces.length;j++){
      const {pos,nor,offsets,rings}=pieces[j]
      for(let k=0;k<rings.length;k++){
        const f=rings[k]
        v.fromArray(offsets,k*6).applyQuaternion(f.q).add(f.to)
        pos.setXYZ(k,v.x,v.y,v.z)
        if(nor){
          normal.fromArray(offsets,k*6+3).applyQuaternion(f.q)
          nor.setXYZ(k,normal.x,normal.y,normal.z)
        }
      }
      pos.needsUpdate=true
      if(nor)nor.needsUpdate=true
    }
  }
  function dispose(){
    for(const p of pieces){p.o.geometry=p.old;p.geo.dispose()}
  }
  return {update,dispose}
}

function mouth(mode,t,u){
  switch(mode){
    case 'suckWarn':return .8*ramp(u,.08,.92)
    case 'suck':return 1
    case 'washWarn':return ramp(u,.18,0)
    case 'spit':return .8*beat(u,0,.32,1)
    case 'gulp':return ramp(u,.41,.035)
    case 'roar':return ramp(u,.08,.28)*ramp(u,.96,.63)
    case 'hurt':return .69*beat(u,0,.21,1)
    case 'fallen':return .29*ramp(u,0,.29)
    default:return 0
  }
}
const strike=[[.72,-.56,.66],[.36,-.62,.92],[.13,-.41,1],[-.18,-.17,1],[-.56,-.11,1]]
const stream=[[.92,-.13,.77],[.36,-.37,1],[-.47,-.28,1],[-.76,-.28,.6],[-.72,.1,-.78]]
const drop=[[.94,-.29,.17],[.63,-.51,.06],[.27,-.68,-.46],[-.09,-.61,-.69],[-.7,-.56,-.39]]
const bind=[[1.03,.03,-.07],[.82,.78,-.70],[.58,1.18,-1.58],[-.39,1.18,-.46],[-.89,-.04,.67],[-.4,-.65,.49],[.26,-.54,-.11]]
export function createWhiskerMotion(T,J,options={}){
  const depth=options.depth??6.4
  const body={y:0,pitch:0,roll:0},Q=()=>new T.Quaternion(),V=()=>new T.Vector3()
  const identity=Q(),vector=V(),q=Q(),parent=Q(),aim=Q(),yaw=Q(),eu=new T.Euler(),X=new T.Vector3(1,0,0)
  const rest=[],sides=[],tail=[],flex=options.flex!==false
  let seed=options.seed??6241
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5}
  function joint(name){
    const j=J[name]
    if(!j)return null
    const slot={j,r:j.quaternion.clone()}
    rest.push(slot)
    return slot
  }
  const jaw=joint('jaw'),crown=joint('crown'),tongue=joint('tongue'),dorsal=joint('dorsal')
  const throat=J.jaw?.scale.clone()
  const home=J.tongue?.position.clone()
  for(let i=1;i<=3;i++)tail.push(joint('tail'+i))
  for(const s of [1,-1]){
    const side=s===1?'L':'R',links=[],chain=[]
    for(let i=1;i<=5;i++){
      links.push(J['whisker'+side+i])
      chain.push(joint('whisker'+side+i))
    }
    const deltas=bind.map(([x,y,z],i)=>links[i+1]?.position.clone()||new T.Vector3(s*x,y,z))
    // Parallel transport from the approved aim directions. Interpolate
    // absolute frames, then difference neighbours to get the joint turns.
    function pose(dirs,angle){
      const p=Q().setFromAxisAngle(X,angle)
      return dirs.map(([x,y,z],i)=>{
        p.premultiply(Q().setFromUnitVectors(deltas[i].clone().normalize().applyQuaternion(p),new T.Vector3(x*s,y,z).normalize()))
        // Preserve the sign through 180 degrees. A shortest-path slerp
        // sends the upper bend through the eye at half extension.
        const r=Q().setFromAxisAngle(X,-angle).multiply(p)
        const h=Math.acos(r.w),d=h/sin(h)
        return new T.Vector3(r.x*d,r.y*d,r.z*d)
      })
    }
    sides.push({s,b:s>0?12:52,chain,from:links.map(Q),to:links.map(Q),axis:new T.Vector3(.725,0,-.689*s).normalize(),
      eye:joint('eye'+side),lid:joint('lid'+side),fin:joint('fin'+side+1),web:joint('fin'+side+2),
      beard:joint('barbel'+side+1),curl:joint('barbel'+side+2),
      surface:pose([[.68,.74,-.08],[.21,.90,-.43],[-.13,.93,-.42],[-.63,.76,-.28],[-.88,.41,-.19]].map(d=>V().fromArray(d).applyAxisAngle(X,-1.285).toArray()),0),
      fan:pose([[.77,.04,.62],[.67,-.08,.81],[.24,-.05,1],[-.29,.34,.82],[-.51,.7,-.04]],-.64),
      back:pose([[.84,.12,-.52],[.56,.02,-.87],[.23,.04,-1],[-.34,.4,-.79],[-.6,.6,.03]],-.64),
      hook:pose([[.88,-.25,.25],[.94,.04,-.23],[.48,.88,-.27],[-.73,.63,.1],[-.79,-.56,.04]],0),
      seek:pose([[.82,.38,.45],[.36,.74,.57],[-.19,.71,.74],[-.77,.44,.47],[-.73,-.37,.59]],0),
      hanging:pose([[.77,-.32,.56],[.51,-.71,.56],[.12,-.83,.56],[-.3,-.87,.36],[-.72,-.44,-.15]],0),
      lash:pose(strike,0),suck:pose(stream,-.56),fallen:pose(drop,-.119),
      bias:1+.065*noise(),offset:noise()*.08,
      bend:flex&&links.every(Boolean)?bend(T,links,deltas):null})
  }
  // 0..4 float and head, 5..10 spine, 11 anticipatory sweep.
  // Two 40-channel banks hold eyes, pectorals, barbels and five links.
  // 90 throat, 91 surface curl, 92 tucked barbels, 93–94 hook clearance.
  const x=new Float64Array(95),v=x.slice(),prev=x.slice(),out=x.slice()
  let mode,age,clock,rem,init,far,anger,broken,crossing
  const prior={}
  function spring(i,target,w=31,d=.89){
    if(init){x[i]=prev[i]=target;v[i]=0;return}
    v[i]+=H*((target-x[i])*w*w-2*w*d*v[i])
    const cap=i===0?38:i===1?17:i%40===12?18:16
    v[i]=max(-cap,min(cap,v[i]))
    x[i]+=v[i]*H
  }
  function tick(state,t,left,deep,nap){
    prev.set(x)
    const phase=(state.phase||1)-1,arm=state.arm!==false
    if(init){anger=phase;broken=arm?0:1}
    anger+=(phase-anger)*.055;broken+=((arm?0:1)-broken)*.07
    const gain=1+.13*anger
    clock+=init?0:H*(1+.19*anger)
    const idle=mode==='idle'||mode==='roam',roam=mode==='roam'
    const roar=mode==='roar',draw=mode==='lashWarn',lash=mode==='lash',down=mode==='dive',up=mode==='rise',under=mode==='under'
    const swell=mode==='suckWarn',suck=mode==='suck',load=mode==='spitWarn',spit=mode==='spit'
    const wash=mode==='washWarn',gulp=mode==='gulp',hurt=mode==='hurt',fallen=mode==='fallen'
    const cycle=t/(state.length||duration[mode]||1),u=min(1,cycle)
    const l=draw?-left:lash?t:10
    const breath=sin(clock*1.94-.8),tide=sin(clock*1.39)
    const cry=roar?ramp(u,.08,.28)*ramp(u,.96,.58):0
    const shake=cry*sin(31*t)
    const wind=draw?ramp(u,.02,.57):0
    const hit=lash?beat(t,-.04,.019,.19):0
    const pull=swell?ramp(u,0,.87):suck?1:0
    const charge=load?ramp(u,0,.9):0
    const jet=spit?beat(t,-.04,.054,.21):0
    const shock=hurt?beat(t,0,.096,.44):0
    const bite=gulp?beat(t,0,.078,.26):0
    const fall=fallen?ramp(t,.21,.97):0
    const sink=down?ramp(u,.46,.88):up?ramp(u,.54,0):under?1:0
    const leap=up?beat(u,.16,.46,.88):0
    const tremble=suck?sin(clock*27):0
    const swim=idle?(roam?1:.6):under?.41:0
    let y=(.105*breath+.051*tide)*gain*swim+.22*shock+.13*bite
    let pitch=swim*(.022*tide-.019*breath)+.062*bite-.31*shock
    let roll=.029*swim*sin(clock*1.46+.33)+.116*broken+.085*shock+.05*shake
    // Large, contrasting shapes. The charge is carried by the whole
    // animal. Individually phased fins and tendrils follow the impulse.
    const shiver=ramp(u,.46,.97)*gain*sin(43*t)
    const pumps=load?beat(u,.015,.15,.29)+beat(u,.29,.43,.57):0
    const sky=load?ramp(u,.45,.74):0
    const spread=swell?ramp(u,0,.53):0
    const slam=wash?ramp(u,.665,.905):0
    const stand=wash?ramp(u,0,.34)*(1-slam):0
    const puffs=suck?sin(6*Math.PI*cycle-.85):0
    const brace=draw?ramp(l,-.083,-.005):0
    if(draw||lash){
      const fire=ramp(l,-.075,.029)
      const follow=ramp(l,.384,.063)
      y=(+.01*wind+.089*shiver*wind)*(1-brace)+.17*fire*follow
      pitch=(-.57*wind+.025*shiver*wind)*(1-fire)+.29*fire*follow
      roll=far*.465*wind*(1-fire)+.025*broken
    }else if(load||spit){
      y=load?-.61*ramp(u,0,.13)+.92*pumps+1.62*sky+.07*shiver:.1*jet
      pitch=load?.23*ramp(u,0,.13)-.25*pumps-.91*sky+.031*shiver:.37*beat(u,-.19,.19,.97)
      roll=far*(-.32*pumps+.025*sky)
    }else if(swell||suck){
      y=swell?.82*spread+.07*shiver:.65-.63*u-.32*puffs
      pitch=swell?-.398*spread+.027*shiver:.068+.19*u+.105*puffs+.012*tremble
      roll=far*(-.18*spread+.062*puffs)
    }else if(wash){
      // Ease spring pressure before impact so the low point is at zero.
      y=2.47*stand+.104*stand*sin(t*53)-.39*slam+.04*ramp(u,.907,1)
      pitch=-.399*stand+.038*stand*sin(t*43)+.272*slam-.007*ramp(u,.907,1)
      roll=-far*.13*stand
    }else if(down){
      const tip=beat(u,0,.207,.445)
      y=.72*tip
      pitch=-.63*tip+.61*ramp(u,.23,.47)+.675*ramp(u,.83,1)
      roll=far*(1.14-.21*(state.open||0))*ramp(u,.175,.427)*ramp(u,1,.8)
    }else if(under){
      // Aim in world space so the fin clears the same waterline for
      // any dive depth. The game applies its own depth curve after us.
      const show=state.rising?(Number.isFinite(left)?ramp(left,.5,.205):ramp(deep,1,.62)):0
      y=mix(-max(depth,6.4),-4.36,show)+.031*sin(44*t)
      pitch=1.285+.009*sin(35*t);roll=0
    }else if(up){
      y=-4.41-1.98*ramp(u,0,.14)+7.72*ramp(u,.14,.53)-1.33*ramp(u,.55,.92)
      pitch=1.285-1.59*ramp(u,.008,.20)+.31*ramp(u,.48,.9)+.16*(state.open||0)*ramp(u,.04,.22)*ramp(u,.78,.42)
      roll=0
    }
    if(roar){
      y=1.03*beat(u,.07,.29,.85)-.12*beat(u,0,.09,.19)+.058*shake
      pitch=-.24*beat(u,.05,.22,.46)+.119*beat(u,.27,.54,.9)+.033*shake
    }
    if(fallen){
      y=.33*beat(t,0,.17,.55)+.21*fall+.12*beat(t,.92,1.03,1.26)+.01*breath
      pitch=-.21*beat(t,0,.2,.61)+.53*fall+.027*beat(t,.88,.99,1.16)+.003*breath
      roll=.17*beat(t,.13,.48,.92)+.034*fall
    }
    // An interruption may skip the dive or breach. Straighten at depth,
    // pass through the narrow slot chin up, then resume the new gesture.
    if(crossing){
      if(crossing===1){
        pitch=-.31+.16*(state.open||0);roll=0
        y=t<.09?max(.08,x[0]):-6.4
        if(x[0]<-6.1)crossing=0
      }else if(crossing===2){
        y=-6.4;pitch=-.31+.16*(state.open||0);roll=0
        if(t>.12&&x[0]<-6)crossing=3
      }else if(crossing===3){
        pitch=-.31+.16*(state.open||0);roll=0
        y=.16
        if(x[0]>-.37)crossing=0
      }else if(crossing===4){
        if(u<.55){pitch=0;y=0;roll=0}
        else crossing=0
      }
    }
    const fast=up||down||wash||lash||draw||spit||crossing
    spring(0,y,fast?69:load||suck?41:24)
    spring(1,pitch,fast?72:42);spring(2,roll,fast?61:27)
    const surface=under?1:down?ramp(u,.66,.97):up?ramp(u,.35,0):0
    spring(91,crossing===1||crossing===4?0:surface,45)
    spring(90,pumps+.53*stand,43)
    spring(92,down?ramp(u,.16,.43):0,47)
    spring(3,under?-.58+.088*sin(44*t):.097*swim*breath+.094*cry+.34*wind-.37*sink-.19*shock-.27*fall+.1*pull)
    spring(4,hurt?.125*beat(t,-.02,.035,.16):gulp?-.095*beat(t,0,.043,.19):0,60)
    // Keep secondary motion independent of the sampling rate of the
    // external mouth curve, even when a bite closes in three pictures.
    spring(11,cry+.65*(suck?1:0)+.03*spread+.72*shock+.89*jet+.29*fall+.32*swim,36)
    // The wake travels down the spine, including the rear fan.
    for(let i=0;i<3;i++){
      const z=gulp?t-i*.067-.024:t-i*.078-.065
      const wave=(gulp?-.37*beat(z,-.024,.048,.224):hurt?.29*beat(z,0,.071,.32):down?.3*beat(z,0,.2,.46):up?-.31*beat(z,.04,.22,.54):roar?-.23*beat(z,.10,.27,.68):0)
      const wag=sin(clock*(roam?3.15:2.08)-.95*i)
      spring(5+i,(i===0?1:.52)*wave+.047*swim*wag-(i===0?1.54*surface+.87*max(0,pitch)*(1-surface)*(1-fall)+.73*stand:0)-(i===0?1.54:0)*fall-.16*pull-.15*jet)
      spring(8+i,(.079+.046*i)*gain*wag*(swim+.46*pull+.72*cry+1.15*sink)+.18*shock*sin(16*z))
    }
    for(let k=0;k<2;k++){
      const {s,b,bias,offset}=sides[k],lead=s===far
      const z=clock+offset+.16*s,pump=sin(z*(roam?4.1:2.9))
      const blink=idle?beat((clock+offset)%4.24,1.34,1.59,1.94):0
      const lid=fallen?ramp(t,.32,1.03):gulp?ramp(t,0,.06):hurt?.89*beat(t,0,.11,.44):blink
      spring(b,2.1*lid+.52*wind+.49*sink+.25*charge,38)
      spring(b+1,.085*swim*sin(z*1.86)+.09*hit)
      spring(b+2,bias*gain*(.36*swim*pump+.45*cry+.23*pull+.31*spread-.74*sky+.88*pumps+1.39*stand-.42*wind)+.69*shock+.21*bite-.85*sink-.39*surface+.43*leap-.49*fall-.32*(fallen?ramp(t,.96,1.39):0)+.09*shake)
      spring(b+3,.27*swim*sin(z*2.9-.76)+.21*spread-.32*stand+.34*pull-.25*cry+.33*fall,22)
      spring(b+4,.142*swim*sin(z*2.14-.36)+.18*cry-.23*shock-.25*bite+.35*fall+.36*pumps+.23*sky+.13*load+.09*pull+.061*tremble)
      spring(b+5,.19*swim*sin(z*2.14-.99)-.63*pull+.32*sink+.19*fall-.16*shake+.44*pumps,24)
      for(let i=0;i<5;i++){
        const j=b+6+6*i,delay=i*.066+(i===0?-.017:0),local=t-delay,f=z-delay
        const ready=draw?ramp(local,-.04,.32/gain):lash?1:0
        const release=ramp(l-delay,-.402,-.198)
        const cock=ready*ramp(l-delay*.35,-.18,-.43)
        const crack=release*ramp(l-delay*.35,.51,.088)
        const inhale=suck?ramp(local,-.12,.315):0
        const flop=fallen?ramp(local,.77,1.23):0
        const ripple=(under?0:swim)*gain*(.124*sin(f*2.45-i*.29)+.056*sin(f*3.7-.41*i))
        const fling=roar?beat(local,.038,.29,1.04):0
        const recoil=hurt?beat(local,.045,.15,.41):0
        const kick=s<0?broken*(1-fall)*(.38*beat(f%1.77,.27,.37,.59)+.13*sin(f*10)):0
        const quiver=cock*sin(local*42+s)*.037*gain
        const lift=ripple-.87*sky-.6*stand+.32*pumps+(.39*gain+(i===0?0:i<3?.25:.095))*cock+quiver+.43*recoil-.41*bite-.17*sink*(1-surface)-.44*fling+.085*shake+kick
        const sweep=(lead?.14:.57)*cock+.22*stand+.37*sky+.22*sin(f*1.88-.27*i)*swim+.24*fling+.26*sink+.22*charge
        spring(j,bias*lift,38);spring(j+1,bias*sweep,36)
        spring(j+2,crack,68,.93)
        spring(j+3,inhale,34)
        spring(j+4,flop,25)
        spring(j+5,.83*cock+.071*shiver*wind+.41*sky+.067*inhale*sin(f*34)+.18*recoil+.16*leap)
      }
      spring(b+36,lead?(.31*beat(l,-.055,.038,.118)-.63*beat(l,.079,.243,.49)):0,71)
      spring(b+37,swell?ramp(u,0,.395):0,33)
      spring(93+k,suck?(lead?.31:.49)*beat(t,.068,.25,.435):0,52)
      if(nap){
        const weight=nap.weight, loose=nap.loose
        spring(b,mix(x[b],(2.1-(s>0?nap.crack:0))*(1-nap.eyes),weight))
        spring(b+3,mix(x[b+3],nap.jolt*.54-.38*nap.rear,weight))
        spring(b+2,mix(x[b+2],-.55+.21*nap.breath+.71*beat(nap.two,.11,.31,.76)+nap.alert*.29+1.07*nap.rear,weight))
        spring(b+4,mix(x[b+4],-.23+.14*nap.breath+.32*nap.rear,weight))
        for(let i=0;i<5;i++){
          const j=b+6+6*i
          spring(j,mix(x[j],.07*sin(nap.time*1.57-i*.38+s*.3),loose))
          spring(j+1,x[j+1]*(1-loose))
        }
      }
      solve(sides[k],nap)
    }
  }
  // Limit local slew even if gameplay interrupts a completely different
  // pose. Keep this on the simulation clock, never the display clock.
  function solve(side,nap){
    const {b,s}=side
    parent.identity()
    for(let i=0;i<5;i++){
      const j=b+6+i*6,lead=far===s
      const reach=x[j+2],streaming=x[j+3],dead=x[j+4]
      const sweep=x[j+1]-(lead?.91:0)*x[11]*(1-streaming)+x[b+36]
      aim.setFromEuler(eu.set(x[j+5],s*sweep,s*x[j],'XYZ'))
      vector.copy(side.lash[i]).multiplyScalar(reach).addScaledVector(side.suck[i],streaming).addScaledVector(side.fallen[i],dead)
      vector.addScaledVector(lead?side.fan[i]:side.back[i],x[b+37]*(1-streaming))
      vector.lerp(side.surface[i],x[91])
      if(nap){
        const delay=i*.052, t=nap.three-delay
        const seek=.69*nap.settle*ramp(t,0,.24)+.34*beat(t,.04,.3,.86)
        const curl=s>0?beat(nap.one-delay,.05,.22,.79)+.18*nap.settle*ramp(nap.one,0,.54):0
        const u=nap.up-delay, whip=beat(u,.29,.56,.94)
        vector.copy(side.hanging[i]).lerp(side.hook[i],curl).lerp(side.seek[i],seek)
        vector.lerp(side.back[i],whip).multiplyScalar(nap.loose)
        aim.premultiply(q.setFromAxisAngle(X,.5*beat(u,.1,.33,.62)-.78*whip+.47*beat(u,.62,.86,1.32)))
        aim.premultiply(q.setFromAxisAngle(X,-.55*beat(nap.two-delay,.04,.24,.71)))
      }
      aim.slerp(identity,x[91])
      const h=vector.length()
      if(h>1e-8){
        const d=sin(h)/h
        aim.multiply(q.set(vector.x*d,vector.y*d,vector.z*d,cos(h)))
      }
      const lift=x[s>0?93:94]+(lead?.255:.378)*reach+(!lead?.24:0)*beat(streaming,.12,.65,1)+streaming*((lead?.097:.40)+.073*sin(clock*23-i*1.57)+.036*sin(clock*8-i*.8))
      aim.premultiply(q.setFromAxisAngle(X,-lift+.028*x[91]*sin(42*clock+i*.4+s)))
      parent.invert().multiply(aim)
      const a=side.from[i],z=side.to[i]
      if(init){a.copy(parent);z.copy(parent)}
      else{a.copy(z);z.rotateTowards(parent,H*19)}
      parent.copy(aim)
    }
  }
  function put(slot,turn){
    if(slot)slot.j.quaternion.copy(slot.r).multiply(turn)
  }
  function turn(slot,x,y=0,z=0){put(slot,q.setFromEuler(eu.set(x,y,z,'XYZ')))}
  function write(state){
    for(let i=0;i<x.length;i++)out[i]=mix(prev[i],x[i],rem/H)
    body.y=out[0]+(mode==='dive'?0:depth*ramp(state.deep??0,0,1));body.pitch=out[1];body.roll=out[2]
    const elapsed=timed(state)?state.length-state.t:age+rem
    const open=state.open??mouth(mode,elapsed,elapsed/(state.length||duration[mode]||1)),suck=state.mode==='suck'
    const sub=ramp(out[0],.02,-2.8)
    const lower=(suck?.70:.64)*open,upper=-(suck?.56:.41)*open
    turn(jaw,lower);turn(crown,upper)
    if(flex&&jaw){
      const size=out[90]>.0001?out[90]:0
      jaw.j.scale.set(throat.x*(1+.16*size),throat.y*(1+.11*size),throat.z)
    }
    turn(tongue,-lower-.081*ramp(open,.7,1)+out[4])
    if(flex&&tongue)tongue.j.position.set(0,-.08-.07*open,1.69+.40*open-(suck?.32:0)).applyAxisAngle(X,-lower)
    turn(dorsal,out[3])
    for(let i=0;i<3;i++)turn(tail[i],out[5+i],out[8+i])
    for(let k=0;k<2;k++){
      const side=sides[k],{b,s,axis,chain}=side
      put(side.lid,q.setFromAxisAngle(axis,min(2.1,max(0,out[b]))))
      put(side.eye,q.setFromAxisAngle(axis,min(.2,.2*open+out[b+1])))
      turn(side.fin,0,0,s*out[b+2]);turn(side.web,0,s*out[b+3])
      turn(side.beard,0,s*out[92]*.72,s*(out[b+4]+open*.26));turn(side.curl,0,s*mix(out[b+5],.37,sub))
      for(let i=0;i<5;i++)put(chain[i],q.slerpQuaternions(side.from[i],side.to[i],rem/H))
      side.bend?.update(s>0||state.arm!==false)
    }
    return body
  }
  function face(){
    yaw.identity()
    for(let node=J.body?.parent;node;node=node.parent)yaw.premultiply(node.quaternion)
    far=yaw.y*yaw.w+yaw.x*yaw.z>0?1:-1
  }
  function remember(state){
    prior.open=state.open;prior.mode=state.mode;prior.phase=state.phase;prior.arm=state.arm
    prior.deep=state.deep??0;prior.rising=state.rising;prior.t=state.t;prior.length=state.length
  }
  function timed(s){return s.length>0&&Number.isFinite(s.t)}
  function reset(state,nap){
    face();remember(state)
    rem=clock=crossing=0;mode=state.mode
    age=timed(state)?max(0,state.length-state.t):0
    init=true;tick(state,age,timed(state)?state.t:Infinity,prior.deep,nap);init=false
    return write(state)
  }
  function enter(state){
    // During dive the game supplies the descent directly. Transfer that
    // displacement to the spring when switching back to world coordinates.
    if(mode==='dive'){
      const d=depth*ramp(prior.deep,0,1)
      x[0]-=d;prev[0]-=d
    }
    mode=state.mode
    crossing=mode==='under'?(x[0]>-4?1:0):mode==='rise'?(x[0]>-4?4:0):x[0]<-2?2:0
  }
  function update(dt,state){
    if(!mode||dt>.1||dt<0)return reset(state)
    face()
    const time=timed(state),now=time?max(0,state.length-state.t):0
    const change=mode!==state.mode||time&&timed(prior)&&state.t>prior.t+.12
    const edge=change&&time?max(0,dt-now):0
    let pending=change
    rem+=dt
    while(rem>=H-1e-10){
      rem-=H
      if(pending&&dt-rem>edge+1e-10){
        enter(state);age=time?now-rem-H:dt-rem-H;pending=false
      }
      age+=H
      if(pending)tick(prior,age,timed(prior)?prior.t-dt+rem:Infinity,prior.deep)
      else tick(state,age,time?state.t+rem:Infinity,mix(prior.deep,state.deep??0,1-rem/dt))
    }
    if(pending){enter(state);age=now-rem}
    remember(state)
    return write(state)
  }
  function dispose(){
    for(const slot of rest)slot.j.quaternion.copy(slot.r)
    if(flex&&jaw)jaw.j.scale.copy(throat)
    if(flex&&tongue)tongue.j.position.copy(home)
    for(const side of sides)side.bend?.dispose()
    mode=null
  }
  return {update,reset,dispose}
}
