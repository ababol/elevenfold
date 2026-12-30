// What a mouth does while the menu song is sung: the part lips() of the game's core/title/song.js. The words stand here only as letters: on this page the lyrics are heard, never written.
const WORDS = [['a', 32.85, 34.51], ['b', 34.67, 36.25], ['c', 38.21, 39.06], ['d', 39.21, 39.96], ['e', 39.96, 40.71], ['f', 54.37, 55.72], ['g', 55.72, 56.64], ['a', 64.85, 66.51], ['b', 66.67, 68.25], ['c', 70.21, 71.06], ['d', 71.21, 71.96], ['e', 71.96, 72.71], ['f', 83.7, 85.05], ['g', 85.05, 85.97], ['a', 96.85, 98.51], ['b', 98.67, 100.25], ['c', 102.21, 103.06], ['d', 103.21, 103.96], ['e', 103.96, 104.71], ['f', 107.7, 109.05], ['g', 109.05, 109.97]];
// How a mouth says them: [part of the word, how open 0..1, how wide -1 round .. 1 a smile]
const SAY = {
  a: [[.05, .2, .1], [.2, .42, .9], [.42, .36, .8], [.52, .14, .6], [.66, .5, .1], [.82, .42, .1], [.93, .14, .5]], b: [[.04, .2, .2], [.16, .75, .1], [.32, .62, 0], [.42, 0, 0], [.47, 0, 0], [.6, .4, .7], [.8, .34, .6], [.93, .2, .4]],
  c: [[.06, .14, .4], [.28, .42, -1], [.7, .38, -1], [.9, .13, .3]], d: [[.05, .2, .2], [.25, .8, .1], [.7, .6, 0], [.88, 0, 0]], e: [[.02, 0, 0], [.1, 0, 0], [.24, .95, .5], [.62, .8, .5], [.9, .2, .3]],
  f: [[.08, .7, -.6], [.34, .6, -.75], [.46, .22, .1], [.6, .4, .6], [.85, .2, .4]], g: [[.06, .13, .5], [.2, .16, .3], [.34, .95, .4], [.6, .6, .7], [.78, .4, .8], [.92, .18, .4]]};
const soft = v => v * v * (3 - 2 * v), LOOP = 192, wrap = b => (b % LOOP + LOOP) % LOOP;
for (const w of WORDS) {
  const keys = SAY[w[0]];
  if (keys[0][0]) { keys.unshift([0,0,keys[0][2]]); keys.push([1,0,keys.at(-1)[2]]); }
}
export function lips(beat, out = [0,0]) {
  const t = beat == null ? -1 : wrap(beat)/1.5;
  out[0] = out[1] = 0;
  for (let j=0;j<WORDS.length;j++) {
    const w=WORDS[j];
    if (t<w[1] || t>=w[2]) continue;
    const k=(t-w[1])/(w[2]-w[1]), keys=SAY[w[0]];
    let i=1;
    while (keys[i][0]<=k) i++;
    const a=keys[i-1], b=keys[i], m=soft((k-a[0])/(b[0]-a[0]));
    out[0]=a[1]+(b[1]-a[1])*m;
    out[1]=a[2]+(b[2]-a[2])*m;
    break;
  }
  return out;
}
