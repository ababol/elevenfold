import * as T from 'three'
import {bank} from './cloud.js'
import {fleece,weave} from './fleece.js'
import {bolt} from './bolt.js'
const V=p=>new T.Vector3(...p)
const {sin,cos}=Math
// Move shaded relief in horse space. The sculpt keeps the skull, shoulder and knee planes.
export function courser(ctx,g,index,far=false){
 let R=ctx.rnd(953+index),nodes={},mist=[],origin=new T.Matrix4(),heat={value:0},tide={value:0}
 for(let key of ['poll','lead','reach','kick','drive'])nodes[key]=g.getObjectByName(key)
 g.traverse(o=>{
   if(!o.isMesh)return
   if(o.material.name==='lapis hoof'&&o.parent!==nodes.poll){
     // Hooves recede into spray with the legs. The dark eyelids stay.
     if(o.parent===nodes.drive||o.parent===nodes.kick){o.visible=false;return}
     o.material=o.material.clone()
     o.material.transparent=true
     o.material.onBeforeCompile=shader=>{
       shader.uniforms.tide=tide
       shader.fragmentShader='uniform float tide;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a*=1.-smoothstep(.0,.44,tide); if(diffuseColor.a<.01) discard;\n#include <opaque_fragment>')
     }
     o.material.customProgramCacheKey=()=> 'dissolving-lapis'
   }
   if(!/cloud pearl|foam silk/.test(o.material.name))return
   const mat=new T.ShaderMaterial({
    uniforms:{toHorse:{value:origin},wool:{value:fleece(ctx.rnd)},time:ctx.stage.uT,heat,tide,tint:{value:V([[.85,.89,1],[.75,.71,.92],[1,.961,.835],[.78,.837,.991]][index])}},
    vertexShader:`varying vec3 p,n,w;uniform mat4 toHorse;
    void main(){vec4 wp=modelMatrix*vec4(position,1.);w=wp.xyz;p=(toHorse*wp).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader:`${weave}
    varying vec3 p,n,w;uniform float heat,time,tide;uniform vec3 tint;
    void main(){
     vec3 N=normalize(n),eye=normalize(cameraPosition-w);
     float sun=dot(N,normalize(vec3(-.69,.75,.33)));
     float edge=pow(1.-clamp(dot(N,eye),0.,1.),2.3);
     vec3 q=p*.97-vec3(.113*time,0.,0.);
     vec4 d=pile(q*.63,N);
     float back=smoothstep(-1.92,.76,p.x+d.a*.4);
     vec3 base=mix(vec3(.043,.047,.125),vec3(.28,.224,.32),smoothstep(-.62,.47,sun));
     base=mix(base,vec3(1.05,.803,.615),smoothstep(.056,.95,sun));
     float thickness=smoothstep(.12,1.,d.a);
     vec3 fluff=vapour(q,N,sun*.66+.19);
     vec3 col=mix(base,fluff,back*.81+.079);
     col*=tint;
     col+=vec3(.94,.565,.224)*edge*(.26+back*.37)+back*vec3(.29,.144,.085)*thickness;
     col+=vec3(.32,.68,1.)*(heat*.51+.023)*(.5+edge+back*d.z);
     col=mix(col,vec3(.41,.309,.439),${far?'.21':'0.'});
     float opacity=1.-smoothstep(.64,2.38,p.x+.69*(1.-d.a)+tide*(3.74-p.y)*1.91);
     if(opacity<.023)discard; gl_FragColor=vec4(col,opacity);
    }`,transparent:true,depthWrite:true
   })
   o.material=mat;o.renderOrder=1200+index*3
 })
 const sub={...ctx,add:o=>(g.add(o),o)}
 function cloud(x,y,z,w,h,sen,tilt,fade=1){
    const o=bank(sub,x,y,z,w,h,sen,far?.34:.017,.94)
    o.rotation.z=tilt;o.renderOrder=1201+index*3
    o.fade.value=fade
    o.material.fragmentShader=o.material.fragmentShader.replace('alpha*fade','alpha*fade*smoothstep(.014,.33,p.y)')
    o.material.fragmentShader=o.material.fragmentShader.replace('gl_FragColor=vec4(col,','col=mix(col*vec3(.44,.55,.73),col+vec3(.29,.22,.11),smoothstep(.4,.83,p.y));gl_FragColor=vec4(col,')
    mist.push([o,x,y,z,fade,R()*6.28])
 }
 for(let j=0;j<4;j++){
   cloud(-.36+j*.38,4.227-.37*j,.32,3.98-j*.21,1.39+j*.18,1+(j+index)%6,.13+.14*sin(j*3.2+index),.95)
 }
 cloud(.859,2.14,.47,2.63,2.05,3,-.08,.87)
 cloud(2.1,2.036,.37,4.24,2.26,5,-.129,.93)
 cloud(3.37,2.1,.017,3.67,1.38,4,.34,.86)
 for(let j=0;j<(far?5:21);j++){
   let x=R(),a=j%2===0,w=.21+R()**2*1.35
   cloud((a?-1.31:1.13)+x*3.89,(a?4.57:2.27)+.56*sin(6.5*x+index*.8)+R()*.53,.23+R()*.44,w,w*.52,1+j%6,.16,.78-x*.25)
 }
 const forks=far?[]:[bolt(sub,[-1.29,4.21,.56],[1.68,4.68,.64],.025,3+index,2),
 bolt(sub,[.36,2.15,.85],[3.57,2.31,.64],.026,64+index,2)]
 return (t,surge=0,dissolve=0,run=1)=>{
   let a=t*7.46+index*1.23
   heat.value=surge;tide.value=dissolve
   nodes.poll.rotation.z=[.07,-.19,.12,.246][index]+.08*sin(a+.45)*run
   nodes.lead.rotation.z=[-.04,.36,.15,-.237][index]+.47*sin(a)*run
   nodes.reach.rotation.z=.42*sin(a+1.59)*run
   nodes.kick.rotation.z=.42*sin(a+3.33)*run
   nodes.drive.rotation.z=.49*sin(a+4.38)*run
   g.updateMatrixWorld(true);origin.copy(g.matrixWorld).invert()
   for(let [o,x,y,z,f,h] of mist){
     o.position.set(x+.143*sin(2*t+h),y+.107*cos(h+3*t)+dissolve*.231,z)
     o.hot.set(.38+.176*sin(h+t*2),.55,.18+surge*.82)
     o.fade.value=f*(.96+.04*cos(h+t*1.91))
   }
   for(let j=0;j<forks.length;j++)forks[j].set(.52+.29*sin(4*t+index+j)+surge*.47)
 }
}
// A high curling front, a lower lip, then airborne spume. The same geometry
// breaks through the chariot at the crest of the transformation.
export function breaker(ctx,x,y,z,w,h,entry=false){
 let o=bank(ctx,x,y,z,w,h,50,.061,.975)
 o.rotation.y=entry?-1.57:0
 o.renderOrder=entry?666:889
 if(!entry)o.material.fragmentShader=o.material.fragmentShader.replace('gl_FragColor=vec4(col,','col*=mix(vec3(.39,.46,.68),vec3(1.),smoothstep(.61,.864,p.y));gl_FragColor=vec4(col,')
 let R=ctx.rnd(816),spray=[]
 for(let j=0;j<29;j++){
   let a=R()*2.68+.21,l=R()*.094+.048
   let dx=(-.128+.187*cos(a))*w,dy=(.092+.321*sin(a))*h
   let p=bank(ctx,x,y,z,w*l,h*l,1+j%6,.052,1)
   p.rotation.y=o.rotation.y;p.renderOrder=o.renderOrder+1
   spray.push([p,dx,dy,R()])
 }
 return (t,k=1,fire=0)=>{
   o.scale.y=k;o.position.y=y+h*(k-1)*.43;o.hot.set(.24+.27*sin(t*2),.576,fire)
   for(let [p,u,v,a] of spray){
    let d=u+.39*sin(a*6+t)
    p.position.set(x+(entry?-.04:d),o.position.y+k*v+.26*sin(t*2+9*a),z+(entry?d:.04))
    p.fade.value=.43+.19*cos(t*2+a*6)
   }
 }
}
