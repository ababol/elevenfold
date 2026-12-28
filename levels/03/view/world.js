// The land of The Breathing Wood: road and moss, giant cedars in the mist, ferns, bellows towers, shafts of light, and the castle's round wall far behind.
// makeWorld() returns W with trees(), fell(), falls(), update() ... for core/view/view.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, S, rnd, lerp, clamp01, smooth} from './kit.js';
import {PHONE, FINE, shared, solid, leaves} from './mat.js';
import {split} from './parts.js';
import {M, still, many, relod} from './models.js';
import {loadGlb} from './glb.js';
import {inside} from './inside.js';
import {AREA_GLSL, FINE as palette, LOOK, weigh} from './areas.js';

// Keep the old floor available without loading the painting.
let grass = new URLSearchParams(location.search).get('grass') === 'today' ? null : await import('./grass.js');
if (PHONE && !grass?.PHONE_GRASS) grass = null;
if (grass && !await grass.loadGrass()) grass = null; // the painting is lost: the floor without its plants

const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }, C = LOOK;
export const LAND = {from: -138, to: 330, water: -0.72, cast: 4.9};
export const NATURE = ['rock-a', 'rock-b', 'rock-c', 'cliff-a'];
const own = {still: false}, FERN = {kinds: {'*': 'leafy'}, joints: false}, BARK = {tint: {'wet bark': C.bark}, kinds: {'wet bark': 'bark', cambium: 'bark', lichen: 'bark'}, joints: false};
const SMALL = ['small-a', 'small-b'];
export async function loadLand(onPart) {
  const lods = async (name, n, o) => { await loadGlb(Object.fromEntries(Array.from({length: n}, (_, i) => [name + (i ? '.' + i : ''), {url: `wood/${name}${i ? '.' + i : ''}.glb`, ...o}])), '', onPart); for (let i = 1; i < n; i++) M[name].solid[i] = M[`${name}.${i}`].solid[0]; };
  await Promise.all([lods('cedar', 3, BARK), lods('fern', 2, FERN), lods('pump', 2, {joints: false}), loadGlb({grate: {url: 'wood/grate.glb', kinds: {'*': 'enamel'}}, feather: {url: 'wood/feather.glb', joints: false}}, '', onPart), loadGlb({'small-a': {url: 'wood/small-a.glb', kinds: {'cedar wood': 'bark'}}, ...Object.fromEntries(['fern-a', 'fern-b', 'fern-c', 'flower', 'vine', 'log', 'moss', 'way-in', 'canal', 'spill', 'lily'].map(k => [k, {url: `wood/${k}.glb`, joints: false, ...(k === 'log' ? {kinds: {'*': 'bark'}} : k === 'canal' || k === 'spill' ? {kinds: {masonry: 'stone', alloy: 'iron'}} : {})}])), 'small-b': {url: 'wood/small-b.glb', size: 1.05, kinds: {'cedar wood': 'bark'}}}, '', onPart).then(() => { for (const k of SMALL) split(k, 'trunk', k + '-top', k + '-stump'); }), inside('wood/vault.glb', {near: 0.42, far: 0.8}).then(h => { own.hall = h; onPart?.(); })]);
}

/* ---------- shape of the ground: a flat road, soft mounds behind it, a low bank in front ---------- */
const wave = (x, z) => Math.sin(x * 0.17 + 1) * Math.cos(z * 0.21 + x * 0.05) + 0.5 * Math.sin(x * 0.31 + z * 0.24);
// The canal along the front of the road (Arnaud, 2026-12-24: every level has water or another liquid that mirrors): the ground makes room for it.
export const SPOUTS = []; // where water pours into the canal, in rules px, for the sound
export const CANAL = {from: 2.38, to: 9.6, water: -0.32, bed: -1.7};
export function groundAt(x, z) { const y = land(x, z), cut = smooth(CANAL.from + 0.02, CANAL.from + 0.3, z) * (1 - smooth(CANAL.to + 0.35, CANAL.to + 0.75, z)); return y + (CANAL.bed - y) * cut; }
const land = (x, z) => { return smooth(-3.4, -9, z) * (0.55 + 0.6 * wave(x, z)) + smooth(-14, -50, z) * (1.6 + 1.4 * wave(x * 0.5, z * 0.4)) + smooth(1.75, 2.5, z) * -0.22 + smooth(2.6, 7, z) * (0.12 + 0.16 * wave(x * 1.4, z)) - smooth(9, 20, z) * 0.5; }
const GROUND = `${AREA_GLSL}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float inTown(float x){return smoothstep(uTownL-.05,uTownL+.05,x)*(1.-smoothstep(uTownR-.05,uTownR+.05,x));}
// Light that falls through the crowns: soft spots that drift a little
float dapple(vec3 p){vec2 q=p.xz-p.y*vec2(1.1,.38);q+=.25*vec2(sin(uTime*.21+q.y),cos(uTime*.17+q.x));float b=sin(q.x*.8+sin(q.y*1.6))+sin(q.y*1.1+q.x*.45)+.5*sin(q.y*3.1+sin(q.x*4.));return smoothstep(-.5,.7,b);}
vec3 dt(float l,vec2 p){vec3 t=texture(uDetail,vec3(p,l)).rgb;return vec3(t.rg*2.-1.,t.b*2.);}
vec3 slab(vec2 p,vec2 size,float shift,out float gap){float r=floor(p.y/size.y);vec2 q=vec2(p.x/size.x+mod(r,2.)*shift,p.y/size.y);vec2 f=fract(q),id=floor(q);float e=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);gap=smoothstep(.012,.05,e+(vn(p*9.)-.5)*.02);return vec3(h21(id+3.),h21(id+9.),e);}
vec3 moss(vec2 p){float n=vn(p*.16)*.65+vn(p*.7+7.)*.35;vec3 c=mix(${lin(C.moss[0])},${lin(C.moss[1])},smoothstep(.2,.8,n));c=mix(c,${lin(C.moss[2])},smoothstep(.60,.95,vn(p*.27+31.))*.55);return mix(c,${lin(C.moss[3])},smoothstep(-9.,-34.,p.y)*.6);}
vec3 wild(vec2 p,out vec3 g){float gap;vec3 q=slab(p,vec2(1.55,.98),.5,gap);g=dt(2.,p*.5+q.xy*5.);vec3 s=mix(${lin(C.stone[0])},${lin(C.stone[1])},q.x)*g.z*.92;s=mix(s,moss(p)*1.1,smoothstep(.56,.78,vn(p*.8+3.)+.22*vn(p*5.))*.7);return mix(${lin(C.stone[2])}*.55,s,gap);}
vec3 pave(vec2 p,float s,out vec3 g,out float rough){float gap;rough=.9;if(s<.5)return wild(p,g);
 if(s<1.5){vec3 q=slab(p.yx,vec2(9.,.30),.37,gap);g=dt(4.,vec2(p.y*.55+q.x*7.,p.x*.55));rough=.7;return mix(${lin('#33241f')},mix(${lin('#86604a')},${lin('#b18a6c')},q.x)*g.z*.5*1.9,gap);}
 if(s<2.5){vec3 q=slab(p,vec2(1.05,.58),.5,gap);g=dt(2.,p*.5+q.xy*5.);rough=.78;return mix(${lin(C.stone[2])},mix(${lin(C.stone[0])},${lin(C.stone[1])},q.x)*g.z*1.02,gap);}
 vec3 q=slab(p,vec2(.875),0.,gap);vec2 id=floor(p/.875),f=abs(fract(p/.875)-.5)*.875;float k=mod(id.x+id.y,2.);g=dt(2.,p*.45+q.xy*3.);rough=mix(.42,.36,k);float in_=smoothstep(.02,.0,abs(f.x+f.y-.40)-.012);vec3 c=mix(mix(${lin('#e6dccb')},${lin('#d2c4ae')},q.x),mix(${lin('#4f7b7a')},${lin('#6b918c')},q.y),k*.6)*mix(1.,g.z,.55);c=mix(c,${lin('#c9a970')},in_*(1.-k)*.8);return mix(${lin('#6f5238')},c,gap);}
`;

