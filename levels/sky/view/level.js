// What only the Sleeping Hills have in their picture. The land (land.js) and Zeus (zeus.js) each give their part; here they become one.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import {createLand, later as landLater} from './land.js';
import {createFight, loadZeus} from './zeus.js';
import {createFoam} from './foam.js';
import {loadBeasts} from './foes.js';
export * from './land.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)
export const UP = [.9, .1]; // Olympus rises with the eye, as far as it goes along with it (core/view/backdrop.js: FOLLOWS)
export const later = async () => (await Promise.all([landLater(), loadBeasts(), loadZeus()])).flatMap(l => l || []);
export function createLevel(o) {
  const all = {}, parts = [createLand(o), createFight(o), createFoam(o)];
  if(o.W.tracks)parts.push({late:dt=>o.W.tracks(dt,o.actors)});
  for (const part of parts) for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(part))) {
    const first = Object.getOwnPropertyDescriptor(all, name); if (!first || typeof d.value !== 'function') { Object.defineProperty(all, name, d); continue; }
    all[name] = (...a) => { const x = first.value.apply(all, a), y = d.value.apply(all, a); return y ?? x; }; // both have it: the land's first
  }
  return all;
}
