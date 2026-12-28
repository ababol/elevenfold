// Which file each thing of this floor comes from. aurora/*.glb: Astra's Aurora Works, cut into parts by tools/build/prep.mjs. To swap a model in, change its line here or replace the file.
const METAL = Object.fromEntries(['rolled copper', 'satin brass', 'gilt', 'oxide', 'bronzed recess', 'tooth face', 'gunmetal', 'bluing', 'honed', 'patina', 'malachite', 'winding', 'cast brass', 'porcelain', 'armour bronze', 'filed teeth', 'socket'].map(n => [n, 'alloy']));
const K = {...METAL, 'scuffed*': 'deck', lacquer: 'warn', 'glow | window': 'window', 'glow | lamp': 'lamp', 'glow | light': 'lamp', 'ivory wall': 'plaster', 'glow*': 'ember', bark: 'bark', heartwood: 'wood', 'Lapis and malachite': 'enamel', 'Brushed brass': 'brass', lapis: 'enamel', windows: 'window', 'honey panes': 'window', 'polished edge': 'brass', 'old bronze': 'brass', 'midnight verdigris': 'enamel', electrum: 'brass', 'moon edge': 'brass'};
import * as T from 'three';
const A = (name, o = {}) => ({url: `aurora/${name}.glb`, kinds: K, joints: false, ...o}), two = (name, o) => ({[name]: A(name, o), [name + '.1']: A(name + '.1', o)}), G = (url, o = {}) => ({url, kinds: K, joints: false, ...o});
const V = {...METAL, 'glow | resin': 'resin', 'glow*': 'ember', lacquer: 'warn', '*': 'plain'}, MOVES = {joints: true, kinds: V}; // the drawn look of monsters: every colour as Astra gave it, with a shine on the metals
const INKY = {joints: true, kinds: {'black tide': 'tide', 'tide carmine': 'tide'}};
const B = (n, o = {}) => ({url: `town/${n}.glb`, kinds: K, joints: false, ...o}), HOUSE = B('house'), SHOP = B('workshop'); // the brass town
const SWIRL = new T.Vector3(-0.7956, 0, 0.6058).normalize();
export const FILES = {
  land: {...two('rim'), ...two('magnet'), ...two('cutter', {joints: true}), ...two('cog'), ...two('lift'), ...two('wheel'), ...two('pier'), ...two('stack'), ...two('breach', {joints: true, size: 1.5}), ...two('snag', {joints: true}), spindle: A('spindle'), 'ledge-a': B('ledge-a'), 'ledge-b': B('ledge-b'), 'ledge-c': B('ledge-c')},
  town: size => ({'home-a-0': {...HOUSE, size: 0.68}, 'home-b-0': {...HOUSE, size: 0.76}, 'mender-3': {...HOUSE, size: 0.9}, 'builder-hut-0': {...SHOP, size: 0.78}, 'bowmaker-0': {...SHOP, size: 0.84}, 'armourer-1': {...SHOP, size: 0.84}, 'workshop-2': {...SHOP, size: 0.88}, 'lamp-0': B('lamp', {size: 0.8}),
    ...Object.fromEntries([0, 1, 2, 3].flatMap(i => [[`hall-${i}`, B(`hall-${i + 1}`, {joints: true})], [`wall-${i}`, B(`wall-${i + 1}`)], [`wall-${i}.1`, B(`wall-${i + 1}.1`)], [`archer-tower-${i}`, B(`tower-${i + 1}`, {size})]]))}),
  portal: (f, now) => f.J.swirl.quaternion.setFromAxisAngle(SWIRL, now * 1.9), // the whirl turns about the line it looks along
  things: {portal: {url: 'town/portal.glb', kinds: K}, 'way-out': B('way-out', {joints: true, size: 1.15})},
  // The monsters, all by Astra. The four small ones have the joints of level 12's (aurora/models.json).
  foes: {lodestone: A('lodestone', {...MOVES, exact: true}), 'tide-coat': A('tide-coat', INKY), 'tide-spikes': A('tide-spikes', INKY), 'canal-bed': A('canal-bed', {joints: true, kinds: {...K, 'black tide': 'tide'}}), 'iron-bloom': A('iron-bloom', {joints: true, kinds: {...V, 'glow | resin': 'ember'}}), // the second and third part of the boss (view/tide.js)
    hand: A('hand', MOVES), 'hand.1': A('hand.1', MOVES), arm: A('arm', MOVES), 'arm.1': A('arm.1', MOVES), 'foe-saw': A('saw', MOVES), 'foe-saw.1': A('saw.1', MOVES),
...Object.fromEntries(['cog', 'rat', 'bat', 'anvil'].map(n => ['foe-' + n, A('foe-' + n, {...MOVES, size: {cog: 1.25, rat: 1.18, bat: 1.1}[n] || 1, tint: {'rolled copper': '#6a321c', gunmetal: '#23262e'}})]))},
};
// name.1 is the coarser version of name: one model with two levels.
export const pair = M => { for (const n of Object.keys(M)) if (/\.1$/.test(n) && M[n.slice(0, -2)]) M[n.slice(0, -2)].solid[1] ??= M[n].solid[0]; };
