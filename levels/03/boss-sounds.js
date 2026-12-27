// The sounds of the Root Hydra (ElevenLabs). core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
export const seeBoss = () => ({falling: [...rocks], swept: boss.mode === 'sweep', sucked: rocks.some(r => r.up), stabbed: boss.stabbed > 0, cuts: boss.cuts || 0, sprouts: (boss.heads || []).filter(h => h.cut > 0 && h.cut < 1.9).length, buds: (boss.heads || []).filter(h => h.cut > 0 && h.cut < 0.45).length, back: (boss.heads || []).filter(h => !h.cut).length});
const TELLS = {biteWarn: 'hydra-rear', sweepWarn: 'hydra-rear', beamWarn: 'hydra-beam-charge', rainWarn: 'rook-tell-rain', stoop: 'hydra-inhale'}, WINDUP = ['rook-windup', 'rook-windup-2', 'rook-windup-3']; // one take for each part of the fight
export function hearBoss({now, o, at, loop, loops}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0);
  if (b.awake && !c.awake && boss.mode !== 'fallen') big('hydra-wake');
  if (b.mode !== c.mode) {
    if (b.mode === 'roar' && b.phase === c.phase) big('hydra-roar'); if (TELLS[b.mode]) big(TELLS[b.mode], 0.9); if (b.mode === 'beatWarn') big(WINDUP[boss.phase - 1], 0.9);
    if (b.mode === 'beam') big('hydra-beam'); if (b.mode === 'fallen') big('hydra-gate');
    if (c.mode === 'roar' && b.mode !== 'fallen' && b.phase > 1) big('hydra-roar', 0.9); // changed, and proud of it
  }
  if (mine.stabbed && !was.stabbed) big('hydra-bite', 0.9); if (b.slammed && !c.slammed) big('hydra-gust');
  if (now.rocks > o.rocks) big('hydra-thorns', 0.9); for (const r of was.falling) if (!rocks.includes(r)) at('feather-land', r.goal ?? p.x, 0.7);
  if (mine.swept && !was.swept) big('hydra-sweep'); if (mine.sucked && !was.sucked) big('rook-upfall', 0.8); if (b.phase > c.phase) big('hydra-shift-' + b.phase);
  if (mine.cuts > was.cuts) big('hydra-cut'); if (mine.sprouts > was.sprouts) big('hydra-sprout', 0.7); if (mine.buds > was.buds) big('hydra-bud', 0.8); // you hear the time run out
  if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('hydra-reel');
  loop('hydra-beam-loop', state === 'play' && boss.mode === 'beam' ? 0.7 * Math.max(0, 1 - Math.abs(bx - p.x) / 900) : 0);
  loop('rook-breath-loop', state === 'play' && boss.breathing && boss.mode !== 'fallen' ? 0.4 * Math.max(0, 1 - Math.abs(bx - p.x) / 700) : 0); loops['rook-breath-loop']?.rate?.(0.95 + boss.phase * 0.05); // you hear it exactly as long as the heads hold still
}
