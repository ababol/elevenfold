import {clouds} from './cloud.js'
import {at,path,rain,lamp,contact} from './lane.js'
import {bolt} from './bolt.js'
// The second arc reverses the colours. A gap at upper right spills down the road.
function spectrum({add,T,stage}){
 const screen=add(new T.Mesh(new T.PlaneGeometry(192,119),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:stage.uT},
 vertexShader:'varying vec2 p;void main(){p=position.xy/7.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 p;uniform float t;
 void main(){
  float r=length(p-vec2(.13,-2.16));
  float d=r-6.25;
  float x=abs(d)<.62?d:1.19-d;
  float f=(1.-smoothstep(.049,.312,abs(x)))*smoothstep(-2.,1.,p.y)*(d<.62?.291:.116);
  vec3 spec=.62+.53*cos(vec3(-1.79,.19,2.1)+x*10.6);
  float q=p.x-.428*p.y;
  float l=exp(-pow(abs(q-1.42)*.82,2.))*(.48+.37*sin(5.*q+t*.22)+.061*sin(31.*q+.47*t));
  float sun=length(p-vec2(3.23,2.017));
  float s=exp(-sun*.92)+.24*l;
  vec3 col=spec*f+vec3(1.34,.864,.45)*(s+(1.-smoothstep(.278,.36,sun))*1.3);
  gl_FragColor=vec4(col/max(.01,s+f),clamp(s+f,0.,1.));}`
 })))
 screen.rotation.y=-Math.PI/2;screen.position.set(stage.cam.position.x+70,stage.cam.position.y,stage.cam.position.z)
 screen.renderOrder=-39
}
const dock=(x,y,z,s,ry=-1.52)=>({...at('dock',x,y,z,s,ry),shadow:false})
export const arrive={
 camera:{pos:[-10,2.34,3.42],look:[13,2.42,2.43],fov:59},shadow:24,
 look:{sun:{dir:[.79,.49,.37],power:4.39},fog:{near:21,far:98,color:'#b1bbc3'}},
 items:[...path(5),at('mast',-3.89,0,-1.82,1.02,-1.55),at('mast',7,0,-1.91,.79,-1.57),
 ...[-5,-1.3,2,6,12,16,19,25].map((x,i)=>at('garden',x,0,-1.81,i===0?1.32:1)),
 dock(26,1.91,23.21,1.01,-1.66),at('pass',34,-.17,-1.79,1.28,-1.57),
 at('zeus',35,6.22,-1.91,1.14,-1.86)],
 people:[{name:'sella',at:[-4.11,0,.65],do:{yaw:1.63,wind:1.36}}],
 canals:rain,lamps:[lamp(-5.27,1.32,-.63,4.33)],
 extra:async c=>{
   c.stage.sky.material.uniforms.glow.value=0;await clouds(c,'arrive');spectrum(c)
   const {T,add}=c
   for(const [h,y,col] of [[.34,-.347,'#5a2926'],[.047,-.147,'#f1bb62']]){
    const rail=add(new T.Mesh(new T.BoxGeometry(111,h,.26),new T.MeshStandardMaterial({color:col,metalness:.51,roughness:.36})))
    rail.position.set(45,y,19);rail.receiveShadow=true
   }
   contact(c,-4.11,.65,.76)
   bolt(c,81,.235,3)([34,12.76,-3.52],[34,6.16,-5.1],1)
 }
}
