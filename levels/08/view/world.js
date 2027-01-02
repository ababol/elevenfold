// The land of Bubble Trench: a road of lilac sand on the floor of a vanished sea, shells as big as houses, sponges, anemones, wrecks, dark pinnacles, one shaft of light after the other, and the castle's round wall far behind.
// Same shape as level 1's view/world.js: makeWorld() returns W with trees(), fell(), falls(), update() ... for view.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, rnd, clamp01, smooth} from './kit.js';
import {PHONE, FINE, shared, solid} from './mat.js';
import {split} from './parts.js';
import {M, still, many, relod} from './models.js';
import {loadGlb} from './glb.js';
import {inside} from './inside.js';
import {AREA_GLSL, LOOK, PLACES, weigh} from './areas.js';

// Keep the old seabed for comparisons.
let grass = new URLSearchParams(location.search).get('grass') === 'today' ? null : await import('./grass.js');
if (PHONE && !grass?.PHONE_GRASS) grass = null;
if (grass && !await grass.loadGrass()) grass = null; // the painting is lost: the floor without its plants

const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }, C = LOOK;
export const LAND = {from: -138, to: 330, water: -0.72};
export const NATURE = [];
const own = {};
export const LIGHTS = 34; // metres from one shaft of light to the next
const KELP = ['kelp-a', 'kelp-b'], SHELL = {'lilac shell': 'shell'}, SPONGES = ['sponge-a', 'sponge-b'], ANEMONES = ['anemone-a', 'anemone-c', 'anemone-b'];
export async function loadLand(onPart) {
  const lods = async (name, n, o) => { await loadGlb(Object.fromEntries(Array.from({length: n}, (_, i) => [name + (i ? '.' + i : ''), {url: `deep/${name}${i ? '.' + i : ''}.glb`, joints: false, ...o}])), '', onPart); for (let i = 1; i < n; i++) M[name].solid[i] = M[`${name}.${i}`].solid[0]; };
  await Promise.all([lods('shell', 2, {kinds: SHELL}), lods('wreck', 2), lods('kelp-tall', 2), lods('reef-a', 2, {kinds: {'*': 'rock'}}), lods('reef-b', 2, {kinds: {'*': 'rock'}}), loadGlb({...Object.fromEntries(['shell-small', 'pebbles', 'mast', 'ribs', 'way-in', 'spring-cover', ...SPONGES, ...ANEMONES].map(k => [k, {url: `deep/${k}.glb`, joints: false, kinds: SHELL}])), spring: {url: 'deep/spring.glb', kinds: SHELL}, 'kelp-a': {url: 'deep/kelp-a.glb'}, 'kelp-b': {url: 'deep/kelp-b.glb'}}, '', onPart).then(() => { for (const k of KELP) split(k, 'trunk', k + '-top', k + '-stump'); }),
    inside('deep/vault.glb', {near: 0.62, far: 0.9}).then(h => { own.hall = h; onPart?.(); })]);
}

/* ---------- shape of the ground: a flat road, dunes behind it, a wet shore in front ---------- */
const wave = (x, z) => Math.sin(x * 0.17 + 1) * Math.cos(z * 0.21 + x * 0.05) + 0.5 * Math.sin(x * 0.31 + z * 0.24);
export const SPOUTS = []; // where water pours into the canal, in rules px, for the sound
export const CANAL = {from: 2.3, to: 14, water: -0.3, bed: -1.5};
const shore = x => 0.16 * Math.sin(x * 0.83) + 0.11 * Math.sin(x * 2.1 + 1.3); // the lip of sand wanders a little
export function groundAt(x, z) { const y = land(x, z), cut = smooth(CANAL.from + shore(x), CANAL.from + 1.25 + shore(x), z) * (1 - smooth(CANAL.to - 0.3, CANAL.to + 0.9, z)); return y + (CANAL.bed - y) * cut; }
const land = (x, z) => smooth(-3.4, -9, z) * (0.62 + 0.55 * wave(x, z)) + smooth(-14, -50, z) * (2.2 + 1.6 * wave(x * 0.5, z * 0.4)) - smooth(9, 20, z) * 0.5;
// Sunlight broken by the water high above: slow bands of light, and one bright place under each shaft.
// Blend patterns, not clock rates. A change of rate after a long game would send
// the ripples racing across the sand. Only the approach to the lair needs both.
const caustic = FINE ? `
  float net=0.;
  if(uFine<1.) net=(1.-uFine)*seaNet(p,t);
  if(uFine>0.) net+=uFine*seaNet(p,.22*t);` : 'float net=seaNet(p,t);';
