// The sounds of the Wintering House, its dome and the zeppelin. core/sound.js calls seeBoss for every picture and gives this file what was there now and one picture before (now.own and o.own are what seeBoss returned).
import {endSounds, pitch} from './view/ending/voice.js';
export const seeBoss = () => ({globe: globe ? {stage: globe.stage, t: globe.t, season: globe.season, morph: globe.morph || 0} : null, up: roots.filter(r => r.up).length, stuck: shards.filter(s => s.mode === 'stuck').length});
export function hearBoss({now, o, a, at, loop, loops}) {
  endSounds(at, loop); loops['ship-engine-loop']?.rate(pitch());
  const b = now.boss, c = o.boss, bx = boss.x, big = (n, g = 1) => at(n, p.x + Math.max(-260, Math.min(260, bx - p.x)), Math.abs(bx - p.x) < 900 ? g : 0);
  if (b.awake && !c.awake && boss.mode !== 'fallen') big('boss-wake'); if (b.mode !== c.mode) { // Every attack has its own sound, and another one in each part of the fight (Arnaud, 2026-12-24; made with ElevenLabs).
    const part = boss.phase; if (b.mode === 'roar') big('boss-roar-' + 'abc'[part - 1]); const up = {slamWarn: 'boss-up-slam-' + part, rockWarn: 'boss-up-rock-' + Math.max(2, part), fireWarn: 'boss-up-fire', wallWarn: 'boss-up-wall', callWarn: 'boss-cry-' + part}[b.mode]; if (up) big(up); if (b.mode === 'fallen') { big('boss-shatter', 1.1); if (now.own.globe) big('globe-shatter'); } }
  { const g = now.own.globe, h = o.own.globe; if (g?.stage === 'turn') { if (g.t >= GLOBE.grow && (!h || h.t < GLOBE.grow)) big('globe-close', 1.2); if (h && h.stage !== 'turn') big('boss-roar-c'); if (g.morph > 0 && !(h?.morph > 0)) at('globe-turn', p.x, 1.3); if (h && g.season !== h.season) big(g.season === 2 ? 'boss-roar-spring' : 'boss-roar-autumn'); if (!g.air && h?.air) big('boss-slam-heavy', 0.8); } if (now.own.up > o.own.up) at('root-burst', roots.findLast(r => r.up)?.x, 0.8); if (now.own.stuck > o.own.stuck) at('boss-slam-ice', p.x, 0.6); }
  if (c.arm && !b.arm) big('boss-arm-off'); if (c.onTop > TUNE.boss.topTime - 0.1 && !b.onTop && p.thrown > 0) big('boss-shrug');
  if (b.slammed && !c.slammed) big(c.mode === 'wallWarn' ? 'boss-wall-blow' : ['boss-slam-ice', 'boss-slam-heavy', 'boss-slam-fire'][boss.phase - 1], 1.1); if (now.waves > o.waves) big('boss-wave', 0.6);
  if (b.fires > c.fires) big('boss-spit'); if (now.rocks - b.fires > o.rocks - c.fires) big('boss-hurl'); if (b.fires < c.fires) at('boss-fire-land', p.x, 0.8); if (now.rocks - b.fires < o.rocks - c.fires) at('boss-rock-break', p.x, 0.7);
  if (b.step !== c.step && b.mode !== 'fallen') big('boss-step', 0.55);
  if (b.hits > c.hits) big('boss-heart-hit'); if (b.awake && b.shut !== c.shut) big(b.shut ? 'boss-shut' : 'boss-open', 0.8); loop('boss-heart-loop', state === 'play' && b.awake && !b.shut && boss.mode !== 'fallen' && Math.abs(bx - p.x) < 500 ? 0.45 : 0); loops['boss-heart-loop']?.rate(0.9 + boss.phase * 0.15);
}
