// The red warning follows a blow or fills along the path of a sweeping hand.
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
  if(mark.y>3.5){
    float d=(.5+(u.x-.5)*sign(mark.z))*mark.w-${(SHOULDERS.wide*S).toFixed(3)};
    float turn=smoothstep(-.35,1.58,d+.115*position.z);
    float across=1.+2.*d/${(SHOULDERS.wide*S).toFixed(3)};
    float plate=${(SHOULDERS.high*S).toFixed(3)}-.28-.32*position.z-.29*min(1.,across*across);
    p.y=mix(plate,p.y+hillY(p.x),turn);
    p.z=mix(-.12+.09*position.z,p.z,turn);
  }else if(mark.y>2.5){
    float u=position.x*2.;
    p.y+=.36-.48*position.z-.52*u*u;
    p.z=-.09;
  }else if(mark.y>.5){ p.y-=.59+position.z*.49; p.z=-.13; } else p.y+=hillY(p.x);
  gl_Position=projectionMatrix*modelViewMatrix*p;
}`;
// The road paints the field on the ground. On the crown the wool itself blushes.
export const hairMark={value:new T.Vector4()};
export const BAND=`
  const vec3 RED=vec3(1.5,.035,.045);
  vec4 wipeBand(vec2 u,vec4 data){
    float k=data.x,w=data.w;
    float x=.5+(u.x-.5)*sign(data.z),y=u.y*2.-1.;
    float lane=abs(y);
    float rim=min(min(x,1.-x)*w,(1.-lane)*.68);
    if(data.y>3.5)rim=min(rim,x*w-.69*lane*lane);
    float mask=smoothstep(.0,data.y>3.5?.24:.13,rim);
    // Four rounded fingertips lead the flood. Clear the path behind the wrist.
    float row=y*2.+2.,tip=fract(row)*2.-1.;
    float reach=.13-.035*abs(floor(row)-1.4);
    float d=x-(1.14*k-.13);
    float trail=1.-smoothstep(-.033,.026,d);
    float pad=length(vec2(max(0.,d-reach+.036)*23.,tip));
    float light=1.-smoothstep(.48,1.08,pad);
    float front=max(trail,light);
    vec3 c=mix(vec3(.86,.016,.045),RED,front);
    c+=vec3(.32,.14,.075)*light*smoothstep(-.12,.025,d);
    float alpha=.27+.46*front+.16*(1.-smoothstep(.09,.18,rim));
    return vec4(c,mask*alpha*smoothstep(-.035,.04,x-abs(data.z)+1.));
  }
`;
const HEAD='varying vec2 u;varying vec4 data;'+BAND;
const FLOOR = `
float finger(vec2 p,vec2 a,vec2 e,float r){
  vec2 d=e-a;
  return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;
}
void main(){
  float k=data.x,w=data.w;
  if(abs(data.z)>.5){
    gl_FragColor=wipeBand(u,data);
    if(data.y>2.5&&data.y<3.5){
      vec2 d=abs(u-.5)*2.;
      gl_FragColor.a*=.81*(1.-smoothstep(.27,1.,d.y))*(1.-smoothstep(.87,1.,d.x+.05*d.y*d.y));
    }
    return;
  }
  if(data.y>.5&&data.y<1.5){
    // Map the two outer fingertips to the edges of the slap radius.
    vec2 p=vec2((u.x-.5)*1.77*sign(data.z)-.104,2.*u.y-1.);
    float d=length((p-vec2(.07,-.15))*vec2(.89,1.))-.54;
    d=min(d,finger(p,vec2(-.28,-.24),vec2(-.85,.13),.139));
    d=min(d,finger(p,vec2(-.31,.11),vec2(-.52,.68),.113));
    d=min(d,finger(p,vec2(-.078,.25),vec2(-.14,.86),.114));
    d=min(d,finger(p,vec2(.19,.21),vec2(.27,.75),.114));
    d=min(d,finger(p,vec2(.41,.04),vec2(.68,.47),.102));
    gl_FragColor=vec4(vec3(.86,.018,.062),(.47+.47*k)*(1.-smoothstep(-.05,.083,d)));
    return;
  }
  vec2 m=vec2(min(u.x,1.-u.x)*w,min(u.y,1.-u.y)*${DEEP.toFixed(1)});float side=min(m.x,m.y),edge=1.-smoothstep(.075,.17,side),full=1.-smoothstep(k*.5-.02,k*.5+.02,abs(u.x-.5)),a=mix(.31,.67,full);
  gl_FragColor=vec4(RED,max(a,edge*.95));}`;
// One shadow on the road or on his hair.
export function makeDangers(scene) {
  const shape=new T.PlaneGeometry(1,DEEP,80,1).rotateX(-Math.PI/2);
  const mark=new T.InstancedBufferAttribute(new Float32Array(4),4);
  shape.setAttribute('mark',mark);
  const paint=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{uHills},vertexShader:V,fragmentShader:HEAD+FLOOR});
  const fields=new T.InstancedMesh(shape,paint,1), matrix=new T.Matrix4();
  fields.frustumCulled=false;
  fields.renderOrder=3;
  fields.visible=false;
  scene.add(fields);
  let inside;
  function write(a,b,high,k,kind){
    // Both calls describe a single path. Bend it over the lip of the cup.
    const low=kind==='wipe'&&boss.low;
    if(low){
      if(high){inside=boss.face>0?a:b;return;}
      if(boss.face>0)a=inside;else b=inside;
    }
    const w=Math.max(.1,(b-a)*S);
    const front=boss.mode==='wipe'?Math.max(0,(boss.face>0?boss.spot-a:b-boss.spot)+(low?0:WIPE.half))*S/w:0;
    const way=kind==='wipe'?boss.face*(1+front):0;
    if(way&&boss.phase===2){
      fields.setMatrixAt(fields.count,matrix.makeScale(w,1,1).setPosition(X((a+b)/2),.16+high*S,0));
      mark.setXYZW(fields.count++,k,3,way,w);
      return;
    }
    if(way&&high){hairMark.value.set(k,2,way,w);return;}
    const i=fields.count++;
    fields.setMatrixAt(i,matrix.makeScale(w,1,1).setPosition(X((a+b)/2),.16+high*S,0));
    mark.setXYZW(i,k,low?4:high?1:0,high?.25*boss.face:way,w);
  }
  return ()=>{
    fields.count=0;
    hairMark.value.z=0;
    dangers(write);
    fields.visible=fields.count>0;
    if(fields.visible) mark.needsUpdate=fields.instanceMatrix.needsUpdate=true;
  };
}
