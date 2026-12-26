// What the floating elf says on this floor, besides the one line about the boss (core/elf/boss-hints.js). Loads last, only reads the rules.
// The first time one of your arrows falls into the canal it explains the cormorant (Arnaud, 26 December 2026: "yes maybe elf can explain they are on your side"). Once, ever: after three seconds on the screen it is kept in the browser.
const BIRD_TIP = {id: 'bird', say: 'The bird is on your side. It fetches arrows and hits monsters', at: () => flock[0]?.perch, high: 1.9, up: 1.2, stays: 7, over: () => tipsSaid.has('bird')}; // it points at the post the bird flies to; stays: seconds
let birdTold = 0, birdSays = false, birdLast = 0, birdRun = null; // how long it has been on the screen
function nextTip() {
  const dt = Math.max(0, Math.min(now - birdLast, 0.5)); birdLast = now; if (run !== birdRun) { birdRun = run; birdSays = false; birdTold = 0; } // a new game
  const boss_ = bossHint(); if (boss_ || gate) { birdSays = false; return boss_; }
  if (birdSays) { birdTold += dt; if (birdTold > 3) keepTip(BIRD_TIP.id); if (birdTold > BIRD_TIP.stays) birdSays = false; }
  else if (!birdTold && !BIRD_TIP.over() && !awake() && arrows.some(a => mine(a) && (a.mode === 'float' || a.mode === 'carried'))) birdSays = true;
  return birdSays ? BIRD_TIP : null;
}
HELPS.push({id: 'tips', name: 'Show the tips again', act: () => { forgetTips(); birdRun = null; }}); // in the developer menu
