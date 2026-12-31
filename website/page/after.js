// After a win: the way through the lit gate, and the last picture of the page: the giant is stairs and gate, Anselm is free. The rules' side of it is TAPE.after() (tape/run.js).
// Two numbers run it. fill: how much of the light lies over the fight or the film (1 = all gold: now the world behind it may change). open: how far the free morning has come out of that same light.
import {smooth, lerp, clamp01} from './view/kit.js';
import {dancePose} from './view/dances.js';
import {singer} from './sing.js';
import {putBowAway} from './bow.js';
import {low} from './low.js';
const X = x => x * .05, aspect = () => innerWidth / innerHeight;
const pose = (x, y, z, tx, ty, tz, fov) => [x, y, z, tx, ty, tz, fov], mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** the last picture, in metres from the gate (its x). Seen from the field in front: the stairs he became rise to the lit gate, before them Sella and Anselm on the bank, the sun beside them. Wide windows: the words at the left. Upright: words above and below */
export const SHOTS = {
  wide: () => ({cam: [-9.5, 1.55, 16.7, -9.1, 5.6, 0, 57], anselm: [-7.9, 9.9], sella: [-6.45, 10.1], cage: [-1.1, -3], people: [[2.6, 1.1], [3.7, 2.2], [5, .7], [-13.4, 1.4]], sun: .44, light: .35}),
  tall: () => ({cam: [-3.2, .9, 23.5, -3.2, 1.9, 0, 74], anselm: [-4.35, 14.2], sella: [-2.75, 14.4], cage: [-.8, -3], people: [[2.5, 1.1], [3.4, 2], [4.4, .7]], sun: .57, light: .35}),
};
const shot = () => aspect() < 1.1 ? SHOTS.tall() : SHOTS.wide();
const gateAt = () => [X(gate.x), 10.3 + 1.75, -.9];
export function createAfter({film, still, beat = () => null}) {
  const A = {fill: 0, open: 0, on: false, leaving: null}; let from = null, last = null, seconds = 0, spot = null; const V = {};
  const final = () => { const g = X(gate.x), c = shot().cam; return pose(g + c[0], c[1], c[2], g + c[3], c[4], c[5], 360 / Math.PI * Math.atan(Math.tan(c[6] * Math.PI / 360) * low.zoom)); };
  const near = () => { const [x, y, z] = gateAt(); return pose(x - .5, y - .1, z + 3.1, x, y, z, 46); }, out = () => { const [x, y, z] = gateAt(); return pose(x - 2.6, y - .4, z + 6.2, x - .1, y - .1, z, 48); };
  /** where the camera is now, or null: the page's and the game's own cameras go on */
  const now = () => {
    if (A.on) return mix(out(), final(), still ? 1 : 1 - (1 - clamp01(A.open)) ** 2.6);
    const L = A.leaving; if (!L || !from || !gate) return null; if (still) return from;
    const [x, y, z] = gateAt(), look = pose(x - 2.2 - 3 * Math.min(1, aspect()), y - 1.1, z + (aspect() < 1 ? 17 : 12.5), x - .6, y - .5, z, 42), a = smooth(0, 3, L.t); return mix(mix(from, look, a), near(), clamp01((L.gone || 0) / 2.3) ** 2.2);
  };
  film.own = (camera, focus) => { V.camera = camera; const q = now(); if (!q) { const d = 12, e = camera.matrixWorld.elements; last = pose(...camera.position.toArray(), camera.position.x - e[8] * d, camera.position.y - e[9] * d, camera.position.z - e[10] * d, camera.fov); return false; }
    focus.set(q[3], q[4], 0); camera.fov = q[6]; camera.position.set(q[0], q[1], q[2]); camera.lookAt(q[3], q[4], q[5]); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return true; };
  /** the sky of the last picture: the sun comes up behind the gate */
  A.sky = () => { const s = shot(); film.sun = s.sun; clock.light = film.light = film.lit = s.light; };
  /** who stands where in it. look() runs right before each picture is drawn */
  A.stage = () => { const s = shot(), g = gate.x; Object.assign(mate, {x: g + s.anselm[0] * 20, z: s.anselm[1]}); Object.assign(p, {x: g + s.sella[0] * 20, face: s.sella[0] > s.anselm[0] ? -1 : 1}); cam = p.x - VIEW.w / 2; near2 = units.filter(u => Math.abs(u.x - g) < 900); };
  let near2 = [];
  /** her soldiers stand there and listen: held in their places after each tick of the rules */ A.hold = () => { const s = shot(), g = gate.x; near2.forEach((u, i) => { const q = s.people[i]; if (q) Object.assign(u, {x: g + q[0] * 20, aside: q[1], face: q[0] > -5 ? -1 : 1, mode: 'stand', t: 0, hurt: 0}); else u.x = g - 620 - i * 24; }); };
  // Sella dances to his song: the moves of the party on the last floor (view/dances.js, from levels/12), eight beats each. As long as the last picture is on, her figure asks the dance for its pose instead of the game
  const DANCE = ['groove', 'headspin', 'disco', 'spin', 'headspin', 'floss', 'kick', 'headspin', 'clap', 'twist']; let first = null, steps = 0, hers = null, game9 = null;
  const dance = h => {
    if (still || !h || h === hers) return; rest9(); hers = h; game9 = h.update; A.sing = singer(h.root); A.bow = putBowAway(h.root);
    h.update = (dt, s) => { steps += dt * 1.5; const b = beat() ?? steps; game9.call(h, dt, {...s, aim: null, drawn: 0, pose: dancePose, dance: DANCE[(Math.floor(b / 8) - (first ??= Math.floor(b / 8)) + DANCE.length * 99) % DANCE.length], beat: b, seed: .3, yaw: -.3}); A.sing(beat()); A.bow.away(); };
  };
  const rest9 = () => { if (!hers) return; A.sing.stop?.(); hers.update = game9; A.bow.back(); hers.J.base.rotation.set(0, 0, 0); hers.J.base.position.set(0, 0, 0); hers.over = 0; first = null; hers = null; };
  A.look = V3 => { dance(V3.hero); const s = shot(); V3.hero.root.position.z = s.sella[1]; A.cage ||= V3.scene.children.find(o => 'friend' in o.userData && o.children.length === 2); const c = A.cage?.children[0]; if (c) c.position.set(s.cage[0], 0, s.cage[1]); for (const n of A.cage?.children[1].children || []) if (n.renderOrder === 5) n.position.x += .6; /* his notes rise beside his face, not over it */ };
  A.tidy = () => { rest9(); A.cage?.children[0].position.set(0, 0, 0); };
  A.leave = () => { from = last; A.leaving = {t: 0, gone: 0}; };
  A.stay = () => { A.leaving = null; from = null; };
  A.light = () => A.on ? 1 - smooth(0, .8, A.open) : A.leaving ? (.2 * smooth(.2, 2.4, A.leaving.t) + .8 * smooth(.2, 2, A.leaving.gone)) : smooth(.04, 1, A.fill);
  /* ---------- the light and the gold in the air, on the sheet over the picture ---------- */
  const petals = []; let owed = 0; const TINT = ['#ffdf98', '#f7ad4e', '#ffedcc', '#ffc870', '#fff3d6'];
  // soft rays, painted once: a fan of light, fading outwards
  let rays = null; const sheaf = () => { if (rays) return rays; const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'); if (!q.createConicGradient) return null; const f = q.createConicGradient(0, 256, 256), n = 96; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, v = Math.max(0, .42 * Math.sin(a * 7 + 1) + .34 * Math.sin(a * 11 + 2.6) + .3 * Math.sin(a * 17) - .12); f.addColorStop(i / n, `rgba(255,196,112,${(v * .8).toFixed(3)})`); } q.fillStyle = f; q.fillRect(0, 0, 512, 512); q.globalCompositeOperation = 'destination-in'; const m = q.createRadialGradient(256, 256, 0, 256, 256, 256); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.1, 'rgba(0,0,0,.12)'); m.addColorStop(.3, 'rgba(0,0,0,.75)'); m.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = m; q.fillRect(0, 0, 512, 512); return rays = c; };
  const dot = document.createElement('canvas'); { dot.width = dot.height = 48; const q = dot.getContext('2d'), m = q.createRadialGradient(24, 24, 0, 24, 24, 24); m.addColorStop(0, '#fff0cc'); m.addColorStop(.16, '#ffe3a4'); m.addColorStop(.34, 'rgba(255,196,104,.42)'); m.addColorStop(1, 'rgba(255,170,80,0)'); q.fillStyle = m; q.fillRect(0, 0, 48, 48); }
  const heart = (w, h) => { let to = [w * .6, h * .42]; if (V.camera && gate && (A.on || A.leaving)) { const e = V.v ||= V.camera.position.clone(); e.set(...gateAt()).project(V.camera); if (e.z < 1) to = [(1 + e.x) * w / 2, (1 - e.y) * h / 2]; } return to; };
  // Everything this sheet will need, once and unseen, one kind of it in each picture: when the giant has fallen, long before the light grows
  let ready = 0; A.prepare = (g, w, h) => {
    if (ready > 5) return false; const n = ready++; g.save(); g.globalAlpha = .004;
    if (n === 0) sheaf();
    else if (n === 1 && rays) { g.globalCompositeOperation = 'lighter'; g.translate(w / 2, h / 2); g.rotate(.4); g.drawImage(rays, -w, -w, 2 * w, 2 * w); }
    else if (n === 2) { const f = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w); f.addColorStop(0, 'rgba(255,228,168,.9)'); f.addColorStop(.3, 'rgba(255,212,134,.8)'); f.addColorStop(.62, 'rgba(250,186,98,.6)'); f.addColorStop(1, 'rgba(232,138,62,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); }
    else if (n === 3) { const f = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w); f.addColorStop(0, 'rgba(255,206,122,.42)'); f.addColorStop(.3, 'rgba(255,184,96,.2)'); f.addColorStop(1, 'rgba(255,150,70,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = f; g.fillRect(0, 0, w, h); }
    else if (n === 4) { g.drawImage(dot, w / 2, h / 2, 9, 9); g.fillStyle = TINT[0]; g.translate(w / 2, h / 2); g.rotate(.3); g.scale(1, .6); g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(0, -3, 4, 0); g.quadraticCurveTo(0, 3, -4, 0); g.fill(); }
    g.restore(); return true;
  };
  A.waits = () => ready < 6;
  A.busy = () => A.light() > .002 || petals.length > 0 || A.on;
  A.paint = (g, w, h, dt) => {
    const k = clamp01(A.light()), to = heart(w, h), R = Math.hypot(w, h); seconds += dt; if (!spot || k < .02) spot = to; else { const f = 1 - Math.exp(-dt * (k > .97 ? 5 : 14)); spot = [lerp(spot[0], to[0], f), lerp(spot[1], to[1], f)]; } const [x, y] = spot;
    if (k > .002) {
      const r = R * (.07 + 1.25 * k ** 1.7), a = smooth(0, .3, k), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,228,168,${.96 * a})`); q.addColorStop(.3, `rgba(255,212,134,${.9 * a})`); q.addColorStop(.62, `rgba(250,186,98,${.62 * a})`); q.addColorStop(1, 'rgba(232,138,62,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      const ray = .5 * smooth(.02, .35, k) * (1 - smooth(.72, .98, k)); if (ray > .01 && sheaf()) { g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = ray; for (const [turn, size] of [[.045, 1.9], [-.03, 1.5]]) { g.rotate(still ? .4 : seconds * turn + size); const n = r * size; g.drawImage(rays, -n, -n, 2 * n, 2 * n); } g.restore(); }
      const all = smooth(.62, .97, k); if (all > 0) { const f = g.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, '#ffe6b2'); f.addColorStop(.35, '#ffcf7c'); f.addColorStop(1, '#ef9c46'); g.globalAlpha = all; g.fillStyle = f; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    }
    const shine = A.on ? 1 - smooth(.05, .6, k) : 0; if (shine > 0) { g.globalAlpha = shine; const n = R * .34, c = g.createRadialGradient(x, y, 0, x, y, n); c.addColorStop(0, 'rgba(255,206,122,.42)'); c.addColorStop(.3, 'rgba(255,184,96,.2)'); c.addColorStop(1, 'rgba(255,150,70,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; g.fillRect(x - n, y - n, 2 * n, 2 * n); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } // the gate goes on shining
    if (still) return; const size = Math.min(w, h) / 420 + .45; owed += dt * (A.on ? 5 + 34 * k : A.leaving ? 8 + 60 * k : 0); if (owed > 6) owed = 6;
    while (owed >= 1 && petals.length < 110) { owed--; const m = Math.random() * 6.2832, v = (.06 + .4 * Math.random()) * (k > .3 ? 2.1 : .55), far = k > .3 ? Math.random() * .16 * R : 10; petals.push({x: x + Math.cos(m) * far, y: y + Math.sin(m) * far, vx: Math.cos(m) * v * w - (A.on ? .05 * w : 0), vy: Math.sin(m) * v * h * .8, age: 0, life: 4.5 + Math.random() * 5, s: (1.6 + 3.4 * Math.random() ** 2) * size, turn: Math.random() * 6, spin: .8 + Math.random() * 2.4, tint: TINT[Math.random() * 5 | 0], spark: Math.random() < .35}); }
    for (let i = petals.length; i--;) { const b = petals[i]; b.age += dt; const f = Math.exp(-dt * .75); b.vx = b.vx * f - w * .012 * dt; b.vy = b.vy * f + h * .022 * dt; b.x += (b.vx + Math.sin(b.age * 1.3 + b.turn) * 14) * dt; b.y += (b.vy + Math.cos(b.age * 1.7 + b.turn) * 7) * dt; if (b.age > b.life || b.y > h + 20 || !A.on && !A.leaving && b.age > 1.2) { petals.splice(i, 1); continue; }
      const a = smooth(0, .5, b.age) * (1 - smooth(b.life - 1.4, b.life, b.age)) * .92; g.globalAlpha = a; g.fillStyle = b.tint; if (b.spark) { const n = b.s * (2.1 + .5 * Math.sin(b.age * 5 + b.turn)); g.drawImage(dot, b.x - n, b.y - n, 2 * n, 2 * n); } else { g.save(); g.translate(b.x, b.y); g.rotate(b.turn + b.age * b.spin * .6); g.scale(1, .35 + .65 * Math.abs(Math.cos(b.age * b.spin + b.turn))); g.beginPath(); g.moveTo(-b.s * 1.5, 0); g.quadraticCurveTo(0, -b.s * 1.25, b.s * 1.5, 0); g.quadraticCurveTo(0, b.s * 1.25, -b.s * 1.5, 0); g.fill(); g.restore(); } } g.globalAlpha = 1;
  };
  return A;
}
