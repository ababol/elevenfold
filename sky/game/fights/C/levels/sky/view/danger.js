// Red on the road where a blow of Zeus lands (rules/zeus.js, dangers()). A red field with a bright edge that fills from its middle while the blow comes and is full when it hits.
import * as T from 'three';
import {X, S} from './kit.js';
import {HILLS,uHills} from './hills.js';
const DEEP=3.4;
const V=HILLS+`
attribute vec4 mark;
varying vec2 u;
varying vec4 data;
void main(){
  u=uv;
  data=mark;
  vec4 p=instanceMatrix*vec4(position,1.);
  if(mark.y>.5){ p.y-=.53+position.z*.52; p.z=-.49; } else p.y+=hillY(p.x);
  gl_Position=projectionMatrix*modelViewMatrix*p;
}`;
const HEAD='varying vec2 u;varying vec4 data;const vec3 RED=vec3(1.5,.035,.045);';
const FLOOR = `
float finger(vec2 p,vec2 a,vec2 e,float r){
  vec2 d=e-a;
  return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;
}
void main(){
  float k=data.x,w=data.w;
  if(data.y>.5){
    vec2 p=(u-.5)*vec2(2.,2.);
    float d=length((p-vec2(.07,-.15))*vec2(.89,1.))-.54;
    d=min(d,finger(p,vec2(-.28,-.24),vec2(-.85,.13),.139));
    d=min(d,finger(p,vec2(-.31,.11),vec2(-.52,.68),.113));
    d=min(d,finger(p,vec2(-.078,.25),vec2(-.14,.86),.114));
    d=min(d,finger(p,vec2(.19,.21),vec2(.27,.75),.114));
    d=min(d,finger(p,vec2(.41,.04),vec2(.68,.47),.102));
    float edge=1.-smoothstep(.025,.083,abs(d));
    gl_FragColor=vec4(mix(vec3(.12,.02,.065),RED,edge),(.54+.34*k)*(1.-smoothstep(.02,.13,d)));
    return;
  }
  vec2 m=vec2(min(u.x,1.-u.x)*w,min(u.y,1.-u.y)*${DEEP.toFixed(1)});float side=min(m.x,m.y),edge=1.-smoothstep(.075,.17,side),full=1.-smoothstep(k*.5-.02,k*.5+.02,abs(u.x-.5)),a=mix(.31,.67,full);
  gl_FragColor=vec4(RED,max(a,edge*.95));}`;
// One shadow on the road or on his hair.
export function makeDangers(scene) {
  const shape=new T.PlaneGeometry(1,DEEP,10,1).rotateX(-Math.PI/2);
  const mark=new T.InstancedBufferAttribute(new Float32Array(4),4);
  shape.setAttribute('mark',mark);
  const paint=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{uHills},vertexShader:V,fragmentShader:HEAD+FLOOR});
  const fields=new T.InstancedMesh(shape,paint,1), matrix=new T.Matrix4();
  fields.frustumCulled=false;
  fields.renderOrder=3;
  fields.visible=false;
  scene.add(fields);
  function write(a,b,high,k){
    const i=fields.count++,w=Math.max(.1,(b-a)*S);
    fields.setMatrixAt(i,matrix.makeScale(w,1,1).setPosition(X((a+b)/2),.16+high*S,0));
    mark.setXYZW(i,k,high?1:0,0,w);
  }
  return ()=>{
    fields.count=0;
    dangers(write);
    fields.visible=fields.count>0;
    if(fields.visible) mark.needsUpdate=fields.instanceMatrix.needsUpdate=true;
  };
}
