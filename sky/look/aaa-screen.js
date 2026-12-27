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
// Quarter-size bloom. Select before the four-tap reduction so a thin
// discharge can radiate even when its neighbours are nearly black.
// Alpha tracks the footprint of the light, independent of bloom controls.
const hot = `
float peak(vec3 c){return max(c.r,max(c.g,c.b));}
float pane(vec4 s){return smoothstep(.02,.94,-s.a);}
`;
const bright = hot + `
uniform sampler2D picture;
uniform vec2 px;
uniform float threshold;
uniform vec3 source;
void main(){
  vec4 sum=vec4(0.);
  for(int i=0;i<4;i++){
    vec2 o=(vec2(i%2,i/2)*2.-1.)*px;
    vec4 tap=texture2D(picture,v+o);
    if(!(dot(tap.rgb,vec3(1.))<1e6))continue;
    float l=peak(tap.rgb), lamp=pane(tap);
    vec3 hue=tap.rgb/max(.001,l);
    hue=mix(hue*source,vec3(1.,.51,.086),lamp);
    float gate=smoothstep(.98,1.7,l/mix(threshold,1.,lamp));
    sum+=vec4(hue*min(4.,l)*gate,smoothstep(.70,1.31,l));
  }
  gl_FragColor=sum*.25;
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
uniform float aces;
uniform vec2 balance;
uniform float shade, road, exposure, saturation, contrast, glow, vignette;
vec3 film(vec3 c){
  c=max(c,vec3(0.)); c*=(c+.007)/(c+.062);
  float p=max(.00001,max(c.r,max(c.g,c.b)));
  float h=max(p-.55,0.),roll=.55+.45*h/(h+.57);
  return mix(c*min(1.,roll/p),vec3(roll),.10*h/(h+3.));
}
void main(){
  vec4 pixel=texture2D(picture,v);
  if(!(dot(pixel.rgb,vec3(1.))<1e6))pixel=texture2D(picture,v+px*vec2(0.,2.));
  if(!(dot(pixel.rgb,vec3(1.))<1e6))pixel=vec4(0.);
  vec3 c=pixel.rgb;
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
  // Only direct radiance can drive a core. Blurred colour never feeds
  // back into the selector. Wide bright fields keep their local colour.
  float p=peak(pixel.rgb)*exposure;
  float lamp=pane(pixel);
  float small=1.-smoothstep(.34,.79,b.a);
  float mask=mix(.53,1.,smoothstep(road+3.,road+8.,d));
  vec3 halo=a.rgb*.144+b.rgb*.16;
  halo+=small*(a.rgb*.095+b.rgb*.075);
  halo+=lamp*a.rgb*.025;
  vec3 radiance=max(c+glow*mask*halo,vec3(0.));
  vec3 pigment=film(radiance*exposure);
  // Anchor the midtones to the kit. Keep pigment on the coloured
  // shoulders of bright, concentrated light sources.
  #ifdef TONE_MAPPING
    vec3 base=toneMapping(radiance*exposure/max(toneMappingExposure,.0001));
    c=mix(base,pigment,.13+.37*small*smoothstep(.72,1.6,p));
  #else
    c=pigment;
  #endif
  const vec3 lum=vec3(.2126,.7152,.0722);
  float l=dot(c,lum);
  c=max(vec3(0.),(c-.18)*contrast+.18);
  float spread=smoothstep(.98,1.53,glow);
  float dark=1.-smoothstep(.07,.38,l);
  c*=1.047+(.145+.05*spread)*dark*aces;
  vec2 q=v-vec2(.5,.46);
  c*=1.+vignette*(.048-dot(q,q)*.49);

  // The film shoulder preserves pigment. Compact lights roll further
  // towards white as their uncompressed radiance rises.
  float emit=smoothstep(.12,.85,pixel.a);
  // Additive ribbons carry extra coverage in alpha. Preserve their narrow
  // shoulder even when MSAA has averaged the central stroke with the sky.
  float wire=smoothstep(1.04,1.58,pixel.a)*(1.-smoothstep(.32,.68,a.a));
  float core=small*emit*smoothstep(mix(1.14,.91,wire),mix(2.4,1.61,wire),p);
  float warm=smoothstep(.04,.55,pixel.r-pixel.b);
  vec3 white=mix(vec3(.96,.994,1.),vec3(1.,.985,.91),warm);
  c=mix(c,white,core*(.935+.065*smoothstep(2.4,6.,p)));

  if(lamp>0. && p>.75){
    // Use neighbouring coverage to find the frame, including on a single
    // merged GLB with many windows and no per-pane UVs.
    vec2 stepUV=px*clamp(3.2/(px.y*900.),2.,5.);
    float inside=0.;
    for(int i=0;i<4;i++){
      vec2 uv=v+(vec2(i%2,i/2)*2.-1.)*stepUV;
      inside+=pane(texture2D(picture,uv))*.25;
    }
    float heat=smoothstep(.75,3.8,p);
    float centre=smoothstep(.28,1.,inside);
    vec3 rim=vec3(1.,.40+.16*heat,.052+.08*heat);
    vec3 cream=vec3(1.,.72+.21*heat,.23+.43*heat);
    vec3 gold=mix(rim,cream,centre);
    gold=mix(gold,vec3(1.,.99,.91),smoothstep(5.,12.,p)*centre);
    c=mix(c,gold,lamp*smoothstep(.75,1.9,p));
  }
  vec3 rgb=linearToOutputTexel(vec4(c,1.)).rgb;
  // Work in display space so that reducing chroma preserves luma.
  // .46 is reserved by the opaque canal shader, including in close views.
  float distant=smoothstep(road+2.,road+14.,d);
  float reflection=1.-smoothstep(.005,.04,abs(pixel.a-.46));
  float accent=max(lamp,small*emit*smoothstep(.62,1.42,p));
  float quiet=max(distant,reflection);
  float calm=mix(.042,.101,aces)+spread*.103;
  float colour=mix((1.-calm*(.33+.67*quiet))*balance.x*saturation,1.,accent);
  rgb=mix(vec3(dot(rgb,lum)),rgb,colour);
  gl_FragColor=vec4(rgb*mix(balance.y,1.,accent),1.);
}`;

