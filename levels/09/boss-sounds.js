// The sounds of The Ivory Hand. core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
// Every attack has its own sound (Arnaud, 2026-12-24): one that builds up with the movement, one for the blow. The notes of the piano come from the rules (stepKeys).
const START = {raise: 'hand-slam1-warn', drink: 'hand-drink2', aim: 'hand-shears2-warn', rise: 'hand-rise3', play: 'hand-lift3-warn', chord: 'hand-tear3-warn', held: 'hand-opens', free: 'hand-slap2-warn', fallen: 'hand-falls'};
let state0 = []; // how the fingers were
export const seeBoss = () => ({awake: awake(), phase: boss.phase});
export function hearBoss({now, o, at}) {
  const b = now.boss, c = o.boss, bx = boss.x, side = x => Math.max(-260, Math.min(260, x - p.x)), big = (n, g = 1) => at(n, p.x + side(bx), Math.abs(bx - p.x) < 900 ? g : 0);
  if (b.mode !== c.mode) {
    if (START[b.mode]) big(START[b.mode], b.mode === 'fallen' ? 1.1 : 1);
    if (b.mode === 'roar') big('hand-roar'); if (c.mode === 'slam') big('hand-slam1'); if (c.mode === 'chord' && b.mode === 'stuck') big('hand-bud3', 1.1);
  }
  boss.fingers.forEach((f, i) => { const was = state0[i]; if (was !== f.mode) { if (f.mode === 'fly') big('hand-shears2', 0.8); if (f.mode === 'stuck') at('hand-spike2', f.x, 0.8); } state0[i] = f.mode; });
  if (b.hits > c.hits) big('seed-hit');
}
