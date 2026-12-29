// ElevenFold, level 12: the voice of the band, Nerys, IS the last boss (Arnaud, 2026-12-28: "when you kill the boss , you realize she is actually the boss"; pictures and voice approved the same day: "nice").
// The black sun in the dragon is its heart. When the dragon falls, the heart sinks to the bridge and opens (view/heart.js), and she kneels inside. She tells what she did, while whoever plays stands beside her: a few seconds of film, holding E ends it. The way up is hers to open: it takes nobody before she has spoken.
// Then the choice is the player's: forgive her (a flame flies down to her), and she sings with the band; or go up without her. Who goes without her is asked once: "Leave Nerys behind?" (Arnaud: "make sure you are remembered when you take the portal").
// Nothing before the fall may give her away, and nothing outside the game.
// On mate (core/rules/band.js): tale: seconds she has been speaking, told: she is done, skip: how long E is held, ask: {who, pick: -1 none yet, 0 leave, 1 forgive, t}, asked, gift: {x, y, t} the flame on its way from the top of the stairs down to her.
// Loaded after turn.js. The film, the words and the panel: view/nerys.js.
const NERYS = {opens: 5.5, leads: 4.8, begins: 6.3, late: 10, stands: [39, 63], talks: 26.3, skip: 0.7, deaf: 0.45, flies: 1, z: -0.35}; // seconds after the fall: the heart is open, whoever plays is led to her, she speaks as soon as they are there, or in any case. stands: px beside her, for one and for two. deaf: seconds in which the question takes no answer yet, for whoever still presses
const telling = () => !!mate && mate.free === null && !mate.told, led = () => telling() && mate.age >= NERYS.leads;
LEVEL.traitor = true; LEVEL.tells = telling; LEVEL.gives = 'Forgive Nerys'; LEVEL.rises = 1.8; // core/rules/band.js. rises: seconds in which she gets up from her knees (rise() in view/mate.js)
{ const was = {step, press, shoot, stepPlayer, stepBand, climbOut};
  stepPlayer = dt => {
    if (!led()) return was.stepPlayer(dt);
    const keys = [...held], to = mate.x + NERYS.stands[p.who ? 1 : 0] - p.x; held.clear(); p.aim = null; p.safe = Math.max(p.safe, 0.5); if (Math.abs(to) > 5) held.add(to > 0 ? 'KeyD' : 'KeyA'); else { p.vx = 0; p.face = -1; }
    was.stepPlayer(dt); held.clear(); for (const k of keys) held.add(k);
  };
  shoot = d => { if (!led()) was.shoot(d); };
  press = code => { if (mate?.ask) return chooses(code); if (!led() && !mate?.gift) was.press(code); };
  stepBand = dt => {
    const fell = !mate; was.stepBand(dt); if (!mate) return; if (fell) { mate.z = NERYS.z; if (!boss.crumble) mate.age = NERYS.opens; } // no fall to be seen: the scene of the developer menu
    if (!telling()) return;
    if (mate.tale === undefined) { if (mate.age >= NERYS.late || mate.age >= NERYS.begins && heroes().every(q => q.ground && Math.abs(q.x - mate.x - NERYS.stands[q.who ? 1 : 0]) < 8)) mate.tale = 0; return; }
    mate.tale += dt; let holds = false; each(() => { holds ||= held.has('KeyE'); }); mate.skip = !holds ? 0 : mate.skip === undefined ? undefined : mate.skip + dt; // undefined: E was still down from before
    if (mate.tale >= NERYS.talks || mate.skip >= NERYS.skip) { mate.told = true; each(() => { p.leave = -1; }); prize(); }
  };
  climbOut = () => {
    if (!mate || mate.free !== null || mate.asked) return was.climbOut(); if (mate.ask || !leavesNow()) return;
    mate.ask = {who: p.who || 0, pick: -1, t: 0}; for (const q of heroes()) q.vx = 0; sfx.pick();
  };
  // While the question is open, and while the flame flies, the world waits.
  step = dt => {
    if (state !== 'play' || !mate?.ask && !mate?.gift) return was.step(dt); now += dt;
    if (mate.ask) { mate.ask.t += dt; return; }
    if ((mate.gift.t += dt) >= NERYS.flies) { mate.gift = null; freeMate(); goesUp(); }
  };
  // Left and right choose, E takes it; so do the buttons of the panel (view/nerys.js). With two players, the one who stands in the way out answers; on one keyboard both can.
  function chooses(code) {
    const a = mate.ask; if (team && !two.duo.leash && p.who !== a.who) return;
    if (/^(KeyA|ArrowLeft)$/.test(code) && a.pick !== 0) { a.pick = 0; sfx.pick(); } else if (/^(KeyD|ArrowRight)$/.test(code) && a.pick !== 1) { a.pick = 1; sfx.pick(); }
    if (!/^(KeyE|KeyW|Space)$/.test(code) || a.t < NERYS.deaf || a.pick < 0) return;
    mate.ask = null; mate.asked = true; if (!a.pick) return goesUp(); const q = heroes().find(q => (q.who || 0) === a.who) || p; mate.gift = {x: q.x, y: q.y - 22, t: 0}; sfx.shine();
  }
  const goesUp = () => { let gone = false; each(() => { if (gone || !atExit()) return; p.leave = TUNE.leave; was.climbOut(); gone = true; }); };
  // What the dragon leaves behind falls only now, so that nothing glitters beside her while she speaks.
  const prize = () => { chestLoot({x: mate.x - 52, y: 200, q: BEST}); dropCoins(mate.x - 30, 130, 12); };
}
