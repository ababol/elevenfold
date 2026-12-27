import * as T from 'three'
import {bank,noise} from './cloud.js'
export {bank}
// Sun shafts behind the lane, taper towards the actual opening.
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
 mesh.renderOrder=-900
 return mesh
}
export function dawn(ctx,sx,sy,mx,my){
 const m=ctx.stage.sky.material
 m.uniforms.disc={value:new T.Vector3(sx,sy,-1).normalize()}
 m.uniforms.luna={value:new T.Vector3(mx,my,-1).normalize()}
 m.fragmentShader=`varying vec3 d; uniform vec3 disc,luna;uniform float t;
 ${noise}
 void main(){
 vec3 u=normalize(d);float r=distance(u,disc);
 vec2 p=vec2(atan(u.x,-u.z),u.y); float v=f(p*vec2(9.,42.)-t*.023);
 float h=u.y+.022*(v-.5)+.011*sin(8.*u.x);
 vec3 c=mix(vec3(.39,.228,.372),vec3(.89,.534,.28),smoothstep(-.28,.01,h));
 c=mix(c,vec3(.64,.284,.266),smoothstep(.012,.139,h));
 c=mix(c,vec3(.12,.354,.48),smoothstep(.044,.222,h));
 c=mix(c,vec3(.048,.144,.32),smoothstep(.22,.62,h));
 float w=f(p*vec2(5.,44.)+vec2(.31*v,.94*v)-t*.013);
 float silk=smoothstep(.48,.78,w)*smoothstep(.015,.16,h);
 c*=.81+.34*v;
 c+=silk*vec3(.28,.183,.137)*(.6+v);
 c+=vec3(.83,.39,.117)*exp(-9.*r)+vec3(1.,.51,.21)*smoothstep(.57,.83,v)*exp(-4.*r);
 c+=vec3(4.,2.85,1.3)*(1.-smoothstep(.034,.035,r)+.19*exp(-39.*abs(r-.034)));
 float a=length(u-luna),b=length(u-luna-vec3(.009,.009,.001));
 c+=vec3(1.,.88,.59)*((1.-smoothstep(.032,.033,a))*smoothstep(.034,.035,b)+.16*exp(-32.*a));
 gl_FragColor=vec4(mix(vec3(dot(c,vec3(.21,.72,.07))),c,.88),1.);
 }`
 m.needsUpdate=true
 for(let i=-2;i<=2;i++){
  bank(ctx,i*39, -7.3,-75+i,62,20+6*Math.cos(4*i),3+i,.58,.98)
  bank(ctx,i*26,-6,-46+i,42,12+5*Math.sin(i),4+i,.34,.94)
 }
}
