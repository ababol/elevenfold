// Shared surfaces: one material for everything solid, one for leaves, one for clear glass. Which grain, roughness and shine a point gets
// comes from its kind (stone, wood, brass ...), so whole buildings are drawn in three goes.
import * as T from 'three';
import * as LANDS from './areas.js';
import {lean, once} from './lean.js';
const {AREA_GLSL} = LANDS;
// SURFACES in a level's areas.js: materials only it has. kinds: more rows for KINDS below. glsl: functions. still: {colour, shine} for things that stand still, drawn: {glsl, shine, uniforms(figure)} for the drawn look (view/flat.js); ki is the number of the kind. bare: kinds without a line round them
export const SURFACES = {kinds: [], glsl: '', still: {}, drawn: {}, bare: [], ...LANDS.SURFACES};
const C = h => new T.Color(h);
// A lamp that is off, or too far away to reach a point, costs nothing there. Without this every point of the picture works out all four lamps, also at noon.
{ const k = 'lights_fragment_begin', s = T.ShaderChunk[k], at = s.indexOf('RE_Direct(', s.indexOf('getPointLightInfo(')); if (at > 0) T.ShaderChunk[k] = s.slice(0, at) + 'if ( directLight.visible ) ' + s.slice(at); }
// A phone or a tablet (Arnaud, 2026-12-26: the same on both; controls/controls.js knows which), see LIGHT in view.js. Its shadows are looked up 4 times for each point, not 16 (a quarter of all the drawing time, leaves twice): on its small picture the edge looks the same.
export const PHONE = window.controls ? !!window.controls.glass : matchMedia('(pointer: coarse)').matches;
export const WEBKIT = !PHONE && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg/.test(navigator.userAgent); // Safari's engine on a computer, the Mac app too: it shows 60 pictures a second at most
// A painting, such as the leaves of high grass. Unlike what index.html fetches, the browser doesn't ask again for a lost picture, so this does. null: it isn't coming, draw without it.
export const painting = async url => { for (const rest of [0.5, 1, 2, 4, 0]) { const t = await Promise.race([new T.TextureLoader().loadAsync(url), new Promise(late => setTimeout(late, 45e3))]).catch(() => null); if (t) return t; await new Promise(on => setTimeout(on, rest * 1000)); } return null; };
// The evening look (docs/how-it-works.md): on for a level that says FINE in areas.js. A phone leaves it out of its programs, since a slowed iPhone has no time for longer ones. ?look=new in the address switches it on there, to try and to time it.
export const NEW_LIGHT = !!LANDS.NEW_LIGHT; // this level has the new light: its day sun crosses the picture, on phones too
export const FINE = NEW_LIGHT && (!PHONE || /[?&]look=new\b/.test(location.search));
// Configuration is fixed before materials are made. Only the weights change in play.
export const style = FINE ? LANDS.FINE : {};
export const scalar = n => Number(n).toFixed(6);
export const rgb = a => 'vec3(' + a.map(scalar).join(',') + ')';
const {lamps = {}, leaves: leaf = {}, red = {}, glsl = {}} = style;
const reach = lamps.reach ?? 1;
const snippet = (name,tag) => typeof glsl[name] === 'function' ? glsl[name](tag) : glsl[name] ?? '';
if (PHONE) { const k = 'shadowmap_pars_fragment', s = T.ShaderChunk[k], a = s.indexOf('shadow = (', s.indexOf('defined( SHADOWMAP_TYPE_PCF_SOFT )')), b = s.indexOf('( 1.0 / 9.0 );', a); if (a > 0 && b > 0) T.ShaderChunk[k] = s.slice(0, a) + 'shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ), f.x ), mix( texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), f.x ), f.y );' + s.slice(b + 14); }
if (PHONE) lean(); if (WEBKIT) once();
export const poolsGLSL=`
uniform vec4 uPools;
uniform vec2 uLocal; // lamp weight in the open, night fraction
uniform float uEmber,uBlood;
float warmSpill(vec3 p){
  vec4 d=p.x-uPools;
  vec2 nearest=min(d.xy*d.xy,d.zw*d.zw);
  vec2 off=(p.yz-vec2(1.35,-1.))*vec2(.91,.67);
  return ${scalar(lamps.pool ?? 1)}*exp2(-${scalar(.33/(reach*reach))}*(min(nearest.x,nearest.y)+dot(off,off)));
}`;
// A road may be paving, a raised deck or the top of a boat.
export const doors = {value:new T.Vector4(1e4,1e4,0,0)};
export const doorPool = `
uniform vec4 uDoors;
float doorway(vec3 wp){
  vec2 dx=wp.x-uDoors.xy;
  float dz=.44*(wp.z+1.6);
  vec2 k=1.-smoothstep(vec2(1.7),vec2(4.),sqrt(dx*dx+dz*dz));
  return max(k.x*uDoors.z,k.y*uDoors.w)*(1.-smoothstep(.1,.45,abs(wp.y)));
}`;
export const probes = {park:{}, sunset:{}, night:{}, sky:{}};
export const shared = {uBlood:{value:0}, uFine:{value:0}, uFinish:{value:null}, uEmber:{value:0},
  uPale:{value:0}, uCool:{value:0}, uPools:{value:new T.Vector4(1e4,1e4,1e4,1e4)},
  uLocal:{value:new T.Vector2()}, uHush:{value:0}, uCalm:{value:style.catapultDay ?? 0}, // uHush: evening and night, when only lamps may glow. uCalm: how bright the catapult's white paint is by day, 0 = as it comes (ink.js)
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
// Phones with WebGPU: a picture that is on the graphics chip is not needed in the page any more (an iPhone's page has 2 GB for everything, people.js). Not for pictures that change, are thrown away and used again, or are read later. With WebGL they stay: a chip that lost them gets them once more.
export const letGo = t => { if (PHONE && window.GPU) t.onUpdate = () => { const i = t.image; t.onUpdate = null; t.source.data = {width: i.width, height: i.height, depth: i.depth, data: null}; for (const m of t.mipmaps) m.data = null; if (i.close) i.close(); else if (i.getContext) i.width = i.height = 0; }; return t; };
// Phones: memory that was only needed for a moment goes back now, not when the page tidies up: while a floor loads, that is hundreds of MB. Also canvases and pictures. Nobody may use them afterwards.
export const spare = (...lists) => { if (PHONE) for (const l of lists) try { if (l.getContext) l.width = l.height = 0; else if (l.close) l.close(); else if (l.tagName) l.removeAttribute('src'); else (l.buffer || l).transfer(0); } catch {} };
export function loadTextures(base = '') {
  const get = async (url) => createImageBitmap(await (await fetch(base + url)).blob(), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
  const layers = (im,slot) => { const s = im.width, n = im.height / s, c = new OffscreenCanvas(s, im.height), g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0); const t = new T.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, s, im.height).data.buffer), s, s, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = PHONE ? 1 : 4; t.needsUpdate = true; slot.value = letGo(t); spare(im, c); };
  // The title reads this file as a regular PNG. Its private fiNe chunk
  // holds four length-prefixed PNGs. Decode RGBE directly, never via canvas.
  async function finish() {
    // A lost connection gets a second try: by day too the light needs this file.
    const read = async () => (await fetch(base+'tex/night.png')).arrayBuffer();
    const data = await read().catch(read), bytes = new DataView(data);
    let at = 8;
    while (bytes.getUint32(at+4) !== 0x66694e65) at += 12 + bytes.getUint32(at);
    const start = at;
    at += 8;
    const images = {};
    for (const key of ['finish','park','sky','sunset']) {
      const size = bytes.getUint32(at);
      images[key] = new Blob([data.slice(at+4, at+4+size)], {type:'image/png'});
      at += 4+size;
    }
    images.night = new Blob([data.slice(0,start),data.slice(at+4)], {type:'image/png'});
    // The skies go to the graphics card as they are. The finish has transparency and is read back from a canvas: Safari gives its colours back too bright (127 becomes 162) if it was decoded unmultiplied.
    const decode = key => createImageBitmap(images[key], {premultiplyAlpha:key === 'finish' ? 'premultiply' : 'none',colorSpaceConversion:'none'});
    const keys = style.image === 'blend' ? Object.keys(probes) : style.image ? [style.image] : [];
    await Promise.all([decode('finish').then(im => layers(im,shared.uFinish)), ...keys.map(async key => {
      const t = new T.Texture(await decode(key));
      t.flipY = t.generateMipmaps = false; t.minFilter = t.magFilter = T.NearestFilter;
      t.wrapS = T.RepeatWrapping; t.needsUpdate = true; probes[key].value = letGo(t);
    })]);
  }
  const extra = FINE ? [finish()] : [];
  return Promise.all([...extra,get('tex/detail.png').then(im=>layers(im,shared.uDetail)),
    get('tex/leaf.png').then(im => { const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = PHONE ? 1 : 4; t.needsUpdate = true; leafMap.value = letGo(t); for (const m of leafMats) m.map = t, m.needsUpdate = true; })]);
}
const leafMap = {value: null}, leafMats = new Set();
const common = (m, s) => { Object.assign(s.uniforms, shared, m.uniforms2); };
// Phones (backdrop.js): a plant belongs wholly to the near picture (whole 1) or to the far land (whole 2), also where its crown reaches over the line between the two. What reaches too far in the one is pressed against its far end; what reaches out of the other, up to 10 m, lies in a layer of some 15 cm at its near end, before all else there. (Until 2 January 2027 the layer went as far as the line, 1.5 m: a wreck or a cliff that stood in there hid whatever reached out before it, and level 8's great shells had no lip.)
const WHOLE = v => !PHONE ? v : v.replace('#include <common>', `#include <common>
      #ifdef USE_INSTANCING
      attribute float whole;
      #endif`).replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
      if(whole>.5){float w_=gl_Position.w,p2=projectionMatrix[2][2],p3=projectionMatrix[3][2],slab_=p3/(p2-1.)*1.003;if(whole<1.5)gl_Position.z=min(gl_Position.z,w_*.9998);else if(w_<slab_)gl_Position.z=w_*((1.-p2+p3/slab_)*max(0.,1.-(slab_-w_)*.1)-1.);}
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
      ${FINE ? poolsGLSL+(shared.uCanal ? doorPool+'uniform bool uCanal;' : '')+'uniform float uFine;uniform highp sampler2DArray uFinish;\n      ' : ''}
      #define GRAIN_END ${PHONE ? '.075' : '.13'} // phones: grain.js stops earlier, so the wide view of a boss fight, where it hardly shows, goes without
      precision highp sampler2DArray;uniform sampler2DArray uDetail;uniform float uNight,uTime,uHot,uFade,uTough,uEdge,uHurt;uniform vec3 uSunCol;uniform vec4 uFlash;uniform vec3 uMoss;flat varying float vK;varying vec3 vP,vN0,vWP;varying float vUp;uniform float uArea;float gSnow=0.;${AREA_GLSL}${table}${TRI}${SURFACES.glsl}
      vec3 gBump;vec4 gA,gB;float gLight,gMoss,gCrack=0.;
      float ch(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
      float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      int ki=int(vK+.5);gA=KA[ki];gB=KB[ki];vec3 ${FINE ? 'dv;if(uFine<1.){' : ''}dv=tri(uDetail,vP*gA.y*${f(detail)},normalize(vN0),gA.x,gBump);${FINE ? `}
      if(uFine>0.){
        vec3 slope=vec3(0.),finish=vec3(.5);
        ${glsl.rock ? `if(ki==8){${glsl.rock(detail)}}else` : ''}
        if(ki>=23){finish=tri(uDetail,vP*gA.y*${f(detail)},normalize(vN0),gA.x,slope);}
        else if(ki<21 && ki!=16){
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
${LANDS.BASE?.solid || ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gA.w+(1.-gLight)*.35*(gA.w>.1?1.:0.)+gMoss*.5+gSnow*.5,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gA.z*(1.-gMoss)*smoothstep(.55,.85,gLight+.1);')
      .replace('#include <normal_fragment_maps>', `{vec3 vb=normalize(vNormal);vec3 bv=(viewMatrix*vec4(gBump,0.)).xyz;normal=normalize(normal-(bv-normal*dot(bv,normal))*gB.x*${f(detail)}*1.15);}`)
      .replace('#include <emissivemap_fragment>', `float shine=mix(gB.z,gB.w,uNight);if(ki==10)shine*=smoothstep(.35,.7,fract(sin(dot(floor(vP*.55),vec3(12.9,78.2,37.7)))*4375.5));totalEmissiveRadiance+=(ki==10?vec3(1.,.62,.27)*(.35+dot(diffuseColor.rgb,vec3(.5))):ki==12?mix(diffuseColor.rgb,vec3(1.,.66,.3),.6):diffuseColor.rgb)*shine;`)
      .replace('#include <opaque_fragment>', `${SURFACES.still.shine || ''}${shared.uCanal ? `bool litGlass=ki>=10 && ki<=13 && shine>.0 && totalEmissiveRadiance.r>totalEmissiveRadiance.b*1.12;` : ''}${FINE ? `
      if(uFine>0.){
        vec3 base=outgoingLight;
      float bounce=(1.-uNight*.71)*(.55+.45*(1.-abs(vUp)));
      if(ki==5)outgoingLight+=diffuseColor.rgb*vec3(.66,.44,.17)*bounce;
      // Sky glints on the ridges of the tiled roofs and brass trim.
      if(ki==1||ki==17)outgoingLight+=diffuseColor.rgb*uSunCol*.33*max(vUp,.0);
      if(ki==6)outgoingLight+=diffuseColor.rgb*vec3(.27,.44,.26)*bounce;
      if(ki==3||ki==4||ki==9)outgoingLight+=diffuseColor.rgb*vec3(.44,.357,.22)*bounce;
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
      ${glsl.pigment ?? ''}
      outgoingLight*=mix(.94,1.,smoothstep(.36,1.,gLight));

      if(uEmber>.01){
        float edgeLight=clamp(.24*vUp+grazing,0.,1.);
        outgoingLight*=mix(vec3(1.),vec3(.68,.69,.85),uEmber);
        outgoingLight+=uEmber*vec3(1.,.365,.106)*.21*edgeLight*(.14+diffuseColor.rgb);
        if(diffuseColor.b>diffuseColor.r*1.25 && ki!=15)
          outgoingLight+=vec3(.019,.087,.085)*uEmber*max(.3,vUp);
      ${glsl.dusk ?? ''}
      }
      if(uArea>.5 && vWP.z<2.8 && vWP.y<12.){
        float lit=uLocal.x;
      ${glsl.recess ?? ''}
        // Warm cores stay inside the frame. No bloom over the actors.
        if(ki==11||ki==12||(ki==10 && vP.y<5.5)){
          float lamp=ki==11?1.:ki==12?.64:.23;
          outgoingLight+=(lit*${rgb(lamps.windows ?? [2.65,1.94,1.06])})*lamp*(1.-.7*grazing);
        }
        if(lit>0.){
          float pool=(1.16-.24*uLocal.y)*warmSpill(vWP);
      ${glsl.spill ?? ''}
          outgoingLight+=${rgb(lamps.colour ?? [1,.54,.20])}*pool*lit*(.24+diffuseColor.rgb);
        }
      }
      ${snippet('solid',tag)}
        if(uBlood>0. && ki!=11 && ki!=12){
          // Coloured bounce on stone and wood. Leave the lamps and emissive windows warm.
          vec3 warm=outgoingLight*${rgb(red.solid ?? [1.10,.71,.83])};
          warm.r+=.23*max(outgoingLight.g,outgoingLight.b);
          if(ki==15){
            // Solid foliage (palms and canal pads) shares the leaf palette.
            float green=smoothstep(.0,.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
            warm=mix(warm,vec3(.014,.001,.006)+dot(outgoingLight,vec3(.25,.60,.15))*${rgb(red.foliage ?? [1.86,.46,.31])},green);
          }
          // Keep cool emission distinct from the red ambient.
          warm=mix(warm,outgoingLight,smoothstep(.22,.85,outgoingLight.b-outgoingLight.r));
          outgoingLight=mix(outgoingLight,warm,uBlood);
        }
        ${shared.uCanal ? `// Keep the authored emission, including the lamp colour under a red moon.
        if(litGlass) outgoingLight=base;
        else if(vUp>.7 && abs(vWP.y)<.45) outgoingLight=mix(outgoingLight,base,doorway(vWP));
        if(uCanal && ki>=10 && ki<=13){
          // The canal applies x/(1+.42*x) per channel. Feed it the inverse
          // for one common peak so bright lamps keep their channel ratios.
          float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
          // Deepen the colour before the mirror blends it with the bed.
          vec3 rich=litGlass?outgoingLight:outgoingLight*(outgoingLight/max(peak,.001));
          vec3 lamp=rich/(1.+.42*(peak-rich));
          if(litGlass) lamp*=1.24;
          outgoingLight=mix(outgoingLight,lamp,smoothstep(.5,2.,peak));
        }
        ` : ''}outgoingLight=mix(base,outgoingLight,uFine);
      }
      ` : ''}if(ki==14){outgoingLight=mix(outgoingLight,vec3(2.3,.12,.6)*(.75+.25*sin(uTime*24.)),uHot);}if(uEdge>0.){float ed=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);outgoingLight+=(vec3(.16,.20,.24)+uSunCol*.22)*smoothstep(.55,.95,ed)*uEdge;}if(gCrack>0.)outgoingLight=mix(outgoingLight,vec3(2.1,.62,.12)*(.75+.25*sin(uTime*3.+vP.y*1.7)),gCrack);outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
      #include <opaque_fragment>${shared.uCanal ? `
      // The opaque target has spare alpha. Two marks the source, zero the surround.
      // Glass in a travel picture still needs its mark for the canal.
      if(!uCanal && (litGlass || uFine>0.)) gl_FragColor.a=litGlass?2.:((ki<=9 || ki==17 || ki==19)?0.:1.);` : ''}`); patch?.(s); };
  m.userData.whole = PHONE; m.customProgramCacheKey = () => 'solid' + tag + sways + detail + fades; return m;
}
const LOOK = 'getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0])', LEAF_SHADE = WEBKIT ? `(receiveShadow?sunShade:${LOOK})` : LOOK; // once(), lean.js
export function leaves(o = {}) {
  const {tag = '', still = false, patch, ...rest} = o, m = new T.MeshStandardMaterial({vertexColors: true, map: leafMap.value, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.62, metalness: 0, envMapIntensity: 0.55, ...rest}); leafMats.add(m); m.uniforms2 = {uFlash: {value: new T.Vector4(1, 1, 1, 0)}, uFade: {value: 0}, uArea: {value: /castle|own/.test(tag) ? 0 : 1}};
  m.onBeforeCompile = s => { common(m, s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kj;varying vec3 vWP;uniform float uTime,uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + `{vec4 q_=vec4(position,1.);
      #ifdef USE_INSTANCING
      q_=instanceMatrix*q_;
      #endif
      vWP=(modelMatrix*q_).xyz;}` + (still ? '' : sway)); s.vertexShader = WHOLE(s.vertexShader);
    if(FINE && leaf.blur)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )',`texture2D( map, vMapUv, ${scalar(leaf.blur)}*uCool*uFine )`));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (FINE ? poolsGLSL+'uniform float uFine,uCool;' : '') + 'uniform float uFade,uArea;varying vec3 vWP;uniform vec4 uFlash;uniform vec3 uSunDir,uSunCol;' + (LANDS.BASE?.head || '') + AREA_GLSL)
      .replace('#include <alphatest_fragment>', `{vec2 px=vMapUv*vec2(textureSize(map,0));float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a*=1.+lod*.28;}
      if(uFade>0.){float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(n<uFade)discard;}
      #include <alphatest_fragment>
${LANDS.BASE?.leaves || ''}`)
      .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;'))
      // sunlight that comes through the leaf from behind
      .replace('#include <opaque_fragment>', `{vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);float back=pow(clamp(dot(normalize(vViewPosition),-sv),0.,1.),3.);float thin=.10+.5*back;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      thin*=.25+.75*${PHONE ? 'sunShade' : LEAF_SHADE};
      #endif
      ${FINE ? `if(uFine>0.){
      vec3 base=outgoingLight;
      vec3 scatter=diffuseColor.rgb*uSunCol;
      float direct=thin/(.10+.5*back);
      float transmission=(.18+.75*back)*(.4+.6*abs(dot(normal,sv)))*(.44+.56*(direct-.25)/.75);
      outgoingLight-=.84*totalSpecular;
      outgoingLight+=diffuseColor.rgb*${rgb(leaf.light ?? [.95,1.08,.38])}*uSunCol*transmission*${scalar(leaf.through ?? .56)};
      // Lift sunlit upper clusters while keeping the understory cool.
      float leafUp=dot(normal,viewMatrix[1].xyz);
      float crown=smoothstep(-.4,.87,leafUp);
      outgoingLight*=mix(${rgb(leaf.shade ?? [.60,.71,.88])},vec3(1.12,1.13,1.035),crown);
      outgoingLight+=scatter*crown*crown*vec3(.29,.215,.08);
      ${glsl.canopy ?? `outgoingLight*=mix(vec3(1.),${rgb(leaf.dark ?? [.84,.92,1.04])},uLocal.y);
      outgoingLight+=uLocal.x*${rgb(lamps.leaf ?? [.23,.115,.033])}*warmSpill(vWP)*(.15+diffuseColor.rgb);`}
      ${snippet('leaves',tag)}
      if(uBlood>0.){
        // Keep the painted tufts and their broad shading, from wine underneath
        // to copper at the top. The same light reaches the pads and snowy leaves.
        float value=max(0.,dot(outgoingLight,vec3(.25,.60,.15)));
        vec3 copper=vec3(.014,.001,.006)+value*mix(${rgb(red.low ?? [1.43,.14,.40])},${rgb(red.high ?? [2.53,.71,.23])},crown);
        outgoingLight=mix(outgoingLight,copper,uBlood);
      }
      outgoingLight=mix(base+diffuseColor.rgb*vec3(1.,1.02,.5)*uSunCol*thin*.30,outgoingLight,uFine);
      }else
      ` : ''}outgoingLight+=diffuseColor.rgb*vec3(1.0,1.02,.5)*uSunCol*thin*.30;}outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
      #include <opaque_fragment>`); patch?.(s); };
  if (WEBKIT) m.defines = {...m.defines, SUN_THROUGH: ''}; m.userData.whole = PHONE; m.customProgramCacheKey = () => 'leaf' + tag + still; return m;
}
export function glass(o = {}) {
  const {tag = '', ...rest} = o, m = new T.MeshStandardMaterial({vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 0.06, metalness: 0, opacity: 0.2, envMapIntensity: 1.0, ...rest}); m.forceSinglePass = PHONE; /* else three.js draws it twice, back and front, and prepares it anew each time */ m.uniforms2 = {uFlash: {value: new T.Vector4(1, 1, 1, 0)}};
  m.onBeforeCompile = s => { common(m, s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kj;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;uniform vec4 uFlash;').replace('#include <opaque_fragment>', `float edge=max(0.,1.-abs(dot(normalize(vViewPosition),normal)));diffuseColor.a=clamp(opacity+.42*pow(edge,3.)+.3*dot(totalSpecular,vec3(.33)),0.,.92);outgoingLight+=vec3(1.,.6,.26)*uNight*.32;outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
      #include <opaque_fragment>`);
    if(FINE && glsl.glass)s.fragmentShader=poolsGLSL+'uniform highp sampler2DArray uFinish;uniform float uFine,uPale;\n'+s.fragmentShader.replace('outgoingLight=mix(outgoingLight,uFlash',`
      if(uFine>0.){
        vec3 base=outgoingLight;
        float alpha=diffuseColor.a;
        vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        ${snippet('glass',tag)}
        diffuseColor.a=mix(alpha,diffuseColor.a,uFine);
        outgoingLight=mix(base,outgoingLight,uFine);
      }
      outgoingLight=mix(outgoingLight,uFlash`);
  };
  m.customProgramCacheKey = () => 'glass'  + tag; return m;
}
const air = style.air || {};
export const haze = height => `
          ${air.start ? `k=smoothstep(apart_.x+4.2+${scalar(air.start)},apart_.x+7.5+${scalar(air.start)},d)*smoothstep(500.,120.,d)*apart_.y;` : ''}
          float pool=1.-smoothstep(1.,${scalar(air.height ?? 18)},${height});
          float mass=smoothstep(apart_.x+5.+${scalar(air.start ?? 0)},apart_.x+54.+${scalar(air.start ?? 0)},d)*(1.-smoothstep(135.,420.,d));
          float extinction=(k*.13+mass*(.22+pool*.45))*(1.-.74*openNight)*${scalar(air.strength ?? 1)};
          ${glsl.air ? `float height=${height};${glsl.air}` : ''}`;

// Install once, before warm-up. Leave any existing level patch in the chain.
export function fineGround(material) {
  if (!FINE || !glsl.ground || !material) return;
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '/ground';
  material.onBeforeCompile = function(s,r) {
    before.call(this,s,r);
    Object.assign(s.uniforms,shared);
    s.fragmentShader = (shared.uDoors ? doorPool : '')+poolsGLSL+'uniform float uFine;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      if(uFine>0.){
        vec3 base=outgoingLight;
        vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        ${glsl.ground}
        outgoingLight=mix(base,outgoingLight,uFine${shared.uDoors ? '*(1.-doorway(wp))' : ''});
      }
      #include <opaque_fragment>`);
  };
}
export function dressLand(W) {
  if (W.canal?.mesh?.material) shared.uDoors = doors;
  fineGround(W.ground?.material);
  const m = W.canal?.mesh?.material, water = style.water ?? {};
  if (!m) return;
  // Only the shared canal uses this compression. Mark its existing mirror draw.
  const mirror = W.canal.mirror, canal = shared.uCanal = {value:false};
  W.canal.mirror = (renderer, scene, camera) => {
    canal.value = true;
    try { return mirror(renderer, scene, camera); }
    finally { canal.value = false; }
  };
  if (!style.water && !glsl.water) return;
  Object.assign(m.uniforms,{uFine:shared.uFine,uBlood:shared.uBlood});
  m.fragmentShader = 'uniform float uFine,uBlood;\n'+m.fragmentShader
    .replace('uv+=slope*',`uv+=slope*mix(1.,${scalar(water.ripple ?? 1)},uFine)*`)
    .replace('colour=mix(deep,mirrored',`mirrored*=mix(vec3(1.),${rgb(water.mirror ?? [1,1,1])},uFine);
    colour=mix(deep,mirrored`)
    .replace('gl_FragColor=vec4(colour,1.);',`
      if(uFine>0.){
        vec3 base=colour;
        colour*=${rgb(water.tint ?? [1,1,1])}*${scalar(water.brightness ?? 1)};
        ${glsl.water ?? ''}
        colour=mix(base,colour,uFine);
      }
      gl_FragColor=vec4(colour,1.);`);
}

