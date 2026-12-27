// Dawn's risen head uses the original bind coordinates under the head pivot.
import * as T from 'three'
import {bank} from './cloud.js'
export function smile(ctx,neck){
 const node=n=>neck.getObjectByName(n)
 const locks=mane(ctx,neck)
 // Lift the cheeks as the lids close, arching both eyes over the smile.
 const lids=[]
 for(const side of ['L','R'])node('iris'+side).traverse(o=>{
   if(!o.isMesh)return
   o.geometry=o.geometry.clone()
   let p=o.geometry.attributes.position
   lids.push([p,p.array.slice()])
 })
 const jaw=node('jaw')
 const mouth=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:'#48202e'}))
 neck.add(mouth)
 mouth.position.set(0,-1.27,2.121)
 const teeth=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:'#fff1d2'}))
 teeth.position.set(0,-1.127,2.239)
 neck.add(teeth)
 // Raise the corners under the moustache as the jaw drops.
 for(const part of [mouth,teeth]){
   const a=part.geometry.attributes.position
   for(let i=0;i<a.count;i++){
     const x=a.getX(i)
     a.setY(i,a.getY(i)+(part===teeth ? .85 : .58)*x*x)
   }
   part.geometry.computeVertexNormals()
 }

 return (laugh,shake,draw,visible)=>{
   jaw.rotation.x=-.06*draw+.2*laugh+.063*shake
   jaw.position.y=-1.15-.46*laugh-.069*shake
   teeth.visible=mouth.visible=laugh>.05
   teeth.scale.set(.676*laugh,.104*laugh,.09*laugh)
   mouth.scale.set(.88*laugh,.07+.362*laugh+.056*shake,.095)
   for(let sign of [-1,1]){
    const eye=node(sign<0?'irisL':'irisR')
    eye.position.set(sign*.84,.119+.045*laugh,1.69+.103*laugh)
    eye.scale.y=1-.68*laugh
    eye.rotation.z=sign*(.016-.16*laugh)
    eye.rotation.x=.397*laugh
   }
   for(let [p,src] of lids){
    for(let j=0;j<p.count;j++){
      const x=src[3*j],d=src[3*j+2]
      p.setY(j,src[3*j+1]+laugh*(.215-1.48*x*x-.12*d))
    }
    p.needsUpdate=true
   }

   locks(visible)
 }
}
import {fleece,weave} from './fleece.js'
// The curls hold their profile near the eyes. Outward the same relief
// as the ground takes over and small free plumes break up the contour.
export function mane(ctx,head,sleep=false){
 head.updateWorldMatrix(true,true)
 const R=ctx.rnd(411)
 head.traverse(o=>{
  if(!o.isMesh)return
  let name=o.material.name,skin=sleep&&/Pentelic/.test(name)
  if(!skin&&!/rain silver|cloud blue|foam/.test(name))return
  o.material=new T.ShaderMaterial({uniforms:{wool:{value:fleece(ctx.rnd)}},
   vertexShader:`varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 p,n;${weave}
    void main(){
     vec3 m=normalize(n);
     float l=dot(m,normalize(vec3(-.72,.92,.44)));
     vec3 v=vapour(p*.74,m,l);
     vec3 body=mix(vec3(.12,.106,.23),vec3(.86,.694,.582),smoothstep(-.86,1.,l));
     vec3 col=mix(body,v,${skin?'.3':'.67'});
     col*=${skin?'vec3(1.23,.78,.56)':name.startsWith('cloud')?'vec3(.71,.71,.87)':'vec3(1.)'};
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
  o.renderOrder=1210+i*.1;o.fade.value=.82
  locks.push([o,new T.Vector3(x,y,z)])
 }
 const update=(visible=true)=>{
  head.updateWorldMatrix(true,false)
  const scale=head.getWorldScale(new T.Vector3()).x
  for(let [o,v] of locks){
   o.visible=visible;o.position.copy(v).applyMatrix4(head.matrixWorld)
   o.scale.setScalar(scale)
  }
 }
 update()
 return update
}
