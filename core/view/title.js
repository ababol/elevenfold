// The title screen in the level's own garden: Night garden, picked by Arnaud on 2026-12-23. The picture and what Sella does in it are in title/ (title.js, alive.js, title.css).
// It borrows the level's land, sky, castle and lights. While it is open everything else in the scene is hidden; end() puts all of it back.
//   const night = await openTitle(level);  night.draw(dt);  night.on('play');  night.end();
import * as T from 'three';
import {shared, solid, leaves, glass, PHONE} from './mat.js';
import {M, load, still as model, many, figure, relod} from './models.js';
import {groundAt, LAND} from './world.js';
import {newPerson, loadPeople, loadBand} from './people.js';
import {ownPose} from './band.js';
import * as OWN from './level.js';
import {arrow} from './arrow.js';
import {setup} from '../title/title.js';
const clamp = v => Math.max(0, Math.min(1, v)), V = new T.Vector3(), far = new T.Color();

// {level: {make(): a promise of the figure, pose(seconds)}}: this level's own musician, or all of them in a build with the whole band.
function friends(moonlight) {
  const one = (load, name, find) => { let how; return {make: () => load().then(all => { how = find(all); if (!how) return how; const a = newPerson(name); a.look.finish = moonlight; return a; }), pose: free => ownPose(how, {free}, free)}; };
  const all = NAMES.band ? Object.fromEntries(Array.from({length: 12}, (_, i) => [i + 1, one(loadBand, `mate-${i + 1}`, all => all[i + 1])])) : {};
  if (OWN.MATE) all[mateOf()] = one(() => loadPeople(['mate']), 'mate', () => OWN.MATE); return all; // alone, nobody has to wait for the other eleven
}

