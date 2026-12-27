// The sounds of the Root Hydra (ElevenLabs, made for the boss before it). core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
export const seeBoss = () => ({falling: [...rocks], swept: boss.mode === 'sweep', sucked: rocks.some(r => r.up), stabbed: boss.stabbed > 0, cuts: boss.cuts || 0, back: boss.heads ? boss.heads.filter(h => !h.cut).length : 3});
const three = n => [n, n + '-2', n + '-3'], TAKES = {'rook-feathers': ['rook-feathers', 'rook-feathers-2', 'rook-feathers-2']}, TELLS = {biteWarn: 'rook-tell-stab', rainWarn: 'rook-tell-rain'}; // one take for each part of the fight
export function hearBoss({now, o, at, loop, loops}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0), part = (n, g) => big((TAKES[n] || three(n))[boss.phase - 1], g);
  if (b.awake && !c.awake && boss.mode !== 'fallen') big('rook-wake');
  if (b.mode !== c.mode) {
    if (b.mode === 'roar') part('rook-roar', b.phase > c.phase ? 0.7 : 1); if (TELLS[b.mode]) big(TELLS[b.mode]); else if (/Warn$/.test(b.mode)) part('rook-windup', 0.9); if (b.mode === 'stoop') big('rook-stoop', 0.9);
    if (b.mode === 'hop') big('rook-takeoff'); if (c.mode === 'hop' && b.mode !== 'fallen') part('rook-land'); if (b.mode === 'fallen') big('rook-fall');
  }
  if (mine.stabbed && !was.stabbed) part('rook-stab', 0.9); if (b.slammed && !c.slammed && c.mode !== 'hop') part('rook-gust');
  if (now.rocks > o.rocks) part('rook-feathers', 0.9); for (const r of was.falling) if (!rocks.includes(r)) at('feather-land', r.goal ?? p.x, 0.7);
  if (mine.swept && !was.swept) big('rook-sweep'); if (mine.sucked && !was.sucked) big('rook-upfall', 0.8); if (b.phase > c.phase) big('rook-shift-' + b.phase);
  if (mine.cuts > was.cuts) big('rook-wing-break', 0.7); if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('rook-heart-hit');
  loop('rook-breath-loop', state === 'play' && boss.breathing && boss.mode !== 'fallen' ? 0.4 * Math.max(0, 1 - Math.abs(bx - p.x) / 700) : 0); loops['rook-breath-loop']?.rate?.(0.95 + boss.phase * 0.05); // you hear it exactly as long as the heads hold still
}
