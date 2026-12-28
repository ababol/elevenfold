// The ship is moored. Only the gas bags move, all on the same breeze.
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {convert} from './glb.js';
import {M, still} from './models.js';

const envelope = i => 'hall-d-air-' + i;
export async function load() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const options = {joints:false, kinds:{brass:'shell', Window:'window', Lamp:'lamp'}};
  await Promise.all([0,1,2,3].map(async i => {
    const {scene} = await loader.loadAsync('hills/hall-d-' + i + '.glb');
    const name = 'hall-' + i, air = envelope(i);
    M[name] = convert(name, scene.getObjectByName('Hull'), options);
    M[air] = convert(air, scene.getObjectByName('Air'), options);
  }));
}

export function create({light}) {
  const balloons = [0,1,2,3].map(i => still(envelope(i)));
  const centres = [-.34,-.6,-1.03,-1.72], heights = [4.675,5.61,5.91,7.56];
  let air, centre, height;
  return {
    dressed(slot, stage) {
      air = balloons[stage];
      centre = centres[stage];
      height = heights[stage];
      slot.model.add(air);
    },
    turn(slot, time) {
      const h = slot.m.scale.y, p = slot.m.position;
      air.position.x = .032 * Math.sin(time * .62);
      air.position.y = .041 * Math.sin(time * .81);
      light(p.x - .32, h * 1.32, p.z + .98, 3.7, 4.1 * h);
      light(p.x + centre + air.position.x, (height + air.position.y) * h, p.z + .5, 2.45, 2.45 * h);
    }
  };
}

