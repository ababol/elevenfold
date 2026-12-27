// The surfaces of the garden: one material for everything solid, one for leaves, one for clear glass. Which grain, roughness and shine a point gets
// comes from its kind (stone, wood, brass ...), so whole buildings are drawn in three goes.
import * as T from 'three';
import * as LANDS from './areas.js';
import {lean} from './lean.js';
const {AREA_GLSL} = LANDS;
// SURFACES in a level's areas.js: materials only it has. kinds: more rows for KINDS below. glsl: functions. still: {colour, shine} for things that stand still, drawn: {glsl, shine, uniforms(figure)} for the drawn look (view/flat.js); ki is the number of the kind. bare: kinds without a line round them
export const SURFACES = {kinds: [], glsl: '', still: {}, drawn: {}, bare: [], ...LANDS.SURFACES};
const C = h => new T.Color(h);
// A lamp that is off, or too far away to reach a point, costs nothing there. Without this every point of the picture works out all four lamps, also at noon.
{ const k = 'lights_fragment_begin', s = T.ShaderChunk[k], at = s.indexOf('RE_Direct(', s.indexOf('getPointLightInfo(')); if (at > 0) T.ShaderChunk[k] = s.slice(0, at) + 'if ( directLight.visible ) ' + s.slice(at); }
// A phone or a tablet (Arnaud, 2026-12-26: the same on both; controls/controls.js knows which), see LIGHT in view.js. Its shadows are looked up 4 times for each point, not 16 (a quarter of all the drawing time, leaves twice): on its small picture the edge looks the same.
export const PHONE = window.controls ? !!window.controls.glass : matchMedia('(pointer: coarse)').matches;
if (PHONE) { const k = 'shadowmap_pars_fragment', s = T.ShaderChunk[k], a = s.indexOf('shadow = (', s.indexOf('defined( SHADOWMAP_TYPE_PCF_SOFT )')), b = s.indexOf('( 1.0 / 9.0 );', a); if (a > 0 && b > 0) T.ShaderChunk[k] = s.slice(0, a) + 'shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ), f.x ), mix( texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), f.x ), f.y );' + s.slice(b + 14); }
if (PHONE) lean();
// Estimate penumbra width from the distance to the blocker. Keep the four
// bilinear taps at contacts and spread the pattern across distant shadows.
if (!PHONE) {
  const name='shadowmap_pars_fragment', src=T.ShaderChunk[name];
  const a=src.indexOf('shadow = (',src.indexOf('defined( SHADOWMAP_TYPE_PCF_SOFT )'));
  const b=src.indexOf('( 1.0 / 9.0 );',a);
  if(a>0 && b>a) T.ShaderChunk[name]=src.slice(0,a)+`
    float dz=shadowCoord.z-unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy));
    float penumbra=smoothstep(.0007,.048,dz);
    vec2 spread=texelSize*(.7+penumbra*2.7);
    shadow=mix(mix(texture2DCompare(shadowMap,uv,shadowCoord.z),
                   texture2DCompare(shadowMap,uv+vec2(dx,0),shadowCoord.z),f.x),
               mix(texture2DCompare(shadowMap,uv+vec2(0,dy),shadowCoord.z),
                   texture2DCompare(shadowMap,uv+texelSize,shadowCoord.z),f.x),f.y)*.48;
    vec2 off=spread*vec2(.85,.35);
    shadow+=.13*(texture2DCompare(shadowMap,shadowCoord.xy+off,shadowCoord.z)
                +texture2DCompare(shadowMap,shadowCoord.xy-off,shadowCoord.z)
                +texture2DCompare(shadowMap,shadowCoord.xy+vec2(off.y,-off.x),shadowCoord.z)
                +texture2DCompare(shadowMap,shadowCoord.xy+vec2(-off.y,off.x),shadowCoord.z));
  `+src.slice(b+14);
}
export const poolsGLSL=`
uniform vec4 uPools,uLocal;
uniform float uClearing;
// The two vine-covered spans stand just beyond the pond.
float pergola(vec3 p){
  return uClearing*smoothstep(125.,129.,p.x)*smoothstep(-3.,-1.6,p.z);
}
float violet(vec3 p){
  vec3 d=(p-vec3(uLocal.y,1.8,-1.))*vec3(.29,.38,.31);
  return exp2(-dot(d,d));
}
uniform float uEmber;
float warmSpill(vec3 p){
  vec4 d=p.x-uPools;
  vec2 nearest=min(d.xy*d.xy,d.zw*d.zw);
  vec2 off=(p.yz-vec2(1.35,-1.))*vec2(.91,.67);
  return exp2(-.33*(min(nearest.x,nearest.y)+dot(off,off)));
}`;
export const shared = {nextSky:{value:null},skyMix:{value:0},uClearing:{value:0},uGarden:{value:0},uLocal:{value:new T.Vector4()},uCrownFill:{value:0},uGrove:{value:0},uRoots:{value:new T.Vector4(1e4,0,1e4,0)},uSpring:{value:0},uDay:{value:0},uHouse:{value:0}, uFrost:{value:0}, uPools:{value:new T.Vector4(1e4,1e4,1e4,1e4)}, uEmber:{value:0},uNight: {value: 0}, uTime: {value: 0}, uWind: {value: 1}, uPlayer: {value: new T.Vector3()}, uDetail: {value: null}, uMoss: {value: C('#5d7a2c')}, uSunDir: {value: new T.Vector3(0, 1, 0)}, uSunCol: {value: C('#fff')}, uCam: {value: 0}, uTownL: {value: -28}, uTownR: {value: 28}, uStage: {value: 0}, uFrom: {value: 0}, uSpread: {value: 1e4}, uRim: {value: C('#bfe6ff')}, uGlobe: {value: new T.Vector4(0, 1, 0, 0)}, uFall: {value: 0}, uStorm: {value: 0}};
// kind: [layer of tex/detail.png, tiles per metre, metal, roughness, relief, moss, glow by day, glow at night]
export const KINDS = [
  ['enamel', 0, 0.55, 0.0, 0.40, 0.7, 0.25, 0, 0], ['brass', 1, 0.8, 0.94, 0.235, 0.6, 0.0, 0, 0], ['iron', 1, 0.6, 0.55, 0.46, 0.7, 0.2, 0, 0], ['stone', 2, 0.55, 0.0, 0.7, 1.0, 0.75, 0, 0], ['plaster', 3, 0.4, 0.0, 0.92, 0.9, 0.2, 0, 0],
  ['wood', 4, 0.7, 0.0, 0.66, 0.9, 0.3, 0, 0], ['tile', 5, 0.7, 0.0, 0.21, 0.8, 0.8, 0, 0], ['bark', 6, 0.42, 0.0, 0.95, 1.3, 0.7, 0, 0], ['rock', 7, 0.3, 0.0, 0.90, 1.3, 1.0, 0, 0], ['cloth', 8, 0.9, 0.0, 0.93, 0.8, 0.0, 0, 0],
  ['pane', 0, 0.3, 0.0, 0.07, 0.12, 0.0, 0, 0.75], ['lamp', 0, 0.5, 0.0, 0.3, 0.1, 0.0, 0.55, 3.2], ['window', 0, 0.3, 0.0, 0.08, 0.12, 0.0, 0.06, 1.9], ['ember', 0, 0.5, 0.0, 0.5, 0.3, 0.0, 2.2, 2.6], ['warn', 0, 0.55, 0.0, 0.36, 0.6, 0.0, 0, 0],
  ['leafy', 10, 0.8, 0.0, 0.72, 0.3, 0.0, 0, 0], ['soil', 9, 0.5, 0.0, 0.96, 1.3, 0.2, 0, 0], ['gold', 1, 0.7, 1.0, 0.22, 0.35, 0.0, 0, 0], ['cool', 0, 0.5, 0.0, 0.4, 0.2, 0.0, 1.8, 2.2], ['shell', 0, 0.8, 0.12, 0.24, 0.5, 0.1, 0, 0], ['paving', 11, 0.4, 0.0, 0.84, 1.1, 0.35, 0, 0], ['snow', 3, 0.35, 0.0, 0.82, 0.45, 0.0, 0.05, 0.10], ['ice', 0, 0.35, 0.0, 0.07, 0.25, 0.0, 0.10, 0.22], ...SURFACES.kinds];
