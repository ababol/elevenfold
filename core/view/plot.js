// The place of your next wall, made easy to see (Arnaud, 2026-12-25: "make more obvious the spot where i can extend wall"): the wall itself as a shape of light, a tall banner with a wall on it, and (hud.js) its price above it, all seen from far away.
import * as T from 'three';
import {banner} from './recruit-banners.js';
import {X} from './kit.js';
// near and gone: how close a hint begins to show, and how far away it is out. faint: how much of the light a hint has.
export const HINT = {near: 130, gone: 190, most: 3, faint: 0.5};
// under: what will carry the wall where the ground lies lower than the town, {model, rows: [z]}. Without it the shape hung in the air there (Arnaud, 2026-12-30: "otherwise look like a bug"). It is one shape with the wall, in the light and in the gold line. deep: metres from the foot of the wall down to that ground. front: how deep in the picture the gold line lies, so that the pillars in front get it too.
export function createPlot(scene, model, under = null) {
  const root = new T.Group(), glow = {value: 1}, uTime = {value: 0}, deep = {value: under?.deep || 0};
  const shape = much => new T.ShaderMaterial({transparent: true, depthWrite: true, fog: false, uniforms: {glow, uTime, deep, much: {value: much}}, // full at its edges and thin in the middle, with one slow band of light that climbs it
    vertexShader: 'varying vec3 n,w,e;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);e=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: 'uniform float glow,uTime,much,deep;varying vec3 n,w,e;void main(){float rim=pow(max(0.,1.-abs(dot(normalize(n),normalize(e)))),1.5),band=smoothstep(.55,0.,abs(w.y+deep-mod(uTime*1.1,5.5+deep)));gl_FragColor=vec4(mix(vec3(1.,.72,.26),vec3(1.,.93,.7),rim)*(.85+.5*band)*glow,(.42+.45*rim+.22*band)*much);}'}), light = shape(1), faint = shape(HINT.faint);
  const flag = banner('wall'); flag.position.set(-0.85, 0, -2.6); flag.scale.setScalar(1.3); root.add(flag); let ghost = null, shown = 0, was = 0; root.visible = false; scene.add(root);
  // x: where the next wall can stand, or null. It fades in, and gives way to the scaffold once it is paid.
  return {light, faint, front: under?.front || 0, get ghost() { return root.visible ? ghost : null; }, get x() { return root.userData.x; }, update(x, now, night, still) {
    const dt = Math.max(0, now - was); was = now;
    if (x !== null && root.userData.x !== x) { root.userData.x = x; root.position.x = X(x); shown = 0; was = now; }
    shown += ((x === null ? 0 : 1) - shown) * (still ? 1 : 1 - Math.exp(-dt * 5)); root.visible = shown > 0.02; if (!root.visible) return;
    if (!ghost) { try { ghost = model('gate-wall-0'); if (under) try { under.rows.forEach((z, i) => { const m = model(under.model); m.position.z = z; if (i) m.traverse(o => o.layers.set(1)); /* the rows further back: not in the mirror */ ghost.add(m); }); } catch { /* not loaded: the wall alone */ } ghost.traverse(o => { if (o.isMesh) { o.material = light; o.castShadow = o.receiveShadow = false; } }); root.add(ghost); } catch { ghost = null; } }
    root.scale.y = shown; uTime.value = still ? 2 : now; glow.value = 1 - 0.35 * night; flag.userData.paid(0);
  }};
}
// The same light, but fainter, for every other thing you can build, only while you are close to it (Arnaud, 2026-12-25: "can you not make it also for other building ? maybe only when i pass on them"). No banner. The one E acts on gets the full light, a gold line (chosen.js) and its price.
// list = [{key, x, z, art: names of models, the first one there is}]

export function createHints(scene, model, {light, faint}) {
  const all = new Map(); let was = 0;
  const make = o => { const g = new T.Group(); for (const name of o.art) try { const m = model(name); m.traverse(q => { if (q.isMesh) { q.material = faint; q.castShadow = q.receiveShadow = false; } }); g.add(m); break; } catch { /* the next name */ } g.position.set(X(o.x), 0, o.z); g.visible = false; scene.add(g); return {g, x: o.x, high: new T.Box3().setFromObject(g).max.y, shown: 0, full: false}; };
  return {all, at: x => [...all.values()].find(h => h.g.visible && h.x === x), full(x) { for (const h of all.values()) if (h.full !== (h.x === x)) { h.full = h.x === x; h.g.traverse(q => { if (q.isMesh) q.material = h.full ? light : faint; }); } }, update(list, px, now, still) {
    const dt = Math.max(0, now - was); was = now; const open = new Map(list.map(o => [o.key, o])), close = list.filter(o => Math.abs(o.x - px) < HINT.gone).sort((a, b) => Math.abs(a.x - px) - Math.abs(b.x - px)).slice(0, HINT.most);
    for (const o of close) if (!all.has(o.key) && Math.abs(o.x - px) < HINT.near) all.set(o.key, make(o));
    for (const [key, h] of all) {
      const o = open.get(key), want = o && close.includes(o) && Math.abs(o.x - px) < (h.shown > 0.01 ? HINT.gone : HINT.near) ? 1 : 0;
      h.shown = still ? want : h.shown + (want - h.shown) * (1 - Math.exp(-dt * (want ? 5 : 8))); h.g.visible = h.shown > 0.02; if (h.g.visible) h.g.scale.y = h.shown;
    }
  }};
}