export async function openTitle({scene, camera, renderer, screen, sun, hemi, sky, lamps, W, land, water, mixed, still, quality}) {
  // keep what the picture changes
  const hidden = scene.children.filter(o => o.visible && !land.has(o) && !lamps.includes(o)), shadow = sun.shadow.camera, was = {shadow: ['left', 'right', 'top', 'bottom', 'far'].map(k => [k, shadow[k]]), lamps: lamps.map(l => [l.distance, l.decay])};
  const {moonlight, garden, grade, nightProbe} = await import('../title/light.js');
  const uHouse = {value:0};
  const sella = newPerson('sella'), group = new T.Group(), marks = W.marks.map(m => m.g.position.y); sella.blinks = false; // alive.js draws her eyes itself
  for (const o of hidden) o.visible = false; scene.add(sella.root, group); W.graze(0); W.lay(0); const met = new Set(scene.children); /* what comes into the scene later (people, the other places) is hidden too: see draw() */ W.trees([], () => false); for (const l of lamps) { l.intensity = 0; l.distance = 13; l.decay = 2; }
  Object.assign(camera, {fov: 42}); camera.up.set(0, 1, 0); camera.rotation.set(0, 0, 0); W.castle.visible = true; W.castle.userData.first.value = 0; shadow.far = 160; screen.last.uniforms.white.value = 0;
  const c = {T, phone: PHONE, scene, camera, group, W, M, screen, renderer, shared, sky, lamps, still, sella, groundAt, load, model, many, figure, relod, arrow, solid, leaves, glass, joined: () => window.JOINED ?? window.band?.atHome?.() ?? [] /* the levels whose musicians are free (core/rules/band.js) */, focus: 166 + LAND.twin, origin: 177.3 + LAND.twin, hour: 0.12, mood: {}, castle: {x: 260, y: 90, z: -380}, pose: {mode: 'stand', yaw: 0, wind: 1}, at: new T.Vector3(166 + LAND.twin, 0, 0), shadows: 26, off: new Set(),
    mates: friends(moonlight), // who can sit at the fire once they are free (title/guests.js)
    add(name, x, y, z, o = {}) { const g = model(name, o.lod || 0); g.position.set(x, y ?? groundAt(x, z), z); g.rotation.y = o.turn || 0; g.scale.setScalar(o.s || 1); group.add(g); return g; },
    clear(x, r) { for (const m of W.marks) if (Math.abs(m.x - x) < r) c.off.add(m); }, wide: () => camera.aspect > 1};
  sella.look.finish = moonlight;
  const made = await setup(c, {grade, nightProbe, uHouse});
  const restoreGarden = garden(land, group, uHouse);
  const blades = W.grass.children.map(o => ({geometry:o.geometry, limit:Math.round(o.userData.all * (PHONE ? .36 : .60))}));
  // The title places a separate moon behind the castle. Use its actual
  // bearing for the sky aureole and the canal as the layout changes.
  let n = 0, clock = 0, open = true;

  function light() {
    const L = Math.max(0, Math.min(2, c.hour)), h = sky.hour({dusk: clamp(L), night: clamp(L - 1)}), m = c.mood, u = sky.u, w = W.water.material.uniforms, wm = m.water || {}, s = c.shadows; u.t.value = shared.uTime.value;
    for (const k of ['top', 'mid', 'low', 'cloud', 'sunC']) if (m[k]) u[k].value.set(m[k]); if (m.sun) { h.sun.set(m.sun); if (!m.sunC) u.sunC.value.set(m.sun); } if (m.above) h.hemi[0].set(m.above); if (m.below) h.hemi[1].set(m.below); if (m.fog) h.fog.set(m.fog); if (m.dir) h.dir.set(...m.dir).normalize(); if (m.stars != null) u.night.value = m.stars; h.strength = m.strength ?? h.strength; h.power = m.power ?? h.power; h.exposure = m.exposure ?? h.exposure;
    uHouse.value = made.house.position.x;
    h.hemi[1].multiplyScalar(.57);
    h.dir.subVectors(made.moon.position, camera.position).normalize();
    h.light.copy(h.dir); h.light.y = Math.max(.32, h.light.y); h.light.normalize();
    sky.mirror(scene, 'title' + L.toFixed(1), false, made.probe); scene.environmentIntensity = 0.75;
    shared.uSunDir.value.copy(h.dir); shared.uSunCol.value.copy(h.sun).multiplyScalar(h.strength * 0.3); shared.uNight.value = m.lit ?? clamp(L * 0.8 - 0.35); sun.color.copy(h.sun); sun.intensity = h.strength; hemi.color.copy(h.hemi[0]); hemi.groundColor.copy(h.hemi[1]); hemi.intensity = h.power; scene.fog.color.copy(h.fog); [scene.fog.near, scene.fog.far] = m.mist || [40, 330]; screen.exposure = h.exposure;
    w.fogColor.value.copy(h.fog); for (const k of ['deep', 'shallow', 'glint']) wm[k] ? w[k].value.set(wm[k]) : mixed(w[k].value, water[k], L); m.far ? far.set(m.far) : mixed(far, water.far, L); for (const f of W.farMats) f.color.copy(far); W.castle.userData.haze.value.copy(h.fog).lerp(u.mid.value, 0.35);
    if (shadow.right !== s) { Object.assign(shadow, {left: -s, right: s, top: s * 0.85, bottom: -s * 0.8}); shadow.updateProjectionMatrix(); } const step = s * 2 / sun.shadow.mapSize.x; sun.target.position.set(Math.round(c.focus / step) * step, 0, -3); sun.position.copy(sun.target.position).addScaledVector(h.light, 70); return h;
  }
  return {
    on(event, i) { made.on?.(event, i); }, life: made.life, ctx: c, // for the tests
    draw(dt) {
      if (!open) return; clock += dt; n++; for (const o of scene.children) if (!met.has(o)) { met.add(o); if (o.visible && !o.isLight) { o.visible = false; hidden.push(o); } } const t = still ? 0 : clock; shared.uTime.value = t; shared.uWind.value = still ? 0 : 0.45; shared.uTownL.value = shared.uTownR.value = -1e3; shared.uStage.value = shared.uFrom.value = 0;
      made.frame(dt, clock); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); shared.uCam.value = c.focus;
      const k = c.castle, castle = W.castle; castle.position.set(k.x, k.y + (still ? 0 : Math.sin(clock / 2.6) * (k.bob ?? 1)), k.z); castle.rotation.set(0, k.turn || 0, 0); castle.scale.setScalar(k.size || 1); castle.userData.hazeAmount.value = k.haze ?? 0.16; castle.userData.relod(0);
      if (n % 20 === 1) W.update(c.focus, () => false, Math.min(.94, quality.near), quality.coarse, 1); for (const m of c.off) m.g.visible = false;
      W.motes.material.uniforms.high.value = screen.h; W.far.position.set(camera.position.x * 0.9, 0, camera.position.z * 0.9 - 8);
      sella.root.position.copy(c.at); sella.z = 0; sella.update(dt, {time: t, face: 1, ...c.pose}); c.after?.(sella, dt, clock);
      const now = light(); camera.updateMatrixWorld(); sella.lit(camera, renderer, V.copy(c.at).setY(c.at.y + 0.9), now); screen.apart(camera, 0, now); made.last?.(screen);
      for (const b of blades) {
        b.count = b.geometry.instanceCount;
        b.geometry.instanceCount = Math.min(b.count, b.limit);
      }
      try { screen.render(scene, camera); }
      finally { for (const b of blades) b.geometry.instanceCount = b.count; }
    },
    end() {
      if (!open) return; open = false; uHouse.value = 0; restoreGarden(); group.removeFromParent(); sella.root.removeFromParent(); sella.root.traverse(o => { if (o.isMesh) { o.skeleton?.dispose(); o.material.dispose(); } });
      camera.clearViewOffset(); camera.rotation.set(0, 0, 0); for (const [k, v] of was.shadow) shadow[k] = v; shadow.updateProjectionMatrix(); [scene.fog.near, scene.fog.far] = [40, 330]; was.lamps.forEach(([d, e], i) => { lamps[i].distance = d; lamps[i].decay = e; });
      W.castle.rotation.set(0, 0, 0); W.marks.forEach((m, i) => { m.g.position.y = marks[i]; }); for (const o of hidden) o.visible = true;
    },
  };
}
