// Soft billows for the water and sky islands, and a finer relief for blossom crowns and gates.
import * as T from 'three';
import {shared} from './mat.js';
import {rnd} from './kit.js';


function texture(pixels,w,h) {
  const t=new T.DataTexture(pixels,w,h);
  t.magFilter=T.LinearFilter; t.minFilter=T.LinearMipmapLinearFilter; t.generateMipmaps=true;
  t.needsUpdate=true;
  return t;
}
// Fuse the round lobes once. Red and green hold the slopes, blue the thickness.
function billow(){
  const w=256,h=128,d=new Float32Array(w*h),pixels=new Uint8Array(w*h*4);
  function sphere(x,y,z,r){
    for(let j=Math.max(0,Math.floor(y-r));j<=y+r&&j<h;j++)for(let i=Math.max(0,Math.floor(x-r));i<=x+r&&i<w;i++){
      const a=r*r-(x-i)**2-(y-j)**2;
      if(a<=0)continue;
      const k=i+j*w,v=z+Math.sqrt(a),s=Math.max(0,1-Math.abs(d[k]-v)/12);
      d[k]=Math.max(d[k],v)+3*s*s;
    }
  }
  for(let i=-3;i<=3;i++){
    const x=127+i*31,y=62+6*Math.cos(i*2.35),r=48-9*Math.abs(i);
    sphere(x,y,-4,r);
    for(let j=0;j<12;j++){
      const a=j*2.4+i,b=.35+.51*rnd(i,j);
      sphere(x+r*b*Math.cos(a),y+r*b*Math.sin(a),r*(Math.sqrt(1-b*b)-.39),r*(.3+.16*rnd(j,i+17)));
    }
  }
  for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++){
    const k=j*w+i,v=d[k],x=d[k-2]-d[k+2],y=d[k-2*w]-d[k+2*w],s=124/Math.hypot(x,y,5);
    pixels[4*k]=128+s*x;pixels[4*k+1]=128+s*y;
    pixels[4*k+2]=Math.min(255,5*v);pixels[4*k+3]=Math.min(255,14*v);
  }
  return texture(pixels,w,h);
}

export const CLOUD_LIGHT=`
  uniform float night,red,dusk;
  uniform vec3 disc;
  vec3 cloudColour(float light){
    light=clamp(light,0.,1.);
    vec3 day=mix(vec3(.25,.40,.72),vec3(.70,.78,.98),smoothstep(.0,.73,light));
    day=mix(day,vec3(1.12,1.07,1.06),smoothstep(.44,.94,light));
    day*=mix(vec3(1.),vec3(1.02,.72,.80),dusk);
    vec3 moon=mix(vec3(.050,.090,.215),vec3(.57,.66,.93),light*(.6+.4*light));
    vec3 rose=mix(vec3(.095,.032,.075),vec3(.66,.30,.31),light*(.52+.48*light));
    return mix(day,mix(moon,rose,red),night);
  }
  float billowLight(vec4 m,float y){
    return .53+.48*(m.g-.5)+.19*disc.x*(m.r-.5)+.15*(m.b-.5)+.8*(y-.5);
  }`;
