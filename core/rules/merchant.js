// The travelling merchant (Arnaud, 2026-12-24): four goods beside the road. What you bought stays sold for the rest of the game (2026-12-25: "merchant should not refill when you buy item from him"); another piece of gear lies there every morning until you buy one. Enemies leave the merchant alone.
// wares = [{what: 'gear' | 'drink' | 'heart' | 'arrows', cost, words, slot, i, sold}], from left to right.
const MERCHANT = {x: LEVEL.merchant, at: [-36, -12, 12, 36], gear: [3, 6, 10, 14], drink: 3, heart: 8, arrows: 4};
let wares = [], soldAt = -9;
// One piece you don't have yet, seldom worse than what you wear in its place. The better ones come with the days.
function pieceForSale() {
  const luck = LUCK[Math.min(dayHere(), LUCK.length) - 1], r = Math.random(), q = r < luck[2] ? 3 : r < luck[2] + luck[1] ? 2 : r < luck[2] + luck[1] + luck[0] ? 1 : 0, all = SLOTS.flatMap(slot => LOOT[slot].map((_, i) => ({slot, i}))).filter(o => o.i % 4 < Math.max(1, BEST)); // never as good as the best of the level: that is for the boss and the guarded chests
  const worn = o => run.gear[o.slot] === undefined ? -1 : run.gear[o.slot] % 4, good = all.filter(o => run.gear[o.slot] !== o.i && o.i % 4 >= worn(o)); return pick(good.filter(o => o.i % 4 === q).length ? good.filter(o => o.i % 4 === q) : good.length ? good : all);
}
function newWares() {
  const o = pieceForSale(), had = run.bought ||= {}; run.more ||= {hearts: 0, arrows: 0}; wares = [{what: 'gear', ...o, cost: MERCHANT.gear[o.i % 4], words: LOOT[o.slot][o.i][1]}, {what: 'drink', cost: MERCHANT.drink, words: 'Heals all your hearts'}];
  wares.push({what: 'heart', cost: MERCHANT.heart, words: '1 more heart, for good'}, {what: 'arrows', cost: MERCHANT.arrows, words: '1 more arrow, for good'}); for (const w of wares) w.sold = !!had[w.what];
}
function buyWare(w) {
  w.sold = run.bought[w.what] = true; soldAt = now;
  if (w.what === 'gear') { const b = {x: p.x, y: p.y, slot: w.slot, i: w.i}; bags.push(b); equip(b); return; }
  if (w.what === 'drink') { p.hp = K.maxHp; p.healed = now; sfx.dawn(); }
  if (w.what === 'heart') { run.more.hearts++; equipChanged(); p.hp = Math.min(K.maxHp, p.hp + 1); sfx.loot(); }
  if (w.what === 'arrows') { run.more.arrows++; equipChanged(); p.arrows++; sfx.loot(); }
  burst(p.x, p.y - 22, w.what === 'arrows' ? ['#fff1cf', '#ff5a3c'] : ['#fff6d0', '#ff9a8f', '#ffd766'], 22, 90);
}
function merchantSpots(add) {
  wares.forEach((w, n) => { if (w.sold) return; const well = w.what === 'drink' ? p.hp >= K.maxHp && 'You have all your hearts' : w.what === 'heart' ? K.maxHp >= TUNE.most.hearts && `${TUNE.most.hearts} hearts are the most you can have` : w.what === 'arrows' && K.quiver >= TUNE.most.arrows && `${TUNE.most.arrows} arrows are the most you can have`; add(MERCHANT.x + MERCHANT.at[n], w.what, well ? 0 : w.cost, well ? null : () => buyWare(w), {reach: 20, ware: w, words: well || w.words}); });
}
