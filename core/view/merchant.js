// The merchant's place beside the road: figure, cart, rug and four stands with the goods floating above them. What is for sale and where comes from rules/merchant.js.
// Models by Astra 6.3 (2026-12-24): people/merchant.glb, props/shop-*.glb, in metres, front towards +z.
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {loadPeople, newPerson} from './people.js';
import {icon, warm} from './gear.js';
const FILES = ['cart', 'stand', 'rug', 'drink', 'heart', 'arrows'], SIZE = {drink: 1.12, heart: 1.12, arrows: 1.3}, S = 0.05, STAND = [0.7, -1.2]; // STAND: height of a ware, and how far behind the middle of the road
export async function createMerchant(T, scene, halo) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), v = new T.Vector3();
  // Points with _GLOW shine by themselves: glass with light inside, the lantern.
  const shining = m => { m = m.clone(); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _glow; varying float vGlo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlo = _glow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlo;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb += diffuseColor.rgb * vGlo * .75;'); }; m.customProgramCacheKey = () => 'shopglow'; return m; };
  // Nothing bends here: joints are worked into the points, which makes copies cheap.
  const still = g => { const out = new T.Group(); g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; const q = o.geometry.clone(), P = q.attributes.position, n = P.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld).toArray(a, i * 3); } q.setAttribute('position', new T.BufferAttribute(a, 3)); q.deleteAttribute('skinIndex'); q.deleteAttribute('skinWeight'); q.computeBoundingSphere(); const line = o.material.name === 'line', m = new T.Mesh(q, q.attributes._glow ? shining(o.material) : o.material); m.castShadow = !line; m.receiveShadow = true; m.material.side = T.DoubleSide; out.add(m); }); return out; };
  const make = {}, [,] = await Promise.all([loadPeople(['merchant']), ...FILES.map(async n => { make[n] = still((await loader.loadAsync(new URL(`../props/shop-${n}.glb`, import.meta.url).href)).scene); })]);
  const root = new T.Group(), who = newPerson('merchant'), lamp = halo('#ffb65c', 2.4), goods = []; root.visible = false; scene.add(root, who.root);
  make.cart.position.set(0.35, 0, -2.45); lamp.position.set(0.35 + 0.53, 1.78, -2.45 + 0.42); root.add(make.cart, lamp);
  for (let i = 0; i < 4; i++) { const r = make.rug.clone(true); r.position.set((i - 1.5) * 1.2, 0.01, STAND[1]); root.add(r); }
  for (let i = 0; i < 4; i++) { const s = make.stand.clone(true), o = new T.Group(), light = halo('#ffe2a0', 1.5); s.position.set((i - 1.5) * 1.2, 0.01, STAND[1]); o.position.copy(s.position); light.position.z = -0.15; o.add(light); root.add(s, o); goods.push({o, light, up: 0, shown: null}); }
  const gear = new T.Sprite(new T.SpriteMaterial({transparent: true, alphaTest: 0.05, fog: false})); gear.scale.setScalar(0.85); gear.renderOrder = 5;
  return {
    first: () => ({traverse: f => Object.values(make).forEach(o => o.traverse(f))}), // the wares, for view/warm.js
    root, who, lampAt: [0.88, 1.8, -2],
    // near: is it in the picture; at: the ware she stands at (0 to 3, -1 = none); dark: 0 by day, 1 at night
    show(near, x, wares, at, now, dt, dark, state) {
      root.visible = who.root.visible = near; if (wares[0] && !wares[0].sold) icon(wares[0].slot, wares[0].i); /* its picture is there before she is */ if (!near) return; root.position.x = x * S; lamp.material.opacity = 0.25 + dark * 0.6;
      who.root.position.set(x * S - 1.22, 0, -1.8); if (who.fresh !== false) { who.rest?.(); who.fresh = false; } who.update(dt, {...state, time: now, seed: 0.2, face: 1, look: at < 0 ? 0 : (at - 1) * 0.16});
      goods.forEach((g, i) => { const w = wares[i], on = w && !w.sold; g.o.visible = !!on; if (!on) { g.up = 0; return; } const key = w.what === 'gear' ? w.slot + w.i : w.what;
        if (g.shown !== key) { if (g.thing) g.o.remove(g.thing); g.shown = key; if (w.what === 'gear') { gear.material.map = icon(w.slot, w.i); gear.material.needsUpdate = true; g.thing = gear; warm(w.slot, w.i, SLOTS.map(s => run.gear[s] ?? -1), p.who ? 'aviator' : 'sella'); } else { g.thing = make[w.what]; g.thing.scale.setScalar(SIZE[w.what] || 1); } g.o.add(g.thing); }
        // The one she stands at rises above her head, or she would hide it.
        g.up += ((at === i ? 1 : 0) - g.up) * (1 - Math.exp(-dt * 9)); g.o.position.y = STAND[0] + (w.what === 'gear' ? 0.34 : 0.12) + g.up * 1.42 + Math.sin(now * 1.7 + i) * 0.03; g.o.scale.setScalar(1.3 + g.up * (w.what === 'gear' ? 0 : 0.3)); g.thing.rotation.y = w.what === 'gear' ? 0 : now * 0.8 + i; g.light.material.opacity = 0.18 + g.up * 0.3 + dark * 0.12; });
    },
  };
}
