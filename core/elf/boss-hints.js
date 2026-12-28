// One hint for each boss, in the guide's words (Arnaud, 26 December 2026: "of course on another level for boss, tailored to the actual boss issue, and again only if player dont understand after like 20/30s how to hit boss").
// The guide appears only when this part of the fight has gone on for BOSS_WAIT seconds without a single hit. It leaves with the first hit and never says the same thing twice, also after a restart (saved in the browser).
// Loads after all other rules (last), reads them, changes nothing. Used by all twelve levels: level 1 has its tips besides (tips.js), level 6 a line about its bird (bird-tip.js), the others nothing but this: nextTip = bossHint.
// touch: the same on a phone with the simple controls, where Sella shoots by herself: it says where to stand or jump, never what to shoot.
// parts: the parts of the fight this line is true for. at: rules px. high: metres above the road it points at.
(() => {
  const BOSS_WAIT = 25, up = y => Math.max(0.6, (GROUND_Y - y) / 20), b = () => boss, handAt = () => (b().jam ? b() : magnets.filter(g => g.boss).sort((q, r) => Math.abs(q.x - p.x) - Math.abs(r.x - p.x))[0] || b()).x; // handAt: level 9, the crane nearest to her
  const HINTS = {
    1: [{parts: [1, 2, 3], say: 'Climb on your arrows. Hit its heart from above', touch: 'Jump up on your arrows, then over its heart', at: () => b().x + GOLEM.coreX, high: 9.5, side: -1, up: 2.5, beside: 7, wait: () => !p.on?.boss}],
    2: (() => { // the rein that is still free, or the eye once he is down
      const rein = () => { if (kneels()) return eyeAt(); for (const i of [0, 1]) for (let d = 20; d < 200; d += 12) for (const s of [b().face, -b().face]) { const x = b().x + s * d, h = bossReinAt(i, x); if (h >= 0 && h < 15) return {x, y: GROUND_Y - h}; } return eyeAt(); };
      return [{parts: [1], say: 'Shoot both red reins, then his blue eye', touch: 'Stand near his red reins until he kneels', ...spotOf(rein)}, {parts: [2], say: 'When he is dizzy, shoot both reins, then his eye', touch: 'When he is dizzy, walk past him to both red reins', ...spotOf(rein)}, {parts: [3], say: 'When he bows, shoot both reins, then his eye', touch: 'When he bows, walk to one red rein, then the other', ...spotOf(rein)}]; }),
    3: [{parts: [1, 2, 3], say: 'Three heads, three arrows, before one grows back', touch: 'Stay near it when all three heads breathe in', at: () => b().heads[0].x, high: 2.4, up: 3.4, beside: 5}],
    4: [{parts: [1], say: 'Climb on your arrows in its log. Shoot the fire', touch: 'Jump up on your arrows in its log, to the fire', at: () => logX(), high: 5, beside: 4},
      {parts: [2], say: 'When the saw is stuck, jump and shoot into the fire', touch: 'When the saw is stuck, jump twice before the fire', at: () => b().x + b().face * 30, high: 8, up: 1, beside: 6}, {parts: [3], say: 'When it hangs low, jump and shoot into the fire', touch: 'When it hangs low, jump twice beside the fire', at: () => b().x, high: 8, up: 1, beside: 6}],
    5: [{parts: [1], say: 'Shoot the arm it plants. Climb up and shoot the eye', touch: 'Jump up on your arrows in its arm, to the eye', at: () => b().post.x, high: 5, side: -1, beside: 4}, {parts: [2], say: 'When its eye comes out of the water, shoot it', touch: 'When its eye comes out of the water, stay near', at: () => eyeOf().x, high: 6, beside: 5},
      {parts: [3], say: 'Climb the pillar on your arrows. Shoot the eye', touch: 'Jump up the pillar on your arrows, to the eye', at: () => b().post.x, high: 3.4, up: 1.6, side: -1, beside: 4}],
    6: [{parts: [1, 3], say: 'When its mouth opens, shoot inside', touch: 'When its mouth opens, stand in front of it', at: () => mouthAt().x, high: 2.2, beside: 5}, {parts: [2], say: 'When it lies on the ground, shoot into its mouth', touch: 'When it lies on the ground, stand before its mouth', at: () => mouthAt().x, high: 2.6, beside: 5}],
    7: [{parts: [1], say: 'When its eye opens, shoot into the low hoop', touch: 'When its eye opens, stand left of the low hoop', at: () => hoops.find(h => h.boss && Math.abs(h.hi.x - b().x) < 2)?.lo.x ?? b().x, high: 1.6}, {parts: [2], say: 'When its eye opens, shoot into the hoop at its tail', touch: 'When its eye opens, stand between the two hoops', at: () => b().cx - b().side * 208, high: 4, beside: 4}, // 208: ARENA2.hoop
      {parts: [3], say: 'When its eye opens, shoot up at it', touch: 'When its eye opens, stand below it', at: () => eyeAt().x, high: 9, up: 1, beside: 5}],
    8: [{parts: [1, 2, 3], say: 'Jump on a bubble, then shoot into the glowing hole', touch: 'Jump on a bubble, up to the glowing hole', at: () => holeX(), get high() { return up(holeY()); }, up: 1, beside: 6}],
    9: [{parts: [1], say: 'Lure the fist under a crane, then shoot the round eye', touch: 'Lure the fist under a crane, then step aside', at: () => handAt(), high: 1.2, up: 3.4}, {parts: [2], say: 'Fingers in the road? Shoot the round eye of the crane', touch: 'Dodge the fingers beside a crane', at: () => handAt(), high: 1.2, up: 3.4}, {parts: [3], say: 'One finger stays up. Stand below it and shoot up', touch: 'One finger stays up. Stand below it', at: () => (b().jam ? b().x : /chord|stuck/.test(b().mode) ? keyX(b().hole) : b().x), high: 4, up: 1.2}],
    10: [{parts: [1], say: 'Cut the silk. When it bows its head, shoot its beak', touch: 'Step back until the silk hangs between you', at: () => beakX(b()), get high() { return up(beakY(b())); }, beside: 6}, {parts: [2], say: 'Shoot the books out from under it', touch: 'Get out of the red, then stay near its books', at: () => b().x, high: 1.6, beside: 6}, {parts: [3], say: 'When its beak comes through the silk, shoot it', touch: 'Get out of the red, then stay near its beak', at: () => beakX(b()), get high() { return up(beakY(b())); }, up: 1, beside: 6}],
    11: [{parts: [1], say: 'Shoot her red arrow in the air, then her golden mask', touch: 'Keep away from her and let her red arrow come', at: () => maskAt().x, high: 6.5, up: 1.2, beside: 6}, {parts: [2], say: 'Break the glowing antler in the air. Climb to the mask', touch: 'Stay far away until it bows its head', at: () => maskAt().x, high: 8.5, up: 1, beside: 8}, {parts: [3], say: 'Shoot the red tip of the tree, then her mask', touch: 'Stay far away and let the tree fly at you', at: () => maskAt().x, high: 5, beside: 7}],
    sky: [{parts: [1], say: 'Run up his stuck arm and shoot the sun', touch: 'Run up his stuck arm to the sun', at: () => b().x + (b().mode === 'stuck' ? b().face : kingSide()) * 60, high: 5, beside: 4},
      {parts: [2], say: 'Climb the three curls. When he laughs, shoot the sun', touch: 'Climb the three curls. Leave the red one', at: () => b().x, high: 7, beside: 4},
      {parts: [3], say: 'Stand on his head and run away from the red hand', touch: 'Stand on his head and run away from the red hand', at: () => b().x, high: 6, beside: 6}],
    12: [{parts: [1], say: 'Shoot into the amber ring. It flies into your arrows', touch: 'Wait on the ground near the amber ring', at: () => (b().ring || rings.filter(g => g.boss).sort((q, r) => Math.abs(q.x - p.x) - Math.abs(r.x - p.x))[0]).x, high: 6, beside: 4}, {parts: [2], say: 'When it is out of breath, shoot its open heart', touch: 'When it is out of breath, stay near its heart', at: () => b().x, get high() { return up(b().y); }, beside: 5},
      {parts: [3], say: 'Shoot away from it. Your arrow flies round the world', touch: 'Stay on the ground. Arrows fly round the world', at: () => p.x + (Math.sign(p.x - b().x) || 1) * 70, high: 1.3, up: 2.4, beside: 3}],
  };
  function spotOf(f) { return {at: () => f().x, high: 1.2, up: 3.6, beside: 4}; }
  // While the boss changes its shape nobody can hit it: that time doesn't count.
  const CHANGES = ['roam', 'fallen', 'roar', 'break', 'storm', 'burst', 'rise', 'hoist', 'swallow', 'pour', 'enter', 'drink', 'turnHall', 'lampsOut', 'ram', 'grow', 'change', 'reel'];
  // What has been said is kept in the browser. Without storage (private window) it holds until the page is closed.
  const LV = typeof LEVEL === 'undefined' ? 1 : LEVEL.key || LEVEL.number || 1, KEY = 'elevenfold-tips-' + LV, said = new Set(); try { for (const id of JSON.parse(localStorage.getItem(KEY)) || []) said.add(id); } catch {}
  const keepTip = id => { if (said.has(id)) return; said.add(id); try { localStorage.setItem(KEY, JSON.stringify([...said])); } catch {} };
  const forgetTips = () => { said.clear(); try { localStorage.removeItem(KEY); } catch {} };
  const byHerself = () => globalThis.document?.documentElement?.dataset?.controls === 'touch' && globalThis.controls?.simple; // she aims and shoots, the player only moves
  let list = HINTS[LV] || []; if (typeof list === 'function') list = list(); list.forEach((h, i) => { h.id = `boss-${h.parts.join('')}`; h.boss = true; h.done = () => hitIn(h); h.onPhone = Object.create(h, {say: {value: h.touch}}); });
  let part = 0, who = null, lone = 0, last = 0, struck = false, shown = null, since = 0; const hitIn = h => struck || !h.parts.includes(boss.phase) || !awake();
  const worded = h => byHerself() ? h.onPhone : h;
  function bossHint() { // the hint to show now, or null. Call it once for each picture or step.
    const dt = Math.max(0, Math.min(now - last, 0.5)); last = now;
    if (!awake() || boss !== who || boss.phase !== part) { part = awake() ? boss.phase : 0; who = boss; lone = 0; struck = false; shown = null; } if (!part) return shown = null;
    if (boss.hits > 0) struck = true; if (struck) return shown = null; if (!CHANGES.includes(boss.mode)) lone += dt;
    if (shown) { since += dt; if (since > 3) keepTip(shown.id); return worded(shown); } // three seconds: long enough to have read it
    const h = list.find(h => h.parts.includes(part)); if (!h || lone < BOSS_WAIT || said.has(h.id) || h.wait && !h.wait()) return null; since = 0; return worded(shown = h);
  }
  Object.assign(globalThis, {bossHint, keepTip, forgetTips, tipsSaid: said, BOSS_HINTS: list, BOSS_WAIT});
})();
