// Shared by all the tools here: opens a build and plays a scene of scenes.json, always with the same clock, random numbers and keys, so that two builds or two looks can be laid beside each other.
// Every picture on the way is drawn (30 a second), because the field remembers what it has seen. LEVEL=03: which floor, its scenes are in scenes-03.json. GRASS=a (b, c): with ?grass=a; without it: the floor as it is today. PHONE=1: as a phone, 844x390 points, 1266x585 in the picture. CHROME=1: the real graphics card.
// A scene: id = a jump of the developer menu, or jump = {day, town, rifts, part, t}: one of our own, x = where she stands (pixels, 20 to a metre), clock = another time of day, mobs = [kind, x] that come in, empty = nobody else about, pace = how fast she walks, keys = [second, key, seconds held], wait = the moment of the still picture, film = how long its film is.
const path = require('path'), fs = require('fs'), {open} = require('../../tests/browser.js'), SCENES = JSON.parse(fs.readFileSync(path.join(__dirname, `scenes-${process.env.LEVEL}.json`), 'utf8'));
const LOOK = /^([a-e]|today)$/.test(process.env.GRASS || '') ? process.env.GRASS : '';
exports.SCENES = SCENES; exports.names = s => s.split(',').filter(x => SCENES[x]);
exports.start = async (dir, size) => {
  const o = await open(path.resolve(dir), {size, before: (LOOK ? `history.replaceState(null,'','/?grass=${LOOK}');` : '') + (process.env.PHONE ? `Object.defineProperty(window,'devicePixelRatio',{value:3});` : '') /* an iPhone's sharpness */ || null});
  await o.page.evaluate(() => { V.quality.set(V.PHONE ? V.quality.most : 0) /* phones always play with their simplest picture */; const SPRINT = TUNE.sprintAfter;
    // begin(scene): the scene stands at its first moment. go(rate): on by one picture of 1/rate seconds.
    window.begin = async sc => { window.KEEP = 1; window.CLOCK = 1e6; seed(7); shake = 0; freeze = 0; window.S = {i: 0, t: 0, sc, down: new Map()}; if (sc.id === 'title') { menu.open('title'); V.draw3(.03, true); await new Promise(r => setTimeout(r, 400)); return; }
      menu.close(); state = 'ready'; reset(); state = 'play'; if (sc.jump) { const at = JUMPS.findIndex(j => j.id === 'grass-scene'), j = {group: 'Places', id: 'grass-scene', name: '', x: sc.x, ...sc.jump}; if (at < 0) JUMPS.push(j); else JUMPS[at] = j; } devJump(sc.jump ? 'grass-scene' : sc.id); if (sc.x !== undefined) { p.x = sc.x; p.y = standAt(p.x, p); cam = p.x - VIEW.w / 2; }
      if (sc.clock) Object.assign(clock, sc.clock); if (sc.pace) K.run = sc.pace; TUNE.sprintAfter = sc.pace ? 20 : SPRINT;
      if (sc.empty) { units.length = 0; mobs.length = 0; } if (sc.mobs) { mobs.length = 0; for (const [kind, x] of sc.mobs) spawnMob(kind, x, {raid: true, awake: true}); }
      views.snap = true; for (let i = 0; i < 6; i++) { CLOCK += 7.5; V.draw3(.0075, false); } };
    window.go = (rate = 30, draw = true) => { const n = 120 / rate, title = S.sc.id === 'title'; if (title) CLOCK += 1000 / rate;
      else for (let k = 0; k < n; k++) { const t = S.t; seed(1e4 + S.i++); if (S.sc.empty) mobs.length = 0; for (const [at, key, long] of S.sc.keys || []) if (t >= at - 1e-6 && t < at + 1 / 120 - 1e-6) { press(key); if (long) { held.add(key); S.down.set(key, at + long); } }
        for (const [key, end] of S.down) if (t >= end) { held.delete(key); S.down.delete(key); } p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; S.t += 1 / 120; }
      if (draw) { seed(5e5 + S.i); V.draw3(1 / rate, title); } };
    window.over = () => { for (const k of S.down.keys()) held.delete(k); S.down.clear(); TUNE.sprintAfter = SPRINT; };
    window.play = async sc => { await begin(sc); const n = Math.round(sc.wait * 30); for (let i = 0; i < n; i++) { go(); if (i % 15 === 14 && i < n - 1 /* a finished picture is gone after a pause */) await new Promise(r => setTimeout(r, 0)); } };
  });
  return o;
};
exports.write = (f, url) => { fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); };
exports.said = bad => console.log(bad.length ? 'ERRORS:\n' + [...new Set(bad)].join('\n').slice(0, 2500) : 'no errors');
