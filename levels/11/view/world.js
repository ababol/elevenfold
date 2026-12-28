// The land of The Last Hunt: a sandy ride between walls of clipped copper beech with tall arches cut into them, bottle green tents with gold trim, dry grass, shafts of early sun, a canal of dark red wine.
// Same shape as level 1's view/world.js: makeWorld() returns W with trees(), fell(), falls(), update() ... for view.js.
import {createLiquid} from '../water/canal-water.js';
import * as T from 'three';
import {X, S, rnd, lerp, clamp01, smooth} from './kit.js';
import {shared, FINE, PHONE} from './mat.js';
import {split} from './parts.js';
import {M, still, many, relod} from './models.js';
import {loadGlb} from './glb.js';
import {AREA_GLSL, LOOK, PLACES, weigh} from './areas.js';

// Keep the old floor available without fetching the painting.
let grass = new URLSearchParams(location.search).get('grass') === 'today' ? null : await import('./grass.js');
if (PHONE && !grass?.PHONE_GRASS) grass = null;
if (grass && !await grass.loadGrass()) grass = null; // the painting is lost: the floor without its plants

const lin = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }, C = LOOK;
export const LAND = {from: -138, to: 299, water: -0.32, cast: 5.75, twin: 0, twinFrom: 1e5, twinTo: 1e5};
export const NATURE = ['rock-a', 'rock-b', 'rock-c', 'cliff-a'];
// The beech is drawn by a material of its own (hedgeMat): the kinds only tell leaves (leafy) from bark; the leaves with a bright copper colour are the ones that catch the sun.
const HEDGE = {kinds: {'*': 'leafy'}, joints: false}, BEECH = {kinds: {'satin bark': 'bark', 'leaf*': 'leafy'}};
export const SURFACES = {kinds: {gilt: 'gold', 'gilt*': 'gold', braid: 'gold', bronze: 'brass', 'burnished bronze': 'brass', 'bottle cloth': 'cloth', 'oiled oak': 'wood', 'water*': 'pane', porphyry: 'stone', 'bright bronze': 'brass', 'antique copper': 'brass', bottle: 'cloth', brocade: 'cloth', velvet: 'cloth', oak: 'wood', blackened: 'iron', coping: 'stone', inlay: 'gold', 'green glass': 'window', claret: 'pane', ruby: 'pane'}};
const SMALL = ['beech-a', 'beech-b'];
export async function loadLand(onPart) {
  const lods = async (name, n, o) => { await loadGlb(Object.fromEntries(Array.from({length: n}, (_, i) => [name + (i ? '.' + i : ''), {url: `hunt/${name}${i ? '.' + i : ''}.glb`, ...o}])), '', onPart); for (let i = 1; i < n; i++) M[name].solid[i] = M[`${name}.${i}`].solid[0]; };
  const plain = {...SURFACES, joints: false};
  await Promise.all([lods('hedge-a', 3, HEDGE), lods('hedge-b', 3, HEDGE), lods('spire', 2, HEDGE), lods('tent', 2, plain), loadGlb({fountain: {url: 'hunt/fountain.glb', joints: false, kinds: {'burnished bronze': 'iron', 'glow*': 'lamp', 'water*': 'enamel'}, tint: {'burnished bronze': '#ffe2b8', 'water*': '#ff5a6a'}}, ...Object.fromEntries(['wagon-prop', 'bank', 'spout', 'way-in'].map(k => [k, {url: `hunt/${k}.glb`, ...plain}])), ...Object.fromEntries(['sedge', 'litter', 'plant-a', 'plant-b'].map(k => [k, {url: `hunt/${k}.glb`, joints: false, kinds: {'*': 'leafy'}}])), ...Object.fromEntries(SMALL.map(k => [k, {url: `hunt/${k}.glb`, ...BEECH}]))}, '', onPart).then(() => { for (const k of SMALL) split(k, 'trunk', k + '-top', k + '-stump'); })]);
}

