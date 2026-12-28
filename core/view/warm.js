// Everything that is first seen during play (glasshouses, merchant, broken walls, portal, catapult, fire ...) needs its drawing program, its points and its pictures on the graphics chip, and the first picture with it stands
// still until they are there: up to 1 s (recordings of Arnaud's iPhone, 26 December 2026). So all of it is prepared behind the loading bar, in pieces short enough that the page still turns with the phone.
//   const warm3 = createWarm({renderer, scene, target, lights, extra});   extra: functions that each make something that is not in the scene yet. root: only what is in this group (a place of its own that opens later), else the whole scene
// Phones do that behind the loading bar. Computers do it while the title screen is open, one small thing in a picture, and go on during play if somebody is quicker (up to 0.5 s of standstill on a Mac before that, timed on 26 December 2026).
//   await warm3.run(pause, tell, gentle)   everything, as fast as it goes: pause() lets the page breathe, tell(0 to 1) how far it is; gentle: one thing, then a pause (view.js makes it longer when the graphics chip needed longer)
//   warm3.step()                   before each picture, for what came too late for that: one thing at a time
import * as T from 'three';
import {flagged} from './backdrop.js';
const LAYER = 7, EVERY = 150, WAIT = 1500, PIECE = 12, AHEAD = window.AHEAD || 4; // EVERY: ms from one to the next while playing; WAIT: ms a program gets to be finished; PIECE: ms of work between two pauses behind the loading bar; AHEAD: programs ordered at once (all of them at once kept Safari's engine still for 4 s)
// One stand-in for each surface: the same points and the same material, nothing else.
const standIn = o => { const q = o.isInstancedMesh ? new T.InstancedMesh(o.geometry, o.material, 1) : o.isSkinnedMesh ? new T.SkinnedMesh(o.geometry, o.material) : o.isSprite ? new T.Sprite(o.material) : o.isPoints ? new T.Points(o.geometry, o.material) : new T.Mesh(o.geometry, o.material);
  if (o.isSkinnedMesh) q.bind(o.skeleton, o.bindMatrix); if (o.isInstancedMesh && o.instanceColor) q.setColorAt(0, new T.Color()); q.receiveShadow = o.receiveShadow; q.castShadow = o.castShadow; q.customDepthMaterial = o.customDepthMaterial; q.frustumCulled = false; q.layers.set(LAYER); q.position.set(0, 0, -20); return q; };
