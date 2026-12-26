// The things Sella holds by the river and the fire, made by Astra: ./props/NAME.glb (metres; grip at 0, tip along +y), with the same thin line and light as the people.
//   const p = await props(T);  p.rod, p.float, p.fish (hangs by its mouth), p.stick, p.banjo, p.meal (the same fish lying along the stick, +y): put them in the scene;  p.cook(0..1): how brown the meal is;  p.eaten(0, 1 or 2): whole, half, bones;  p.lit(camera, renderer, at, light): before each picture
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {Look} from '../view/ink.js';
const NAMES = ['rod', 'float', 'fish', 'stick', 'banjo', 'fish-raw', 'fish-bitten', 'fish-bones', 'fish-cooked'];
export async function props(T) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), looks = [], list = await Promise.all(NAMES.map(n => loader.loadAsync(new URL(`./props/${n}.glb`, import.meta.url).href)));
  const make = ({scene, parser}) => {
    scene.traverse(o => { if (!o.isMesh) return; const m = o.material, line = m.name === 'line'; Object.assign(m, {side: T.DoubleSide, shadowSide: T.BackSide, envMapIntensity: .8}); o.castShadow = !line; o.receiveShadow = true; o.frustumCulled = false; o.userData.ink = line ? {hull: false, tone: .3} : {tone: 1, back: .002}; });
    const own = {line: .36, tone: .44, rim: .9, soft: .19, fill: .14, near: .35, colour: '#32212b', ...parser.json.extras?.look}, look = new Look(scene, {level: own}); look.U.uInk.value.set(own.colour); for (const [ink] of look.hulls) { ink.material.color.set(own.colour); ink.layers.set(1); } looks.push(look); return scene;
  };
  const [rod, float, fish, stick, banjo, ...meals] = list.slice(0, 8).map(make), colours = g => { const l = []; g.traverse(o => { if (o.isMesh && !o.userData.noInk) l.push(o.geometry.attributes.color); }); return l; }, brown = colours(list[8].scene), skin = colours(meals[0]).map((now, i) => ({now, raw: now.array.slice(), brown: brown[i].array})); let done = 0;
  const upright = (o, y, up = 1) => { const g = new T.Group(); o.rotation.z = up * Math.PI / 2; o.position.y = y; g.add(o); return g; }, meal = new T.Group(); for (const o of meals) meal.add(upright(o, 0, -1)); // on the stick its mouth is towards her hand
  return {rod, float, fish: upright(fish, -.1), stick, banjo, meal,
    cook(k) { if (k === done || Math.abs(k - done) < .015 && k > 0 && k < 1) return; done = k; for (const {now, raw, brown} of skin) { for (let i = 0; i < raw.length; i++) now.array[i] = raw[i] + (brown[i] - raw[i]) * k; now.needsUpdate = true; } }, eaten(n) { meals.forEach((o, i) => { o.visible = i === n; }); },
    lit(camera, renderer, at, light) { for (const l of looks) l.update(camera, renderer, .4, at, light); },
    dispose() { for (const g of list) g.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); o.skeleton?.dispose(); } }); }};
}
