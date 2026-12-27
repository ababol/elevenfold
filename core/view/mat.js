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
// The evening look (README): on for a level that says FINE in areas.js. A phone leaves it out of its programs, since a slowed iPhone has no time for longer ones. ?look=new in the address switches it on there, to try and to time it.
export const FINE = !!LANDS.FINE && (!PHONE || /[?&]look=new\b/.test(location.search));
if (PHONE) { const k = 'shadowmap_pars_fragment', s = T.ShaderChunk[k], a = s.indexOf('shadow = (', s.indexOf('defined( SHADOWMAP_TYPE_PCF_SOFT )')), b = s.indexOf('( 1.0 / 9.0 );', a); if (a > 0 && b > 0) T.ShaderChunk[k] = s.slice(0, a) + 'shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ), f.x ), mix( texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), f.x ), f.y );' + s.slice(b + 14); }
if (PHONE) lean();
export const poolsGLSL=`
uniform vec4 uPools;
uniform vec2 uLocal; // lamp weight outside the seasonal gardens, night fraction
uniform float uEmber,uBlood;
float warmSpill(vec3 p){
  vec4 d=p.x-uPools;
  vec2 nearest=min(d.xy*d.xy,d.zw*d.zw);
  vec2 off=(p.yz-vec2(1.35,-1.))*vec2(.91,.67);
  return exp2(-.33*(min(nearest.x,nearest.y)+dot(off,off)));
}`;
export const probes = {park:{}, sunset:{}, night:{}, sky:{}};
export const shared = {uBlood:{value:0}, uFine:{value:0}, uFinish:{value:null}, uEmber:{value:0},
  uFrost:{value:0}, uGarden:{value:0}, uPools:{value:new T.Vector4(1e4,1e4,1e4,1e4)},
  uLocal:{value:new T.Vector2()},
  uNight: {value: 0}, uTime: {value: 0}, uWind: {value: 1}, uPlayer: {value: new T.Vector3()}, uDetail: {value: null}, uMoss: {value: C('#5d7a2c')}, uSunDir: {value: new T.Vector3(0, 1, 0)}, uSunCol: {value: C('#fff')}, uCam: {value: 0}, uTownL: {value: -28}, uTownR: {value: 28}, uStage: {value: 0}, uFrom: {value: 0}, uSpread: {value: 1e4}, uRim: {value: C('#bfe6ff')}, uGlobe: {value: new T.Vector4(0, 1, 0, 0)}, uFall: {value: 0}, uStorm: {value: 0}};
// kind: [layer of tex/detail.png, tiles per metre, metal, roughness, relief, moss, glow by day, glow at night]
export const KINDS = [
  ['enamel', 0, 0.55, 0.0, 0.40, 0.7, 0.25, 0, 0], ['brass', 1, 0.8, 1.0, 0.34, 0.6, 0.0, 0, 0], ['iron', 1, 0.6, 0.55, 0.46, 0.7, 0.2, 0, 0], ['stone', 2, 0.55, 0.0, 0.86, 1.0, 0.75, 0, 0], ['plaster', 3, 0.4, 0.0, 0.92, 0.9, 0.2, 0, 0],
  ['wood', 4, 0.7, 0.0, 0.66, 0.9, 0.3, 0, 0], ['tile', 5, 0.7, 0.0, 0.36, 0.8, 0.8, 0, 0], ['bark', 6, 0.42, 0.0, 0.95, 1.3, 0.7, 0, 0], ['rock', 7, 0.3, 0.0, 0.90, 1.3, 1.0, 0, 0], ['cloth', 8, 0.9, 0.0, 0.93, 0.8, 0.0, 0, 0],
  ['pane', 0, 0.3, 0.0, 0.07, 0.12, 0.0, 0, 0.75], ['lamp', 0, 0.5, 0.0, 0.3, 0.1, 0.0, 0.55, 3.2], ['window', 0, 0.3, 0.0, 0.08, 0.12, 0.0, 0.06, 1.9], ['ember', 0, 0.5, 0.0, 0.5, 0.3, 0.0, 2.2, 2.6], ['warn', 0, 0.55, 0.0, 0.36, 0.6, 0.0, 0, 0],
  ['leafy', 10, 0.8, 0.0, 0.72, 0.3, 0.0, 0, 0], ['soil', 9, 0.5, 0.0, 0.96, 1.3, 0.2, 0, 0], ['gold', 1, 0.7, 1.0, 0.22, 0.35, 0.0, 0, 0], ['cool', 0, 0.5, 0.0, 0.4, 0.2, 0.0, 1.8, 2.2], ['shell', 0, 0.8, 0.12, 0.24, 0.5, 0.1, 0, 0], ['paving', 11, 0.4, 0.0, 0.84, 1.1, 0.35, 0, 0], ['snow', 3, 0.35, 0.0, 0.82, 0.45, 0.0, 0.05, 0.10], ['ice', 0, 0.35, 0.0, 0.07, 0.25, 0.0, 0.10, 0.22], ...SURFACES.kinds];
