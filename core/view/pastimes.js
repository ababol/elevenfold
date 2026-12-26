// What people do with their free time (Arnaud, 2026-12-24): builders without work fish at the water in the base, and those who wait at the camp cook at their fire.
// It only holds the things and says where they are; who does what comes from the rules (f.mode 'fish') and from view.js, the poses are in people.js.
// Models: ../props/NAME.glb by Astra, in metres, grip at 0 and tip along +y. A plain shape stands in for a file that is not in FILES.
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {newFishing} from '../title/fishing.js';
export const FILES = ['rod', 'float', 'fish', 'bucket', 'pot', 'ladle', 'bowl', 'stick', 'marshmallow'], POT = 1.3; // POT: the fire of the camp burns in a raised bowl, so the pot hangs higher
export async function createPastimes(T, scene, water, cast = 4.9, dress = o => o) { // water: how high it stands, or a function that says it. cast: how far from the road the float lands, in the water
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), mesh = (g, c, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, new T.MeshStandardMaterial({color: c, roughness: 0.8})); o.position.set(x, y, z); return o; }, all = (...l) => { const g = new T.Group(); g.add(...l); return g; };
  const leg = a => { const m = mesh(new T.CylinderGeometry(0.018, 0.022, 1.2, 6), '#6b4a30'); m.position.set(Math.sin(a) * 0.24, 0.54, Math.cos(a) * 0.24); m.rotation.set(-Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42); return m; };
  const plain = {
    rod: () => all(mesh(new T.CylinderGeometry(0.005, 0.014, 1.9, 6, 16).translate(0, 0.95, 0), '#8a5a34'), mesh(new T.CylinderGeometry(0.021, 0.021, 0.3, 8), '#4a2f22')),
    float: () => all(mesh(new T.SphereGeometry(0.03, 12, 8), '#d8452e'), mesh(new T.SphereGeometry(0.031, 12, 6, 0, 7, 1.6, 1.6), '#f4ead6')),
    fish: () => all(mesh(new T.SphereGeometry(0.06, 12, 8).scale(1.9, 1, 0.45), '#9fc4d8', -0.12), mesh(new T.ConeGeometry(0.06, 0.09, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.3), '#d98a5a', -0.26)),
    bucket: () => all(mesh(new T.CylinderGeometry(0.16, 0.12, 0.3, 14, 1, true), '#8a6a48', 0, 0.15), mesh(new T.CylinderGeometry(0.145, 0.145, 0.01, 14), '#4f7f8f', 0, 0.23)),
    stick: () => all(mesh(new T.CylinderGeometry(0.005, 0.009, 0.9, 6).translate(0, 0.45, 0), '#6b4a30')),
    marshmallow: () => all(mesh(new T.CylinderGeometry(0.034, 0.034, 0.06, 14), '#fff4e6')),
    pot: () => all(leg(0.5), leg(2.6), leg(4.7), mesh(new T.SphereGeometry(0.24, 16, 10, 0, 7, 1.35, 1.8), '#3a3d44', 0, 0.66), mesh(new T.CylinderGeometry(0.225, 0.225, 0.01, 18), '#c9853f', 0, 0.68)),
    ladle: () => all(mesh(new T.CylinderGeometry(0.009, 0.011, 0.42, 6).translate(0, 0.21, 0), '#9a6a40'), mesh(new T.SphereGeometry(0.045, 10, 8), '#9a6a40', 0, 0.42)),
    bowl: () => all(mesh(new T.SphereGeometry(0.075, 14, 8, 0, 7, 1.57, 1.57), '#9a6a40', 0, 0.075), mesh(new T.CylinderGeometry(0.068, 0.068, 0.008, 14), '#c9853f', 0, 0.066)),
  };
  // Their joints are not used here (the rod bends in its shader), so skinned meshes become plain ones, which are cheaper and can be copied.
  const still = g => { const out = new T.Group(); g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; const q = o.geometry.clone(); q.deleteAttribute('skinIndex'); q.deleteAttribute('skinWeight'); if (!o.isSkinnedMesh) q.applyMatrix4(o.matrixWorld); out.add(new T.Mesh(q, o.material)); }); return out; };
  const make = {}; await Promise.all(Object.keys(plain).map(async n => { let g = FILES.includes(n) ? (await loader.loadAsync(new URL(`../props/${n}.glb`, import.meta.url).href)).scene : plain[n](); g = still(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); make[n] = dress(g); }));
  make.roast = new T.Group(); { const m = make.marshmallow; m.position.y = 0.76; m.scale.setScalar(1.7); make.roast.add(make.stick, m); } make.bowl.children.forEach(m => m.scale.setScalar(1.5)); // a little larger, so that they can be seen from the road
  make.rod.children.forEach(m => m.scale.set(1.8, 1, 1.8)); // thick enough to be seen from the game's distance
  const prey = new T.Group(); { const f = make.fish.clone(true); f.rotation.z = Math.PI / 2; prey.add(f); } // the fish hangs by its nose
  const sets = new Map(), spare = [], hand = new T.Vector3(), items = [], pots = [];
  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4();
  // Puts a stick into a hand: yaw 0 points to +z, pitch 0 is level.
  const aim = (o, yaw, pitch) => { Y.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); X.set(Math.cos(yaw), 0, -Math.sin(yaw)); Z.crossVectors(X, Y).normalize(); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); };
  const newSet = () => { const q = {rod: newFishing(T, {rod: make.rod.clone(true), float: make.float.clone(true), fish: prey.clone(true), floatSize: 2.1, length: FILES.includes('rod') ? 1.726 : 1.9}), bucket: make.bucket.clone(true)}; q.rod.root.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial) o.castShadow = true; }); scene.add(q.rod.root, q.bucket); return q; };
  return {
    // Everything of it once, for view/warm.js: a rod is ready before the first villager sits down with it.
    first() { const s = newSet(), all = [s.rod.root, s.bucket, ...Object.values(make)]; s.rod.root.visible = s.bucket.visible = false; spare.push(s); return {traverse: f => all.forEach(o => o.traverse(f))}; },
    get lines() { return [...sets].map(([f, s]) => [f.x, s.rod.out, s.rod.end, s.rod.tip]); }, // for the tests
    // One picture of someone fishing. a = figure, f = the person in the rules: f.fish = {t, bite, of}; t = seconds since they sat down for this fish.
    fish(f, a, dt, clock) {
      let s = sets.get(f); if (!s) { s = spare.pop() || newSet(); s.step = 0; s.pitch = 1.25; sets.set(f, s); }
      s.used = true; s.rod.root.visible = s.bucket.visible = true; const {t, bite} = f.fish, yaw = f.face * 0.85;
      a.J.tool.getWorldPosition(hand); s.bucket.position.set(hand.x - f.face * 0.95, 0, a.root.position.z - 0.25); s.bucket.rotation.y = -0.3;
      if (t < 0.8) s.step = 0; const out = () => s.rod.cast(hand.x + Math.sin(yaw) * 3.1, Math.max(cast, hand.z + Math.cos(yaw) * 3.1));
      if (s.step === 0 && t >= 0.8) { out(); s.step = 1; } if (s.step === 1 && t > bite) { if (t < bite + 2) s.rod.bite(); s.step = 2; } if (s.step === 2 && t > bite + 1.2) { s.rod.lift(f.fish.lucky); s.step = 3; }
      const want = s.step === 0 ? 1.3 : s.step === 3 ? 1.02 : 0.5; s.pitch += (want - s.pitch) * (1 - Math.exp(-dt * (want < s.pitch ? 9 : 5)));
      s.rod.update(dt, hand, yaw, s.pitch, typeof water === 'function' ? water() : water, clock + f.seed * 9);
    },
    // Food and spoons: what = 'roast' (a marshmallow on a stick) | 'ladle' | 'bowl', held in the right hand; to = a place it points at
    hold(a, what, yaw = 0, pitch = 0, to = null) { const l = items; let o = l.find(o => !o.used && o.what === what); if (!o) { const g = make[what].clone(true); scene.add(g); l.push(o = {g, what}); } o.used = true; o.g.visible = true; a.J.tool.getWorldPosition(o.g.position); if (what === 'bowl') { o.g.quaternion.identity(); o.g.position.y += 0.01; o.g.position.z += 0.05; } else if (to) { const [x, y, z] = to, P = o.g.position, dx = x - P.x, dz = z - P.z; aim(o.g, Math.atan2(dx, dz), Math.atan2(y - P.y, Math.hypot(dx, dz))); } else aim(o.g, yaw, pitch); },
    pot(x, z) { let o = pots.find(o => !o.used); if (!o) { const g = make.pot.clone(true); g.scale.setScalar(POT); scene.add(g); pots.push(o = {g}); } o.used = true; o.g.visible = true; o.g.position.set(x, 0, z); },
    end() { // after each picture's people: puts away what nobody holds any more
      for (const [f, s] of sets) { if (!s.used) { s.rod.root.visible = s.bucket.visible = false; sets.delete(f); spare.push(s); } s.used = false; }
      for (const o of [...items, ...pots]) { o.g.visible = !!o.used; o.used = false; }
    },
  };
}
