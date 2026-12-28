// The city's travel portals (rules/ways.js). PICKED is Astra's design in use; a plain arch stands in while it loads, or if it can't (models/NAME.glb and ./gates/NAME.js: clips, pose, light, makeLight), and it takes the arch's place by itself.
import * as T from 'three';
import {Build, X, box, cut, cyl, ring, ball, clamp01} from './kit.js';
import {KINDS, shared} from './mat.js';
import {mats, M, load, figure} from './models.js';
import {flat} from './flat.js';
const PICKED = 'gate-a'; /* The Glasshouse Door: picked by Arnaud, 2026-12-25 */ let NAME = new URLSearchParams(location.search).get('gate') || PICKED; // ?gate=gate-b shows another one, for tests
const K = name => ({g: KINDS.findIndex(k => k[0] === name), lo: 1}), W = 1.25, UP = 2.05, HIGH = 4.55; // half the opening, where the bow begins, how high it all is
function arch() {
  const b = new Build(), stone = ['#efe6d2', '#e6dcc4', '#f4ecdb'];
  b.add(cut(3.9, 0.2, 1.2, 0.05), '#ddd2ba', 0, 0.1, 0, 1, K('stone')); b.add(cut(3.4, 0.16, 0.95, 0.04), '#eee5d0', 0, 0.27, 0, 1, K('stone'));
  for (const s of [-1, 1]) {
    b.add(cut(0.62, 0.42, 0.66, 0.05), stone[1], s * (W + 0.24), 0.52, 0, 1, K('stone')); for (let i = 0; i < 3; i++) b.add(cut(0.46, 0.46, 0.5, 0.035), stone[i], s * (W + 0.24), 0.96 + i * 0.47, 0, 1, {...K('stone'), vary: 0.08});
    b.add(cut(0.64, 0.17, 0.66, 0.04), '#3f8d73', s * (W + 0.24), 2.26, 0, 1, K('enamel')); b.add(ring(0.2, 14), '#e8bd5c', s * (W + 0.24), 1.43, 0.27, [0.13, 0.13, 0.13], K('gold'));
  }
  for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9, r = W + 0.24; b.add(cut(0.5, 0.5, 0.46, 0.035), i === 4 ? '#3f8d73' : stone[i % 3], Math.cos(a) * r, 2.3 + Math.sin(a) * r, 0, 1, {...K(i === 4 ? 'enamel' : 'stone'), rz: a, vary: 0.08}); }
  b.add(ring(0.045, 30, Math.PI), '#f0c25a', 0, 2.3, 0.24, [W + 0.02, W + 0.02, 1], K('gold')); for (const s of [-1, 1]) b.add(cut(0.1, 1.95, 0.1, 0.02), '#f0c25a', s * (W + 0.02), 1.33, 0.24, 1, K('gold'));
  b.add(cyl(0.7, 8), '#e8bd5c', 0, 4.08, 0, [0.16, 0.2, 0.16], K('gold')); b.add(ball(12, 8), '#f4cf72', 0, 4.32, 0, 0.17, K('gold'));
  const geo = b.done(), n = b.glow.length, kj = new Float32Array(n * 4); b.glow.forEach((k, i) => { kj[i * 4] = k; }); geo.setAttribute('_kj', new T.BufferAttribute(kj, 4)); geo.deleteAttribute('glow'); return geo;
}
export function createWays(scene, {uTime}) {
  // The plain arch, with the other place inside: a window that swims a little at its edge.
  let geo = null; const all = new Map(), Z = -3.2, pictures = new Map();
  const make = () => {
    const root = new T.Group(), body = new T.Mesh(geo ||= arch(), mats().solid), s = new T.Shape(); body.castShadow = body.receiveShadow = true;
    s.moveTo(-W, 0.35); s.lineTo(W, 0.35); s.lineTo(W, 2.3); s.absarc(0, 2.3, W, 0, Math.PI, false); s.lineTo(-W, 0.35);
    const view = {value: null}, has = {value: 0}, on = {value: 0}, light = new T.Mesh(new T.ShapeGeometry(s, 24), new T.ShaderMaterial({fog: false, uniforms: {uTime, on, view, has}, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float uTime,on,has;uniform sampler2D view;varying vec2 q;void main(){float side=${W.toFixed(2)}-abs(q.x),top=q.y<2.3?9.:${W.toFixed(2)}-length(q-vec2(0.,2.3)),edge=min(min(side,q.y-.35),top);
        float rim=smoothstep(.34,0.,edge);vec2 u=vec2(q.x/2.6+.5,(q.y-.35)/3.25);u+=rim*.03*vec2(sin(q.y*7.+uTime*1.3),cos(q.x*7.-uTime*1.1));
        vec3 c=mix(vec3(.55,.86,.76),texture2D(view,clamp(u,.01,.99)).rgb,has);c=mix(c,vec3(1.35,1.12,.66),rim*.75);c=mix(c,vec3(2.2,2.,1.5),on);gl_FragColor=vec4(c,1.);}`}));
    light.position.z = 0.02; root.add(body, light); Object.assign(root, {on, view, has, light}); scene.add(root); return root;
  };
  // Astra's portal: it opens when you pay and closes once you are through, at both ends.
  let own = null, asked = null; const gates = new Map(); // where it stands -> portal
  window.useGate = name => { for (const g of gates.values()) scene.remove(g.f.root); gates.clear(); NAME = name; own = null; asked = null; }; // tests
  const get = async () => { try { const mod = await import(`./gates/${NAME}.js`); await load([NAME]); own = mod; } catch (err) { console.warn('No model for the travel portal', err); } };
  const built = x => { const f = flat(figure(NAME), M[NAME].solid), light = own.makeLight(T, shared);
    // The gate uses joints like a character, but its glass already has its own light.
    if (shared.uCanal) for (const o of f.meshes) o.material.userData.originalLight = true;
    light.look?.(pictures.get(x) || null); f.root.add(light.group); scene.add(f.root); return {f, light, clip: '', t: 0, rest: Object.fromEntries(f.joints.map(j => [j.name, {at: [...j.at]}]))}; };
  function move(g, x, dt, still) {
    const C = own.clips, leaving = x === way.x && way.gone > 0, young = x === way.x ? way.moved : way.age, want = !wayOpen() && young > 1.2 || leaving ? 'off' : young < C.wake.time ? 'wake' : trip && (trip.mode === 'go' ? x === trip.from : x === trip.to) ? trip.mode === 'go' ? 'open' : 'travel' : 'idle';
    g.t += dt; if (g.clip !== want && !(g.clip === 'travel' && want === 'idle' && g.t < C.travel.time)) { g.clip = want; g.t = want === 'wake' ? young : 0; }
    const c = C[g.clip], t = c.loop ? still ? 0 : g.t % c.time : Math.min(g.t, c.time); own.pose(g.f.J, g.clip, t, {rest: g.rest, seed: 1}); g.light.update(g.clip, t); g.f.root.position.set(X(x), 0, Z); g.f.root.scale.setScalar(leaving ? Math.max(0.01, 1 - way.gone / WAY.moves) : 1);
  }
  const ready = () => NAME ? asked ||= get() : null; // its model is there (or can't be had)
  const hide = () => { for (const m of all.values()) m.visible = false; for (const g of gates.values()) g.f.root.visible = false; };
  const prepare = x => { if (!own || gates.has(x)) return null; const g = built(x); g.f.root.visible = false; gates.set(x, g); return g.f.root; }; // built before it is needed (view/warm.js)
  return {high: HIGH, ready, prepare, hide, figure: x => { const g = gates.get(x); return g?.f.root.visible ? g.f : null; }, colour: () => own?.light || '#ffd98a', lit(camera, renderer, hour, at) { for (const g of gates.values()) if (g.f.root.visible) g.f.lit(camera, renderer, at.copy(g.f.root.position).setY(2.2), hour, 3); },
    look(x, texture) { pictures.set(x, texture); const g = gates.get(x); if (g) g.light.look?.(texture); },
    show(list, still, dt) {
      if (shared.uDoors) {
        const doors = shared.uDoors.value;
        if (list) doors.set(X(WAY.home), X(way.x), clamp01(way.age),
          clamp01(way.moved) * (1 - clamp01(way.gone / WAY.moves)));
        else doors.set(1e4, 1e4, 0, 0);
      }
      ready(); hide(); if (!list) return;
      for (const x of list) {
        if (own) { let g = gates.get(x); if (!g) gates.set(x, g = built(x)); g.f.root.visible = true; move(g, x, dt, still); continue; }
        let m = all.get(x); if (!m) all.set(x, m = make()); const t = x === way.x ? way.moved : way.age, k = (1 - (1 - clamp01(t / 1.2)) ** 3) * (x === way.x && way.gone ? Math.max(0, 1 - way.gone / WAY.moves) : 1); m.visible = k > 0.01; m.position.set(X(x), 0, Z); m.scale.set(1, Math.max(0.01, k), 1);
        m.view.value = pictures.get(x) || null; m.has.value = m.view.value && wayOpen() ? clamp01((t - 1.2) * 2) : 0; m.on.value = trip && x === trip.from && trip.mode === 'go' ? clamp01(trip.t * 1.6 - 0.5) : 0;
      }
    }};
}