/* ---------- shape of the ground: the ride and the lawns are flat, the canal is cut into them ---------- */
const wave = (x, z) => Math.sin(x * 0.17 + 1) * Math.cos(z * 0.21 + x * 0.05) + 0.5 * Math.sin(x * 0.31 + z * 0.24);
// The canal along the front of the road (Arnaud, 2026-12-24: every level has water or another liquid that mirrors): the ground makes room for it.
export const SPOUTS = []; // where water pours into the canal, in rules px, for the sound
export const CANAL = {from: 2.38, to: 9.6, water: -0.32, bed: -1.7};
export function groundAt(x, z) { const y = land(x, z), cut = smooth(CANAL.from + 0.02, CANAL.from + 0.3, z) * (1 - smooth(CANAL.to + 0.35, CANAL.to + 0.75, z)); return y + (CANAL.bed - y) * cut; }
const land = (x, z) => { return smooth(-3.4, -9, z) * (0.05 + 0.05 * wave(x, z)) + smooth(-50, -90, z) * 1.5 + smooth(1.75, 2.5, z) * -0.22 + smooth(2.6, 7, z) * (0.12 + 0.1 * wave(x * 1.4, z)) - smooth(9, 20, z) * 0.5; }
const GROUND = `${AREA_GLSL}float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float inTown(float x){return smoothstep(uTownL-.05,uTownL+.05,x)*(1.-smoothstep(uTownR-.05,uTownR+.05,x));}
// Early sun that falls through the arches: clear patches of light with cool shade between them (as in the design picture)
float dapple(vec3 p){vec2 q=p.xz+p.y*vec2(1.71,-.55);q+=.12*vec2(sin(uTime*.21+q.y),cos(uTime*.17+q.x));float d=vn(q*.56)+.47*vn(q*1.35)+.14*vn(q*4.3);return smoothstep(.59,.87,d);}
vec3 dt(float l,vec2 p){vec3 t=texture(uDetail,vec3(p,l)).rgb;return vec3(t.rg*2.-1.,t.b*2.);}
vec3 slab(vec2 p,vec2 size,float shift,out float gap){float r=floor(p.y/size.y);vec2 q=vec2(p.x/size.x+mod(r,2.)*shift,p.y/size.y);vec2 f=fract(q),id=floor(q);float e=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);gap=smoothstep(.012,.05,e+(vn(p*9.)-.5)*.02);return vec3(h21(id+3.),h21(id+9.),e);}
vec3 moss(vec2 p){float n=vn(p*.16)*.65+vn(p*.7+7.)*.35;vec3 c=mix(${lin(C.moss[0])},${lin(C.moss[1])},smoothstep(.2,.8,n));c=mix(c,${lin(C.moss[2])},smoothstep(.60,.95,vn(p*.27+31.))*.55);c*=.8+.45*vn(p*vec2(3.,11.));return mix(c,${lin(C.moss[3])},smoothstep(-9.,-34.,p.y)*.6);}
vec3 wild(vec2 p,out vec3 g){g=dt(9.,p*.32);vec3 s=mix(${lin(C.earth[0])},${lin(C.earth[1])},vn(p*vec2(.5,1.6))*.7+vn(p*3.1)*.3)*(.55+.45*g.z);float rut=smoothstep(.17,.05,abs(abs(p.y-.2+.12*sin(p.x*.23))-.82)+.07*vn(p*vec2(1.3,5.)));s*=1.-.26*rut;
 for(int i=0;i<2;i++){vec2 k=p*(i==0?2.1:3.3)+float(i)*17.,id=floor(k),f=fract(k)-.5;float r=h21(id),a=r*40.;f+=(vec2(h21(id+5.),h21(id+9.))-.5)*.5;f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;float l=smoothstep(.03,.0,length(f*vec2(1.,2.1))-.16)*step(.80,r+.16*vn(p*.4));s=mix(s,mix(${lin(C.leaf[0])},${lin(C.leaf[1])},h21(id+2.))*(.7+.5*f.x+.3),l);}return s;}
vec3 pave(vec2 p,float s,out vec3 g,out float rough){float gap;rough=.9;if(s<.5)return wild(p,g);
 if(s<1.5){vec3 q=slab(p.yx,vec2(9.,.30),.37,gap);g=dt(4.,vec2(p.y*.55+q.x*7.,p.x*.55));rough=.7;return mix(${lin('#33241f')},mix(${lin('#86604a')},${lin('#b18a6c')},q.x)*g.z*.5*1.9,gap);}
 if(s<2.5){vec3 q=slab(p,vec2(1.05,.58),.5,gap);g=dt(2.,p*.5+q.xy*5.);rough=.78;return mix(${lin(C.stone[2])},mix(${lin(C.stone[0])},${lin(C.stone[1])},q.x)*g.z*1.02,gap);}
 vec3 q=slab(p,vec2(.875),0.,gap);vec2 id=floor(p/.875),f=abs(fract(p/.875)-.5)*.875;float k=mod(id.x+id.y,2.);g=dt(2.,p*.45+q.xy*3.);rough=mix(.42,.36,k);float in_=smoothstep(.02,.0,abs(f.x+f.y-.40)-.012);vec3 c=mix(mix(${lin('#e6dccb')},${lin('#d2c4ae')},q.x),mix(${lin('#4f7b7a')},${lin('#6b918c')},q.y),k*.6)*mix(1.,g.z,.55);c=mix(c,${lin('#c9a970')},in_*(1.-k)*.8);return mix(${lin('#6f5238')},c,gap);}
`;

