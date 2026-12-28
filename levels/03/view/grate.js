// A grate in the road: six shutters that turn up with the wind. Inside the town the keepers nail boards over it.
import * as T from 'three';
import {M, figure} from './models.js';
import {flat} from './flat.js';
export const vents = []; // all that were made, for their drawn light
export function grate3() {
  const f = flat(figure('grate'), M.grate.solid), boards = new T.Group(); vents.push(f);
  // The moving shutters are scenery. Keep the extra light for people.
  for (const o of f.meshes) o.material.userData.originalLight = true;
  for (let i = 0; i < 3; i++) { const b = new T.Mesh(new T.BoxGeometry(2.7, 0.07, 0.42), new T.MeshStandardMaterial({color: '#7c5742', roughness: 0.8})); b.position.set(0, 0.13, -0.75 + i * 0.75); b.rotation.y = [0.05, -0.07, 0.03][i]; b.castShadow = b.receiveShadow = true; boards.add(b); } f.root.add(boards);
  return {root: f.root, open(k, shut) { boards.visible = !!shut; for (const [s, e] of [['L', -1], ['R', 1]]) for (let i = 1; i < 4; i++) f.J['shutter' + s + i].rotation.z = e * (1.73 + i * 0.235) * k; }};
}
