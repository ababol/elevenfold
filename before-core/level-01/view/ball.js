// The children's leather ball: ball(url) -> {root (its middle), roll (turn this), lit()}. Radius 0.10 m.
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {Look} from './ink.js';
export async function ball(url) {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url), extra = g.parser.json.extras || {}, own = {line: .36, tone: .44, rim: .9, soft: .19, fill: .14, near: .35, flat: 0, colour: '#32212b', ...extra.look}, root = new T.Group(), roll = new T.Group(); root.add(roll); roll.add(g.scene);
  g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material.side = T.DoubleSide; o.material.shadowSide = T.BackSide; o.material.envMapIntensity = .8; o.userData.ink = {tone: 1, back: .002}; } });
  const look = new Look(root, {level: own}); look.U.uInk.value.set(own.colour); for (const [ink] of look.hulls) { ink.material.color.set(own.colour); ink.layers.set(1); }
  return {root, roll, rest() {}, lit(cam, renderer, at, now) { look.update(cam, renderer, .2, at, now); }};
}
