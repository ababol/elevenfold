// The sounds of Old Barley. core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
// The fight on the loose stone: what is heard as each movement begins. run stops when the movement ends.
const LOOSE = {break: {one: 'barley-fury'}, rollWarn: {one: 'roller-fold'}, roll: {run: 'roller-roll'}, ride: {run: 'roller-roll', g: 0.45}, hopWarn: {one: 'barley-snort'}, dizzy: {one: 'barley-breath', two: 'barley-brake'}, storm: {one: 'whirlwind', two: 'barley-fury'},
  fistWarn: {one: 'barley-roar', g: 0.6}, scytheWarn: {one: 'giant-scythe'}, rainWarn: {one: 'barley-scrape'}, breathWarn: {one: 'giant-breath'}, bowed: {one: 'barley-breath', two: 'barley-snort'}, burst: {one: 'barley-fall', two: 'whirlwind'}};
// He sounds different in each part of the fight (Arnaud, 2026-12-24): these play on top of his own sounds. [part 1, part 2, part 3]
const PART = {chargeWarn: ['barley-scrape', 'barley-fury', 'giant-roar'], slamWarn: ['', 'roller-fold', 'giant-breath'], rockWarn: ['', 'barley-scrape', 'giant-scythe'], ploughWarn: ['barley-scrape', '', ''], charge: ['', 'roller-roll', 'whirlwind'], stamp: ['', 'roller-crash', 'giant-fist'], sheaf: ['', '', 'giant-sheaves']};
const SAYS = {roar: 'barley-roar', chargeWarn: 'barley-snort', slamWarn: 'barley-snort', rockWarn: 'barley-snort', brake: 'barley-brake', kneel: 'barley-kneel', fallen: 'barley-fall'};
let breath = 0, rush = null, under = null, before = performance.now(); // seconds until his next breath; the sounds of his charge
export const seeBoss = () => ({eye: boss.phase * 10 + boss.hits, phase: boss.phase, sheaves: [...rocks], reins: boss.reins?.filter(r => r).length || 0});
export function hearBoss({now, o, at}) {
  const b = now.boss, c = o.boss, mine = now.own, was = o.own, bx = boss.x, t = performance.now(), dt = Math.min(0.1, (t - before) / 1000); before = t;
  const big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0), part = (what, g = 1) => { const n = PART[what]?.[boss.phase - 1]; return n ? big(n, g) : null; };
  if (b.mode !== c.mode) {
    rush?.stop(0.15); under?.stop(0.25); rush = under = null; if (b.mode === 'charge') { rush = big('barley-charge'); under = part('charge'); } else part(b.mode);
    const loose = LOOSE[b.mode], say = SAYS[b.mode]; if (loose && stage.on) { if (loose.run) rush = big(loose.run, loose.g || 1); if (loose.one) big(loose.one, loose.g || 1); if (loose.two) big(loose.two, 0.7); }
    if (say) big(say, b.mode === 'roar' && mine.phase === was.phase && c.mode === 'kneel' ? 0.5 : /slam|rock/.test(b.mode) ? 0.6 : 1); if (c.mode === 'roam' && b.mode === 'roar') big('barley-breath', 0.6); breath = 1;
  }
  if (mine.phase > was.phase) { big('floor-loose'); if (boss.phase === 3) setTimeout(() => state === 'play' && big('giant-roar'), 2600); }
  if (b.mode === 'roam' && (breath -= dt) <= 0) { breath = 3.6 + Math.random() * 0.8; const d = Math.abs(bx - p.x); if (d < 1000) at('barley-breath', p.x + Math.sign(bx - p.x) * 200, 1.8 * (1 - d / 1000)); } // his breath reaches further than other sounds
  if (b.slammed && !c.slammed) { big('barley-stamp'); part('stamp'); } if (now.waves > o.waves) { big('boss-wave', 0.5); if (!stage.on) big('barley-throw', 0.9); }
  for (const r of rocks) if (!was.sheaves.includes(r)) { big('barley-throw', 0.9); part('sheaf'); } if (mine.phase === was.phase) for (const r of was.sheaves) if (!rocks.includes(r)) at('sheaf-land', r.x, 0.8);
  if (b.step !== c.step && !/charge|brake|fallen/.test(b.mode)) big('barley-step', 0.55); if (mine.eye > was.eye) big('barley-eye'); if (mine.reins < was.reins && b.mode !== 'fallen') big('rein-tear', 0.9);
}
