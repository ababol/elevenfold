// What the computer player of bot.js does. Runs inside the rules.
eval(O.tune || '');
const tap = c => { held.delete(c); press(c); }, key = (c, on) => { if (on) { if (!held.has(c)) { press(c); held.add(c); } } else held.delete(c); };
// Takes the travel portal when that saves more than 900 px on foot.
let trips = 0; const go = x => {
  if (wayOpen() && run.coins && !pay && Math.abs(x - p.x) > 1300) { const [a, b] = Math.abs(p.x - WAY.home) < Math.abs(p.x - way.x) ? [WAY.home, way.x] : [way.x, WAY.home]; if (Math.abs(x - p.x) - Math.abs(a - p.x) - Math.abs(b - x) > 900) { if (Math.abs(a - p.x) < 12 && p.ground) { key('KeyD', false); key('KeyA', false); trips++; press('KeyE'); return false; } return walk(a); } }
  return walk(x); };
const walk = x => { const d = x - p.x; key('KeyD', d > 8); key('KeyA', d < -8); return Math.abs(d) <= 12; };
let shotAt = 0, payAt = 0, shotT = 0, more7 = 0; const RICH = +O.rich || 0, MANY = RICH ? 3 : 1; { const was = stepClock; stepClock = dt => { was(dt); if (RICH && !awake()) { more7 += dt * RICH / 60; while (more7 >= 1) { more7--; run.coins++; } } }; } // rich: this many extra coins a minute, and a bigger army
const nights = []; let kd = 0, ad = 0, rode = 0, rd = 0; { const h = hurtUnit; hurtUnit = (u, n) => { h(u, n); if (u.hp <= 0 && !u.job && !u.counted) { u.counted = 1; u.kind === 'knight' ? kd++ : u.kind === 'rider' ? rd++ : ad++; } }; }
const real = hurtPlayer; hurtPlayer = (from, by) => { if (p.safe <= 0 && p.hurt <= 0 && Math.random() < O.skill) { p.safe = 0.5; return false; } return real(from, by); }; // dodges this part of all blows
// riders=2: from the third wall on, this many mounted knights, paid as soon as the coins are there: the computer player rarely gets as far as buying them itself
const mount = () => { const n = [0, 1].find(n => !units.some(u => u.place === n)); if (town.walls.length < 3 || n === undefined || n >= O.riders || run.coins < TROOPS.rider.cost) return; run.coins -= TROOPS.rider.cost; recruit({kind: 'rider', x: RIDER.places[n]}, n); units.at(-1).place = n; };
function brain() {
  if (trip) return; if (O.riders) mount();
  p.tapKey = ''; for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyS', 'KeyW']) held.delete(k);
  const foes = mobs.filter(m => Math.abs(m.x - p.x) < 240).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)), f = foes[0], day = clock.part === 'day', wall = front(1), F = farms.filter(q => !lost(q)).length;
  if (f && now - shotAt > 0.42 && p.arrows) { const dx = f.x - p.x, dy = middle(f) - (p.y - 20); shotAt = now; press(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); if (dy < -Math.abs(dx) * 0.4) press('ArrowUp'); }
  // The elite's big attack: jump over what is low, roll through what is high, out of a small red mark, and away from what pulls or slows
  const e = typeof attacking === 'function' && attacking(); if (e) {
    const big = typeof bigOf === 'function' ? bigOf(e) : BIG, z = zOf(e, p.x), at = t => big.danger(e.at + t, e.spots).find(d => Math.abs(d.z - z) < d.r + 0.6), soon = at(0.3) || at(0.2) || at(0.1);
    if (soon) { if (soon.y1 < 2 && soon.y0 < 0.5) { if (p.ground) press('KeyW'); held.add('KeyW'); } else if (at(0.08)) { p.tapKey = ''; press('Space'); } }
    const m = [1, 5, 7, 8, 9, 10, 12, 13].includes(LEVEL.number) && redMarks().find(w => w.r < 70 && Math.abs(w.x - p.x) < w.r + 14); if (m) return walk(p.x + (p.x < m.x ? -60 : 60));
    if (e.also && Math.abs(z) < big.around + 0.6 && e.at < big.firstHit) return walk(p.x + (p.x < e.x ? -90 : 90));
  }
  if (pay) { held.clear(); if (now - payAt > 0.16) { payAt = now; press('KeyE'); } if (pay && (run.coins || pay.coins.length >= pay.cost) && !mobs.some(m => Math.abs(m.x - p.x) < 60)) return; }
  if (f && Math.abs(f.x - p.x) < 60 && f.mode === 'warn' && Math.random() < 0.3) { go(p.x - Math.sign(f.x - p.x) * 50); press('Space'); return; }
  const own = b => run.gear[b.slot] === undefined || b.i % 4 > run.gear[b.slot] % 4, q = bags.find(b => b.ground && b.wait <= 0 && Math.abs(b.x - p.x) < 28 && Math.abs(b.y - p.y) < 30 && own(b)); if (q && p.ground) { equip(q); return; }
  const buy = (re, keep = 0) => { const s = spots().filter(s => s.act && re.test(s.label) && s.cost + keep <= run.coins && (s.x <= wall + 5 || /Extend|Rebuild|Invite|Cut this|chest|travel/.test(s.label)) && !(s.y < 300) && (/^The Eye/.test(s.label) || !mobs.some(m => Math.abs(m.x - s.x) < 110))).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (!s) return false; if (Math.abs(s.x - p.x) < 14 && p.ground) { go(p.x); press('KeyE'); } else go(s.x); return true; };
  const loose = coins.filter(c => c.y > 290 && Math.abs(c.x - p.x) < 260 && c.x < wall + 200 && !f)[0] || arrows.filter(a => a.mode === 'stuck' && a.y > 290 && Math.abs(a.x - p.x) < 200 && !f && p.arrows < 3)[0]; if (loose) return go(loose.x);
  if (!day || mobs.some(m => m.raid || m.wave)) {
    if (O.eye && orbReady() && run.coins >= 3 && (orbGoal() === 'elite' || orbGoal() === 'foe' && mobs.filter(m => orbSees(m.x)).length > 3) && buy(/^The Eye/)) return;
    if (day && orbReady() && orbGoal() !== 'foe' && nextRift()?.hp < nextRift()?.max && buy(/^The Eye/)) return;
    if (buy(/Rebuild/)) return; return go(wall - 46);
  }
  const bag = bags.find(b => b.ground && b.y > 290 && own(b) && Math.abs(b.x - p.x) < 500 && b.x < wall + 250); if (bag) return go(bag.x);
  const full = [...folk, ...units].filter(o => o.coins >= 3 && o.x < edge(1) && !o.follow).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (full && Math.abs(full.x - p.x) < 300) return go(full.x);
  const jobs3 = j => folk.filter(f => f.job === j).length, B = builders().length, W = jobs3('farmer'), kips = units.filter(u => u.kind === 'kip').length, knights = units.filter(u => u.kind === 'knight').length, L = town.walls.length, st = town.stage, A = O.army, late = clock.t > TUNE.day - 4 - Math.abs(wall - p.x) / 270, rift = nextRift();
  const seats = town.towers.filter(t => t.x <= wall).reduce((n, t) => n + seatsOf(t), 0) + 2;
  if (late) return go(wall - 46);
  
  if (buy(/Rebuild/)) return; if (B < 1 && !waitingAt(HUT.x) && buy(/hire a builder/)) return; if (p.hp < K.maxHp - 1 && buy(/^The priest/)) return;
  if (F < 1 && buy(/Build a farm/)) return; if (W < Math.min(2, F * 2) && buy(/farmer/)) return; if (A && kips < 2 && buy(/hire an archer/)) return;
  if (idle().length < (L > 2 ? 4 : 2) && people() < room() && buy(/^Invite/)) return;
  if (B + waitingAt(HUT.x) < 2 && idle().length && buy(/hire a builder/)) return; if (F < 2 && buy(/Build a farm/)) return; if (W < F * (kips > 5 ? 3 : 2) && buy(/farmer/)) return;
  if (town.towers.length < 1 && buy(/watchtower/)) return;
  if (L > 3 && run.coins > 16 && buy(/Build a house/)) return;
  if (people() >= room() - 1 && L > 1) { if (buy(/Build a house/)) return; if (st < 3 && run.coins >= STAGES[st + 1].cost - 4 && !jobAt('hall')) { if (buy(/Raise your base/)) return; } }
  const strong = !A || kips + 2 * knights >= Math.min(9, 2 * L + 1);
  // a portal: morning, with the Eye on the wall before it
  if (rift && orbSees(rift.x) && strong && clock.t < TUNE.day - 25 && run.coins >= 3 && (rift.hp < rift.max || run.coins >= 9) ) { if (orbReady()) { if (buy(/^The Eye/)) return; } else if (rift.hp < rift.max && (run.coins < 14 || clock.t < 22)) return go(orb.x + EYE.stand); }
  if (!rift && L === LINES.length && wall === LINES[LAST] && strong && run.coins >= 3 && clock.t < 40 && p.hp >= K.maxHp - 1) { if (orbReady() && buy(/^The Eye/)) return; if (boss.lit > 0) return go(orb.x + EYE.stand); }
  const site = jobs.find(j => /^line/.test(j.key)); if (site && A && strong && clock.t > 12 && clock.t < TUNE.day - 26 && site.x > wall + 700) { if (units.filter(u => u.follow && Math.abs(u.x - p.x) < 220).length < 3 && p.x > wall + 60) return go(p.x); return go(Math.min(site.x + 20, p.x + 200)); }
  const top = town.walls.find(w => w.x === wall); if (top && top.stage < st && run.coins >= 8) { if (Math.abs(wall - p.x) < 900 || run.coins > 20) { const s = spots().find(s => s.act && /Raise it to .*(walls|palisades)/.test(s.label) && Math.abs(s.x - wall) < 20); if (s) { if (Math.abs(s.x - p.x) < 14 && p.ground) { go(p.x); press('KeyE'); } else go(s.x); return; } } }
  const line = LINES[L]; if (strong && L < LINES.length && run.coins >= 5 && !(rift && rift.x < line)) { if (buy(/Extend your wall/)) return; if (clock.t < 65 && !jobAt('line' + L) && mobs.some(m => Math.abs(m.x - line) < 200)) { if (A && units.filter(u => u.follow && Math.abs(u.x - p.x) < 220).length < 3 && p.x > wall + 60) return go(p.x); return go(Math.min(line - 60, p.x + 200)); } }
  if (O.good) { // a player who knows what matters: base, walls, towers and a big army first
    const near3 = clock.t < 60 || Math.abs(p.x) < 900;
    if (idle().length < 6 && people() < room() && buy(/^Invite/)) return;
    if (st < Math.min(3, L) && !jobAt("hall") && run.coins >= STAGES[st + 1].cost && buy(/Raise your base/)) return;
    if (st > 0 && idle().length && knights < 2 * L && knights * 2 < kips && buy(/hire a knight/)) return;
    if (idle().length && kips < 6 + 4 * L && buy(/hire an archer/)) return;
    if (typeof stand !== 'undefined') { if (!stand && L > 1 && idle().length && buy(/build the catapult/, 3)) return; if (stand && !stand.hot && clock.part === 'night' && Math.abs(p.x - stand.x) < 700 && buy(/stones on fire/, 5)) return; if (idle().length && buy(/mounted knight/, 5)) return; }
    if (F < FARMS.length && buy(/Build a farm/)) return; if (W < F * 3 && idle().length > 1 && buy(/farmer/)) return;
    if (buy(/Raise it to .*(walls|palisades)/)) return; if (buy(/(tower|watchtower)$/)) return;
  }
  if (A && st > 0 && knights * 3 < kips && p.x < 1500 && buy(/hire a knight/)) return; if (A && (kips < Math.min(16, 2 + 2 * L) * MANY) && buy(/hire an archer/)) return; if (st < 1 && buy(/Raise your base/)) return; if (A && st > 0 && knights < (L + 1) * MANY && buy(/hire a knight/)) return;
  if (buy(/Raise it to .*(walls|palisades)/)) return; if (st < Math.min(3, L - 1) && buy(/Raise your base/)) return;
  if (F < L + 2 && buy(/Build a farm/)) return; if (buy(/Build a house/)) return; if (B < 3 && L > 2 && idle().length && buy(/hire a builder/)) return; if (buy(/(tower|watchtower)$/)) return; if (L > 1 && buy(/Raise your base/, 8)) return; if (run.coins < 5 && buy(/Cut this/)) return; if (buy(/chest/)) return;
  go(L < 3 ? 300 : wall - 300);
}
function pilot() { // climbs the boss on its own arrows, first part; the later parts are tested by themselves, so here a hit simply counts from time to time
  p.tapKey = ''; for (const c of ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp']) held.delete(c); go(boss.x - 230);
  const f = mobs.filter(m => !m.dead && m.mode !== 'flee' && Math.abs(m.x - p.x) < 240).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (f && now - shotAt > 0.42 && p.arrows) { shotAt = now; press(f.x > p.x ? 'ArrowRight' : 'ArrowLeft'); if (middle(f) - (p.y - 20) < -Math.abs(f.x - p.x) * 0.4) press('ArrowUp'); } // the monsters it calls: since 2026-12-30 the army is at the base, so they are the player's to shoot
  if (now - shotT > 6 && Math.abs(p.x - boss.x) < 420 && !(typeof turning === 'function' && turning())) { shotT = now; hitCore(); }
}
function stairs() { p.tapKey = ''; held.clear(); if (!gate.open) return go(gate.x - 420); const st = (gate.steps || []).filter(s => s.y < p.y - 4).sort((a, b) => b.y - a.y)[0], tx = st ? st.x + st.w / 2 : gate.x; if (Math.abs(tx - p.x) > 5) held.add(tx > p.x ? 'KeyD' : 'KeyA'); if (st && Math.abs(tx - p.x) < 70 && (p.ground || p.vy > -30 && p.jumps)) press('KeyW'); held.add('KeyW'); if (atExit()) { held.clear(); held.add('KeyE'); } }
window.game = () => {
  trips = 0; kd = ad = rode = rd = 0; nights.length = 0; reset(); state = 'play'; held.clear(); shotAt = payAt = shotT = -9; let i = 0, t = 0, day = 0, fell = 0, dead = 0, was = units.length, walls = town.walls.length, hpAt = p.hp, hurt = 0, note = [], mile = [], earned = 0, coinsWas = run.coins; const seen = {}, trace = [], mark = (k, on) => { if (on && !seen[k]) { seen[k] = 1; mile.push(`${k} ${(t / 60).toFixed(1)}`); } };
  const brk = new Map();
  while (t < O.minutes * 60 && (state === 'play' || state === 'ending')) {
    if (O.V > 2 && i % 1200 === 0) note.push(`      ${clock.part}${clock.day} ${clock.t.toFixed(0)}s p ${Math.round(p.x)} coins ${run.coins} pay ${pay?.label || ''} near ${mobs.filter(m => m.x < 2700 && !m.wave && !m.raid).map(m => m.kind.slice(0, 3) + Math.round(m.x) + ':' + Math.round(m.y) + m.mode).slice(0, 6)} road ${mobs.filter(m => m.x > 2700).map(m => m.kind.slice(0, 3) + Math.round(m.x)).slice(0, 8)} bld ${builders().map(b => Math.round(b.x) + (b.job2 || b.mode || '') + (b.at || ''))} orb ${orb.mode} ${orb.on} rift ${rifts.map(r => r.hp.toFixed(1))} hp ${p.hp} wallhp ${town.walls.map(w => Math.round(w.hp)).join('/')} k${units.filter(u => u.kind === 'kip').length}n${units.filter(u => u.kind === 'knight').length} mobs ${mobs.length} lit ${(boss.lit || 0).toFixed(1)} front ${front(1)} follow ${units.filter(u => u.follow).length}/${units.length} jobs ${jobs.map(j => j.key)}`);
    if (i++ % 6 === 0 && state === 'play') { if (gate) stairs(); else if (awake()) pilot(); else brain(); }
    step(STEP); t += STEP; if (freeze > 0) freeze = Math.max(0, freeze - STEP);
    for (const u of units) if (u.kind === 'rider' && !u.met) { u.met = 1; rode++; } if (units.length < was) dead += was - units.length; was = units.length; if (p.hp < hpAt) hurt += hpAt - p.hp; hpAt = p.hp; if (run.coins > coinsWas) earned += run.coins - coinsWas; coinsWas = run.coins;
    if (O.V > 1 && clock.part === 'night' && clock.t > 60 && !seen['n' + clock.day]) { seen['n' + clock.day] = 1; note.push('    night ' + clock.day + ' left after 60 s: ' + mobs.filter(m => m.wave || m.hunts).map(m => `${m.kind}${m.wave ? 'W' : m.hunts ? 'H' : ''}@${Math.round(m.x)}:${m.mode}`).slice(0, 14).join(' ') + ` queue ${clock.queue.length}`); }
    if (O.V > 1 && clock.part === 'day' && clock.t > 60 && !seen['d' + clock.day]) { seen['d' + clock.day] = 1; note.push('    noon ' + clock.day + `: at ${Math.round(p.x)} coins ${run.coins} spots ` + spots().filter(s => s.act).map(s => s.label.slice(0, 22) + ' ' + s.cost + '@' + Math.round(s.x)).join(', ').slice(0, 330) + ' mobs ' + mobs.map(m => m.kind.slice(0, 3) + Math.round(m.x)).join(' ').slice(0, 150)); }
    for (const w of town.walls) { if (w.hp <= 0 && !brk.get(w)) { brk.set(w, 1); fell++; } if (w.hp > 0) brk.set(w, 0); }
    mark('wall2', town.walls.length > 1); mark('wall3', town.walls.length > 2); mark('wall4', town.walls.length > 3); mark('portal1', !rifts[0].open); mark('wall5', town.walls.length > 4); mark('portal2', !rifts[1].open); mark('wall6', town.walls.length > 5); mark('boss', awake()); mark('won', !!gate || state === 'won');
    if (clock.day !== day) { if (day) nights.push(`N${day} ${dead}s${fell}w${hurt}h`); day = clock.day; note.push(`  day ${day} at ${(t / 60).toFixed(1)} min: walls ${town.walls.map(w => w.hp > 0 ? w.stage + 1 : 'x').join('')} base ${town.stage + 1} towers ${town.towers.length} farms ${farms.length} houses ${town.cottages.length} | builders ${builders().length} farmers ${folk.filter(f => f.job === 'farmer').length} idle ${idle().length} archers ${units.filter(u => u.kind === 'kip').length} knights ${units.filter(u => u.kind === 'knight').length} people ${people()}/${room()} | coins ${run.coins} earned ${earned} | since: soldiers lost ${dead}, walls broken ${fell}, hearts lost ${hurt}, beams ${orb.beams}`); dead = fell = hurt = earned = 0; }
  }
  return `${state === 'dead' ? town.hall.hp <= 0 ? 'TOWN FELL' : 'DIED at ' + Math.round(p.x) + ' ' + clock.part : gate ? 'WON' : state.toUpperCase()} day ${clock.day}, ${(t / 60).toFixed(1)} min | ${mile.join(', ')}, trips ${trips}, portal ${way ? 'yes' : 'no'} | lost knights ${kd} mounted ${rd} of ${rode} others ${ad} | army ${units.length} people ${people()} coins ${run.coins} | ${nights.join(' ')}` + (O.V ? '\n' + note.join('\n') : '');
};