const N = KINDS.length, f = v => v.toFixed(3), table = `const vec4 KA[${N}]=vec4[${N}](${KINDS.map(k => `vec4(${f(k[1])},${f(k[2])},${f(k[3])},${f(k[4])})`)});const vec4 KB[${N}]=vec4[${N}](${KINDS.map(k => `vec4(${f(k[5])},${f(k[6])},${f(k[7])},${f(k[8])})`)});`;
// A building that lost some of its life: dark cracks that spread, and holes where boards, tiles and glass fell out. uHurt: 0 whole to 1 broken.
export const wreck = () => solid({tag: 'wreck', side: T.DoubleSide, patch: s => { s.fragmentShader = s.fragmentShader.replace('outgoingLight=mix(outgoingLight,vec3(2.1,.62,.12)*(.75+.25*sin(uTime*3.+vP.y*1.7)),gCrack)', 'outgoingLight=mix(outgoingLight,vec3(.02,.014,.012),min(1.,gCrack*1.3))').replace('float burnt=', 'if((ki==5||ki==6||ki==10||ki==12||ki==19||ki==0)&&cn(vP*vec3(2.1,1.5,2.1)+31.)<uHurt*.52-.12)discard;float burnt=').replace('smoothstep(.006,.022+.012*uHurt,line)', 'smoothstep(.004,.018+.016*uHurt,line)').replace('smoothstep(.02,.13,line)', 'smoothstep(.01,.075,line)').replace('jag=cn(vP*3.1)*.16', 'jag=cn(vP*3.1)*.16+(cn(vP*9.)-.5)*.13+(cn(vP*23.)-.5)*.05'); }});
export const TRI = PHONE ? `
float finishMap;
float triLod(sampler2DArray t,vec3 p){vec3 a=dFdx(p),b=dFdy(p);return .5*log2(max(max(dot(a,a),dot(b,b)),1e-12))+log2(float(textureSize(t,0).x))-.25;}
vec3 tri(sampler2DArray t,vec3 p,vec3 n,float l,out vec3 bump){float lod=triLod(t,p);vec3 w=pow(abs(n),vec3(4.));w=max(w/(w.x+w.y+w.z)-.12,0.);w/=w.x+w.y+w.z;bump=vec3(0.);vec4 s;float g=0.;finishMap=-.8; // phones: only the sides that count, most often one of three
 if(w.x>0.){s=textureLod(t,vec3(p.z,-p.y,l),lod);bump+=vec3(0.,1.-s.g*2.,s.r*2.-1.)*w.x;g+=s.b*w.x;finishMap+=s.a*w.x;}if(w.y>0.){s=textureLod(t,vec3(p.x,-p.z,l),lod);bump+=vec3(s.r*2.-1.,0.,1.-s.g*2.)*w.y;g+=s.b*w.y;finishMap+=s.a*w.y;}if(w.z>0.){s=textureLod(t,vec3(p.x,-p.y,l),lod);bump+=vec3(s.r*2.-1.,1.-s.g*2.,0.)*w.z;g+=s.b*w.z;finishMap+=s.a*w.z;}return vec3(g);}` : `
float finishMap;
vec3 tri(sampler2DArray t,vec3 p,vec3 n,float l,out vec3 bump){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec4 a=texture(t,vec3(p.z,-p.y,l)),b=texture(t,vec3(p.x,-p.z,l)),c=texture(t,vec3(p.x,-p.y,l));finishMap=dot(w,vec3(a.a,b.a,c.a))-.8;
 vec2 A=a.rg*2.-1.,B=b.rg*2.-1.,D=c.rg*2.-1.;bump=vec3(0.,-A.y,A.x)*w.x+vec3(B.x,0.,-B.y)*w.y+vec3(D.x,-D.y,0.)*w.z;return vec3(a.b*w.x+b.b*w.y+c.b*w.z);}`;
