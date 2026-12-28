// Comb, thunder and the last little curl, from the hills sound bank.
const cues = {lift:'z-reach', sweep:'z-flick', comb:'z-knead', rain:'z-charge', shower:'z-tree', part:'z-inhale', peek:'z-yawn', ruffled:'z-tickle'};
export const seeBoss = () => boss.mode === 'fallen' ? +(boss.long - boss.crumble >= 5.34) : +(boss.mode === 'comb' && boss.t <= 1.1);
export function hearBoss({now, o, at}) {
  const b = now.boss, prev = o.boss;
  const x = p.x + Math.max(-240, Math.min(240, boss.x - p.x));
  if (b.mode !== prev.mode) {
    if (b.mode === 'roar') at(prev.mode === 'roam' ? 'z-wake' : 'z-rise', x, 1.08);
    else if (b.mode === 'fallen') at('z-fall', x, 1.12);
    else if (b.mode === 'spent') {
      at(b.phase === 2 ? 'z-bolt' : 'z-clap', boss.spot, 1.1);
      at(b.phase === 2 ? 'z-crackle' : 'poof', boss.spot, .82);
    } else if (cues[b.mode]) at(cues[b.mode], x, .84);
  }
  if (now.own && !o.own) at(b.mode === 'fallen' ? 'cloud-pop' : 'z-charge', x, .83);
  if (b.hits > prev.hits || b.phase > prev.phase || b.mode === 'fallen' && prev.mode !== 'fallen') {
    at('z-hurt', x, .96); at('catch-chime', boss.cutX, .96);
  }
}