// Draws each of these once, small and unseen, into the picture that is set, with the lights that are on. A finished program is not enough: the graphics chip also gets ready for the way it is used, and does that at the first drawing.
const EYE = new T.PerspectiveCamera(30, 2, 0.5, 900); EYE.layers.set(LAYER);
export function drawOnce(renderer, scene, meshes) {
  const list = meshes.map(standIn), S = renderer.shadowMap, need = S.needsUpdate, clear = renderer.autoClear, lamps = []; scene.traverseVisible(l => { if (l.isLight && !l.layers.isEnabled(LAYER)) { l.layers.enable(LAYER); lamps.push(l); } });
  scene.add(...list); for (const q of list) q.updateMatrixWorld(true); S.needsUpdate = false; renderer.autoClear = true; scene.matrixWorldAutoUpdate = false; renderer.render(scene, EYE); scene.matrixWorldAutoUpdate = true; renderer.autoClear = clear; S.needsUpdate = need; scene.remove(...list); for (const l of lamps) l.layers.disable(LAYER); for (const q of list) if (q.isInstancedMesh) q.dispose();
}
export function createWarm({renderer, scene, target, lights, extra, root = scene, drawn = () => {}}) { // drawn: called after something was drawn (the shadows have to be drawn anew then)
  const cam = new T.PerspectiveCamera(30, 2, 0.5, 900), queue = [], ordered = [], done = new Set(), seen = new Set(), sent = new Set(); cam.layers.set(LAYER); for (const l of lights) l.layers.enable(LAYER);
  const program = m => renderer.properties.get(m).currentProgram, box = new T.Group(); box.name = 'warm'; scene.add(box);
  // The same material needs another program on a person, on a crowd, in the shade or with other points, so each of these counts for itself. Points that were not drawn yet count too.
  const kind = o => [o.material.uuid, o.type, !!o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh, o.receiveShadow, Object.entries(o.geometry.attributes).map(([n, a]) => n + a.itemSize).sort()].join();
  // What can fade away has a second program for that (flat.js): a stand-in more, with it switched on while it is made ready and drawn.
  const both = new Set(), twin = o => { const m = o.material; if (!m.userData.fades || 'FADES' in m.defines) return null; const k = kind(o).replace(m.uuid, m.customProgramCacheKey()); if (both.has(k)) return null; both.add(k); const q = standIn(o); q.userData.fades = true; return q; };
  const as = (q, work) => { if (!q.userData.fades) return work(); const m = q.material; m.defines.FADES = ''; m.needsUpdate = true; try { return work(); } finally { delete m.defines.FADES; m.needsUpdate = true; } };
  let strange = []; // lamps of the title screen: with them every program would be another one
  const collect = root => root.traverse(o => { if (o.isPointLight && !lights.includes(o) && !strange.includes(o)) strange.push(o); if (!(o.isMesh || o.isSprite || o.isPoints) || Array.isArray(o.material) || !o.material || o.layers.mask === 0) return; const k = kind(o), fresh = !seen.has(o.geometry); if (seen.has(k) && !fresh) return; seen.add(k); seen.add(o.geometry); queue.push(o); });
  const making = [...extra || []];
  const inside = work => { const was = renderer.getRenderTarget(), other = strange.filter(l => l.visible), out = lights.filter(l => !l.visible); for (const l of other) l.visible = false; for (const l of out) l.visible = true; renderer.setRenderTarget(target()); try { work(); } catch (e) { console.warn('Not prepared', e); } renderer.setRenderTarget(was); for (const l of other) l.visible = true; for (const l of out) l.visible = false; }; // the program depends on the picture it draws into, and on the number of lamps: exactly those of the game (the title screen hides them)
  const marked = q => { if (!q.isInstancedMesh || !q.material.userData?.whole) return []; const m = new T.InstancedMesh(flagged(q), q.material, 1); m.receiveShadow = q.receiveShadow; m.frustumCulled = false; m.layers.set(LAYER); m.position.copy(q.position); return [m]; }; // phones: plants as backdrop.js draws them
  const draw = (list, shade) => { list = [...list, ...list.flatMap(marked)]; box.add(...list); box.updateMatrixWorld(true); const S = renderer.shadowMap, need = S.needsUpdate, clear = renderer.autoClear; S.needsUpdate = shade; /* only this layer is drawn into the shadows too */ renderer.autoClear = true; scene.matrixWorldAutoUpdate = false; inside(() => renderer.render(scene, cam)); scene.matrixWorldAutoUpdate = true; renderer.autoClear = clear; S.needsUpdate = need; box.remove(...list); for (const q of list) if (q.isInstancedMesh) q.dispose(); drawn(); };
  const make = () => { try { const o = making.shift()(); if (o) collect(o); } catch (e) { if (!e.missing) console.warn('Not prepared', e); } }; // missing: a thing this level doesn't have, so it is never drawn either
  const order = q => as(q, () => { inside(() => renderer.compile(q, cam, scene)); return program(q.material); });
  let last = 0, looked = false;
  return {left: () => +!looked + making.length + queue.length + ordered.length,
    async run(pause, tell = () => {}, gentle = false) { // may run again: only what is new since then
      collect(root); let t = performance.now(); const breathe = async () => { if (performance.now() - t > (gentle ? 3 : PIECE)) { await pause(); t = performance.now(); } };
      while (making.length) { make(); await breathe(); } const plain = [], own = [], all = queue.length; let n = 0; if (!all) return;
      const wait = gentle ? pause : () => new Promise(ok => setTimeout(ok, 16)), finish = async () => { const [q, p] = own.shift(), begun = performance.now(); while (!p.isReady() && performance.now() - begun < WAIT * 4) await wait(); await pictures(q); as(q, () => draw([q], true)); if (!q.userData.fades) n++; tell(n / all); await pause(); t = performance.now(); };
      const pictures = async q => { if (gentle) for (const t of [...Object.values(q.material), ...Object.values(q.material.uniforms || {}).map(u => u?.value)]) if (t?.isTexture && !t.isRenderTargetTexture && t.image && !sent.has(t)) { sent.add(t); if (renderer.properties.get(t).__version === t.version) continue; renderer.initTexture(t); await pause(); } }; // large pictures go to the graphics chip one by one
      for (const o of queue.splice(0)) { for (const q of [standIn(o), twin(o)]) { if (!q) continue; const p = order(q); if (p && !done.has(p)) { done.add(p); own.push([q, p]); if (own.length >= (gentle ? 2 : AHEAD)) await finish(); else if (gentle) await pause(); } else if (!q.userData.fades) plain.push(q); await breathe(); } }
      while (own.length) await finish();
      while (plain.length) { let many = 1; if (gentle) for (let points = 0; many < 6 && many < plain.length; many++) if ((points += plain[many - 1].geometry.attributes.position.count) > 3e4) break; const some = plain.splice(0, gentle ? many : 6); for (const q of some) await pictures(q); draw(some, true); tell((n += some.length) / all); if (gentle) await pause(); else await breathe(); }
    },
    step() {
      const now = performance.now(); if (now - last < EVERY) return; last = now;
      if (!looked) { looked = true; collect(root); return; } if (!queue.length && making.length) return make();
      while (queue.length && performance.now() - now < 3) { const o = queue.shift(); let fresh = false; for (const q of [standIn(o), twin(o)]) { const p = q && order(q); if (!p || done.has(p)) continue; done.add(p); ordered.push({q, at: now}); fresh = true; } if (fresh) break; }
      if (ordered.length && now - ordered[0].at >= WAIT) { const {q} = ordered.shift(); as(q, () => draw([q], false)); }
    }};
}
