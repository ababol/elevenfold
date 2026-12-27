import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {Look} from '../view/ink.js';
const NAMES = ['banjo','drum','lamp'];
export async function props(T) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), looks = [], list = await Promise.all(NAMES.map(n => loader.loadAsync(new URL(`./props/${n}.glb`, import.meta.url).href)));
  const make = ({scene, parser}) => {
    scene.traverse(o => { if (!o.isMesh) return; const m = o.material, line = m.name === 'line'; Object.assign(m, {side: T.DoubleSide, shadowSide: T.BackSide, envMapIntensity: .8}); o.castShadow = !line; o.receiveShadow = true; o.frustumCulled = false; o.userData.ink = line ? {hull: false, tone: .3} : {tone: 1, back: .002}; });
    const own = {line: .36, tone: .44, rim: .9, soft: .19, fill: .14, near: .35, colour: '#32212b', ...parser.json.extras?.look}, look = new Look(scene, {level: own}); look.U.uInk.value.set(own.colour); for (const [ink] of look.hulls) { ink.material.color.set(own.colour); ink.layers.set(1); } looks.push(look); return scene;
  };
  const [banjo,drum] = list.slice(0,2).map(make);
  return {banjo,drum,lamp:list[2].scene,
    lit(camera, renderer, at, light) { for (const l of looks) l.update(camera, renderer, .4, at, light); },
    dispose() { for (const g of list) g.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); o.skeleton?.dispose(); } }); }};
}