const N = KINDS.length, f = v => v.toFixed(3), table = `const vec4 KA[${N}]=vec4[${N}](${KINDS.map(k => `vec4(${f(k[1])},${f(k[2])},${f(k[3])},${f(k[4])})`)});const vec4 KB[${N}]=vec4[${N}](${KINDS.map(k => `vec4(${f(k[5])},${f(k[6])},${f(k[7])},${f(k[8])})`)});`;
// A building that lost some of its life: dark cracks that spread, and holes where boards, tiles and glass fell out. uHurt: 0 whole to 1 broken.
export const wreck = () => solid({tag: 'wreck', side: T.DoubleSide, patch: s => { s.fragmentShader = s.fragmentShader.replace('outgoingLight=mix(outgoingLight,vec3(2.1,.62,.12)*(.75+.25*sin(uTime*3.+vP.y*1.7)),gCrack)', 'outgoingLight=mix(outgoingLight,vec3(.02,.014,.012),min(1.,gCrack*1.3))').replace('float burnt=', 'if((ki==5||ki==6||ki==10||ki==12||ki==19||ki==0)&&cn(vP*vec3(2.1,1.5,2.1)+31.)<uHurt*.52-.12)discard;float burnt=').replace('smoothstep(.006,.022+.012*uHurt,line)', 'smoothstep(.004,.018+.016*uHurt,line)').replace('smoothstep(.02,.13,line)', 'smoothstep(.01,.075,line)').replace('jag=cn(vP*3.1)*.16', 'jag=cn(vP*3.1)*.16+(cn(vP*9.)-.5)*.13+(cn(vP*23.)-.5)*.05'); }});
export const TRI = PHONE ? `
float triLod(sampler2DArray t,vec3 p){vec3 a=dFdx(p),b=dFdy(p);return .5*log2(max(max(dot(a,a),dot(b,b)),1e-12))+log2(float(textureSize(t,0).x))-.25;}
vec3 tri(sampler2DArray t,vec3 p,vec3 n,float l,out vec3 bump){float lod=triLod(t,p);vec3 w=pow(abs(n),vec3(4.));w=max(w/(w.x+w.y+w.z)-.12,0.);w/=w.x+w.y+w.z;bump=vec3(0.);vec3 s;float g=0.; // phones: only the sides that count, most often one of three
 if(w.x>0.){s=textureLod(t,vec3(p.z,-p.y,l),lod).rgb;bump+=vec3(0.,1.-s.g*2.,s.r*2.-1.)*w.x;g+=s.b*w.x;}if(w.y>0.){s=textureLod(t,vec3(p.x,-p.z,l),lod).rgb;bump+=vec3(s.r*2.-1.,0.,1.-s.g*2.)*w.y;g+=s.b*w.y;}if(w.z>0.){s=textureLod(t,vec3(p.x,-p.y,l),lod).rgb;bump+=vec3(s.r*2.-1.,1.-s.g*2.,0.)*w.z;g+=s.b*w.z;}return vec3(g);}` : `
vec3 tri(sampler2DArray t,vec3 p,vec3 n,float l,out vec3 bump){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 a=texture(t,vec3(p.z,-p.y,l)).rgb,b=texture(t,vec3(p.x,-p.z,l)).rgb,c=texture(t,vec3(p.x,-p.y,l)).rgb;
 vec2 A=a.rg*2.-1.,B=b.rg*2.-1.,D=c.rg*2.-1.;bump=vec3(0.,-A.y,A.x)*w.x+vec3(B.x,0.,-B.y)*w.y+vec3(D.x,-D.y,0.)*w.z;return vec3(a.b*w.x+b.b*w.y+c.b*w.z);}`;
