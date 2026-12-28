// Red on the road where a blow of Zeus lands (rules/zeus.js, dangers()). A red field with a bright edge that fills from its middle while the blow comes and is full when it hits. Stripes that run show which way the blow goes. 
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
  p.y+=hillY(p.x);
  gl_Position=projectionMatrix*modelViewMatrix*p;
}`;
const HEAD='varying vec2 u;varying vec4 data;uniform float uTime;const vec3 RED=vec3(1.5,.035,.045);';
const FLOOR = `void main(){float k=data.x,run=floor(data.y+.5),faint=floor(data.z+.5),w=data.w;vec2 m=vec2(min(u.x,1.-u.x)*w,min(u.y,1.-u.y)*${DEEP.toFixed(1)});float side=min(m.x,m.y),edge=1.-smoothstep(.075,.17,side),along=run>0.?u.x:1.-u.x,full=1.-smoothstep(k*.5-.02,k*.5+.02,abs(u.x-.5)),a=mix(.31,.67,full);
  if(abs(run)>.5){float q=fract((along*w-abs(u.y-.5)*1.6)/1.5-uTime*1.6);a=mix(.16,.5,smoothstep(.5,.56,q)*(1.-smoothstep(.94,1.,q)))*(.5+.5*k);if(faint>.5){a*=.87*(1.-smoothstep(.51,1.12,along));edge*=.63*(1.-smoothstep(.37,.95,along));}}
  gl_FragColor=vec4(RED,max(a,edge*.95));}`;
// Eight rain columns are the largest warning in the rules.
export function makeDangers(scene,uTime) {
  const shape=new T.PlaneGeometry(1,DEEP,10,1).rotateX(-Math.PI/2);
  const mark=new T.InstancedBufferAttribute(new Float32Array(9*4),4);
  shape.setAttribute('mark',mark);
  const paint=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{uTime,uHills},vertexShader:V,fragmentShader:HEAD+FLOOR});
  const fields=new T.InstancedMesh(shape,paint,9), matrix=new T.Matrix4();
  fields.frustumCulled=false;
  fields.renderOrder=3;
  fields.visible=false;
  scene.add(fields);
  function write(a,b,k,run=0,faint=0){
    const i=fields.count++,w=Math.max(.1,(b-a)*S);
    fields.setMatrixAt(i,matrix.makeScale(w,1,1).setPosition(X((a+b)/2),.16,0));
    mark.setXYZW(i,k,run,faint,w);
  }
  return ()=>{
    fields.count=0;
    dangers(write);
    fields.visible=fields.count>0;
    if(fields.visible)mark.needsUpdate=fields.instanceMatrix.needsUpdate=true;
  };
}
