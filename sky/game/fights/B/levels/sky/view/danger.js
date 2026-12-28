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
  p.y+=hillY(p.x);
  gl_Position=projectionMatrix*modelViewMatrix*p;
}`;
const HEAD='varying vec2 u;varying vec4 data;const vec3 RED=vec3(1.5,.035,.045);';
const FLOOR = `void main(){
  vec2 edge=min(u,1.-u)*vec2(data.w,${DEEP.toFixed(1)});
  float frame=1.-smoothstep(.075,.17,min(edge.x,edge.y));
  float fill=1.-smoothstep(data.x*.5-.02,data.x*.5+.02,abs(u.x-.5));
  gl_FragColor=vec4(RED,max(mix(.31,.67,fill),frame*.95));
}`;
// Three marks at most, for the last cast.
export function makeDangers(scene) {
  const shape=new T.PlaneGeometry(1,DEEP,10,1).rotateX(-Math.PI/2);
  const mark=new T.InstancedBufferAttribute(new Float32Array(3*4),4);
  shape.setAttribute('mark',mark);
  const paint=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{uHills},vertexShader:V,fragmentShader:HEAD+FLOOR});
  const fields=new T.InstancedMesh(shape,paint,3), matrix=new T.Matrix4();
  fields.frustumCulled=false;
  fields.renderOrder=3;
  fields.visible=false;
  scene.add(fields);
  const list=[{},{},{}];
  return ()=>{
    fields.count=dangers(list);
    fields.visible=fields.count>0;
    for(let i=0;i<fields.count;i++){
      const d=list[i],w=Math.max(.1,(d.b-d.a)*S);
      fields.setMatrixAt(i,matrix.makeScale(w,1,1).setPosition(X((d.a+d.b)/2),.16,0));
      mark.setXYZW(i,d.k,0,0,w);
    }
    if(fields.visible) mark.needsUpdate=fields.instanceMatrix.needsUpdate=true;
  };
}