// Safari's engine on a computer (the Mac app too): macOS's drawing program can stop by itself. macOS starts it again within a moment and the game goes on, but what was made on the chip is gone: trees without leaves, no wheat, everything too dark.
// So the game is saved and the page loaded again on the same floor. After two times within a minute there is a message instead of a third try. A game for two ends with the page, so there the player is told first and nothing loads by itself.
const KEY = 'elevenfold-redraw', SPAN = 60000, PATIENCE = 20000, wait = ms => new Promise(ok => setTimeout(ok, ms)); let going = false, broken = false, answer = null;
const times = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]').filter(t => Date.now() - t < SPAN); } catch { return []; } };
// Phones with WebGPU do the same: iOS closes Safari's graphics process when memory is short. The second time within a minute the game takes WebGL, on a phone with the simplest picture, which needs less, until the tab is closed (CALM, read in view.js).
// Every other browser on a computer, and the program for Windows (Chrome's engine): Arnaud wants them to go on with WebGL by themselves too (2026-12-31). They do so the first time already: a graphics card or driver that WebGPU doesn't suit would only fail again, after one more long loading.
export const CALM = 'elevenfold-calm'; const again = PHONE ? 'close this page' : 'quit ElevenFold', TWICE = PHONE || WEBKIT;
function say(text, then = () => {}) {
  const box = document.createElement('p'); box.setAttribute('role', 'alert'); box.textContent = text;
  box.style.cssText = 'position:fixed;inset:0;z-index:99;margin:0;padding:12vh 12vw;display:grid;place-items:center;text-align:center;background:#071336;color:#ffeed0;font:600 24px/1.5 Figtree,system-ui,sans-serif'; document.body.append(box); answer = then;
}
async function drawAgain() {
  if (going) return; going = true; const was = times();
  // A page that is left while its modules still wait blocks the next one in Safari's engine, so the loading ends first, well (main.js gives out `quality` last of all) or badly. What never ends does no harm.
  if (TWICE) { for (const end = performance.now() + PATIENCE; !window.quality && !broken && performance.now() < end;) await wait(100); if (broken) await wait(500); }
  const two = window.coop?.on, mine = !two || window.coop.host ? ' Your game is saved.' : ''; try { window.save?.keep(true); } catch (e) { console.error(e); } if (two) window.auto = false;
  if (was.length > 1) return say(`The picture stopped several times in a row.${mine} Please ${again} and open it again.`);
  try { if (was.length || !TWICE) sessionStorage.setItem(CALM, '1'); sessionStorage.setItem(KEY, JSON.stringify([...was, Date.now()])); } catch { return say(`The picture stopped.${mine} Please ${again} and open it again.`); /* without a count it could go on for ever */ }
  if (two) return say(`The picture stopped, and the game for two ended with it.${mine} Press any key to load the floor again. Then choose Play as two to meet again.`, () => location.reload()); location.reload();
}
for (const e of ['keydown', 'pointerdown']) addEventListener(e, x => { if (!answer) return; x.preventDefault(); x.stopImmediatePropagation(); answer(); }, true); // from the start, so that it comes before the menu's own
for (const e of ['error', 'unhandledrejection']) addEventListener(e, () => { broken = !window.quality; }); document.getElementById('c').addEventListener('webglcontextlost', e => { if (WEBKIT || !(e instanceof WebGLContextEvent)) drawAgain(); }); // WebGPU sends the same event (gpu/gpu.js), but a plain one: with WebGL, phones and Chrome's engine get the picture back by themselves

