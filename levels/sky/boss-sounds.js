// The sounds of Zeus: each thing he does has its own (Arnaud, 2026-12-24, for all bosses). core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before.
const lit = new WeakSet();
export const seeBoss = () => ({ball: !!boss.ball, back: !!boss.ball?.back, sparks: waves.filter(w => w.crackle).length, bolts: bolts.filter(q => { if (q.t > 0 || lit.has(q)) return false; lit.add(q); return true; }).map(q => ({x: q.x, tree: !!q.tree, soft: !!q.quiet}))}); // bolts: those that struck in this very picture
const WARN = {pinchWarn: 'z-reach', flickWarn: 'z-reach', sparkWarn: 'z-charge', ballWarn: 'z-knead', boltWarn: 'z-charge', clapWarn: 'z-reach', lay: 'z-yawn', tickled: 'z-tickle', inhale: 'z-inhale', laugh: 'z-laugh', dazed: 'z-dazed', pinch: 'z-pinch', flick: 'z-flick', ball: 'z-flick', clap: 'z-clap'};
const RATE = {pinchWarn: 1.1, flickWarn: 0.9, clapWarn: 0.8, boltWarn: 0.85, ball: 0.75};
export function hearBoss({now, o, at, loop}) {
  const b = now.boss, c = o.boss, big = (n, g = 1, q, x = boss.x) => at(n, p.x + Math.max(-240, Math.min(240, x - p.x)), Math.abs(x - p.x) < 900 ? g : 0, q); // he is so big that he is heard from everywhere on his road
  if (b.mode !== c.mode) {
    if (b.mode === 'roar') big(c.mode === 'roam' ? 'z-wake' : 'z-rise', 1.1); else if (b.mode === 'fallen') big('z-fall', 1.2);
    else if (WARN[b.mode]) big(WARN[b.mode], /Warn$|lay/.test(b.mode) ? 0.85 : 1.05, {rate: RATE[b.mode] || 1});
    if (b.mode === 'pinch') big('poof', 1, {rate: 0.6}, boss.spot);
  }
  if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('z-hurt', 1.1);
  let n = 0; for (const q of now.own.bolts) if (n++ < 2) big(q.tree ? 'z-tree' : 'z-bolt', q.soft ? 0.6 : 0.95, {}, q.x);
  if (now.own.sparks > o.own.sparks) big('z-crackle', 0.9); if (now.own.back && !o.own.back) big('kid-lob', 1.1, {rate: 0.8}, boss.ball?.x);
  loop('z-roll-loop', now.own.ball && state === 'play' ? 0.9 * Math.max(0, 1 - Math.abs(boss.ball.x - p.x) / 700) : 0);
}