// Things kept from the garden floor (ledges, rocks, wells, benches) take the colours of this wood; the garden's ivy stays behind.
const TONE = {rock: [0.50, 0.58, 0.70], wood: [0.62, 0.44, 0.34]};
function tone(name, k, keep = 0.25) {
  const m = M[name]; if (!m || m.toned) return; m.toned = true; m.leaf = [];
  for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); }
}

export function makeWorld(scene, sky) {
  for (const l of RUINS) tone('ledge-' + l.art, 'rock', 0.1); for (const n of ['rock-a', 'rock-b', 'rock-c', 'cliff-a', 'rubble']) tone(n, 'rock', 0.12); for (const n of ['well', 'bench', 'fence', 'planter-a', 'planter-b', 'signpost']) tone(n, 'wood');
  const W = {}; scene.add(sky.mesh);
  const daylight = W.daylight = own.hall.daylight, sun = sky.u.daySun;
  // Phones without the full light pass share the same hour colours. Keep
  // the multipliers on the CPU and use the existing material programs.
  if (!FINE) W.goldLight = {value: 0};
  const pathTint = {value: new T.Color()}, barkTint = {value: new T.Color()};
  const phoneLight = (s, tint) => {
    s.uniforms.woodTint = tint;
    s.fragmentShader = 'uniform vec3 woodTint;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=woodTint;\n#include <opaque_fragment>');
  };
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  /* ---------- ground ---------- */
  const xs = [], zs = []; for (let x = LAND.from; x <= LAND.to; x += 1.6) xs.push(x); for (let z = -110; z < -30; z += 7) zs.push(z); for (let z = -30; z < -12; z += 1.6) zs.push(z); for (let z = -12; z < 9; z += 0.75) zs.push(z); for (let z = 9; z <= 44; z += 4) zs.push(z); zs.push(CANAL.from, CANAL.from + 0.1, CANAL.from + 0.3, CANAL.to + 0.35, CANAL.to + 0.55, CANAL.to + 0.75, 11.5); zs.sort((a, b) => a - b);
  const gp = [], gi = []; for (const z of zs) for (const x of xs) gp.push(x, groundAt(x, z), z);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { /* column by column: a stretch of road is one run of the list */ const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.55}), 'woodground', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uDetail;varying vec3 vW;uniform float uTime,uTownL,uTownR,uStage,uFrom,uSpread,uNight;vec3 gN;float gR;${GROUND}`).replace('#include <color_fragment>', `
      vec2 q=vW.xz;float it=inTown(q.x),mid=smoothstep(-1.95,-1.9,q.y)*(1.-smoothstep(2.4,2.45,q.y));vec3 g1=dt(10.,q*.5),g0=dt(9.,q*.3),g2;float ro;
      vec3 gc=moss(q)*mix(.72,1.12,g1.z*.5)*mix(.86,1.12,vn(q*2.3));gN=vec3(g1.xy*.5,0.);gR=.95;
      gc=mix(gc,mix(${lin(C.earth[0])},${lin(C.earth[1])},vn(q*1.1))*g0.z*.9,smoothstep(.60,.82,vn(q*.4+11.))*.55);
      vec3 rc=pave(q,it>.5?(abs(q.x)<uSpread?uStage:uFrom):0.,g2,ro);
      gc=mix(gc,gc*.6,smoothstep(.9,.0,min(abs(q.y+1.92),abs(q.y-2.42)))*.7*(1.-mid));gc=mix(gc,rc,mid);gN=mix(gN,vec3(g2.xy,0.),mid);gR=mix(gR,ro,mid);
      float curb=smoothstep(.10,.07,min(abs(q.y+1.86),abs(q.y-2.3)))*smoothstep(.006,.03,abs(fract(q.x/2.4)-.5)*2.4-.02);gc=mix(gc,${lin('#232833')}*(1.+.4*g2.z),curb*.92);gR=mix(gR,.45,curb);
      gc*=mix(vec3(.66,.72,.88),vec3(1.28,1.2,1.08),dapple(vW)*(1.-.7*uNight)+.35*uNight);
      diffuseColor.rgb=gc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,gN.y,0.)).xyz*.5);');
    if (!FINE) {
      phoneLight(s, pathTint);
      // The simple phone pass has no doorway mask. Only ease the bright
      // pools on the paving, after the colour of the street has been set.
      s.uniforms.woodNight = W.goldLight;
      s.fragmentShader = 'uniform float woodNight;\n' + s.fragmentShader.replace('outgoingLight*=woodTint;', `
        outgoingLight*=woodTint;
        outgoingLight*=1.-vec3(.11,.23,.33)*woodNight*mid*smoothstep(.15,.43,outgoingLight.g);`);
    }
  })); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; scene.add(ground); // after what stands on it, before the mist
  W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // there is no meadow here
  // what view.js asks for and this land doesn't have
  W.grass = {geometry: {}}; W.water = {material: {uniforms: Object.fromEntries(['deep', 'shallow', 'glint', 'fogColor'].map(k => [k, {value: new T.Color()}]))}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group();
  W.hall = own.hall; scene.add(W.hall.group); W.hall.group.userData.rear3 = true; /* the great vault stands wholly behind the road: core/view/backdrop.js */ shared.uMoss.value.set(C.overgrow);

  /* ---------- planting ---------- */
  const chunks = [], plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) { if (!list.length) continue; const g = many(name, list, o.lod || 0, {shadow: o.shadow, solid: o.solid}); if (o.layer) g.traverse(m => m.layers.set(o.layer)); scene.add(g); chunks.push({g, x: cx, r: o.r || 90, wild: !!o.wild, fine: !!o.fine}); } }, put = (o, name, e) => {
    if (PHONE && grass?.replaced(name, e.x)) return;
    (o[name] ||= []).push(e);
  };
  const barkMat = solid({tag: 'cedar', patch: s => { s.uniforms.uTime = shared.uTime; s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{vec2 q=vWP.xz-vWP.y*vec2(1.1,.38);float b=sin(q.x*.8+sin(q.y*1.6))+sin(q.y*1.1+q.x*.45)+.5*sin(q.y*3.1+sin(q.x*4.));outgoingLight*=mix(vec3(.60,.66,.84),vec3(1.16,1.10,1.02),smoothstep(-.5,.7,b));}\n#include <opaque_fragment>'); }}), hasW = /varying vec3 vWP/;
  // The fight with the Root Hydra moves the trees (view/lung.js): they bow towards it, and those that stand where the lung closes sink away
  const SW = W.sway = {bow: {value: 0}, bowX: {value: 0}, sink: {value: 0}, mid: {value: 0}}; { const first = barkMat.onBeforeCompile; barkMat.onBeforeCompile = (s, r) => { first.call(barkMat, s, r);
    if (!FINE) phoneLight(s, barkTint);
    // Backlight both silhouette edges when the disc passes behind a cedar.
    s.uniforms.woodDay = daylight;
    s.uniforms.woodSun = sun;
    // Use the axis of the bole rather than the normals of individual furrows.
    const facing = 'varying vec2 vBoleFace;\n';
    s.vertexShader = facing + s.vertexShader.replace('#include <project_vertex>', `
      vBoleFace=vec2(1.);
      #ifdef USE_INSTANCING
        vec2 radial=vWP.xz-instanceMatrix[3].xz;
        vBoleFace.x=dot(radial*inversesqrt(max(.0001,dot(radial,radial))),normalize(cameraPosition.xz-vWP.xz));
        vBoleFace.y=smoothstep(1.35,1.93,length(position.xz));
      #endif
      #include <project_vertex>`);
    s.fragmentShader = facing + 'uniform float woodDay; uniform vec3 woodSun;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      if(woodDay>0.){
        vec3 ray=-vViewPosition*mat3(viewMatrix);
        vec2 delta=ray.xy/max(.01,-ray.z)-woodSun.xy;
        float backlight=1.-smoothstep(.001,.028,dot(delta,delta));
        float edge=1.-smoothstep(.12,.50,abs(vBoleFace.x));
        // A branch has its own axis. Only its grazing faces catch the light.
        float limb=1.-smoothstep(.04,.31,abs(dot(normalize(vNormal),normalize(vViewPosition))));
        float rim=mix(edge,limb*.62,vBoleFace.y);
                outgoingLight+=vec3(1.,.86,.68)*woodDay*backlight*rim*.94;
      }
      #include <opaque_fragment>`);
    if (FINE) {
      // Branches extend beyond the central bole. Use their local radius before sway.
      const wood = 'varying float vWoodRadius; varying vec2 vBoughUV;\n';
      s.vertexShader = wood + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float radius=length(position.xz);
        vWoodRadius=radius*smoothstep(3.,5.,position.y);
        vBoughUV=vec2(.60*(position.y-.5*radius),-.19*radius);`);
      // Use the original fine bark layer lengthwise. The red moon keeps its finish.
      s.fragmentShader = wood + s.fragmentShader.replace(/finish=tri\(uFinish,[^;]+;/, `
        if(uBlood>0.){ $& }
        if(uBlood<.74){
          vec3 relief;
          vec3 grain=tri(uDetail,vP*vec3(.72,.128,.72),normalize(vN0),gA.x,relief);
          vec3 limb=texture(uDetail,vec3(vBoughUV,gA.x)).rgb;
          // The bole reaches 1.9 local units. Keep the two grain directions
          // separate until the branch emerges from its shoulder.
          float along=smoothstep(1.87,2.10,vWoodRadius);
          // Centre the detail layer's mean (.423) at neutral light.
          grain=mix(grain-vec3(.423),vec3(.56*(limb.b-.423)),along)+.5;
          relief=mix(relief*vec3(.59,.16,.59),vec3(0.,limb.r-.5,0.),along);
          float redFinish=smoothstep(0.,.74,uBlood);
          finish=mix(grain,finish,redFinish);
          slope=mix(relief,slope,redFinish);
        }`);
    }
    Object.assign(s.uniforms, {uBow: SW.bow, uBowX: SW.bowX, uSink: SW.sink, uMid: SW.mid}); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBow,uBowX,uSink,uMid;').replace('#include <project_vertex>', `
    #ifdef USE_INSTANCING
    vec4 mvPosition=instanceMatrix*vec4(transformed,1.);{vec3 at=instanceMatrix[3].xyz;float d=uBowX-at.x,h=max(0.,mvPosition.y-1.),k=uBow*sign(d)*smoothstep(1.,6.,abs(d))*(1.-smoothstep(26.,44.,abs(d)));float a=min(1.2,h*.034)*k;mvPosition.x+=h*sin(a)*.9;mvPosition.y-=h*(1.-cos(a));mvPosition.y-=uSink*42.*(1.-smoothstep(25.,30.,abs(at.x-uMid)))*step(-17.5,at.z);}
    #else
    vec4 mvPosition=vec4(transformed,1.);
    #endif
    mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`); }; const key = barkMat.customProgramCacheKey; barkMat.customProgramCacheKey = () => key.call(barkMat) + 'sway'; }
  own.bark = barkMat;
  const fernMat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.75, envMapIntensity: 0.5}); inject(fernMat, 'fern', s => { // bends in the wind, lets light through, and varies in colour from plant to plant
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;varying float vTone,vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 w0=instanceMatrix[3].xyz;vTone=fract(sin(dot(w0.xz,vec2(12.98,78.23)))*4375.5);vUp=position.y;float h=clamp(position.y*1.6,0.,1.);transformed.xz+=vec2(.05,.03)*h*uWind*(sin(uTime*1.3+w0.x*.7+position.x*2.)+.4*sin(uTime*2.9+position.z*4.+w0.x));}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTone,vUp;uniform vec3 uSunDir,uSunCol;').replace('#include <color_fragment>', `#include <color_fragment>\nfloat l_=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(${lin(C.fern)},${lin(C.fern2)},smoothstep(.45,.95,vTone))*(.30+1.7*l_)*mix(.45,1.3,smoothstep(.0,.42,vUp));`)
      .replace('#include <opaque_fragment>', '{vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);float back=pow(clamp(dot(normalize(vViewPosition),-sv),0.,1.),2.);outgoingLight+=diffuseColor.rgb*uSunCol*(.12+.7*back)*smoothstep(.05,.4,vUp);}\n#include <opaque_fragment>');
    // Use the plant's bend height and facing to put cool light on the upper fronds.
    if (FINE) {
      // Only the hanging leaves are planted well above the road.
      s.vertexShader = 'varying float vHanging;\n' + s.vertexShader.replace('vUp=position.y;', 'vUp=position.y;vHanging=step(5.,w0.y);');
      s.fragmentShader = 'varying float vHanging;uniform float uFine,uBlood,uNight;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      if(uFine>0.){
        float tip=smoothstep(.08,.58,vUp)*(.33+.67*smoothstep(-.2,.9,normal.y));
        vec3 frond=outgoingLight*mix(vec3(.43,.58,.77),vec3(1.05,1.28,1.23),tip);
        frond+=tip*diffuseColor.rgb*mix(vec3(.06,.17,.18),vec3(.47,.08,.08),uBlood);
        vec3 vine=vec3(.001,.008,.015)+vec3(.006,.039,.047)*(.18+.82*tip)*(.6+diffuseColor.g);
        float moon=smoothstep(.68,1.,uNight);
        vec3 green=frond*mix(vec3(.70,1.18,.88),vec3(.55,1.55,1.28),moon);
        green*=1.-.24*moon*smoothstep(.15,.55,green.g);
        // Side light separates the two faces of a hanging leaf.
        float face=smoothstep(-.48,.78,dot(normal,vec3(-.72,.68,.12)));
        vec3 shade=frond*vec3(1.,1.62,.39)+vec3(.006,.026,.004);
        float point=smoothstep(.047,.084,vColor.b);
        vec3 leaf=shade+vec3(.007,.069,.011)*face;
        leaf+=vec3(.155,.204,.006)*face*tip*(.12+.88*point)*(.57+.43*vTone);
        vec3 hanging=mix(leaf,frond*vec3(.26,1.11,.76),moon);
        frond=mix(mix(green,hanging,vHanging),frond,smoothstep(0.,.74,uBlood));
        frond=mix(frond,vine,vHanging*smoothstep(0.,.74,uBlood));
        frond*=mix(.51,.91,max(tip,vHanging));
        frond*=1.-.32*moon*(1.-vHanging)*(1.-uBlood);
        frond=mix(frond,vec3(dot(frond,vec3(.21,.72,.07))),.25*vHanging);
        outgoingLight=mix(outgoingLight,frond,uFine);
      }
      #include <opaque_fragment>`);
    }
  });
  // Astra's plants of the wood keep their own colours
  const plantMat = fernMat.clone(); inject(plantMat, 'plant', s => { fernMat.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace(/float l_=dot.*$/m, 'diffuseColor.rgb*=mix(.95,1.6,vTone)*mix(.7,1.15,smoothstep(.0,.35,vUp));'); }); const FERNS = ['fern-a', 'fern-c', 'fern-a', 'fern-b', 'fern-c'];
  // Plant neighbouring cedars in stands, sharing gaps across the two
  // distant rows. Offsets in metres, fixed through the whole cycle.
  const middleShift = {};
  const farShift = {
    '-42': [0, 0, -2.4, -3], '-18': [2, 2.2, .4, -2.4],
    6: [3, -.2, -4, -2.8], 30: [-2.6, 3.6, 2, -.4],
    54: [2, 1.2, 1.2, 3.4], 78: [.4, -.8, 1.8, 0],
    174: [0, 0, -1.8, -2], 198: [.6, -3.8, 1, -1.2],
    222: [3, -.6, -1.6, 2], 246: [-1.4, 1.4, .2, 0]
  };
  // At camp, turn the spreading branch into the wood.
  const campShift = {};
  for (let cx = LAND.from; cx < LAND.to; cx += 24) { // the giants, in three rows that fade into the mist
    const near = {}, mid = {}, far = {}, nest = weigh('nest', cx + 12);
    for (let i = 0; i < 2; i++) { const x = cx + (i + 0.2 + rnd(i, cx) * 0.6) * 12; if (nest > 0.5 && i || rnd(i, cx + 40) < 0.22) continue; put(near, 'cedar', {x: x + (campShift[cx]?.[i] ?? 0), z: -10.6 - rnd(i, cx + 1) * 3 - nest * 6, y: -1.0, s: 0.86 + rnd(i, cx + 2) * 0.34, tall: 1.15, turn: rnd(i, cx + 3) * 6.28 - (cx === 30 && i === 1 ? 1.3 : 0)}); }
    for (let i = 0; i < 3; i++) { const x = cx + (i + 0.1 + rnd(i, cx + 10) * 0.8) * 8; if (nest > 0.5 && i === 1) continue; put(mid, 'cedar', {x: x + (middleShift[cx]?.[i] ?? 0), z: -21 - rnd(i, cx + 11) * 6, y: 0, s: 0.95 + rnd(i, cx + 12) * 0.45, tall: 1.2, turn: rnd(i, cx + 13) * 6.28}); }
    for (let i = 0; i < 4; i++) put(far, 'cedar', {x: cx + (i + rnd(i, cx + 20)) * 6 + (farShift[cx]?.[i] ?? 0), z: -35 - rnd(i, cx + 21) * 16, y: 1, s: 0.95 + rnd(i, cx + 22) * 0.5, tall: 1.3, turn: rnd(i, cx + 23) * 6.28});
    const vines = {}, logs = {}; for (let i = 0; i < 4; i++) if (rnd(i, cx + 70) < 0.7) put(vines, 'vine', {x: cx + (i + rnd(i, cx + 71)) * 6, z: -6.6 - rnd(i, cx + 72) * 5, y: 5.4 + rnd(i, cx + 73) * 2.6, s: 1.1 + rnd(i, cx + 74) * 0.7, turn: rnd(i, cx + 75) * 6.28}); if (nest < 0.5 && rnd(cx, 76) < 0.45) { const x = cx + 6 + rnd(cx, 77) * 12, z = -6.4 - rnd(cx, 78) * 1.6; put(logs, 'log', {x, z, y: groundAt(x, z) - 0.12, s: 0.8 + rnd(cx, 79) * 0.3, turn: (rnd(cx, 80) - 0.5) * 0.9}); }
    plant(vines, cx + 12, {r: 50, solid: plantMat}); plant(logs, cx + 12, {r: 50, shadow: true});
    plant(near, cx + 12, {shadow: true, r: 50, wild: true, solid: barkMat}); plant(mid, cx + 12, {lod: 1, r: 70, shadow: true, solid: barkMat}); plant(far, cx + 12, {lod: 2, r: 95});
  }
  for (let cx = LAND.from; cx < LAND.to; cx += 12) { // ferns in groups with calm moss between them, flowers at their feet
    const front = {}, back = {}, low = {}, stars = {}, bank = {}, group = (o, n, x0, z0, wx, wz, s, k) => { for (let i = 0; i < n; i++) { const a = rnd(i, k) * 6.28, r = Math.sqrt(rnd(i, k + 1)), x = x0 + Math.cos(a) * r * wx, z = z0 + Math.sin(a) * r * wz; put(o, FERNS[Math.floor(rnd(i, k + 9) * 5)], {x, z, y: groundAt(x, z) - 0.03, s: s * (0.7 + rnd(i, k + 2) * 0.6), turn: rnd(i, k + 3) * 6.28}); } for (let i = 0; i < n; i++) { const a = rnd(i, k + 4) * 6.28, r = 0.6 + rnd(i, k + 5) * 0.8, x = x0 + Math.cos(a) * r * wx, z = z0 + Math.sin(a) * r * wz; if (z > -2.3 && z < CANAL.to + 0.9) continue; put(stars, i % 4 ? 'flower' : 'moss', {x, z, y: groundAt(x, z) - 0.02, s: 0.6 + rnd(i, k + 6) * 0.45, turn: i}); } };
    for (let i = 0; i < 2; i++) group(low, 7, cx + (i + rnd(i, cx + 54)) * 6, 11.1 + rnd(i, cx + 55) * 0.4, 2.0, 0.45, 0.42, cx * 5 + i * 13); for (let i = 0; i < 2; i++) group(bank, 9, cx + rnd(i, cx + 56) * 12, 13.2 + rnd(i, cx + 57) * 3, 3.4, 1.3, 0.8, cx * 7 + i * 11);
    for (let i = 0; i < 2; i++) group(back, 8, cx + (i + rnd(i, cx + 60)) * 6, -4.3 - rnd(i, cx + 61) * 2.6, 1.7, 0.9, 0.95, cx * 11 + i * 19);
    plant(front, cx + 6, {r: 34, fine: true, solid: plantMat, layer: 1}); plant(low, cx + 6, {r: 32, fine: true, lod: 1, solid: plantMat, layer: 1}); plant(bank, cx + 6, {r: 38, lod: 1, solid: plantMat, layer: 1}); plant(back, cx + 6, {r: 36, wild: true, fine: true, solid: plantMat}); plant(stars, cx + 6, {r: 28, fine: true, solid: plantMat, layer: 1});
  }
  /* ---------- the canal (Astra): stone banks, lilies and feathers on the water. All of it on layer 1: the mirror leaves it out ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'silver', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: CANAL.from, nearZ: CANAL.to, y: CANAL.water, own: false, most: [960, 640]}); canal.uniforms.style.value.x = 0.98; canal.mesh.renderOrder = 1; canal.mesh.layers.set(1); scene.add(canal.mesh); ground.layers.set(1);
  if (FINE) {
    canal.mesh.material.uniforms.uLocal = shared.uLocal;
    canal.mesh.material.fragmentShader = 'uniform vec2 uLocal;\n' + canal.mesh.material.fragmentShader;
  }
  for (let cx = LAND.from; cx < LAND.to; cx += 24) {
    const banks = {}, float = {}; for (let i = 0; i < 3; i++) put(banks, 'canal', {x: cx + i * 8 + 4, y: 0, z: 0});
    for (let i = 0; i < 5; i++) { const side = i % 2, x = cx + (i + rnd(i, cx + 80)) * 4.8; put(float, 'lily', {x, y: CANAL.water, z: side ? 8.3 + rnd(i, cx + 81) * 0.9 : 3.3 + rnd(i, cx + 81) * 0.7, s: 0.55 + rnd(i, cx + 82) * 0.25, turn: rnd(i, cx + 83) * 6.28}); }
    if (rnd(1, cx + 84) < 0.6) { const x = cx + 8 * Math.floor(rnd(2, cx + 84) * 3); put(banks, 'spill', {x, y: 0, z: CANAL.from}); SPOUTS.push(x * 20); }
    plant(banks, cx + 12, {r: 44, layer: 1}); plant(float, cx + 12, {r: 40, fine: true, solid: plantMat, layer: 1});
  }
  // Rings on the water: every now and then one where something small falls in, and where the rules say so.
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 0.8 + Math.random() * 1.6; canal.ripple(x + (Math.random() - 0.5) * 24, 3.4 + Math.random() * 5, 0.25 + Math.random() * 0.3); } };
  /* ---------- landmarks: bellows towers that breathe behind the trees, rocks where the road begins ---------- */
  const marks = W.marks = [], mark = (name, x, z, o = {}) => { const g = still(name, 1); g.position.set(x, groundAt(x, z) - (o.sink || 0), z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); scene.add(g); marks.push({g, x, wild: !!o.wild}); return g; };
  for (const [x, z, s, t] of [[-24, -17, 1.1, 0.2], [44, -18, 1.25, -0.3], [96, -17, 1.1, 0.4], [152, -18.5, 1.35, 0.1], [198, -17, 1.15, -0.4], [232, -18, 1.3, 0.3], [267, -23, 1.7, -0.1]]) mark('pump', x, z, {s, turn: t, sink: 0.3});
  for (const [x, z, t, k] of [[-61.7, -0.5, 1.57, 1.25], [-64.2, -9, 1.2, 1.5], [-69.2, 4, 1.7, 1.3]]) mark('cliff-a', x, z, {turn: t, s: k, sink: 0.5}); mark('way-in', -54, 0); // the gate of the floor below, where Sella came in
  for (const [x, z, t, k] of [[293, -7, -1.3, 1.4], [298, 2, -1.6, 1.3], [288, -20, -0.6, 1.7]]) mark('cliff-a', x, z, {turn: t, s: k, sink: 0.5});

  // Every stretch of the road has a place of its own, so none is only trees (x in m): fallen giants, the yard of the small bellows, the fern glade
  for (const [x, z, s, t] of [[100.5, -5.6, 1.5, 0.15], [105.5, -7.4, 1.7, -0.2], [66, -6.4, 1.4, 0.3], [237, -7.2, 1.5, -0.25]]) mark('log', x, z, {s, turn: t, sink: 0.15});
  for (const [x, z, s, t] of [[167, -9.4, 0.5, 0.3], [176.5, -8.6, 0.62, -0.2], [185, -9.8, 0.46, 0.5]]) mark('pump', x, z, {s, turn: t, sink: 0.2});
  { const tall = {}, bloom = {}; for (let i = 0; i < 46; i++) { const x = 213 + rnd(i, 301) * 20, z = -3.7 - rnd(i, 302) * 4; put(tall, FERNS[i % 5], {x, z, y: groundAt(x, z) - 0.05, s: 1.3 + rnd(i, 303) * 0.9, turn: rnd(i, 304) * 6.28}); } for (let i = 0; i < 60; i++) { const x = 212 + rnd(i, 305) * 22, z = -2.9 - rnd(i, 306) * 3; put(bloom, 'flower', {x, z, y: groundAt(x, z) - 0.02, s: 0.9 + rnd(i, 307) * 0.6, turn: i}); } plant(tall, 223, {r: 42, wild: true, fine: true, solid: plantMat}); plant(bloom, 223, {r: 36, fine: true, solid: plantMat, layer: 1}); }

  /* ---------- trees that can be cut stand along the road. Inside the town they move behind its wall ---------- */
  const D = new T.Object3D(), kindOf = o => SMALL[/teal|pink/.test(o.kind) ? 1 : 0], road = {}; for (const k of SMALL.flatMap(k => [k, k + '-stump'])) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true}); scene.add(road[k]); }
  const sizeOf = i => 0.9 + rnd(i, 61) * 0.22, treeZ = (x, r) => (x > ARENA ? -6.2 : -3.3) - r * 2.6;
  let grown = {}, stood = [0, 1e4]; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : ''), inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; D.position.set(X(o.x), 0, inn ? -12.6 - r * 3 : treeZ(o.x, r)); D.position.y = groundAt(D.position.x, D.position.z) - 0.08; D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  grass?.plant(W, scene, groundAt, treeZ);
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  // A cut tree tips over its stump; its branches carry it, so the trunk comes to rest above the ground and then settles.
  const falling = []; W.fell = (o, i, side) => { const k = kindOf(o) + '-top', g = new T.Group(), m = still(k), r = rnd(i, 60), z = treeZ(o.x, r), s = sizeOf(i); m.rotation.y = r * 6.28; g.add(m); g.position.set(X(o.x), groundAt(X(o.x), z) - 0.08 + M[k].pivot[1] * s, z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1), hop = f.t > 1.1 ? 0.06 * Math.exp(-(f.t - 1.1) * 5) * Math.abs(Math.sin((f.t - 1.1) * 13)) : 0; f.g.rotation.z = -f.side * (1.42 * k ** 3 - hop); f.g.position.y = f.y + 0.75 * k ** 4 - Math.max(0, f.t - 1.9) * 1.5; if (f.t > 3.8) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- the air: layers of mist between the rows, shafts of light, dust in them ---------- */
  const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const nearMist = {value: new T.Color()};
  const skyBands = [sky.u.top, sky.u.mid, sky.u.low, sky.u.cloud];
  const duskBand = new T.Color(), nightBand = new T.Color();
  const mistU = {color: {value: new T.Color(C.mist)}, sun: {value: 1}}, sheets = [[-7.2, 2.4, 0.16, 0.05], [-16, 5, 0.34, 0.035], [-29, 10, 0.46, 0.02]].map(([z, high, a, v]) => { const m = new T.Mesh(new T.PlaneGeometry(130, high), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTime: shared.uTime, c: z > -10 ? nearMist : mistU.color, a: {value: a}, v: {value: v}}, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uTime,a,v;uniform vec3 c;varying vec2 u;varying vec3 w;${NOISE}void main(){vec2 p=vec2(w.x*.12-uTime*v*3.,w.y*.4+w.z);float k=n(p)*.6+n(p*2.3+4.)*.4;gl_FragColor=vec4(c,min(.85,a*smoothstep(.2,.8,k+.2)*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.2,u.y)*2.));}`})); m.position.set(0, high / 2 - 0.4, z); m.renderOrder = 3; m.layers.set(1); m.frustumCulled = false; scene.add(m); return m; });
  const SHAFTS = 9, shaftU = {woodSun: sun, woodDay: daylight, uTime: shared.uTime, c: {value: new T.Color(C.shaft)}, a: {value: 1}}, shaftMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: shaftU, vertexShader: `
    uniform vec3 woodSun;
    uniform float woodDay;
    varying vec2 u;
    varying float k;
    void main(){
      u=uv;
      k=instanceMatrix[3].x;
      vec4 w=instanceMatrix*vec4(position,1.);
      // Three of the existing shafts fan from the solar direction. Their
      // ends fade before the ground, leaving people and buildings clear.
      if(gl_InstanceID<0){
        // Fold these beams away before changing their anchor at twilight.
        float spread=abs(2.*woodDay-1.);
        if(woodDay<=.5) w.xy-=instanceMatrix[0].xy*position.x*(1.-spread);
        else {
          float depth=cameraPosition.z-w.z;
          vec2 source=cameraPosition.xy+depth*woodSun.xy;
          float slope=.46*(float(gl_InstanceID)-1.)-woodSun.x;
          vec2 trail=vec2(slope,-1.)*depth*.37;
          vec2 edge=vec2(position.x*(gl_InstanceID==1?.72:1.55),0.);
          w.xy=source+(trail+edge*spread)*(1.-uv.y);
          k=float(gl_InstanceID);
        }
      }
      gl_Position=projectionMatrix*modelViewMatrix*w;
    }`, fragmentShader: `uniform float uTime,a;uniform vec3 c;varying vec2 u;varying float k;${NOISE}void main(){float e=smoothstep(0.,.4,u.x)*smoothstep(1.,.6,u.x);float rib=.6+.4*n(vec2(u.x*7.+k,uTime*.12));gl_FragColor=vec4(c,e*rib*smoothstep(0.,.3,u.y)*smoothstep(1.,.75,u.y)*(.8+.2*sin(uTime*.31+k))*a);}`});
  const shafts = []; for (let i = 0; i < SHAFTS * 2; i++) { const w = 0.5 + rnd(i, 200) ** 2 * 3.4, m = new T.Object3D(); m.scale.set(w, 24, 1); m.userData = {w, at: (i + rnd(i, 201) * 0.8) * (64 / SHAFTS / 2), z: -4.4 - rnd(i, 202) * 14, high: 7.2, lean: (rnd(i, 203) - 0.5) * 0.12}; shafts.push(m); }
  const beams = new T.InstancedMesh(new T.PlaneGeometry(1, 1), shaftMat, shafts.length); beams.renderOrder = 4; beams.layers.set(1); beams.frustumCulled = false; scene.add(beams); // all of them in one order
  // light: direction of the sun, how strong it is by day (0 to 1), colour of the mist
  const moonRay = new T.Color('#86b0e8'), redRay = new T.Color('#ff3556');
  const duskMist = new T.Color('#aa9dd4'), nightMist = new T.Color('#5966a1'), bloodMist = new T.Color('#673758'), mist = new T.Color();
  // second of the day, place on the sky (0 is the middle, .66 the edge of a wide screen)
  const SUN_STOPS = [[0,.282],[20,.258],[28,-.080],[41,-.114],[45,-.208],[55,-.238],[59,-.370],[78,-.405]];
  W.air = (x, dir, day, fog, light, red, hourOfSun) => {
    // The cedar rows keep the same silhouettes from dawn to moonrise.
    daylight.value = sun.value.z * (1 - smooth(.03, 1, light));
    // The trunks stay where they are. The sun lingers in the gaps between them
    // and passes quicker behind the wood, always from right to left.
    if (hourOfSun != null) {
      let i = 1; while (i < SUN_STOPS.length - 1 && hourOfSun > SUN_STOPS[i][0]) i++;
      const [t0, x0] = SUN_STOPS[i-1], [t1, x1] = SUN_STOPS[i], part = Math.max(0, Math.min(1, (hourOfSun-t0)/(t1-t0)));
      sun.value.x += (x0 + (x1-x0)*part - sun.value.x) * sun.value.z * (1 - smooth(.6, 1, light));
    }
    for (const m of sheets) m.position.x = x; mistU.color.value.set(C.mist).lerp(fog, 0.55); const lean = Math.max(-0.95, Math.min(0.95, Math.atan2(dir.x, dir.y) * 0.8)); shaftU.a.value = 0.035 + 0.15 * day;
    nearMist.value.copy(mistU.color.value);
    const fine = shared.uFine.value;
    let narrow = 0;
    shaftU.c.value.set(C.shaft);
    if (daylight.value > 0) {
      const sunset = sky.u.daySunGlow.value.w * daylight.value;
      mistU.color.value.lerp(mist.set('#ffc2c3'), .75*sunset);
      nearMist.value.lerp(mist, .47*sunset);
      shaftU.c.value.lerp(mist.set('#ff9c54'), sunset);
      shaftU.a.value *= 1+.08*sunset;
    }
    if (!FINE) {
      const weight = smooth(.52, 1, light) * (1-palette.arena({x}));
      const night = smooth(1,2,light), blood = weight*red;
      W.goldLight.value = weight;
      if (W.fernBlood) W.fernBlood.value = blood;
      const blue = weight-blood;
      // Use the same dusk and night sky and distance layers in the phone cache.
      // Keep direct lighting and the red moon under the shared renderer.
      if (blue > 0) {
        const {dusk: evening, night: dark} = palette.hours;
        for (let i=0; i<skyBands.length; i++) {
          const colour = duskBand.set(evening[i]).lerp(nightBand.set(dark[i]),night);
          skyBands[i].value.lerp(colour,blue);
        }
        const haze = duskBand.set(evening[9]).lerp(nightBand.set(dark[9]),night);
        scene.fog.color.lerp(haze,.91*blue);
        W.hall.haze.value.lerp(haze,.91*blue);
      }
      pathTint.value.setRGB(1-.24*blue-.44*blood,1-.14*blue-.54*blood,1+.05*blue+.04*blood);
      barkTint.value.setRGB(1-.53*blue,1+(.34*night-.25)*blue,1+.06*blue+.18*blood);
      mistU.color.value.lerp(mist.copy(duskMist).lerp(nightMist,night).lerp(bloodMist,red),.7*weight);
      nearMist.value.lerp(mistU.color.value,weight);
      shaftU.c.value.lerp(moonRay,night*blue).lerp(redRay,blood);
      shaftU.a.value *= 1-.23*blue-.55*blood;
      canal.uniforms.style.value.z = 1-.55*weight;
    }
    if (fine > 0) {
      // The far mist takes violet from the sky, the low sheet stays in shade.
      const blood = smooth(0, .74, shared.uBlood.value);
      const night = smooth(.68, 1, shared.uNight.value);
      narrow = fine * (1 - night) * (1 - blood);
      mist.copy(duskMist).lerp(nightMist, night).lerp(bloodMist, blood);
      mistU.color.value.lerp(mist, fine);
      // The galleries beyond the cedars share the hue of the distant mist.
      const haze = W.hall.haze.value;
      haze.g *= 1 - .10 * fine * night * (1 - blood);
      haze.b *= 1 + .06 * fine;
      haze.r *= 1 + .06 * fine * night * (1 - blood);
      mist.set('#283854').lerp(bloodMist, blood);
      nearMist.value.lerp(mist, fine);
      // In town the light through the high branches picks up the amber lamps.
      const town=smooth(shared.uTownL.value-8,shared.uTownL.value+4,x)*(1-smooth(shared.uTownR.value-4,shared.uTownR.value+8,x));
      shaftU.c.value.lerp(moonRay, fine * (.12 + (.88-.77*town) * night)).lerp(redRay, blood);
      shaftU.a.value *= 1 - .62*town*night*(1-blood);
      shaftU.a.value += fine * (.008 + .056 * shared.uNight.value + .024 * shared.uBlood.value);
      shaftU.a.value *= 1 - .25 * blood;
      // The wild glade keeps its bright mist. Around the walls, silhouettes
      // read against cooler, deeper air.
      const shade = town * night * fine * (1-blood);
      scene.fog.color.multiplyScalar(1-.24*shade);
      mistU.color.value.multiplyScalar(1-.31*shade);
      nearMist.value.multiplyScalar(1-.22*shade);
      shaftU.a.value *= 1 - .06 * narrow;
      // At L=1.5 the key crosses sides. Fade the shafts through that crossing.
      shaftU.a.value *= 1 - fine * (1 - smooth(0, .056, Math.abs(shared.uNight.value - .85)));
    }
    shafts.forEach((m, i) => { const u = m.userData, k = Math.round((x - u.at) / 64); m.scale.x = u.w * (1 - narrow * .67 * smooth(.45, 2.1, u.w)); m.position.set(u.at + k * 64, u.high, u.z); m.rotation.z = -lean + u.lean; m.updateMatrix(); beams.setMatrixAt(i, m.matrix); }); beams.instanceMatrix.needsUpdate = true; };
  { const N = 130, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, 0.3 + rnd(i, 2) * 8, -12 + rnd(i, 3) * 15], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, high: {value: 720}, c: shaftU.c}, vertexShader: 'uniform float uTime,uCam,uNight,high;varying float a;void main(){vec3 p=position;float k=p.x*7.3;p.x=mod(p.x+uTime*.16+sin(uTime*.3+k)*.5-uCam+25.,50.)-25.+uCam;p.y=mod(p.y-uTime*.06,8.)+sin(uTime*.4+k)*.25;vec4 m=modelViewMatrix*vec4(p,1.);a=(.35+.65*smoothstep(.0,.9,sin(uTime*.9+k*3.)*.5+.5))*(1.-smoothstep(20.,25.,abs(p.x-uCam)));gl_Position=projectionMatrix*m;gl_PointSize=mix(.05,.08,uNight)*(.6+.8*fract(k))*high/-m.z*1.6;}', fragmentShader: 'uniform vec3 c;uniform float uNight;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(c,vec3(.5,.9,1.4),uNight)*smoothstep(1.,.0,d)*a*.8,1.);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => {
    for (const c of chunks) { const d = Math.abs(c.x - x); c.g.visible = d < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r) && !(c.wild && hidden(c.x)); }
    for (const m of marks) { const d = Math.abs(m.x - x); m.g.visible = d < 90 && !(m.wild && hidden(m.x)); relod(m.g, (d < 40 ? 0 : 1) + coarse); }
  };
  return W;
}
