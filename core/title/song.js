// The menu song, for Sella: which notes she plays, and what her lips do. Everything is counted in beats from the start of the song (90 a minute, 192 in the loop).
// The high notes, measured in the recording: the plucked lead. It plays from bar 9 to bar 44 and repeats every four bars. [beat, how high 0..1]. Outside of it there is no high note.
const LEAD = [[0, .5], [1, 1], [2.5, .75], [3, .5], [4, 0], [6, .5], [7, .75], [8, 1], [9.5, .75], [10, .5], [11, .2], [12, .5], [13, .4], [14, 0]], FROM = 32, TO = 176, SOFT = [96, 128]; // the song is quieter in SOFT
const NOTES = []; for (let b = FROM; b < TO; b += 16) for (const [at, high] of LEAD) NOTES.push([b + at, high]);
// The sung words, from "Compose menu and background music": seconds from the start of the song.
const WORDS = [['Jesus', 32.85, 34.51], ['coming', 34.67, 36.25], ['Zeus', 38.21, 39.06], ['come', 39.21, 39.96], ['back', 39.96, 40.71], ['Odin', 54.37, 55.72], ['strike', 55.72, 56.64], ['Jesus', 64.85, 66.51], ['coming', 66.67, 68.25], ['Zeus', 70.21, 71.06], ['come', 71.21, 71.96], ['back', 71.96, 72.71], ['Odin', 83.7, 85.05], ['strike', 85.05, 85.97], ['Jesus', 96.85, 98.51], ['coming', 98.67, 100.25], ['Zeus', 102.21, 103.06], ['come', 103.21, 103.96], ['back', 103.96, 104.71], ['Odin', 107.7, 109.05], ['strike', 109.05, 109.97]];
// How a mouth says them: [part of the word, how open 0..1, how wide -1 round .. 1 a smile]
const SAY = {
  Jesus: [[.05, .2, .1], [.2, .42, .9], [.42, .36, .8], [.52, .14, .6], [.66, .5, .1], [.82, .42, .1], [.93, .14, .5]], coming: [[.04, .2, .2], [.16, .75, .1], [.32, .62, 0], [.42, 0, 0], [.47, 0, 0], [.6, .4, .7], [.8, .34, .6], [.93, .2, .4]],
  Zeus: [[.06, .14, .4], [.28, .42, -1], [.7, .38, -1], [.9, .13, .3]], come: [[.05, .2, .2], [.25, .8, .1], [.7, .6, 0], [.88, 0, 0]], back: [[.02, 0, 0], [.1, 0, 0], [.24, .95, .5], [.62, .8, .5], [.9, .2, .3]],
  Odin: [[.08, .7, -.6], [.34, .6, -.75], [.46, .22, .1], [.6, .4, .6], [.85, .2, .4]], strike: [[.06, .13, .5], [.2, .16, .3], [.34, .95, .4], [.6, .6, .7], [.78, .4, .8], [.92, .18, .4]]};
const soft = v => v * v * (3 - 2 * v), LOOP = 192, wrap = b => (b % LOOP + LOOP) % LOOP;
/** her mouth at this moment of the song: [open, wide] */
export function lips(beat) {
  if (beat == null) return [0, 0]; const t = wrap(beat) / 1.5, w = WORDS.find(w => t >= w[1] && t < w[2]); if (!w) return [0, 0];
  const k = (t - w[1]) / (w[2] - w[1]), keys = [[0, 0, SAY[w[0]][0][2]], ...SAY[w[0]], [1, 0, SAY[w[0]].at(-1)[2]]], i = keys.findIndex(q => q[0] > k), a = keys[i - 1], b = keys[i], m = soft((k - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m];
}
/** beats until the next sung word, 0 while one is sung */
export const untilWord = beat => { const t = wrap(beat) / 1.5; let least = 1e9; for (const [, a, b] of WORDS) least = Math.min(least, t < b && t >= a ? 0 : (a - t + 128) % 128); return least * 1.5; };
/** beats until the next high note */
export const untilNote = beat => { const b = wrap(beat), n = NOTES.find(n => n[0] >= b); return n ? n[0] - b : NOTES[0][0] + LOOP - b; };
/** the high notes far enough apart for an axe, and the two highest of every four bars, which split the log */
const AXE = [1, 3, 6, 8, 10, 12, 14], TOP = [1, 8];
/** when her axe comes down: the next run of three or more high notes that ends on one of the highest, the first at least `lead` beats away. Counted on from `beat`, so it may pass the end of the loop. */
export function blows(beat, lead = 1.6) {
  const from = beat - wrap(beat), all = []; for (const round of [0, LOOP]) for (let b = FROM; b < TO; b += 16) for (const at of AXE) all.push([from + round + b + at, TOP.includes(at), round]);
  for (let i = 0; i < all.length; i++) { if (all[i][0] < beat + lead) continue; let j = i + 2; while (j < all.length && !all[j][1]) j++; if (j < all.length && all[j][2] === all[i][2]) return all.slice(i, j + 1).map(n => n[0]); } return [];
}
/** her hands: strum -1..1 = the right hand goes over the strings once for every high note, down and up in turn, exactly on the note, and stays still in between; hit 0..1 = the last note dying away; neck 0..1 = the left hand, further down for a higher note; busy 0..1 = high notes are near */
export function hands(beat) {
  const b = wrap(beat); let i = NOTES.findIndex(n => n[0] > b); if (i < 0) i = NOTES.length; const last = NOTES[i - 1], next = NOTES[i], side = i % 2 ? 1 : -1, ago = last ? b - last[0] : 99, till = next ? next[0] - b : 99, HALF = .2, soften = b > SOFT[0] && b < SOFT[1] ? .7 : 1;
  let strum = side; if (ago < HALF) strum = side * Math.sin(ago / HALF * Math.PI / 2); else if (till < HALF) strum = side * Math.sin(till / HALF * Math.PI / 2); // through the middle of the strings on the note itself
  const at = n => .12 + .7 * n[1], from = last || next, to = next && till < 8 ? next : from, k = soft(Math.max(0, Math.min(1, 1 - (till - .08) / .3)));
  return {strum: strum * soften, hit: Math.exp(-ago * 2) * soften, neck: at(from) + (at(to) - at(from)) * k, busy: Math.max(0, Math.min(1, 1.5 - Math.min(ago, till) / 3)), beat: b};
}