export const LIGHT_GLSL = `uniform vec4 uShaft,uTrenchMood,uSunset;
vec3 placeLight(float x){vec3 c=vec3(1.);${Object.values(PLACES).map(([a, b, c]) => `c=mix(c,vec3(${c}),smoothstep(${a - 4}.,${a + 4}.,x)*(1.-smoothstep(${b - 4}.,${b + 4}.,x)));`).join('')}return c;}
float seaNet(vec2 p,float t){vec2 q=p*1.5+.7*vec2(sin(p.y*1.3+t*.5+cos(p.x*1.7)),cos(.84*p.x-t*.42+sin(1.6*p.y)));float w=sin(q.x+.52*q.y+t*.3)+cos(q.y-.65*q.x-t*.23)+.62*cos(1.7*q.y+q.x+t*.36);return 1.-smoothstep(.0,.34,abs(w));}
vec3 seaLight0(vec3 w,float t,float night){vec2 p=w.xz+w.y*vec2(.46,-.23);float n=sin(p.x*.55+cos(p.y*.9)+.34*sin(p.y*1.6))+cos(p.y*.47+p.x*.29);
  float s=1.-smoothstep(1.4,8.5,abs(mod(w.x+w.y*.4+w.z*.1,${LIGHTS}.)-${LIGHTS / 2}.));
  // The axis at the playing lane is the same one as in the surface view.
  float pool=1.-smoothstep(.75,6.6,abs(w.x-uShaft.y-w.y*uShaft.x));
  s=mix(s,pool,uShaft.w);
  vec3 c=mix(vec3(.80,.84,.98),vec3(1.12,1.10,1.10),smoothstep(-1.6,1.5,n));${caustic}
  vec3 ray=uSunset.rgb*uSunset.rgb;
  c+=mix(vec3(.16,.34,.44),.62*ray,uSunset.w)*net*smoothstep(-.6,1.4,n);
  // Reuse the moving net inside the pool and across the ripples in the sand.
  c+=uShaft.w*(vec3(.11,.092,.13)*net+pool*mix(vec3(.006,.43,.28),.59*ray,uSunset.w)*(.68+.74*net+.12*n));
  return mix(c*mix(vec3(.88,.92,1.05),vec3(1.22,1.2,1.16),s),vec3(1.),night*.6);}
vec3 seaLight(vec3 w,float t,float night){return seaLight0(w,t,night)*placeLight(w.x);}`;
// Keep the grain, shadows and moving specular reflections of each material.
// The wrecks catch copper light in the day. Kelp keeps its green at depth.
function reefLight(tag) {
  if (tag === 'soft' || tag === 'tall') return `
    if(ki==0){
      vec3 a=outgoingLight;
      float leaf=smoothstep(-.05,.08,diffuseColor.g-diffuseColor.r);
      vec3 jade=vec3(.52*a.r+.24*a.g,.89*a.g+.11*a.b,.45*a.b);
      vec3 green=mix(vec3(a.r,1.56*a.g,.72*a.b),vec3(.42*a.r+.12*a.b,1.2*a.g+.58*a.b+.19*a.r,.68*a.b),uTrenchMood.y);
      outgoingLight+=leaf*(uTrenchMood.z*(jade-a)+uTrenchMood.x*(green-a));
    }else outgoingLight*=1.+uTrenchMood.z*vec3(.49,.44,.03);`;
  if (tag !== 'sea') return '';
  return `
    if(uTrenchMood.z>0.){
      vec3 a=outgoingLight;
      if(ki==19){
        vec3 pearl=vec3(1.11*a.r+.47*a.b,1.15*a.g+.20*a.b,.39*a.b+.24*a.g);
        outgoingLight=mix(a,pearl,uTrenchMood.z);
      }else if(ki==5 || ki==9 || ki==0){
        outgoingLight*=1.+vec3(.38,.37,-.29)*uTrenchMood.z;
      }
    }`;
}
export const sunken = (tag, more = '') => solid({tag, patch: s => {
  s.uniforms.uTime = shared.uTime;
  s.uniforms.uTrenchMood = shared.uTrenchMood;
  s.fragmentShader = s.fragmentShader.replace('void main() {', LIGHT_GLSL + '\nvoid main() {')
    .replace('#include <opaque_fragment>', `outgoingLight*=seaLight(vWP,uTime,uNight);${more}${reefLight(tag)}
      if(uSunset.w>0.){
        float rim=smoothstep(.48,1.,.75*normal.y-.79*normal.x);
        float tip=smoothstep(.35,4.,vWP.y);
        float strength=mix(.29,.026,smoothstep(13.,20.,-vWP.z));
        outgoingLight+=uSunset.rgb*uSunset.rgb*(strength*uSunset.w*rim*tip);
      }
      #include <opaque_fragment>`);
}});
const GROUND = `${AREA_GLSL}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float inTown(float x){return smoothstep(uTownL-.05,uTownL+.05,x)*(1.-smoothstep(uTownR-.05,uTownR+.05,x));}
vec3 dt(float l,vec2 p){vec3 t=texture(uDetail,vec3(p,l)).rgb;return vec3(t.rg*2.-1.,t.b*2.);}
vec3 slab(vec2 p,vec2 size,float shift,out float gap){float r=floor(p.y/size.y);vec2 q=vec2(p.x/size.x+mod(r,2.)*shift,p.y/size.y);vec2 f=fract(q),id=floor(q);float e=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);gap=smoothstep(.012,.05,e+(vn(p*9.)-.5)*.02);return vec3(h21(id+3.),h21(id+9.),e);}
// Ripples left by the sea, broken shell, darker hollows
vec3 sand(vec2 p,out vec3 g){float a=vn(p*.21)*.65+vn(p*.9+7.)*.35;vec2 r=p*vec2(1.,2.3)+vec2(vn(p*.6)*2.2,vn(p*.5+4.)*1.8);float w=sin(r.y*5.2+r.x*.8);g=vec3(.0,cos(r.y*5.2+r.x*.8)*.30,1.)*(.35+.65*vn(p*.35+2.));vec3 d=dt(9.,p*.4);g.xy+=d.xy*.35;vec3 c=mix(${lin(C.sand[0])},${lin(C.sand[1])},smoothstep(.2,.8,a));c=mix(c,${lin(C.sand[2])},smoothstep(.60,.95,vn(p*.27+31.))*.5);c*=mix(.86,1.08,w*.5+.5)*mix(.82,1.1,d.z*.5);
 vec2 id=floor(p*5.),f=fract(p*5.)-.5;float k=h21(id);vec2 o=(vec2(h21(id+5.),h21(id+8.))-.5)*.5;float e=length((f-o)*vec2(1.,1.5+k));c=mix(c,mix(${lin('#f6ece6')},${lin('#a895d6')},h21(id+2.)),step(.86,k)*smoothstep(.17,.12,e));return mix(c,${lin(C.sand[3])},smoothstep(-9.,-34.,p.y)*.75);}
vec3 pave(vec2 p,float s,out vec3 g,out float rough){float gap;rough=.95;if(s<.5)return sand(p,g)*1.05;
 if(s<1.5){vec3 q=slab(p.yx,vec2(9.,.34),.37,gap);g=dt(4.,vec2(p.y*.55+q.x*7.,p.x*.55));rough=.75;return mix(${lin('#241c33')},mix(${lin('#6d4b44')},${lin('#9a7160')},q.x)*g.z*.95,gap);}
 if(s<2.5){vec3 q=slab(p,vec2(1.05,.58),.5,gap);g=dt(2.,p*.5+q.xy*5.);rough=.8;return mix(${lin(C.stone[2])},mix(${lin(C.stone[0])},${lin(C.stone[1])},q.x)*g.z*1.05,gap);}
 vec3 q=slab(p,vec2(.875),0.,gap);vec2 id=floor(p/.875),f=abs(fract(p/.875)-.5)*.875;float k=mod(id.x+id.y,2.);g=dt(2.,p*.45+q.xy*3.);rough=mix(.42,.36,k);float in_=smoothstep(.02,.0,abs(f.x+f.y-.40)-.012);vec3 c=mix(mix(${lin('#e8dce0')},${lin('#cfc0d0')},q.x),mix(${lin('#4a55a0')},${lin('#6a78c0')},q.y),k*.7)*mix(1.,g.z,.55);c=mix(c,${lin('#d8a860')},in_*(1.-k)*.8);return mix(${lin('#4d3a58')},c,gap);}
`;

