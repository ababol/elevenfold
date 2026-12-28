// The Twelve (story approved by Arnaud, 2026-12-27: "i actually love the story yes implem it"). Twelve musicians carried a small flame, the gift to make things, to give it to everyone. The Keepers of the castle were afraid of that and locked them up, one on each level. n: the number of the level they were made for, which is also the place of their seat, their picture and their part of the song (mateOf() in data.js).
// Once a level's boss has fallen, its musician sits on the way to the gate in a cage of light. Sella comes near, the cage opens, their lamp is lit and they play: alone first, then with everybody who is free already (music/freed-NN.mp3). From then on the menu plays its song with them (music/band-NN.mp3, NN: how many are free, menu.js).
// The song and all its parts: the same notes as music/menu.mp3, 128 s, 90 beats a minute. How it was made: README.md, "The band".
// mate: the musician of this level while they are in the world: {x, age: seconds since the boss fell, free: seconds since they are free, null while they are locked up, said: seconds the last one has been speaking; and once they walk along: walk: 0 playing to 1 running, way: metres run, y: how high they are on stairs, z: metres behind the road, waits: seconds the way out has waited for them}. The view shows them (view/band.js).
// The way out stays shut until they are free (Arnaud, 2026-12-28: "prevent to take portal until i deliver musician"), and whoever takes it is joined by them ("join me at the portal once i took it (each level)"): as soon as she holds E in the gate they come running, and only then the light takes both. Level 1 has its own way for that, onto the zeppelin (LEVEL.guest).
// LEVEL.mateAt(): where they wait, for a level whose way to the gate is no ordinary road. LEVEL.traitor: what the last one says, who let the Keepers in. There is no cage round them, and coming near is not enough: only who stops and gives them a flame (E) takes them along. Whoever walks past goes up without them.
const BAND = ['guitar', 'accordion', 'flute', 'hand drums', 'handpan', 'koto', 'trumpet', 'double bass', 'celesta', 'cello', 'French horn', 'voice'].map((plays, i) => ({n: i + 1, plays}));
const MATE = {near: 58, waits: 2.2, before: 84, solo: 21.3, clear: 3.6, back: -1.35}; // near: how close she has to come. waits: seconds after the boss fell before the cage can open. before: how far before the gate they sit. solo: how long music/freed-NN.mp3 is. clear: seconds the army leaves them the road before it walks on. back: metres behind the middle of the road (view/band.js)
const JOIN = {pace: 90, most: 150, takes: 2.4, beside: 25, back: -0.55, late: 5}; // px a second, more on a long way so that it takes no more than about `takes` seconds; px left of her where they stop; metres behind the road there; after `late` seconds she goes without waiting any longer
const TWELVE_UP = TOWER.includes(LEVEL.number) ? TOWER.map(mateOf) : BAND.map(b => b.n); // in the order in which she meets them. A level that is not in the tower keeps the order of the numbers
let mate = null;
window.band = {
  key: `elevenfold-band-${String(mateOf()).padStart(2, '0')}`, here: false, // here: freed while this page is open, for a browser that keeps nothing
  get own() { try { return this.here || localStorage.getItem(this.key) === '1'; } catch { return this.here; } },
  keep() { this.here = true; try { localStorage.setItem(this.key, '1'); } catch {} },
  /** the musicians who are free, in the order of the tower. Who stands on the fifth floor has freed the first four: there is no other way here */
  joined() { return TWELVE_UP.slice(0, placeOf() - (this.own ? 0 : 1)); },
  /** where the next one waits, by their level. Nothing when all are free */
  next() { return TOWER.find(n => !this.joined().includes(mateOf(n))); },
  /** the same, and whoever was freed further up in an earlier game */
  everybody() { return BAND.map(b => b.n).filter(n => this.joined().includes(n) || (() => { try { return localStorage.getItem(`elevenfold-band-${String(n).padStart(2, '0')}`) === '1'; } catch { return false; } })()); },
  /** "The guitar plays", "The hand drums play" */
  says: (does, n = mateOf()) => `The ${BAND[n - 1].plays} ${does}${/drums$/.test(BAND[n - 1].plays) ? '' : 's'}`,
};
function resetBand() { mate = null; }
function freeMate() {
  if (!mate || mate.free !== null) return; mate.free = 0; const y = standAt(mate.x); burst(mate.x, y - 26, ['#ffe9b0', '#ffb65c', '#bfd4ff', '#fff'], 34, 150); window.feel?.('free');
} // main.js plays the music and remembers it
function stepBand(dt) {
  if (!gate) { mate = null; return; }
  mate ||= {x: LEVEL.mateAt?.() ?? gate.foot - MATE.before, age: 0, free: null}; mate.age += dt; if (mate.free !== null) { mate.free += dt; (LEVEL.guest || mateJoins)(dt); return; }
  if (LEVEL.traitor && mate.age > MATE.waits && heroes().some(q => Math.abs(q.x - mate.x) < 130)) mate.said = (mate.said || 0) + dt;
  if (!LEVEL.traitor && mate.age > MATE.waits && heroes().some(q => !q.down && Math.abs(q.x - mate.x) < MATE.near)) freeMate();
}
// How high they are on the way to the gate: up high steps in small leaps, as the soldiers do.
function mateHigh(goes) {
  const y = wayUp(mate.x), next = goes && (gate.steps || []).find(s => s.x > mate.x && s.x - mate.x < MARCH.hop && s.y < y - 1), k = next ? 1 - (next.x - mate.x) / MARCH.hop : 0; return y - (k ? (y - next.y) * k + 34 * k * (1 - k) : 0);
}
const mateRuns = (dt, on) => { mate.way ??= 0; mate.walk = clamp((mate.walk || 0) + (on ? dt : -dt) / 0.4, 0, 1); };
function mateJoins(dt) {
  const her = heroes().find(q => state === 'ending' ? q.leave >= TUNE.leave : q.leave > 0), far = her ? her.x - JOIN.beside - mate.x : 0, goes = Math.abs(far) > 2; mateRuns(dt, goes); if (!goes) { if (mate.from) mate.y = mateHigh(false); return; }
  mate.from ??= {x: mate.x, z: MATE.back}; const pace = clamp((her.x - mate.from.x) / JOIN.takes, JOIN.pace, JOIN.most), v = Math.min(Math.abs(far), pace * dt); mate.x += Math.sign(far) * v; mate.way += v * 0.05;
  mate.z = mate.from.z + (JOIN.back - mate.from.z) * clamp((mate.x - mate.from.x) / 60, 0, 1); mate.y = mateHigh(true);
}
// She has taken the way out: does the light still wait for them? (step() in game.js)
function mateComes(dt) {
  if (ending > 0 || LEVEL.guest || !mate || mate.free === null || (mate.waits || 0) > JOIN.late) return false; mate.waits = (mate.waits || 0) + dt; return heroes().some(q => q.leave >= TUNE.leave && Math.abs(q.x - JOIN.beside - mate.x) > 2) || mate.walk > 0;
}
const shut = () => !!gate && !LEVEL.traitor && (!mate || mate.free === null || !!LEVEL.guestComes?.()); // the way out takes nobody yet. LEVEL.guestComes(): the level still waits for them (level 1: Linnea on her way aboard)
const locked = () => !!mate && mate.free === null, bandHeard = () => !!LEVEL.traitor || !mate || mate.free > MATE.clear;
function bandSpots(add) { if (LEVEL.traitor && locked() && mate.age > MATE.waits) add(mate.x, 'Give them your flame', 0, freeMate, {reach: 40, first: 30, tell: 'Give them your flame'}); }