export function loadTextures(base = '') {
  const get = async (url) => createImageBitmap(await (await fetch(base + url)).blob(), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
  const layers = (im,slot) => { const s = im.width, n = im.height / s, c = new OffscreenCanvas(s, im.height), g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0); const t = new T.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, s, im.height).data.buffer), s, s, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = PHONE ? 1 : 4; t.needsUpdate = true; slot.value = t; };
  // tex/evening.png holds four pictures in one file: three skies (RGBE, 512 x 256 each: park, sunset, sky), and to their right the finish of the surfaces, 80 wide. Each is cut straight out of the file, because RGBE's
  // exponent is data: a canvas would multiply it into the colours. The finish does go through a canvas (layers), so it is read the usual way: with premultiplyAlpha 'none' Safari gives it back too bright.
  const cut = async (...at) => createImageBitmap(await sheet, ...at, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}), sheet = FINE && fetch(base + 'tex/evening.png').then(r => r.blob());
  const extra = !FINE ? [] : [sheet.then(b => createImageBitmap(b, 512, 0, 80, 960, {colorSpaceConversion: 'none'})).then(im => layers(im, shared.uFinish)), ...Object.entries(probes).map(async ([name, slot]) => {
    const t = new T.Texture(await (name === 'night' ? get('tex/night.png') /* the title screen has it too */ : cut(0, 256 * ['park', 'sunset', 'sky'].indexOf(name), 512, 256))); t.flipY = t.generateMipmaps = false; t.minFilter = t.magFilter = T.NearestFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; slot.value = t; })];
  return Promise.all([...extra,get('tex/detail.png').then(im=>layers(im,shared.uDetail)),
    get('tex/leaf.png').then(im => { const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = PHONE ? 1 : 4; t.needsUpdate = true; leafMap.value = t; for (const m of leafMats) m.map = t, m.needsUpdate = true; })]);
}
const leafMap = {value: null}, leafMats = new Set();
const common = (m, s) => { Object.assign(s.uniforms, shared, m.uniforms2); };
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
      ${FINE ? poolsGLSL+'uniform float uFine;uniform highp sampler2DArray uFinish;\n      ' : ''}precision highp sampler2DArray;uniform sampler2DArray uDetail;uniform float uNight,uTime,uHot,uFade,uTough,uEdge,uHurt;uniform vec3 uSunCol;uniform vec4 uFlash;uniform vec3 uMoss;flat varying float vK;varying vec3 vP,vN0,vWP;varying float vUp;uniform float uArea;float gSnow=0.;${AREA_GLSL}${table}${TRI}${SURFACES.glsl}
      vec3 gBump;vec4 gA,gB;float gLight,gMoss,gCrack=0.;
      float ch(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
      float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      int ki=int(vK+.5);gA=KA[ki];gB=KB[ki];vec3 ${FINE ? 'dv;if(uFine<1.){' : ''}dv=tri(uDetail,vP*gA.y*${f(detail)},normalize(vN0),gA.x,gBump);${FINE ? `}
      if(uFine>0.){
        vec3 slope=vec3(0.),finish=vec3(.5);
        // Keep the full-size rock relief on the mushroom cave. The normal
        // map is already available in the level's ordinary material array.
        if(ki==8){
          float cave=arN(vWP.x);
          if(cave>0.){
            vec3 stone=tri(uDetail,vP*gA.y*${f(detail)},normalize(vN0),gA.x,slope);
            finish=mix(finish,stone,cave);
            slope*=.81*cave;
          }
        }else if(ki!=16 && ki!=21 && ki!=22){
          finish=tri(uFinish,vP*gA.y*${f(detail)},normalize(vN0),gA.x,slope);
          if(ki==3||ki==4||ki==6){
            finish=mix(finish,vec3(.5),.31);
            slope*=.72;
          }
        }
        if(uFine>=1.){dv=finish;gBump=slope;}
        else{dv=mix(dv,finish,uFine);gBump=mix(gBump,slope,uFine);}
      }` : ''}gLight=dv.x*2.;if(ki==21||ki==22){gLight=mix(1.,gLight,.22);gBump*=.2;}
      ${fades ? 'if(uFade>0.){float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(n<uFade)discard;}' : ''}
      if(uEdge>0.&&ki!=13)diffuseColor.rgb*=vec3(.58,.60,.64);
      if(uHurt>0.){float zone=smoothstep(.62-uHurt*.5,.70-uHurt*.5,cn(vP*.42+7.)),jag=cn(vP*3.1)*.16,line=abs(cn(vP*vec3(1.15,.85,1.15)+jag)-.5);
        float burnt=zone*(1.-smoothstep(.02,.13,line));gCrack=zone*(1.-smoothstep(.006,.022+.012*uHurt,line));diffuseColor.rgb*=mix(vec3(1.),vec3(.20,.17,.17),burnt*.85);diffuseColor.rgb*=1.-uHurt*.22*cn(vP*.8+3.);}
      if(uTough>.5){if(ki==13)diffuseColor.rgb=vec3(.52,.13,1.);else if(ki==0||ki==14)diffuseColor.rgb*=vec3(.30,.22,.42);}
      diffuseColor.rgb*=mix(1.,gLight,.85);${SURFACES.still.colour || ''}
      ${PHONE ? 'gMoss=gB.y*smoothstep(.45,.95,vUp+(gLight-1.)*.9);if(gMoss>.01)gMoss*=smoothstep(.42,.62,textureLod(uDetail,vec3(vP.xz*.11+vP.y*.05,10.),triLod(uDetail,vP*.11)).b+.10*gB.y);' : 'gMoss=gB.y*smoothstep(.45,.95,vUp+(gLight-1.)*.9)*smoothstep(.42,.62,texture(uDetail,vec3(vP.xz*.11+vP.y*.05,10.)).b+.10*gB.y);'}diffuseColor.rgb=mix(diffuseColor.rgb,uMoss*(.55+.6*gLight)*(.35+dot(diffuseColor.rgb,vec3(.6))),gMoss*.8);
      if(uArea>.5){float aw=arW(vWP.x),af=arF(vWP.x);if(aw>.01&&ki!=11&&ki!=12&&ki!=13&&ki!=18){gSnow=aw*smoothstep(.38,.62,vUp+(cn(vWP*1.7)-.5)*.5+(cn(vWP*6.)-.5)*.2);diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.93,1.04),aw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.90,.97)*(.75+.25*gLight),gSnow);}
       if(af>.01)diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.58,.46),af*smoothstep(-.15,-.45,vWP.y+.12*cn(vWP*2.)));}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gA.w+(1.-gLight)*.35*(gA.w>.1?1.:0.)+gMoss*.5+gSnow*.5,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gA.z*(1.-gMoss)*smoothstep(.55,.85,gLight+.1);')
      .replace('#include <normal_fragment_maps>', `{vec3 vb=normalize(vNormal);vec3 bv=(viewMatrix*vec4(gBump,0.)).xyz;normal=normalize(normal-(bv-normal*dot(bv,normal))*gB.x*${f(detail)}*1.15);}`)
      .replace('#include <emissivemap_fragment>', `float shine=mix(gB.z,gB.w,uNight);if(ki==10)shine*=smoothstep(.35,.7,fract(sin(dot(floor(vP*.55),vec3(12.9,78.2,37.7)))*4375.5));totalEmissiveRadiance+=(ki==10?vec3(1.,.62,.27)*(.35+dot(diffuseColor.rgb,vec3(.5))):ki==12?mix(diffuseColor.rgb,vec3(1.,.66,.3),.6):diffuseColor.rgb)*shine;`)
      .replace('#include <opaque_fragment>', `${SURFACES.still.shine || ''}${FINE ? `
      if(uFine>0.){
        vec3 base=outgoingLight;
      float bounce=(1.-uNight*.71)*(.55+.45*(1.-abs(vUp)));
      if(ki==5)outgoingLight+=diffuseColor.rgb*vec3(.66,.44,.17)*bounce;
      // Sky glints on the ridges of the tiled roofs and brass trim.
      if(ki==1||ki==17)outgoingLight+=diffuseColor.rgb*uSunCol*.33*max(vUp,.0);
      if(ki==6)outgoingLight+=diffuseColor.rgb*vec3(.27,.44,.26)*bounce;
      if(ki==3||ki==4||ki==9)outgoingLight+=diffuseColor.rgb*vec3(.44,.357,.22)*bounce;
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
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
        // The large flooded-garden pads are solid meshes, unlike the little shore lilies.
        if(vWP.z>4.5 && vWP.y<-.46 && uLocal.x>0.){
          float green=smoothstep(.0,.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
          float value=dot(outgoingLight,vec3(.2,.7,.1));
          vec3 moonPad=vec3(.002,.009,.017)+value*vec3(.11,.40,.48);
          outgoingLight=mix(outgoingLight,mix(outgoingLight*vec3(.76,.60,.69),moonPad,uLocal.y),green*uLocal.x);
        }
      }
      if(diffuseColor.g>diffuseColor.b*1.7 && diffuseColor.g>.75*diffuseColor.r){
        outgoingLight*=mix(vec3(1.),vec3(.46,.56,.52),smoothstep(.36,.96,outgoingLight.g));
      }
      // Bring back the warm middle values in stone and timber. Avoid
      // tiny isolated white tufts competing with faces under the canopy.
      if(ki==15)outgoingLight/=1.+.83*outgoingLight.g;
      outgoingLight*=mix(.94,1.,smoothstep(.36,1.,gLight));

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
      if(uArea>.5 && vWP.z<2.8 && vWP.y<12.){
        float lit=uLocal.x;
        // A little more air between the road and the long garden wall.
        float farWall=smoothstep(3.,10.,-vWP.z);
        if(ki<=6||ki==19||ki==20){
          outgoingLight+=(1.-smoothstep(.015,.13,outgoingLight.g))*vec3(.003,.004,.009)*lit;
          outgoingLight=mix(outgoingLight,vec3(.083,.088,.15),farWall*.125);
        }
        // Warm cores stay inside the frame. No bloom over the actors.
        if(ki==11||ki==12||(ki==10 && vP.y<5.5)){
          float lamp=ki==11?1.:ki==12?.64:.23;
          outgoingLight+=(lit*vec3(2.65,1.94,1.06))*lamp*(1.-.7*grazing);
        }
        if(lit>0.){
          float pool=(1.16-.24*uLocal.y)*warmSpill(vWP);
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
        if(ki<=4||ki==19||ki==20){
          outgoingLight+=uLocal.x*arF(vWP.x+10.)*vec3(.013,.023,.052)*(.36+.64*max(vUp,0.));
        }
      }` : ''}
      if(ki==15 && uLocal.x>0. && vWP.z<2.8 && vWP.y>0.){
        float fruit=smoothstep(.03,.24,diffuseColor.r-diffuseColor.g);
        outgoingLight+=uLocal.x*(diffuseColor.rgb*(vec3(.115,.19,.235)+fruit*vec3(.50,.29,.12))
          +vec3(.002,.009,.019))*(.68+.54*max(vUp,0.));
        vec3 cool=mix(vec3(.72,.60,.76),vec3(.38,.54,.88),uLocal.y);
        outgoingLight*=mix(vec3(1.),cool,uLocal.x*(1.-fruit));
      }
      if(ki==9)outgoingLight+=grazing*(.08+diffuseColor.rgb)*.34;
      if(ki==21||gSnow>.1){
        // The blue skylight reaches the cavities, the sun passes through exposed edges.
        outgoingLight+=uSunCol*(.12+grazing*.62)*max(gSnow,.45);
      }
        if(uBlood>0. && ki!=11 && ki!=12){
          // Coloured bounce on stone and wood. Leave the lamps and emissive windows warm.
          vec3 warm=outgoingLight*vec3(1.10,.71,.83);
          warm.r+=.23*max(outgoingLight.g,outgoingLight.b);
          if(ki==15){
            // Solid foliage (palms and canal pads) shares the leaf palette.
            float green=smoothstep(.0,.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
            warm=mix(warm,vec3(.014,.001,.006)+dot(outgoingLight,vec3(.25,.60,.15))*vec3(1.86,.46,.31),green);
          }
          // Keep the mushrooms' own emission distinct from the red ambient.
          warm=mix(warm,outgoingLight,smoothstep(.22,.85,outgoingLight.b-outgoingLight.r));
          outgoingLight=mix(outgoingLight,warm,uBlood);
        }
        outgoingLight=mix(base,outgoingLight,uFine);
      }
      ` : ''}if(ki==14){outgoingLight=mix(outgoingLight,vec3(2.3,.12,.6)*(.75+.25*sin(uTime*24.)),uHot);}if(uEdge>0.){float ed=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);outgoingLight+=(vec3(.16,.20,.24)+uSunCol*.22)*smoothstep(.55,.95,ed)*uEdge;}if(gCrack>0.)outgoingLight=mix(outgoingLight,vec3(2.1,.62,.12)*(.75+.25*sin(uTime*3.+vP.y*1.7)),gCrack);outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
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
    if(FINE)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, vMapUv, .94*uGarden*uFine )'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (FINE ? poolsGLSL+'uniform float uFine,uGarden;' : '') + 'uniform float uFade,uArea;varying vec3 vWP;uniform vec4 uFlash;uniform vec3 uSunDir,uSunCol;' + AREA_GLSL)
      .replace('#include <alphatest_fragment>', `{vec2 px=vMapUv*vec2(textureSize(map,0));float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a*=1.+lod*.28;}
      if(uFade>0.){float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(n<uFade)discard;}
      #include <alphatest_fragment>
      if(uArea>.5){float aw=arW(vWP.x),an=arN(vWP.x),l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),gr=smoothstep(-.02,.05,diffuseColor.g-max(diffuseColor.b,diffuseColor.r*.92));
       if(an>.01)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.62,.66)*l*1.15+vec3(.006,.012,.03),an*(.25+.6*gr));
       {float as_=arS(vWP.x),aa=arA(vWP.x);if(as_+aa>.01){float hv=fract(sin(dot(floor(vWP*vec3(.55,.8,.55)),vec3(12.9,78.2,37.7)))*4375.5);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.96,.50,.62),vec3(1.,.80,.84),hv)*(.35+l*1.6),as_*.85);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.72,.16,.05),vec3(1.,.56,.12),hv)*(.25+l*1.7),aa*.92);}}
       if(aw>.01)diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.42,.50),vec3(.90,.95,1.),smoothstep(.03,.42,l)),aw*.9);}`)
      .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;'))
      // sunlight that comes through the leaf from behind
      .replace('#include <opaque_fragment>', `{vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);float back=pow(clamp(dot(normalize(vViewPosition),-sv),0.,1.),3.);float thin=.10+.5*back;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      thin*=.25+.75*${PHONE ? 'sunShade' : 'getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0])'};
      #endif
      ${FINE ? `if(uFine>0.){
      vec3 base=outgoingLight;
      vec3 scatter=diffuseColor.rgb*uSunCol;
      float direct=thin/(.10+.5*back);
      float transmission=(.18+.75*back)*(.4+.6*abs(dot(normal,sv)))*(.44+.56*(direct-.25)/.75);
      outgoingLight-=.84*totalSpecular;
      outgoingLight+=diffuseColor.rgb*vec3(.95,1.08,.38)*uSunCol*transmission*.56;
      // Lift sunlit upper clusters while keeping the understory cool.
      float leafUp=dot(normal,viewMatrix[1].xyz);
      float crown=smoothstep(-.4,.87,leafUp);
      outgoingLight*=mix(vec3(.60,.71,.88),vec3(1.12,1.13,1.035),crown);
      outgoingLight+=scatter*crown*crown*vec3(.29,.215,.08);
      // Ground cover and crown occlusion share the same forest boundary.
      float wood=arG(vWP.x);
      if(wood>0. && vWP.y<1.6 && vWP.z<0.){
        outgoingLight=mix(outgoingLight,outgoingLight*.78/(1.+outgoingLight.g*1.12)+vec3(.016,.039,.014),wood);
      }
      if(vWP.z>3.){
        // Keep the pad and blossom pigments in the same light as the reflected sky.
        float ice=arW(vWP.x), blue=arN(vWP.x);
        outgoingLight=base+scatter*thin*.30;
        if(vWP.y<-.46){
          outgoingLight=mix(outgoingLight,outgoingLight*vec3(.78,1.2,.82)+vec3(.008,.054,.037),blue);
          // Sky in the waxy pads. Preserve the flowers and the frozen canal.
          float blossom=smoothstep(.12,.48,diffuseColor.b-diffuseColor.g);
          vec3 pad=outgoingLight*vec3(.64,.60,.59)+vec3(.002,.006,.012);
          vec3 moonPad=vec3(.003,.012,.020)+dot(outgoingLight,vec3(.2,.7,.1))*vec3(.05,.18,.22);
          outgoingLight=mix(outgoingLight,mix(pad,moonPad,uLocal.y),uLocal.x*(1.-blossom));
          outgoingLight+=blossom*vec3(.15,.128,.21);
          outgoingLight=mix(outgoingLight,vec3(.28,.45,.57)+diffuseColor.rgb*.32,ice*.83);
        }
      }else{
        // Keep the painted variation within each tuft. Avoid grazing highlights
        // on individual leaf cards, whose normals turn abruptly at their seams.
        float high=smoothstep(.6,5.5,vWP.y);
        float green=smoothstep(-.013,.028,diffuseColor.g-max(diffuseColor.r*.9,diffuseColor.b));
        vec3 pigment=diffuseColor.rgb;
        if(uGarden>0.){
          vec3 cool=(base-totalSpecular)*vec3(.95,1.03,1.08)+pigment*vec3(.03,.07,.095);
          cool+=vec3(.005,.023,.032)*high*(.65+.35*crown);
          outgoingLight=mix(outgoingLight,cool,uGarden*.55);
        }
        if(uLocal.x>0.){
          // Only the sun-facing tops receive orange. Use broad diffuse
          // lighting in the hollows, losing red as the moon takes over.
          float dark=smoothstep(.22,.96,uLocal.y);
          vec3 light=base-totalSpecular;
          vec3 shade=light*vec3(.46,.51,.51)+pigment*vec3(.16,.19,.104)+vec3(.010,.009,.017);
          float sunward=smoothstep(-.25,.84,dot(normal,sv)+.23*leafUp);
          shade+=vec3(.062,.025,.009)*sunward*sunward*high;
          vec3 moon=light*vec3(.38,.49,.68)+pigment*vec3(.032,.077,.105)+vec3(.002,.007,.015);
          moon+=vec3(.004,.012,.022)*crown*high;
          vec3 twilight=mix(shade,moon,dark);
          outgoingLight=mix(outgoingLight,twilight,green*uLocal.x);
          outgoingLight+=uLocal.x*(vec3(.23,.115,.033)*warmSpill(vWP)*(.15+pigment));
          outgoingLight+=uLocal.x*(1.-green)*pigment*vec3(.21,.12,.19);
        }
      }
      if(uBlood>0.){
        // Keep the painted tufts and their broad shading, from wine underneath
        // to copper at the top. The same light reaches the pads and snowy leaves.
        float value=max(0.,dot(outgoingLight,vec3(.25,.60,.15)));
        vec3 copper=vec3(.014,.001,.006)+value*mix(vec3(1.43,.14,.40),vec3(2.53,.71,.23),crown);
        outgoingLight=mix(outgoingLight,copper,uBlood);
      }
      outgoingLight=mix(base+diffuseColor.rgb*vec3(1.,1.02,.5)*uSunCol*thin*.30,outgoingLight,uFine);
      }else
      ` : ''}outgoingLight+=diffuseColor.rgb*vec3(1.0,1.02,.5)*uSunCol*thin*.30;}outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
      #include <opaque_fragment>`); patch?.(s); };
  m.userData.whole = PHONE; m.customProgramCacheKey = () => 'leaf' + tag + still; return m;
}
export function glass(o = {}) {
  const {tag = '', ...rest} = o, m = new T.MeshStandardMaterial({vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 0.06, metalness: 0, opacity: 0.2, envMapIntensity: 1.0, ...rest}); m.forceSinglePass = PHONE; /* else three.js draws it twice, back and front, and prepares it anew each time */ m.uniforms2 = {uFlash: {value: new T.Vector4(1, 1, 1, 0)}};
  m.onBeforeCompile = s => { common(m, s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kj;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;uniform vec4 uFlash;').replace('#include <opaque_fragment>', `float edge=max(0.,1.-abs(dot(normalize(vViewPosition),normal)));diffuseColor.a=clamp(opacity+.42*pow(edge,3.)+.3*dot(totalSpecular,vec3(.33)),0.,.92);outgoingLight+=vec3(1.,.6,.26)*uNight*.32;outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
      #include <opaque_fragment>`);
    if(FINE)s.fragmentShader='uniform highp sampler2DArray uFinish;uniform float uFine,uFrost;\n'+s.fragmentShader.replace('outgoingLight=mix(outgoingLight,uFlash',`
      if(uFine>0. && uFrost>.01){
        vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 st=vec2(wp.x+wp.z,wp.y-.2*wp.z);
        vec4 crystals=texture(uFinish,vec3(st*.23,7.));
        float rime=smoothstep(.53,1.08,crystals.b+.42*crystals.a+.24*edge)*uFrost*uFine;
        outgoingLight=mix(outgoingLight,vec3(.64,.86,1.1),rime*.76);
        diffuseColor.a+=rime*(1.-diffuseColor.a)*.72;
      }
      outgoingLight=mix(outgoingLight,uFlash`);
  };
  m.customProgramCacheKey = () => 'glass'  + tag; return m;
}
