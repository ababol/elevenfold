import * as T from 'three'
import {noise,bank} from './ground.js'
export {bank,shore} from './ground.js'
export function blue(ctx){
 const m=ctx.stage.sky.material
 m.fragmentShader=`varying vec3 d;uniform float t;
 ${noise}
 void main(){
 vec3 v=normalize(d);
 vec2 p=vec2(atan(v.x,-v.z),v.y);
 float h=v.y+.042*(f(p*vec2(6.,31.))-.5);
 vec3 c=mix(vec3(.92,.73,.47),vec3(.192,.49,.59),smoothstep(-.116,.104,h));
 c=mix(c,vec3(.147,.318,.455),smoothstep(.05,.4,h));
 c=mix(c,vec3(.235,.285,.48),1.-smoothstep(-.36,-.122,h));
 float w=f(p*vec2(5.,54.)+vec2(.1,f(7.*p))-.016*t);
 c+=vec3(.28,.24,.21)*smoothstep(.53,.87,w);
 gl_FragColor=vec4(c,1.);
 }`
 m.needsUpdate=true
}
export function shafts({add,stage},x,y,z,lean=.43,strength=.19){
 const m=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{t:stage.uT,k:{value:strength}},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float k,t;${noise}
  void main(){
   float a=(p.x-.5)/(.14+1.-p.y);
   float b=pow(f(vec2(a*17.-t*.11,3.8)),2.);
   float beam=(1.-smoothstep(.06,.46,abs(a)))*smoothstep(0.,.72,p.y)*(1.-smoothstep(.85,1.,p.y));
   gl_FragColor=vec4(vec3(1.,.61,.21)*k*(.12+2.56*b),beam);
  }`
 })
 const mesh=add(new T.Mesh(new T.PlaneGeometry(19,23),m))
 mesh.rotation.z=lean;mesh.position.set(x+Math.sin(lean)*11.5,y-Math.cos(lean)*11.5,z)
 mesh.renderOrder=926
 return mesh
}

// A break in the low clouds. The receding field grid is broken into parcels
// by lanes and a meandering river. Aerial blue increases with distance.
export function valley(ctx,arrival){
 const {add}=ctx
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec2 q;
 void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
 fragmentShader:`varying vec2 q;
 ${noise}
 void main(){
  vec2 p=q*2.-1.;
  float cloud=f(q*vec2(13.,6.));
  float r=length(p)+.42*(cloud-.48)+.09*(f(q*28.)-.5);
  if(r>.99)discard;
  vec2 a=vec2(2.23*p.x,p.y)/max(.4,1.-.49*p.y);
  vec2 b=mat2(.93,.365,-.365,.93)*a*vec2(9.,13.)+vec2(f(a*2.1),f(a*2.+2.))*2.2;
  b.y+=.36*sin(b.x*.47);
  b.x*=.8+.46*n(vec2(1.,floor(b.y)));
  b.x+=floor(b.y)*.45;
  float t=n(floor(b)*.69);
  vec2 v=abs(fract(b)-.5);
  float pasture=.59*f(a*1.57)+.59*t-.13*smoothstep(.42,.5,max(v.x,v.y));
  float river=abs(a.y-.134*sin(5.4*a.x+.5)-.24*sin(a.x*2.7)+.18*a.x+.15*(f(a*5.)-.5));
  vec3 c=mix(vec3(.048,.159,.248),vec3(.28,.531,.39),pasture);
  c=mix(vec3(.096,.365,.68)+vec3(.17)*f(a*7.),c,smoothstep(.037,.061,river));
  c+=vec3(.14,.19,.174)*exp(-98.*abs(river-.056));
  c=mix(c,vec3(.071,.207,.227),smoothstep(.59,.77,f(a*3.+f(a*10.)))*smoothstep(.07,.17,river));
  c=mix(c,vec3(.45,.63,.86),.19+.32*q.y);
  c=mix(c,mix(vec3(.43,.58,.78),vec3(.94,.861,.74),cloud),smoothstep(.59,.93,r));
  gl_FragColor=vec4(c,1.-smoothstep(.83,.99,r));
 }`})
 const plane=add(new T.Mesh(new T.PlaneGeometry(arrival?8.68:10.81,arrival?3.05:4.19),mat))
 plane.renderOrder=948
 if(arrival){plane.rotation.y=-1.57;plane.position.set(24,1.01,10.17)}
 else plane.position.set(-1.85,-.46,-18.3)
 const {x,y,z}=plane.position
 for(const [a,b,w,h] of [[-.19,.43,.76,.53],[.31,.39,.69,.46],[-.42,-.07,.42,.71],[.41,-.09,.37,.63],[.12,-.46,.86,.48],[-.3,-.41,.57,.45]]){
  const u=a*plane.geometry.parameters.width,v=b*plane.geometry.parameters.height
  const rim=bank(ctx,x+(arrival?-.6:u),y+v,z+(arrival?u:.6),w*plane.geometry.parameters.width,h*plane.geometry.parameters.height,Math.floor(w*27)%6,.37,.82)
  rim.rotation.y=plane.rotation.y;rim.renderOrder=949
 }
}
