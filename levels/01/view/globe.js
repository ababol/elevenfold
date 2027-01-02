// The seasons of the boss fight as you see them: the glass dome, the season inside it, and what grows, rolls and falls there. The rules are in rules/globe.js.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {solid} from './mat.js';
export const MODELS = ['boss-root', 'boss-seed', 'boss-bloom', 'boss-shard', 'boss-petal', 'globe', 'globe-piece']; // by Astra 6.3 high, 24 December 2026
const PINK = new T.Color('#fff0f4'), GOLD = new T.Color('#ffd9ae'), S = 0.05, X = x => x * S, Y = y => (312 - y) * S, HIGH = 24, clamp01 = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { v = clamp01((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
// How strongly spring and autumn rule the light at x (metres). It changes slowly as a whole; on the ground the new season spreads from the house (uGlobe: middle, how far, the old season, the new one).
export const weather = {spring: 0, autumn: 0}, seasonAt = (g, x) => { const q = 1 - smooth(86, 92, Math.abs(x - g.x)); return [q * weather.spring, q * weather.autumn]; };
export function makeGlobe(scene, {shared, have, model, crowd, halo, flame}) {
  const mid = {value: 0}, root = new T.Group(); root.visible = false; scene.add(root); let ribs = null, pieces = [], broke = -1; const cut = {value: -1}, grow = {value: 1}, iron = solid({tag: 'dome', side: T.DoubleSide, patch: s => { s.uniforms.uCut = cut; s.uniforms.uGrow = grow; s.uniforms.uMid = mid; s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'if(vWP.z>uCut&&vWP.y<22.6)discard;float gh=(uGrow-.22)/.78*25.-vWP.y,gr=(uGrow/.3-abs(atan(vWP.x-uMid,-1.-vWP.z))/3.1416)*8.,gt=vWP.y<1.4?gr:gh;if(uGrow<1.&&gt<0.)discard;\n#include <color_fragment>').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(uGrow<1.)gl_FragColor.rgb+=vec3(1.5,1.1,.55)*exp(-max(0.,gt)*1.4);').replace('#include <common>', '#include <common>\nuniform float uCut,uGrow,uMid;'); }}); // its front half goes away while you fight: nothing crosses the boss
  const pane = new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime: shared.uTime, light: {value: new T.Color('#e6f3ff')}, a: {value: 1}, uGrow: grow},
    vertexShader: 'varying vec3 n,v,p;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform float uTime,a,uGrow;uniform vec3 light;varying vec3 n,v,p;void main(){float gh=(uGrow-.3)/.7*25.-p.y;if(uGrow<1.&&gh<0.)discard;float f=pow(max(0.,1.-abs(dot(n,v))),2.6);float an=atan(p.x,p.z);float shine=smoothstep(.10,.0,abs(an+.62-p.y*.012))*smoothstep(4.,12.,p.y)*smoothstep(24.,17.,p.y)*.13+smoothstep(.03,.0,abs(an+.44-p.y*.012))*smoothstep(5.,12.,p.y)*smoothstep(23.,18.,p.y)*.10;gl_FragColor=vec4(light,clamp(f*.55*a+shine,0.,.75));}`});
  const glass = new T.Mesh(new T.SphereGeometry(HIGH - 0.15, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), pane); glass.renderOrder = 6; glass.layers.set(1); root.add(glass);
  const plain = () => { const g = new T.Group(), m = new T.MeshStandardMaterial({color: '#3a3038', roughness: 0.5, metalness: 0.5}); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, front = Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.88, q = new T.Mesh(new T.TorusGeometry(HIGH, 0.16, 5, 24, front ? Math.PI / 2 - 0.62 : Math.PI / 2), m); q.rotation.set(0, Math.PI / 2 - a + Math.PI, 0); if (front) { q.geometry.rotateZ(0.62); } q.geometry.scale(-1, 1, 1); g.add(q); } const r = new T.Mesh(new T.TorusGeometry(HIGH, 0.45, 6, 72), m); r.rotation.x = Math.PI / 2; r.position.y = 0.3; g.add(r); return g; };
  const lump = (geo, color) => () => new T.Mesh(geo, new T.MeshStandardMaterial({color, roughness: 0.7})), use = (name, other) => () => { const g = new T.Group(); g.add(have(name) ? model(name) : other()); return g; },
    figures = [], drawn = name => () => { const g = new T.Group(); if (have(name)) { for (const q of M[name].solid) if (!q.attributes.skinIndex) { const n = q.attributes.position.count, w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 255; q.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(n * 4), 4)); q.setAttribute('skinWeight', new T.BufferAttribute(w, 4, true)); } const f = flat(figure(name), M[name].solid); figures.push(f); g.add(f.root); } return g; }; // drawn like the enemies, with a line round it
  const maxRoots = 22, roots3 = crowd(drawn('boss-root'), maxRoots), blooms3 = crowd(drawn('boss-bloom'), 5), seeds3 = crowd(drawn('boss-seed'), 6), pods3 = crowd(drawn('boss-seed'), 2), shards3 = crowd(drawn('boss-shard'), 6), petals3 = crowd(() => model('boss-petal'), 26);
  const visibleRoots = new Array(maxRoots);
  let rootTime = 0;
  function poseRoot(m, r) {
    // Let the tips shiver in front of the fists. Each thorn still breaks
    // through on its own burst, including the later ones in the middle.
    const G = GLOBE, crown = r.roof && boss.kind === 'crown';
    const up = r.t - (r.roof ? G.roofGrow : G.rootWarn), long = r.roof ? G.roofUp : G.rootUp;
    const tip = crown ? .28 : .13, big = r.roof ? G.roofHigh / G.rootHigh : 1;
    const h = up < 0 ? tip * smooth(0, crown ? .16 : .3, r.t)
      : up < long ? tip + (1 - tip) * smooth(0, crown ? .055 : .09, up) * (1 + .12 * Math.sin(Math.min(1, up * 5) * Math.PI))
      : 1 - smooth(long, long + .35, up);
    const shake = up < 0 ? Math.sin(rootTime * 50 + r.seed) * (crown ? .1 : .05) : 0;
    m.position.set(X(r.x) + shake, (r.roof ? Y(boss.y - GOLEM.top) : 0) - .05, crown ? 1.15 : 0);
    const width = (.75 + .25 * h) * big;
    m.scale.set(r.d * width, Math.max(.01, h * big), width);
    m.rotation.y = 0;
  }
  const EDGE = 0.5, FRONT = 2; // metres: how thick the edge of its roof is, and how far in front of the path
  // The red light on its roof while the thorns are coming. The camera looks along the roof, so a flat zone as in levels 2 and 10 would not be seen: the front edge of the roof turns red, filling from both ends to the middle until the thorns come, and a red haze stands on it as high as they will.
  const zone = new T.Mesh(new T.PlaneGeometry(GOLEM.half * 2 * S, EDGE + GLOBE.roofHigh * S).translate(0, (GLOBE.roofHigh * S - EDGE) / 2, 0), new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {k: {value: 0}, a: {value: 0}, size: {value: new T.Vector2(EDGE, GLOBE.roofHigh * S)}},
    vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec2 size;uniform float k,a;varying vec2 q;void main(){float side=min(q.x,1.-q.x),y=q.y*(size.x+size.y)-size.x,s=smoothstep(0.,.01,side),slab=1.-smoothstep(-.02,.05,y),full=smoothstep(k*.5+.012,k*.5-.012,side),h=max(0.,1.-y/size.y);gl_FragColor=vec4(mix(vec3(1.,.05,.04),vec3(1.15,.02,.01),slab*full),a*s*mix(h*h*(.3+.4*full),.62+.38*full,slab));}'}));
  zone.visible = false; zone.layers.set(1); zone.renderOrder = 2; scene.add(zone);
  const stepZone = dt => { const u = zone.material.uniforms, warn = boss.mode === 'crownWarn' || boss.mode === 'slamWarn' && globe?.season === 2 && boss.above > 0, r = roots.find(r => r.roof), on = warn || r && r.t < GLOBE.roofGrow + 0.05, all = boss.full + GLOBE.roofGrow; if (on) u.k.value = clamp01((warn ? boss.full - boss.t : boss.full + r.t) / all);
    u.a.value += ((on ? 1 : 0) - u.a.value) * (1 - Math.exp(-dt * (on ? 14 : 18))); zone.visible = u.a.value > 0.03; zone.position.set(X(boss.x), Y(boss.y - GOLEM.top), FRONT); };
  let storm = 0; shared.uFall.value = 0;
  const ready = () => { if (!ribs) { ribs = have('globe') ? model('globe') : plain(); if (have('globe')) for (const m of ribs.children) m.material = iron; root.add(ribs); } };
  return {ready, root, figures, update(dt, now, snap) {
    const g = globe, u = shared.uGlobe.value, turn = g?.stage === 'turn', k = turn ? g.morph : 1, now3 = n => g ? (g.season === n && !turn ? 1 : 0) + (turn ? (g.from === n ? 1 - smooth(0.1, 0.85, k) : 0) + (g.to === n ? smooth(0.1, 0.85, k) : 0) : 0) : 0;
    if (!g) { u.set(0, 0, 0, 0); root.visible = false; broke = -1; } else if (turn) u.set(X(g.x0), -4 + 98 * k ** 1.7, g.from, g.to); else u.set(X(g.x0 ?? g.x), 200, g.season, g.season);
    weather.spring = now3(2); weather.autumn = now3(3); weather.warm = Math.min(1, weather.spring + weather.autumn);
    storm += ((g?.storm || 0) - storm) * (snap ? 1 : 1 - Math.exp(-dt * 4)); shared.uFall.value += dt * (1 - 0.35 * weather.spring + storm * 5); shared.uStorm.value = storm;
    if (g) {
      ready();
      mid.value = X(g.x); grow.value = turn && g.to === 2 ? Math.min(1, g.t / GLOBE.grow) : 1; // it grows out of the ground: first the ring, then the ribs and the glass
      root.visible = g.stage !== 'broken'; root.position.set(X(g.x), 0, -1); pane.uniforms.a.value = 0.45 + 0.55 * clamp01((cut.value + 1) / 27); pane.uniforms.light.value.set('#e6f3ff').lerp(PINK, weather.spring).lerp(GOLD, weather.autumn);
      if (g.stage === 'broken') { // it flies apart
        if (broke < 0) { broke = 0; if (!pieces.length) pieces = [...Array(18)].map((_, i) => { const m = use('globe-piece', lump(new T.TorusGeometry(HIGH, 0.2, 4, 5, 0.13).translate(-HIGH, 0, 0), '#3a3038'))(); m.userData = {a: rnd(i) * Math.PI * 2, h: rnd(i + 40), s: rnd(i + 80), live3: true /* phones: it flies, so it is never in the far picture (core/view/backdrop.js) */}; scene.add(m); return m; }); }
        broke += dt; for (const m of pieces) { const {a, h, s} = m.userData, r = HIGH * Math.cos(h * 1.4) + broke * (5 + 7 * s), y = HIGH * Math.sin(h * 1.4) + broke * 4 * s - 9 * broke * broke; m.visible = broke < 3 && y > -0.5; m.position.set(X(g.x) + Math.sin(a) * r, Math.max(-0.4, y), Math.cos(a) * r * 0.7 - 6); m.rotation.set(broke * (1 + s * 3), a, broke * (2 - 3 * s)); }
      } else for (const m of pieces) m.visible = false;
    } else for (const m of pieces) m.visible = false;
    const G = GLOBE; if (!have('boss-shard')) return; // still on their way
    rootTime = now;
    let count = 0;
    for (let i = 0; i < roots.length && count < maxRoots; i++)
      if (roots[i].t > 0) visibleRoots[count++] = roots[i];
    visibleRoots.length = count;
    roots3(visibleRoots, poseRoot);
    stepZone(dt);
    blooms3(blooms, (m, f) => { const grow = smooth(0, 0.5, f.t) * (1 - smooth(G.bloomLife - 0.8, G.bloomLife, f.t)), press = f.hit < 0.6 ? Math.sin(f.hit * 16) * Math.exp(-f.hit * 6) * 0.45 : 0; m.position.set(X(f.x), 0, -0.1); m.scale.set(grow * (1 + press * 0.4), Math.max(0.01, grow * (1 - press)), grow * (1 + press * 0.4)); m.rotation.y = f.x; });
    seeds3(rocks.filter(r => r.seed), (m, r) => { m.position.set(X(r.x), Y(r.y), 0); m.rotation.set(now * 5, now * 3, 0); }); pods3(balls2, (m, o) => { m.position.set(X(o.x), 0.85, 0); m.scale.setScalar(1.55); m.rotation.set(0, 0, -o.a); });
    shards3(shards, (m, s) => { const sh = s.shake ? Math.sin(now * 55 + s.seed) * 0.06 : 0, goal = s.mode === 'hang' ? 1 : 0; s.lay = snap || s.lay === undefined ? goal : s.lay + (goal - s.lay) * (1 - Math.exp(-dt * (goal ? 5 : 16))); // it lies flat in the air: a step. It falls with its point down and stands in the ground
      m.position.set(X(s.x) + sh, Y(s.y) - 0.46 * s.lay - 1.15 * (1 - s.lay), 0.1); const big = 1 - (1 - clamp01((now - (s.born ?? -9)) / 0.9)) ** 3 || 0.001; m.scale.set(1.65 * big, 1.7 * big, 1.8 * big); m.rotation.set(0.3 * s.lay, Math.sin(now * 0.5 + s.seed) * 0.12, Math.PI / 2 * s.lay + Math.sin(now * 0.9 + s.seed) * 0.05 * s.lay); });
    petals3(g && storm > 0.02 ? [...Array(26).keys()] : [], (m, i) => { const a = rnd(i) * 6.28 + now * (0.9 + rnd(i + 9)), r = 4 + rnd(i + 20) * 15; m.position.set(X(g.x) + Math.sin(a) * r, 2 + ((rnd(i + 30) * 20 + now * 5 * (0.5 + rnd(i + 5))) % 20), Math.cos(a) * r * 0.55 - 1); m.rotation.set(now * 3 + i, now * 2 + i * 2, i); m.scale.setScalar(clamp01(storm * 1.5) * (0.7 + rnd(i + 50) * 0.7) || 0.001); });
  }};
}
