// The band (story approved by Arnaud, 2026-12-29: "perfect lets do that"; the whole script: docs/how-it-works.md, "The band"). They shared their music with the world. A dragon wanted it for itself, and locked them up, one on each level. n: the number of the level they were made for, which is also the place of their seat, their picture and their part of the song (mateOf() in data.js).
// Once a level's boss has fallen, its musician sits on the way to the gate in a cage of light. Sella comes near, the cage opens, their lamp is lit and they play: alone first, then with everybody who is free already (music/freed-NN.mp3). From then on the menu plays its song with them (music/band-NN.mp3, NN: how many are free, menu.js).
// The song and all its parts: the same notes as music/menu.mp3, 128 s, 90 beats a minute. How it was made: docs/how-it-works.md, "The band".
// mate: the musician of this level while they are in the world: {x, age: seconds since the boss fell, free: seconds since they are free, null while they are locked up; and once they walk along: walk: 0 playing to 1 on their feet and running, sits: on the way down again, face: -1 when they set off to the left, way: metres run, set: way at the first step, y: how high they are on stairs, z: metres behind the road, light: how much of the gate's light is on them, 0 to 1, through: they are gone through it, waits: seconds the way out has waited for them}. The view shows them (view/band.js).
// The way out stays shut until they are free (Arnaud, 2026-12-28: "prevent to take portal until i deliver musician"), and whoever takes it is joined by them ("join me at the portal once i took it (each level)"): as soon as she holds E in the gate they come running, and run past her into the light; then it takes her too. Level 1 has its own way for that, onto the zeppelin (LEVEL.guest).
// LEVEL.mateAt(): where they wait, for a level whose way to the gate is no ordinary road. LEVEL.traitor: true on the last level: this one woke the dragon. There is no cage round them, and coming near is not enough: only who stops and forgives them (E) takes them along. LEVEL.tells(): they are still telling their story, and the way out waits for that. LEVEL.gives: the words beside E. LEVEL.rises: seconds they need to get up before they can walk (all three: levels/12/rules/nerys.js).
const BAND = ['guitar', 'accordion', 'flute', 'hand drums', 'handpan', 'koto', 'trumpet', 'double bass', 'celesta', 'cello', 'French horn', 'voice'].map((plays, i) => ({n: i + 1, plays}));
// What each of them says once they are free (approved by Arnaud, 2026-12-29; "okok for hints it should be natural, dont reuse the ghost please"): who listens can guess that one of them woke the dragon, and who. Never that she is the last boss, and never how many they are.
const TELLS = {
  1: 'The dragon took us one by one and locked us up.', 2: 'We only wanted to give the music away. It wanted to keep it.', 3: 'Nerys always sang us to sleep. Have you found her?', 4: 'The dragon had slept for years. Somebody woke it up.',
  5: 'Nobody here would wake a dragon. Would they?', 6: 'The song sounds empty without Nerys.', 7: 'I was on guard when the dragon woke up. Nobody came in from outside.', 8: 'So it was one of us. I don’t like saying it.',
  9: 'Everybody is here now. Everybody but Nerys.', // Aurora Works stands right below the last floor
  10: 'Don’t ask me who. I’d rather not know.', 11: 'My dog didn’t bark. He knew who it was.'};