export const probes = {park:{}, sunset:{}, night:{}, sky:{}};
export function loadTextures(base = '') {
  const get = async (url) => createImageBitmap(await (await fetch(base + url)).blob(), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
  return Promise.all([...Object.keys(probes).map(async name => {
    // RGBE's exponent is data. Never let a canvas premultiply or interpolate it.
    const t = new T.Texture(await get('tex/' + name + '.png'));
    t.flipY = t.generateMipmaps = false; t.minFilter = t.magFilter = T.NearestFilter;
    t.wrapS = T.RepeatWrapping; t.needsUpdate = true; probes[name].value = t;
  }), get('tex/detail.png').then(im => { const s = im.width, n = im.height / s, c = new OffscreenCanvas(s, im.height), g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0); const t = new T.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, s, im.height).data.buffer), s, s, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = PHONE ? 1 : 4; t.needsUpdate = true; shared.uDetail.value = t; }),
    get('tex/leaf.png').then(im => { const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = PHONE ? 1 : 4; t.needsUpdate = true; leafMap.value = t; for (const m of leafMats) m.map = t, m.needsUpdate = true; })]);
}
const leafMap = {value: null}, leafMats = new Set();
// Keep the regular probe bound. Only sample its successor during a change of light.
const skyChunk = T.ShaderChunk.envmap_physical_pars_fragment.replaceAll(
  'textureCubeUV( envMap,', 'gardenSky(');