export function makeWorld(scene, sky) {
  const W = {}; scene.add(sky.mesh);
  // Strength of the evening, blue night and blood moon respectively.
  shared.uHuntTone = {value: new T.Vector3()};
  const inject = (m, tag, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, shared); f(s); }; m.customProgramCacheKey = () => tag; return m; };
  /* ---------- ground ---------- */
  const xs = [], zs = []; for (let x = LAND.from; x <= LAND.to; x += 1.6) xs.push(x); for (let z = -110; z < -30; z += 7) zs.push(z); for (let z = -30; z < -12; z += 1.6) zs.push(z); for (let z = -12; z < 9; z += 0.75) zs.push(z); for (let z = 9; z <= 44; z += 4) zs.push(z); zs.push(CANAL.from, CANAL.from + 0.1, CANAL.from + 0.3, CANAL.to + 0.35, CANAL.to + 0.55, CANAL.to + 0.75, 11.5); zs.sort((a, b) => a - b);
  const gp = [], gi = []; for (const z of zs) for (const x of xs) gp.push(x, groundAt(x, z), z);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { /* column by column: a stretch of road is one run of the list */ const a = j * xs.length + i, b = a + xs.length; gi.push(a, b, a + 1, b, b + 1, a + 1); }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
  const ground = W.ground = new T.Mesh(gg, inject(new T.MeshStandardMaterial({roughness: 1, envMapIntensity: 0.55}), 'huntground', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uDetail;varying vec3 vW;uniform float uTime,uTownL,uTownR,uStage,uFrom,uSpread,uNight;vec3 gN;float gR;${GROUND}`).replace('#include <color_fragment>', `
      vec2 q=vW.xz;float it=inTown(q.x),mid=smoothstep(-1.95,-1.9,q.y)*(1.-smoothstep(2.4,2.45,q.y));vec3 g1=dt(10.,q*.5),g0=dt(9.,q*.3),g2;float ro;
      vec3 gc=moss(q)*mix(.72,1.12,g1.z*.5)*mix(.86,1.12,vn(q*2.3));gN=vec3(g1.xy*.5,0.);gR=.95;
      gc=mix(gc,mix(${lin(C.earth[0])},${lin(C.earth[1])},vn(q*1.1))*g0.z*.9,smoothstep(.60,.82,vn(q*.4+11.))*.55);
      vec3 rc=pave(q,it>.5?(abs(q.x)<uSpread?uStage:uFrom):0.,g2,ro);
      gc=mix(gc,gc*.6,smoothstep(.9,.0,min(abs(q.y+1.92),abs(q.y-2.42)))*.7*(1.-mid));gc=mix(gc,rc,mid);gN=mix(gN,vec3(g2.xy,0.),mid);gR=mix(gR,ro,mid);
      float curb=smoothstep(.10,.07,min(abs(q.y+1.86),abs(q.y-2.3)))*smoothstep(.006,.03,abs(fract(q.x/2.4)-.5)*2.4-.02);gc=mix(gc,${lin('#5d4a3c')}*(1.+.4*g2.z),curb*.92);gR=mix(gR,.7,curb);
      gc*=mix(vec3(.50,.60,.74),vec3(1.22,1.15,.98),dapple(vW)*(1.-.75*uNight)+.45*uNight);
      diffuseColor.rgb=gc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(-gN.x,0.,gN.y,0.)).xyz*.5);');
    if (!FINE) s.fragmentShader = 'uniform vec3 uHuntTone;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight*=mix(vec3(1.),mix(vec3(.64,.62,.72),vec3(.66,.84,1.06),uHuntTone.y),uHuntTone.x);
      #include <opaque_fragment>`);
  })); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 2; scene.add(ground); // after what stands on it, before the mist
  W.lay = (x, r = 1e4) => { const n = xs.length - 1, one = (zs.length - 1) * 6; let a = 0, b = n; while (a < n - 1 && xs[a + 1] < x - r) a++; while (b > a + 1 && xs[b - 1] > x + r) b--; gg.setDrawRange(a * one, (b - a) * one); }; W.thick = W.graze = () => {}; // there is no meadow here
  // what the shared view asks for and this land doesn't have
  W.grass = {geometry: {}}; const none = () => ({value: new T.Color()}); W.water = {material: {uniforms: {fogColor: none(), deep: none(), shallow: none(), glint: none()}}, getRenderTarget: () => ({setSize() {}})}; W.farMats = []; W.far = new T.Group();
  shared.uMoss.value.set(C.overgrow); // the park has an open sky painted by its lights: the wall of the castle stands too far away to see

  /* ---------- planting ---------- */
  const chunks = [], plant = (names, cx, o = {}) => { for (const [name, list] of Object.entries(names)) { if (!list.length) continue; const g = many(name, list, o.lod || 0, {shadow: o.shadow, solid: o.solid}); if (o.layer) g.traverse(m => m.layers.set(o.layer)); scene.add(g); chunks.push({g, x: cx, r: o.r || 90, wild: !!o.wild, fine: !!o.fine}); } }, put = (o, name, e) => (o[name] ||= []).push(e);
  const GRAIN = 'float hh1(vec2 v){vec3 a=fract(v.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}float hn(vec2 v){vec2 b=floor(v),f=smoothstep(0.,1.,fract(v));return mix(mix(hh1(b),hh1(b+vec2(1,0)),f.x),mix(hh1(b+vec2(0,1)),hh1(b+1.),f.x),f.y);}';
  // Copper beech (after the design picture): dark plum hearts, leaves in clumps, and only the tips glow where a patch of sun lies on them.
  // Reuse the beech's dapple and copper mask. Catch the last light only
  // on exposed leaf clusters, keeping the inside of the arch in plum shade.
  const eveningBeech = FINE ? `
      if(uFine>0.){
        float high=smoothstep(.35,5.,vW.y);
        float copper=smoothstep(.56,1.19,d)*(.22+.78*high);
        vec3 leaf=outgoingLight*mix(vec3(.82,.59,1.08),vec3(1.21,.85,.98),copper);
        float lit=copper*step(14.5,vK);
        leaf+=lit*(vec3(.055,.007,.015)+tip*vec3(.31,.094,.013))*(1.-.53*uNight);
        // A copper edge against the plum heart of each cluster.
        leaf.g+=leaf.r*(.03+.048*copper);
        leaf.b*=.8;
        leaf+=vec3(.035,.013,.018)*(1.-uNight)*(.38+.62*copper);
        outgoingLight=mix(outgoingLight,leaf,uFine);
      }` : '';
  const beech = (tag, gain, glow) => { const mat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.82, envMapIntensity: 0.45}); mat.userData.sun = true; return inject(mat, tag, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _kj;flat varying float vK;varying vec3 vW;uniform float uTime,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vK=_kj.x;{vec4 q=vec4(position,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vW=(modelMatrix*q).xyz;}if(vK>8.5&&vK<15.5)transformed+=normal*.03*uWind*sin(uTime*1.7+vW.x*1.3+vW.y*2.1);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying float vK;varying vec3 vW;uniform float uNight;uniform vec3 uHuntTone;${FINE ? 'uniform float uFine;' : ''}${GRAIN}`).replace('#include <opaque_fragment>', `{
      vec2 p=vW.xz+vW.y*vec2(1.71,-.55);float d=hn(p*.56)+.47*hn(p*1.35)+.14*hn(p*4.3);vec2 l=vW.xz+vW.y*vec2(.34,1.21);
      // Break up the long slant of the sun dapple after sunset. Reuse
      // the smaller patches on the leaves instead of another noise sample.
      float cluster=hn(l*2.);
      // Keep the coarse dapple in the shade, not on the leaf faces.
      d=mix(d,.59+.38*cluster,.58*uHuntTone.x);
      float far=smoothstep(26.,70.,length(vViewPosition));
      vec3 c=outgoingLight*mix(vec3(.44,.62,.75),vec3(1.2,1.15,.97),smoothstep(.59,.87,d));c*=mix(.72+.38*hn(l*19.)+.24*hn(l*67.),1.,far);c*=.48+.38*cluster+.54*mix(hn(l*8.),.5,far);
      c*=.40+.60*smoothstep(0.,2.8,vW.y);c*=mix(vec3(.55,.62,1.12),vec3(1.05,.95,.95),smoothstep(.76,1.24,d));float tip=step(14.5,vK)*step(vK,15.5)*smoothstep(.10,.34,vColor.r-vColor.b);c=mix(c,c*.5+vec3(.74,.225,.027)*smoothstep(${glow},1.25,d)*(1.-.88*uNight),tip);
      outgoingLight=mix(c*${gain},outgoingLight*.75,.45*uNight);${eveningBeech}
      // Use the same clumps on phones. Moonlit leaves keep their gold tips.
      vec3 tones=uHuntTone;
      float sunlit=smoothstep(.57,1.24,d);
      float rim=tip*sunlit;
      vec3 leaf=outgoingLight;
      leaf+=tones.x*(vec3(.002,.001,.003)+vec3(.023,.007,.008)*sunlit);
      vec3 blue=leaf*vec3(.40,.98,.90)+vec3(.001,.003,.008)+rim*vec3(.31,.142,.023);
      vec3 bronze=vec3(leaf.r*.88,leaf.g*.59+.103*leaf.r,.21*leaf.b+.036*leaf.r);
      bronze+=vec3(.004,.002,.001)+rim*vec3(.24,.062,.007);
      outgoingLight=mix(mix(leaf,blue,tones.y),bronze,tones.z);
      // The hedge mesh has individual folded leaves. Read their painted
      // veins and the direction of each face instead of blurring the crown.
      float face=clamp(.44+.58*normal.y-.31*normal.x,.0,1.);
      float blade=smoothstep(.018,.19,vColor.r)*(.26+.74*face);
      float exposed=smoothstep(.51,1.08,d)*(.20+.80*smoothstep(.6,5.,vW.y));
      vec3 glint=mix(vec3(.214,.043,.009),vec3(.13,.058,.022),tones.y);
      vec3 cutLeaf=outgoingLight*(.54+blade*1.16)+glint*blade*exposed;
      outgoingLight=mix(outgoingLight,cutLeaf,tones.x*step(14.5,vK));
      float foot=1.-smoothstep(.5,3.8,vW.y);
      outgoingLight*=mix(vec3(1.),vec3(.38,.51,.77),tones.x*foot);
    }
      #include <opaque_fragment>`); }); }, hedgeMat = beech('hedge', '1.8', '.82'), treeMat = beech('beech', '2.7', '.70'); // the trees by the road are lighter than the hedge behind them
  // Warm transmission on the upper blades, using their existing vertex colour.
  const eveningGrass = FINE ? `
    if(uFine>0.){
      float blade=smoothstep(.04,.27,vUp);
      vec3 straw=outgoingLight*mix(vec3(.54,.44,.55),vec3(.91,.86,.73),blade);
      straw+=diffuseColor.rgb*vec3(.39,.34,.075)*blade*(.42+.58*vTone);
      float grass=smoothstep(.23,.48,diffuseColor.g/max(.001,diffuseColor.r));
      straw+=diffuseColor.rgb*vec3(.06,.36,.065)*grass*(1.-blade);
      outgoingLight=mix(outgoingLight,straw,uFine);
    }` : '';
  const grassMat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.8, envMapIntensity: 0.5}); inject(grassMat, 'drygrass', s => { // bends in the wind, lets light through, and varies in colour from tuft to tuft
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;varying float vTone,vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 w0=instanceMatrix[3].xyz;vTone=fract(sin(dot(w0.xz,vec2(12.98,78.23)))*4375.5);vUp=position.y;float h=clamp(position.y*2.2,0.,1.);transformed.xz+=vec2(.05,.02)*h*uWind*(sin(uTime*1.3+w0.x*.7+position.x*2.)+.4*sin(uTime*2.9+position.z*4.+w0.x));}');
    s.fragmentShader = (FINE ? 'uniform float uFine;\n' : '') + s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTone,vUp;uniform vec3 uSunDir,uSunCol;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.8,1.35,vTone)*mix(.55,1.2,smoothstep(.0,.22,vUp));')
      .replace('#include <opaque_fragment>', '{vec3 sv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);float back=pow(clamp(dot(normalize(vViewPosition),-sv),0.,1.),2.);outgoingLight+=diffuseColor.rgb*uSunCol*(.10+.6*back)*smoothstep(.05,.3,vUp);}' + eveningGrass + '\n#include <opaque_fragment>'); }); const plantMat = grassMat;
  const HEDGES = ['hedge-a', 'hedge-b'], WIDE = 10; // one module of the hedge: ten metres, with one arch cut through it
  const row = (z, wide, tall, lod, r, shadow, wild, shift = 0, full = 1) => {
    const step = WIDE * wide;
    for (let i = Math.ceil((LAND.from + 90) / step); i * step - 90 < LAND.to; i++) {
      const centre = (i + .5) * step - 90 + shift;
      if (rnd(i, z + 9) > full || wild && Object.values(PLACES).some(([a,b]) => centre > a && centre < b)) continue;
      const o = {}, name = HEDGES[Math.floor(rnd(i, z) * 2)], g = weigh('glade', centre);
      put(o, name, {x: centre, z: z - g * 3.4, y: -.1, s: wide,
        tall: tall / wide * (1 + g * .75), turn: rnd(i, z + 3) < .5 ? 0 : Math.PI});
      plant(o, centre, {lod, r, shadow, wild, solid: hedgeMat});
    }
  };
  const FRONT = 14.3; // metres of one piece of the front hedge
  row(-10.6, FRONT / WIDE, 1.14, 0, 44, true, true); row(-26, 1.6, 1.35, 1, 66, true, false, 5, 0.42); row(-46, 1.9, 1.7, 2, 96, false, false, 2, 0.5); // the far rows have gaps: through the arches you see the sky
  for (let cx = LAND.from; cx < LAND.to; cx += 24) { // clipped cones and tents between the hedges
    const near = {}, mid = {}, tents = {}, far = {}; for (let i = 0; i < 2; i++) { const x = cx + (i + 0.15 + rnd(i, cx) * 0.7) * 12; if (rnd(i, cx + 5) < 0.75) put(near, 'spire', {x, z: -7.9 - rnd(i, cx + 1) * 1.1, y: -0.1, s: 0.72 + rnd(i, cx + 2) * 0.25, tall: 0.8 + rnd(i, cx + 4) * 0.35, turn: i + rnd(i, cx + 3) * 6}); }
    for (let i = 0; i < 4; i++) put(mid, 'spire', {x: cx + (i + rnd(i, cx + 20) * 0.8) * 6, z: -15 - rnd(i, cx + 21) * 6, y: -0.1, s: 1.25, tall: 0.9 + rnd(i, cx + 22) * 0.6, turn: i + rnd(i, cx + 23) * 6}); for (let i = 0; i < 4; i++) put(far, 'spire', {x: cx + (i + rnd(i, cx + 30) * 0.8) * 6, z: -32 - rnd(i, cx + 31) * 8, y: -0.1, s: 1.5, tall: 1 + rnd(i, cx + 32) * 0.8, turn: i});
    if (rnd(cx, 40) < 0.7) put(tents, 'tent', {x: cx + 4 + rnd(cx, 41) * 16, z: -18 - rnd(cx, 42) * 4, y: -0.06, s: 0.75 + rnd(cx, 43) * 0.2, turn: rnd(cx, 44) * 1.4 - 0.7}); if (rnd(cx, 45) < 0.5) put(tents, 'tent', {x: cx + rnd(cx, 46) * 22, z: -36 - rnd(cx, 47) * 5, y: -0.06, s: 1, turn: rnd(cx, 48) * 1.4 - 0.7});
    plant(near, cx + 12, {shadow: true, r: 46, wild: true, solid: hedgeMat}); plant(mid, cx + 12, {lod: 1, r: 60, solid: hedgeMat}); plant(far, cx + 12, {lod: 1, r: 80, solid: hedgeMat}); plant(tents, cx + 12, {lod: 1, r: 70});
  }
  for (let cx = LAND.from; cx < LAND.to; cx += 12) { // dry grass in patches with short lawn between them, fallen leaves on the ride
    const back = {}, low = {}, bank = {}, dry = {}, stars = {}, group = (o, n, x0, z0, wx, wz, s, k, name = 'sedge') => { for (let i = 0; i < n; i++) { const a = rnd(i, k) * 6.28, r = Math.sqrt(rnd(i, k + 1)), x = x0 + Math.cos(a) * r * wx, z = z0 + Math.sin(a) * r * wz; put(o, name, {x, z, y: groundAt(x, z) - 0.02, s: s * (0.7 + rnd(i, k + 2) * 0.7), tall: 1.15 + rnd(i, k + 4) * 0.8, turn: rnd(i, k + 3) * 6.28}); } };
    for (let i = 0; i < 2; i++) group(back, 70, cx + (i + rnd(i, cx + 60)) * 6, -3.7 - rnd(i, cx + 61) * 2.6, 1.7, 1.0, 1.3, cx * 11 + i * 19); for (let i = 0; i < 2; i++) group(low, 34, cx + (i + rnd(i, cx + 54)) * 6, 11 + rnd(i, cx + 55) * 0.5, 2.2, 0.5, 1.2, cx * 5 + i * 13); for (let i = 0; i < 2; i++) group(bank, 50, cx + rnd(i, cx + 56) * 12, 13.2 + rnd(i, cx + 57) * 3, 3.2, 1.2, 1.6, cx * 7 + i * 11);
    group(dry, 14, cx + 6, 0.4, 7, 1.7, 1, cx * 3, 'litter'); group(dry, 8, cx + 6, -2.9, 7, 0.8, 1.1, cx * 3 + 1, 'litter'); for (const o of dry.litter) { o.y += 0.03; o.tall = 1; } group(stars, 5, cx + rnd(cx, 63) * 12, -4.4, 2.4, 1.6, 1, cx * 13, 'plant-a'); group(stars, 5, cx + rnd(cx, 64) * 12, -4.8, 2.2, 1.5, 1, cx * 17, 'plant-b');
    if (PHONE && grass) grass.clearRide(W, scene, many, grassMat, cx + 6, back, stars);
    plant(back, cx + 6, {r: 36, wild: true, fine: true, solid: grassMat}); plant(low, cx + 6, {r: 32, fine: true, solid: grassMat, layer: 1}); plant(bank, cx + 6, {r: 38, solid: grassMat, layer: 1}); plant(dry, cx + 6, {r: 30, fine: true, layer: 1}); plant(stars, cx + 6, {r: 30, fine: true, wild: true, solid: grassMat, layer: 1});
  }
  /* ---------- the canal of wine: stone banks, copper leaves on it. All of it on layer 1: the mirror leaves it out ---------- */
  const canal = W.canal = createLiquid(T, {preset: 'wine', x: (LAND.from + LAND.to) / 2, length: LAND.to - LAND.from, farZ: CANAL.from, nearZ: CANAL.to, y: CANAL.water, own: false, most: [960, 640]}); canal.mesh.renderOrder = 1; canal.mesh.layers.set(1); scene.add(canal.mesh); ground.layers.set(1);
  for (let cx = LAND.from; cx < LAND.to; cx += 24) {
    const banks = {}, float = {}; for (let i = 0; i < 3; i++) put(banks, 'bank', {x: cx + i * 8 + 4, y: 0, z: 0});
    for (let i = 0; i < 9; i++) { const side = i % 2, x = cx + (i + rnd(i, cx + 80)) * 2.6; put(float, 'litter', {x, y: CANAL.water + 0.015, z: side ? 7.9 + rnd(i, cx + 81) * 1.3 : 2.9 + rnd(i, cx + 81) * 1.2, s: 0.9 + rnd(i, cx + 82) * 0.4, turn: rnd(i, cx + 83) * 6.28}); }
    if (rnd(1, cx + 84) < 0.6) { const x = cx + 8 * Math.floor(rnd(2, cx + 84) * 3); put(banks, 'spout', {x, y: 0, z: CANAL.from}); SPOUTS.push(x * 20); }
    plant(banks, cx + 12, {r: 44, layer: 1}); plant(float, cx + 12, {r: 40, fine: true, layer: 1});
  }
  // Rings on the wine: every now and then one where something small falls in, and where the rules say so.
  let drop = 1; W.wet = (dt, x) => { canal.update(dt); if ((drop -= dt) < 0) { drop = 0.8 + Math.random() * 1.6; canal.ripple(x + (Math.random() - 0.5) * 24, 3.4 + Math.random() * 5, 0.25 + Math.random() * 0.3); } };
  /* ---------- landmarks: fountains with bronze hares, tents and wagons of the royal hunt, hedges that close both ends of the ride ---------- */
  const marks = W.marks = [], mark = (name, x, z, o = {}) => { const g = still(name, 1); g.position.set(x, groundAt(x, z) - (o.sink || 0), z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); scene.add(g); marks.push({g, x, wild: !!o.wild}); return g; };
  for (const x of [58.5, 150, 172.3]) mark('fountain', x, -5.7, {s: 0.95, turn: -0.35}); // bronze hares that pour wine
  for (const [x, z, k, s, t] of [[-24, -7, 'tent', 0.9, 0.4], [44, -8.6, 'tent', 0.85, -0.3], [68, -5.6, 'wagon-prop', 0.95, 0.25], [74, -7.4, 'tent', 0.95, 0.5], [122, -5.6, 'wagon-prop', 0.95, -0.2], [134, -7.6, 'tent', 0.9, 0.3], [182, -7.4, 'tent', 1, 0.35], [193, -5.5, 'wagon-prop', 0.95, -0.35], [220, -7.8, 'tent', 1.05, 0.2], [244, -8.4, 'tent', 1.05, -0.3], [262, -8.6, 'tent', 1.1, 0.4]]) mark(k, x, z, {s, turn: t, wild: true});
  // the tents of the royal hunt: two streets of them on an open lawn
  for (const [x, z, k, s, t] of [[98.5, -12, 'tent', 1.15, 0.3], [105, -13.5, 'tent', 1.3, -0.15], [114.5, -12.5, 'tent', 1.2, 0.25], [121, -13, 'tent', 1.1, -0.35], [101.5, -20, 'tent', 1.35, -0.2], [110, -21, 'tent', 1.6, 0.05], [118, -20, 'tent', 1.35, 0.3], [109.7, -9.6, 'wagon-prop', 1, 0.15], [96.8, -8.6, 'wagon-prop', 0.95, -0.3]]) mark(k, x, z, {s, turn: t});
  // the fountain court: a great fountain between clipped cones, a smaller one on each side
  mark('fountain', 159.8, -13, {s: 1.75, turn: 0});
  { const o = {}; for (const d of [5.4, 9, 12.6]) for (const k of [-1, 1]) put(o, 'spire', {x: 159.8 + k * d, z: -11.4 - (d - 5) * 0.25, y: -0.1, s: 0.8, tall: 0.95, turn: d}); for (const d of [3.4, 7.2, 11]) for (const k of [-1, 1]) put(o, 'spire', {x: 159.8 + k * d, z: -19.5, y: -0.1, s: 1.1, tall: 1.5, turn: d + 1});
    for (const [a, b] of Object.values(PLACES)) for (const [x, k] of [[a, 1], [b, -1]]) { put(o, 'spire', {x: x + k * 0.6, z: -10.5, y: -0.1, s: 1.55, tall: 2.12, turn: k}); put(o, 'spire', {x: x + k * 3.6, z: -9.6, y: -0.1, s: 0.8, tall: 1, turn: 2}); } // tall cones close the cut ends of the hedge
    for (const e of o.spire) plant({spire: [e]}, e.x, {shadow: true, r: 60, solid: hedgeMat}); }
  mark('way-in', -54, 0); // the hunting tent Sella came through, out of the kennels
  const ends = {}; for (const [x, z, t] of [[-59.2, 3, 1.57], [-59.2, -7, 1.57], [-60.2, 13, 1.57], [279, 4, 1.57], [279, -7, 1.57], [280, 14, 1.57]]) put(ends, 'hedge-a', {x, z, y: -0.1, s: 1.1, tall: 1.1, turn: t}); for (const e of ends['hedge-a']) plant({'hedge-a': [e]}, e.x, {r: 60, shadow: true, solid: hedgeMat});

  /* ---------- trees that can be cut stand along the road. Inside the town they move behind its wall ---------- */
  const D = new T.Object3D(), kindOf = o => SMALL[/teal|pink/.test(o.kind) ? 1 : 0], road = {}; for (const k of SMALL.flatMap(k => [k, k + '-stump'])) { road[k] = many(k, [], 0, {max: 90, shadow: true, wide: true, solid: treeMat}); scene.add(road[k]); }
  const sizeOf = i => 0.9 + rnd(i, 61) * 0.22, treeZ = (x, r) => (x > ARENA ? -6.2 : -3.3) - r * 2.6;
  let grown = {}, stood = [0, 1e4]; W.trees = (list, hidden) => { grown = {}; list.forEach((o, i) => { const k = kindOf(o) + (o.cut ? '-stump' : ''), inn = hidden(o.x), r = rnd(i, 60); if (o.cut && inn) return; D.position.set(X(o.x), 0, inn ? -12.6 - r * 3 : treeZ(o.x, r)); D.position.y = groundAt(D.position.x, D.position.z) - 0.08; D.rotation.set(0, r * 6.28, 0); D.scale.setScalar(sizeOf(i)); D.updateMatrix(); (grown[k] ||= []).push([D.position.x, D.matrix.clone()]); }); W.stand(); };
  W.stand = (x = stood[0], r = stood[1]) => { stood = [x, r]; for (const k in road) { let n = 0; for (const [at, matrix] of grown[k] || []) if (Math.abs(at - x) < r) { for (const m of road[k].children) m.setMatrixAt(n, matrix); n++; } for (const m of road[k].children) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } } }; // only the trees in the picture
  // A cut tree tips over its stump; its branches carry it, so the trunk comes to rest above the ground and then settles.
  const falling = []; W.fell = (o, i, side) => { const k = kindOf(o) + '-top', g = new T.Group(), m = still(k, 0, {solid: treeMat}), r = rnd(i, 60), z = treeZ(o.x, r), s = sizeOf(i); m.rotation.y = r * 6.28; g.add(m); g.position.set(X(o.x), groundAt(X(o.x), z) - 0.08 + M[k].pivot[1] * s, z); g.scale.setScalar(s); scene.add(g); falling.push({g, t: 0, side, y: g.position.y}); };
  W.falls = dt => { for (const f of [...falling]) { f.t += dt; const k = clamp01(f.t / 1.1), hop = f.t > 1.1 ? 0.06 * Math.exp(-(f.t - 1.1) * 5) * Math.abs(Math.sin((f.t - 1.1) * 13)) : 0; f.g.rotation.z = -f.side * (1.42 * k ** 3 - hop); f.g.position.y = f.y + 0.75 * k ** 4 - Math.max(0, f.t - 1.9) * 1.5; if (f.t > 3.8) { scene.remove(f.g); falling.splice(falling.indexOf(f), 1); } } };

  /* ---------- the air: a little gold haze between the far hedges, shafts of early sun, dust in them ---------- */
  const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const mistU = {color: {value: new T.Color(C.mist)}, sun: {value: 1}}, sheets = [[-16, 4, 0.10, 0.035], [-29, 9, 0.22, 0.02]].map(([z, high, a, v]) => { const m = new T.Mesh(new T.PlaneGeometry(130, high), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTime: shared.uTime, c: mistU.color, a: {value: a}, v: {value: v}}, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uTime,a,v;uniform vec3 c;varying vec2 u;varying vec3 w;${NOISE}void main(){vec2 p=vec2(w.x*.12-uTime*v*3.,w.y*.4+w.z);float k=n(p)*.6+n(p*2.3+4.)*.4;gl_FragColor=vec4(c,min(.85,a*smoothstep(.2,.8,k+.2)*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.2,u.y)*2.));}`})); m.position.set(0, high / 2 - 0.4, z); m.renderOrder = 3; m.layers.set(1); m.frustumCulled = false; scene.add(m); return m; });
  const SHAFTS = 9, shaftU = {uTime: shared.uTime, c: {value: new T.Color(C.shaft)}, a: {value: 1}}, shaftMat = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: shaftU, vertexShader: 'varying vec2 u;varying float k,fade;void main(){u=uv;k=modelMatrix[3].x;fade=modelMatrix[2].z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,a;uniform vec3 c;varying vec2 u;varying float k,fade;${NOISE}void main(){float e=smoothstep(0.,.4,u.x)*smoothstep(1.,.6,u.x);float rib=.6+.4*n(vec2(u.x*7.+k,uTime*.12));gl_FragColor=vec4(c,e*rib*smoothstep(0.,.3,u.y)*smoothstep(1.,.75,u.y)*(.8+.2*sin(uTime*.31+k))*a*fade);}`});
  const shafts = []; for (let i = 0; i < SHAFTS * 2; i++) { const w = 0.5 + rnd(i, 200) ** 2 * 3.4, m = new T.Mesh(new T.PlaneGeometry(w, 24), shaftMat); m.userData = {at: (i + rnd(i, 201) * 0.8) * (64 / SHAFTS / 2), z: -4.4 - rnd(i, 202) * 14, high: 7.2, lean: (rnd(i, 203) - 0.5) * 0.12}; m.renderOrder = 4; m.layers.set(1); m.frustumCulled = false; scene.add(m); shafts.push(m); }
  // light: direction of the sun, how strong it is by day (0 to 1), colour of the mist
  const rose = new T.Color('#ff9d4c'), gold = new T.Color('#ffca62'), plum = new T.Color('#61385e');
  W.air = (x, dir, day, fog, open, eye) => { for (const m of sheets) m.position.x = x; mistU.color.value.set(C.mist).lerp(fog, 0.55); const lean = Math.max(-0.95, Math.min(0.95, Math.atan2(dir.x, dir.y) * 0.8)); shaftU.a.value = 0.02 + 0.13 * day;
    if (FINE) {
      const f = shared.uFine.value;
      const court = weigh('court', x) * (1 - smooth(.15, .55, shared.uNight.value));
      shaftU.a.value *= 1 - (.53 - .28 * court) * f * smooth(.5, .9, shared.uNight.value);
      shaftU.c.value.copy(gold).lerp(rose, f * (1 - court));
      mistU.color.value.lerp(plum, .62 * f);
    }
    const tone = shared.uHuntTone.value;
    mistU.color.value.lerp(fog, .9*tone.y + .7*tone.z);
    shaftU.c.value.lerp(fog, .95*tone.y);
    shaftU.a.value *= 1 - .68*tone.y - .82*tone.z;
    // Fan the shafts slightly towards the disc, anchored in the garden.
    const sun = sky.u.daySun.value;
    shaftU.a.value *= (1 - .66*tone.x) * sky.u.uSkySide.value;
    for (const m of shafts) {
      const u = m.userData, at = u.at + 64 * Math.round((x - u.at) / 64);
      const d = eye.z - u.z, dx = eye.x + sun.x*d - at, dy = eye.y + sun.y*d;
      // The rays suit a distant source. Keep a little convergence near the disc.
      const fan = .08 * open;
      m.position.set(at + fan*.5*dx, lerp(u.high, .5*dy, fan), u.z);
      m.rotation.z = lerp(-lean + u.lean, -Math.atan2(dx, dy), fan);
      m.scale.y = lerp(1, Math.sqrt(dx*dx + dy*dy) / 24, fan);
      m.scale.z = 1 - open * smooth(19, 30, Math.abs(at - x));
    }
  };
  { const N = 130, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([rnd(i, 1) * 50, 0.3 + rnd(i, 2) * 8, -12 + rnd(i, 3) * 15], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.motes = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uTime: shared.uTime, uCam: shared.uCam, uNight: shared.uNight, high: {value: 720}, c: shaftU.c}, vertexShader: 'uniform float uTime,uCam,uNight,high;varying float a;void main(){vec3 p=position;float k=p.x*7.3;p.x=mod(p.x+uTime*.16+sin(uTime*.3+k)*.5-uCam+25.,50.)-25.+uCam;p.y=mod(p.y-uTime*.06,8.)+sin(uTime*.4+k)*.25;vec4 m=modelViewMatrix*vec4(p,1.);a=(.35+.65*smoothstep(.0,.9,sin(uTime*.9+k*3.)*.5+.5))*(1.-smoothstep(20.,25.,abs(p.x-uCam)));gl_Position=projectionMatrix*m;gl_PointSize=mix(.05,.08,uNight)*(.6+.8*fract(k))*high/-m.z*1.6;}', fragmentShader: 'uniform vec3 c;uniform float uNight;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(c,vec3(.7,.8,1.3),uNight)*smoothstep(1.,.0,d)*a*.8,1.);}'})); W.motes.frustumCulled = false; W.motes.layers.set(1); scene.add(W.motes); }

  W.castle = new T.Group(); W.castle.userData = {haze: {value: new T.Color()}, hazeAmount: {value: 0}, first: {value: 0}, relod() {}}; // no floating castle: we are inside it
  // Where the front hedge stops for the town, a tall clipped cone closes its cut end, with a small one beside it.
  const posts = [0, 1].map(k => { const g = new T.Group(); for (const [dx, z, s, tall] of [[0, -10.5, 1.55, 2.12], [k ? -3 : 3, -9.6, 0.8, 1.0]]) { const m = still('spire', 0, {solid: hedgeMat}); m.position.set(dx, -0.1, z); m.scale.set(s, tall, s); g.add(m); } scene.add(g); return g; });
  const close = hidden => { const at = i => i * FRONT - 90, off = i => hidden(at(i + 0.5)), n = Math.ceil((LAND.to + 90) / FRONT); let a = Math.ceil((LAND.from + 90) / FRONT); while (a < n && !off(a)) a++; let b = a; while (b < n && off(b)) b++; posts.forEach((g, k) => { g.visible = a < n; g.position.x = at(k ? b : a); }); };
  W.update = (x, hidden, near = 1, coarse = 0, behind = 0) => { close(hidden);
    for (const c of chunks) { const d = Math.abs(c.x - x); c.g.visible = d < (c.fine ? c.r * near * (1 + behind * 0.5) : c.r) && !(c.wild && hidden(c.x)); }
    for (const m of marks) { const d = Math.abs(m.x - x); m.g.visible = d < 90 && !(m.wild && hidden(m.x)); relod(m.g, (d < 40 ? 0 : 1) + coarse); }
  };
  grass?.plant(W, scene, groundAt, treeZ);
  return W;
}
