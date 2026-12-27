import * as T from 'three'
import {bank} from './air.js'
import {ease} from './bolt.js'

// Each bank starts in the meadow and travels up and back. The root
// of one continuous fall follows its crest, the foot stays in the hills.
export function cape(ctx,side){
 const R=ctx.rnd(391+side), group=ctx.add(new T.Group())
 const garden={...ctx,add:o=>(group.add(o),o)}
 for(let i=0;i<8;i++){
   const k=i===0?1.5:0
   let o=bank(garden,(R()-.5)*2.71,-.72+R()*.37,(R()-.5)*1.06,3.54+R()*2.13+k,1.98+R()*.97+k,1+i%6,.04,.86)
   o.renderOrder=-770+i
   o.material.fragmentShader=o.material.fragmentShader.replace('texture2D(tex,uv)','texture2D(tex,uv,1.2)')
 }
 const flow=new T.Mesh(new T.PlaneGeometry(1,1,88,100),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{t:ctx.stage.uT,signX:{value:side},crest:{value:group.position},spread:{value:1}},
  vertexShader:`
    uniform vec3 crest;uniform float t,signX,spread;
    varying vec2 p;varying float u;
    void main(){
     float v=1.-uv.y;float x=uv.x*2.-1.;
     float d=v*5.-t*1.65;
     float a=sin(d+2.*x)+.54*cos(2.3*d-5.*x);
     float b=sin(9.4*x+1.23*a)+.46*cos(17.*x-.77*a)+.23*sin(30.*x+3.*a);
     float w=2.27+.38*a+1.65*pow(v,3.);
     vec3 q=crest;
     q.x+=signX*(x*w+v*.54+1.7*v*v+.25*sin(5.*v+t)+.24*a);
     q.y=mix(crest.y+.35-.88*x*x,-.5,v);
     q.z+=spread*(1.71-3.57*smoothstep(.03,.27,v)-b*.36-1.42*x*x+v*v*2.7);
     gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
     p=vec2(x,v);u=.5-.21*b+.115*a;
    }`,
  fragmentShader:`
    varying vec2 p;varying float u;
    void main(){
     float lit=smoothstep(.04,1.04,u-.16*p.y+.2*p.x);
     vec3 col=mix(vec3(.146,.125,.289),vec3(.69,.538,.618),lit);
     col+=vec3(.39,.248,.135)*pow(lit,4.);
     float a=(1.-smoothstep(.59,1.,abs(p.x)))*(1.-smoothstep(.74,1.,p.y))*smoothstep(0.,.094,p.y);
     gl_FragColor=vec4(col,a*.95);
    }`
 }))
 ctx.add(flow);flow.frustumCulled=false;flow.renderOrder=-811
 const wisps=[]
 for(let i=0;i<16;i++){
   const o=bank(ctx,0,0,0,1.7+R()*1.93,4.62+R()*3.24,i%6+1,.03,.91)
   o.material.fragmentShader=o.material.fragmentShader.replace('texture2D(tex,uv)','texture2D(tex,uv,2.4)')
   o.renderOrder=-794+i
   wisps.push([o,R()-.5,i/16,R()])
 }
 return (t,torso,up,laugh)=>{
   const surge=ease(t,.23,1.08),settle=ease(t,1.03,2.56)
   const {x,y,z}=torso.position
   group.position.set(x+side*(6.35+.63*settle+.24*laugh),
    (.52+(y-.97)*surge)+1.12*(surge-settle),-7.11-1.42*(surge-settle)-.91*laugh)
   group.scale.set(1+.36*(surge-settle)+.19*settle,1+.76*(surge-settle),1)
   flow.material.uniforms.spread.value=.45+.55*settle
   for(const [o,w,a,r] of wisps){
    const u=(a+t*(.22+.043*r))%1
    o.position.copy(group.position)
    o.position.x+=side*(w*3.86+u*.36+u*u*1.94+.31*Math.sin(6*u+w*12))
    o.position.y-=(group.position.y+.36)*u
    o.position.z+=-1.21-1.67*settle+1.53*r+u*u*2.71
    o.scale.set(1,Math.min(1,.17+group.position.y*.055)*Math.sin(Math.PI*u)**.47,1)
    o.rotation.z=side*(.04+u*.36)
    o.fade.value=.66*Math.sin(Math.PI*u)
   }
 }
}