export function makeWorld(scene, sky) {
  const W = {place:new T.Group()}; scene.add(sky.mesh, W.place);
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  /* ---------- ground ---------- */
  const xs = [], zs = []; for (let x = LAND.from; x <= LAND.to; x += 1.3) xs.push(x); for (let z = -110; z < -30; z += 7) zs.push(z); for (let z = -30; z < -12; z += 1.6) zs.push(z); for (let z = -12; z < 14; z += 0.75) zs.push(z); for (let z = 14; z <= 44; z += 4) zs.push(z); for (let i = 0; i <= 8; i++) zs.push(CANAL.from - 0.28 + i * 0.22); zs.push(CANAL.to - 0.3, CANAL.to, CANAL.to + 0.4, CANAL.to + 0.9); zs.sort((a, b) => a - b);
  const gp = [], gi = []; for (const z of zs) for (const x of xs) gp.push(x, groundAt(x, z), z);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { /* column by column: a stretch of road is one run of the list */ const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  shared.uTrenchMood = {value: new T.Vector4()};
  shared.uSunset = {value: new T.Vector4(1,1,1,0)};
  shared.uShore = {value: 0};
  W.cabins = new Float32Array(8);
  W.gates = new Float32Array(4);
  shared.uTrenchGates = {value: W.gates};
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.55}), 'trenchground', s => {
    s.uniforms.uCabins = {value: W.cabins};
    s.fragmentShader = 'uniform vec4 uCabins[2];uniform float uShore;\n' + s.fragmentShader;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uDetail;varying vec3 vW;uniform float uTime,uTownL,uTownR,uStage,uFrom,uSpread,uNight;vec3 gN;float gR;${GROUND}${LIGHT_GLSL}`).replace('#include <color_fragment>', `
      vec2 q=vW.xz;float it=inTown(q.x),mid=it*smoothstep(-1.95,-1.9,q.y)*(1.-smoothstep(1.92,1.97,q.y));vec3 g1,g2;float ro;
      vec3 gc=sand(q,g1);gN=vec3(g1.xy,0.);gR=.96;if(mid>0.){vec3 rc=pave(q,abs(q.x)<uSpread?uStage:uFrom,g2,ro);gc=mix(gc,rc,mid);gN=mix(gN,vec3(g2.xy,0.),mid);gR=mix(gR,ro,mid);}
      // wet towards the water: darker, and it shines
      float wet=smoothstep(.02,-.26,vW.y)*smoothstep(1.,2.,q.y);gc=mix(gc,gc*${lin(C.wet)}*2.1,wet*.85);gR=mix(gR,.30,wet);gN*=1.-.6*wet;
      float curb=it*step(.5,uStage)*smoothstep(.10,.07,min(abs(q.y+1.86),abs(q.y-1.86)))*smoothstep(.006,.03,abs(fract(q.x/2.4)-.5)*2.4-.02);gc=mix(gc,${lin('#2a2440')},curb*.92);gR=mix(gR,.45,curb);
      // Violet troughs in the sand at the camp. Retain the local colours
      // further along the trench and the grain of each block in town.
      float sandBed=1.-smoothstep(59.,71.,abs(q.x));
      vec3 floorTone=mix(vec3(.88,.81,.94),vec3(.722,.573,.856),sandBed);
      floorTone*=1.+.38*g1.y;
      vec3 tileTone=mix(vec3(.59,.57,.65),vec3(.94,.912,.965),smoothstep(.043,.16,gc.g));
      gc*=mix(vec3(1.),mix(floorTone,tileTone,mid),uShaft.w);
      gc*=seaLight(vW,uTime,uNight);
      // Narrower than the broad pool on the dunes. Pick out ripple crests
      // without raising the shadow in each joint or lighting the walkers.
      float gap=abs(q.x-uShaft.y);
      float caustic=(1.-smoothstep(.42,3.8,gap))*(.8+.2*sin(q.x*4.+q.y*6.+uTime*.36));
      gc*=1.+mix(vec3(-.053,.56,.27),.61*uSunset.rgb,uSunset.w)*uShaft.w*caustic;
      gc*=1.+vec3(.46,-.064,-.29)*uSunset.w*smoothstep(.033,.22,gc.g);
      diffuseColor.rgb=gc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,gN.y,0.)).xyz*.5);');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight*=1.+uTrenchMood.z*vec3(.07,-.36,-.16);
      if(uTrenchMood.x>0.){
        // The last daylight drains from the paving, leaving only local
        // light under the cabin windows and just inside the gate.
        vec3 shade=mix(vec3(.54,.46,.59),vec3(1.24,1.08,.87),uTrenchMood.w);
        shade=mix(shade,vec3(.85,.43,.55),uTrenchMood.y);
        float hot=smoothstep(.15,.55,outgoingLight.g);
        shade*=1.-vec3(.64,.59,.35)*hot*uTrenchMood.w*(1.-uTrenchMood.y);
        // A narrow strip of reflected skylight on the sand behind the lane
        // separates boots and dark clothing from the shadows under the hulls.
        float bank=1.-smoothstep(1.1,4.2,abs(q.y+3.1));
        shade=mix(shade,vec3(1.19,1.31,1.47),bank*(.77-.33*hot));
        shade*=1.-vec3(.01,.32,.16)*uTrenchMood.y*smoothstep(-2.,.36,q.y);
        vec4 dx=q.x-uCabins[0], dx2=q.x-uCabins[1];
        vec4 dd=min(dx*dx,dx2*dx2);
        vec2 pair=min(dd.xy,dd.zw);
        float dz=(q.y+1.88)*.74;
        float cabin=max(0.,1.-.125*(min(pair.x,pair.y)+dz*dz));
        float gate=max(0.,1.-.21*(gateDistance2(q.x)+(q.y-1.42)*(q.y-1.42)));
        float spill=(1.03*cabin*cabin+.69*gate*gate)*(1.-.76*uTrenchMood.y)*(1.-.86*uTrenchMood.w);
        vec3 lane=outgoingLight*shade+vec3(1.,.51,.19)*spill*gc;
        outgoingLight=mix(outgoingLight,lane,uTrenchMood.x);
      }
      // The sand behind the walkers holds the last light longer than
      // the shaft. Keep the grout, deep hollows and cast shadows dark.
      float shore=(1.-smoothstep(2.4,6.8,abs(q.y+1.65)))*smoothstep(.028,.16,gc.g);
      outgoingLight*=1.+uShore*shore*vec3(.69,.78,.62);
      #include <opaque_fragment>`);
  })); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; scene.add(ground); // after what stands on it
  W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // there is no meadow here
  // what view.js asks for and this land doesn't have
  W.grass = {geometry: {}}; W.water = {material: {uniforms: Object.fromEntries(['fogColor', 'deep', 'shallow', 'glint'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})} /* the shared view lights a pond: there is none here, only the canal */; W.farMats = []; W.far = new T.Group();
  W.hall = own.hall; scene.add(W.hall.group); W.hall.group.userData.rear3 = true; /* the great vault stands wholly behind the road: core/view/backdrop.js */ shared.uMoss.value.set(C.grown);

  /* ---------- what grows and lies here ---------- */
  const chunks = [], plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) { if (!list.length) continue; const g = many(name, list, o.lod || 0, {shadow: o.shadow, solid: o.solid}); if (o.layer) g.traverse(m => m.layers.set(o.layer)); scene.add(g); chunks.push({g, x: cx, r: o.r || 90, wild: !!o.wild, fine: !!o.fine}); } }, put = (o, name, e) => (o[name] ||= []).push(e);
  const seaMat = sunken('sea'), farMat = sunken('far', `outgoingLight*=${lin('#8fa0d8')};`);
  seaMat.userData.whole = false; // the great shells lie on both sides of the line (core/view/backdrop.js): a wreck in it hid their lips
  const tall = sunken('tall'); tall.side = T.DoubleSide; { const base = tall.onBeforeCompile; tall.onBeforeCompile = s => { base(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float o_=instanceMatrix[3].x,h_=max(0.,position.y);transformed.x+=.0065*h_*h_*(sin(uTime*.55+o_*.7-h_*.22)+.35*sin(uTime*1.1+o_-h_*.5));}\n#endif'); }; } // long kelp leans to and fro as a whole
  const GAPS = [[218, -58, 3.9, 1.35, 0.2], [246, -59, 3.2, 1.35, 3.2]]; // where chance left the far row open and the sky showed through, seen from the camera's place in the boss fight: [x, z, size, height, turn]
  for (let cx = LAND.from; cx < LAND.to; cx += 24) { // pinnacles in three rows that fade into the blue, a bed of great shells before them
    const near = {}, mid = {}, far = {}, shells = {}, small = {}, fans = {}, kelp = {}, nest = weigh('nest', cx + 12), deep = weigh('deep', cx + 12);
    // [row, how many, chance, nearest z, depth, y, size, more size]: the wide reef and the split tower in turn
    for (const [row, n, chance, z, deeper, y, s, more, k] of [[near, 2, 0.35 + deep * 0.6 - nest * 0.35, -18, 3, -0.9, 0.55, 0.4, 0], [mid, 3, 1, -26, 7, -0.4, 1.0, 0.7, 10], [far, 4, 1, -43, 17, 1, 1.7, 1.2, 20]])
      for (let i = 0; i < n; i++) if (rnd(i, cx + k + 1) < chance) put(row, rnd(i, cx + k + 6) < 0.5 ? 'reef-a' : 'reef-b', {x: cx + (i + 0.15 + rnd(i, cx + k + 2) * 0.7) * 24 / n, z: z - rnd(i, cx + k + 3) * deeper, y, s: s + rnd(i, cx + k + 4) * more, tall: 0.95 + rnd(i, cx + k + 5) * 0.4, turn: (rnd(i, cx + k + 7) < 0.5 ? 0 : 3.14) + (rnd(i, cx + k + 8) - 0.5) * 0.8});
    for (const [x, z, s, tall, turn] of GAPS) if (x >= cx && x < cx + 24) put(far, 'reef-a', {x, z, y: 1, s, tall, turn});
    { const x = cx + 5 + rnd(cx, 30) * 14, z = -10.2 - rnd(cx, 31) * 2.2, s = 1.1 + rnd(cx, 32) ** 2 * 0.95; put(shells, 'shell', {x, z: z - s, y: groundAt(x, z) - 0.8 * s, s, turn: (rnd(cx, 33) < 0.5 ? 0 : Math.PI) + (rnd(cx, 34) - 0.5) * 1.1, tilt: 0.05}); }
    for (let i = 0; i < 5; i++) { const x = cx + (i + 0.2 + rnd(i, cx + 80) * 0.6) * 4.8, s = 0.75 + rnd(i, cx + 81) * 1.5, z = -6.8 - s * 1.7 - rnd(i, cx + 82) * 1.5; if (weigh('shells', x) > 0.5) put(shells, 'shell', {x, z, y: groundAt(x, z) - 0.7 * s, s, turn: rnd(i, cx + 83) * 6.28, tilt: (rnd(i, cx + 84) - 0.5) * 0.5}); }
    for (let i = 0; i < 3; i++) { const x = cx + (i + rnd(i, cx + 40)) * 8, z = -5.6 - rnd(i, cx + 41) * 4.2, big = i === 1, s = big ? 0.24 + rnd(i, cx + 42) * 0.22 : 0.45 + rnd(i, cx + 42) * 0.5; put(big ? small : fans, big ? 'shell' : 'shell-small', {x, z, y: groundAt(x, z) - (big ? 0.6 : 0.12) * s, s, turn: big ? rnd(i, cx + 43) * 6.28 : (rnd(i, cx + 43) - 0.5) * 2, tilt: 0.1}); }
    for (let i = 0; i < 9; i++) { const x = cx + (i % 3 + rnd(i, cx + 51)) * 8, z = -8.5 - rnd(i, cx + 52) * 5; if (rnd(i, cx + 50) >= (i < 3 ? 0.4 : 0) + weigh('kelp', x) * (i < 3 ? 0.6 : 0.95)) continue; put(kelp, 'kelp-tall', {x, z, y: groundAt(x, z) - 0.2, s: 0.48 + rnd(i, cx + 53) * 0.3, turn: (rnd(i, cx + 54) - 0.5) * 1.6 + (i % 2) * 3.14}); }
    plant(near, cx + 12, {shadow: true, r: 55, wild: true, solid: seaMat}); plant(mid, cx + 12, {r: 72, lod: 1, solid: farMat}); plant(far, cx + 12, {r: 95, lod: 1, solid: farMat}); plant(shells, cx + 12, {r: 55, shadow: true, wild: true, solid: seaMat}); plant(small, cx + 12, {r: 42, lod: 1, shadow: true, wild: true, fine: true, solid: seaMat}); plant(fans, cx + 12, {r: 42, shadow: true, wild: true, fine: true, solid: seaMat}); plant(kelp, cx + 12, {r: 60, shadow: true, wild: true, solid: tall});
  }
  // Sponges and anemones in groups with calm sand between them
  // phones: the far ones sway more slowly. There they are in the stored picture of the far land (core/view/backdrop.js), and at the full speed their long leaves showed at two places at once
  const soft = sunken('soft'); soft.side = T.DoubleSide; { const base = soft.onBeforeCompile; soft.onBeforeCompile = s => { base(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec3 o_=instanceMatrix[3].xyz;float h_=max(0.,position.y),t_=uTime${PHONE ? '*(o_.z<-7.?.35:1.)' : ''};transformed.xz+=vec2(.10,.05)*h_*uWind*2.*(sin(t_*.9+o_.x*.9+position.x*3.)+.5*sin(t_*1.7+o_.z*2.+position.z*4.));}\n#endif`); }; }
  for (let cx = LAND.from; cx < LAND.to; cx += 12) {
    const back = {}, stiff = {}, bank = {}, stones = {}, group = (o, names, n, x0, z0, wx, wz, s, k) => { for (let i = 0; i < n; i++) { const a = 2.4 * i + k, r = Math.sqrt((i + 0.4) / n), x = x0 + Math.cos(a) * r * wx, z = z0 + Math.sin(a) * r * wz; if (PHONE && grass?.replaces(x) && o !== stones) continue; put(o, names[i % names.length], {x, z, y: groundAt(x, z) - 0.04, s: s * (1.25 - i / n * 0.6) * (0.85 + rnd(i, k) * 0.3), turn: a}); } };
    for (let i = 0; i < 2; i++) { const k = cx * 5 + i * 13, x = cx + (i + rnd(i, cx + 60)) * 6, z = -4.4 - rnd(i, cx + 61) * 2.4; group(stiff, SPONGES, 4, x, z, 0.95, 0.6, 0.72 + rnd(i, cx + 62) * 0.35, k); group(back, ANEMONES, 8, x + 1.4 - rnd(i, cx + 63) * 2.8, z + 0.55, 1.5, 0.5, 0.75, k + 3); }
    for (let i = 0; i < 3; i++) { const k = cx * 7 + i * 17, x = cx + (i + rnd(i, cx + 85)) * 4, z = -6.4 - rnd(i, cx + 86) * 3; if (weigh('coral', x) < 0.5) continue; group(stiff, SPONGES, 5, x, z, 1.5, 0.8, 1.35 + rnd(i, cx + 87) * 0.9, k); group(back, ANEMONES, 9, x + 1.2, z + 1.5, 2, 0.6, 1.25, k + 5); }
    for (let i = 0; i < 2; i++) { const x = cx + (i + rnd(i, cx + 70)) * 6, z = i ? 1.35 : -2.5 - rnd(i, cx + 71); put(stones, 'pebbles', {x, z, y: groundAt(x, z) - 0.02, s: 0.7 + rnd(i, cx + 72) * 0.6, turn: rnd(i, cx + 73) * 6.28}); }
    if (rnd(cx, 64) < 0.5) group(bank, ['anemone-b'], 6, cx + rnd(cx, 65) * 12, 15.6, 1.6, 0.3, 0.5, cx + 2); // low things only: nothing may hide the road
    plant(stones, cx + 6, {r: 32, wild: true, fine: true, solid: seaMat}); plant(back, cx + 6, {r: 36, wild: true, fine: true, solid: soft}); plant(stiff, cx + 6, {r: 38, wild: true, shadow: true, solid: seaMat}); plant(bank, cx + 6, {r: 30, fine: true, solid: soft, layer: 1});
  }
  /* ---------- the canal: opal water from the warm springs, with a shore of wet sand. On layer 1: the mirror leaves it out ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'silver', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: CANAL.from - 0.35, nearZ: CANAL.to + 0.9, y: CANAL.water, own: false, most: [960, 640]}); canal.uniforms.style.value.x = 1.02; canal.uniforms.style.value.z = 0.9; canal.mesh.renderOrder = 1; canal.mesh.layers.set(1); scene.add(canal.mesh); ground.layers.set(1);
  // Keep the reflections long but let the gaps between them go dark.
  canal.uniforms.uTrenchMood = shared.uTrenchMood;
  canal.mesh.material.fragmentShader = 'uniform vec4 uTrenchMood;\n' + canal.mesh.material.fragmentShader.replace('gl_FragColor=vec4(colour,1.);', `
    vec3 glass=mix(vec3(.59,.68,.62),vec3(1.03,.97,.92),uTrenchMood.w);
    glass=mix(glass,vec3(.72,.72,.74),uTrenchMood.y);
    colour*=mix(vec3(1.),glass,uTrenchMood.x);
    colour.r+=uTrenchMood.z*.88*colour.r;
    gl_FragColor=vec4(colour,1.);`);
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 0.5 + Math.random() * 1.2; canal.ripple(x + (Math.random() - 0.5) * 24, 3.4 + Math.random() * 5, 0.25 + Math.random() * 0.3); } };
  /* ---------- landmarks: wrecks with lit windows, ribs of buried ships, the hatch she came through ---------- */
  const marks = W.marks = [], mark = (name, x, z, o = {}) => { const g = still(name, 0, {solid: o.mat || seaMat}); g.position.set(x, groundAt(x, z) - (o.sink || 0), z); g.rotation.set(0, o.turn || 0, o.tilt || 0); g.scale.setScalar(o.s || 1); scene.add(g); marks.push({g, x, wild: !!o.wild}); return g; };
  for (const [x, z, s, t, r] of [[-26, -13, 1, 0.2, 0.05], [98, -12.5, 0.95, -0.2, 0.08], [151, -12, 1.1, 0.25, 0.1], [166, -13.5, 1.3, 3.0, -0.07], [182, -12.2, 1.05, 0.3, -0.12], [262, -14, 1.2, -0.15, 0.05], [289, -13.5, 1.1, 2.9, 0.07]]) mark('wreck', x, z, {s: s * 0.88, turn: t, tilt: r, sink: 1.4 * s, wild: true});
  for (const [x, z, t, s] of [[66, -5.4, 0.1, 0.9], [131, -6, 0.3, 1], [154, -6.4, -0.2, 0.95], [173, -5.8, 0.35, 1.05], [187, -5.6, -0.2, 0.85], [240, -6, 0.15, 1], [292, -5.8, 0.25, 0.95]]) mark('mast', x, z, {s, turn: t, sink: 0.15, wild: true});
  for (let i = 0; i < 17; i++) { const x = -34 + i * 20 + rnd(i, 90) * 9; mark('ribs', x, i % 3 ? -3.1 - rnd(i, 91) * 1.2 : -7.5, {s: 0.75 + rnd(i, 92) * 0.55, turn: (rnd(i, 93) - 0.5) * 0.7, sink: 0.36, wild: true}); }
  mark('way-in', -54, 0); // the cargo hatch of the wreck above the floor below, where Sella came in
  for (const [x, z, t, k] of [[-63.2, -1, 1.57, 2.2], [-66.2, -9, 1.2, 2.6], [-70.2, 5, 1.7, 2.2], [304, -7, -1.3, 2.4], [310, 2, -1.6, 2.2], [299, -20, -0.6, 2.8]]) mark('reef-a', x, z, {turn: t, s: k * 0.55, sink: 1.2});

  /* ---------- kelp that can be cut stands along the road. Inside the town it moves behind its wall ---------- */
  const D = new T.Object3D(), kindOf = o => KELP[/teal|pink/.test(o.kind) ? 1 : 0], road = {}; for (const k of KELP.flatMap(k => [k, k + '-stump'])) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true, solid: soft}); scene.add(road[k]); }
  const sizeOf = i => 0.9 + rnd(i, 61) * 0.22, treeZ = (x, r) => (x > ARENA ? -6.2 : -3.3) - r * 2.6;
  let grown = {}, stood = [0, 1e4]; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : ''), inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; D.position.set(X(o.x), 0, inn ? -12.6 - r * 3 : treeZ(o.x, r)); D.position.y = groundAt(D.position.x, D.position.z) - 0.08; D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only what is in the picture
  // Cut kelp tips over its stump and sinks slowly, as if there were still water round it.
  const falling = []; W.fell = (o, i, side) => { const k = kindOf(o) + '-top', g = new T.Group(), m = still(k, 0, {solid: soft}), r = rnd(i, 60), z = treeZ(o.x, r), s = sizeOf(i); m.rotation.y = r * 6.28; g.add(m); g.position.set(X(o.x), groundAt(X(o.x), z) - 0.08 + M[k].pivot[1] * s, z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = smooth(0, 1.6, f.t); f.g.rotation.z = -f.side * 0.78 * k; f.g.position.y = f.y + 0.5 * k - Math.max(0, f.t - 1.5) ** 2 * 1.1; if (f.t > 3.9) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- the air: a little blue between the rows, shafts of light, plankton and small bubbles in them ---------- */
  const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}', ADD = {blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
  // The old fixed shafts still light the title, the lair and the night.
  const slope = new T.Vector4();
  shared.uShaft = {value: slope};
  const shaftU = {uTime: shared.uTime, c: {value: new T.Color(C.shaft)}, a: {value: 1}};
  const shaftMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, ...ADD, uniforms: shaftU,
    vertexShader: `
      varying vec2 u;
      varying float k;
      void main(){
        u=uv;
        k=modelMatrix[3].x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float uTime,a;
      uniform vec3 c;
      varying vec2 u;
      varying float k;
      ${NOISE}
      void main(){
        float e=smoothstep(0.,.3,u.x)*smoothstep(1.,.7,u.x);
        float rib=.62+.5*n(vec2(u.x*6.+k,uTime*.16));
        gl_FragColor=vec4(c,e*rib*smoothstep(0.,.35,u.y)*smoothstep(1.,.8,u.y)*(.85+.15*sin(uTime*.31+k))*a);
      }`});
  const shafts = [];
  for (let g = 0; g < 2; g++) for (const [dx, w] of [[0, 4.6], [1.9, 0.5], [-2.1, 0.8], [0.8, 1.5]]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, 30), shaftMat);
    m.userData = {at: LIGHTS * (g + 0.5) + dx, z: -8.6 + dx * 0.3};
    m.rotation.z = 0.4; m.renderOrder = 4; m.layers.set(1); m.frustumCulled = false; scene.add(m); shafts.push(m);
  }
  const gold = new T.Color('#ffb842'), blood = new T.Color('#ff2915');
  W.air = (x, n, day, lit) => {
    const sun = n.shaft ?? 1, red = n.red || 0, warm = n.warm || 0;
    shaftU.c.value.set(C.shaft).lerp(gold, warm).lerp(blood, 1 - sun);
    shaftU.a.value = ((0.05 + 0.26 * day) * sun + 0.36 * red) * (1 - lit);
    const angle = .4 * sun - .46 * (n.rise || 0);
    for (const m of shafts) {
      const u = m.userData, L = LIGHTS * 2, k = Math.round((x - u.at) / L);
      m.visible = lit < 1;
      m.position.set(u.at + k * L - 3, 8, u.z); m.rotation.z = angle;
    }
  };
  { const N = 210, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, 0.3 + rnd(i, 2) * 8, -12 + rnd(i, 3) * 13], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, high: {value: 720}}, vertexShader: 'uniform float uTime,uCam,uNight,high;varying float a,ring;void main(){vec3 p=position;float k=p.x*7.3;ring=step(.66,fract(k*3.7));p.x=mod(p.x+uTime*.12*(1.-ring)+sin(uTime*mix(.3,1.4,ring)+k)*mix(.5,.12,ring)-uCam+25.,50.)-25.+uCam;p.y=mod(p.y+uTime*mix(-.05,.55+.3*fract(k),ring),8.4)+sin(uTime*.4+k)*.2*(1.-ring);vec4 m=modelViewMatrix*vec4(p,1.);a=mix(.35+.65*smoothstep(.0,.9,sin(uTime*.9+k*3.)*.5+.5),.75,ring)*(1.-smoothstep(20.,25.,abs(p.x-uCam)))*smoothstep(8.4,7.4,p.y);gl_Position=projectionMatrix*m;gl_PointSize=mix(mix(.045,.075,uNight),.10+.12*fract(k*1.9),ring)*(.6+.8*fract(k))*high/-m.z*1.6;}',
      fragmentShader: 'varying float a,ring;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float dot_=1.-smoothstep(.2,1.,d),rim=smoothstep(.55,.85,d)*smoothstep(1.,.9,d)+.9*(1.-smoothstep(.0,.2,length(gl_PointCoord-vec2(.36,.32))));gl_FragColor=vec4(mix(vec3(.45,.95,1.1),vec3(.62,.86,1.15),ring),a*mix(dot_,rim*.75,ring));}'})); W.motes.frustumCulled = false; W.motes.renderOrder = 5; W.motes.layers.set(1); scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => {
    for (const c of chunks) { const d = Math.abs(c.x - x); c.g.visible = d < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r) && !(c.wild && hidden(c.x)); }
    for (const m of marks) { const d = Math.abs(m.x - x); m.g.visible = d < 80 && !(m.wild && hidden(m.x)); relod(m.g, (d < 32 ? 0 : 1) + coarse); }
  };
  W.mirror = (renderer, c) => { c.updateMatrixWorld(); return canal.mesh.visible && canal.mirror(renderer, scene, c); };
  grass?.plant(W, scene, groundAt, treeZ, xs, zs, LIGHT_GLSL);
  return W;
}