function relief() {
  const w=512,h=256,d=new Float32Array(w*h),pixels=new Uint8Array(w*h*4);
  let seed=13;
  const rand=()=>rnd(++seed);
  function puff(x,y,z,r,depth) {
    for(let j=Math.max(0,Math.floor(y-r));j<=y+r&&j<h;j++) for(let i=Math.max(0,Math.floor(x-r));i<=x+r&&i<w;i++) {
      const a=r*r-(x-i)**2-(y-j)**2;
      if(a<0)continue;
      const k=i+j*w,v=z+Math.sqrt(a),s=Math.max(0,1-Math.abs(d[k]-v)/6);
      d[k]=Math.max(d[k],v)+1.5*s*s;
    }
    if(!depth)return;
    for(let i=0;i<10;i++) {
      const a=6.28*rand(),b=rand()*.94+.06,l=Math.sqrt(1-b*b)*r;
      puff(x+Math.cos(a)*l*.91,y+Math.sin(a)*l*.89,z+b*r*.86,r*(.16+.255*rand()),depth-1);
    }
  }
  for(let i=-5;i<=5;i++) {
    const r=28+(1-Math.abs(i)/6)*(23+rand()*29);
    puff(256+i*39,69+.81*r+rand()*16,-6,r,3);
  }
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
    const k=i+j*w,v=d[k];
    if(!v)continue;
    let x=0,y=0,left=0,right=0;
    for(let a=1;a<16;a*=2) {
      x+=(d[k-a]-d[k+a])/(8*a);
      y+=((d[k-w*a]||0)-(d[k+w*a]||0))/(8*a);
    }
    for(let a=3;a<154;a=Math.ceil(a*1.35)) {
      const l=k+w*Math.floor(.61*a);
      if(l>=w*h)break;
      if(i>=a)left=Math.max(left,(d[l-a]-v+.32*a)/(a+9));
      if(i+a<w)right=Math.max(right,(d[l+a]-v+.32*a)/(a+9));
    }
    const l=124/Math.sqrt(x*x+y*y+1);
    pixels[4*k]=127+l*(-.82*x+.57*y);
    pixels[4*k+1]=255*Math.exp(-2.8*left);
    pixels[4*k+2]=Math.min(255,2.5*v);
    pixels[4*k+3]=255*Math.exp(-2.8*right);
  }
  return texture(pixels,w,h);
}
// Tileable turbulence, so the cost of a bank is four texture samples even on a phone.
function wind() {
  const data=new Uint8Array(256*256*4);
  for(let i=0;i<data.length;i++) data[i]=rnd(i,91)*255;
  const t=texture(data,256,256);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}
