// The army comes along (Arnaud, 2026-12-26: "when you die/lose the day counter should reset to 1 . So you can finish the game without dying but you have to be really fast because each day it's more difficult. You can still keep part of your army between level to help you defend like your 2 mounted knight and 18 others", "for other level they automatically cross the portal").
// Once the boss has fallen, up to 2 mounted knights and 18 others walk to the gate by themselves and through it. The next level begins the morning after, with them and with the day this one ended on. Whoever loses starts the level again on day 1, without them.
// Every level is a page of its own: main.js reads who came from the address of the page and hands it over in `came`. Without it (level 1, or a level opened by itself) nothing here changes a game.
const MARCH = {riders: 2, others: 18, weighs: 0.6, // weighs: how much the days before count: this part of the days the earlier levels took on average. So a slow journey makes every later level harder, and a quick one stays winnable to the end
  pace: 135, hurry: 250, climbs: 120, hop: 30, wait: 134, rank: 14, horse: 46, // px a second: on the way to the gate, while they catch up, up steps. hop: how far before a step they jump. wait: how far before the stairs the first one waits. rank, horse: room for one of them
  far: 620, light: 30}; // far: who is further away than this comes running in from just beside the picture. light: how far before the gate its light takes them
// came: {level: how many floors they have behind them, day, rider, knight, kip, kit: what the player wears, friend: what player two wears}, or null. march: who goes, chosen when the boss falls: {day: the first day of the next level, rider, knight, kip: how many, through: how many are gone}
let came = null, march = null;
// What you wear stays yours from floor to floor, and so does what the merchant sold you for good. Only dying takes it (Arnaud, 2026-12-30: "did i kept my items? I should only lose them if i die"). Coins stay behind.
// kit: {gear: {slot: place in LOOT}, more: {hearts, arrows}}. In an address it is one letter for each of SLOTS, x for none, then the hearts and the arrows from the merchant: g1x05x10
const kitCode = ({gear, more}) => `g${SLOTS.map(s => gear[s] ?? 'x').join('')}${[more?.hearts, more?.arrows].map(n => Math.min(35, n || 0).toString(36)).join('')}`;
const kitOf = code => { const m = /^g([0-7x]{5})([0-9a-z])([0-9a-z])$/.exec(code || ''); return m && {gear: Object.fromEntries(SLOTS.map((s, i) => [s, m[1][i]]).filter(q => q[1] !== 'x').map(([s, i]) => [s, +i])), more: {hearts: parseInt(m[2], 36), arrows: parseInt(m[3], 36)}}; };
/** puts it on, at the start of a floor. Every floor's merchant sells one more heart and one more arrow, up to TUNE.most */
function wears(kit) { run.gear = {...kit.gear}; run.more = {hearts: 0, arrows: 0, ...kit.more}; }
const refreshed = () => { p.hp = K.maxHp; p.arrows = K.quiver; p.shield = !!K.shield; };
// What players read (Arnaud, 2026-12-27): the first level is the ground floor, the others are the castle's floors 1 to 11, in the order of TOWER (data.js). Folders, addresses and saved games keep the level's own number.
const floorName = (n = LEVEL.number) => !TOWER.includes(n) ? LEVEL.name : placeOf(n) === 1 ? 'ground floor' : `floor ${placeOf(n) - 1}`;
const nextLevel = () => TOWER[placeOf()], ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']; // nextLevel: undefined at the top
const comesNext = () => { const up = placeOf(); return !nextLevel() ? '' : up === TOWER.length - 1 ? 'The top of the castle comes next.' : `The ${ORDINALS[up]} floor of the castle comes next.`; };
const dayHere = () => clock.day - clock.from; // days in this level
const hard = () => dayHere() + clock.more; // the day the monsters go by: every day makes them stronger, and the days of the levels before count too
const comesAlong = m => m && [m.rider && `${m.rider} mounted knight${m.rider > 1 ? 's' : ''}`, m.knight && `${m.knight} knight${m.knight > 1 ? 's' : ''}`, m.kip && `${m.kip} archer${m.kip > 1 ? 's' : ''}`].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');

