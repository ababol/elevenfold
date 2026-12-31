// The sounds of the level. The rules only know small beeps: those are switched off here, and the real sounds are played by watching what changed since the last frame.
import {createSounds} from './sounds/sounds.js';
import * as OWN from './own.js';
import {PHONE} from './view/mat.js';
export const sound = {get box() { return box; }}; let eyeVoice = null, box = null, was = null, loops = {}, draw = null, steps = 0, asked = {};
const HEAR = 520; // how far away something can still be heard, in rules px
const at = (name, x = p.x, gain = 1, o = {}) => { const d = x - p.x, far = Math.abs(d) / HEAR; if (!box || !soundOn || far > 1) return null; if (window.KEEP) (window.heard ||= {})[name] = (window.heard[name] || 0) + 1; return box.play(name, {pan: Math.max(-0.8, Math.min(0.8, d / 420)), gain: gain * (1 - far) ** 1.4, ...o}); };
const loop = (name, gain, o) => { if (gain > 0.02 && soundOn) { loops[name] ? loops[name].gain(gain) : loops[name] = box.play(name, {gain, fade: 0.6, ...o}); if (!box.list[name] || !loops[name].stop) delete loops[name]; } else if (loops[name]) { loops[name].stop(0.5); delete loops[name]; } };
// The beeps of the rules become notes for hear(): asked.name = how often since the last frame.
window.tone = () => {}; for (const k of Object.keys(sfx)) sfx[k] = () => { asked[k] = (asked[k] || 0) + 1; };
// OWN.BANK: a folder with the level's own sounds next to the shared ones. One that says `replaces` is only an own take of a shared sound.
export async function startSounds(audio) {
  if (box) return; const bank = folder => createSounds(audio, {gain: 0.5, spare: PHONE, base: new URL(folder, import.meta.url).href}), all = await bank('./sounds/'); if (!OWN.BANK) { box = all; return; }
  const own = await bank(OWN.BANK); box = {bus: all.bus, list: {...all.list, ...own.list}, play: (n, o) => own.list[n] ? own.play(n, o) : all.play(n, o), volume(v) { all.volume(v); own.volume(v); }};
}
const see = () => ({trip: trip && (trip.mode === 'go' && trip.t > 0.62 ? 'in' : trip.mode), hp: p.hp, orb: orb.mode, knocks: EYE.knocks.filter(k => beamLit() >= k).length, arrows: p.arrows, ground: p.ground, vy: p.vy, dodge: p.dodge > 0, missed: p.missed > 0, aim: !!p.aim, coins: run.coins, state, part: clock.part, bloody: !!clock.bloody, stage: town.stage, build: town.build, hall: town.hall.hp, open: rifts.filter(r => r.open).length, riftHp: rifts.map(r => r.hp), units: units.length, folk: folk.length, jobs: jobs.length, cut: trees.map(t => t.cut), doors: town.walls.map(w => !!w.open), chests: chests.filter(c => c.open).length, purse: folk.map(f => f.job === 'farmer' ? f.coins || 0 : 0),
  follow: units.some(u => u.follow), waves: waves.length, rocks: rocks.length, own: OWN.seeBoss?.(), embers: embers.length, mobs: new Set(mobs), walls: town.walls.map(w => w.hp), boss: {mode: boss.mode, hits: boss.hits, phase: boss.phase, shut: boss.shut > 0 && !(boss.open > 0), arm: boss.arm, onTop: boss.onTop, fires: rocks.filter(r => r.fire).length, step: Math.floor(boss.step * 0.05 / 2.6), hp: boss.hits, awake: awake(), slammed: boss.slammed > 0}, stuck: arrows.filter(a => a.mode === 'stuck' || a.mode === 'planted').length, foeShots: shots.filter(s => !s.ally).length, allyShots: shots.filter(s => s.ally).length, bolts: shots.filter(s => s.pierce).length});
