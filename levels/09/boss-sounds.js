// The sounds of The Pruning Hand. core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
// Every attack has its own sound in every part of the fight (Arnaud, 2026-12-24): one that builds up with the movement, one for the blow.
const WIND = {liftWarn: 'slam', swatWarn: 'slap', snip: 'shears', cogs: 'gears', row: 'rake', crest: 'crest', bud: 'bud', budUp: 'lift', tear: 'tear', saws: 'saws'};
const BLOW = {drink: 'hand-drink2', rise: 'hand-rise3', stuck: 'hand-needle3', budLow: 'hand-bud3'};
const heard = new WeakSet(), fresh = o => !heard.has(o) && !!heard.add(o); // one-time sounds of things on the road
export const seeBoss = () => ({awake: awake(), phase: boss.phase});
export function hearBoss({now, o, at, loop}) {
  const b = now.boss, c = o.boss, bx = boss.x, side = x => Math.max(-260, Math.min(260, x - p.x)), big = (n, g = 1) => at(n, p.x + side(bx), Math.abs(bx - p.x) < 900 ? g : 0);
  const n = o.own.awake && o.own.phase < now.own.phase ? o.own.phase : now.own.phase; // the blow that ends a part still belongs to that part
  if (b.mode !== c.mode) {
    const wind = b.mode === 'aim' ? boss.thrown ? 'dart' : 'needle' : WIND[b.mode]; if (wind) big(`hand-${wind}${boss.phase}-warn`); if (BLOW[b.mode]) big(BLOW[b.mode], 1.1);
    if (b.mode === 'roar') big(boss.phase > 1 ? `hand-roar${boss.phase}` : 'hand-roar'); if (b.mode === 'open') big('hand-opens'); if (b.mode === 'fallen') big('hand-falls', 1.1);
    if (c.mode === 'fall') big(`hand-slam${n}`); if (c.mode === 'swat') big(`hand-slap${n}`); if (c.mode === 'come') big('hand-slam', 0.4);
  }
  for (const w of waves) if ((w.cog || w.crest) && fresh(w)) { if (w.crest) big('hand-crest2'); else if (n === 3) at('hand-saws3', p.x + Math.max(-200, Math.min(200, w.x - p.x)), 1); else big(`hand-gears${Math.max(2, n)}`); }
  for (const q of spikes) if (q.t >= 0 && fresh(q)) at('hand-spike2', q.x, 0.7);
  const cut = snips.filter(s => s.t < 0.05 && fresh(s)); if (cut.length) at(cut.some(s => s.light) ? 'hand-tear3' : `hand-shears${n}`, cut[0].x, 0.9);
  if (b.hits > c.hits) big('seed-hit'); loop('comet-breath-loop', state === 'play' && awake() && boss.mode !== 'fallen' ? 0.3 * Math.max(0, 1 - Math.abs(bx - p.x) / 500) : 0);
}
