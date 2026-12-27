import * as T from 'three'
const V=p=>new T.Vector3(...p)
// Parabolic walking line. Amount clips the far end as the bridge grows.
export function bridge({add,stage},from,to,rise,thick,amount=1,opacity=1){
 const g=new T.PlaneGeometry(1,1,112,2),p=g.attributes.position
 const at=(u,v=0)=>V(from).lerp(V(to),u).add(new T.Vector3(0,4*u*(1-u)*rise+v*thick,0))
 for(let i=0;i<p.count;i++)p.setXYZ(i,...at(p.getX(i)+.5,p.getY(i)*3).toArray())
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
 uniforms:{t:stage.uT,amount:{value:amount},opacity:{value:opacity}},
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 q;uniform float amount,t,opacity;
 void main(){
 float u=q.x,y=(q.y-.5)*3.,d=abs(y);
 if(u>amount)discard;
 y+=.016*sin(u*20.-t)*sin(y*4.);
 vec3 c=.54+.49*cos(vec3(-1.3,1.,3.)+4.78*y);
 c=c*c*.99+vec3(.23,.18,.23);
 float lip=abs(y+.37+.015*sin(24.*u-t));
 float star=pow(max(0.,cos(u*273.-t*.45)*sin(u*87.+t*.67)),16.);
 c+=vec3(1.34,1.48,1.55)*exp(-lip*31.)*(1.+3.*star)+vec3(.28,.29,.26)*exp(-lip*5.);
 float a=.49*exp(-2.87*y*y)+.26*exp(-lip*18.);
 gl_FragColor=vec4(c,opacity*a*smoothstep(.0,.041,u)*smoothstep(0.,.042,amount-u));
 }`})
 const m=add(new T.Mesh(g,mat));m.renderOrder=1080
 at.mesh=m;at.fx=mat.uniforms;return at
}
export function falls({add,stage},x,y,z,w,h,angle=0){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{t:stage.uT},
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 q;uniform float t;
 void main(){
 float x=q.x+.044*sin(q.y*4.+t*.26)+.011*sin(q.y*13.+t),y=q.y;
 float f=sin(x*135.+sin(34.*x)+.5*sin(y*13.+t*3.))*cos(29.*x);
 vec3 c=mix(vec3(.24,.76,.92),vec3(1.,.75,.54),x)+.29*f;
 float k=1.-smoothstep(.18,.48,abs(x-.5));
 gl_FragColor=vec4(c,k*(.48+.24*f+.13*sin(y*23.+x*342.+t*2.))*smoothstep(0.,.57,y)*(1.-smoothstep(.88,1.,y)));
 }`})
 const m=add(new T.Mesh(new T.PlaneGeometry(w,h),mat));m.position.set(x,y-h*.5,z);m.rotation.y=angle;m.renderOrder=1010
}
// A single inverted image shared by every lens, refreshed when the vista changes.
export function lenses({stage,add}){
 const r=stage.r,rt=new T.WebGLRenderTarget(384,216,{type:T.HalfFloatType})
 const saved=r.getRenderTarget()
 r.setRenderTarget(rt);r.render(stage.scene,stage.cam);r.setRenderTarget(saved)
 const mat=new T.ShaderMaterial({uniforms:{img:{value:rt.texture}},
 vertexShader:`varying vec3 N,E;void main(){
  vec3 p=position;p.xz*=1.-.33*max(p.y,0.)-.02*p.y;p.y+=.49*pow(max(p.y,0.),4.);
  vec4 v=modelViewMatrix*vec4(p,1.);N=normalMatrix*normal;E=-v.xyz;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform sampler2D img;varying vec3 N,E;
 void main(){
 vec3 n=normalize(N),e=normalize(E);
 float f=clamp(dot(n,e),0.,1.);vec2 uv=normalize(n-e+n*.93).xy;
 vec3 c=texture2D(img,.5-uv*.48).rgb*vec3(.67,.87,1.11);
 c=mix(c,vec3(.024,.14,.25),.8*(1.-smoothstep(.26,.64,f)));
 c+=vec3(.19,.73,1.26)*pow(1.-f,4.)*2.;
 c+=vec3(.32,.86,1.38)*smoothstep(.41,.86,-n.y);
 float h=max(0.,dot(n,normalize(vec3(-.57,.79,.69))));
 c+=vec3(3.,2.8,2.4)*pow(h,96.)+vec3(.6,.81,1.)*pow(h,24.);
 c+=vec3(1.,.88,.5)*smoothstep(.86,.95,n.y);
 gl_FragColor=vec4(c,1.);}`})
 const geo=new T.SphereGeometry(1,36,26)
 return (p,s)=>{let o=add(new T.Mesh(geo,mat));o.position.set(...p);o.scale.setScalar(s);return o}
}
export function sparkle({add},p,r,color='#ffde89',k=1){
 const m=add(new T.Sprite(new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 uniforms:{color:{value:new T.Color(color).multiplyScalar(k)}},
 vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec2 q;uniform vec3 color;void main(){vec2 v=abs(q);float l=length(v);
 float a=exp(-6.*l)+.78*exp(-23.*l)+.78*exp(-55.*min(v.x,v.y)-4.*l);
 gl_FragColor=vec4(color,a*(1.-smoothstep(.64,1.,l)));}`})))
 m.position.set(...p);m.scale.setScalar(r*2);m.renderOrder=1110;return m
}
export function thread({add},p,q,c,w){
 const a=V(p),b=V(q)
 const parts=[];for(const [d,opacity] of [[1,1],[2.5,.36],[5,.13]]){
  const m=add(new T.Mesh(new T.CylinderGeometry(w*d,w*d,b.distanceTo(a),8),new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})))
  m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());b.set(...q);m.renderOrder=1100;parts.push(m)
 }
 return parts
}
