// What only level 8 has in its picture: the floor of the sea and its canal, the shell buildings, springs and bubbles, the Old Nautilus and the giant bubble that carries the last part of its fight. All models are by Astra (deep/).
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {X, Y, clamp01, lerp, smooth} from './kit.js';
import {PHONE, FINE} from './mat.js';
import {daySunColor} from './sky.js';
import {M, have, still as model, figure} from './models.js';
import {flat, prepare} from './flat.js';
import {file as foeFile} from './foes.js';
import {loadGlb} from './glb.js';
import {split} from './parts.js';
import {OPEN, MIST, KEYS, weigh} from './areas.js';
import {loadLand, LAND} from './world.js';
import {cutShell, prepareChange, changing, inFrame} from './change.js';
import {leaveSleep} from './waking.js';
import {nautilus, poseNautilus} from './boss.js';
import {loadIsle, makeIsle, redZone} from './isle.js';
import {makeBubbles} from './bubbles.js';
import {openTitle as springTitle} from './spring-title.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)

/* ---------- the buildings. One house and one workshop serve several trades; the banner beside the door says which ---------- */
export const BUILT = ['hall', 'home-a', 'home-b', 'builder-hut', 'bowmaker', 'armourer', 'workshop', 'gate-wall', 'town-wall', 'archer-tower', 'lamp', 'ledge'];
export const INSIDE = true, PERCH = [-2.7, -2.7], rock = () => new T.Group(); // nobody throws rocks here
const HOUSE = {url: 'deep/house.glb', joints: false}, SHOP = {url: 'deep/workshop.glb', joints: false}, FILES = {'home-a-0': {...HOUSE, size: 0.68}, 'home-b-0': {...HOUSE, size: 0.76}, 'builder-hut-0': {...SHOP, size: 0.78}, 'bowmaker-0': {...SHOP, size: 0.84}, 'armourer-0': {...SHOP, size: 0.84}, 'workshop-0': {...SHOP, size: 0.88},
  'lamp-0': {url: 'deep/lamp.glb', joints: false}, portal: {url: 'deep/portal.glb'}, 'way-out': {url: 'deep/lift.glb'}, 'ledge-0': {url: 'deep/ledge-a.glb', joints: false}, 'ledge-3': {url: 'deep/ledge-b.glb', joints: false}, 'ledge-4': {url: 'deep/ledge-c.glb', joints: false},
  ...Object.fromEntries([0, 1, 2, 3].flatMap(i => [[`hall-${i}`, {url: `deep/hall-${i + 1}.glb`}], [`wall-${i}`, {url: `deep/wall-${i + 1}.glb`}], [`wall-${i}.1`, {url: `deep/wall-${i + 1}.1.glb`, joints: false}], [`archer-tower-${i}`, {url: `deep/tower-${i + 1}.glb`, joints: false, size: TOWER_SIZE}]]))};
