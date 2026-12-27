import * as T from 'three'
// Supply a spine from the god's hand to the live cloud. The return value
// controls the radiance of both the channel and the moving light.
export function bolt({rnd,add},spine,seed,energy=1){
 const R=rnd(seed),v=[],uv=[],ix=[],V=p=>new T.Vector3(...p)
 function strand(path,width,branch){
  let a=path.map(V);const roots=[]
  for(let n=0;n<5;n++){
   const b=[a[0]]
   for(let j=1;j<a.length;j++){
    const p=a[j-1],q=a[j],l=p.distanceTo(q)
    b.push(p.clone().lerp(q,.5).addScaledVector(new T.Vector3(R()-.5,R()-.5,R()-.5),l*.25),q)
   }
   a=b
  }
  for(let j=0;j<a.length;j++){
   const t=j/(a.length-1),p=a[j],i=v.length/3
   const d=a[Math.min(a.length-1,j+1)].clone().sub(a[Math.max(0,j-1)])
   const n=new T.Vector3(-d.y,d.x,0).normalize().multiplyScalar(width*(.97+.16*R())*(branch?1.-t:.93))
   v.push(...p.clone().add(n).toArray(),...p.clone().sub(n).toArray())
   uv.push(-1,branch?.49:1,1,branch?.49:1)
   if(j)ix.push(i-2,i-1,i,i,i-1,i+1)
   if(!branch&&j%38===16){
     let s=(R()<.5?1:-1)*(.33+R()*.53)
     roots.push([[p.toArray(),[p.x-.45,p.y+s*.23,p.z],[p.x-.69,p.y+s*.81,p.z],[p.x-1.42,p.y+s,p.z]],.089,true])
   }
  }
  for(const args of roots)strand(...args)
 }
 // Collect branch roots after meshing the uninterrupted main channel.
 strand(spine,.269,false)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 const power={value:energy}
 const obj=add(new T.Mesh(g,new T.ShaderMaterial({
  uniforms:{power},transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 q; void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;uniform float power;
  void main(){float a=abs(q.x);vec3 c=vec3(3.2,2.7,1.6)*(1.-smoothstep(.039,.108,a))+vec3(.18,.61,1.5)*exp(-4.3*a);
   gl_FragColor=vec4(c,power*q.y*(1.-a));}`
 })))
 obj.renderOrder=1112
 const light=add(new T.PointLight('#8adfff',energy*9,6,1.65));light.position.copy(V(spine[0])).z+=.42
 return k=>{power.value=k;light.intensity=k*9}
}
