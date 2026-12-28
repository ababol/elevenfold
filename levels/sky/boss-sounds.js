// The sounds of Zeus: each thing he does has its own (Arnaud, 2026-12-24, for all bosses). core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before.
const CUES = {windup: 'z-reach', stuck: 'k-slam', shake: 'k-pop', gulp: 'z-inhale', laugh: 'z-laugh', feel: 'z-reach', slap: 'k-slap', sway: 'z-reach', wipe: 'k-sweep', dizzy: 'k-ow', fallen: 'z-fall'};
/** Zeus pulls at his stuck fist again and again, and his laugh sends lightning through his curls one after the other: how often so far */
export const seeBoss = () => ({tugs: boss.mode === 'stuck' ? 1 + Math.floor(kingAge(boss) / TUNE.boss.tug) : 0, curls: boss.mode === 'laugh' ? Math.min(3, 1 + Math.floor(kingAge(boss) / 0.39)) : 0, zaps: boss.zaps || 0});
export function hearBoss({now, o, at}) {
  const b = now.boss, c = o.boss, big = (n, g = 1, q) => at(n, p.x + Math.max(-240, Math.min(240, boss.x - p.x)), Math.abs(boss.x - p.x) < 900 ? g : 0, q); // he is so big that he is heard from everywhere on his road
  if (b.mode !== c.mode) {
    const name = b.mode === 'roar' ? c.mode === 'roam' ? 'z-wake' : 'z-rise' : b.mode === 'dizzy' && !boss.scored || b.mode === 'shake' && b.phase > 1 ? 'z-dazed' : CUES[b.mode];
    if (name) big(name, 1.05);
  }
  if (now.own.tugs > o.own.tugs && now.own.tugs > 1) big('k-strain', 0.95);
  if (now.own.curls > o.own.curls) big('k-curl', 0.9, {rate: 1.2 - now.own.curls * 0.12});
  if (now.own.zaps > o.own.zaps) big('k-curl', 1);
  if ((b.hits > c.hits || b.phase > c.phase) && c.phase < 3) { big('k-sun', 1.1); big('z-hurt', 0.9); }
}
