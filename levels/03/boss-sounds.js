// The sounds of the Gate Rook (ElevenLabs). core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
// Its wing strokes in flight, in seconds after it takes off (view/rook-motion.js: flight, injured). The sound starts a little earlier, so that it is loudest with the stroke.
const STROKES = [[0.38, 1.04, 1.70, 2.54, 3.195, 3.66], [0.348, 0.93, 1.50, 2.065, 2.63, 3.18, 3.65]], stroke = () => boss.mode === 'fly' ? STROKES[boss.arm ? 0 : 1].filter(t => TUNE.boss.fly - boss.t > t - 0.2).length : 0;
export const seeBoss = () => ({beat: stroke(), falling: [...rocks], dive: boss.dive > 0, swept: boss.swept > 0, sucked: rocks.some(r => r.up), stabbed: boss.stabbed > 0});
// Louder in each part of the fight: the take for this part, or the last one before it. [part 1, part 2, part 3]
const three = n => [n, n + '-2', n + '-3'], TAKES = {'rook-feathers': ['rook-feathers', 'rook-feathers-2', 'rook-feathers-2']}, flies = m => m === 'hop' || m === 'fly', TELLS = {stabWarn: 'rook-tell-stab', rainWarn: 'rook-tell-rain'};
export function hearBoss({now, o, at, loop, loops}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0), part = (n, g) => big((TAKES[n] || three(n))[boss.phase - 1], g);
  if (mine.beat > was.beat) at('rook-wing', bx, 0.9); if (b.awake && !c.awake && boss.mode !== 'fallen') big('rook-wake');
  if (b.mode !== c.mode) {
    if (b.mode === 'roar') part('rook-roar', b.phase > c.phase ? 0.7 : 1); if (TELLS[b.mode]) big(TELLS[b.mode]); else if (/Warn$/.test(b.mode)) part('rook-windup', 0.9); if (b.mode === 'stoop') big('rook-stoop', 0.9);
    if (flies(b.mode)) big('rook-takeoff'); if (flies(c.mode) && b.mode !== 'fallen') part('rook-land'); if (b.mode === 'fallen') big('rook-fall');
  }
  if (mine.stabbed && !was.stabbed) part('rook-stab', 0.9); if (b.slammed && !c.slammed && !flies(c.mode)) part('rook-gust'); if (!b.arm && c.arm) big('rook-wing-break');
  if (now.rocks > o.rocks) { if (flies(b.mode)) big('rook-feathers', 0.35); else part('rook-feathers', 0.9); } for (const r of was.falling) if (!rocks.includes(r)) at('feather-land', r.goal ?? p.x, 0.7);
  if (mine.dive && !was.dive) big('rook-dive'); if (mine.swept && !was.swept) big('rook-sweep'); if (mine.sucked && !was.sucked) big('rook-upfall', 0.8); if (b.phase > c.phase) big('rook-shift-' + b.phase);
  if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('rook-heart-hit');
  loop('rook-breath-loop', state === 'play' && boss.breathing && !b.shut && boss.mode !== 'fallen' ? 0.4 * Math.max(0, 1 - Math.abs(bx - p.x) / 700) : 0); loops['rook-breath-loop']?.rate?.(0.95 + boss.phase * 0.05); // you hear it exactly as long as the turbine can be shot
}
