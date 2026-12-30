// The big attack of each elite: one plain rule per level, only functions of time. Written with Astra's films and effects (thread "Design elite monster for each level"), so what one sees is what hurts. rules/redmoon.js plays them.
//   t = seconds since the attack began. z = metres on the road from the place where it began, + = the side the elite faces (towards its prey). y = metres above the road.
//   s.at = [z, ...]  where the prey stands at each moment of `lock` (until that moment: where it stands now), kept inside `reach`. s.body: how far its own body can go there, because a wall that stands holds it back
//   warn(t, s)   [{z, r}]            red marks on the road: here it will hurt soon (r = half the width)
//   danger(t, s) [{z, r, y0, y1, n}] what hurts at this moment; each number n can hurt the same player only once per attack; a roll goes through it
//   push(t, s, z)  metres a second added to a player who stands at z (minus = towards the elite)
//   slow(t, s, z)  1 = normal; .4 = everything there (players, soldiers, arrows) moves at .4 of its speed
//   move(t, s)   {z, y}              the elite's own way; y below 0 = under the road, nothing can hit it there
//   also: {...}                    a second big attack, a rule of its own, for when its prey stands close around it: `around` = that many metres to both sides. `clip` = its movement in view/elite-moves.js, `sound` = its two sounds, `sound`-wind and `sound`-hit
//   dives: true                      it goes under the road itself and comes out at s.body
// A wall stops none of them, only the elite itself (Arnaud, 2026-12-28).
// Fixed for all: the attack begins at t = 0, `time` = the elite's movement `special` is over, `until` = the last effect is gone. Afterwards it is dazed (open).
// A player runs 7.5 m/s, a roll goes 2.9 m and is safe for .22 s, a jump lasts .85 s and is 4 m high, with a second jump in the air.
const ATTACKS = (() => {
const {PI, min, max, abs, floor} = Math, sin = v => Math.sin(v), /* asked for each time: two players use their own (coop/two.js) */ k01 = v => min(1, max(0, v)), soft = v => { v = k01(v); return v * v * (3 - 2 * v); }, is = (t, a, b) => t >= a && t < b;
const none = () => [], calm = () => 0, same = () => 1, stay = () => ({z: 0, y: 0});
const rule = o => ({warn: none, danger: none, push: calm, slow: same, move: stay, lock: [.7], reach: [2.5, 12], hearts: 1, ...o});
return {
  // 1 Orchid Mantis: she stabs both sickles into the road; a wild garden runs under it and bursts out in three places. Stand between them.
  '01': rule({name: 'The mad garden', time: 2.3, until: 4.2, stab: .85, gap: 2.8, reach: [4, 11],
    land: i => 1.55 + i * .2, bite: i => 2.15 + i * .2, spot: (s, i) => s.at[0] + (i - 1) * 2.8, // land: the plant breaks out of the road. bite: it snaps shut
    warn(t, s) { return [0, 1, 2].filter(i => is(t, .85, this.bite(i))).map(i => ({z: this.spot(s, i), r: .9})); },
    danger(t, s) { return [0, 1, 2].filter(i => is(t, this.bite(i), this.bite(i) + .18)).map(i => ({z: this.spot(s, i), r: .9, y0: 0, y1: 2.6, n: i})); }}),
  // 2 Moon Reaper: the scythe flies low along the road, turns and comes back to his hand. Jump twice.
  '02': rule({name: 'Harvest', time: 3.5, until: 3.05, reach: [2.5, 10], go: 1, back: 3, far: 11,
    blade(t) { return 1 + (this.far - 1) * sin(PI * k01((t - 1) / 2)); },
    warn(t) { return is(t, .45, 1) ? [{z: 6.2, r: 5.4}] : []; },
    danger(t) { return is(t, 1, 3) ? [{z: this.blade(t), r: .85, y0: 0, y1: 1.05, n: t < 2 ? 0 : 1}] : []; }}),
  // 3 Bellows Bear: breathes in for almost two seconds and drags you to his jaws (leaves fly to him), then blows a storm of embers. Run away from him at once, roll behind him or jump twice over the flame. (Arnaud, 2026-12-30: "when it aspire me should last longer/aspire me more": it was 0.65 s at 1.6 m/s)
  '03': rule({name: 'Ember storm', full: 2.6, time: 3.75, until: 3.85, reach: [1, 7], near: 1.1, far: 6.3, mouth: 1.9, // mouth: his breath drags you that close, right into the flame, never past it to the safe place behind him
    warn(t) { return is(t, .4, 2.25) ? [{z: 3.7, r: 2.6}] : []; },
    danger(t) { if (!is(t, 2.25, 2.93)) return []; const a = 1.1 + 5.2 * k01((t - 2.75) / .2), b = 1.6 + 4.7 * k01((t - 2.25) / .22); return b - a > .1 ? [{z: (a + b) / 2, r: (b - a) / 2, y0: 0, y1: 2.7, n: 0}] : []; }, // the zone grows and burns out with the flame
    push(t, s, z) { return z > 11 ? 0 : is(t, .3, 2.1) ? z < this.mouth ? 0 : -5 * soft((t - .3) / .35) : z > .6 && is(t, 2.2, 3.1) ? 6 * (1 - .5 * k01((z - 6) / 5)) : 0; }}), // you run 7.5
  // 4 Sawhorn: the saw blades of his antlers spin up, he runs and cuts; at the end they bite into the road and he is stuck. Jump over him.
  '04': rule({name: 'Saw run', time: 3.3, until: 3.3, reach: [3, 12], run: 9.6, stuck: 2.2,
    way(t) { return this.run * k01((t - 1) / .64) + 1.9 * (1 - (1 - k01((t - 1.64) / .56)) ** 2); }, move(t) { return {z: this.way(t), y: 0}; },
    warn(t) { return is(t, .45, 1.05) ? [{z: 6.4, r: 5.4}] : []; },
    danger(t) { return is(t, 1, 2) ? [{z: this.way(t) + 1.3, r: 1.1, y0: 0, y1: 1.9, n: 0}] : []; }}),
  // 5 Pearl Admiral: a broadside of three big pearls that bounce down the road. They all touch it at the same places: stand between the marks.
  '05': rule({name: 'Broadside', time: 2.4, until: 3.9, reach: [3, 13], hop: 3.5, beat: .56, high: 2.5, hops: 4,
    ball(i, t) { const u = (t - 1 - i * .26) / this.beat, k = floor(u), f = u - k; return u < 0 || u >= this.hops ? null : {z: .9 + u * this.hop, y: k ? 4 * f * (1 - f) * this.high * .93 ** k : 1.9 * (1 - f) + 4 * f * (1 - f) * 1.5}; },
    warn(t) { return is(t, .55, 3.4) ? [1, 2, 3].map(k => ({z: .9 + k * this.hop, r: .75})) : []; },
    danger(t) { return [0, 1, 2].flatMap(i => { const b = this.ball(i, t); return b ? [{z: b.z, r: .5, y0: b.y, y1: b.y + 1, n: i}] : []; }); }}),
  // 6 Crescent Tengu: he throws his fan. It spins over the player's head, turns behind them and comes back low. Stay down first, then jump.
  '06': rule({name: 'The moon fan', time: 3.5, until: 3.1, reach: [2.5, 10], go: 1, turn: 1.75, dive: 2.2, back: 3, far: 11, // go: it leaves his hand. turn: it hangs in the air behind the player. dive: it is down and comes back. back: he catches it
    fan(t) { const e = u => u * u * (3 - 2 * u), out = k01((t - 1) / .75), home = k01((t - 2.2) / .8); return {z: 1.1 + (this.far - 1.1) * (t < 2 ? 1 - (1 - out) ** 1.6 : 1 - home ** 1.25), y: t < 1.75 ? 1.7 + 1.15 * e(k01((t - 1) / .22)) : t < 2.2 ? 2.85 - 2.3 * e(k01((t - 1.8) / .4)) : .55 + 1.15 * e(k01((t - 2.86) / .14))}; }, // middle of the fan
    warn(t) { return is(t, 1.55, 2.25) ? [{z: 6.4, r: 5.4}] : []; },
    danger(t) { const f = this.fan(t); return is(t, 1.12, 1.75) ? [{z: f.z, r: .9, y0: f.y - .35, y1: f.y + .35, n: 0}] : is(t, 2.12, 2.92) ? [{z: f.z, r: .9, y0: 0, y1: 1.05, n: 1}] : []; }}),
  // 7 Moonsting: its tail stabs into a portal; the sting comes down out of the twin portal above the prey. Twice.
  '07': rule({name: 'Twin sting', time: 3, until: 3, lock: [.75, 1.85], reach: [2.5, 12], hit: [1.25, 2.35], high: 3.7,
    warn(t, s) { return [0, 1].filter(i => is(t, this.hit[i] - .65, this.hit[i])).map(i => ({z: s.at[i], r: 1})); },
    danger(t, s) { return [0, 1].filter(i => is(t, this.hit[i], this.hit[i] + .22)).map(i => ({z: s.at[i], r: 1, y0: 0, y1: 3.4, n: i})); },
    // Whoever crowds round it gets the other one (Arnaud, 2026-12-30: "scorpio should have zone attack"): its tail stabs the road, and stings burst out of it all around, in front of it and behind. Run out of the red zone, jump over it or roll through it.
    also: rule({name: 'Ring of stings', clip: 'zone', sound: 'elite-zone', around: 4.6, time: 2.7, until: 2.7, reach: [0, 4.6], hit: 1.4,
      warn(t) { return is(t, .4, this.hit) ? [{z: 0, r: this.around}] : []; },
      danger(t) { return is(t, this.hit, this.hit + .16) ? [{z: 0, r: this.around, y0: 0, y1: 2, n: 0}] : []; }})}),
  // 8 Crescent Hammerhead: dives into the road; only the fin runs towards the prey, then it bursts out from below, jaws first. Leave the red mark.
  '08': rule({name: 'Fin in the road', dives: true, time: 3.3, until: 3.3, lock: [1.35], reach: [3, 12], up: 1.95,
    move(t, s) { const z = (s.body ?? s.at[0]) * soft((t - .85) / 1.05), y = t < 1.85 ? -2.7 * soft((t - .6) / .4) : -2.7 + 4.1 * soft((t - 1.85) / .3) - 1.4 * soft((t - 2.2) / .35); return {z, y}; },
    warn(t, s) { return is(t, 1.35, 1.95) ? this.jaws(s).map(z => ({z, r: 1.4})) : []; },
    danger(t, s) { return is(t, 1.95, 2.3) ? this.jaws(s).map((z, n) => ({z, r: 1.4, y0: 0, y1: 3.6, n})) : []; },
    jaws: s => s.body < s.at[0] - .5 ? [s.at[0], s.body] : [s.at[0]]}), // a wall holds its body back: then the jaws of water go on without it and bite behind the wall too
  // 9 Magnet Ape: his fists pull everything towards him for two and a half seconds (slower than you run, 7.5), then clap together. Run away from him, roll through or jump twice. (Arnaud, 2026-12-30: "same this elite should suck more longer": it was 1.3 s at 4.4 m/s)
  '09': rule({name: 'Magnet', time: 4.1, until: 3.8, reach: [2.2, 10], hit: 3.15, grip: 2.1, // grip: he holds you right before his fists, where everybody sees you
    warn(t) { return is(t, .9, 3.15) ? [{z: 1.75, r: 1.45}] : []; },
    danger(t) { return is(t, 3.15, 3.32) ? [{z: 1.75, r: 1.45, y0: 0, y1: 2.4, n: 0}] : []; },
    push(t, s, z) { return is(t, .55, 3.05) && (z > this.grip || z < -.8) && abs(z) < 10 ? -Math.sign(z) * 5.8 * soft((t - .55) / .3) : 0; }}),
  // 10 Bookend Lion: silk ribbons shoot from his mane and a giant silk book opens under the prey; the silk holds your feet; then the book snaps shut.
  '10': rule({name: 'Silk book', time: 2.8, until: 2.9, lock: [.85], reach: [3, 11], open: 1.1, shut: 2.05,
    warn(t, s) { return is(t, .85, 2.05) ? [{z: s.at[0], r: 1.35}] : []; },
    danger(t, s) { return is(t, 2.05, 2.25) ? [{z: s.at[0], r: 1.35, y0: 0, y1: 2.6, n: 0}] : []; },
    slow(t, s, z) { return is(t, 1.1, 2.05) && abs(z - s.at[0]) < 2 ? .5 : 1; }}),
  // 11 Huntmaster: blows the red moon horn; three ghost hounds of moonlight jump out of its sound and run down the road. Jump over each.
  '11': rule({name: 'The wild hunt', time: 3.4, until: 4.2, reach: [3, 13], go: [1, 1.85, 2.7], speed: 10.5, last: 1.4,
    hound(i, t) { const u = t - this.go[i]; return u < 0 || u > this.last ? null : 1.6 + this.speed * u; },
    warn(t) { return this.go.filter(g => is(t, g - .45, g)).map(() => ({z: 3.6, r: 2})); },
    danger(t) { return [0, 1, 2].flatMap(i => { const z = this.hound(i, t); return z == null || t - this.go[i] < .08 ? [] : [{z, r: .9, y0: 0, y1: 1.45, n: i}]; }); }}),
  // 12 Eclipse Warden: strikes the road; a great clock of moonlight opens round the prey, inside it time almost stands still; when its hand reaches twelve, it strikes. Get out in time.
  '12': rule({name: 'Twelve strikes', time: 3.4, until: 3.4, lock: [.85], reach: [3, 11], open: 1, strikes: 2.7, wide: 3.2,
    hand(t) { return k01((t - 1) / 1.7); }, // 0 to 1 = once round the dial, up to twelve
    warn(t, s) { return is(t, .85, 2.7) ? [{z: s.at[0], r: 3.2}] : []; },
    danger(t, s) { return is(t, 2.7, 2.9) ? [{z: s.at[0], r: 3.1, y0: 0, y1: 3, n: 0}] : []; },
    slow(t, s, z) { return is(t, 1.05, 2.7) && abs(z - s.at[0]) < 3.2 ? .4 : 1; }}),
  // The Sleeping Hills (levels/sky), Brontes the Cyclops: he plants his anvil and strikes it three times. Each blow sends a bolt along the road: low, high, low. Jump, stay down, jump.
  'sky': rule({name: 'The anvil', time: 3.9, until: 4.3, reach: [2.5, 12], blows: [1, 1.9, 2.8], high: [0, 1, 0], speed: 10, from: 1.4, far: 14,
    bolt(t, i) { const z = this.from + this.speed * (t - this.blows[i]); return t >= this.blows[i] && z < this.far ? z : null; }, // where bolt i is
    warn(t) { return is(t, .4, 1) ? [{z: 7.4, r: 6}] : []; },
    danger(t) { return [0, 1, 2].map(i => ({i, z: this.bolt(t, i)})).filter(o => o.z !== null).map(({i, z}) => ({z, r: .7, y0: this.high[i] ? 2.1 : 0, y1: this.high[i] ? 5.5 : 1, n: i})); }}),
};
})();
