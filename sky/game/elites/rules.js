// The big attacks of the four new elites for the Sleeping Hills, written like core/rules/elite-attacks.js (read its head: t, z, y, s.at, warn, danger, move, over, dives). The one Arnaud picks becomes ATTACKS.sky.
// A player runs 7.5 m/s, a roll goes 2.9 m and is safe for .22 s, a jump lasts .85 s and is 4 m high, with a second jump in the air. She is 1.75 m high.
const {PI, min, max, abs, sin} = Math, k01 = v => min(1, max(0, v)), soft = v => { v = k01(v); return v * v * (3 - 2 * v); }, is = (t, a, b) => t >= a && t < b;
const none = () => [], rule = o => ({warn: none, danger: none, push: () => 0, slow: () => 1, move: () => ({z: 0, y: 0}), lock: [.7], reach: [2.5, 12], hearts: 1, ...o});
export const ATTACKS = {
  // A, the Eagle of Zeus: it rises out of the picture, its shadow follows you, it dives on the last place of the shadow, then a bolt strikes on either side. Roll off the mark, but not far.
  'sky-a': rule({name: 'The dive', over: true, dives: true, time: 4, until: 3.7, lock: [2.1], reach: [2.5, 11], up: .8, gone: 1.35, down: 2.35, hit: 2.6, bolt: 3.05, side: 4.6,
    move(t, s) { return t < this.gone ? {z: 0, y: 15 * soft((t - this.up) / (this.gone - this.up)) ** 1.4} : t < this.down ? {z: s.at[0], y: 15} : {z: s.at[0], y: 15 * (1 - k01((t - this.down) / (this.hit - this.down)) ** 1.5)}; },
    warn(t, s) { return is(t, 1.35, this.hit) ? [{z: s.at[0], r: 1.6}] : is(t, this.hit, this.bolt) ? [-1, 1].map(w => ({z: s.at[0] + w * this.side, r: 1})) : []; },
    danger(t, s) { return is(t, this.hit, this.hit + .16) ? [{z: s.at[0], r: 1.5, y0: 0, y1: 2.6, n: 0}] : is(t, this.bolt, this.bolt + .16) ? [-1, 1].map(w => ({z: s.at[0] + w * this.side, r: .9, y0: 0, y1: 6, n: 1})) : []; }}),
  // B, Brontes the Cyclops: three blows on his anvil, each sends a bolt along the road: low, high, low. Jump, stay on the ground, jump.
  'sky-b': rule({name: 'The anvil', time: 3.9, until: 4.3, reach: [2.5, 12], blows: [1, 1.9, 2.8], high: [0, 1, 0], speed: 10, from: 1.4, far: 14,
    bolt(t, i) { const z = this.from + this.speed * (t - this.blows[i]); return t >= this.blows[i] && z < this.far ? z : null; }, // where bolt i is
    warn(t) { return is(t, .4, 1) ? [{z: 7.4, r: 6}] : []; },
    danger(t) { return [0, 1, 2].map(i => ({i, z: this.bolt(t, i)})).filter(o => o.z !== null).map(({i, z}) => ({z, r: .7, y0: this.high[i] ? 2.1 : 0, y1: this.high[i] ? 5.5 : 1, n: i})); }}),
  // C, the White Bull: it stamps, turns into lightning and strikes where you stand, three times. At the last place it is a bull again. Keep moving.
  'sky-c': rule({name: 'The bull is lightning', over: true, dives: true, time: 4, until: 3.7, lock: [1, 1.75, 2.5], reach: [-9, 11], hits: [1.45, 2.2, 2.95],
    move(t, s) { const i = this.hits.findLastIndex(h => t >= h); return {z: i < 0 ? 0 : s.at[i], y: 0}; }, // between two strikes it is not a bull but light
    light(t) { return is(t, 1.05, 2.95); }, // true: nothing of the bull is seen but its lightning
    warn(t, s) { return this.hits.flatMap((h, i) => is(t, this.lock[i] - .25, h) ? [{z: s.at[i], r: 1.4}] : []); },
    danger(t, s) { return this.hits.flatMap((h, i) => is(t, h, h + .16) ? [{z: s.at[i], r: 1.3, y0: 0, y1: i === 2 ? 2.6 : 7, n: i}] : []); }}),
  // D, Briareos of the hundred hands: he thrusts his arms into the cloud; two giant hands rise left and right of you, slide together and clap. Then once more. Jump when they come.
  'sky-d': rule({name: 'A hundred hands', over: true, time: 4.3, until: 4.2, lock: [1.2, 2.75], reach: [3.6, 12], wide: 4, rise: [1.2, 2.75], close: [1.75, 3.3], clap: [2.05, 3.6],
    gap(t, i) { return this.wide * (1 - k01((t - this.close[i]) / (this.clap[i] - this.close[i])) ** 2); }, // from the middle to each palm
    warn(t, s) { return [0, 1].flatMap(i => is(t, this.rise[i] - .35, this.clap[i]) ? [{z: s.at[i], r: this.wide}] : []); },
    danger(t, s) { return [0, 1].flatMap(i => is(t, this.close[i], this.clap[i] + .12) ? [-1, 1].map(w => ({z: s.at[i] + w * this.gap(t, i), r: .5, y0: 0, y1: 1.9, n: i})) : []); }}),
};
