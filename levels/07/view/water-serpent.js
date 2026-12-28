import {makeChange} from './change.js'
// The drowned Fossil Eater. All distances on the train run from nape to cuff.
const {sin,cos,abs,min,max,sqrt,PI,floor}=Math
const S=sin(.59), C=cos(.59), N=82, M=24, H=1.18, S0=1/20 // S0: metres in a unit of the rules
function mix(a,b,x){return a+(b-a)*x}
function ramp(x,a,b){x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
function pulse(x,a,b,c){return ramp(x,a,b)*ramp(x,c,b)}
function material(T,shared,part){
 const tube=part<2,front=part===1
 const m=new T.ShaderMaterial({
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...shared},fog:true,
  vertexColors:!tube,side:front?T.FrontSide:tube?T.BackSide:T.DoubleSide,
  transparent:true,depthWrite:!tube,forceSinglePass:true,
  vertexShader:`
  #include <fog_pars_vertex>
  varying vec3 n,p;
  varying vec4 v;
  ${tube?'attribute vec3 trainAxis;':''}
  uniform float time;
  uniform vec4 cutA,cutB;
  void main(){
   ${tube?`
    float l=uv.x-time*1.72;
    float r=.019*sin(3.2*l+uv.y*4.)+.011*sin(6.1*l-3.*uv.y);
    float h=min(dot(cutA,vec4(position,1.)),dot(cutB,vec4(position,1.)));
    p=position+normal*r*smoothstep(.55,1.2,h);n=normal;
    float along=dot(trainAxis,normalize(cameraPosition-p));
    v=vec4(l,uv.y,step(uv.y,-.5),uv.y<0.?uv.x:along);`:`
    p=(instanceMatrix*vec4(position,1.)).xyz;
    n=mat3(instanceMatrix)*normal;
    v=vec4(color.rgb,position.x*sign(instanceMatrix[0].z));`}
   vec4 mvPosition=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
  }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec3 n,p;
   varying vec4 v;
   uniform vec4 cutA,cutB;
   uniform float fire;
   float hash(vec2 p){
     vec3 k=fract(p.xyx*vec3(.1031,.103,.0973));
     k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);
   }
   float noise(vec2 p){
     vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
     return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+1.),u.x),u.y);
   }
   float stripe(float f,float w){
     float d=max(.001,fwidth(f)*.62);
     return 1.-smoothstep(w-d,w+d,abs(f));
   }
   void main(){
    float h=min(dot(cutA,vec4(p,1.)),dot(cutB,vec4(p,1.)));
    if(h<0.)discard;
    vec3 N=normalize(n),eye=normalize(cameraPosition-p);
    ${tube?`
     float z=abs(dot(N,eye)),x=v.x;
     // Use incidence in the local cross-section. Otherwise every point
     // on a receding shoulder becomes a grazing highlight at the door.
     z=min(1.,z*inversesqrt(max(.09,1.-v.w*v.w)));
     float f=sqrt(max(0.,1.-z*z));
     float w=.018*sin(2.7*x+v.y*2.)+.009*sin(6.2*x-v.y*3.);
     float chop=noise(vec2(3.6*x,7.*v.y))-.5;
     float u=f+w+.064*chop+.009*sin(21.*x+chop*4.);
     ${front?`
      float lift=noise(vec2(1.7*x,v.y*16.+3.*w));
      float sky=smoothstep(-.45,.42,N.y);
      vec3 cold=mix(vec3(.92,.33,.13),vec3(.22,.54,.91),sky);
      float bank=smoothstep(.61,.86,u+.32*(lift-.5));
      float graze=mix(smoothstep(.78,.97,f),1.,smoothstep(.0,2.25,h));
      float a=bank*(.13+.26*lift)*graze;
      vec3 c=cold*a;

      float crest=1.2*stripe(u-.84,.009+.014*lift)*smoothstep(.26,.64,lift)
         +.74*stripe(u-.936,.006)*smoothstep(-.22,.19,chop)
         +.28*stripe(u-.63,.011)*smoothstep(.45,.75,lift);
      crest*=graze;
      crest+=1.-smoothstep(.055,.185,z+.06*chop);
      crest+=.58*(1.-smoothstep(.01,.10+.06*chop,h));
      vec3 light=mix(vec3(1.,.61,.3),vec3(.83,1.1,1.36),sky);
      c+=light*crest;a+=crest;
      float wick=abs(cos(v.y)+.018*sin(3.*x)+.015*chop);
      float halo=fire*exp(-7.8*wick);
      float core=fire*(1.-smoothstep(.024,.088,wick));
      c+=vec3(1.5,.38,.023)*halo+vec3(2.7,1.3,.32)*core;
      a=clamp(a+.43*halo+.72*core,0.,1.);
      gl_FragColor=vec4(c/max(.001,a),a);`:`
      vec3 c=mix(vec3(.036,.0007,.008),vec3(.31,.004,.03),f*f);
      c*=.64+.47*z+.09*chop;
      if(v.z<.5&&h<.018)discard;
      float wall=smoothstep(.02,.74,h);
      vec3 garnet=vec3(.081,.001,.012)*(1.-v.z*.61*(1.-v.w));
      gl_FragColor=vec4(mix(garnet,c,wall),1.-wall*.91*smoothstep(.72,.955,u));`}
    `:`
     if(dot(N,eye)<0.)N=-N;
     float sun=max(0.,dot(N,vec3(-.57,.65,.5)));
     vec3 c=v.rgb*(.46+.95*sun+.34*sun*sun*sun*sun);
     ${part===2?`
      c*=mix(vec3(.24,.065,.09),vec3(1.,.9,.8),smoothstep(-.4,.03,v.w));
      c+=fire*vec3(.96,.41,.035)*(.62+sun);`:''}
     gl_FragColor=vec4(c,1.);`}
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 return m
}
export function createWaterSerpent(T,{bone,spine,sail}){
 const vec=()=>new T.Vector3(),list=n=>Array.from({length:n},vec)
 const joint=()=>({position:vec(),quaternion:new T.Quaternion(),scale:1})
 const head=joint(),tail=joint(),points=list(N+8),rimsX=[NaN,NaN]
 points.radius=new Float32Array(points.length)
 const group=new T.Group(),api={group,head,tail,jaw:0,lid:0,crest:0,throat:0,points,reset,update,rims:()=>rimsX,dispose}
 head.scale=H
 const uniforms={time:{value:0},fire:{value:0},cutA:{value:new T.Vector4()},cutB:{value:new T.Vector4()}}
 const tube=new T.BufferGeometry(),rows=3*N+3,V=rows*(M+1)
 function attr(name,size){
   const b=new T.BufferAttribute(new Float32Array((V+7200)*size),size).setUsage(T.DynamicDrawUsage)
   tube.setAttribute(name,b);return b.array
 }
 const P=attr('position',3),D=attr('normal',3),U=attr('uv',2),axes=attr('trainAxis',3),ix=[],sn=[],cs=[]
 for(let j=0;j<=M;j++){sn.push(sin(j*2*PI/M));cs.push(cos(j*2*PI/M))}
 for(let i=0;i<rows;i++)for(let j=0;j<=M;j++){
   let k=i*(M+1)+j
   U[2*k+1]=j*2*PI/M
   if(i&&j)ix.push(k-M-2,k,k-1,k-M-2,k-M-1,k)
 }
 tube.setIndex(ix)
 const dark=new T.BufferGeometry()
 for(const name in tube.attributes)dark.setAttribute(name,tube.attributes[name])
 dark.setIndex(new T.BufferAttribute(new Uint16Array(ix.length+7200),1).setUsage(T.DynamicDrawUsage))
 dark.index.array.set(ix)
 const back=new T.Mesh(dark,material(T,uniforms,0)),film=new T.Mesh(tube,material(T,uniforms,1))
 const bones=new T.InstancedMesh(bone,material(T,uniforms,2),N)
 const fins=new T.InstancedMesh(spine,material(T,uniforms,3),3*N)
 group.add(back,bones,fins,film)
 for(const o of group.children){o.frustumCulled=false;o.renderOrder=10+group.children.indexOf(o)}
 function dispose(){
   for(const o of group.children)o.material.dispose()
   bones.dispose();fins.dispose();tube.dispose();dark.dispose()
 }
 const a=vec(),b=vec(),c=vec(),d=vec(),v=vec(),out=vec(),mat=new T.Matrix4(),axis=vec(),q=new T.Quaternion()
 const path=list(200),dist=new Float64Array(200)
 let total,segments,scan,slots,links,spikes,phase,cx,side,clock=0,fire,swallow,spin,stamp
 // Filter sharp second differences, then use a distance table for both skin and joints.
 function lengths(){
   total=0
   for(let i=1;i<=segments;i++)dist[i]=total+=path[i].distanceTo(path[i-1])
   scan=0
 }
 function sample(x,p){
   while(scan>0&&dist[scan]>x)scan--
   while(scan<segments-1&&dist[scan+1]<x)scan++
   return p.lerpVectors(path[scan],path[scan+1],(x-dist[scan])/max(.000001,dist[scan+1]-dist[scan]))
 }
 function frame(x,sign){
   sample(x,out)
   d.subVectors(sample(x-.36,a),sample(x+.36,b)).normalize()
   // local Z points to the head, local Y is the outward normal.
   b.set(-d.y*sign,d.x*sign,0)
   if(b.lengthSq()<1e-10)b.set(0,1,0)
   b.normalize()
   c.crossVectors(b,d)
 }
 function plane(p){
   return phase===3?min(p.y,19-p.y):(10.4-abs(p.x-cx))*S+(p.z+1.8)*C
 }
 function radius(x){
   if(api.molting)return morph.radius(x)
   return 1.15*(1-.59*ramp(x,phase===3?57:26,phase===3?73:34))+
     api.throat*.43*pulse(x,swallow-3.1,swallow,swallow+3.1)
 }
 // Scales an arrow has broken (rules/phases.js, breakScales): each one is known by its number on the train.
 // A gap keeps its place on the ring. The scales under the arrow fall off in two pieces each; one that slides
 // into a gap while the ring turns lies down, and stands up again behind it.
 const lost=new Float32Array(512),bits=[]
 let gaps=null,wide=2.5,broken=0,passed=0
 function intact(id,r){
   const n=id&511
   let off=null
   if(gaps)for(const g of gaps)if(Math.hypot(out.x-mid.x-g.x*S0,out.y-g.y*S0)<wide)off=g
   if(off){
     if(lost[n]<.5&&passed&&off.t>broken-.12&&plane(out)>0)for(let i=0;i<2&&bits.length<N;i++){
       const away=2.4+2.6*Math.random()
       bits.push({age:0,size:.5+.2*Math.random(),p:out.clone().addScaledVector(b,r+.3+.6*i),v:vec().copy(b).multiplyScalar(away).add(v.set(3*Math.random()-1.5,2+2*Math.random(),1+2*Math.random())),
         q:new T.Quaternion().setFromRotationMatrix(mat.makeBasis(c,b,d)),turn:vec().set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),speed:5+6*Math.random()})
     }
     lost[n]=off.t>broken-.12?1:min(1,lost[n]+passed/.09)
   }else lost[n]=passed?max(0,lost[n]-passed/(mode==='roll'?.16:.45)):0
   return 1-ramp(lost[n],0,1)
 }
 function falling(){
   for(let i=bits.length-1;i>=0;i--){
     const o=bits[i];o.age+=passed
     if(o.age>1.1||phase!==3){bits.splice(i,1);continue}
     o.v.y-=16*passed;o.p.addScaledVector(o.v,passed)
     o.q.premultiply(q.setFromAxisAngle(o.turn,o.speed*passed))
     fins.setMatrixAt(spikes++,mat.compose(o.p,o.q,v.setScalar(o.size*ramp(o.age,1.1,.55))))
   }
 }
 // Path is ordered head first. Offset counts links travelling inside the portals.
 function draw(sign,offset,through=false){
   if(total<.001)return
   if(api.record)api.record(segments)
   else if(!api.changing && mode==='open')morph.capture(segments,offset,prev,pole,spin)
   const spacing=api.ending ? total/api.extent : 1
   const n=Math.ceil(total*3),step=total/n
   // During the bridge the nape is on the receiving plane. Continue
   // along its tangent so the far half of the section is closed too.
   const extra=through?min(12,Math.ceil(2.6/step)):0
   for(let i=-extra;i<=n;i++){
     let x=step*i
     frame(x,sign)
     let r=radius(offset+x/spacing)*api.sheath
     // Join disjoint strips with zero area faces, discarded behind the pools.
     for(let j=0;j<=M;j++){
       const k=slots*(M+1)+j,l=k*3
       // azimuth from dorsal towards local +X
       let nx=b.x*cs[j]+c.x*sn[j],ny=b.y*cs[j]+c.y*sn[j],nz=b.z*cs[j]+c.z*sn[j]
       D[l]=nx;D[l+1]=ny;D[l+2]=nz
       P[l]=out.x+r*nx;P[l+1]=out.y+r*ny;P[l+2]=out.z+r*nz
       axes[l]=d.x;axes[l+1]=d.y;axes[l+2]=d.z
       U[2*k]=x/spacing+offset
     }
     slots++
   }
   for(let x=.5+((spin-offset)%1+1)%1-1-(through?2:0);x<total/spacing;x++){
     if(x<(through?-2:0))continue
     frame(x*spacing,sign)
     let l=x+offset,r=radius(l)*api.sheath,size=r/1.15
     // Keep the lit rib on the near side whichever way the serpent turns.
     mat.makeBasis(c,b,d).scale(v.set(size,size,api.ending?min(spacing,size*2):1)).setPosition(out)
     bones.setMatrixAt(links++,mat)
     if(api.molting){morph.rib(l,links-1,c,b,d,out,r);continue}
     if((phase===2||Math.round(l-spin-.5)%2===0)&&l>1&&plane(out)>-.9){
       const id=Math.round(l-spin-.5),whole=phase!==3?1:api.changing?1-lost[id&511]:intact(id,r)
       if(whole<.02)continue
       const h=whole*(phase===3?(.88+.17*sin((l-spin)*.57))*ramp(l,0,4)*ramp(l,72,61):1)
       mat.makeBasis(c,b,d).scale(v.set(size,size*h,size*(.3+.7*whole))).setPosition(out.addScaledVector(b,r-.04))
       fins.setMatrixAt(spikes++,mat)
     }
   }
   for(let i=0,k=Math.ceil(total);i<=k;i++){
     let x=total*i/k
     sample(x,out)
     if(plane(out)>=0){
       points[points.count].copy(out)
       points.radius[points.count++]=radius(offset+x/spacing)
     }
   }
 }
 // Close every cut including oblique and grazing contacts. Split each
 // triangular sector between adjacent rings into three tetrahedra with
 // the same outer diagonal as the skin, then slice them at 18 mm.
 const cuts=new Float64Array(50),verts=list(50),plus=new Uint8Array(4),minus=new Uint8Array(4)
 let capVertex,capIndex,normal
 function edge(i,j){
   const f=cuts[i]/(cuts[i]-cuts[j]),k=capVertex++
   a.lerpVectors(verts[i],verts[j],f).toArray(P,k*3)
   D[k*3+2]=1
   U[k*2]=mix(i%25===24?0:1,j%25===24?0:1,f);U[k*2+1]=-1
   return k
 }
 function triangle(i,j,k){
   a.fromArray(P,i*3)
   b.fromArray(P,j*3).sub(a);c.fromArray(P,k*3).sub(a)
   const flip=b.cross(c).dot(normal)>0,indices=dark.index.array
   indices[capIndex++]=i;indices[capIndex++]=flip?k:j;indices[capIndex++]=flip?j:k
 }
 function slice(i,j,k,l){
   let n=0,m=0
   if(cuts[i]>0)plus[n++]=i;else minus[m++]=i
   if(cuts[j]>0)plus[n++]=j;else minus[m++]=j
   if(cuts[k]>0)plus[n++]=k;else minus[m++]=k
   if(cuts[l]>0)plus[n++]=l;else minus[m++]=l
   if(!n||!m)return
   if(n===2){
     const x=edge(plus[0],minus[0]),y=edge(plus[0],minus[1])
     const z=edge(plus[1],minus[1]),w=edge(plus[1],minus[0])
     triangle(x,y,z);triangle(x,z,w)
   }else{
     const x=n===1?plus[0]:minus[0],other=n===1?minus:plus
     triangle(edge(x,other[0]),edge(x,other[1]),edge(x,other[2]))
   }
 }
 function closeCut(plane){
   normal=plane
   let last=-2
   for(let i=0;i<slots;i++){
     const k=75*i,h=i%2*25,g=25-h
     const center=verts[h+24].fromArray(P,k).lerp(a.fromArray(P,k+36),.5)
     const ht=cuts[h+24]=center.dot(plane)+plane.w-.018
     if(abs(ht)>2.02)continue
     for(let j=0;j<24;j++)cuts[h+j]=verts[h+j].fromArray(P,k+3*j).dot(plane)+plane.w-.018
     if(last===i-1&&(!split||split!==(i-1)*144)){
       for(let j=0;j<24;j++){
         const l=(j+1)%24
         slice(g+24,g+j,g+l,h+l)
         slice(g+24,g+j,h+j,h+l)
         slice(g+24,h+24,h+j,h+l)
       }
     }
     last=i
   }
 }
 function caps(){
   capVertex=V;capIndex=tube.drawRange.count
   dark.index.array.set(tube.index.array)
   closeCut(uniforms.cutA.value);closeCut(uniforms.cutB.value)
   dark.index.needsUpdate=true
   dark.setDrawRange(0,capIndex)
 }
 const ctl=list(8),old=list(8),saved=joint(),savedTail=joint(),prev={},savedPose=new Float64Array(6)
 const trim=list(200),delta=vec(),ab=vec(),bc=vec()
 function smooth(){
   // Redistribute the cubic into short chords before limiting the curvature.
   lengths()
   if(total<.05)return
   const n=min(195,Math.ceil(total*1.45))
   for(let i=0;i<=n;i++)sample(i*total/n,trim[i])
   segments=n
   for(let i=0;i<=n;i++)path[i].copy(trim[i])
   for(let pass=0;pass<180;pass++){
     let worst=0
     for(let i=1;i<n;i++){
       const p=path[i]
       ab.subVectors(path[i-1],p);bc.subVectors(path[i+1],p)
       const l=ab.length(),r=bc.length()
       if(l*r<1e-10)continue
       const bend=delta.copy(ab).multiplyScalar(1/l).addScaledVector(bc,1/r).length()
       const excess=bend-.314*(l+r)*.5
       if(excess>0){
         worst=max(worst,excess)
         p.addScaledVector(delta,.84*excess*l*r/((l+r)*bend))
       }
     }
     if(worst<.0005)break
     if(pass%2===1){
       lengths()
       for(let i=0;i<=n;i++)sample(i*total/n,trim[i])
       for(let i=0;i<=n;i++)path[i].copy(trim[i])
     }
   }
   lengths()
 }
 // C1 nape correction. Send the bend down successive vertebrae before
 // applying any remaining articulation at the skull.
 const neck=vec(),aft=vec(),wish=vec(),swing=new T.Quaternion(),raw=new T.Quaternion()
 function seat(){
   raw.copy(head.quaternion)
   if(total<1.6||plane(path[0])<0)return
   aft.set(0,0,-1).applyQuaternion(raw)
   neck.subVectors(sample(1.5,a),path[0]).normalize()
   const angle=neck.angleTo(aft)
   if(angle>.44&&phase===3){
     // Move the entire shoulder, keeping the far end of the train fixed.
     const reach=min(total-1,13)
     const delta=wish.copy(aft)
     if(delta.z>.16)delta.z=.16
     delta.normalize().sub(neck).multiplyScalar(min(1.9,1.3*(angle-.44)))
     for(let i=1;i<segments;i++){
       let l=dist[i],p=path[i]
       p.addScaledVector(delta,min(l,2.4)*ramp(l,reach,1.8))
     }
     smooth()
     neck.subVectors(sample(1.5,a),path[0]).normalize()
   }
   const error=neck.angleTo(aft)
   const limit=.54
   if(error>limit){
     swing.setFromUnitVectors(aft,neck)
     q.identity().slerp(swing,1-limit/error)
     head.quaternion.premultiply(q)
   }
 }
 function curve(k){
   segments=48
   for(let i=0;i<=48;i++){
     let x=i/48,y=1-x
     path[i].copy(ctl[k]).multiplyScalar(y*y*y).addScaledVector(ctl[k+1],3*x*y*y)
       .addScaledVector(ctl[k+2],3*x*x*y).addScaledVector(ctl[k+3],x*x*x)
   }
   if(k===0&&bow>0){
     // Carry the socket round the crown at a constant radius, then
     // leave tangentially towards the pool.
     const r=3.7,dir=ctl[3].x<cx?1:-1
     const start=archAngle,end=2.76
     const center=ab.copy(ctl[0])
     a.copy(center).addScaledVector(delta.set(dir*(sin(end)-sin(start)),cos(start)-cos(end),0),r)
     b.copy(a);b.x-=dir*1.68;b.y+=.21
     for(let i=0;i<=48;i++){
       let t=i/48,u=(t-.5)*2,v=1-u
       if(u<0){
         const theta=mix(start,end,t*2)
         c.copy(center).addScaledVector(delta.set(dir*(sin(theta)-sin(start)),cos(start)-cos(theta),0),r)
       }
       else c.copy(a).multiplyScalar(v*v*v).addScaledVector(b,3*u*v*v)
         .addScaledVector(ctl[2],3*u*u*v).addScaledVector(ctl[3],u*u*u)
       path[i].lerp(c,bow)
     }
   }
   if(k===0)path[++segments].copy(ctl[3]).addScaledVector(a.subVectors(ctl[3],ctl[2]).normalize(),2.6)
   else path[++segments].copy(ctl[7]).addScaledVector(a.subVectors(ctl[7],ctl[6]).normalize(),2.6)
   smooth()
 }
 const original=tube.index.array.slice()
 let split=0
 function seam(){
   const index=tube.index
   if(split)for(let k=split;k<split+6*M;k++)index.array[k]=original[k]
   split=slots?(slots-1)*M*6:0
   if(split)index.array.fill(0,split,split+6*M)
   index.needsUpdate=true
 }
 function reverse(){
   for(let i=0;i<segments-i;i++){
     let p=path[i];path[i]=path[segments-i];path[segments-i]=p
   }
   lengths()
 }
 // Angles in the mirrored side view. Positive pitch raises the nose.
 function face(dir,pitch,yaw=PI/2,roll=0){
   head.quaternion.setFromAxisAngle(axis.set(0,1,0),dir*yaw)
    .multiply(q.setFromAxisAngle(axis.set(1,0,0),-pitch))
    .multiply(q.setFromAxisAngle(axis.set(0,0,1),dir*roll))
 }
 function collar(dir,pitch,yaw=PI/2){
   tail.quaternion.setFromAxisAngle(axis.set(0,1,0),-dir*yaw)
    .multiply(q.setFromAxisAngle(axis.set(1,0,0),pitch))
 }
 function eye(dir,x,y){
   return a.set(-dir*1.1,.95,1.6).multiplyScalar(H).applyQuaternion(head.quaternion).negate().add(b.set(x,y,.4))
 }
 let bow=0,oldBow=0,archAngle=0,oldAngle=0
 let mode='',age,hit=5,lastHurt,aim,lastT,blend,before,leapCut
 function hide(k,dir,w,peek=false){
   const z=peek?3.32:k?3:6.25
   const joint=k?tail:head
   q.setFromAxisAngle(axis.set(0,1,0),(k?-dir:dir)*.42)
   if(k)joint.quaternion.slerp(q,w)
   else{
     const yaw=1.48-.60*ramp(w,.19,.48)-.46*ramp(w,.48,.94)
     head.quaternion.slerp(q.setFromAxisAngle(axis.set(0,1,0),dir*yaw),ramp(w,0,.26))
   }
   for(let i=0;i<4;i++){
     const l=i?i*.08:z
     ctl[k+i].lerp(a.set(cx-dir*(10.4+l*.38),5,-1.8-l),i?ramp(w,0,.31):w)
     if(!i){
       ctl[k].y=mix(ctl[k].y,5,pulse(w,0,.35,1))
       if(!k){
         const travel=ramp(w,.2,.52),deep=ramp(w,.52,1)
         const reach=2.16-2.95*travel-(z*.38-.79)*deep
         ctl[k].lerp(a.set(cx+dir*(reach-10.4),5.08,-.45-2.38*travel-(z-1.03)*deep),ramp(w,0,.2))
       }
     }
   }
 }
 function pose2(t,s){
   bow=0;archAngle=0
   let dir=-side
   const swap=mode==='swap',enter=mode==='enter',leap=mode==='leap',warn=mode==='leapWarn'
   if(swap&&t<.7)dir=-dir
   const wave=sin(clock*1.68),lag=sin(clock*1.68-1.6)
   const guard=mode==='guard'||mode==='back'||enter||swap
   const recoil=pulse(hit,0,.074,.39)-.13*pulse(hit,.26,.4,.6)
   const breath=guard?wave:0
   let x=-4.05+.24*breath,y=8.22+.24*breath,pitch=-.54+.037*breath,z=-.74
   let hook=-7.64,high=11.88+.38*breath,root=-9.15,rise=7.65,base=4.48
   let tx=4.8+.23*lag,ty=2.57+.32*lag,tip=-.42+.14*lag
   let tailTop=2.91,tailBase=6.3,tailX=7.98
   let yaw=PI/2,roll=0,look=dir,exact=false,locked=false
   let jaw=-.122,lid=guard?.06+.89*pulse(clock%4.6,3.8,3.88,4.03):.05,crest=.33,throat=0
   const strike=mode==='strike',sweep=mode==='sweep',spit=mode==='spit'
   const strikeTell=strike||mode==='strikeWarn',sweepTell=sweep||mode==='sweepWarn',spitTell=spit||mode==='spitWarn'
   const target=(aim-cx)*dir
   if(strikeTell||leap){
     const u=strike?ramp(t,0,.175)-.19*ramp(t,.19,.35):leap?pulse(t,.31,.55,.81):0
     const brace=strike||leap?1:ramp(t,.3,.81)
     const highX=-3.48+target*.23-.4*brace
     const dip=Math.atan2(-9.85,target-highX)
     const attack=-1.86+.8*ramp(target,-6,6)
     pitch=mix(dip,attack,u)
     bow=ramp(target,1,-4)*(leap?ramp(t,.28,.45):1)
     archAngle=.83+.12*u
     if(leap&&t>.55)bow*=ramp(t,.72,.55)
     x=mix(highX,target-4.4*H*cos(attack),u)
     y=mix(9.58+.53*brace,-4.4*H*sin(attack),u)
     hook=mix(highX+3.4-4.9*ramp(target,-5,4),x+2.35-6.15*ramp(target,-6,3),u)
     high=mix(16.55,10.7,u)
     root=mix(-9.45,-8.6,u);rise=mix(8.81,7.7,u);base=4.88
     ty=2.68;tx=5.8;tip=-.52
     crest=1;jaw=mix(-.122,.8,strike||leap?1:ramp(t,.73,.82))-.89*ramp(u,.48,1)
     if(leap){
       const fly=ramp(t,.56,.91)
       x=mix(x,10.4,fly);y=mix(y,5.1,ramp(fly,0,.72))
       hook=mix(hook,6.1,fly);high=mix(high,13.2,fly)
       z=mix(z,-1.8,fly)+.63*pulse(fly,.38,.76,1)
       pitch=mix(pitch,0,fly);yaw=mix(yaw,2.7,ramp(fly,.78,1));jaw=mix(jaw,-.122,fly)
       root=mix(root,-6.1,fly);rise=mix(rise,13.2,fly);base=mix(base,5.1,fly)
     }
   }else if(sweepTell){
     const load=sweep?1:ramp(t,.28,.96),shake=sweep?0:sin(t*47)*pulse(t,.23,.58,1)
     const lash=sweep?ramp(t,0,.2)-.26*ramp(t,.21,.4):0
     x=-5.66;y=2.65+.21*load;pitch=-.11;hook=-8;high=2.14;rise=4.7;base=5.83
     tx=mix(5.1+.43*shake+.65*load,6.82,lash)
     tip=mix(.82+.21*shake+.31*load,-.59,lash)
     ty=mix(9.1+.21*shake+.66*load,.878*cos(.59)+1.998*sin(.59),lash)
     tailTop=mix(7.23,2.2,lash);tailBase=5.8
     crest=.76
   }else if(spitTell){
     let cast=spit?pulse(t,0,.135,.44):0
     const lift=spit?1:ramp(t,.35,1.15)
     x=-4.53+2.28*cast;y=6.02+.55*lift-.86*cast
     pitch=mix(1.33+.18*lift,-.041,cast)
     hook=-4.87-1.48*cast;high=2.33+3.33*cast;rise=3.33+1.6*cast;base=5.34
     throat=spit?ramp(t,.13,0):ramp(t,.08,.32)
     swallow=spit?-3*ramp(t,0,.12):8.5*(1-ramp(t,.16,1.15))
     jaw+=.94*cast;crest=.9;ty=3.45;tip=-.85
   }else if(mode==='open'){
     look=-dir;pitch=-.435; yaw=1.64;roll=-.08
     bow=1;archAngle=.44
     exact=true;jaw=.207;lid=0;crest=.93
     hook=11.2;high=6.9;root=-3.6;rise=16.8;base=6.95
     tx=6.54;ty=9.27;tailTop=11.4;tailX=5.44;tailBase=5.48;tip=-1.02
   }
   face(look,pitch+.21*recoil,yaw,roll)
   collar(-dir,tip)
   if(exact)ctl[0].copy(eye(look,cx,6.4))
   else ctl[0].set(cx+dir*x,y,z)
   ctl[0].x-=dir*.92*recoil;ctl[0].y+=.74*recoil
   ctl[1].set(cx+dir*hook,high,leap?mix(-.28,.45,ramp(t,.56,.91)):-.28-.39*throat)
   ctl[2].set(cx+dir*root,rise,.69-.57*throat-(leap?.29*ramp(t,.56,.91):0))
   ctl[3].set(cx-dir*10.4,base,-1.8)
   if(strikeTell||leap)ctl[2].lerp(a.set(cx-dir*9.75,8.85,.45),bow)
   ctl[4].set(cx+dir*tx,ty,-.68)
   ctl[5].set(cx+dir*tailX,tailTop,-.25)
   ctl[6].set(cx+dir*8.15,guard?5.91:tailTop,.47)
   ctl[7].set(cx+dir*10.4,tailBase,-1.8)
   if(enter||swap){
     let w=enter?1-ramp(t,.13,1.46):ramp(t,.01,.64)*(1-ramp(t,.76,1.4))
     hide(0,dir,w);hide(4,-dir,enter?1-ramp(t,1.04,2.38):w)
     jaw+=.73*(enter?pulse(t,.98,1.26,1.87):0)
     ctl[0].y+=enter?1.19*pulse(t,1.12,1.48,2.19):0
   }
   if(warn||leap){
     const sink=warn?ramp(t,0,.62):1-ramp(t,0,.34)
     hide(0,dir,sink,true);hide(4,-dir,warn?ramp(t,.13,.91):1)
     jaw=mix(jaw,-.122,ramp(sink,0,.28))
     if(leap&&t>.91){
       const w=ramp(t,.91,1.12)
       head.quaternion.slerp(q.setFromAxisAngle(axis.set(0,1,0),dir*(PI-.42)),w)
       leapCut=ramp(t,.91,1.5)
     }
   }
   api.jaw=jaw+.19*recoil;api.lid=min(1,lid+pulse(hit,0,.028,.24));api.crest=crest;api.throat=throat
   uniforms.cutA.value.set(S,0,C,(10.4-cx)*S+1.8*C)
   uniforms.cutB.value.set(-S,0,C,(10.4+cx)*S+1.8*C)
 }
 let bridgeEnd=-1,oldBridge=-1
 function build2(t){
   const f=blend?ramp(age,0,blend):1
   if(f<1){
     archAngle=mix(oldAngle,archAngle,bow*f/max(.000001,oldBow*(1-f)+bow*f))
     bow=mix(oldBow,bow,f)
   }
   let bridge=mode==='leap'&&t>=.91
   if(f<1&&oldBridge>=0){
     if(f<.48){
       bridge=true
       leapCut=mix(oldBridge,1,ramp(f,0,.48))
       for(let i=0;i<8;i++)ctl[i].copy(old[i])
       head.quaternion.copy(saved.quaternion)
     }else{
       const dir=ctl[3].x<cx?1:-1,w=ramp(f,1,.48)
       hide(0,dir,w);hide(4,-dir,w)
     }
   }else if(f<1){
     if((ctl[3].x-cx)*(old[3].x-cx)<0){
       // A cut during the old half of swap must finish withdrawing first.
       if(f<.5){
         for(let i=0;i<8;i++)ctl[i].copy(old[i])
         head.quaternion.copy(saved.quaternion);tail.quaternion.copy(savedTail.quaternion)
       }
       const dir=ctl[3].x<cx?1:-1,w=pulse(f,0,.5,1)
       hide(0,dir,w);hide(4,-dir,w)
     }else for(let k=0;k<=4;k+=4){
       // A hidden end must reach the mouth of its own pool before
       // travelling across the stage. Reverse the timing for withdrawal.
       const z=ctl[k].z-old[k].z
       const stroke=ramp(abs(z),.82,2.1)
       const g=mix(f,z>0?ramp(f,.54,1):ramp(f,0,.46),stroke)
       const depth=mix(f,z>0?ramp(f,0,.52):ramp(f,.48,1),stroke)
       for(let i=k;i<k+4;i++){
         const p=ctl[i],prev=old[i]
         p.set(mix(prev.x,p.x,g),mix(prev.y,p.y,g),mix(prev.z,p.z,depth))
       }
     }
   }
   if(f<1&&(before==='open'&&mode==='guard'||mode==='open'&&before==='guard')){
     const turning=sin(PI*f)
     ctl[1].z-=3.9*turning
     ctl[0].z-=2.2*turning
     const t=mode==='guard'?f:1-f
     swing.copy(head.quaternion)
     face(-side,mix(-.435,-.54,t)-.78*turning,mix(-1.64,PI/2,t),.08*(1-t))
     head.quaternion.slerp(swing,1-ramp(turning,0,.32))
   }
   const weight=bow
   bow*=ramp(plane(ctl[0]),1.4,3.1)
   head.position.copy(ctl[0]);tail.position.copy(ctl[4])
   bridgeEnd=bridge?leapCut:-1
   curve(0)
   bow=weight
   seat()
   if(bridge){
     const dir=ctl[3].x<cx?1:-1
     let travel=leapCut*(total+11)
     head.position.addScaledVector(a.set(dir*.38,0,-1),min(6.25,travel))
     const left=min(total,34-travel)
     tail.position.copy(path[segments])
     collar(dir,0,.42)
     if(left<total){
       sample(max(0,left),tail.position)
       collar(dir,0,.42)
       if(left>0){
         sample(left,tail.position)
         d.subVectors(sample(max(0,left-.25),a),tail.position).normalize()
         if(d.lengthSq()>.1)tail.quaternion.setFromUnitVectors(axis.set(0,0,1),d)
         sample(left,out)
         segments=scan+1;path[segments].copy(out);lengths()
       }else{
         tail.position.addScaledVector(a.set(dir*.38,0,-1),min(3,-left))
         collar(-dir,0,.42)
         total=0
       }
     }
     draw(dir,min(34,travel),true)
     seam();return
   }
   draw(ctl[3].x<cx?1:-1,0)
   seam()
   curve(4);reverse()
   draw(ctl[7].x>cx?1:-1,34-total)
 }
 // A half revolution exchanges sides. Keep the vertical sense of travel
 // through the next mode instead of flipping the head at the hand-off.
 const count=112,ring=list(count+1),history=list(count+1),adjust=list(count+1)
 const bite=vec()
 let pole=1,scroll=0,previousScroll=0,heading=0,oldHeading=0,mid=vec(),oldMid=vec()
 function pose3(t,s){
   const open=mode==='open',enter=mode==='enter',dead=mode==='fallen'
   const strike=mode==='strike',sweep=mode==='sweep',spit=mode==='spit',rolling=mode==='roll'
   const st=strike||mode==='strikeWarn',sw=sweep||mode==='sweepWarn',sp=spit||mode==='spitWarn'
   const roll=rolling||mode==='rollWarn'
   const sign=side*pole,dir=side
   const shoot=s.up?-1:1
   const recoil=pulse(hit,0,.074,.39)-.13*pulse(hit,.26,.4,.6)
   const guard=mode==='guard'||mode==='back'
   const sway=guard?sin(clock*1.72):0
   const brace=roll?(rolling?1:.75*ramp(t,0,.35)+.25*ramp(t,.35,1.19)):0
   const run=rolling?min(1,t/2.4):0
   const lean=brace*(1-run)
   const turn=PI*run-.53*lean+(enter?1.29*ramp(t,2.78,0):0)
   const midX=cx+dir*(-4+8*run)
   const midY=9.5-(enter?23*(1-ramp(t,0,2.85)):dead?24*ramp(t,.21,1.6):0)
   // Exact 5.71 m chord from the nape to the collar on the moving ellipse.
   // The grip takes the missing arc, leaving the rest of the rim stationary.
   const start=.171+.026*sway,theta=start+turn
   let gap=.46,dx=0,dy=0
   for(let i=0;i<5;i++){
     dx=11.5*(cos(theta-gap)-cos(theta))
     dy=13.5*(sin(theta-gap)-sin(theta))
     gap*=5.708/sqrt(dx*dx+dy*dy)
   }
   const finish=start+2*PI-gap
   const pitch0=pole*(Math.atan2(dy,dx)+.116)
   let x=midX+dir*11.5*cos(start+turn),y=midY+pole*13.5*sin(start+turn),z=-1.36
   let pitch=pitch0,jaw=.42+.033*sway,lid=.065,crest=.79
   let endX=0,endY=0,endZ=-1.24,tilt=1.36*pole
   let free=0,throat=0
   const target=dir*(aim-cx)
   let slam=0,cast=0
   if(st){
     const brace=strike?1:ramp(t,.35,.82)
     slam=strike?ramp(t,0,.175)-.17*ramp(t,.19,.35):0
     const rear=shoot===pole?-.95+.085*target-1.2*brace:2.3+.16*target-.56*brace
     const angle=mix(shoot===pole?-.95+.022*target:Math.atan2(-11.5,target-rear),-PI/2+.43*target/13,slam)
     pitch=shoot*angle
     x=cx+dir*mix(rear,target-4.4*H*cos(angle),slam)
     y=9.5+shoot*mix((shoot===pole?2.45:3.75)+.68*brace,-9.5-4.4*H*sin(angle),slam)
     z=-.83
     jaw=mix(shoot===pole?.47:.14,.81,strike?1:ramp(t,.73,.82))-.919*ramp(slam,.53,1)
     crest=1;free=1
     endX=cx+dir*5.7;endY=9.5-pole*12.75;endZ=-3.6
     tilt=-.36*pole
   }else if(sw){
     const shake=sweep?0:sin(t*47)*pulse(t,.17,.59,1.06)
     const down=sweep?ramp(t,0,.15):0,up=sweep?ramp(t,.15,.3)-.14*ramp(t,.31,.4):0
     x+=dir*1.45;y+=pole*2.7
     pitch-=pole*.66;jaw=.26;free=1
     endX=cx+dir*(2.06+.56*shake+1.65*down+.82*up)
     const low=1.998*sin(.89)+.878*cos(.89)
     endY=mix(mix(12.74+.42*shake,low,down),19-low,up)
     tilt=mix(mix(1.37+.17*shake,-.89,down),.89,up)
     endZ=-3.35
   }else if(sp){
     cast=spit?pulse(t,0,.143,.4):0
     pitch=pole*mix(.68+1.01*(spit?1:ramp(t,.42,1.15)),-1.42,cast)
     x-=dir*.42;y-=pole*3.63
     jaw=.5+.33*cast;crest=1
     throat=spit?ramp(t,.16,0):ramp(t,0,.14)
     swallow=spit?-3*ramp(t,0,.14):73*(1-ramp(t,0,1.15))
     free=1;endX=cx+dir*2.25;endY=9.5-pole*6.6;endZ=-5.4;tilt=.13*pole
   }else if(open){
     pitch=-1.34*pole;jaw=.39;lid=0;crest=1
   }else if(dead){
     pitch-=pole*1.05*ramp(t,0,.56);lid=ramp(t,0,.5);crest=1-lid
     jaw=.68-.8*ramp(t,.12,.87)
     free=ramp(t,0,.54);endX=cx+dir*4;endY=midY-7*pole;tilt=-.5*pole
   }else if(enter){
     free=1-ramp(t,2.13,3.15)
     jaw+=.36*pulse(t,.32,2.41,3.17)
     endX=midX+dir*11.5*cos(turn-1.11);endY=midY+13.5*sin(turn-1.11);endZ=-3.27;tilt=.43
   }
   const facing=dir*pole
   const tiltHead=(pole===1?pitch:PI-pitch)+.23*recoil
   face(facing,tiltHead)
   if(open){
     eye(facing,cx+dir*8,9.5)
     x=a.x;y=a.y;z=a.z
   }
   ctl[0].set(x+dir*recoil,y+pole*.59*recoil,z)
   // The brass bell seats between the lower jaw and the long upper fang.
   bite.set(0,-.56,3.28).multiplyScalar(H).applyQuaternion(head.quaternion).add(ctl[0])
   collar(dir,tilt)
   q.copy(head.quaternion)
   tail.quaternion.slerp(q,1-free)
   ctl[4].set(0,0,1.8).applyQuaternion(q).add(bite)
   ctl[4].lerp(a.set(endX,endY,endZ),free)
   api.jaw=jaw;api.lid=min(1,lid+pulse(hit,0,.028,.24));api.crest=crest;api.throat=throat
   fire=dead?ramp(t,.72,0):1
   uniforms.cutA.value.set(0,1,0,0)
   uniforms.cutB.value.set(0,-1,0,19)
   // Wheel in local polar coordinates, with independently articulated ends.
   const oldX=midX+dir*11.5*cos(start+turn),oldY=midY+pole*13.5*sin(start+turn)
   const lastX=midX+dir*11.5*cos(finish+turn),lastY=midY+pole*13.5*sin(finish+turn)
   const g=blend?ramp(age,0,blend):1
   const goal=dir===1?sign*turn:PI+sign*turn
   const diff=Math.atan2(sin(goal-oldHeading),cos(goal-oldHeading))
   heading=oldHeading+diff*g
   mid.set(midX,midY,0).lerp(oldMid,1-g)
   const ca=cos(diff*g),sa=sin(diff*g),cb=cos(diff*(g-1)),sb=sin(diff*(g-1))
   for(let i=0;i<=count;i++){
     let u=i/count,angle=mix(start,finish,u)+turn
     let neck=ramp(u,.28,0),cuff=ramp(u,.74,1)
     let r=11.5
     let p=ring[i].set(midX+dir*r*cos(angle),midY+pole*(r+2)*sin(angle),-2)
     p.x+=neck*(ctl[0].x-oldX)+cuff*(ctl[4].x-lastX)
     p.y+=neck*(ctl[0].y-oldY)+cuff*(ctl[4].y-lastY)
     p.z+=neck*(ctl[0].z+2)+cuff*(ctl[4].z+2)
     if(st){
       const reach=ramp(-target,0,13)
       p.z-=(5.4+5.8*reach)*pulse(u,0,.255,.53)+2.7*pulse(u,.41,.62,.94)
       p.x+=dir*(5*reach-1.57)*pulse(u,0,.155,.31)
       p.y-=pole*(shoot!==pole?6.2:1.6)*pulse(u,0,.092,.225)
     }
     if(st&&shoot===pole){
       const arch=1-slam
       p.x-=dir*arch*(4.7*pulse(u,0,.096,.206)-2.9*pulse(u,.176,.262,.44))
       p.y-=pole*arch*(9.5*pulse(u,.01,.192,.48)+6.2*pulse(u,.215,.312,.49)+4.2*pulse(u,.02,.108,.225))
       p.z-=arch*(6.8*pulse(u,.03,.19,.38)+6.8*pulse(u,.53,.74,1))
     }
     if(st&&shoot!==pole){
       // Dive under the nape, then turn up in depth towards the far bank.
       const k=ramp(u,.046,.36),l=u*73
       p.x=mix(x-dir*(cos(pitch)*min(l,6)+2*pulse(l,1,10,24)),p.x,k)
       p.y=mix(y-pole*min(l,3.92+2.3*slam),p.y,k)
       p.z=mix(z-.04*l-.51*l*ramp(l,3,11),p.z,k)
     }
     if(sp){
       p.x-=dir*(6.6-4*cast)*pulse(u,0,.125,.31)
       p.y-=pole*10.2*(1-cast)*pulse(u,0,.085,.23)
       p.z-=2.2*pulse(u,0,.13,.29)
     }
     if(sw)p.z-=5.6*pulse(u,.55,.81,1)
     if(dead)p.y-=4.5*ramp(t,0,1)*sin(u*PI)**2
     if(!g)p.copy(history[i])
     else if(g<1){
       const h=history[i],hx=h.x-oldMid.x,hy=h.y-oldMid.y,px=p.x-midX,py=p.y-midY
       p.set(mid.x+mix(ca*hx-sa*hy,cb*px-sb*py,g),
         mid.y+mix(sa*hx+ca*hy,sb*px+cb*py,g),mix(h.z,p.z,g))
       if(before==='fallen'&&st&&shoot!==pole)p.y+=3.8*pulse(g,0,.65,1)*ramp(u,.36,0)
     }
   }
   // Share length changes over the two submerged arcs and the opposite
   // shoulder. Leave the nape, the brass collar and aim point untouched.
   for(let i=0;i<=count;i++){
     if(!g)break
     const u=i/count
     const weight=ramp(u,0,.24)*ramp(u,1,.76)
     const angleNow=heading+sign*mix(start,finish,u)
     const hook=st&&shoot===pole?(1-slam)*g*ramp(u,.45,.32):0
     adjust[i].set(cos(angleNow)*weight,sin(angleNow)*weight*(1-.32*hook),0)
   }
   for(let pass=0;g>0&&pass<5;pass++){
     let length=0,deriv=0
     for(let i=1;i<=count;i++){
       a.subVectors(ring[i],ring[i-1])
       length+=a.length()
       deriv+=a.normalize().dot(b.subVectors(adjust[i],adjust[i-1]))
     }
     if(abs(length-73)<.035||deriv<.15)break
     if((roll||guard)&&abs(length-73)<1.5)break
     const change=max(-1.6,min(1.6,(73-length)/deriv))
     for(let i=1;i<count;i++)ring[i].addScaledVector(adjust[i],change)
   }
   head.position.copy(ring[0]);tail.position.copy(ring[count])
   spin=scroll+sign*(rolling?32*run:roll?-3.2*brace:0)
   if(open||dead)spin=previousScroll
 }

 function build3(){
   seam()
   segments=count
   for(let i=0;i<=count;i++)path[i].copy(ring[i])
   smooth()
   for(let pass=0;pass<4&&total<71;pass++){
     const n=segments,delta=73-total
     for(let i=1;i<n;i++){
       const u=i/n
       path[i].addScaledVector(adjust[Math.round(u*count)],delta*.28)
     }
     smooth()
   }
   seat()
   draw(side*pole,0)
   falling()
   let j=0,px=0,py=0
   for(let i=0;i<slots;i++){
     const k=i*(M+1)*3,l=k+3*M/2
     const x=.5*(P[k]+P[l]),y=.5*(P[k+1]+P[l+1])
     if(i&&(py<0)!==(y<0)){
       const crossing=mix(px,x,py/(py-y))
       if(j<2)rimsX[j++]=crossing
     }
     px=x;py=y
   }
   if(rimsX[0]>rimsX[1]){let tmp=rimsX[0];rimsX[0]=rimsX[1];rimsX[1]=tmp}
 }
 function reset(s){
   api.sheath=1
   if(api.molting)morph.clear()
   lost.fill(0);bits.length=0
   head.scale=H;tail.scale=1;pole=s.pole||1;scroll=0;mode='';clock=0;spin=0;lastHurt=0;hit=5;age=0
   return update(0,s)
 }
 function update(dt,s){
   if(!(dt>=0&&dt<=.100001))return reset(s)
   const t=max(0,(s.length||0)-(s.t||0)),name=s.mode
   if(mode&&name!==mode&&t<dt-1e-8){
     prev.t=max(0,prev.t-dt+t)
     update(dt-t,prev);dt=t
   }
   passed=dt;gaps=s.gaps||null;wide=s.wide||2.5;broken=s.back||6
   phase=s.phase;cx=s.cx||0;side=s.side===1?1:-1
   const target=s.aimX??s.playerX??cx
   if(name!==mode){
     before=mode
     if(phase===3){
       if(before==='roll'&&prev.side!==side)pole*=-1
       for(let i=0;i<=count;i++)history[i].copy(ring[i])
       oldHeading=heading;oldMid.copy(mid)
       scroll=previousScroll=spin
     }
     const natural=mode&&lastT>=prev.length-1e-7&&(
       name==='strike'&&mode==='strikeWarn'||name==='sweep'&&mode==='sweepWarn'||
       name==='spit'&&mode==='spitWarn'||name==='leap'&&mode==='leapWarn'||name==='roll'&&mode==='rollWarn')
     blend=!mode||natural||mode==='guard'&&name==='swap'?0:name==='open'?.35:name==='back'?.58:
       name==='strike'?.165:name==='sweep'?.145:name==='spit'?.12:name==='guard'?.55:.32
     for(let i=0;i<8;i++)old[i].copy(ctl[i])
     oldBow=bow;oldAngle=archAngle
     oldBridge=mode?bridgeEnd:-1
     saved.position.copy(head.position);savedTail.position.copy(tail.position)
     saved.quaternion.copy(raw);savedTail.quaternion.copy(tail.quaternion)
     savedPose[0]=api.jaw;savedPose[1]=api.lid;savedPose[2]=api.crest;savedPose[3]=api.throat
     if(!natural||name!=='strike'&&name!=='leap')aim=target
     age=mode?dt:t;mode=name
   }else{
     age+=dt
     if(name==='strikeWarn'&&lastT<.82)aim=t>.82?mix(aim,target,(.82-lastT)/(t-lastT)):target
     if(name==='leapWarn')aim=target
   }
   clock+=dt;lastT=t;hit+=dt
   if(s.hurt>lastHurt)hit=0
   lastHurt=s.hurt||0
   prev.mode=name;prev.t=s.t;prev.length=s.length;prev.cx=cx;prev.side=side;prev.aimX=target;prev.up=s.up;prev.phase=phase;prev.hurt=s.hurt;prev.gaps=s.gaps;prev.wide=s.wide;prev.back=s.back
   slots=links=spikes=points.count=0
   rimsX[0]=rimsX[1]=NaN
   swallow=0;fire=0;leapCut=0
   fins.geometry=phase===3?sail:spine
   if(phase===3){
     if(mode!=='open'&&mode!=='fallen'&&mode!=='roll'&&mode!=='rollWarn'){
       const flow=mode==='strikeWarn'?max(0,min(dt,.82-t+dt)):dt
       scroll+=flow*1.72*side*pole
     }
     pose3(t,s)
   }else pose2(t,s)
   if(age<blend){
     const w=1-ramp(age,0,blend)
     head.quaternion.slerp(saved.quaternion,w);tail.quaternion.slerp(savedTail.quaternion,w)
     api.jaw=mix(api.jaw,savedPose[0],w);api.lid=mix(api.lid,savedPose[1],w)
     api.crest=mix(api.crest,savedPose[2],w);api.throat=mix(api.throat,savedPose[3],w)
   }
   if(phase===3)build3();else build2(t)
   uniforms.fire.value=fire;uniforms.time.value=clock
   return finish()
 }
 function finish(){
   bones.count=links;if(!api.molting)fins.count=spikes
   bones.instanceMatrix.needsUpdate=fins.instanceMatrix.needsUpdate=true
   tube.setDrawRange(0,max(0,slots-1)*M*6)
   caps()
   tube.attributes.trainAxis.needsUpdate=tube.attributes.position.needsUpdate=tube.attributes.normal.needsUpdate=tube.attributes.uv.needsUpdate=true
   return api
 }
 const morph=makeChange(T,api,path,uniforms,(n,sign,offset,flow=0)=>{
   spin=flow;segments=n;lengths();draw(sign,offset)
 },seam,bones,fins,sail,film)
 api.change=(f,boss)=>{
   phase=boss.act;cx=boss.cx*.05;side=boss.side
   slots=links=spikes=points.count=spin=api.throat=uniforms.fire.value=0
   fins.geometry=boss.mode==='fallen'?sail:spine
   api.changing=true;api.sheath=1
   morph.play(f,boss)
   api.changing=false
   return finish()
 }
 return api
}