// They arrive behind you and look for their places. u.came: they need no house here.
function arrive() {
  march = null; if (!came) return; let x = p.x - 40;
  for (const kind of ['rider', 'knight', 'kip']) for (let i = 0; i < came[kind]; i++) { const u = enlist(kind, Math.max(LEFT + 20, x), i % 8); u.came = true; if (TROOPS[kind].rides) u.place = i; x -= TROOPS[kind].rides ? MARCH.horse : MARCH.rank; }
  posts();
}
// Who goes: the mounted knights, and of the others as many knights and archers as the army has of each, the nearest first.
function chooseMarch() {
  const by = (a, b) => Math.abs(a.x - gate.foot) - Math.abs(b.x - gate.foot), is = f => units.filter(u => f(TROOPS[u.kind])).sort(by), riders = is(T => T.rides).slice(0, MARCH.riders), knights = is(T => !T.rides && T.melee), bows = is(T => !T.melee), all = knights.length + bows.length, n = Math.min(MARCH.others, all), k = all ? Math.round(n * knights.length / all) : 0;
  const list = [...riders, ...knights.slice(0, k), ...bows.slice(0, n - k)], from = Math.min(...heroes().map(q => q.x)) - MARCH.far; march = {day: clock.day + 1, rider: riders.length, knight: k, kip: n - k, through: 0};
  let back = 0; list.forEach((u, i) => { Object.assign(u, {march: i, back, lined: false, follow: false, duty: null, crew: null, tower: null, guard: false, ready: false, light: 0, hop: 0}); back += TROOPS[u.kind].rides ? MARCH.horse : MARCH.rank; if (u.x < from) { u.x = from - u.back; u.lift = 0; } }); posts();
}
// How high the way to the gate is at x. LEVEL.climb: for a level whose stairs are neither its ground nor steps.
const wayUp = (x, u) => { let y = LEVEL.climb?.(x) ?? standAt(x, u); for (const s of gate.steps || []) if (s.stair && s.y < y && x > s.x - 2 && x < s.x + s.w + 2) y = s.y; return y; };
// One of them on the way: to a place before the stairs, then up and into the light. LEVEL.marches(u, dt): true = the level has moved this one itself (level 1: aboard the zeppelin).
function stepMarcher(u, dt) {
  const T = TROOPS[u.kind]; u.hurt = Math.max(0, u.hurt - dt); u.lift = Math.max(0, (u.lift || 0) - 190 * dt); u.hop = 0; if (bandHeard() && LEVEL.marches?.(u, dt)) return;
  const place = Math.min(gate.foot - MARCH.wait, mate ? mate.x - (LEVEL.traitor && !bandHeard() ? 330 : 50) : 1e9) - u.back; if (u.x < gate.foot - 10) u.lined = true; const goes = gate.open && u.lined && bandHeard(); /* they let the musician play their first notes (band.js) */ walkMarch(u, goes ? gate.x : place, dt, goes && u.x > place - 60 ? MARCH.pace : Math.max(T.speed, MARCH.hurry), 1);
  if (!goes) return; const left = Math.abs(gate.x - u.x); u.light = clamp(1 - left / MARCH.light, 0, 1);
  if (left < 3) { march.through++; units.splice(units.indexOf(u), 1); burst(gate.x, u.y - 24, ['#fff', '#ffe9b0', '#bfe9ff'], 7, 80); if (near(gate.x)) tone(620 + march.through * 22, 900 + march.through * 30, 0.12, 'triangle', 0.025); }
}
function walkMarch(u, x, dt, speed, face) {
  const gap = x - u.x, next = u.lined && (gate.steps || []).find(s => s.stair && s.x > u.x && s.x - u.x < Math.min(MARCH.hop, s.w) && s.y < wayUp(u.x, u) - 1); let y = u.lined ? wayUp(u.x, u) : standAt(u.x, u);
  if (Math.abs(gap) > 3) { const v = Math.min(Math.abs(gap), (next || y < standAt(u.x, u) - 4 ? Math.min(speed, MARCH.climbs) : speed) * dt); u.mode = 'go'; u.trot = speed <= MARCH.pace; u.x += Math.sign(gap) * v; u.face = Math.sign(gap); u.run += v; } else { u.mode = 'stand'; u.face = face; }
  if (next && gap > 0) { const k = clamp(1 - (next.x - u.x) / Math.min(MARCH.hop, next.w), 0, 1), up = y - next.y; if (up > 18) u.hop = k < 0.5 ? -1 : 1; y -= up * k + (up > 18 ? 34 * k * (1 - k) : 0); } // low steps are walked, high ones jumped
  u.y = y - u.lift;
}
