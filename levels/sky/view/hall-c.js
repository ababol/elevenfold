// The same casting hangs in each new belfry.
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {M, still} from './models.js';
import {convert} from './glb.js';

const yoke = [5.59, 6.77, 7.96, 8.86];
const size = [1, 1.04, 1.10, 1.14];
const surface = {joints:false, kinds:{'dawn*':'window', 'spark*':'lamp', 'casting*':'lamp'}};
export async function load() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(yoke.map(async (y, i) => {
    const {scene} = await loader.loadAsync('hills/hall-c-' + i + '.glb');
    if (!i) {
      const bell = scene.getObjectByName('Cantor');
      scene.remove(bell);
      M['hall-c-bell'] = convert('hall-c-bell', bell, surface);
    }
    M['hall-' + i] = convert('hall-' + i, scene, surface);
  }));
}

export function create({light}) {
  const bell = still('hall-c-bell');
  return {
    dressed(slot, stage) {
      if (yoke[stage] === undefined) { bell.removeFromParent(); return; }
      bell.position.set(0, yoke[stage], -.1);
      bell.scale.setScalar(size[stage]);
      slot.model.add(bell);
    },
    turn(slot, time) {
      if (bell.parent !== slot.model) return;
      bell.rotation.z = .087 * Math.sin(time * 1.22);
      const h = slot.m.scale.y, p = slot.m.position;
      light(p.x, 1.64*h, p.z+1.33, 2.25, 2.48*h);
      light(p.x, (bell.position.y-1.13)*h, p.z+.86, 2.7, 2.6*h);
    }
  };
}