export function blendSky(s) {
  Object.assign(s.uniforms, {nextSky:shared.nextSky, skyMix:shared.skyMix});
  s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', `
    #ifdef ENVMAP_TYPE_CUBE_UV
    uniform sampler2D nextSky;
    uniform float skyMix;
    vec4 gardenSky(vec3 ray,float rough){
      vec4 c=textureCubeUV(envMap,ray,rough);
      if(skyMix>0.)c=mix(c,textureCubeUV(nextSky,ray,rough),skyMix);
      return c;
    }
    #endif
    `+skyChunk);
}
const common = (m, s) => { Object.assign(s.uniforms, shared, m.uniforms2); blendSky(s); };
// Phones (backdrop.js): a plant belongs wholly to the near picture (whole 1) or to the far land (whole 2), also where its crown reaches over the line between the two. What reaches too far in the one is pressed against its far end; what reaches out of the other, up to 10 m, lies in the thin layer between its near end and the line.
const WHOLE = v => !PHONE ? v : v.replace('#include <common>', `#include <common>
      #ifdef USE_INSTANCING
      attribute float whole;
      #endif`).replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
      if(whole>.5){float w_=gl_Position.w,p2=projectionMatrix[2][2],p3=projectionMatrix[3][2],line_=p3/(p2-1.)/.97;if(whole<1.5)gl_Position.z=min(gl_Position.z,w_*.9998);else if(w_<line_)gl_Position.z=w_*((1.-p2+p3/line_)*max(0.,1.-(line_-w_)*.1)-1.);}
      #endif`);
// Leaves and grass bend with the wind: more at the top than at the foot.
const sway = `{vec3 w0=vec3(0.);
#ifdef USE_INSTANCING
w0=instanceMatrix[3].xyz;
#else
w0=modelMatrix[3].xyz;
#endif
float hh=clamp(position.y*.12,0.,1.);float g=sin(uTime*.9+w0.x*.35+position.x*.5+w0.z*.2)+.45*sin(uTime*2.3+position.y*1.7+position.z*1.3+w0.x);transformed.xz+=vec2(.055,.03)*hh*g*uWind;transformed.y+=.012*hh*sin(uTime*3.1+position.x*3.+position.z*2.)*uWind;}`;
// fades: can dissolve (uFade). Only for things that do: a surface that may throw points away can't be skipped where something covers it.
export function solid(o = {}) {
  const {tag = '', fades = false, sways = false, detail = 1, local = false, patch, ...rest} = o, m = new T.MeshStandardMaterial({vertexColors: true, ...rest}); m.uniforms2 = {uFlash: {value: new T.Vector4(1, 1, 1, 0)}, uHot: {value: 0}, uFade: {value: 0}, uTough: {value: 0}, uEdge: {value: 0}, uHurt: {value: 0}, uArea: {value: /castle|own/.test(tag) ? 0 : 1}};
  m.onBeforeCompile = s => { common(m, s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 _kj;flat varying float vK;varying vec3 vP,vN0,vWP;varying float vUp;uniform float uTime,uWind;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vK=_kj.x;vP=position;vN0=normal;{vec3 up=normal;
      #ifdef USE_INSTANCING
      vP+=instanceMatrix[3].xyz*vec3(.37,0.,.61);up=mat3(instanceMatrix)*up;
      #endif
      vUp=normalize(mat3(modelMatrix)*up).y;}{vec4 q_=vec4(position,1.);
      #ifdef USE_INSTANCING
      q_=instanceMatrix*q_;
      #endif
      vWP=(modelMatrix*q_).xyz;}${sways ? sway : ''}`); s.vertexShader = WHOLE(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;uniform sampler2DArray uDetail;uniform float uDay,uHouse,uNight,uTime,uHot,uFade,uTough,uEdge,uHurt;uniform vec3 uSunCol,uSunDir;uniform vec4 uFlash;uniform vec3 uMoss;flat varying float vK;varying vec3 vP,vN0,vWP;varying float vUp;uniform float uArea;float gSnow=0.;${poolsGLSL}${AREA_GLSL}${table}${TRI}${SURFACES.glsl}
      vec3 gBump;vec4 gA,gB;float gLight,gMoss,gCrack=0.;
      float ch(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
      float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      int ki=int(vK+.5);gA=KA[ki];gB=KB[ki];vec3 dv=tri(uDetail,vP*gA.y*${f(detail)},normalize(vN0),gA.x,gBump);gLight=dv.x*2.;
      // Let illumination describe the blocks, with fine relief only up close.
      if(uHouse==0. && uArea>.5 && (ki<=6 || ki==19 || ki==20)){
        gLight=mix(1.,gLight,.32);
        gBump*=.38;
        finishMap*=.5;
      }if(ki==21||ki==22){gLight=mix(1.,gLight,.22);gBump*=.2;}
      ${fades ? 'if(uFade>0.){float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(n<uFade)discard;}' : ''}
      if(uEdge>0.&&ki!=13)diffuseColor.rgb*=vec3(.58,.60,.64);
      if(uHurt>0.){float zone=smoothstep(.62-uHurt*.5,.70-uHurt*.5,cn(vP*.42+7.)),jag=cn(vP*3.1)*.16,line=abs(cn(vP*vec3(1.15,.85,1.15)+jag)-.5);
        float burnt=zone*(1.-smoothstep(.02,.13,line));gCrack=zone*(1.-smoothstep(.006,.022+.012*uHurt,line));diffuseColor.rgb*=mix(vec3(1.),vec3(.20,.17,.17),burnt*.85);diffuseColor.rgb*=1.-uHurt*.22*cn(vP*.8+3.);}
      if(uTough>.5){if(ki==13)diffuseColor.rgb=vec3(.52,.13,1.);else if(ki==0||ki==14)diffuseColor.rgb*=vec3(.30,.22,.42);}
      diffuseColor.rgb*=mix(1.,gLight,.78);${SURFACES.still.colour || ''}
      ${PHONE ? 'gMoss=gB.y*smoothstep(.45,.95,vUp+(gLight-1.)*.9);if(gMoss>.01)gMoss*=smoothstep(.42,.62,textureLod(uDetail,vec3(vP.xz*.11+vP.y*.05,10.),triLod(uDetail,vP*.11)).b+.10*gB.y);' : 'gMoss=gB.y*smoothstep(.45,.95,vUp+(gLight-1.)*.9)*smoothstep(.42,.62,texture(uDetail,vec3(vP.xz*.11+vP.y*.05,10.)).b+.10*gB.y);'}diffuseColor.rgb=mix(diffuseColor.rgb,uMoss*(.55+.6*gLight)*(.35+dot(diffuseColor.rgb,vec3(.6))),gMoss*(uHouse>0.?.8:.45));
      if(uArea>.5){float aw=arW(vWP.x),af=arF(vWP.x);if(aw>.01&&ki!=11&&ki!=12&&ki!=13&&ki!=18){gSnow=aw*smoothstep(ki==2?-.21:.38,.62,vUp+(cn(vWP*1.7)-.5)*.5+(cn(vWP*6.)-.5)*.2);diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.93,1.04),aw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.90,.97)*(.75+.25*gLight),gSnow);}
       if(af>.01)diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.58,.46),af*smoothstep(-.15,-.45,vWP.y+.12*cn(vWP*2.)));}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gA.w+finishMap*.78+(1.-gLight)*.22*(gA.w>.1?1.:0.)+gMoss*.5+gSnow*.5,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gA.z*(1.-gMoss)*smoothstep(.55,.85,gLight+.1);')
      .replace('#include <normal_fragment_maps>', `{// Carry object slopes through instance rotation using surface derivatives.
      vec3 tx=dFdx(vViewPosition),ty=dFdy(vViewPosition);
      vec3 sx=cross(ty,normal),sy=cross(normal,tx);
      vec3 bv=-(dot(dFdx(vP),gBump)*sx+dot(dFdy(vP),gBump)*sy)*sign(dot(tx,sx))/max(abs(dot(tx,sx)),1e-8);normal=normalize(normal-(bv-normal*dot(bv,normal))*gB.x*${f(detail)}*1.15);}`)
      .replace('#include <emissivemap_fragment>', `float shine=mix(gB.z,gB.w,uNight);if(ki==10)shine*=smoothstep(.35,.7,fract(sin(dot(floor(vP*.55),vec3(12.9,78.2,37.7)))*4375.5));totalEmissiveRadiance+=(ki==10?vec3(1.,.62,.27)*(.35+dot(diffuseColor.rgb,vec3(.5))):ki==12?mix(diffuseColor.rgb,vec3(1.,.66,.3),.6):diffuseColor.rgb)*shine;`)
      .replace('#include <opaque_fragment>', `${SURFACES.still.shine || ''}// Warm skylight reflected from the road reaches the fronts of buildings.
      float bounce=(1.-uNight*.71)*(.55+.45*(1.-abs(vUp)));
      if(ki==5)outgoingLight+=diffuseColor.rgb*vec3(.66,.44,.17)*bounce*(1.-.49*uDay);
      // Sky glints on the ridges of the tiled roofs and brass trim.
      if(ki==1||ki==17)outgoingLight+=diffuseColor.rgb*uSunCol*.33*max(vUp,.0);
      if(ki==6)outgoingLight+=diffuseColor.rgb*vec3(.27,.44,.26)*bounce;
      if(ki==3||ki==4||ki==9)outgoingLight+=diffuseColor.rgb*vec3(.44,.357,.22)*bounce*(1.-.55*uDay);
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
      if(uHouse>0.){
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
      // Save the dry surface before the wet-bank attenuation.
      vec3 drySurface=outgoingLight;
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
      // Pale painted iron and masonry hold their local colour in shade.
      if(ki==0||ki==2||ki==3||ki==4||ki==19)
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.,1.,.89),.12*uDay);
      // Bring back the warm middle values in stone and timber. Avoid
      // tiny isolated white tufts competing with faces under the canopy.
      if(ki==15)outgoingLight/=1.+.83*outgoingLight.g;
      outgoingLight*=mix(.94,1.,smoothstep(.36,1.,gLight))*(1.-.12*uDay);

      if(uEmber>.01){
        float edgeLight=clamp(.24*vUp+grazing,0.,1.);
        outgoingLight*=mix(vec3(1.),vec3(.68,.69,.85),uEmber);
        outgoingLight+=uEmber*vec3(1.,.365,.106)*.21*edgeLight*(.14+diffuseColor.rgb);
        if(diffuseColor.b>diffuseColor.r*1.25 && ki!=15)
          outgoingLight+=vec3(.019,.087,.085)*uEmber*max(.3,vUp);
        // The high tower panes reflect blue sky, unlike the lit windows below.
        if(ki==10 && vP.y>5.5)
          outgoingLight=mix(outgoingLight,outgoingLight*vec3(.42,.64,.76)+vec3(.021,.055,.072),uEmber);
        // Keep the grazing reflection on the paving below the lamp glow.
        if((ki==20||ki==19) && vWP.y<.10 && vWP.z<-1.5){
          outgoingLight-=totalSpecular*vec3(.61,.60,.77)*uEmber;
          outgoingLight/=1.+uEmber*max(0.,outgoingLight.b-.11)*4.;
        }
      }
      if(uHouse==0. && uArea>.5 && vWP.z<2.8 && vWP.y<12.){
        float lit=uLocal.x;
        // A little more air between the road and the long garden wall.
        float farWall=smoothstep(3.,10.,-vWP.z);
        if(ki<=6||ki==19||ki==20){
          // Use the shadowed direct term again to preserve broad light
          // and shade after the coloured bounce on painted masonry.
          float key=smoothstep(.03,.58,reflectedLight.directDiffuse.g/(diffuseColor.g+.035));
          float eaves=smoothstep(1.8,4.2,vWP.y);
          vec3 beam=mix(vec3(.82,.87,.96),vec3(1.26,1.23,1.16),key);
          if(ki==6)beam*=.56;
          // The roof casts deeper shade on timber just below it.
          if(ki==5)beam*=1.-.31*smoothstep(.55,1.9,vWP.y);
          else if(ki==3||ki==4)beam+=.37*eaves*key;
          // Leaf-filtered light takes the hard edges off white stone near vines.
          float vines=arF(vWP.x)*(1.-smoothstep(3.,4.7,vWP.y));
          if(ki==3||ki==4)beam=mix(beam,vec3(1.11,1.10,1.),.53*vines);
          outgoingLight*=mix(vec3(1.),beam,uDay*(1.-farWall));
          // Cool indirect light reaches the underside of the arches.
          outgoingLight+=(1.-smoothstep(.015,.13,outgoingLight.g))*
            (vec3(.014,.019,.022)*uDay+vec3(.003,.004,.009)*lit+vec3(.039,.058,.045)*uLocal.z);
          outgoingLight=mix(outgoingLight,mix(vec3(.24,.27,.25),vec3(.083,.088,.15),lit),farWall*(.17-.045*lit-.059*vines*uDay));
          // Broad reflected sun reaches stone and painted iron without
          // multiplying the high-frequency variation of the relief.
          float sun=smoothstep(.052,.31,outgoingLight.g)*(.41+.59*key);
          outgoingLight+=(.50*uDay+.39*uClearing)*sun*vec3(.18,.15,.087)
            *(1.+.53*farWall-.46*vines);
          outgoingLight=mix(outgoingLight,vec3(.31,.30,.275),.16*uDay*farWall);
          outgoingLight+=uClearing*vec3(.245,.224,.128)*smoothstep(.345,.565,outgoingLight.g)*mix(.09,1.,eaves);
          // Green reflected light fills the narrow ironwork below the pale beams.
          float arch=pergola(vWP);
          if(ki==0||ki==1||ki==3){
            float cap=smoothstep(.15,.72,vUp);
            outgoingLight=mix(outgoingLight,vec3(.39,.335,.25)+.21*cap,
              arch*(ki==3?.33:.79));
          }
          // Diffuse bounce from the marble softens thin seams under the climbing plants.
          if(ki==3||ki==4)
            outgoingLight=mix(outgoingLight,vec3(.39,.412,.362),.27*uClearing*vines);
          outgoingLight+=(vec3(.28,.071,.6)+uClearing*vec3(.17,.089,.29))*violet(vWP)*(.13+diffuseColor.rgb);
        }
        if(ki==15 || ki==10){
          outgoingLight+=uClearing*vec3(.079,.075,.05)*smoothstep(.04,.25,outgoingLight.g);
          if(ki==15)outgoingLight*=1.+uClearing*vec3(.0,.05,-.36);
        }
        // Warm cores stay inside the frame. No bloom over the actors.
        if(ki==11||ki==12||(ki==10 && vP.y<5.5)){
          float lamp=ki==11?1.:ki==12?.64:.23;
          outgoingLight+=(lit*vec3(2.65,1.94,1.06)+uDay*vec3(.23,.13,.048))*lamp*(1.-.7*grazing);
        }
        if(lit>0.){
          float pool=1.16*warmSpill(vWP);
          // Transoms light the recess and the stones around the doorway.
          vec2 lintel=(vP.xy-vec2(0.,2.15))*vec2(1.48,1.82);
          if(ki<=5||ki==12)pool+=.36*exp2(-dot(lintel,lintel))*smoothstep(-6.,-3.,vWP.z);
          // The garden wall repeats every four metres. Light falls away
          // from the recessed windows before it reaches the next buttress.
          vec3 reveal=vec3(mod(vWP.x+2.,4.)-2.,vWP.y-2.1,vWP.z+10.);
          pool+=.095*exp2(-dot(reveal,reveal));
          outgoingLight+=vec3(1.,.54,.20)*pool*lit*(.24+diffuseColor.rgb);
        }
      }
      // The glasshouse has its own material set and receives no garden-wall light.
      ${tag==='own' ? `
      if(vWP.z<2.8 && vWP.y>-.05){
        // The tall panes admit a second, front-facing path to the sun.
        float windowLight=(uDay+uLocal.z)*arF(vWP.x+10.)*(1.-smoothstep(106.,110.,vWP.x));
        if(windowLight>0.){
          vec3 beamDir=normalize(mat3(viewMatrix)*vec3(uSunDir.x,.62,.82));
          float facing=smoothstep(.22,.91,dot(normal,beamDir));
          if(ki==15){
            float fruit=smoothstep(.02,.24,diffuseColor.r-diffuseColor.g);
            vec3 sunlit=mix(vec3(.402,.39,.118)+uClearing*vec3(.401,.40,.17),vec3(.67,.245,.008),fruit);
            outgoingLight=mix(outgoingLight,outgoingLight*vec3(.53,.61,.41)*(1.-.68*uClearing)+sunlit*smoothstep(.16+.13*uClearing,.96,facing),windowLight);
          }
          if(ki==7)outgoingLight*=1.+windowLight*(vec3(1.47,1.14,.75)*facing-.52);
          if(ki==20||ki==19){
            float sky=smoothstep(.03,.33,reflectedLight.directDiffuse.g);
            outgoingLight*=1.+windowLight*(vec3(1.19,.99,.54)*sky-.42);
          }
        }
        if(ki<=4||ki==19||ki==20){
          float beam=smoothstep(.035,.38,outgoingLight.g);
          outgoingLight+=uClearing*vec3(.153,.132,.075)*beam + uClearing*vec3(.028,.039,.036)*(1.-beam);
          outgoingLight+=uLocal.x*arF(vWP.x+10.)*vec3(.013,.023,.052)*(.36+.64*max(vUp,0.));
        }
      }` : ''}
      if(uClearing>0.){
        ${tag==='own' ? `
        if(vWP.z>4. && vWP.y<0.){
          // The raised pads sit above the water, with a translucent lip.
          vec3 pad=drySurface*vec3(1.31,1.21,1.13)+diffuseColor.rgb*vec3(.15,.11,.08);
          pad+=vec3(.24,.18,.085)*grazing*grazing;
          outgoingLight=mix(outgoingLight,pad,uClearing);
        }else if(ki==15 && vWP.y>1. && vWP.x>106.){
          outgoingLight=mix(outgoingLight,drySurface*1.22,uClearing*.82);
        }` : ''}
        if(ki==3||ki==4)outgoingLight*=1.+uClearing*vec3(.09,.016,.06);
      }
      if(ki==15 && uLocal.x>0. && vWP.z<2.8 && vWP.y>0.){
        float fruit=smoothstep(.03,.24,diffuseColor.r-diffuseColor.g);
        outgoingLight+=uLocal.x*(diffuseColor.rgb*(vec3(.115,.19,.235)+fruit*vec3(.50,.29,.12))
          +vec3(.002,.009,.019))*(.68+.54*max(vUp,0.));
      }
      if(ki==9)outgoingLight+=grazing*(.08+diffuseColor.rgb)*.34;
      if(ki==21||gSnow>.1){
        // The blue skylight reaches the cavities, the sun passes through exposed edges.
        outgoingLight+=uSunCol*(.12+grazing*.62)*max(gSnow,.45);
      }
      if(ki==14){outgoingLight=mix(outgoingLight,vec3(2.3,.12,.6)*(.75+.25*sin(uTime*24.)),uHot);}if(uEdge>0.){float ed=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);outgoingLight+=(vec3(.16,.20,.24)+uSunCol*.22)*smoothstep(.55,.95,ed)*uEdge;}if(gCrack>0.)outgoingLight=mix(outgoingLight,vec3(2.1,.62,.12)*(.75+.25*sin(uTime*3.+vP.y*1.7)),gCrack);outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
      #include <opaque_fragment>`); patch?.(s); };
  m.userData.whole = PHONE; m.customProgramCacheKey = () => 'solid' + tag + sways + detail + fades; return m;
}
export function leaves(o = {}) {
  const {tag = '', still = false, patch, ...rest} = o, m = new T.MeshStandardMaterial({vertexColors: true, map: leafMap.value, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.62, metalness: 0, envMapIntensity: 0.55, ...rest}); leafMats.add(m); m.uniforms2 = {uFlash: {value: new T.Vector4(1, 1, 1, 0)}, uFade: {value: 0}, uArea: {value: /castle|own/.test(tag) ? 0 : 1}};
  m.onBeforeCompile = s => { common(m, s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kj;varying vec3 vWP;uniform float uTime,uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + `{vec4 q_=vec4(position,1.);
      #ifdef USE_INSTANCING
      q_=instanceMatrix*q_;
      #endif
      vWP=(modelMatrix*q_).xyz;}` + (still ? '' : sway)); s.vertexShader = WHOLE(s.vertexShader);
    // One shadowed sun. Keep its visibility for the transmitted light too.
    const leafShadow=T.ShaderChunk.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );',
      `// Diffuse sky light reaches the high leaves between shadow updates.
       float fill=uCrownFill*smoothstep(1.7,3.8,vWP.y);
       leafVisibility=mix(1.,shadow,shadowIntensity*(1.-.94*fill));return leafVisibility;`);
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', 'float leafVisibility=1.;\n'+leafShadow)
      .replace('#include <common>', '#include <common>\n' + poolsGLSL + 'uniform float uCrownFill,uGrove,uDay,uHouse,uFade,uArea;varying vec3 vWP;uniform vec4 uFlash;uniform vec3 uSunDir,uSunCol;' + AREA_GLSL)
      .replace('#include <map_fragment>', T.ShaderChunk.map_fragment.replace(/texture2D\(\s*map,\s*vMapUv\s*\)/,'texture2D(map,vMapUv,-.46)'))
      .replace('#include <alphatest_fragment>', `{vec2 px=vMapUv*vec2(textureSize(map,0));float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a*=1.+lod*.28;}
      if(uFade>0.){float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(n<uFade)discard;}
      #include <alphatest_fragment>
      if(uArea>.5){float aw=arW(vWP.x),an=arN(vWP.x),l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),gr=smoothstep(-.02,.05,diffuseColor.g-max(diffuseColor.b,diffuseColor.r*.92));
       if(an>.01)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.62,.66)*l*1.15+vec3(.006,.012,.03),an*(.25+.6*gr));
       {float as_=arS(vWP.x),aa=arA(vWP.x);if(as_+aa>.01){float hv=fract(sin(dot(floor(vWP*vec3(.55,.8,.55)),vec3(12.9,78.2,37.7)))*4375.5);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.96,.50,.65),vec3(1.,.80,.855),hv)*(.35+l*1.6),as_*.85);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.72,.16,.05),vec3(1.,.56,.12),hv)*(.25+l*1.7),aa*.92);}}
       if(aw>.01)diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.42,.50),vec3(.90,.95,1.),smoothstep(.03,.42,l)),aw*.9);}`)
      .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;'))
      // sunlight that comes through the leaf from behind
      .replace('#include <opaque_fragment>', `{vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);float back=pow(clamp(dot(normalize(vViewPosition),-sv),0.,1.),3.);float thin=(.18+.75*back)*(.4+.6*abs(dot(normal,sv)));
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      ${PHONE ? 'leafVisibility=sunShade;' : ''}
      thin*=.44+.56*leafVisibility;
      #endif
      vec3 incident=outgoingLight;
      vec3 scatter=diffuseColor.rgb*uSunCol;
      float clearing=vWP.z<2.8 ? uClearing : 0.;
      ${tag==='own' ? 'clearing*=smoothstep(102.,106.,vWP.x);' : ''}
      // Only the transition between gardens needs both lighting models.
      if(clearing<1.){
      outgoingLight-=.84*totalSpecular;
      outgoingLight+=diffuseColor.rgb*vec3(.95,1.08,.38)*uSunCol*thin*.56;
      // Lift sunlit upper clusters while keeping the understory cool.
      float leafUp=dot(normal,viewMatrix[1].xyz);
      float crown=smoothstep(-.4,.87,leafUp);

      outgoingLight+=scatter*(.08+.10*crown)*uCrownFill*smoothstep(1.7,3.8,vWP.y);
      outgoingLight*=mix(vec3(.60,.71,.88),vec3(1.12,1.13,1.035),crown);
      if(uHouse>0.){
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
      outgoingLight+=scatter*crown*crown*vec3(.29,.215,.08)*(1.-.78*uDay);
      // Air and leaf sky fill subdue the yellow, backlit crowns.
      vec3 grove=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.25,.65,.1))),.12);
      outgoingLight=mix(outgoingLight,grove/(.87+grove.g*.69)+vec3(.041,.058,.031),uDay);
      // Restore green chroma in daylight without raising the canopy luminance.
      float leaf=uGrove*smoothstep(.01,.095,outgoingLight.g-outgoingLight.b)*mix(.77,1.10,uDay);
      outgoingLight*=vec3(1.-.067*leaf,1.+.025*leaf,1.-.385*leaf);
      // Ground cover and crown occlusion share the same forest boundary.
      float wood=arG(vWP.x);
      if(wood>0. && vWP.y<1.6 && vWP.z<0.){
        outgoingLight=mix(outgoingLight,outgoingLight*.78/(1.+outgoingLight.g*1.12)+vec3(.016,.039,.014),wood);
      }
      if(vWP.z>3.){
        float low=1.-smoothstep(-.71,-.47,vWP.y);
        // Thin canal pads lie flat. Keep transmission at their cut edges.
        if(vWP.z>5. && vWP.y<-.47 && arN(vWP.x)<.01){
          float rim=1.-smoothstep(.43,.88,diffuseColor.a);
          outgoingLight*=vec3(.22,.39,.45)+.19*rim;
          outgoingLight+=diffuseColor.rgb*vec3(.053,.102,.127);
        }else{
          outgoingLight*=mix(vec3(.46,.59,.56),vec3(1.25,1.4,1.13),low);
          outgoingLight+=diffuseColor.rgb*vec3(.32,.43,.22)*low;
        }
      }
      // Hold colour in the fine sun-facing sprays of foliage.
      outgoingLight*=1.-.24*smoothstep(.4,1.2,outgoingLight.g);
      // Shade collects below the pergola. Hold the high sun on the marble above.
      if(vWP.z<0. && vWP.y<5.){
        float cover=uDay*arF(vWP.x)*(1.-smoothstep(2.4,5.,vWP.y));
        outgoingLight=mix(outgoingLight,outgoingLight*.56+vec3(.016,.029,.012),cover);
      }
      if(uEmber>.01){
        float rim=smoothstep(.45,.95,1.-abs(dot(normal,normalize(vViewPosition))));
        if(vWP.z<3.){
          vec3 shade=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.28,.6,.12))),.51);
          outgoingLight=mix(outgoingLight,shade*vec3(.54,.65,.79)/(.97+shade.g)+vec3(.009,.013,.022),uEmber);
          outgoingLight+=uEmber*vec3(.21,.089,.026)*rim*rim*crown;
        }else{
          outgoingLight*=mix(vec3(1.),vec3(.62,1.08,.96),uEmber);
          outgoingLight+=uEmber*(diffuseColor.rgb*vec3(.065,.195,.095)+vec3(.61,.235,.047)*rim*crown);
        }
        if(vWP.z>5. && vWP.y<-.47)
          outgoingLight=mix(outgoingLight,outgoingLight*vec3(.29,.48,.57)+diffuseColor.rgb*vec3(.018,.056,.08),uEmber);
      }
      if(vWP.z>3.){
        outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.25,.65,.1))),.32);
        outgoingLight=outgoingLight*.63/(1.+outgoingLight.g*.95)+vec3(.025,.034,.033);
      }
      if(uHouse==0. && vWP.z<0.){
        outgoingLight*=1.-.22*uLocal.x*uLocal.w;
        outgoingLight+=(uLocal.z*vec3(.044,.067,.034)+uLocal.x*vec3(.012,.018,.021)+uDay*vec3(.01,.014,.008))*(1.-smoothstep(.0,.14,outgoingLight.g));
      }
      if(uLocal.x>0. && vWP.z<4.8){
        // The last sunlight grazes the crown. The shaded side sees open sky.
        float high=smoothstep(.6,5.5,vWP.y);
        float facing=smoothstep(-.24,.84,leafUp*.75-normal.x*.68);
        vec3 skyFill=vec3(.001,.004,.009)+diffuseColor.rgb*vec3(.035,.104,.096);
        vec3 rimLight=vec3(.163,.07,.049)*high*facing*facing*uEmber;
        float nearGlass=1.-smoothstep(4.,13.,-vWP.z);
        vec3 bounce=vec3(.23,.115,.033)*warmSpill(vWP)*(.15+diffuseColor.rgb);
        outgoingLight+=uLocal.x*(skyFill*(.22+.74*crown+.42*nearGlass)+rimLight+bounce);
      }
      // Diffuse sky reaches a cluster from above. Suppress the uniform
      // bounce in its hollow, leaving transmitted sunlight on the tips.
      float daylight=uDay+uLocal.z;
      if(daylight>0. && vWP.z<2.8){
        float open=smoothstep(.07,.37,outgoingLight.g);
        float facing=smoothstep(-.32,.85,dot(normal,sv));
        float tuft=open*(.51+.49*facing);
        float nearLeaf=1.-smoothstep(8.,25.,-vWP.z);
        float occlusion=(.44+.56*nearLeaf)*(1.-.24*uDay*(1.-wood))*(1.-smoothstep(.09,.76,tuft));
        outgoingLight*=1.-daylight*vec3(.73,.65,.82)*occlusion;
        // The veil of distant trees receives skylight through the canopy.
        // Compress its highlights more than those of isolated young trees.
        if(wood>0.){
          float wall=wood*(1.-smoothstep(-10.,-5.,vWP.z));
          outgoingLight=mix(outgoingLight,outgoingLight*.38/(1.+1.4*outgoingLight.g)+vec3(.023,.039,.013),wall*daylight);
          outgoingLight+=daylight*wood*vec3(.01,.014,.006)*(1.-open);
        }
        ${tag==='own' ? `
        // Light skips the recesses between the citrus sprays.
        float potted=daylight*arF(vWP.x+10.)*(1.-smoothstep(3.,4.,vWP.y));
        outgoingLight*=1.-potted*vec3(.36,.26,.50);
        outgoingLight+=potted*vec3(.009,.013,.002)*(1.-open);` : ''}
      }
      // Separate the sunlit canopy from the shaded row behind the saplings.
      float woods=max(uLocal.z,uCrownFill);
      if(woods>0. && uHouse==0. && vWP.z<0.){
        float lit=smoothstep(.04,.32,outgoingLight.g);
        ${tag==='own' ? `
        // Ivy on the far end of the nave, past the potted trees.
        float ivy=smoothstep(100.,104.,vWP.x)*arF(vWP.x);
        outgoingLight*=1.+woods*ivy*vec3(.58,.22,-.46);
        outgoingLight+=woods*ivy*vec3(.142,.088,.013)*lit;` : `
        float distant=smoothstep(8.,14.,-vWP.z);
        float high=smoothstep(4.,9.,vWP.y);
        float bloom=smoothstep(.01,.12,diffuseColor.r-diffuseColor.g);
        // Let sky-facing clusters catch light above the dark middle row.
        float tips=smoothstep(.077,.163,outgoingLight.g)*(.24+.76*crown);
        vec3 sun=vec3(.81,.68,.30)*high*tips;
        vec3 shade=outgoingLight*vec3(.81,.76,.27)*(.72+.28*lit);
        shade+=vec3(.001,.009,.002)*(1.-lit);
        vec3 depth=mix(shade*.79+sun*.46,shade*.74+sun,distant);
        vec3 blush=outgoingLight*vec3(1.82,1.45,1.18)+vec3(.204,.129,.107)*crown;
        vec3 foliage=mix(mix(shade,depth,high),blush,bloom);
        outgoingLight=mix(outgoingLight,foliage,woods*smoothstep(1.1,2.4,vWP.y));`}
      }
        // A little warm sky fill in the town's distant trees.
        float town=uDay*(1.-smoothstep(38.,64.,vWP.x))*smoothstep(12.,24.,-vWP.z);
        outgoingLight+=town*vec3(.023,.013,.005);
      }
      // Pond and pergola share one daylight. Use the authored leaf colour
      // and the original transmission through each shadowed spray.
      if(clearing>0.){
        float transmission=(.10+.5*back)*(.25+.75*leafVisibility);
        vec3 foliage=incident+scatter*vec3(1.,1.02,.5)*transmission*.30;
        float farTree=smoothstep(14.,55.,-vWP.z);
        foliage=foliage*vec3(1.13,1.08,1.08)+vec3(.012,.019,.008);
        // Preserve the leaf texture in the sun, with softer shadows at a distance.
        float sun=smoothstep(.36,.67,foliage.g);
        foliage=mix(foliage,vec3(.48,.57,.45),.12*farTree);
        // The last row sits below the bright sky. Leave air in its hollows.
        float skyline=smoothstep(45.,68.,-vWP.z);
        foliage*=1.-skyline*.17;
        foliage+=farTree*sun*mix(vec3(.35,.312,.149),vec3(.15,.128,.116),skyline);
        float shrubs=(1.-smoothstep(4.,7.,vWP.y))*(1.-smoothstep(10.,19.,-vWP.z));
        foliage+=shrubs*vec3(.02,.035,.002);
        foliage.b*=1.-shrubs*.31;
        foliage+=shrubs*sun*vec3(.025,.146,.016);
        // Keep the violet sprays distinct from the supporting vines.
        float flower=smoothstep(.016,.16,diffuseColor.b-diffuseColor.g);
        foliage=mix(foliage,vec3(.212,.127,.258)+foliage*vec3(.55,.55,.80),flower);
        outgoingLight=mix(outgoingLight,foliage,clearing);
      }
      float spring=arS(vWP.x);
      outgoingLight*=mix(vec3(1.),vec3(1.145,1.18,1.095),spring);
      outgoingLight*=1./(1.+.26*max(0.,max(outgoingLight.g,outgoingLight.r)-.39));}outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
      #include <opaque_fragment>`); patch?.(s); };
  m.userData.whole = PHONE; m.customProgramCacheKey = () => 'leaf' + tag + still; return m;
}
export function glass(o = {}) {
  const {tag = '', ...rest} = o, m = new T.MeshStandardMaterial({vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 0.06, metalness: 0, opacity: 0.2, envMapIntensity: 1.0, ...rest}); m.forceSinglePass = true; /* else three.js draws it twice, back and front, and prepares it anew each time */ m.uniforms2 = {uFlash: {value: new T.Vector4(1, 1, 1, 0)}};
  m.onBeforeCompile = s => { common(m, s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kj;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uDetail;uniform float uNight,uFrost;uniform vec4 uFlash;').replace('#include <opaque_fragment>', `float edge=max(0.,1.-abs(dot(normalize(vViewPosition),normal)));diffuseColor.a=clamp(opacity+.62*pow(edge,3.)+.3*dot(totalSpecular,vec3(.33)),0.,.92);outgoingLight+=totalSpecular*1.8+vec3(1.,.6,.26)*uNight*.32;
      if(uFrost>.01){
        vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 st=vec2(wp.x+wp.z,wp.y-.2*wp.z);
        vec4 crystals=texture(uDetail,vec3(st*.23,7.));
        float rime=smoothstep(.53,1.08,crystals.b+.42*crystals.a+.24*edge)*uFrost;
        outgoingLight=mix(outgoingLight,vec3(.64,.86,1.1),rime*.76);
        diffuseColor.a+=rime*(1.-diffuseColor.a)*.72;
      }
      outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'glass' + tag; return m;
}