// Phones: the next floor, or the same one again, loads in the same process as the page that is left, and Safari takes that page's memory back only when it comes to it. The two together went over what iOS allows a page (2,048 MB) and it closed the game,
// every time it was opened twice in one tab (iPhone 16 Pro, 30 December 2026). So a page that is left lets go by itself, at once, of all that is big: points, pictures, sounds. If the browser brings it back all the same, it loads anew.
const big = [], known = new WeakSet(), keep = x => { if (x && !known.has(x)) { known.add(x); big.push(new WeakRef(x)); } return x; };
export function empty() {
  const free = a => { try { a?.buffer?.transfer?.(0); } catch {} /* memory of a WebAssembly stays */ };
  for (const w of big.splice(0)) { const x = w.deref(); if (!x) continue; if (x.close) try { x.close()?.catch?.(() => {}); } catch {} else if (x.getChannelData) for (let i = 0; i < x.numberOfChannels; i++) free(x.getChannelData(i)); else free(x.array || x.data?.array); }
}
if (PHONE) {
  const late = (of, name) => { const own = of?.[name]; if (own) of[name] = function (...a) { if (this && this !== window) keep(this); /* the player for sounds */ const p = own.apply(this, a); p?.then?.(keep, () => {}); return p; }; };
  late(window, 'createImageBitmap'); late(window.BaseAudioContext?.prototype, 'decodeAudioData');
  for (const k of ['setAttribute', 'setIndex']) { const own = T.BufferGeometry.prototype[k]; T.BufferGeometry.prototype[k] = function (...a) { const x = a.at(-1); if (x?.isBufferAttribute || x?.isInterleavedBufferAttribute) keep(x); return own.apply(this, a); }; }
  T.BufferAttribute.prototype.onUploadCallback = function () { keep(this); }; // places of crowds
  let left = false; addEventListener('pagehide', () => { left = true; empty(); }); const back = () => { if (left && !document.hidden) location.reload(); }; addEventListener('pageshow', back); document.addEventListener('visibilitychange', back);
}
