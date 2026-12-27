// Fixed full-weight path from game-look/screen.js. All targets are linear HDR
// until the last pass. The seed of the sample spiral never depends on time.
import * as T from 'three';
const u = value => ({value});
const vertexShader = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
function pass(uniforms, fragmentShader) {
  return new T.ShaderMaterial({depthTest:false, depthWrite:false, uniforms, vertexShader,
    fragmentShader:'varying vec2 v;\n'+fragmentShader});
}
const depth = `
uniform sampler2D zMap;
uniform vec2 px, lens, clipZ;
float metres(float z){return clipZ.x/(1.-z+z*clipZ.y);}
`;
const occlusion = depth + `
vec3 at(vec2 p){
  ivec2 cell=clamp(ivec2(p/px),ivec2(0),textureSize(zMap,0)-1);
  float d=metres(texelFetch(zMap,cell,0).r);
  return vec3(((vec2(cell)+.5)*px*2.-1.)*lens*d,-d);
}
void main(){
  vec2 p=(floor(v/px+.25)+.5)*px;
  vec3 c=at(p);
  if(-c.z>55.){gl_FragColor=vec4(1.);return;}
  vec2 x=vec2(px.x,0.), y=vec2(0.,px.y);
  vec3 a=at(p+x)-c,b=c-at(p-x),m=at(p+y)-c,n=c-at(p-y);
  vec3 normal=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(m.z)<abs(n.z)?m:n));
  float R=.64-c.z*.009, sum=0.;
  float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
  for(int i=0;i<8;i++){
    float k=(float(i)+.5)/8.,angle=rot+float(i)*2.39996;
    vec2 o=vec2(cos(angle),sin(angle))*(.09+k*k)*R/(-c.z)/lens*.5;
    vec3 q=at(p+o)-c;
    float l=length(q);
    sum+=max(0.,dot(q,normal)/(l+.0001)-.085)*(1.-smoothstep(.14*R,1.65*R,l));
  }
  gl_FragColor=vec4(vec3(clamp(1.-sum*.36,0.,1.)),1.);
}`;
const hot = `
float lampShare(vec4 p){
  return max(clamp(p.a-1.,0.,1.),smoothstep(1.16,1.9,p.r)*smoothstep(.2,.7,p.r-p.b)*smoothstep(.2,.8,p.a));
}`;
const bright = hot + `
uniform sampler2D picture;
uniform vec2 px;
uniform float threshold;
uniform vec3 source;
void main(){
  vec3 c=vec3(0.); float lamp=0.;
  for(int i=0;i<4;i++){
    vec2 o=(vec2(i%2,i/2)*2.-1.)*px;
    vec4 tap=texture2D(picture,v+o);
    if(dot(tap.rgb,vec3(1.))<1e6){
      c+=min(tap.rgb,vec3(4.));
      lamp+=lampShare(tap)*min(tap.r,4.);
    }
  }
  c*=.25;
  float l=max(c.r,max(c.g,c.b)), share=clamp(.25*lamp/max(c.r,.001),0.,1.);
  c*=mix(source*smoothstep(.98,1.7,l/threshold),vec3(smoothstep(.98,1.7,l)),share);
  gl_FragColor=vec4(c,c.r*share);
}`;
const blur = `
uniform sampler2D t;
uniform vec2 dir;
void main(){
  gl_FragColor=texture2D(t,v)*.227
    +(texture2D(t,v+dir*1.385)+texture2D(t,v-dir*1.385))*.316
    +(texture2D(t,v+dir*3.231)+texture2D(t,v-dir*3.231))*.0703;
}`;
const last = depth + hot + `
uniform sampler2D picture, ao, smallGlow, largeGlow;
uniform float shade, road, exposure, saturation, contrast, glow, vignette;
vec3 film(vec3 c){
  c=max(c,vec3(0.)); c*=(c+.007)/(c+.062);
  float p=max(.00001,max(c.r,max(c.g,c.b)));
  float h=max(p-.55,0.),roll=.55+.45*h/(h+.57);
  return mix(c*min(1.,roll/p),vec3(roll),.10*h/(h+3.));
}
vec3 neutral(vec3 c){
  float x=min(c.r,min(c.g,c.b));
  c-=x<.08?x-6.25*x*x:.04;
  float p=max(c.r,max(c.g,c.b));
  if(p<.76)return c;
  float np=1.-.24*.24/(p+.24-.76);
  return mix(c*(np/p),vec3(np),1.-1./(.15*(p-np)+1.));
}
void main(){
  vec4 pixel=texture2D(picture,v);
  vec3 c=pixel.rgb;
  if(!(dot(c,vec3(1.))<1e6))c=texture2D(picture,v+px*vec2(0.,2.)).rgb;
  float d=metres(texture2D(zMap,v).r);
  if(shade>0. && d<55.){
    float s=0.,w=0.;
    for(int i=0;i<4;i++){
      vec2 o=(vec2(i%2,i/2)-.5)*px*2.64;
      float e=metres(texture2D(zMap,v+o).r),k=1./(1.+abs(e-d)*8.);
      s+=texture2D(ao,v+o).r*k; w+=k;
    }
    c*=1.-vec3(.945,.922,.85)*(1.-s/w)*shade*(1.-smoothstep(24.,51.,d));
  }
  vec4 a=texture2D(smallGlow,v),b=texture2D(largeGlow,v);
  float local=max(lampShare(pixel),smoothstep(.003,.12,a.a+b.a)*smoothstep(road+1.,road+3.,d));
  vec3 warm=c+glow*(a.rgb*.22+b.rgb*.20);
  float mask=mix(.53,1.,smoothstep(road+3.,road+8.,d));
  c=film((c+glow*mask*(a.rgb*.144+b.rgb*.16))*exposure);
  const vec3 lum=vec3(.2126,.7152,.0722);
  float l=dot(c,lum);
  c=max(mix(vec3(l),c,saturation),0.);
  c=max(vec3(0.),(c-.18)*contrast+.18);
  c*=.93+.16*smoothstep(.04,.44,l);
  vec2 q=v-vec2(.5,.46);
  c*=1.+vignette*(.048-dot(q,q)*.49);
  if(local>0.){
    warm=neutral(max(vec3(0.),warm*exposure));
    warm=max(mix(vec3(dot(warm,lum)),warm,saturation),0.);
    c=mix(c,warm*(1.-dot(v-.5,v-.5)*.26*vignette),local);
  }
  gl_FragColor=linearToOutputTexel(vec4(c,1.));
}`;

