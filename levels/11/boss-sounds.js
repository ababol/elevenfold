// The sounds of the White Archer: each attack of each of her three shapes has its own (Arnaud, 2026-12-24). core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before.
const SHAPES = { // what is heard as each movement begins
  archer: {roar: 'archer-wake', draw: 'archer-draw', shot: 'archer-shot', gallopWarn: 'archer-gallop-warn', gallop: 'archer-gallop', stompWarn: 'archer-stomp-warn', slam: 'archer-stomp', sweepWarn: 'archer-stomp-warn', sweep: 'stag-rake'},
  stag: {ram: 'stag-ram', rise: 'stag-rise', tineWarn: 'stag-tine-warn', shot: 'stag-tine', rakeWarn: 'stag-rake-warn', rake: 'stag-rake', bellWarn: 'stag-bell', leapWarn: 'stag-leap-warn', leap: 'stag-leap', slam: 'stag-land', burst: 'stag-burst'},
  bow: {grow: 'bow-grow', bigDraw: 'garden-draw', shot: 'garden-shot', pluckWarn: 'bow-pluck-warn', shakeWarn: 'bow-shake-warn', shake: 'bow-shake', roar: 'archer-call-3', gallopWarn: 'archer-gallop-warn3', gallop: 'archer-gallop-3'},
}, ALL = {open: 'archer-open', kneel: 'archer-kneel', fallen: 'archer-kneel'};
export const hers = what => SHAPES[boss.form]?.[what] || ALL[what];
// She is heard from further away than other things, the stag and the bow (17 m high) as if closer still.
export const big = (at, name, gain = 1, x = boss.x) => { const far = boss.form === 'archer' ? 260 : 150; return at(name, p.x + Math.max(-far, Math.min(far, x - p.x)), Math.abs(x - p.x) < 900 ? gain : 0); };
let creak = null; // her bow bends
export const seeBoss = () => ({wine: rolls.filter(w => w.wine), hounds: [...hounds], halves: halves.length, thorns: rocks.filter(r => r.thorn), gate: !!gate?.open});
export function hearBoss({now, o, at}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own;
  if (b.mode !== c.mode) { creak?.stop(0.08); creak = null; const n = hers(b.mode); if (n && !(b.mode === 'fallen' && c.mode === 'kneel')) { const v = big(at, n, b.mode === 'draw' ? 0.9 : 1); if (b.mode === 'draw') creak = v; } }
  if (b.slammed && !c.slammed) big(at, hers('slam')); // when her paws, or its hooves, meet the road
  for (const r of was.thorns) if (!rocks.includes(r)) at('rain-land', r.goal, 0.7); for (const w of mine.wine) if (!was.wine.includes(w)) at('bow-wine', w.x, 1); for (const h of mine.hounds) if (!was.hounds.includes(h)) at('hound-out', h.x, 1); if (mine.halves > was.halves) at('bow-split', halves.at(-1).x, 1);
  if (b.hits > c.hits || b.phase > c.phase) big(at, 'mask-hit'); if (mine.gate && !was.gate) big(at, 'royal-gate');
}
