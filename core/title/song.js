// The menu song, for Sella: which notes she plays, and what her lips do. Everything is counted in beats from the start of the song (90 a minute, 192 in the loop).
// The high notes, measured in the recording: the plucked lead. It plays from bar 9 to bar 44 and repeats every four bars. [beat, how high 0..1]. Outside of it there is no high note.
const LEAD = [[0, .5], [1, 1], [2.5, .75], [3, .5], [4, 0], [6, .5], [7, .75], [8, 1], [9.5, .75], [10, .5], [11, .2], [12, .5], [13, .4], [14, 0]], FROM = 32, TO = 176, SOFT = [96, 128]; // the song is quieter in SOFT
const lead = []; for (let b = FROM; b < TO; b += 16) for (const [at, high] of LEAD) lead.push([b + at, high]);
// Leave room for both hands to change instruments. Beat 80 belongs to the banjo.
export const rests=[62,64,77,78];
export const NOTES=lead.filter(n=>!rests.includes(n[0]));
export const drumBeat=b=>b>=65 && b<=76;
// The sung words, from "Compose menu and background music": seconds from the start of the song.
const WORDS = [['Jesus', 32.85, 34.51], ['coming', 34.67, 36.25], ['Zeus', 38.21, 39.06], ['come', 39.21, 39.96], ['back', 39.96, 40.71], ['Odin', 54.37, 55.72], ['strike', 55.72, 56.64], ['Jesus', 64.85, 66.51], ['coming', 66.67, 68.25], ['Zeus', 70.21, 71.06], ['come', 71.21, 71.96], ['back', 71.96, 72.71], ['Odin', 83.7, 85.05], ['strike', 85.05, 85.97], ['Jesus', 96.85, 98.51], ['coming', 98.67, 100.25], ['Zeus', 102.21, 103.06], ['come', 103.21, 103.96], ['back', 103.96, 104.71], ['Odin', 107.7, 109.05], ['strike', 109.05, 109.97]];
// How a mouth says them: [part of the word, how open 0..1, how wide -1 round .. 1 a smile]
const SAY = {
  Jesus: [[.05, .2, .1], [.2, .42, .9], [.42, .36, .8], [.52, .14, .6], [.66, .5, .1], [.82, .42, .1], [.93, .14, .5]], coming: [[.04, .2, .2], [.16, .75, .1], [.32, .62, 0], [.42, 0, 0], [.47, 0, 0], [.6, .4, .7], [.8, .34, .6], [.93, .2, .4]],
  Zeus: [[.06, .14, .4], [.28, .42, -1], [.7, .38, -1], [.9, .13, .3]], come: [[.05, .2, .2], [.25, .8, .1], [.7, .6, 0], [.88, 0, 0]], back: [[.02, 0, 0], [.1, 0, 0], [.24, .95, .5], [.62, .8, .5], [.9, .2, .3]],
  Odin: [[.08, .7, -.6], [.34, .6, -.75], [.46, .22, .1], [.6, .4, .6], [.85, .2, .4]], strike: [[.06, .13, .5], [.2, .16, .3], [.34, .95, .4], [.6, .6, .7], [.78, .4, .8], [.92, .18, .4]]};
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
/** her hands: strum -1..1 = the right hand goes over the strings once for every high note, down and up in turn, exactly on the note, and stays still in between; hit 0..1 = the last note dying away; neck 0..1 = the left hand, further down for a higher note; busy 0..1 = high notes are near */
export function hands(beat, out = {}) {
  const b=wrap(beat);
  let i=0;
  while (i<NOTES.length && NOTES[i][0]<=b) i++;
  const last=NOTES[i-1], next=NOTES[i], side=i%2 ? 1 : -1;
  const ago=last ? b-last[0] : 99, till=next ? next[0]-b : 99, HALF=.2;
  const soften=1-.36*soft(Math.min(1,Math.max(0,b-SOFT[0]+1),Math.max(0,SOFT[1]-b)));
  let strum = side; if (ago < HALF) strum = side * Math.sin(ago / HALF * Math.PI / 2); else if (till < HALF) strum = side * Math.sin(till / HALF * Math.PI / 2); // through the middle of the strings on the note itself
  const from = last || next, to = next && till < 8 ? next : from, k = soft(Math.max(0, Math.min(1, 1 - (till - .08) / .3)));
  out.strum=strum*soften;
  out.hit=Math.exp(-ago*2)*soften;
  out.neck=.12+.7*(from[1]+(to[1]-from[1])*k);
  out.busy=Math.max(0,Math.min(1,1.5-Math.min(ago,till)/3));
  out.beat=b;
  out.index=i;
  return out;
}