export function clouds(sky) {
  const uniforms={t:shared.uTime,disc:sky.u.sunD,night:sky.u.night,red:sky.u.red,air:sky.u.low,
    roll:{value:billow()},field:{value:relief()},noiseMap:{value:wind()},dusk:{value:0}};
  const material=new T.ShaderMaterial({name:'Cloud banks',uniforms,side:T.DoubleSide,
    vertexShader:`
    uniform float t;
    varying vec2 p;
    varying vec3 world,params;
    void main(){
      p=uv;params=instanceColor;
      world=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      if(params.x==2.)world.x+=.052*sin(world.y*.82+t*.71+world.z);
      if(params.x==3.)world.y+=.46*sin(.67*t+world.x*.1);
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader:`
    ${CLOUD_LIGHT}
    uniform sampler2D field,noiseMap,fleece,roll;
    uniform vec3 air;
    uniform float t;
    varying vec3 world,params;
    varying vec2 p;
    void main(){
      float kind=floor(params.x+.5); // what comes in between the corners is not always the whole number
      if(kind==0.){
        vec4 m=texture2D(roll,p);
        if(m.a<.32)discard;
        float shade=billowLight(m,p.y)+.11*(texture2D(fleece,p+params.z).a-.63);
        float haze=.31*smoothstep(27.,55.,length(world-cameraPosition));
        gl_FragColor=vec4(mix(cloudColour(shade),air*mix(1.,.5,night*(1.-red)),haze),1.);
        return;
      }
      vec2 q=p*vec2(.165,.084)+params.z-vec2(.00058,.00017)*t;
      vec3 n=texture2D(noiseMap,q).rgb*.54+texture2D(noiseMap,q*2.65).rgb*.29+texture2D(noiseMap,q*6.4).rgb*.17;
      vec2 uv=p+.021*vec2(.5,1.)*(n.xy-.5)+.004*(n.z-.5);
      vec4 m=texture2D(field,uv);
      float e=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
      if(min(e,m.b+.092*(n.z-.58))<.034||m.b<.031)discard;
      if(kind==6.){
        gl_FragColor=vec4(air*vec3(.86,.91,1.)*(.54+.33*p.y)*mix(1.,.34,night*(1.-red)),1.); // a young tree in the haze
        return;
      }
      float side=smoothstep(-.19,.19,disc.x);
      float l=m.r+.24*(n.x-.5)+.23*(n.z-.5);
      float light=mix(m.g,m.a,side);
      float a=clamp(.24*l+.62*p.y+.18*m.b+.3*(n.x-.5),0.,1.);
      // A lower, overlapping edge is in shade, including the underside of a blossom crown.
      float top=smoothstep(.39,.64,p.y+.13*(n.y-.5));
      float fringe=1.-smoothstep(.035,.22,m.b);
      light=mix(light,.34+.43*top,fringe);
      float lit=light*smoothstep(.35,.91,l);
      float rim=light*light*exp(-4.3*m.b)*(.45+l)*top;
      float tone=smoothstep(.24,.91,.48*a+.31*p.y+.19*light+.18*lit+.08*(n.x-.5));
      float sun=smoothstep(.26,.86,tone);
      vec3 col=mix(vec3(.184,.144,.316),vec3(.598,.468,.57),tone);
      col=mix(col,vec3(1.066,.838,.653),.74*sun+.21*lit);
      col+=vec3(.72,.55,.35)*rim;
      col*=mix(vec3(1.),vec3(1.05,.866,.856),dusk);
      // A cool body and warm moon-facing folds keep the silver separate from the sky.
      vec3 silver=mix(vec3(.071,.077,.188),vec3(.247,.279,.461),tone);
      silver+=vec3(.316,.252,.117)*(sun*.57+lit*.37+rim*.48);
      vec3 rose=mix(vec3(.103,.057,.108),vec3(.35,.207,.259),tone);
      rose+=vec3(.39,.17,.082)*(rim+.31*lit);
      col=mix(col,mix(silver,rose,red),night);
      col+=vec3(.147,.12,.129)*fringe*top*(1.-.56*night);
      if(kind==2.){
        vec3 blooms=texture2D(fleece,p*vec2(.94,1.47)+params.z).rgb;
        tone=clamp(.06+tone*.84+.42*(blooms.g-.5)+.4*(blooms.b-.62),0.,1.);
        vec3 petal=mix(vec3(.36,.085,.25),vec3(1.32,.45,.76),tone);
        petal+=vec3(.3,.22,.24)*(rim+.45*lit);
        vec3 plum=mix(vec3(.088,.046,.138),vec3(.47,.185,.326),tone);
        plum+=vec3(.21,.136,.125)*(rim+.34*lit);
        col=mix(mix(petal,plum,night),col,params.y);
      }else if(kind==4.)col*=vec3(.16,.29,.66);
      else if(kind==5.)col+=vec3(1.4,.62,.19)*params.y*(.18+light);
      col*=.94+.06*sin(world.x*.61+world.z*.32-t*.25);
      float haze=smoothstep(20.,101.,length(world-cameraPosition))*.76;
      vec3 mist=mix(air,air*mix(.4,.68,red),night);
      col=mix(col,mist,haze);
      gl_FragColor=vec4(col,1.);
    }`});
  // One matrix per crest.
  const obj=new T.Object3D(),color=new T.Color();
  function batch(parent,max) {
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,max);
    mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=3;parent.add(mesh);
    mesh.setColorAt(0,color);
    function put(x,y,z,w,h,kind=0,value=0,angle=0) {
      obj.position.set(x,y,z); obj.rotation.set(0,0,angle); obj.scale.set(w,h,1);obj.updateMatrix();
      mesh.setMatrixAt(mesh.count,obj.matrix);
      mesh.setColorAt(mesh.count++,color.setRGB(kind,value,rnd(z,kind)));
    }
    function done(){mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;mesh.visible=mesh.count>0;}
    return {mesh,put,done};
  }
  return {batch,uniforms};
}
