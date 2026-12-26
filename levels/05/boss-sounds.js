// The sounds of the Net Kraken: each attack has its own in each part of the fight (Arnaud, 2026-12-24). core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before.
export const seeBoss = () => ({inks: rocks.length, phase: boss.phase, hits: boss.hits});
export function hearBoss({now, o, a, at}) {
  const b = now.boss, c = o.boss, bx = boss.x, inks = now.own.inks, big = (n, g = 1, q) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0, q);
  if (inks < o.own.inks) at('ink-splat', p.x, 0.7);
  if (b.awake && !c.awake && boss.mode !== 'fallen') big('kraken-roar', 1.1, {rate: 0.85});
  if (b.mode !== c.mode) {
    if (b.mode === 'roar') big(['', 'kraken-roar', 'k-rip', 'k-wail'][b.phase], 1.1); if (b.mode === 'roar' && b.phase === 2) big('k-lift', 1.1);
    if (b.mode === 'dash') big('k-rush'); if (b.mode === 'press') big('k-press'); if (b.mode === 'plant') big(b.phase === 3 ? 'k-pillar' : 'k-plant'); if (b.mode === 'climb' && b.phase === 1) big('kraken-rise');
    if (/Warn$/.test(b.mode)) { const folds = b.mode === 'inkWarn' && b.phase === 3; big(folds ? 'k-fold' : b.mode === 'inkWarn' ? 'k-gulp' : 'k-tense', 0.9, {rate: folds ? 1 : (b.mode === 'sweepWarn' ? 0.82 : 1.04) - 0.07 * (b.phase - 1)}); }
    if (c.mode === 'climb' && b.phase === 1 && b.mode !== 'fallen') { big('tide-out', 0.8); big('splash', 1, {rate: 0.7}); } if (b.mode === 'fallen') big('kraken-fall', 1.2);
  }
  if (a.slam) big(b.phase > 1 ? `k-slam-${b.phase}` : 'kraken-slam'); if (a.sweep && b.mode !== 'dash') big(`k-sweep-${b.phase}`);
  if (inks > o.own.inks) big(b.mode === 'climb' ? 'k-spit' : `k-ink-${b.phase}`);
  if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('kraken-hurt');
}
