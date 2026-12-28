// Install before silk() on a dedicated clone. The projected shapes are
// authored facing left. Reflect the projection plane for a rightward attack.
export function shadowPose(T,J){
  const V=T.Vector3,Q=T.Quaternion,z=new V(0,0,1)
  const root=J.root,frame=new T.Group()
  root.add(frame)
  frame.visible=false
  const shapes=[]
  const ink=new T.MeshBasicMaterial({side:T.DoubleSide,color:0})
  function contour(path){
    const s=new T.Shape()
    for(const v of path){
      if(v.length===2)s.moveTo(...v)
      else s.bezierCurveTo(...v)
    }
    return new T.ShapeGeometry(s,12)
  }
  function plate(parent,path,name){
    const o=new T.Mesh(contour(path),ink)
    o.userData.mask='body'
    o.name=name
    shapes.push(o)
    parent.add(o)
    return o
  }
  const paw=new T.Group()
  frame.add(paw)
  // The outside corner of the elbow carries the weight. The straight
  // forearm ends at a second corner under the spread knuckles.
  plate(paw,[[.13,.37],[-.65,.21,-1.62,-.13,-2.16,-.05],
    [-2.49,.62,-2.92,1.98,-3.3,2.52],[-3.63,2.78,-4.31,2.73,-4.37,2.28],
    [-4.54,1.85,-3.83,1.72,-3.65,1.59],[-3.46,.53,-3.46,-1.06,-2.61,-1.19],
    [-1.83,-1.25,-.32,-.79,.34,-.53],[.58,-.34,.42,.3,.13,.37]],'shadowArm')
  const fingers=[[-3.74,2.38,-1.23,1.05],[-4.03,2.21,-.41,1.31],[-4.05,1.96,.31,1.14]].map(([x,y,a,l],i)=>{
    const digit=plate(paw,[[.14,.18],[-.26,.24,-.43,.16,-.63,.19],
        [-.94,.27,-1.41,.03,-1.24,-.64],[-1.28,-.27,-1.12,-.12,-.81,-.16],
        [-.67,-.23,-.51,-.14,-.38,-.16],[-.09,-.28,.19,-.25,.14,.18]],'shadowTalon'+i)
    digit.position.set(x,y,0)
    digit.scale.x=l
    return {digit,a,x,y,l,i}
  })
  const face=new T.Group()
  frame.add(face)
  const bill=plate(face,[[-.29,.43],[-1.16,.41,-1.91,-.15,-1.44,-.82],
    [-1.48,-.42,-1.27,-.24,-.78,-.22],[-.32,-.23,-.05,.08,-.29,.43]],'shadowBill')
  const jaw=plate(face,[[.16,.17],[-.26,.03,-.74,.01,-1.05,-.13],
    [-.86,-.33,-.28,-.42,.09,-.2],[.2,-.12,.22,.07,.16,.17]],'shadowMandible')
  jaw.position.set(-.3,-.16,0)
  bill.userData.mask=jaw.userData.mask='bill'
  const eye=plate(face,[[-.11,.065],[.05,.025,.13,.02,.25,.105],[.17,-.043,.034,-.084,-.11,.065]],'shadowEye')
  eye.userData.mask='eye'
  eye.position.z=.04
  const throat=plate(face,[[.28,.45],[1.84,.12,1.56,-.52,.88,-1.06],
    [.34,-1.55,1.09,-1.89,1.73,-2.14],[1.03,-2.77,-.44,-1.7,-.02,-1.09],
    [.31,-.64,1.24,-.49,-.13,-.31],[-.4,-.23,-.27,.53,.28,.45]],'shadowThroat')
  throat.position.z=-.1
  // Span the changing distance between the ruff and the nape while
  // the neck uncoils. The last bend takes over in the held silhouette.
  const link=plate(frame,[[0,.24],[.31,.24,.63,.36,1,.46],
    [1.32,.47,1.31,-.42,1,-.46],[.58,-.38,.33,-.28,0,-.24],
    [-.3,-.24,-.3,.24,0,.24]],'shadowNape')
  const mantle=plate(frame,[[-.58,.13],[-.15,.49,.59,.22,1.1,-.28],[.75,-.13,.41,-.09,.02,-.48],[-.26,-.32,-.5,-.05,-.58,.13]],'shadowMantle')
  const wing=J.wingL1,bills=[]
  J.head.traverse(o=>{if(o.isMesh&&o.material.name==='glow | beak')bills.push(o)})
  const basis=new Q().setFromEuler(new T.Euler(-Math.PI/2,0,0))
  const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  // Retain the animated leg surface for the first part of the lift.
  // At the handover its four links still exactly match their source.
  const leg=J.foreL1.clone(true),links=[]
  J.foreL1.parent.add(leg)
  leg.traverse(o=>{
    if(!o.isMesh&&J[o.name])links.push([o,J[o.name]])
    o.name=''
  })
  leg.visible=false
  const changed=new Map()
  function save(o){
    changed.set(o,{o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),v:o.visible,after:new Q()})
  }
  for(const j of [J.body,J.chest,J.hindL1,J.hindR1,J.head,J.neck1,J.neck2])for(const mesh of j.children)if(mesh.isMesh)save(mesh)
  for(const j of [...bills,wing,J.wingR1,J.jaw,J.foreL1,J.neck1])save(j)
  wing.traverse(o=>{if(o!==wing&&!o.isMesh)save(o)})
  const wingPosition=new V(),wingScale=new V()
  let active=false
  function restore(){
    if(!active)return
    for(const {o,p,q,s,v,after} of changed.values()){
      // A new motion.update may already have supplied fresh rotations.
      if(o.quaternion.equals(after))o.quaternion.copy(q)
      if(o===wing&&o.position.equals(wingPosition))o.position.copy(p)
      if(o!==J.neck1&&(o!==wing||o.scale.equals(wingScale)))o.scale.copy(s)
      o.visible=v
    }
    frame.visible=leg.visible=active=false
  }
  const tip=new V(),offset=new V(),parent=new Q(),bank=new Q(),reflect=new Q(0,1,0,0)
  const neck=[J.neck1,J.neck2], hips=[J.hindL1,J.hindR1], fan=[-.088,-.005,.071,.129,.19,.217,.254]
  function pose({bankAngle=0,claw=0,open=0,through=false,bite=false}={}){
    restore()
    for(const a of changed.values()){
      a.p.copy(a.o.position);a.q.copy(a.o.quaternion);a.s.copy(a.o.scale);a.v=a.o.visible
    }
    frame.visible=active=true
    frame.quaternion.copy(root.quaternion).invert()
    frame.scale.x=root.quaternion.y>0?-1:1
    frame.updateWorldMatrix(true,false)
    const locate=(o,j)=>frame.worldToLocal(j.getWorldPosition(o))
    locate(mantle.position,wing);mantle.position.y+=.74
    locate(face.position,J.head)
    locate(tip,J.beakTip)
    // Keep the drawn hook registered to the 3D target during the idle glance.
    const span=Math.hypot(face.position.x-tip.x,face.position.y-tip.y)
    face.scale.setScalar(span/Math.hypot(1.44,.82))
    face.position.z+=3
    face.rotation.z=Math.atan2(face.position.y-tip.y,face.position.x-tip.x)-Math.atan2(.82,1.44)
    const coil=ease(J.neck2.rotation.x,.15,1.36)
    locate(link.position,J.neck2)
    offset.copy(face.position)
    offset.x+=.38*coil;offset.y-=1.34*coil
    link.position.lerp(offset,ease(coil,.18,.7))
    locate(offset,J.neck1).sub(link.position)
    link.rotation.z=Math.atan2(offset.y,offset.x)
    link.scale.set(Math.hypot(offset.x,offset.y),1-ease(coil,.61,.985),1)
    link.visible=!bite&&coil<.985
    throat.visible=coil>0
    throat.scale.setScalar(coil)
    throat.rotation.z=-face.rotation.z
    for(const j of neck)for(const mesh of j.children)if(mesh.isMesh)mesh.scale.multiplyScalar(1-.8*coil)
    jaw.rotation.z=-.08+.86*open
    for(const o of bills)o.visible=false
    face.visible=J.neck1.visible=!bite
    J.jaw.visible=J.wingR1.visible=false
    J.foreL1.visible=claw<.12
    const lift=ease(claw,.12,.72),retire=ease(claw,.12,.38)
    leg.visible=claw>=.12&&retire<1
    for(const [copy,src] of links){
      copy.position.copy(src.position);copy.quaternion.copy(src.quaternion);copy.scale.copy(src.scale)
    }
    leg.scale.multiplyScalar(1-retire)
    paw.visible=lift>0&&!bite
    locate(paw.position,J.foreL1)
    paw.position.x-=.31*lift
    paw.rotation.z=1.25*(1-claw)
    paw.scale.setScalar(lift)
    // A held hand is wide. Only the contracting palm of the strike
    // draws the hooks together, independent of how fast the arm rises.
    const grip=ease(1-J.foreL4.scale.x,.005,.215)
    const blend=(a,b)=>a+(b-a)*grip
    for(const {digit,a,x,y,l,i} of fingers){
      digit.visible=!through
      digit.position.set(blend(x,-4.23+.36*i),blend(y,2.21-.12*i),0)
      digit.rotation.z=blend(a,.32+.1*i)
      digit.scale.set(blend(l,i===1?.93:.83),blend(1,.83),1)
    }
    // Interrupts can drop the shoulder before the painted wrist has
    // finished its arc. Shorten the reach just enough to clear the road.
    if(paw.visible){
      let reach=lift
      const sin=Math.sin(paw.rotation.z),cos=Math.cos(paw.rotation.z)
      for(const o of paw.children)if(o.visible){
        const points=o.geometry.attributes.position
        const a=paw.rotation.z+o.rotation.z
        const dx=Math.sin(a)*o.scale.x,dy=Math.cos(a)*o.scale.y
        const base=o.position.x*sin+o.position.y*cos
        for(let i=0;i<points.count;i++){
          const y=base+dx*points.getX(i)+dy*points.getY(i)
          if(y*reach<.024-paw.position.y)reach=(paw.position.y-.024)/-y
        }
      }
      paw.scale.setScalar(reach)
    }
    // Use the reader's existing chest oscillator, never a second clock.
    const breath=J.chest.rotation.x
    wing.parent.getWorldQuaternion(parent).invert()
    for(let i=0;i<5;i++)J['secL'+i].scale.z=.92
    wing.position.add(offset.set(.31*frame.scale.x,.17,0).applyQuaternion(parent))
    wing.scale.setScalar(.747-.17*breath)
    wing.quaternion.copy(parent)
    if(frame.scale.x<0)wing.quaternion.multiply(reflect)
    wing.quaternion.multiply(bank.setFromAxisAngle(z,1.54+bankAngle-.68*breath)).multiply(basis)
    for(let i=2;i<=4;i++)J['wingL'+i].rotation.set(0,0,0)
    J.wingL2.rotation.y=.028
    for(let i=0;i<7;i++)J['primL'+i].rotation.set(0,fan[i],0)
    for(let i=0;i<5;i++)J['secL'+i].rotation.set(0,.217-.042*i,0)
    for(const mesh of J.chest.children)if(mesh.isMesh)mesh.scale.z=bite?.62:1
    for(const mesh of J.body.children)if(mesh.isMesh)mesh.scale.y=.56
    for(const mesh of J.head.children)if(mesh.isMesh)mesh.scale.z=.72
    for(const j of hips)for(const mesh of j.children)if(mesh.isMesh)mesh.scale.z=.89
    wingPosition.copy(wing.position);wingScale.copy(wing.scale)
    for(const a of changed.values())a.after.copy(a.o.quaternion)
  }
  pose.restore=restore
  pose.dispose=()=>{
    restore();frame.removeFromParent();leg.removeFromParent()
    ink.dispose();for(const m of shapes)m.geometry.dispose()
  }
  return pose
}
