// The sounds of the Binding Griffin. core/sound.js calls seeBoss for every picture and gives hearBoss what was there now and one picture before (now.own and o.own are what seeBoss returned).
const SAYS = {stampWarn: 'g2-stamp-warn', foldWarn: 'g2-fold-warn', blade: 'g2-blade', unfold: 'g2-unfold', flockWarn: 'g2-flock-warn', clawWarn: 'g3-claw-warn', stabWarn: 'g3-stab-warn'}; // every movement has its own sound, as long as the movement itself (25 December 2026)
const dives = new WeakSet();
export const seeBoss = () => ({falling: [...rocks], sewing: mobs.some(m => m.mode === 'sew'), cranes: shots.filter(s => s.crane && !s.gone).length, swept: boss.swept > 0, quilled: boss.quilled > 0, blown: boss.blown > 0, open: beakOpen()});
export function hearBoss({now, o, a, at, loop}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0), own = n => `g${b.phase}-${n}`; // each attack sounds different in each phase (Arnaud, 24 December 2026)
  if (b.awake && !c.awake && b.mode !== 'fallen') big('griffin-wake'); else if (b.phase > c.phase) big('phase-' + b.phase);
  if (b.mode !== c.mode) {
    const say = SAYS[b.mode]; if (say) big(say, /Warn$/.test(b.mode) ? 1.35 : 1);
    if (b.mode === 'turnWarn') big('griffin-wing', 0.8); if (b.mode === 'sweepWarn') big('griffin-growl', 0.9); if (b.mode === 'gustWarn') big('griffin-growl', 0.9); if (b.mode === 'quillWarn') big('griffin-rattle', 0.9); if (b.mode === 'pounceWarn') big(b.phase === 3 ? 'g3-roar' : 'griffin-crouch', 0.9);
    if (b.mode === 'pounce') big(b.phase === 1 ? 'griffin-leap' : own('leap')); if (b.mode === 'fallen') big('griffin-end');
  }
  if (a.page && b.awake) big(own('turn')); if (mine.swept && !was.swept) big(own('claw')); if (b.slammed && !c.slammed) big(own('land')); if (mine.blown && !was.blown) big('griffin-wing', 1.4); if (mine.quilled && !was.quilled) big(own('quills')); for (const r of was.falling) if (!rocks.includes(r)) at('quill-land', r.goal ?? p.x, 0.6);
  for (const s of shots) if (s.crane && !dives.has(s) && s.age > 0.55 + s.i * 0.12) { dives.add(s); at('crane-dive', s.x, 0.8); } // each crane, when it turns down towards her
  if (b.hits > c.hits || b.phase > c.phase || b.mode === 'fallen' && c.mode !== 'fallen') big('beak-crack'); loop('beak-loop', state === 'play' && b.awake && mine.open && /^(idle|stab)$/.test(b.mode) ? 0.25 * Math.max(0, 1 - Math.abs(bx - p.x) / 700) : 0); // you hear it exactly as long as the beak can be hit
}
