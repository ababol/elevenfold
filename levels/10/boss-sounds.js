// The sounds of the Binding Griffin. core/sound.js calls seeBoss for every picture and gives hearBoss what was there now and one picture before (now.own and o.own are what seeBoss returned).
const SAYS = {'s-stack': 'g2-stamp-warn', 's-hopWarn': 'griffin-crouch', 's-hop': 'g2-leap', 's-topple': 'g2-fold-warn', 's-rise': 'g2-unfold', 's-last': 'griffin-fall', stabWarn: 'g3-stab-warn'}; // every movement has its own sound (25 December 2026)
// Holding E at the open book turns its pages (view/book-pages.js). Each leaf is heard as it lifts, a little higher than the one before. LIFTS: how much of the hold is over by then (`starts` there, divided by 0.9).
const LIFTS = [0.02, 0.14, 0.26, 0.36, 0.45], lifted = () => { if (!gate?.open || state !== 'play' && state !== 'ending') return 0; const k = state === 'ending' ? 1 : Math.max(0, ...heroes().map(q => q.leave || 0)) / TUNE.leave; return LIFTS.filter(l => k > l).length; };
export const seeBoss = () => ({pages: lifted(), falling: [...rocks], sewing: mobs.some(m => m.mode === 'sew'), swept: boss.swept > 0, quilled: boss.quilled > 0, blown: boss.blown > 0, open: beakOpen(), beats: boss.beats || 0, books: (boss.drops || []).filter(d => d.done), out: boss.gone2?.length || 0});
export function hearBoss({now, o, a, at, loop}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0), own = n => `g${b.phase}-${n}`; // each attack sounds different in each phase (Arnaud, 24 December 2026)
  if (b.awake && !c.awake && b.mode !== 'fallen') big('griffin-wake'); else if (b.phase > c.phase) big('phase-' + b.phase);
  if (b.mode !== c.mode) {
    const say = SAYS[b.mode]; if (say) big(say, /Warn$/.test(b.mode) ? 1.35 : 1);
    if (b.mode === 'turnWarn') big('griffin-wing', 0.8); if (b.mode === 'sweepWarn') big('griffin-growl', 0.9); if (b.mode === 'gustWarn') big('griffin-growl', 0.9); if (b.mode === 'quillWarn') big('griffin-rattle', 0.9); if (b.mode === 'pounceWarn') big(b.phase === 3 ? 'g3-roar' : 'griffin-crouch', 0.9);
    if (b.mode === 'pounce') big(b.phase === 1 ? 'griffin-leap' : own('leap')); if (b.mode === 'fallen') big('griffin-end');
  }
  if (a.page && b.awake) big(own('turn')); if (mine.swept && !was.swept) big(own('claw')); if (b.slammed && !c.slammed) big(own('land')); if (mine.blown && !was.blown) big('griffin-wing', 1.4); if (mine.quilled && !was.quilled) big(own('quills')); for (const r of was.falling) if (!rocks.includes(r)) at('quill-land', r.goal ?? p.x, 0.6);
  if (b.phase === 2) { if (mine.beats > was.beats) big('griffin-wing', 1.3); for (const d of mine.books) if (!was.books.includes(d)) at('g2-land', d.x, 0.5); if (mine.out > was.out) big('g2-turn', 1.1); } // the beat of its wings, each book that lands, each one knocked out
  if (mine.pages > was.pages) at('page-turn', gate.x, 0.5, {rate: 0.86 + mine.pages * 0.045}); if (was.pages && !mine.pages && state === 'play') at('page-turn', gate.x, 0.4, {rate: 0.8}); // she let go: they fall back
  if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('beak-crack'); loop('beak-loop', state === 'play' && b.awake && mine.open && /^(idle|stab)$/.test(b.mode) ? 0.25 * Math.max(0, 1 - Math.abs(bx - p.x) / 700) : 0); // you hear it exactly as long as the beak can be hit
}