const WALL_SIZE = [0.8, 0.9, 0.85, 0.8], piece = (name, solid) => { M[name] = {name, leaf: [], glass: [], joints: [], solid: [solid]}; };
const merge = list => mergeGeometries(list.map(g => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color', '_kj']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); return q; }));
async function loadTown() {
  await loadGlb(FILES); const lit = new Set();
  for (const n in FILES) if (n !== 'portal') for (const g of M[n].solid) { const c = g.attributes.color, k = g.attributes._kj; if (lit.has(c)) continue; lit.add(c); for (let i = 0; i < c.count; i++) if (k.getX(i) !== 13) c.setXYZ(i, c.getX(i) * 1.5, c.getY(i) * 1.5, c.getZ(i) * 1.5); } // a little lighter than Astra's studio picture: the trench is dim. 13: what shines
  const part = (name, joint, out) => { if (M[name].joints.some(j => j.name === joint)) split(name, joint, out, name); };
  for (let i = 0; i < 4; i++) {
    part(`hall-${i}`, 'vane', `vane-${i}`); for (const k of [0, 1, 2]) part(`wall-${i}`, `panel${k}`, `panel-${i}-${k}`);
    const w = WALL_SIZE[i], near = M[`wall-${i}`].solid[0], far = M[`wall-${i}.1`].solid[0], put = (g, x, y, z, at) => g.clone().scale(x, y, z).translate(0, 0, at);
    // Where the road goes through a wall: its thick part stands behind the road, the door swings across the road from it (view/gates.js) to a post on our side.
    piece(`gate-wall-${i}`, merge([put(near, w, w, w * 0.8, -2.75), put(far, w * 0.94, w * 0.94, w, -5.2), put(far, w * 0.94, w * 0.94, w, -7.9), put(M['lamp-0'].solid[0], 1.1, 1, 1.1, 1.62)]));
    piece(`town-wall-${i}`, put(far, 1.36, 0.68 + i * 0.06, 0.5, 0)); if (i > 1) M[`town-wall-${i}b`] = M[`town-wall-${i}`];
  }
}
export const first = () => Promise.all([loadLand(), loadTown()]);
export async function later() {
  const beasts = [...Object.keys(MOBS).map(foeFile), 'boss']; for (const n of beasts) await loadGlb({[n]: {url: `deep/${n}.glb`, kinds: {'polished shell': 'shell', 'violet shell': 'shell', pearl: 'shell'}}});
  for (const n of beasts) prepare(M[n]); cutShell(M.boss); await loadIsle(); return [];
}
// Things kept from the garden (wells, benches, rubble) take the colours of the sea floor; its ivy stays behind.
const TONE = {rock: [0.58, 0.52, 0.76], wood: [0.50, 0.34, 0.36]}, TONED = {rubble: ['rock', 0.12], well: ['wood', 0.25], bench: ['wood', 0.25], fence: ['wood', 0.25], 'planter-a': ['wood', 0.25], 'planter-b': ['wood', 0.25], signpost: ['wood', 0.25]};
function tone(name, [k, keep]) { const m = M[name]; if (!m) return; m.leaf = []; for (const g of m.solid) { const c = g.attributes.color, q = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; for (let j = 0; j < 3; j++) q[i * 3 + j] = v[j] * keep + l * TONE[k][j] * (1 - keep) * 1.05; } g.setAttribute('color', new T.BufferAttribute(q, 3)); } }

const CANAL = {deep: ['#1a66a8', '#4a3f94', '#0c2250'], sky: ['#6fb4ea', '#a98ad0', '#2c549a'], tint: ['#e4faff', '#f0d8f4', '#9fc0f4']}; // the canal by day, dusk and night
const LOOSE = [[0, 0.8], [1, 0.3], [2, 0.55]]; // which plate of a wall falls off at which damage

// A spring: a ring of shells that opens before a bubble leaves. Inside the town the keepers lay planks over it.
const vents = [], spring = () => { const f = flat(figure('spring'), M.spring.solid), root = new T.Group(), cover = model('spring-cover'); root.add(f.root, cover); vents.push(f); return {root, open(k, shut) { cover.visible = !!shut; f.root.visible = !shut; f.J.lidL.rotation.z = 1.49 * k; f.J.lidR.rotation.z = -1.49 * k; }}; };
export const openTitle = o => springTitle({...o, spring3: spring});

// Project the surface through the existing colour pass. Share its centre
// depth sample on both render paths, including phones without the fine look.
function seaSurface(pass, time, scene, mood, sunset) {
  const sun = new T.Vector4(), compile = pass.onBeforeCompile;
  pass.uniforms.trenchSun = {value:sun};
  pass.uniforms.trenchMood = mood;
  pass.uniforms.sunset = sunset;
  pass.uniforms.crossing = {value: new T.Vector4()};
  pass.uniforms.tide = time;
  // The phone's sliding backdrop already unpacks distance, but has no
  // depth buffer of its own in the final picture. Pack distance between
  // the alpha ranges reserved for people and lamps.
  const sheet = PHONE && scene.children.find(o =>
    o.material?.uniforms?.apart_ === pass.uniforms.apart_ && o.material.uniforms.ends)?.material;
  if (sheet) {
    sheet.uniforms.trenchSun = pass.uniforms.trenchSun;
    sheet.uniforms.trenchMood = mood;
    sheet.fragmentShader = 'uniform vec4 trenchSun,trenchMood;\n' + sheet.fragmentShader.replace(
      'gl_FragColor=vec4(c,1.);', 'gl_FragColor=vec4(c,trenchSun.y+trenchMood.x>0. ? .7+.003*min(d,100.) : 1.);');
  }
  pass.onBeforeCompile = function(shader, renderer) {
    compile.call(this, shader, renderer);
    shader.fragmentShader = 'float trenchZ;vec4 trenchSample;\n' + shader.fragmentShader
      .replaceAll('texture2D(t,v)', 'trenchSample')
      .replaceAll('texture2D(depth,v).r', 'trenchZ')
      .replace('void main()', 'void belowSurface()') + `
      uniform vec4 trenchSun,trenchMood,sunset,crossing;
      uniform float tide;
      void main(){
        trenchZ=texture2D(depth,v).r;
        trenchSample=texture2D(t,v);
        belowSurface();
        float day=trenchSun.y*(1.-white);
        float dark=trenchMood.x*(1.-white);
        if(day+dark<=0.)return;
        vec3 c=gl_FragColor.rgb;
        float beyond=lin(trenchZ)-trenchSun.w;
        ${sheet ? 'if(rest>.5 && trenchZ>=.99999)beyond=(trenchSample.a-.7)/.003-trenchSun.w;' : ''}
        if(dark>0.){
          // Cool the hulls and distant rock without lifting the people in
          // the lane. Preserve the amber centres and the bars across them.
          float rear=smoothstep(1.7,4.6,beyond);
          float farSea=smoothstep(13.,20.,beyond);
          vec3 blue=mix(vec3(.79,.74,.81),vec3(.98,.935,.91),trenchMood.w);
          vec3 shade=mix(blue,mix(vec3(.79,.53,.78),vec3(.83,.71,1.),farSea),trenchMood.y);
          vec3 night=c*shade+mix(vec3(.029,.006,.006),vec3(.0,.015,.006),trenchMood.y)*(1.-.77*farSea);
          float warm=smoothstep(.9,1.51,trenchSample.r)*smoothstep(.22,.47,c.g);
          vec3 amber=c*vec3(.985,.94,.74);
          vec3 toned=mix(c,night,rear);
          // Warm highlights on pale cloth stay cream. Limit the amber
          // response to emissive glass rather than bleaching out folds.
          float cloth=smoothstep(.53,.77,c.g)*(1.-smoothstep(.09,.25,c.r-c.g))*smoothstep(.07,.20,c.g-c.b);
          toned=mix(toned,vec3(.94*c.r,.89*c.g,mix(c.b,.81*c.g,.64)),cloth);
          toned=mix(toned,amber,warm*(1.-cloth));
          // Deepen the folds and outlines in the playing lane without
          // increasing face or armour highlights.
          float lane=1.-smoothstep(.64,1.04,abs(beyond-.17));
          float value=dot(c,vec3(.24,.61,.15));
          toned*=1.-lane*.52*(1.-smoothstep(.105,.32,value));
          // Separate the lit facets from the cool shadow between them.
          // The shoulder leaves lamps and very bright reflections alone.
          float plane=smoothstep(.86,1.52,abs(beyond-.17))*(1.-smoothstep(6.,12.,beyond));
          float tone=smoothstep(.18,.58,value);
          toned+=plane*toned*(1.-toned)*(.32*tone-.069)*(1.-warm);
          c=mix(c,toned,dark);
          gl_FragColor.rgb=c;
          if(day<=0.)return;
        }
        float west=sunset.w;
        vec3 gold=sunset.rgb;
        if(crossing.w>0. && beyond<8.){
          // Warm bounce from the lane onto nearby wood. Preserve the
          // unlit joints and separate dark clothing from the midtones.
          float actor=1.-smoothstep(.01,.12,abs(trenchSample.a-.5));
          float trim=smoothstep(.71,1.62,beyond)*(1.-smoothstep(4.,8.,beyond));
          float bounce=trim*(1.-actor)*smoothstep(.06,.27,c.g);
          c+=crossing.w*.47*bounce*c*(1.-c)*vec3(1.,.86,.68);
          c*=1.-crossing.w*actor*.32*(1.-smoothstep(.19,.57,c.g));
        }
        vec2 p=(v-crossing.xy)*vec2(trenchSun.z,1.);
        float drop=-p.y;
        float axis=p.x-crossing.z*drop;
        // Plum on the near faces, violet in the middle row, open water
        // between them. The light spreads further through the gaps.
        float distanceBlue=smoothstep(14.,21.,beyond);
        if(distanceBlue>0.){
          float deep=smoothstep(30.,48.,beyond);
          float nearSun=1.-smoothstep(.08,.81,abs(axis));
          vec3 rock=mix(vec3(.082,.128,.375),vec3(.055,.148,.42),smoothstep(19.,31.,beyond));
          vec3 sea=mix(rock,vec3(.042,.23,.46),deep);
          sea+=vec3(-.019,.105,.094)*nearSun*(.48+.52*deep);
          sea+=mix(1.12,.64,deep)*(c-vec3(.06,.12,.33));
          c=mix(c,max(vec3(.018),sea),distanceBlue*(1.-smoothstep(.24,.56,c.g)));
          c*=1.-trenchMood.z*distanceBlue*vec3(.18,.09,.08);
          if(west>0.){
            // The upper water scatters rose light. Keep the rock faces
            // cooler and let more amber through the channels between them.
            float high=smoothstep(.33,.9,v.y);
            float reach=1.-smoothstep(.0,1.36,abs(p.x));
            vec3 rose=vec3(.45,.118,.165)+gold*vec3(.25,.135,.03);
            vec3 wash=mix(vec3(.09,.127,.194),rose,reach*(.47+.53*high));
            c+=west*distanceBlue*high*(wash*(.77+.36*deep)-.14*c);
          }
        }else if(west>0. && beyond>1.3){
          float pane=smoothstep(.98,1.65,trenchSample.r)*smoothstep(.25,.55,c.g);
          c+=west*pane*vec3(.095,.12,.038);
        }
        // Moving folds inside one soft column. The back wall catches the
        // shaft, roofs catch just its caustics. The road uses seaLight.
        float x=axis/(.174+.072*max(0.,drop)+.058*west);
        if(abs(x)<1.12 && drop<.73 && beyond>1.3){
          float fold=sin(12.*x+.37*tide+.28*sin(6.*x-.32*tide));
          float rib=smoothstep(.42,1.,fold);
          float band=(.69+.207*rib+.036*fold)*(1.-smoothstep(.36,1.12,abs(x)));
          float beam=band*(1.-smoothstep(.21+.21*west,.79,drop));
          float back=smoothstep(4.,8.,beyond);
          float bounce=.13+.63*smoothstep(.21,.39,drop);
          beam*=back*mix(bounce,1.,smoothstep(17.,20.,beyond));
          beam*=1.-.85*smoothstep(.25,.55,c.r-c.b);
          vec3 shaft=mix(vec3(.01,.398,.303),vec3(.097,.168,.192),trenchMood.z);
          c=c*(1.-mix(vec3(.43,0.,0.),vec3(.05,.13,.34),west)*beam)
            +mix(shaft,gold*vec3(.52,.46,.24),west)*beam;
          float roof=smoothstep(1.3,1.9,beyond)*(1.-back)*smoothstep(.20,.32,drop)*(1.-smoothstep(.48,.59,drop));
          float wood=step(.13,abs(trenchSample.a-.5))*step(0.,trenchSample.a)*step(trenchSample.a,1.);
          c+=mix(vec3(.029,.247,.25),.32*gold,west)*roof*band*(.55+.58*rib)*smoothstep(.092,.405,c.g)*wood;
        }
        // A soft shoulder preserves the colour and drawing of the sand,
        // cloth and paving. Only the solar disc bypasses it.
        float peak=max(c.r,max(c.g,c.b)), hi=max(0.,peak-.85);
        c*=1.-(1.-.5*(1.-west)*clamp(trenchSample.a-1.,0.,1.))*hi*hi/((.11+hi)*max(.001,peak)); // by day window glass keeps half of what the shoulder takes

        // The sun is reflected on the water just beyond the wrecks and
        // giant shells. Only open water shows the disc and the broken glints.
        float core=0.;
        if(beyond>18. && v.y>.59-.5*crossing.w){
          float r=length(p);
          if(r<.39){
            float halo=1.-smoothstep(.02,.39,r);
            float hot=1.-smoothstep(.024,.137,r);
            vec3 light=mix(vec3(.122,.19,.14),.34*gold,west)*halo*halo
                      +mix(vec3(.175,.145,.09),.31*gold,west)*hot*hot;
            // Foreshortened wave fronts break up as they travel out from
            // the core. The same swell refracts the edge of the disc.
            float surface=smoothstep(.889,.983,v.y)*(1.-smoothstep(.075,.35,abs(p.x)));
            float edge=r;
            if(surface>0.){
              float swell=sin(60.*p.x+104.*p.y+tide*.44)+.61*sin(117.*p.x-133.*p.y-tide*.53);
              edge+=.00135*swell;
              float ring=length(vec2(.184*p.x,p.y-.044));
              float wave=sin(326.*ring+1.04*swell-tide*.88);
              float crest=smoothstep(.39,1.,wave)*(.57+.35*swell);
              light+=mix(vec3(.435,.33,.23),.46*gold,west)*surface*crest;
            }
            // Attenuate only the added radiance. The violet rock can
            // already have more blue than the orange light it receives.
            vec3 duskLight=gold*vec3(.92,.81,.87);
            vec3 glow=c+light*max(vec3(0.),1.-c);
            glow*=1.-vec3(.08,.13,.09)*hot;
            c=mix(min(c+light,vec3(.80,.92,.897)),glow,west);
            c=mix(c,mix(vec3(.55,.918,.912),duskLight,crossing.w),1.-smoothstep(.04,.067+.029*west,edge));
            core=1.-smoothstep(.047,.16,r);
            c=mix(c,mix(vec3(250.,250.,238.)/255.,gold,crossing.w),1.-smoothstep(.036,.051,edge));
          }
        }
        // The disc keeps its radiance until it passes behind the reef.
        gl_FragColor.rgb=mix(gl_FragColor.rgb,c,max(day,core*crossing.w*(1.-white)));
      }`;
  };
  return sun;
}

export function createLevel(o) {
  const {scene, camera, renderer, screen, W, focus, land, crowd, halo, seen, behindRoad, quality3, sun, sky, sky3, mixed, shared} = o; for (const n in TONED) tone(n, TONED[n]);
  // The actual lanterns are already visible by day. Collect their positions
  // even when the shared point lights are off, including lamps built into gates.
  const street = new Set(), cabins = new Set(), gates = new Set();
  const lamps = new Float32Array(4);
  const nearest = (slots, target) => {
    target.fill(1e4);
    let count = 0;
    for (const slot of slots) {
      if (!slot.m.visible || typeof slot.level !== 'number') continue;
      const x = slot.m.position.x;
      let i = Math.min(count, target.length);
      while (i && Math.abs(x - focus.x) < Math.abs(target[i - 1] - focus.x)) {
        if (i < target.length) target[i] = target[i - 1];
        i--;
      }
      if (i < target.length) target[i] = x;
      count++;
    }
  };
  let hour = null, golem = null, isle3 = null; const zone3 = redZone(scene), doors = [];
  let daylightSide = 0, arenaShade = 0, lastHour = -Infinity, skipping = false;
  const mood = shared.uTrenchMood.value;
  const solar = new T.Vector3();
  const surface = seaSurface(screen.last, shared.uTime, scene, shared.uTrenchMood, shared.uSunset);
  const crossing = screen.last.uniforms.crossing.value;
  const openWater = () => state === 'ready' ? 0 :
    (1 - smooth(0, 1, arenaShade)) * (1 - smooth(X(ARENA) - 18, X(ARENA), focus.x));

  /* ---------- springs, bubbles, portals, arrows in a bubble ---------- */
  const homeGlow = new T.Vector3();
  const bubbles3 = makeBubbles(scene, {spring, uTime: shared.uTime});
  const curtain = (color, a, bands, sheet) => new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: {uTime: shared.uTime, c: {value: new T.Color(color)}}, vertexShader: 'varying vec2 u;varying float e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `uniform vec3 c;uniform float uTime;varying vec2 u;varying float e;void main(){float s=.75+.25*sin(u.y*${bands}.-uTime*3.);gl_FragColor=vec4(c*s*pow(max(0.,1.-u.y),1.4)*smoothstep(0.,.8,e)*${sheet ? 'smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)' : '1.'}*${a.toFixed(2)},1.);}`});
  const portals = crowd(() => {
    const g = new T.Group(), f = figure('portal'); f.axis = new T.Vector3(-0.766044, 0, 0.642788).normalize(); f.root.position.z = -1.7; f.root.scale.setScalar(1.08); const beam = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 15, 14, 1, true), curtain('#b04dff', 0.40, 14)), sheet = new T.Mesh(new T.PlaneGeometry(14, 9), curtain('#8a3cff', 0.30, 22, true)), h = halo('#a85cff', 6);
    beam.position.set(0, 7.5, 0); sheet.rotation.y = Math.PI / 2; sheet.position.set(0, 4.5, -2.5); h.position.set(-0.3, 1.9, -1); g.add(f.root, beam, sheet, h); g.userData = {f, h}; return g; }, 2);
  const FREED = new T.Color(2.6, 1.0, 0.25), trails = new WeakMap();

  return {
    view: inFrame,
    late: W.tracks && (dt => W.tracks(dt, o.actors)),
    flat: () => isle.on, // phones: the rocks round the boss's island move, so no stored picture of them (core/view/backdrop.js). Drawn directly it is fewer triangles
    boss(dt) {
      // An arrow can wake the Nautilus while the camera is still outside its lair.
      const shade = awake() || gate ? 1 : 0;
      arenaShade = o.fresh ? shade : clamp01(arenaShade + (shade ? dt : -dt));
      const b = boss, near = seen(b.x, 60) || b.mode === 'fallen' && (b.crumble > 0 || gate && seen(gate.x, 60)) || b.mode === 'rise' || b.mode === 'roar' && b.phase === 2; zone3(b.zone, dt, isle.on);
      if (near && !isle3 && have('boss-3') && have('torn-island')) { isle3 = makeIsle({scene, W, land, vents:bubbles3.sets, actors:o.actors, camera, renderer, shared, halo, still: o.still, lights: o.lights, sun, sky, behindRoad, hour: () => hour, get golem() { return golem; }}); isle3.build(); renderer.compileAsync(isle3.root, camera, scene).catch(() => {}); }
      if (near && !golem && have('boss')) { golem = nautilus(); prepareChange(golem); golem.glow = halo('#ffb04a', 3.4); golem.glow.renderOrder = 8; scene.add(golem.root, golem.glow); } if (!golem) return; golem.root.visible = near;
      if (isle3?.ending(b, now, near)) { golem.root.visible = golem.glow.visible = false; return; }
      leaveSleep(golem,b);
      const morph = (near || golem.changing) && changing(golem, b, now, isle3?.bare);
      isle3?.poseBare(b, now, dt);
      if (near) {
        golem.lod(Math.min(1, quality3.coarse));
        if (!morph) poseNautilus(golem, b, now, dt);
        const shakes = b.onTop > TUNE.boss.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0; golem.root.position.set(X(b.x) + golem.ahead + shakes, Y(b.y), b.mode === 'fallen' ? -1.2 : 0); behindRoad(golem.behind.value); golem.flash.w = b.flash > 0.12 ? 0.45 : 0;
        if (!morph) golem.hurt.value += (bossHurt() * 0.75 - golem.hurt.value) * (o.fresh ? 1 : 1 - Math.exp(-dt * 5));
        homeGlow.set(X(holeX()), Y(holeY()), 1.6);
        if (golem.doze && golem.open) {
          golem.J.hole.getWorldPosition(golem.glow.position);
          golem.glow.position.z += 1;
          golem.glow.position.lerp(homeGlow,golem.homeGlow);
        } else golem.glow.position.copy(homeGlow);
        golem.glow.scale.setScalar((4.4 + Math.sin(now * 6) * 0.5) * golem.light); }
      golem.glow.visible = near && golem.open; // it shines only while it can be hurt
    },
    // The giant bubble: for one picture the trench is put aside and the arena drawn instead.
    staged(dt, now, actors) { const u = screen.last.uniforms; u.apart_.value.y *= 0.55; /* the sea is blue by itself */ if (state === 'ending' && ending < 1.2) u.white.value = clamp01(ending / 1.2); // A direct island start can still have the title fade over the killing blow.
      if (state === 'play' && isle.on && boss.mode !== 'rise') u.white.value = 0;
      if (!isle3) return; isle3.stage(dt, land, actors, boss, now); },
    unstage() { isle3?.unstage(); },
    rifts(list) { portals(list, (m, r) => { const {f, h} = m.userData; m.position.set(X(r.x) + (r.hit > 0 ? Math.sin(now * 80) * 0.08 : 0), 0, 0); f.J.swirl.quaternion.setFromAxisAngle(f.axis, o.still ? 0 : now * 1.6); f.J.core?.scale.setScalar(1.08 + 0.08 * Math.sin(now * 4)); f.flash.w = r.hit > 0.15 ? 0.5 : 0; h.scale.setScalar(5 + Math.sin(now * 3) * 0.5); }); return true; },
    // An arrow a bubble holds is drawn large with a bright edge; one that a bubble let go burns until it hits. All others look as in every level.
    arrow(m, a, put) {
      const kept = a.mode === 'bubble', freed = a.freed > 0 || a.fell, t = m.userData.t; let own = trails.get(m); if (!own) { own = {plain: t.material, freed: t.material.clone()}; own.freed.uniforms.c.value.copy(FREED); trails.set(m, own); } t.material = freed && !kept ? own.freed : own.plain; if (!kept && !freed) return false;
      m.userData.rim.visible = true; m.scale.setScalar(kept ? 1.55 : 1.3); if (kept) put(m, {x: a.x + Math.cos(a.a) * 4, y: a.y + Math.sin(a.a) * 4, a: a.a}, 0, 0); else put(m, a, a.mode === 'stuck' && a.rests ? 0.1 : 0, a.mode === 'stuck' ? 0 : 4); return true;
    },
    // The plates of a wall come off one after the other as it is hit; the vane of the town hall looks for the current.
    dressed(slot, level) {
      if (slot.kind === 'lamp') street.add(slot);
      else if (slot.gate) gates.add(slot);
      else if (slot.tower && level < 2) cabins.delete(slot);
      else if (slot.tower || BUILT.includes(slot.kind) && !slot.works && slot.kind !== 'ledge') cabins.add(slot);
      const i = doors.findIndex(d => d.slot === slot); if (i >= 0) doors.splice(i, 1);
      if (slot.gate && M[`wall-${level}`]) doors.push({slot, plates: LOOSE.filter(([k]) => M[`panel-${level}-${k}`]).map(([k, limit]) => { const n = `panel-${level}-${k}`, m = model(n), w = WALL_SIZE[level], at = M[n].pivot; m.position.set(at[0] * w, at[1] * w, at[2] * w * 0.8 - 2.75); m.scale.set(w, w, w * 0.8); slot.model.add(m); return {m, k, limit, y: at[1] * w, t: 0}; })});
      if (slot.kind === 'hall' && M[`vane-${level}`]) { const vane = model(`vane-${level}`); vane.position.set(...M[`vane-${level}`].pivot); slot.model.add(vane); doors.push({slot, vane, plates: []}); }
    },
    things(dt, now) {
      bubbles3.update(springs, bubbles, focus.x, dt, now, clamp01(clock.light - 1), screen.h);
      for (const {slot, vane, plates} of doors) { if (vane) vane.rotation.y = 0.5 + 0.5 * Math.sin(now * 0.31) + 0.16 * Math.sin(now * 1.3); const w = slot.wall, hurt = w ? 1 - w.hp / w.max : 0;
        for (const q of plates) { q.t = hurt < q.limit ? 0 : q.t + dt; const turn = Math.min(1, (q.t / 0.55) ** 2), drop = Math.max(0, q.t - 0.55); q.m.rotation.set(q.k < 2 ? turn * 0.94 : 0, 0, q.k < 2 ? 0 : turn * -0.76); q.m.position.y = q.y - drop * drop * 14; q.m.visible = drop < 0.8; } }
    },
    glow(add) { const dark = clamp01(clock.light * 0.6 - 0.2); if (boss.mode !== 'fallen' && awake() && boss.shut <= 0) add(holeX(), Y(holeY()), 2.4, '#ffa040', 1.5); for (const g of springs) if (g.open > 0.05 && !g.shut) add(g.x, 0.9, 0.5, '#36cfff', g.open * (0.35 + dark * 0.6), 6); },
    lamps(all, L) {
      if (shared.uFine.value) {
        nearest(street, lamps);
        shared.uPools.value.fromArray(lamps);
      }
      if (shared.uFine.value || mood.x) {
        nearest(cabins, W.cabins);
        nearest(gates, W.gates);
      }
      const water = W.canal.uniforms;
      water.style.value.z = .9 - .44 * mood.x;
      for (const k in CANAL) mixed(water[k].value, CANAL[k], L);
      // Low quality substitutes the sky colour for the dark reflected town.
      if (PHONE && !FINE) {
        water.sky.value.multiplyScalar(1 - .63 * surface.y);
        water.deep.value.multiplyScalar(1 - .46 * surface.y);
        water.tint.value.multiplyScalar(1 - .39 * surface.y);
      }
      W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    hour(n) {
      // Before the red moon changes the key, sky.hour gives us the normalised
      // (.88*cos(pi*path.sun), height, .5). Undo the cosine for even motion.
      const side = n.light.x * .5 / (.88 * n.light.z);
      const target = 1 - 2 * Math.acos(T.MathUtils.clamp(side, -1, 1)) / Math.PI;
      const dt = now - lastHour;
      lastHour = now;
      // Skipping to dusk can sweep the whole pool across town in a second.
      // Limit that sweep and its shadow together, leaving ordinary days alone.
      // The portal can ask twice at the same game time and mark the second
      // view fresh. A zero time step must keep the same sun in both views.
      // A seek into an existing dusk has no intervening frames. During a
      // live skip, slow the crossing as the light refracts towards the lane.
      if (clock.part !== 'dusk') skipping = false;
      else if (clock.t <= dt + .01 && dt > 0) skipping = daylightSide > -.74;
      const speed = lerp(.54, .12, smooth(.42, .57, -daylightSide));
      if (skipping && clock.turn == null && !clock.bloody &&
          dt >= 0 && openWater() === 1 && target < daylightSide - speed * dt) {
        daylightSide -= speed * dt;
        const angle = (1 - daylightSide) * Math.PI / 2;
        n.light.set(.88 * Math.cos(angle), .24 + .42 * Math.sin(angle), .5).normalize();
      } else daylightSide = target;
      // Absorb the last low sunlight gradually. Rejoin the normal key at
      // one third strength, before the moon takes over at half twilight.
      if (n.night > .24 && n.night < .45 && clock.turn == null && !clock.bloody) {
        const key = Math.min(1, (.5 - n.night) / .15);
        const fading = 1 - (2/3) * smooth(.24, .45, n.night);
        n.strength *= lerp(1, fading / key, openWater());
      }
    },
    sky(n, L) {
      hour = n; let [near, far] = OPEN; for (const k of KEYS) { const m = weigh(k, focus.x); near = lerp(near, MIST[k][0], m); far = lerp(far, MIST[k][1], m); } scene.fog.near = near; scene.fog.far = far;
      const H = W.hall; H.haze.value.copy(n.fog); H.top.value.copy(sky3.u.mid.value);
      // The deep water takes the colour before it reaches the surface.
      if (n.rise) {
        H.haze.value.lerp(n.ember, 0.42 * n.rise); H.top.value.lerp(n.ember, 0.12 * n.red);
        scene.fog.far -= 23 * n.red; scene.fog.color.lerp(n.ember, 0.14 * n.rise);
        // Keep a violet undertone behind the scarlet beams as the sea closes in.
        const blood = shared.uFine.value * n.red;
        scene.fog.color.r *= 1 - .24 * blood;
        scene.fog.color.g *= 1 - .47 * blood;
        scene.fog.color.b += .019 * blood;
      }
      H.sun.value.copy(n.light); H.sunCol.value.copy(n.sun).multiplyScalar(0.4 + 0.12 * n.strength); H.follow(camera, clamp01((focus.x - LAND.from) / (LAND.to - LAND.from)));
      const k = .5 * (1 - daylightSide);
      const west = smooth(.79, .865, k);
      const sink = smooth(.865, .994, k) ** 2;
      const clear = openWater() * (n.shaft ?? 1);
      // The phone's bloom also picks up the sun patch on pale stone.
      // Leave headroom there so it doesn't spill across the walkers.
      shared.uShore.value = (PHONE ? .18 : 1) * west * clear * (1 - smooth(1, 1.39, clock.light));
      const ember = west * (1 - smooth(.926, 1, k)) * clear * (1 - smooth(.57, 1.38, clock.light));
      const lit = lerp(clear * (1 - smooth(.18, 1.39, clock.light)), .995, ember);
      surface.set(daylightSide, lit, camera.aspect, camera.position.z);
      // Dusk, red moon, sunlit wrecks and the last part of twilight.
      // Use the continuous light clock in both directions, including skips.
      const red = n.red || 0;
      mood.set(openWater() * lerp(smooth(.54, 1.39, clock.light), 1, red),
        red, lit * weigh('ships', focus.x), smooth(1.48, 2, clock.light));
      const height = 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360);
      // Same eased crossing as the sky above the trench. Convert its HDR
      // colour once for the display pass, retaining a bright red channel.
      daySunColor(k, solar);
      shared.uSunset.value.set(1, Math.sqrt(solar.y / solar.x), Math.sqrt(solar.z / solar.x), ember);
      const slope = lerp(.48 * daylightSide, 1.12, smooth(.795, .905, k));
      const x = .202 * daylightSide - .175 * smooth(.825, .99, k);
      const y = .445 - .008 * daylightSide ** 2 - .64 * sink;
      crossing.set(.5 + x, .5 + y, slope, west * clear);
      const landing = focus.x + height * (camera.aspect * x + slope * y) + slope * focus.y;
      shared.uShaft.value.set(-slope, landing, lit * daylightSide ** 2, lit);
      W.air(focus.x, n, clamp01(n.strength / 4.8) * (1 - clamp01(L - 1) * 0.6), lit);
    },
    lit(one) { one(golem, 4, 9); for (const f of vents) one(f, 0.1, 1); },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(PHONE ? 'low' : ['high', 'medium', 'medium', 'low'][level]); },
    // The bell goes up: a last look over the sea floor from above.
    leave(camera, t) { const k = smooth(1.2, 6.5, t), x = X(gate?.x ?? p.x) + 6; camera.fov = 46; camera.position.set(x - 14 + t * 0.35, lerp(4, 13, k), lerp(23, 20, k)); camera.lookAt(x - 7 + t * 0.2, lerp(5, 12, k), -30); camera.updateProjectionMatrix(); focus.set(x, 6, 0); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    get golem() { return golem; }, get isle() { return isle3; },
  };
}
