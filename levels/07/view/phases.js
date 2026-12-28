import {pools, fallProgress} from './change.js';
// The second and third phase of the Fossil Eater as one sees them (rules/phases.js says what happens): the two giant hoops with their water, the serpent of water and bone (Astra: water-serpent.js),
// and the twin canyon that hangs upside down over the road. Everything in `over` is built standing on y = 0 like the world below; the group turns it over: y becomes HIGH - y.
import * as T from 'three';
import {S, X, rnd, clamp01, smooth} from './kit.js';
import {M, still, many} from './models.js';
import {loadGlb} from './glb.js';
export const HIGH = 19, over = new T.Group(); // the height of the road overhead
over.scale.y = -1; over.visible = false;
const PARTS = ['giant-hoop', 'water-bone', 'water-spine', 'water-sail'];
let serpent = null, make = null, prepare = null;
export async function loadPhases() {
  await loadGlb(Object.fromEntries(PARTS.map(n => [n, {url: `canyon/${n}.glb`, joints: false, kinds: {'*sand*': 'rock'}}])));
  ({createWaterSerpent: make} = await import('./water-serpent.js').catch(e => { console.info('no water serpent yet', e.message); return {}; }));
  prepare?.();
}

/* ---------- the giant hoops ---------- */
const TURN = 0.59, WATER = -1.8; // turned towards each other; how far behind the road they stand
const sheet = uTime => new T.ShaderMaterial({uniforms: {uTime, seed: {value: 0}, wave: {value: 0}, at: {value: 0}, hot: {value: 0}, dusk: {value: 0}},
  vertexShader: 'varying vec2 p;void main(){p=position.xy/4.75;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 p;uniform float uTime,seed,wave,at,hot,dusk;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float d=length(p),t=uTime*.35+seed,a=atan(p.y,p.x);vec2 q=p*2.2+vec2(n(p*2.+t),n(p*2.-t+7.))*.9;float k=n(q)*.6+n(q*2.3+3.)*.4;
   vec3 c=mix(vec3(.05,.30,.38),vec3(.20,.62,.70),smoothstep(.25,.75,k));float vein=1.-smoothstep(.0,.035,abs(n(q*1.1+11.)-.5));c=mix(c,vec3(.72,.95,.98),vein*.55);
   float foam=smoothstep(.86,1.,d+.10*(n(vec2(a*6.,t*2.))-.5));c=mix(c,vec3(.80,.97,1.),foam*.7);
   float w=wave/.7,r=length(p-vec2(0.,at)),ring=w*exp(-pow((r-(1.-w)*1.3)*9.,2.));c+=vec3(.5,.9,1.)*ring;c+=vec3(.50,.30,.0)*hot*(.55+.35*sin(uTime*6.))*smoothstep(1.,.1,d);gl_FragColor=vec4(c*(1.-.25*dusk),1.);}`});
export function makePhases(scene, shared, crowd, makeHoops) {
  scene.add(over); let hoops = []; const cast = () => M['giant-hoop'] ? [-1, 1].map(side => { const g = new T.Group(), ring = still('giant-hoop'), water = new T.Mesh(new T.CircleGeometry(4.75, 56), sheet(shared.uTime)); water.material.uniforms.seed.value = side * 5; g.add(ring, water); g.rotation.y = -side * TURN; g.visible = false; scene.add(g); return {g, side, u: water.material.uniforms}; }) : [];
  const upHoops = makeHoops(over, shared.uTime); let built = false, lift = 0, was = null;
  // The canyon overhead: a slab of rock with sand on its underside, cliffs, homes and cactus hanging from it. Made once, moved to where the fight is. It throws no shadow: the road below stays light.
  function build() {
    built = true; const g = new T.PlaneGeometry(92, 34, 92, 34); g.rotateX(-Math.PI / 2); g.translate(0, 0, -14.6); const P = g.attributes.position, c = new Float32Array(P.count * 3), k = new T.Color(), A = new T.Color('#7a4238'), B = new T.Color('#4c3350'), R = new T.Color('#a0604c');
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), far = clamp01((-z - 3) / 6); P.setY(i, far * (0.5 * Math.sin(x * 0.35 + z * 0.2) + 0.6 * rnd(Math.round(x), Math.round(z)) + 0.3)); k.copy(A).lerp(B, clamp01(-z / 26)).lerp(R, z > -2.2 ? 0.75 - 0.35 * ((Math.round(x) + Math.round(z)) % 2) : 0.25 * rnd(Math.round(x * 0.5), Math.round(z))); k.toArray(c, i * 3); }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); { const N = g.attributes.normal; for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; } /* it takes the light as if it lay the right way up, or the twin would run in the dark */ const sand = new T.MeshStandardMaterial({vertexColors: true, roughness: 1, envMapIntensity: 0.55}); sand.customProgramCacheKey = () => 'overroad';
    sand.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position.xz;'); // the same slabs as on the road below
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <color_fragment>', `#include <color_fragment>
      {vec2 s=vec2(1.05,.58);float w=floor(vQ.y/s.y);vec2 f=vec2(fract(vQ.x/s.x+mod(w,2.)*.5)*s.x,fract(vQ.y/s.y)*s.y);float e=min(min(f.x,s.x-f.x),min(f.y,s.y-f.y)),id=fract(sin(dot(vec2(floor(vQ.x/s.x+mod(w,2.)*.5),w),vec2(12.9,78.2)))*43758.5);float road=smoothstep(-1.95,-1.9,vQ.y);diffuseColor.rgb*=mix(1.,mix(.35,.82+.4*id,smoothstep(.015,.05,e)),road);}`); };
    const floor = new T.Mesh(g, sand); over.add(floor);
    const beds = [['#4a5c9c', 0, 0.35], ['#6b4468', 0.35, 1.5], ['#8a4f52', 1.5, 2.4], ['#3f3658', 2.4, 14]]; for (const [colour, a, b] of beds) { const m = new T.Mesh(new T.BoxGeometry(92, b - a, 1.4 + a * 0.3), new T.MeshStandardMaterial({color: colour, roughness: 1})); m.position.set(0, -(a + b) / 2 - 0.02, 2.0); over.add(m); } // its edge, in layers
    const put = (name, list, lod = 1) => { if (M[name] && list.length) over.add(many(name, list, lod, {shadow: false})); }, near = {}, plants = {}, add = (o, n, e) => (o[n] ||= []).push(e);
    for (let i = 0; i < 9; i++) { const x = -44 + i * 11 + rnd(i, 3) * 4, side = Math.abs(x) > 17; add(near, ['mesa-a', 'mesa-b', 'butte'][i % 3], {x, z: side ? -11.5 - rnd(i, 5) * 4 : -24 - rnd(i, 5) * 3, y: -0.4, s: (side ? 0.46 : 0.42) + rnd(i, 7) * 0.12, turn: rnd(i, 9) * 6.28}); }
    for (const n in near) put(n, near[n]); put('cave-homes', [{x: -25, z: -9.5, y: 0, s: 0.62, turn: 0.35}, {x: 25, z: -9.5, y: 0, s: 0.62, turn: -0.35}]);
    for (let i = 0; i < 16; i++) add(plants, ['tree-a', 'fan-b', 'fan-c', 'fan-a'][i % 4], {x: (i % 2 ? 1 : -1) * (6 + rnd(i, 21) * 30), z: -3.6 - rnd(i, 22) * 5, y: 0.1, s: (i % 4 ? 1.1 : 0.85) + rnd(i, 23) * 0.4, turn: rnd(i, 24) * 6.28}); for (const n in plants) put(n, plants[n], 0);
  }
  prepare = () => {
    if (!make || serpent) return;
    hoops=cast(); build();
    serpent=make(T, {bone: M['water-bone'].solid[0], spine: M['water-spine'].solid[0], sail: M['water-sail'].solid[0]});
    serpent.group.visible=false; scene.add(serpent.group);
  };
  prepare();
  return {
    over, get lift() { return lift; },
    show(b, dt, now, eye, dusk) { // the hoops and the canyon overhead. Returns true while the serpent of water is on stage
       const act = b.act || 0, on = act && b.mode !== 'fallen', k = b.mode === 'enter' ? 1 - b.t / b.len : 1;
      const up2 = act === 2 ? smooth(0, 0.62, k) : act === 3 && b.mode === 'enter' ? 1 - smooth(0, 0.3, k) : 0; for (const h of hoops) { h.g.rotation.x = 0; h.g.visible = !!b.morph || up2 > 0.001; if (!h.g.visible) continue; h.g.position.set(X(b.cx + h.side * ARENA2.hoop), 5.1 - 12.5 * (1 - up2) + (up2 < 1 ? Math.sin(now * 50 + h.side) * 0.04 : 0), WATER);
        const stir = !b.wave && (b.mode === 'leapWarn' && h.side === b.side || b.mode === 'swap') ? 0.7 * (1 - (now * 1.9) % 1) : 0; /* the water heaves where it is about to come out */ h.u.wave.value = b.wave ? b.wave.t : stir; h.u.at.value = b.wave ? ((GROUND_Y - b.wave.y) * S - 5.1) / 4.75 : 0; h.u.dusk.value = dusk; const lit = act === 2 && eyeOpen() && h.side === -b.side ? 1 : 0; h.u.hot.value += (lit - h.u.hot.value) * 0.12; pools(h,b,k); }
      const want = act === 3 && on ? smooth(0.1, 0.8, k) : 0; if (act === 2 && !built && M['giant-hoop']) build(); // made while nobody looks, before it is needed
      lift = b.mode === 'fallen' ? 1 - smooth(.015,.42,fallProgress(b)) : act === 3 && b.mode === 'enter' ? want : lift + (want - lift) * (1 - Math.exp(-dt * 1.6)); if (act === 3 && !built) build(); if (act !== 3) lift = 0;
      over.visible = lift > 0.004; over.position.set(over.visible ? X(b.cx) : 0, HIGH + (1 - lift) * 17 + (on && !b.morph && lift > 0 && lift < 0.98 ? Math.sin(now * 40) * 0.03 : 0), 0);
      return !!on;
    },
    upper: upHoops,
    // The serpent itself. f: the model with skull and rattle (view/boss.js)
    serpent(f, b, now, dt) {
      if (!make) return null; if (b.morph || b.mode === 'fallen') { was=null; serpent.group.visible=true; return serpent.change(f,b); }
      f.wboss=b; const modes = {idle: 'guard', roar: 'guard'}, mode = modes[b.mode] || b.mode, own = mode === 'guard' || mode === 'open'; f.wage = f.wmode === mode ? (f.wage || 0) + dt : 0; f.wmode = mode; const length = own ? 99 : b.len;
      const s = {phase: b.act, mode, t: own ? 99 - f.wage : Math.max(0, b.t), length, cx: X(b.cx), side: b.side, playerX: X(p.x), aimX: X(b.aim ?? p.x), up: b.up || 0, hurt: b.flash, bare: b.bare, crack: b.crack && {n: b.crack.n, at: b.crack.at, x: X(b.crack.x), y: (GROUND_Y - b.crack.y) * S}};
      if (was !== b || f.wact !== b.act || (mode === 'open' && !b.taken && b.len-b.t-f.wage > .3)) { serpent.reset(s); was = b; f.wact = b.act; } serpent.group.visible = true; serpent.update(Math.min(dt, 0.1), s); return serpent;
    },
    hide() { if (serpent) serpent.group.visible = false; },
  };
}