// One measurement at load. Sample actual pixels (no filtering across edges)
// and lock the result for the whole clip. Never adapt to a passing flash.
function measure(canvas){
  const w=384,h=216,ctx=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(canvas,0,0,w,h);
  const bytes=ctx.getImageData(0,0,w,h).data;
  let sat=0,slope=0,luma=0,value=0;
  for(let i=0;i<bytes.length;i+=4){
    const r=bytes[i],g=bytes[i+1],b=bytes[i+2];
    const y=.2126*r+.7152*g+.0722*b, v=Math.max(r,g,b);
    if(!v)continue;
    const s=(v-Math.min(r,g,b))/v;
    sat+=s;
    // Local derivative of HSV saturation under a luma-preserving mix.
    slope+=s*y/v;
    luma+=y;
    value+=v;
  }
  return {sat,slope,luma,value};
}
function match(ref,shot,gain){
  const clamp=T.MathUtils.clamp;
  // Allow the artist's controls some room on both sides of the target.
  // Leave a margin for subsampling and JPEG colour conversion.
  const goal=clamp(shot.sat,.978*ref.sat,.982*ref.sat);
  const chroma=clamp(1+(goal-shot.sat)/Math.max(1,shot.slope),.82,1.16);
  const peak=shot.luma+chroma*(shot.value-shot.luma);
  const brightness=.65*ref.luma/Math.max(1,shot.luma)+.35*ref.value/Math.max(1,peak);
  gain.set(chroma,clamp(1+.85*(brightness-1),.9,1.12));
}

export function screenHDR(stage, opt, road, activate) {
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
  const finish=pass({...common,aces:u(+(L.tone==="aces")),ao:u(occ.texture),smallGlow:u(a.texture),largeGlow:u(c.texture),
    exposure:u(1),glow:u(glow),shade:u(shade),contrast:u(curve.contrast??1),
    balance:u(new T.Vector2(1,1)),saturation:u(curve.saturation??1),vignette:u(curve.vignette??1)},last);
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
      let ref;
      if(activate){
        stage.comp.render();
        ref=measure(canvas);
        activate();
        activate=null;
      }
      common.clipZ.value.set(cam.near,cam.near/cam.far);
      common.lens.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5]);
      finish.uniforms.exposure.value=r.toneMappingExposure*(curve.exposure??1);
      r.setRenderTarget(main);
      r.render(stage.scene,cam);
      if(shade)draw(contact,occ);
      // The occupancy mask is also used when glow is disabled.
      draw(pick,a);
      filter(a,b,1,0); filter(b,a,0,1);
      filter(a,c,1,0); filter(c,d,0,1);
      filter(d,c,1,0);
      draw(finish,null);
      if(ref){
        match(ref,measure(canvas),finish.uniforms.balance.value);
        draw(finish,null);
      }
    },
    dispose(){
      for(const x of [main,occ,a,b,c,d,pick,soft,contact,finish,plane])x.dispose();
    }
  };
}

export {screenHDR as screen};
