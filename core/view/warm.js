// Phones: everything that is first seen during play (glasshouses, merchant, broken walls, portal, catapult, fire ...) needs its drawing program and its points on the graphics chip, and the first picture with it stands still until both are there: 1 s when the first new wall was finished (Arnaud's recording, 26 December 2026).
// So one thing at a time is prepared as soon as everything is loaded: first the program is ordered, which goes on beside the game, and a second and a half later it is drawn once where nobody sees it: by a camera of its own, on a layer of its own (7), into a picture that is then painted over.
//   const warm3 = createWarm({renderer, scene, target, lights, extra});   extra: functions that each make something that is not in the scene yet    warm3.step() before each picture
import * as T from 'three';
const LAYER = 7, EVERY = 150, WAIT = 1500; // EVERY: ms from one to the next
export function createWarm({renderer, scene, target, lights, extra}) {
  const cam = new T.PerspectiveCamera(30, 2, 0.5, 900), queue = [], ordered = [], done = new Set(), seen = new Set(); cam.layers.set(LAYER); for (const l of lights) l.layers.enable(LAYER);
  const program = m => renderer.properties.get(m).currentProgram, box = new T.Group(); box.name = 'warm'; scene.add(box);
  // One stand-in for each surface: the same points and the same material, nothing else.
  const standIn = o => { const q = o.isInstancedMesh ? new T.InstancedMesh(o.geometry, o.material, 1) : o.isSkinnedMesh ? new T.SkinnedMesh(o.geometry, o.material) : o.isSprite ? new T.Sprite(o.material) : o.isPoints ? new T.Points(o.geometry, o.material) : new T.Mesh(o.geometry, o.material);
    if (o.isSkinnedMesh) q.bind(o.skeleton, o.bindMatrix); if (o.isInstancedMesh && o.instanceColor) q.setColorAt(0, new T.Color()); q.receiveShadow = o.receiveShadow; q.castShadow = false; q.frustumCulled = false; q.layers.set(LAYER); q.position.set(0, 0, -20); return q; };
  // The same material needs another program on a person, on a crowd, in the shade or with other points, so each of these counts for itself.
  const kind = o => [o.material.uuid, o.type, !!o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh, o.receiveShadow, Object.entries(o.geometry.attributes).map(([n, a]) => n + a.itemSize).sort()].join();
  const collect = root => root.traverse(o => { if (!(o.isMesh || o.isSprite || o.isPoints) || Array.isArray(o.material) || !o.material || o.layers.mask === 0) return; const k = kind(o); if (!seen.has(k)) { seen.add(k); queue.push(o); } });
  collect(scene); const making = [...extra || []];
  const inside = work => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(target()); try { work(); } catch (e) { console.warn('Not prepared', e); } renderer.setRenderTarget(was); }; // the program depends on the picture it draws into
  const draw = q => { box.add(q); q.updateMatrixWorld(true); const S = renderer.shadowMap, need = S.needsUpdate, clear = renderer.autoClear; S.needsUpdate = false; renderer.autoClear = true; scene.matrixWorldAutoUpdate = false; inside(() => renderer.render(scene, cam)); scene.matrixWorldAutoUpdate = true; renderer.autoClear = clear; S.needsUpdate = need; box.remove(q); };
  let last = 0;
  return {left: () => making.length + queue.length + ordered.length, step() {
    const now = performance.now(); if (now - last < EVERY) return; last = now;
    if (!queue.length && making.length) { try { const o = making.shift()(); if (o) collect(o); } catch (e) { console.warn('Not prepared', e); } return; }
    while (queue.length && performance.now() - now < 3) { const q = standIn(queue.shift()); inside(() => renderer.compile(q, cam, scene)); const p = program(q.material); if (!p || done.has(p)) continue; done.add(p); ordered.push({q, at: now}); break; }
    if (ordered.length && now - ordered[0].at >= WAIT) draw(ordered.shift().q);
  }};
}