const known = new WeakMap();
// The catapult, its fire and the mounted knights (rules/siege.js). The moments fit the moves of the models.
const nearby = (list, reach = HEAR) => list.reduce((a, o) => Math.max(a, (1 - Math.min(1, Math.abs(o.x - p.x) / reach)) ** 1.4), 0);
function siege() {
  if (stand) {
    const Q = stand, k = known.get(Q) || {}, puts = Q.clip === 'stack' ? piled() : 0, again = Q.clip !== k.clip || Q.t < k.t; known.set(Q, {clip: Q.clip, t: Q.t, puts, lit: Q.lit});
    if (again && Q.clip === 'loose') at('siege-fire', Q.x, 0.8); if (again && Q.clip === 'load') at('siege-load', Q.x, 0.7); if (again && Q.clip === 'pack') at('siege-fold', Q.x, 0.8); if (again && Q.clip === 'unpack') at('siege-set', Q.x, 0.8); if (puts > (k.puts || 0)) at('siege-stack', Q.x, 0.8); if (Q.lit !== null && (k.lit ?? null) === null) { if (Q.from < SIEGE.pile) setTimeout(() => at('siege-light-fast', Q.x, 0.9), 450); else at('siege-light', Q.x, 0.9); }
  }
  loop('siege-roll-loop', state === 'play' && stand && (stand.clip === 'roll' || stand.clip === 'haul') ? nearby([stand]) * 0.7 : 0); // on the road
  for (const h of hits) if (!known.has(h)) { known.set(h, 1); at('siege-stone-hit', h.x, 0.8); } for (const f of fires) if (!known.has(f)) { known.set(f, 1); at('siege-burst', f.x, 0.9); } loop('siege-burn-loop', state === 'play' ? nearby(fires.filter(f => f.age > 0.4 && f.age < SIEGE.fire - 0.6)) * 0.8 : 0);
  let caught = 0; for (const m of mobs) { const on = m.fire > 0; if (on && !burning.has(m) && caught++ < 2) at('siege-catch', m.x, 0.6); on ? burning.add(m) : burning.delete(m); }
  // The mounted knights: the call before the charge, the gallop, the lance and the hooves. jab, stomp: seconds in the sound file until it lands (sounds.json)
  const riders = units.filter(u => u.kind === 'rider'); for (const u of riders) {
    const k = known.get(u) || {}, blow = u.mode === 'blow' ? u.count : 0; known.set(u, {strike: u.strike, mode: u.mode, blow}); if (u.strike > 0 && !(k.strike >= u.strike)) setTimeout(() => at('rider-strike', u.x, 0.8), 98);
    if (u.mode === 'rear' && k.mode !== 'rear') at('rider-rear', u.x, 0.9); if (blow && blow !== k.blow) setTimeout(() => at('rider-' + u.blow, u.x, u.blow === 'jab' ? 0.6 : 0.8), Math.max(0, RIDER.blows[u.blow].hit - LANDS[u.blow]) * 1000);
  }
  const charge = nearby(riders.filter(u => u.mode === 'charge')), ride = nearby(riders.filter(u => u.mode === 'go')); loop('rider-charge-loop', state === 'play' ? charge * 0.9 : 0); loop('rider-gallop-loop', state === 'play' ? ride * 0.5 : 0); loops['rider-gallop-loop']?.rate?.(riders.some(u => u.mode === 'go' && !u.trot) ? 0.913 : 0.7);
}
const LANDS = {jab: 0.2, stomp: 0.15};
const burning = new WeakSet();
// The red moon's elite (rules/redmoon.js). elite-own-wind and elite-own-hit are the two sounds of its own attack, in each level's bank: the first ends as the attack begins to hurt (or begins `from` seconds into the attack, sounds.json), the second is heard for each blow of it. A second attack brings its own two (`sound` in its rule).
function elite(m, k) {
  const BIG = bigOf(m), own = BIG.sound && box?.list[BIG.sound + '-hit'] ? BIG.sound : 'elite-own';
  if (m.mode !== k.mode) { const name = {arrive: 'elite-roar', warn: 'elite-wind', act: 'enemy-slam'}[m.mode]; if (name) at(name, m.x, m.mode === 'warn' ? 0.45 : 0.9); }
  if (m.hp < k.hp) at('enemy-hurt', m.x, 0.7);
  const on = m.at !== undefined, blows = on && k.on && m.at >= k.at ? k.blows : new Set(); if (k.on && (!on || m.at < k.at)) k.wind?.stop?.(0.12);
  let wind = blows === k.blows ? k.wind : null; const W = box?.list[own + '-wind'];
  if (on && !wind && m.at < BIG.firstHit && m.at >= (W?.from ?? Math.max(0, BIG.firstHit - W?.ms[0] / 1000 || 0))) wind = at(W ? own + '-wind' : 'elite-wind', m.x, 0.9) || true;
  if (on) for (const d of BIG.danger(m.at, m.spots)) if (!blows.has(d.n)) { blows.add(d.n); at(box?.list[own + '-hit'] ? own + '-hit' : 'elite-slam', xOf(m, d.z), 0.9); }
  if (m.mode === 'stun' && k.mode === 'special' && !on && k.at < Math.min(BIG.until, BIG.time) - 0.1) at('elite-slam', m.x, 0.9); // it ran into a wall
  known.set(m, {mode: m.mode, hp: m.hp, on, at: m.at, blows, wind});
}
export function hear(dt) {
  if (!box || window.hush) { asked = {}; was = null; window.hush = false; return; } const a = asked, now = see(), o = was; asked = {}; was = now; if (!o || state === 'ready' || state === 'paused') { for (const k in loops) loop(k, 0); eyeVoice?.stop(0.2); eyeVoice = null; return; }
  const day = clock.part === 'day' || clock.part === 'dusk'; const [light, dark] = [OWN.AIR?.day || 'day-loop', OWN.AIR?.night || 'night-loop'], air = state === 'play' ? day ? 0.35 : 0.4 : 0; loop(light, day || light === dark ? air : 0); if (light !== dark) loop(dark, day ? 0 : air); /* one name for both is asked for once: twice would stop and start it in every picture, which buzzes like a motor */ OWN.hearFirst?.({now, o, a, at, loop, loops});
  // Sella
  if (now.aim && !o.aim && p.arrows) draw = at('bow-draw', p.x, 0.5); if (a.shoot) { draw?.stop(); draw = null; at('bow-shot', p.x, 0.9); } if (a.empty) at('no-arrows', p.x, 0.7); if (a.short) at('buy-fail', p.x, 1.1); if (a.bought) at('buy-done', p.x, 1); if (a.jump) at(o.ground ? 'jump' : 'double-jump', p.x, 0.6); if (a.dodge) at('dodge', p.x, 0.8);
  if (now.missed && !o.missed) at('catch-miss', p.x, 0.6); if (a.caught && now.boss.hits === o.boss.hits) { at('arrow-catch'); at('catch-chime', p.x, 0.8); } if (a.hurt && state !== 'dead') at('hurt'); if (now.state === 'dead' && o.state !== 'dead') at('sella-down'); if (now.hp > o.hp && o.state === 'play') at('heal', p.x, 0.8);
  if (now.ground && !o.ground && o.vy > 160) at('land', p.x, Math.min(1, o.vy / 500)); if (p.ground && Math.abs(p.vx) > 20) { steps += Math.abs(p.vx) * dt * 0.05; if (steps > 1.05) { steps = 0; at(OWN.STEP || (inTown(p.x) && Math.abs(p.x) < 4000 && town.stage > 1 || p.y < 300 ? 'step-stone' : inTown(p.x) && town.stage === 1 ? 'step-wood' : 'step-grass'), p.x, 0.35); } } else steps = 0.8;
  if (now.arrows > o.arrows && a.pick) at('arrow-pickup', p.x, 0.6); if (now.stuck > o.stuck) { const q = arrows.filter(e => e.mode === 'stuck' || e.mode === 'planted').at(-1); at('arrow-ground', q?.x, 0.55); } if (a.block) at(awake() && Math.abs(boss.x - p.x) < 260 ? 'boss-armour' : 'arrow-blocked', p.x, 0.8);
  if (now.coins > o.coins) at('coin', p.x, 0.7); if (now.coins < o.coins && a.coin) { const n = Math.min(6, o.coins - now.coins); for (let i = 0; i < n; i++) setTimeout(() => at('coin-pay', p.x, 1), i * 85); } if (now.chests > o.chests) at('chest'); else if (a.loot && now.open === o.open) at('loot');
  // the town
  if (now.jobs > o.jobs) { const x = jobs.at(-1)?.x; setTimeout(() => at('build-start', x, 0.6), a.bought ? 450 : 0); } let blows = 0; for (const f of folk) { if (f.hits > (known.get(f) || 0)) { blows++; if (f.mode === 'chop') at('tree-chop', f.x, 0.9); else at('hammer', f.x, 0.75); } known.set(f, f.hits || 0); } if (a.hammer && !blows && now.jobs === o.jobs) at('hammer', 0, 0.45); // each builder's own blow, when it lands
  if (now.stage > o.stage) at('build-start'); if (o.build > 0 && now.build <= 0) at('town-grow', 0, 1); if (a.build && now.stage === o.stage) at('build-done', p.x, 0.8); now.cut.forEach((c, i) => { if (c && !o.cut[i]) at('tree-fall', trees[i].x, 1); });
  if (now.units > o.units) { const u = units.at(-1); at('recruit', u.x, 0.9); if (u.kind === 'rider') setTimeout(() => at('rider-bought', u.x, 0.8), 650); } siege(); if (now.folk > o.folk) at('villager-join', p.x, 0.8); if (now.folk === o.folk) folk.forEach((f, i) => { if (now.purse[i] > o.purse[i]) at('crop', f.x, 0.6); });
  if (a.slash) { const u = units.filter(u => u.mode === 'slash').sort((x, y) => Math.abs(x.x - p.x) - Math.abs(y.x - p.x))[0]; if (u) at('enemy-swing', u.x, 0.45); }
  if (now.allyShots > o.allyShots && a.troop) { const s = shots.filter(s => s.ally).at(-1); at('troop-shot', s.x, 0.5); }
  town.walls.forEach((w, i) => { if (w.open && !o.doors[i]) at('bow-draw', w.x, 0.55); if (!w.open && o.doors[i] && w.hp > 0) at('arrow-ground', w.x, 0.4); if (w.hp < o.walls[i]) at(w.hp <= 0 ? 'wall-break' : 'wall-hit', w.x, 0.8); }); if (now.hall < o.hall) at('hall-hit', p.x, 0.8);
  // the travel portal (ElevenLabs, asked by Arnaud, 2026-12-25): the door opens, you step through while the light grows, it shuts behind you at the other end
  if (now.trip !== o.trip && now.trip) at({go: 'gate-open', in: 'gate-enter', back: 'gate-arrive'}[now.trip], p.x, 1);
  if (now.part !== o.part || now.bloody && !o.bloody) { if (now.part === 'night') at(clock.bloody ? 'red-moon' : 'night-falls'); if (now.part === 'day') at('dawn'); } else if (a.horn && !a.kill) at('raid-horn');
  // enemies. OWN.VOICES: a level's own sounds for a kind of monster: warn, act (cut: it stops with the movement), hurt, down, holds (takes an arrow), step and stride
  let wings = 0; for (const m of mobs) { if (m.elite) { elite(m, known.get(m) || {}); continue; } const k = known.get(m) || {}, T = MOBS[m.kind], B = OWN.VOICES?.[m.kind] || {}, mem = {mode: m.mode, hp: m.hp, run: m.walked || 0, hop: m.hop, holds: m.holds, voice: k.voice}; known.set(m, mem); if (k.voice && m.mode !== k.mode) { k.voice.stop(0.12); mem.voice = null; } if (!o.mobs.has(m)) at('enemy-spawn', m.x, 0.5); if (m.mode !== k.mode && k.mode) { if (m.mode === 'warn' || m.mode === 'aim') at(B.warn || 'enemy-warn', m.x, 0.8); if (m.mode === 'act') { const v = at(B.act || {leap: 'enemy-leap', swing: 'enemy-swing', sting: 'enemy-dart', charge: 'enemy-charge', slam: 'enemy-slam', lob: 'enemy-lob'}[T.does], m.x, 0.8); if (B.cut) mem.voice = v; } }
    if (m.hp < k.hp) at(B.hurt || 'enemy-hurt', m.x, 0.7); if (m.hop !== k.hop) at('dodge', m.x, 0.6); if (m.holds && !k.holds) at(B.holds || 'arrow-catch', m.x, 0.8); if (T.flies) wings = Math.max(wings, 1 - Math.abs(m.x - p.x) / 300); else if (Math.floor((m.walked || 0) / (B.stride || 0.6)) !== Math.floor((k.run || 0) / (B.stride || 0.6)) && Math.abs(m.x - p.x) < 200 && !(B.cut && m.mode === 'act')) at(B.step || 'enemy-step', m.x, B.step ? 0.3 : 0.22); }
  for (const m of o.mobs) if (!mobs.includes(m)) { known.get(m)?.voice?.stop(0.12); if (!m.dead) continue; at('arrow-hit', m.x, 0.6); at(m.elite ? 'elite-fall' : OWN.VOICES?.[m.kind]?.down || (MOBS[m.kind].hp > 3 ? 'enemy-death-big' : 'enemy-death'), m.x, 0.8); } loop('enemy-wings-loop', state === 'play' ? wings * 0.35 : 0); if (now.foeShots > o.foeShots) at('enemy-dart', shots.filter(s => !s.ally).at(-1)?.x, 0.6); if (now.embers < o.embers) at('seed-burst', p.x, 0.5);
  // the Eye: made of sounds the level already has, played at another speed
  if (orb.mode !== o.orb && o.orb) { const x = orb.x + Math.max(-300, Math.min(300, p.x - orb.x)); eyeVoice?.stop(0.25); eyeVoice = null; const name = {wake: 'eye-wake', charge: 'eye-charge', fire: 'eye-beam', spent: 'eye-spent', dark: 'eye-dark', idle: o.orb === 'spent' && 'eye-ready'}[orb.mode], v = name && at(name, x, 1, orb.mode === 'fire' && orb.on === 'boss' ? {rate: 0.72} : {}); /* for a boss the beam burns longer: slower, so that it lasts */ if (orb.mode === 'fire') eyeVoice = v; }
  if (now.knocks > o.knocks && (orb.on === 'boss' || orb.on === 'elite' || orb.last === 'elite' || awake())) at('eye-knock', p.x + Math.max(-220, Math.min(220, (awake() || orb.on === 'boss' ? boss.x : orb.look[0]) - p.x)), 0.9 + now.knocks * 0.35, {rate: 1.12 - now.knocks * 0.08}); // each one louder and deeper
  if (orb.mode === 'spent' && orb.t > 0.5 && !eyeVoice) eyeVoice = at('eye-refill', orb.x, 1) || (Math.abs(orb.x - p.x) > HEAR ? null : {stop() {}}); // only near it
  rifts.forEach((r, i) => { if (Math.ceil(r.hp * 6) < Math.ceil(o.riftHp[i] * 6)) at('rift-hit', r.x, 0.6); }); if (now.open < o.open) at('rift-close');
  OWN.hearBoss?.({now, o, a, at, loop, loops}); // the boss
}
