// The film of the level: what the camera, the sky and the giant do at each second of the tape. The picture (view/) reads it from window.FILM; w says how much of its camera counts, s how much of its sky: 1 in the film, 0 while somebody plays (the fight at the end keeps the sky).
import {smooth, lerp, clamp01} from './view/kit.js';
import {low} from './low.js';
const track = (list, t) => { for (let i = 1; i < list.length; i++) if (t <= list[i][0]) { const [a, x] = list[i - 1], [b, y] = list[i]; return lerp(x, y, clamp01((t - a) / (b - a))); } return list.at(-1)[1]; };
const aspect = () => low.aspect, narrow = () => 1 - smooth(.47, .86, aspect());
export const film = window.FILM = {w: 1, s: 1, t: 0, pos: 0, near: 0, dawn: 0, openSky: 0, gust: 0, lookUp: 0, advance: 0, feast: 0, apron: 0, sun: null, moon: 0, light: 0, still: matchMedia('(prefers-reduced-motion: reduce)').matches, get calm() { return this.still; }};
let at = null, sky = [], home = 0, gateX = 0;
/** marks: the seconds of the tape by name */
film.start = marks => {
  at = marks; const {sunset: S, night: N, dawn: D, closed: C, road: B, wakes: W} = at; home = X(boss.x); gateX = X(rifts[0].x);
  // the evening and the morning are one slow clock of their own, 48 (first gold) to 100 (day)
  sky = [[S - 2, 47.9], [S + 9, 52.4], [N - 10, 56.6], [N, 59.6], [N + 6, 63.5], [D - 4, 66], [D + 1, 70.2], [C, 74.9], [C + 3.4, 76.6], [B, 80.4], [B + 1.2, 83], [W, 92.4], [W + .29, 93.55], [W + .91, 95.3], [W + 1.24, 96.8], [W + 1.46, 97.65], [W + 2.3, 100]];
};
const X = x => x * .05;
/** before each picture of the film: t = second of the tape */
film.at = t => {
  if (!at) return; const q = film.pos = track(sky, t), P = (a, b) => smooth(a, b, q), u = (a, b) => clamp01((q - a) / (b - a)), phone = aspect() < .88;
  const dusk = .58 * P(48, 53.8) + .68 * P(52, 57) + .74 * P(56, 60.4), dawn = .29 * P(66.6, 69.65) + .13 * P(69, 74.85) + .73 * P(75.16, 77);
  film.t = t; film.light = lerp(dusk - dawn, .85 - .08 * P(81, 97), P(77, 78.6)); film.dawn = .89 * P(75.4, 78.4); film.openSky = P(77, 81); film.lookUp = .13 * P(79.9, 81) + .32 * P(93.7, 96.9); film.gust = P(96.72, 98.95); film.feast = .4 * P(93.6, 97.4);
  const day = (clock.part === 'dusk' ? TUNE.day + clock.t : clock.t) / (TUNE.day + TUNE.dusk); let sun = q < 66 ? lerp(day, .08 + .92 * u(21, 56.8), P(47.9, 52)) : 0; if (q >= 77) sun = (phone ? .74 + .135 * narrow() : .423) * u(74, 97);
  film.sun = sun; film.moon = .26 * P(57.55, 61) + .74 * P(60, 69);
  const lit = q > 47.9 ? film.light : 0; clock.light = film.lit = film.w < 1 && film.lit != null ? film.lit + Math.max(-.012, Math.min(.012, lit - film.lit)) : lit;
  const awake = P(97.65, 99.35); film.near = smooth(at.road + 2, at.road + 3.6, t) * (1 - smooth(at.wakes + .4, at.wakes + 1, t));
  if (film.near * film.w > .3) bits = []; // no sparks right before the lens: the knocks are light only
  if (boss.calm) { boss.watchX = lerp(boss.watchX || 0, awake ? film.gaze?.[0] ?? -.43 : -.43, .15); boss.watchY = lerp(boss.watchY || 0, awake ? film.gaze?.[1] ?? .69 : .69, .15); }
};
/* ---------- the camera: [middle of the picture, its height above the road, how much of the land it shows from top to bottom, lens, how far the camera stands above that middle, how far round to the left] ---------- */
const shot = (cx, cy, high, lens = 34, tilt = 1.35, round = 0) => ({cx, cy: cy - (aspect() < 1 ? .135 * high : 0), high, lens, tilt, round, z: 0}); // upright phones: the whole picture sits lower there (view/view.js)
const mix = (a, b, k) => k <= 0 ? a : k >= 1 ? b : {cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), high: Math.exp(lerp(Math.log(a.high), Math.log(b.high), k)), lens: lerp(a.lens, b.lens, k), tilt: lerp(a.tilt, b.tilt, k), round: lerp(a.round, b.round, k), z: lerp(a.z || 0, b.z || 0, k)};
// Upright phones: nearer than the game itself, so that the people can be seen, and the road at five eighths of the height, above thumb and button. By night the picture moves out to the fight before the gate and stays there: when the Eye fires, it goes on with the beam to the portal, a little farther away. There it waits, until she runs through the picture, and goes with her
const least = (a, b, w = .5) => (a + b - Math.hypot(a - b, w)) / 2, most = (a, b, w = .5) => (a + b + Math.hypot(a - b, w)) / 2; // the smaller and the larger of two, without a corner
const near = (g, t, r) => {
  const k = 1 - smooth(.72, 1, r); if (k <= 0) return g; const {night: N, dawn: D, closed: C} = at, E = at['/^The Eye/'] ?? D + 2.2, x = X(p.x);
  const run = smooth(C + 2, C + 4, t), fight = smooth(N - 3.4, N - 1, t), beam = smooth(E - 1.7, E + 2, t), high = lerp(Math.max(12.5, Math.min(17, 7.4 / r)) * (1 + .06 * fight + .04 * run), 11.8 / r, beam * (1 - run)), w = high * r;
  const calm = 1 - smooth(6.8, 8.8, t), held = most(x - (.2 + .16 * calm) * w, least(x + (.27 + .05 * calm) * w, g.cx)), cx = lerp(held, most(held, lerp(X(edge(1)) + 9.2, gateX - 3.2 + 2.5 * smooth(C - .4, C + 1.5, t), beam), 2), fight);
  return mix(g, {...g, cx, cy: .2 + 1.3 * beam * (1 - run), high, lens: 44, tilt: 4.6}, k);
};
// Upright phones, by night (Arnaud, 30 December 2026): from behind Sella, as the game's own camera behind her. She stands in front at the left, beyond the wall the pack comes at her out of the portal, above her the Eye and the archers. From the side a tall screen holds only one of the two.
// The camera goes round her as night falls, sees the Eye's beam hit the portal, and is back at the side when it bursts. film.turn: how much of it is on; the view then draws the land for an eye that looks along the road (view/view.js)
const NIGHT = {ahead: 4, cy: 2.2, high: 13.6, lens: 44, tilt: 4.6, round: -1.22, z: 1.1};
const nightly = t => (1 - smooth(.72, 1, aspect())) * smooth(at.night - 8, at.night - 3.5, t) * (1 - smooth(at.closed - 2.2, at.closed - .3, t));
const tan = l => Math.tan(l * Math.PI / 360);
film.shots = (game, t) => {
  const r = aspect(), tall = r < 1.1, {closed: C, road: B, wakes: W} = at; let s = game;
  const hold = 1 - smooth(6.8, 8.8, t); if (hold > 0) s = {...s, cx: lerp(s.cx, r < 1 ? lerp(lerp(-2.3, .3, smooth(4, 6.6, t)), -.9, smooth(.72, 1, r)) : -.9, hold)}; // she runs past the hut and turns back: the picture does not swing with her, where the arrival hands over to the tape and back
  if (r >= 1) s = {...s, cx: s.cx + 3.6 * (smooth(at.night - 9, at.night - 5, t) - smooth(at.dawn - .5, at.dawn + 2.5, t))}; // by night a little further to the portal: the road before the wall is where they fight
  if (r < 1) s = near(s, t, r);
  const by = r < 1 ? nightly(t) : 0; if (by > 0) s = mix(s, {...NIGHT, cx: X(p.x) + NIGHT.ahead}, by); film.turn = by;
  s = mix(s, tall ? shot(gateX - .5, 2.4, 13.4, 42, 4) : shot(gateX - 1.1, 2.9, 8.8), tall ? smooth(C - .7, C + .25, t) - smooth(C + 1.9, C + 3.7, t) : smooth(C - 2, C - .25, t) - smooth(C + 2.1, C + 4.2, t)); // upright: only when it bursts. Before, the beam itself has to be in the picture: the game draws it no farther than some 14 units from the Eye
  // she runs to the giant: from farther away, so that the land passes calmly
  const run = r < 1 ? 0 : smooth(C + 2.6, C + 5.4, t); if (run > 0) s = mix(s, {...game, cy: game.cy + game.high * .13, high: game.high * (tall ? 1.25 : 1.5)}, run);
  if (t > B) {
    s = mix(s, tall ? shot(home - 6.3, 4.9, 17.5, 34, -1.2) : shot(home - 5.6, 3.3, 12.2, 34, -.6), smooth(tall ? B + .7 : B + .2, B + 3.1, t));
    // very near his closed eye. The knocks lift his head: the picture goes most of the way with it
    const brow = wakeAt(), ex = brow.x * .05 + .4, ey = 2.85 + .85 * ((312 - brow.y) * .05 - .6 - 2.85) + (t > W ? .9 * Math.max(0, Math.min(3, (film.eyeHigh || 0) - 3.05)) * smooth(W, W + .2, t) : 0); let eye = tall ? shot(ex + .42, ey - .1, 5.9, 34, -.35, -.45) : shot(ex + .1, ey - .1, 2.9, 34, -.2, -.45);
    if (r < 1) { const left = X(p.x) - .75, right = ex + .55, high = (right - left) / r; eye = mix(eye, {cx: (left + right) / 2, cy: .13 * high + .35 * (ey - 2.85), high, lens: 44, tilt: -.5, round: -.2, z: 0}, 1 - smooth(.72, 1, r)); } // upright phones: from Sella at the left to his eye at the right, or she would stand outside
    s = mix(s, eye, smooth(B + 2.5, B + 4.7, t));
    const high = tall ? Math.max(19.45, 8.5 / r) : 13.05 * low.zoom; s = mix(s, tall ? shot(home - 5.35 + 1.85 * narrow(), .397 * high - .9, high, 47, -5.64) : shot(home - 3.7 - .152 * high * r, .354 * high, high, 47, -3.86), smooth(W + .32, W + 1.6, t));
  }
  const o = film.stroll; if (o && o.w > 0) s = {...s, cx: s.cx + o.x * o.w, cy: s.cy + o.y * o.w * s.high, high: s.high * (1 + o.near * o.w), round: s.round + o.round * o.w}; // the road is still being laid: the picture strolls through what is there, with the scroll (page.js)
  return s;
};
/* ---------- somebody plays, with fingers, held upright: nearer than the game's own camera, and the road above thumb and button ---------- */
const coarse = matchMedia('(pointer: coarse)').matches; let mine = null;
const byHand = g => {
  const r = aspect(), k = 1 - smooth(.72, 1, r); if (!window.PLAYING || !coarse || k <= 0 || state !== 'play' && state !== 'ending') { mine = null; return null; }
  const x = X(p.x), y = Math.max(0, X(312 - p.y)), bx = X(boss.x), fight = awake() && Math.abs(bx - x) < 23; let high = g.high / 1.24, off = 0;
  if (fight) { const a = Math.min(x - 3, bx - 4.5), b = Math.max(x + 3, bx + 4.5); high = Math.max(g.high / 1.5, Math.min(g.high, (b - a) / r)); off = (a + b) / 2 - g.cx; } // she, he and the ground between them, and no more
  const time = performance.now(), e = mine ? 1 - Math.exp(-Math.min(.1, (time - mine.time) / 1000) * 2.2) : 1; mine ||= {high, off, y, free: +!fight}; mine.time = time; mine.high += (high - mine.high) * e; mine.off += (off - mine.off) * e; mine.y += (y - mine.y) * e; mine.free += (!fight - mine.free) * e;
  const w = mine.high * r, to = g.cx + mine.off, cx = lerp(to, most(x - .19 * w, least(x + .22 * w, to, 1), 1), mine.free); // also at a full run between the thumb and the button
  return mix(g, {...g, cx, cy: -.015 * mine.high + .35 * mine.y, high: mine.high, tilt: Math.max(g.tilt, 5)}, k);
};
const put = (camera, focus, s) => { const d = s.high / 2 / tan(s.lens); focus.set(s.cx, s.cy, s.z || 0); camera.fov = s.lens; camera.position.set(s.cx + Math.sin(s.round) * d, Math.max(.6, s.cy + s.tilt), (s.z || 0) + Math.cos(s.round) * d); camera.lookAt(focus); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
film.camera = (camera, focus) => {
  film.turn = 0;
  if (window.PLAYING) film.lit = clock.light;
  const O = camera.position.x - focus.x, D = camera.position.z, lens = camera.fov, game = {cx: focus.x, cy: focus.y, high: 2 * Math.hypot(O, D) * tan(lens), lens, tilt: camera.position.y - focus.y, round: Math.atan2(O, D)}, hand = byHand(game); if (hand) put(camera, focus, hand);
  if (film.own?.(camera, focus)) return; // after a win: the way into the gate and the last picture (after.js)
  if (!at || film.w <= 0 || state !== 'play') return;
  const s = film.shots(game, film.t); film.turn *= film.w; if (s === game && !hand) return; put(camera, focus, mix(hand || game, s, smooth(0, 1, film.w)));
};
