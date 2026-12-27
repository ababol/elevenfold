import * as T from 'three'
export function shade(ctx,x,z,w,d){
 const o=ctx.add(new T.Mesh(new T.PlaneGeometry(w,d),new T.ShaderMaterial({
  uniforms:{weight:{value:1}},transparent:true,depthWrite:false,
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float weight;varying vec2 p;void main(){gl_FragColor=vec4(.026,.01,.021,weight*.82*pow(max(0.,1.-dot(p,p)),2.));}'
 })))
 o.rotation.x=-1.571;o.position.set(x,.012,z);return o
}
// The lip and the first few metres below it are a single curved sheet.
export function cascade({stage,add},x,y,z,span){
 const mesh=add(new T.Mesh(new T.PlaneGeometry(span,1,1,24),new T.ShaderMaterial({
 side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
 uniforms:{t:stage.uT},
 vertexShader:`varying vec2 p;void main(){
 p=uv;vec3 q=position;float a=1.-uv.y;q.y=-8.*a*a;q.z=a*1.83;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
 fragmentShader:`varying vec2 p;uniform float t;void main(){
 float a=sin(p.x*177.+sin(p.x*84.)*4.+p.y*5.+t);
 float b=sin((p.y+t*.93)*10.+13.*a+p.x*93.);
 vec3 c=mix(vec3(.28,.071,.016),vec3(1.17,.63,.091),.47+.31*a+.21*b);
 c+=vec3(.89,.64,.31)*smoothstep(.82,.99,p.y);
 gl_FragColor=vec4(c,smoothstep(.03,.8,p.y)*(.81+.16*a));}`
 })))
 mesh.position.set(x,y,z);mesh.renderOrder=990;return mesh
}
// Colour returned by the shallows between reflections.
export function ambrosia({scene}){
 scene.traverse(o=>{
  if(!o.userData.liquid)return
  const m=o.material
  m.fragmentShader=m.fragmentShader.replace('vec3 r = reflect',`
    float caustic = 1.-smoothstep(.012,.065,abs(H(q*.74+vec2(.11,t*.074))-.51));
    col+=vec3(.077,.038,.003)*(.5+.75*a+.45*caustic);
    vec3 r = reflect`)
  m.needsUpdate=true
 })
}
