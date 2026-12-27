import * as T from 'three'
// Build once with bind-space origins. The returned hierarchy also carries the two banks of hair.
export function wake(ctx){
 const node=n=>ctx.scene.getObjectByName(n)
 const torso=node('torso'),neck=node('neck'),heart=node('heart')
 torso.attach(neck)
 for(let name of ['jaw','irisR','beardL','beardR'])neck.attach(node(name))
 if(node('irisL'))neck.attach(node('irisL'))
 torso.attach(heart)
 for(let side of ['L','R']){
   let prev=torso
   for(let part of ['shoulder','elbow','wrist','fingers']){
    let child=node(part+side)
    prev.attach(child)
    prev=child
   }
   torso.attach(node('cloak'+side))
   torso.attach(node('aegis'+side))
   node('aegis'+side).visible=false
 }
 torso.position.set(3.43,7.24,-10.51)
 torso.rotation.set(.022,-.065,-.09,'YXZ')
 neck.position.set(2.1,-.24,2.13)
 neck.rotation.set(.13,-.39,-.575,'YXZ')
 neck.scale.setScalar(1.23)
 heart.position.x=-2.4;heart.position.y=-4.85;heart.position.z=4.01
 node('shoulderL').rotation.z=-.04
 node('elbowL').rotation.x=-.614
 node('wristL').rotation.set(.23,-.27,.41)
 // Swing the elbow in, but keep the palm aligned with the meadow.
 const upper=node('shoulderL'),fore=node('elbowL'),hand=node('wristL')
 const palm=upper.quaternion.clone().multiply(fore.quaternion).multiply(hand.quaternion)
 upper.rotation.z=.29;fore.rotation.set(-1.035,-.38,0,'YXZ')
 hand.quaternion.copy(upper.quaternion).multiply(fore.quaternion).invert().multiply(palm)
 node('fingersL').rotation.x=.58
 node('shoulderR').rotation.z=.18
 node('elbowR').rotation.set(-.36,-.29,0)
 node('irisR').position.x-=.056
 node('irisR').position.y-=.042
 torso.updateMatrixWorld(true)
 const light=ctx.add(new T.PointLight('#ff9a22',22,7))
 light.position.copy(heart.localToWorld(new T.Vector3(0,0,1.19)))
 return {torso,neck,heart,node,light}
}
import {bank} from './air.js'
import {fleece,weave} from './fleece.js'
// The curls hold their profile near the eyes. Outward the same relief
// as the ground takes over and small free plumes break up the contour.
// The carved locks and their vapour tips share the same lilac shadows and ivory light.
const pearl=`
 vec3 pearl(vec3 c){
   float y=dot(c,vec3(.24,.66,.10));
   return y*mix(vec3(1.117,.902,1.34),vec3(1.148,.97,.864),smoothstep(.225,.696,y));
 }`
export function mane(ctx,head,sleep=false){
 head.updateWorldMatrix(true,true)
 const R=ctx.rnd(411)
 head.traverse(o=>{
  if(!o.isMesh)return
  let name=o.material.name,skin=sleep&&/Pentelic/.test(name)
  if(!skin&&!/rain silver|cloud blue|foam/.test(name))return
  o.material=new T.ShaderMaterial({uniforms:{wool:{value:fleece(ctx.rnd)}},
   vertexShader:`varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 p,n;${weave}${pearl}
    void main(){
     vec3 m=normalize(n);
     float l=dot(m,normalize(vec3(-.72,.92,.44)));
     vec3 v=vapour(p*.74,m,l);
     vec3 body=mix(vec3(.12,.106,.23),vec3(.86,.694,.582),smoothstep(-.86,1.,l));
     vec3 col=mix(body,v,${skin?'.3':'.67'});
     col=${skin?'col*vec3(1.23,.78,.56)':name.startsWith('cloud')?'pearl(col*.76)':'pearl(col)'};
     gl_FragColor=vec4(col,1.);
    }`})
 })
 const locks=[]
 for(let side of [-1,1])for(let i=0;i<53;i++){
  const t=R(),a=R(),x=i<22?side*(2.33+1.49*a):i<39?side*(.4+2.18*a):side*(.35+2.19*a)
  const y=i<22?-1.65+t*3.18:i<39?-2.13-1.11*t:2.37+.51*t-.09*x*x
  const z=i<22?1.83:i<39?2.54:1.55
  const w=(.6+1.68*R())*(i>=39?.86:1)
  const o=bank(ctx,0,0,0,w,w*(.48+.38*R()),i%6+1,.04,.79)
  o.material.fragmentShader=pearl+o.material.fragmentShader.replace('vec4(col,alpha*fade)','vec4(pearl(col),alpha*fade)')
  o.renderOrder=-859+i;o.fade.value=.82
  locks.push([o,new T.Vector3(x,y,z)])
 }
 const update=()=>{
  head.updateWorldMatrix(true,false)
  const scale=head.getWorldScale(new T.Vector3()).x
  for(let [o,v] of locks){
   o.position.copy(v).applyMatrix4(head.matrixWorld)
   o.scale.setScalar(scale)
  }
 }
 update()
 return update
}
