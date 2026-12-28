// The inhale turns into three descending peals, one per lock.
const sounds = {windup:'z-reach', stuck:'z-clap', shake:'z-tickle', gulp:'z-inhale', laugh:'z-laugh', feel:'z-charge', slap:'z-clap', dizzy:'z-dazed', fallen:'z-fall'};
export const seeBoss = () => boss.mode === 'laugh' ? Math.min(3, 1 + Math.floor(kingAge(boss) / .39)) : 0;
export function hearBoss({now, o, at}) {
  const b = now.boss, prev = o.boss;
  if (Math.abs(boss.x - p.x) > 900) return;
  const x = p.x + Math.max(-240, Math.min(240, boss.x - p.x));
  if (b.mode !== prev.mode) {
    const cue = b.mode === 'roar' ? prev.mode === 'roam' ? 'z-wake' : 'z-rise' : sounds[b.mode];
    if (cue) at(cue, x, 1);
  }
  if (b.hits > prev.hits || b.phase > prev.phase) at('z-hurt', x, .94);
  if (now.own > o.own) at('z-bolt', x, .8, {rate: 1.37 - now.own * .18});
}