export function screen(stage, opt, road) {
  const {r,canvas,L}=stage, {width:w,height:h}=canvas, curve=opt.curve||{};
  const main=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4});
  main.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
  const target=(k,type=T.HalfFloatType)=>new T.WebGLRenderTarget(Math.max(1,w/k|0),Math.max(1,h/k|0),{type,depthBuffer:false});
  const occ=target(2,T.UnsignedByteType), a=target(4), b=target(4), c=target(10), d=target(10);
  const common={picture:u(main.texture), zMap:u(main.depthTexture),px:u(new T.Vector2(1/w,1/h)),
    clipZ:u(new T.Vector2()),lens:u(new T.Vector2()),road};
  const shade=opt.contact??.8, glow=(curve.glow??1)*L.bloom.strength/.25;
  const pick=pass({...common,threshold:u(Math.max(.01,(curve.threshold??1)*L.bloom.threshold)),
    source:u(new T.Vector3(...(curve.source??[1,1,1])))},bright);
  const soft=pass({t:u(null),dir:u(new T.Vector2())},blur);
  const contact=pass(common,occlusion);
  const finish=pass({...common,ao:u(occ.texture),smallGlow:u(a.texture),largeGlow:u(c.texture),
    exposure:u(1),glow:u(glow),shade:u(shade),contrast:u(curve.contrast??1),
    saturation:u(1.06*(curve.saturation??1)),vignette:u(curve.vignette??1)},last);
  const plane=new T.BufferGeometry();
  plane.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  plane.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
  const quad=new T.Mesh(plane,finish),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  quad.frustumCulled=false;
  function draw(material,out){
    quad.material=material;
    r.setRenderTarget(out);
    r.render(quad,eye);
  }
  function filter(from,to,x,y){
    soft.uniforms.t.value=from.texture;
    soft.uniforms.dir.value.set(x/to.width,y/to.height);
    draw(soft,to);
  }
  return {
    render(){
      const {cam}=stage;
      common.clipZ.value.set(cam.near,cam.near/cam.far);
      common.lens.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5]);
      finish.uniforms.exposure.value=r.toneMappingExposure*(curve.exposure??1);
      r.setRenderTarget(main);
      r.render(stage.scene,cam);
      if(shade)draw(contact,occ);
      if(glow){
        draw(pick,a);
        filter(a,b,1,0); filter(b,a,0,1);
        filter(a,c,1,0); filter(c,d,0,1);
        filter(d,c,1,0);
      }
      draw(finish,null);
    },
    dispose(){
      for(const x of [main,occ,a,b,c,d,pick,soft,contact,finish,plane])x.dispose();
    }
  };
}
