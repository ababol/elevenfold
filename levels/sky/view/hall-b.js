// The telescope and shutter move as one. The sky painted on the dome stays still.
import * as T from 'three';
import {M, still} from './models.js';
import {loadGlb} from './glb.js';

const moons = [5.715, 6.775, 7.329, 8.955];

export async function load() {
  const files = {};
  for (let i = 0; i < 4; i++) files['hall-' + i] = {
    url: 'hills/hall-b-' + i + '.glb', exact: true,
    kinds: {Moon: 'cool', Transom: 'window', Stars: 'cool', Sky: 'cool', Sun: 'cool', Crescent: 'cool', Honey: 'cool'}
  };
  await loadGlb(files);
  for (let i = 0; i < 4; i++) {
    const name = 'hall-b-track-' + i;
    if (M[name]) continue;
    const hall = M['hall-' + i], src = hall.solid[0];
    const track = hall.joints.findIndex(j => j.name === 'Track');
    // Share the vertex buffers and the game's solid material. Only the indices differ.
    const fixed = [], moving = [];
    for (const index of src.index.array) {
      (src.attributes._kj.getY(index) === track ? moving : fixed).push(index);
    }
    const turn = new T.BufferGeometry();
    for (const key of ['position','normal','color','_kj']) turn.setAttribute(key, src.attributes[key]);
    turn.setIndex(moving);
    src.setIndex(fixed);
    M[name] = {name, solid: [turn], leaf: [], glass: [], joints: []};
  }
}
export function create({light}) {
  const tracks = moons.map((_, i) => still('hall-b-track-' + i));
  return {
    dressed(slot, stage) {
      const track = tracks[stage];
      track.position.z = -1.32;
      slot.model.add(track);
      slot.track = track;
      slot.moon = moons[stage];
      slot.moonX = stage === 2 ? 3.445 : 0;
    },
    turn(slot, time) {
      const h = slot.m.scale.y, a = slot.m.position;
      slot.track.rotation.y = -1.10 + .11 * Math.sin(time * .35);
      light(a.x, 1.67*h, a.z+1.44, 2.85, 3.14*h);
      light(a.x + slot.moonX, slot.moon*h, a.z-.69, 1.88, 1.88*h);
    }
  };
}
