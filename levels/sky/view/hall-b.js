// STAND-IN for trial town hall b: a plain block for each stage of the town, so that the switch can be tested.
import * as T from 'three';
import {M} from './models.js';
export async function load() {
  for (let i = 0; i < 4; i++) {
    const h = 6.2 + 1.2 * i, g = new T.BoxGeometry(5, h, 3).translate(0, h / 2, 0), n = g.attributes.position.count;
    g.deleteAttribute('uv');
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(.8), 3));
    g.setAttribute('_kj', new T.BufferAttribute(new Float32Array(n * 2), 2));
    g.computeBoundingSphere();
    M['hall-' + i] = {name: 'hall-' + i, solid: [g], leaf: [], glass: [], joints: []};
  }
}
export function create() { return {dressed() {}, turn() {}}; }
