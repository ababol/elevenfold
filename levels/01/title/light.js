// Only openTitle uses these materials. Keep the level's textures and render targets.
import * as T from 'three';
import {PHONE} from '../view/mat.js';
import {EDGES, FINER} from '../view/screen.js';

export function moonlight(s, mat, amount) {
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    ${mat.name==='face'?`
    // Preserve the painted eyes. A skin highlight is broad and nonmetallic.
    roughnessFactor=.64;
    metalnessFactor=0.;
    float silk=0.;`:`
    vec3 dye=diffuseColor.rgb;
    float hide=step(dye.b,dye.r*.53)*step(dye.g,dye.r*.78);
    float trim=max(metalnessFactor,hide*step(.4,dye.r)*step(.39,dye.g)*.62);
    float silk=(1.-hide)*(1.-trim);
    metalnessFactor=trim;
    roughnessFactor=mix(mix(roughnessFactor,.56,hide),.32,trim);`}`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTone, uRim, uSunLum, uFill, uSoft; uniform vec3 uKey, uRimC;').replace('#include <opaque_fragment>', `{ vec3 W = vec3(.2126, .7152, .0722), A = max(diffuseColor.rgb, vec3(.002)) * RECIPROCAL_PI; float t = .38 * uTone * ${amount.toFixed(2)};
  // what falls on her, in two clear steps: shade, light, and a little highlight. Its colour stays that of the sun, the moon or the lamp
  vec3 D = reflectedLight.directDiffuse / A; float m = dot(D, W), x = m / uSunLum, q = uSunLum * (.70 * smoothstep(.24 - uSoft, .24 + uSoft, x) + .24 * smoothstep(.74 - uSoft, .74 + uSoft, x));
  vec3 sky3 = reflectedLight.indirectDiffuse / A, flat3 = A * (D / max(m, 1e-4) * q + mix(sky3, vec3(dot(sky3, W)), .25)); float g = dot(flat3, W); flat3 = max(vec3(0.), mix(vec3(g), flat3, 1.14)); outgoingLight = mix(outgoingLight, flat3 + totalSpecular * .3 + totalEmissiveRadiance, t);
  float sheen=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
  float cloth=smoothstep(.015,.36,dot(diffuseColor.rgb,W));
  sheen*=.08+.92*cloth;
  outgoingLight += diffuseColor.rgb * vec3(1.13,1.025,.92) * (uFill*${mat.name==='face'?'1.36':'1.92'}+.195+.11*silk*sheen)+uRimC*sheen*.095; // as the townspeople have it, so her face is never black
  ${mat.name==='face'?`
  // A warm diffuse wrap softens the cheek in a backlit pose.
  outgoingLight=outgoingLight*.86+diffuseColor.rgb*vec3(.385,.259,.175);`:''}
    outgoingLight*=vec3(.72,.76,.93);
    outgoingLight+=vec3(.085,.15,.28)*sheen*smoothstep(-.25,.72,dot(normal,uKey));
  vec3 V = normalize(vViewPosition); float edge = pow(max(0., 1. - abs(dot(normal, V))), 2.6) * smoothstep(-.15, .5, dot(normal, uKey)); outgoingLight += (vec3(${mat.name === 'face' ? '0.' : '.10'}) + diffuseColor.rgb) * uRimC * smoothstep(.02, .94, edge) * cloth * uRim * ${(.5 * amount).toFixed(3)};
  outgoingLight = max(outgoingLight, 0.);
  float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight *= min(1., (most < 1.1 ? most : 1.1 + .35 * (1. - exp(-(most - 1.1) / .35))) / max(most, 1e-3)); /* never so bright that the glow of the level washes out her eyes */ }
  // Finish here so the garden wrapper cannot put the weave back on top.
  ${mat.customProgramCacheKey().includes('-garden')?`
  ${mat.name==='face'?'':`
  ${mat.name==='hair'?`
  outgoingLight*=vec3(.82,.89,.99);
  outgoingLight+=vec3(.059,.104,.18)*exp(-9.*pow(abs(normal.y-.47),2.));`:''}
  float cool=smoothstep(-.4,.95,-normal.x+.48*normal.y);
  float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
  outgoingLight+=diffuseColor.rgb*vec3(.21,.225,.245);
  float dyeLight=smoothstep(.018,.39,dot(diffuseColor.rgb,vec3(.25,.65,.1)));
  outgoingLight+=vec3(.13,.25,.49)*cool*(.08+grazing)*(.04+.96*dyeLight);`}
  float edgeLight=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
  outgoingLight+=edgeLight*smoothstep(.15,.83,normal.x+.34*normal.y)*vec3(.58,.26,.061);
  `:''}
  ${T.ShaderChunk.opaque_fragment}
  float seam=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
  if(!(seam<2.5&&seam>=0.))gl_FragColor.rgb=diffuseColor.rgb*.5;`);
}

// A single night exposure. The RGBE exponent lives in alpha.
export async function nightProbe(sky) {
  const blob = await (await fetch(new URL('../tex/night.png', import.meta.url))).blob();
  const image = await createImageBitmap(blob, {premultiplyAlpha:'none', colorSpaceConversion:'none'});
  const map = new T.Texture(image);
  map.flipY = map.generateMipmaps = false;
  map.minFilter = map.magFilter = T.NearestFilter;
  map.wrapS = T.RepeatWrapping;
  map.needsUpdate = true;
  return new T.ShaderMaterial({
    side:sky.side, depthWrite:false, vertexShader:sky.vertexShader,
    uniforms:{...sky.uniforms, nightMap:{value:map}},
    fragmentShader:`varying vec3 d;
    uniform vec3 sunD, ground, low, mid;
    uniform sampler2D nightMap;
    vec3 hdr(sampler2D image, vec3 ray, float elevation){
      // Rotate the photograph's bright lobe onto the visible disc in both axes.
      vec3 right=normalize(cross(sunD,vec3(0,1,0)));
      float x=dot(ray,sunD), y=dot(ray,cross(right,sunD)), z=dot(ray,right);
      vec2 uv=vec2(.6+atan(z,x*cos(elevation)-y*sin(elevation))*.159155,
        .5-asin(clamp(x*sin(elevation)+y*cos(elevation),-1.,1.))*.31831);
      vec4 e=texture2D(image,uv);
      return e.rgb*(255./256.)*exp2(e.a*255.-128.);
    }
    void main(){
      vec3 q=normalize(d);
      vec3 photo=hdr(nightMap,q,.1)*vec3(.38,.75,1.55);
      vec3 tint=mix(ground,mix(low,mid,smoothstep(.0,.45,q.y)),smoothstep(-.25,.04,q.y));
      gl_FragColor=vec4(photo*(.65+.55*sqrt(tint))+tint*.15,1.);return;
    }`
  });
}

// Substitute the three materials in place, using the existing draws and buffers.
export function grade(screen) {
  const {bright, ao, last} = screen;
  function pass(m, fragmentShader) {
    return new T.ShaderMaterial({depthTest:false, depthWrite:false, uniforms:m.uniforms,
      vertexShader:m.vertexShader, fragmentShader});
  }
  screen.bright = pass(bright, bright.fragmentShader.replace('.98,1.7', '.60,1.27'));
  screen.ao = pass(ao, `varying vec2 v;uniform sampler2D depth;uniform vec2 px,cam;uniform float near,far;
      float lin(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      // Snap both the depth lookup and its view ray to the same full-size texel.
      vec3 at(vec2 p){ivec2 cell=clamp(ivec2(p/px),ivec2(0),textureSize(depth,0)-1);
        p=(vec2(cell)+.5)*px;float d=lin(texelFetch(depth,cell,0).r);return vec3((p*2.-1.)*cam*d,-d);}
      void main(){vec2 centre=(floor(v/px+.25)+.5)*px;vec3 c=at(centre);if(-c.z>140.){gl_FragColor=vec4(1.,0.,0.,1.);return;}vec3 dx=at(centre+vec2(px.x,0.))-c,dx2=c-at(centre-vec2(px.x,0.)),dy=at(centre+vec2(0.,px.y))-c,dy2=c-at(centre-vec2(0.,px.y));vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
        float R=.64-c.z*.009,rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,sum=0.;for(int i=0;i<${PHONE?6:8};i++){float k=(float(i)+.5)/${PHONE?6:8}.,a=rot+float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*(.09+k*k)*R/(-c.z)/cam*.5;vec3 q=at(centre+o)-c;float l=length(q);sum+=max(0.,dot(q,n)/(l+.0001)-.085)*(1.-smoothstep(R*.14,R*1.65,l));}
        gl_FragColor=vec4(vec3(clamp(1.-sum*${PHONE?'.43':'.36'},0.,1.)),1.);}`);
  screen.last = pass(last, `varying vec2 v;uniform sampler2D t,depth,b1,b2,ao;
      uniform vec2 px,apx; uniform float near,far,white,sat,exposure,shade,edges,finer;uniform vec3 tint;
      float lin(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      ${EDGES}
      ${FINER}
      vec3 film(vec3 c){
        // Compress peak luminance as a unit so the shoulder preserves flower colours.
        c=max(c,vec3(0.)); c*= (c+.007)/(c+.062);
        float p=max(.00001,max(c.r,max(c.g,c.b)));
        float h=max(p-.55,0.), roll=.55+.45*h/(h+.57);
        return mix(c*min(1.,roll/p),vec3(roll),.10*h/(h+3.));
      }
      void main(){vec3 c=texture2D(t,v).rgb;if(finer>0.)c=larger(px,v);if(edges>0.)c=smoother(c,v);if(!(dot(c,vec3(1.))<1e6))c=texture2D(t,v+px*vec2(0.,2.)).rgb; // a pixel without a number (NaN) would be a black dot with a glow around it
        ${PHONE?'':`vec3 crossMean=.25*(texture2D(t,v+vec2(px.x,0)).rgb+texture2D(t,v-vec2(px.x,0)).rgb+texture2D(t,v+vec2(0,px.y)).rgb+texture2D(t,v-vec2(0,px.y)).rgb);
        c+=clamp((c-crossMean)*.23,-c*.18,c*.22);`}
        float sceneZ=texture2D(depth,v).r;float d=lin(sceneZ);
        if(shade>0.){float s=0.,w=0.;for(int i=0;i<${PHONE?2:4};i++){vec2 o=${PHONE?'vec2(0.,float(i)-.5)*apx':'(vec2(i%2,i/2)-.5)*apx*1.32'};float e=lin(texture2D(depth,v+o).r),k=1./(1.+abs(e-d)*8.);s+=texture2D(ao,v+o).r*k;w+=k;}s/=w;c*=mix(vec3(1.),mix(vec3(.055,.078,.15),vec3(1.),s),shade);}
        float bloom=.65;
        c+=bloom*(texture2D(b1,v).rgb*${PHONE?'.055':'.144'}+texture2D(b2,v).rgb*${PHONE?'.19':'.16'});c*=tint*exposure;c=film(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);
        c*=.93+.16*smoothstep(.04,.44,l);
        vec2 q=v-vec2(.5,.46);c*=1.048-dot(q,q)*.49;c=mix(c,vec3(1.,.97,.88),white);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        gl_FragColor=vec4(c,1.);}`);
  screen.fresh = true;
  return () => {
    for (const m of [screen.bright, screen.ao, screen.last]) m.dispose();
    Object.assign(screen, {bright, ao, last, fresh:true});
  };
}

// The land is borrowed. Give each solid and leaf material one night variant
// shared by its meshes, leaving all level programs and their cache keys intact.
export function garden(land, group, uHouse) {
  const versions = new Map(), borrowed = [];
  function visit(o) {
    const m = o.material;
    if (!m?.uniforms2?.uArea || !m.isMeshStandardMaterial) return;
    if (!versions.has(m)) {
      const copy = m.clone(), solid = !!m.uniforms2.uHot;
      copy.customProgramCacheKey = () => 'moon-' + m.customProgramCacheKey();
      copy.onBeforeCompile = (s, r) => {
        m.onBeforeCompile(s, r);
        s.uniforms.uHouse = uHouse;
        s.fragmentShader = 'uniform float uHouse;\n' + (solid
          ? s.fragmentShader.replace('if(ki==14){', masonry + 'if(ki==14){')
          : s.fragmentShader
            .replace('float thin=.10+.5*back;', 'float thin=(.18+.75*back)*(.4+.6*abs(dot(normal,sv)));')
            .replace('outgoingLight+=diffuseColor.rgb*vec3(1.0,1.02,.5)*uSunCol*thin*.30;', foliage));
      };
      versions.set(m, copy);
    }
    borrowed.push([o, m]);
    o.material = versions.get(m);
  }
  for (const root of land) root.traverse(visit);
  group.traverse(visit);
  return () => {
    for (const [o, m] of borrowed) o.material = m;
    for (const m of versions.values()) m.dispose();
  };
}

const masonry = `
      if(uHouse>0.){
        float bounce=(1.-uNight*.71)*(.55+.45*(1.-abs(vUp)));
        if(ki==5)outgoingLight+=diffuseColor.rgb*vec3(.66,.44,.17)*bounce;
        // Sky glints on the ridges of the tiled roofs and brass trim.
        if(ki==1||ki==17)outgoingLight+=diffuseColor.rgb*uSunCol*.33*max(vUp,.0);
        if(ki==6)outgoingLight+=diffuseColor.rgb*vec3(.27,.44,.26)*bounce;
        if(ki==3||ki==4||ki==9)outgoingLight+=diffuseColor.rgb*vec3(.44,.357,.22)*bounce;
        float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
        {
          float silver=smoothstep(-.2,.88,normal.y-.58*normal.x);
          outgoingLight+=vec3(.033,.098,.205)*silver*(.12+.78*grazing)*(.12+diffuseColor.g);
          if(vWP.y<1.6 && vWP.z>-6.){
            outgoingLight*=mix(vec3(1.),vec3(.5,.71,.83),smoothstep(.16,.59,outgoingLight.g));
          }
          if(ki==2||ki==1){
            // A band of sky reflected across the hammered fire bowl.
            float skyBand=normal.x+.54-.35*normal.y;
            outgoingLight+=vec3(.16,.27,.39)*(.12+exp(-51.*skyBand*skyBand)*.85+.68*grazing);
            outgoingLight+=vec3(.39,.17,.047)*pow(max(0.,normal.x),5.);
          }
          vec2 lamp=vWP.xz-vec2(uHouse,-6.);
          outgoingLight+=vec3(.54,.18,.04)*exp2(-.086*dot(lamp,lamp)-.26*vWP.y*vWP.y)
            *(.12+diffuseColor.g)*(.12+max(0.,-normal.x));
          if(vWP.z>1. && vWP.y<1.3){
            float pool=1.-smoothstep(.6,2.,abs(lamp.x+3.68));
            outgoingLight+=pool*vec3(.17,.089,.092)*(.28+max(0.,vUp));
          }
        }
        if(ki==15){
          outgoingLight-=totalSpecular*.88;
          float soft=smoothstep(.33,1.16,outgoingLight.g);
          outgoingLight*=mix(vec3(1.),vec3(.48,.61,.54),soft);
        }
        if(vWP.z>3.){
          float soak=1.-smoothstep(-.72,-.5,vWP.y);
          outgoingLight*=mix(vec3(1.),vec3(.37,.45,.47),soak);
          // Low tufts on the wet stones sit in the bank's shadow.
          if(ki==15)outgoingLight*=mix(vec3(.48,.62,.56),vec3(1.),soak);
          outgoingLight+=soak*diffuseColor.rgb*vec3(.16,.29,.26);
          if(ki==15)outgoingLight+=soak*diffuseColor.rgb*vec3(.20,.25,.16);
          outgoingLight=mix(outgoingLight,vec3(.30,.39,.5),.64*arW(vWP.x));
        }
        if(diffuseColor.g>diffuseColor.b*1.7 && diffuseColor.g>.75*diffuseColor.r){
          outgoingLight*=mix(vec3(1.),vec3(.46,.56,.52),smoothstep(.36,.96,outgoingLight.g));
        }
        if(ki==15)outgoingLight/=1.+.83*outgoingLight.g;
        outgoingLight*=mix(.94,1.,smoothstep(.36,1.,gLight));
      }
`;

const foliage = `
      if(uHouse>0.){
        outgoingLight-=.84*totalSpecular;
        outgoingLight+=diffuseColor.rgb*vec3(.95,1.08,.38)*uSunCol*thin*.56;
        // Lift sunlit upper clusters while keeping the understory cool.
        float leafUp=dot(normal,viewMatrix[1].xyz);
        float crown=smoothstep(-.4,.87,leafUp);
        vec3 scatter=diffuseColor.rgb*uSunCol;
        outgoingLight*=mix(vec3(.60,.71,.88),vec3(1.12,1.13,1.035),crown);
        {
          outgoingLight*=.73;
          float silver=smoothstep(.27,.96,leafUp-.38*normal.x);
          outgoingLight+=vec3(.043,.115,.26)*silver*silver*crown*(.16+1.-abs(normal.z))*(.2+diffuseColor.g);
          if(vWP.y<1.5 && vWP.z>-6.){
            // Low foreground tufts have shaded roots and translucent tips.
            float tip=vWP.z>1.?smoothstep(.18,.37,vWP.y):smoothstep(.49,.81,vWP.y);
            outgoingLight*=mix(vec3(.12,.36,.33),vec3(.47,.67,.77),tip);
          }
          vec2 spill=vWP.xz-vec2(uHouse,-6.);
          float low=1.-smoothstep(1.18,1.65,vWP.y);
          float garden=low*(1.-smoothstep(3.,4.7,abs(spill.x)))*smoothstep(-2.,.4,spill.y);
          float wash=exp2(-.115*dot(spill,spill)-.4*vWP.y*vWP.y);
          vec3 amber=vec3(.245,.105,.032)*wash*(.23+crown)*(.09+diffuseColor.g*1.45);
          float green=smoothstep(-.01,.047,diffuseColor.g-diffuseColor.b);
          vec3 pigment=mix(vec3(.127,.045,.138),vec3(.004,.064,.021),green);
          outgoingLight+=mix(amber,pigment*(.28+crown)*(.24+wash)+amber*.16,garden);
          float bank=smoothstep(1.2,2.,vWP.z)*(1.-smoothstep(1.,2.,abs(spill.x+3.73)));
          outgoingLight+=bank*low*vec3(.18,.16,.022)*smoothstep(.0,.38,vWP.y);
        }
        outgoingLight+=scatter*crown*crown*vec3(.29,.215,.08);
        outgoingLight*=1.-.24*smoothstep(.4,1.2,outgoingLight.g);
      }`;