const MATE = {near: 58, waits: 2.2, before: 84, solo: 21.3, clear: 3.6, back: -1.35}; // near: how close she has to come. waits: seconds after the boss fell before the cage can open. before: how far before the gate they sit. solo: how long music/freed-NN.mp3 is. clear: seconds the army leaves them the road before it walks on. back: metres behind the middle of the road (view/band.js)
const JOIN = {pace: 90, most: 150, takes: 2.4, beside: 25, back: -0.55, late: 5}; // px a second, more on a long way so that it takes no more than about `takes` seconds; px left of her where they wait while she makes up her mind; metres behind the road there; after `late` seconds she goes without waiting any longer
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
  /** who sits at the fire of the ground floor's title. Once the castle is won it is everybody who came along, until a new game begins: paradise has a way home that leads there (Arnaud, 2026-12-30: "a portal to go back to main screen (where all musicians are there)"), and it says so behind the address: #home-12, or #home-11 without the voice */
  atHome() { return LEVEL.number === TOWER[0] ? TWELVE_UP.slice(0, Math.max(this.home, this.joined().length)) : this.joined(); },
  /** the castle is won, with n of them: the last time counts, so whoever leaves the voice behind doesn't find her at the fire (Arnaud, 2026-12-28: only if forgiven). test: only for this visit */
  won(n, test = false) { this.home = n; this.visit = test; if (!test) try { localStorage.setItem('elevenfold-home', this.home); } catch {} },
  back: false, // through the portal of paradise or out of a new game begun further up, just now: the title begins without a key (menu.js)
  home: 0, // how many came home: written down when the castle is won. From another address it comes behind this one
  visit: false, // only for this visit (won(n, true))
  /** The game is finished (Arnaud, 2026-12-31). Until "New game" there is no "Continue" any more, but "Floors", and what is played there is neither saved nor counted (save.js, menu.js). Only where all floors stand side by side: a private page doesn't know of the others */
  get finished() { return !!NAMES.ground && this.home > 0 && !this.visit; },
  /** a new game: everybody is locked up again, and nobody sits at the fire (Arnaud, 2026-12-31: "menu title with my musicians reset too") */
  reset() { this.here = this.visit = false; this.home = 0; try { for (const b of BAND) localStorage.removeItem(`elevenfold-band-${String(b.n).padStart(2, '0')}`); localStorage.removeItem('elevenfold-home'); } catch {} },
  /** what the musician of this level says after their first notes */
  tells: TELLS[mateOf()] || '',
  /** "The guitar plays", "The hand drums play" */
  says: (does, n = mateOf()) => `The ${BAND[n - 1].plays} ${does}${/drums$/.test(BAND[n - 1].plays) ? '' : 's'}`,
};
try { window.band.home = [11, 12].find(n => localStorage.getItem('elevenfold-home') === String(n)) || 0; } catch {}
if (typeof location !== 'undefined') { if (location.hash === '#new') { window.band.back = true; try { history.replaceState(null, '', location.pathname + location.search); } catch {} } const m = /^#home-(1[12])(t?)$/.exec(location.hash); if (m) { window.band.back = true; window.band.won(+m[1], !!m[2]); try { history.replaceState(null, '', location.pathname + location.search); } catch {} } }
function resetBand() { mate = null; }
function freeMate() {
  if (!mate || mate.free !== null) return; mate.free = 0; const y = standAt(mate.x); burst(mate.x, y - 26, ['#ffe9b0', '#ffb65c', '#bfd4ff', '#fff'], 34, 150); window.feel?.('free');
} // main.js plays the music and remembers it
function stepBand(dt) {
  if (!gate) { mate = null; return; }
  mate ||= {x: LEVEL.mateAt?.() ?? gate.foot - MATE.before, age: 0, free: null}; mate.age += dt; if (mate.free !== null) { mate.free += dt; (LEVEL.guest || mateJoins)(dt); return; }
  if (!LEVEL.traitor && mate.age > MATE.waits && heroes().some(q => !q.down && Math.abs(q.x - mate.x) < MATE.near)) freeMate();
}
// How high they are on the way to the gate: up high steps in small leaps, as the soldiers do.
function mateHigh(goes) {
  const y = wayUp(mate.x), next = goes && (gate.steps || []).find(s => s.x > mate.x && s.x - mate.x < MARCH.hop && s.y < y - 1), k = next ? 1 - (next.x - mate.x) / MARCH.hop : 0; return y - (k ? (y - next.y) * k + 34 * k * (1 - k) : 0);
}
const mateRuns = (dt, on, takes = 0.4) => { mate.way ??= 0; const was = mate.walk || 0; mate.walk = clamp(was + (on ? dt : -dt) / takes, 0, 1); if (mate.walk === 1 && was < 1) mate.set = mate.way; }; // takes: seconds to get up. Nobody moves before they stand (walk 1), or they slide along in their seat. set: where in `way` their first step begins
function mateJoins(dt) {
  if (mate.free < (LEVEL.rises || 0)) return;
  const her = heroes().find(q => state === 'ending' ? q.leave >= TUNE.leave : q.leave > 0), leaves = state === 'ending', far = !her || mate.through ? 0 : (leaves ? gate.x : Math.min(her.x - JOIN.beside, LEVEL.mateWaits?.() ?? 1e9)) - mate.x, goes = Math.abs(far) > 2; mateRuns(dt, goes); if (!goes || mate.walk < 1) { if (mate.from) mate.y = mateHigh(false); return; }
  mate.from ??= {x: mate.x, z: mate.z ?? MATE.back}; const pace = clamp((her.x - mate.from.x) / JOIN.takes, JOIN.pace, JOIN.most), v = Math.min(Math.abs(far), pace * dt); mate.x += Math.sign(far) * v; mate.way += v * 0.05;
  if (leaves) mate.light = clamp(1 - Math.abs(far) / MARCH.light, 0, 1);
  if (leaves && Math.abs(far) <= v + 2) { mate.through = true; burst(gate.x, mateHigh(false) - 24, ['#fff', '#ffe9b0', '#ffb65c'], 12, 90); tone(660, 990, 0.2, 'triangle', 0.04); }
  mate.z = mate.from.z + (JOIN.back - mate.from.z) * clamp((mate.x - mate.from.x) / 60, 0, 1); mate.y = mateHigh(true);
}
// She has taken the way out: does the light still wait for them? (step() in game.js)
function mateComes(dt) {
  if (ending > 0 || LEVEL.guest || !mate || mate.free === null || (mate.waits || 0) > JOIN.late + (LEVEL.rises || 0)) return false; mate.waits = (mate.waits || 0) + dt; return !mate.through;
}
const shut = () => !!gate && (LEVEL.traitor ? !mate || !!LEVEL.tells?.() : !mate || mate.free === null || !!LEVEL.guestComes?.()); // the way out takes nobody yet. LEVEL.guestComes(): the level still waits for them (level 1: Linnea on her way aboard)
const barred = () => atExit() && locked() && !LEVEL.traitor; // she stands in a way out that waits for the musician: holding E there shows them (Arnaud, 2026-12-28, of the bars that stood in it before: "this is uggly", "maybe just the dezoom thing when holding E? like on other building missing")
const locked = () => !!mate && mate.free === null, bandHeard = () => !mate || LEVEL.traitor && mate.asked || mate.free > MATE.clear;
function bandSpots(add) { if (LEVEL.traitor && locked() && mate.age > MATE.waits && !LEVEL.tells?.()) add(mate.x, LEVEL.gives, 0, freeMate, {reach: 44, first: 30, tell: LEVEL.gives}); }
