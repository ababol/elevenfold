// The sounds of the Long Whisker. Every move has its own sound in each of the three phases, boss-<move>-<phase>, and each warning (-tell) says which move comes. core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
const TELL = /^(lash|spit|suck|wash|rake|lamp|drop|inhale|paint|bolt)Warn$/, SAYS = /^(roar|lash|spit|suck|gulp|rise|rake|lamp|inhale|swallow|pour)$/;
export const seeBoss = () => ({falling: [...rocks], arm: boss.arm, strokes: strokes.length});
export function hearBoss({now, o, at}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0), own = n => big(`boss-${n}-${boss.phase}`);
  if (b.awake && !c.awake && boss.mode !== 'fallen') own('rise');
  if (b.mode !== c.mode) { const tell = TELL.exec(b.mode); if (tell) own(tell[1] + '-tell'); else if (SAYS.test(b.mode)) own(b.mode); if (b.mode === 'fallen') big('whisker-fall'); }
  if (now.waves > o.waves && b.mode !== 'rise') own(b.mode === 'paint' ? 'paint' : 'wash'); if (b.mode === 'lying' && c.mode === 'drop') own('drop'); if (mine.strokes > was.strokes) own('bolt');
  if (!mine.arm && was.arm) big('enemy-death-big'); for (const r of was.falling) if (!rocks.includes(r)) at('arrow-splash', r.goal ?? p.x, 1);
  if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('pearl-hit');
}
