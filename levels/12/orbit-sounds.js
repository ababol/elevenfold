// What only level 12 sounds like: the rings of light, the monsters' glass shields and the three forms of the dragon (ElevenLabs, sounds/orbit/). The shared sound.js plays all the rest.
//   seeBoss(): what to remember until the next picture. hearFirst: before the shared sounds. hearBoss: after them. a = what the rules asked for since the last picture; sing(name): a sound of the party, wherever you stand
const CRY = {1: {starWarn: 'comet-glass-whirl', lowWarn: 'comet-scrape'}, 2: {starWarn: 'comet-heat', lowWarn: 'comet-fire-breath', fallWarn: 'comet-wings', beamWarn: ''}, 3: {stare: 'comet-stare', inhale: 'comet-inhale', starWarn: 'comet-dark'}}; // before each attack one of its own (Arnaud, 2026-12-24: "great sound effect for each phase attack")
let songbook = []; export const sing = (name, gain = 1) => { songbook.push([name, gain]); if (songbook.length > 12) songbook.shift(); };
const nearby = (x, reach) => Math.max(0, 1 - Math.abs(x - p.x) / reach);
export const seeBoss = () => ({globe: other.globe, falling: [...rocks], arm: boss.arm});
export function hearFirst({now, o, a, at, loop}) {
  for (const [name, gain] of songbook) at(name, p.x, gain); songbook = []; loop('starlight-canal-loop', state === 'play' ? 0.16 : 0);
  if (a.block) { const shield = mobs.find(m => ['rat', 'sail', 'mantis'].includes(m.kind) && arrows.some(e => e.mode === 'loose' && Math.abs(e.x - m.x) < 45)); if (shield) { at('mantis-dial', shield.x, 0.8); a.block = 0; } }
  if (a.ring) at('ring-catch', p.x, 0.75); if (a.shine) at('ring-shine', p.x, 0.75); if (a.snap) at('comet-horns-break', p.x, 0.45); if (a.call) at('ring-call', p.x + Math.max(-200, Math.min(200, boss.x - p.x)), 0.9);
  const star = now.foeShots > o.foeShots && shots.filter(s => !s.ally).at(-1); if (star?.star) { at(star.sun ? boss.phase === 3 ? 'comet-black-star' : 'comet-sun-spit' : 'comet-spit', star.x, 0.6); o.foeShots = now.foeShots; }
}
let heart = 99; // seconds since the fall, in the last picture
export function hearBoss({now, o, a, at, loop}) {
  const age = mate && mate.free === null ? mate.age : 99; for (const [t, name, gain] of [[1.8, 'comet-tear', 0.5], [3.5, 'boss-slam', 0.45], [4.55, 'globe-shatter', 0.8]]) if (heart < t && age >= t && age < t + 0.5) at(name, mate.x, gain); heart = age; // its heart sinks and opens
  const b = now.boss, c = o.boss, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0);
  if (b.awake && !c.awake && boss.mode !== 'fallen') big('comet-wake');
  if (b.mode !== c.mode) { const F = b.phase; if (b.mode === 'roar') big(F === 1 ? 'comet-roar' : 'comet-ignite'); if (/Warn$/.test(b.mode) || b.mode === 'stare' || b.mode === 'inhale') { const cry = CRY[F][b.mode] ?? 'comet-windup'; if (cry) big(cry, 0.9); } if (b.mode === 'cross' || b.mode === 'low') big(F === 3 ? 'comet-charge' : 'comet-pass', 0.9); if (c.mode === 'fallWarn') big(F === 2 ? 'comet-fire-rain' : 'comet-stars', 0.8); if (b.mode === 'change' && F === 3) big('comet-roar'); if (b.mode === 'fallen') big('comet-fall'); }
  if (a.beamLoad) big('sun-beam-load', 1.5); if (a.beamFire) { const k = boss.beam?.kind || LEVEL.beam; big('sun-beam-' + k, k === 'sweep' ? 1.1 : 1.5); } // it drinks the sun, then fires
  if (a.shell) { big('comet-shell-burst'); setTimeout(() => big('comet-ignite'), 420); } if (a.crack) big('comet-tear'); if (a.cool) big('comet-quench'); if (a.swallow) big('comet-swallow'); if (now.own.globe && !o.own.globe) at('comet-curl'); if (a.fold || a.unfold) at('world-fold', p.x, 0.9);
  if (!now.own.arm && o.own.arm) big('comet-horns-break'); for (const r of o.own.falling) if (!rocks.includes(r)) at(r.fire ? 'fire-land' : 'star-land', r.goal ?? r.x ?? p.x, 0.7);
  if (b.hits > c.hits || b.phase > c.phase) { big('comet-eye-hit'); if (b.phase > 1 && c.phase > 1) big('comet-nape-hit', 0.8); } loop('comet-breath-loop', state === 'play' && awake() && boss.mode !== 'fallen' ? 0.3 * nearby(bx, 500) : 0);
}
