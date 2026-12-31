// The page: where you are in it says which moment of the game you see.
import * as T from 'three';
import {createPlayer} from './tape/player.js';
import {loadRules, loadTape, loadView} from './engine.js';
import {buttons, createSound, notes} from './extras.js';
import {film} from './film.js';
import {barleyAir} from './barley-air.js';
import {HAND, ROAD, createArrival, createCloud} from './arrive.js';
import {letter} from './letters.js';
import {createAfter} from './after.js';
import {createPace} from './pace.js';
import {startPrograms} from './view/programs.js';
import {createRoad, createRing, createStory} from './road.js';
import {CASTLE, FAR, NIGHT, TOWN} from './view/parts.js';
import {createTouch} from './touch.js';
import {low as lying} from './low.js';
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const canvas = $('#c'), veil = $('#veil'), hands = $('#hands'), take = $('#take'), root = document.documentElement;
for (const e of document.querySelectorAll('#end h2, #after h2, #after .line, #top .line')) letter(e, e.textContent.trim());
buttons(); const sound = createSound();

/* ---------- the way: [screens from the top, what is seen there] ---------- */
const AIR = 2.2, DROP = 2.02, FLY = AIR + DROP + 2; // screens of the port and the flight; and of the arrival after it (arrive.js), up to the tape
// [screens after the opening, second of the tape]. Slower where there is something to watch
let WAY = [[0, HAND], [22.6, 112]], roar = 1e9; // roar: the second in which the giant is awake: the last words come with it
const WORDS = [ // [from, to, words] in seconds of the tape
];
let END = 22.6, H = 1, L = 0, won = false; const MORE = 1.3; // won: he was beaten since the page was opened. MORE: screens after the roar for the morning after it
// Whoever scrolls on while the castle is still loading flies on (road.js). When it is there, the page grows by the way they flew: they land at the castle, not in the evening, and nothing of the story is skipped. more9: those screens. They stay a stretch of flight, also on the way back
const FAR9 = FLY + 5.24; // the tape waits here, before nightfall, for all that stands behind the portal
let more9 = 0; const spot = (r = scrollY / H) => !more9 || r <= WAIT ? r : r < JOIN + more9 ? WAIT : r - more9, inFlight = () => more9 > 0 && scrollY / H > WAIT && scrollY / H < JOIN + more9;
const measure = () => { H = innerHeight; L = H * (FLY + END + .3 + more9 + (won ? MORE : 0)); $('#way').style.height = L + Math.max(H, lying.now ? $('#stage').clientHeight : 0) + 'px'; };
const tapeAt = y => { const s = y / H - FLY; let i = 1; while (i < WAY.length - 1 && WAY[i][0] < s) i++; const [a, t] = WAY[i - 1], [b, u] = WAY[i]; return t + (u - t) * Math.min(1, (s - a) / (b - a)); }; // above the tape it reads on backwards: so the way back into the arrival does not stop first

/* ---------- words ---------- */
let lines = []; const words = list => { $('#words').replaceChildren(...list.map(([a, b, w]) => { const h = document.createElement('h2'); letter(h, w); if (a < 0) h.classList.add('low'); return h; })); lines = [...$('#words').children].map((el, i) => ({el, from: list[i][0], to: list[i][1], on: -1})); };
function speak(t) { for (const l of lines) { const a = Math.min(smooth(l.from, l.from + .9, t), 1 - smooth(l.to - .9, l.to, t)) * (mode === 'tape' || mode === 'arrive' ? 1 - smooth(.3, .9, road.cover) : 0); if (a !== l.on) { l.on = a; l.el.style.opacity = a; l.el.style.visibility = a > .01 ? 'visible' : 'hidden'; } } }

// The end stands still in front of the giant. It comes with his roar, wherever the page is scrolled to then
const end = $('#end'); let ended = -1, early = 0; const close = t => { const a = Math.max(smooth(0, 1, early), mode === 'tape' && !won ? smooth(roar + 1, roar + 1.7, t) : 0); if (a === ended) return; ended = a; end.style.opacity = a; end.style.transform = still || a === 1 ? '' : `scale(${1.06 - .06 * a})`; end.style.visibility = a > .01 ? 'visible' : 'hidden'; };
const last2 = $('#after'); let told = -1; const speakAfter = () => { const a = mode === 'after' ? smooth(.72, 1, after.open) : 0; if (a === told) return; told = a; last2.style.opacity = a; last2.style.visibility = a > .01 ? 'visible' : 'hidden'; };
/* ---------- the road ahead is still loading (road.js) ---------- */
const WAIT = AIR - .42, JOIN = AIR * .935, LAND9 = AIR + .75, road = createRoad({still}), story = createStory({still}), ring = createRing(), models = /\.glb$/; // WAIT: where the ship flies on until the castle's floor is there
let got = 0, warmed = 0, laid = 0, ripe = 0, light9 = 0; { const real = window.fetch; window.fetch = async (a, b) => { const r = await real(a, b); if (models.test(String(a?.url || a).split('?')[0])) got++; return r; }; } // what has come so far
const SHARE = {town: CASTLE.length + TOWN.length, 7: NIGHT.length, [FAR9]: FAR.length}, laidPart = () => game ? Math.min(.97, (got - laid) / (SHARE[hold] || 1)) : Math.min(.97, .8 * Math.min(1, got / SHARE.town) + .035 * warmed);
// The end of the page always has its words and buttons, also while the giant is still on his way
const closing = dt => { const on = !won && mode !== 'play' && mode !== 'after' && spot() > FLY + END - .75 && (!game || road.behind); early = clamp(early + (on ? dt : -dt) / .5, 0, 1); root.classList.toggle('atend', on); if (!game && mode === 'opening') close(0); };
/* ---------- the picture ---------- */
const R = window.R3 = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'}), programs = window.PROGRAMS = startPrograms(R, coarse); let arrival = null, way = 0; const cloud = createCloud(R); let opening = null, game = null, player = null, mode = 'opening', drift = 0, was = 0, shown = 0, last = 0, playAt = 0, fade = 0;
const g = veil.getContext('2d');
function hide() { if (fade > .6 || road.cover > .98) return; if (document.hidden) return; if (veil.width !== canvas.width || veil.height !== canvas.height) { veil.width = canvas.width; veil.height = canvas.height; } if (mode === 'opening') sky(0); else if (mode === 'arrive') land(0); else game.V.draw3(0, false); g.drawImage(canvas, 0, 0, veil.width, veil.height); if (inked && mode !== 'opening' && mode !== 'arrive') g.drawImage(sheet, 0, 0, veil.width, veil.height); fade = 1; veil.style.opacity = 1; }
let hiding = false; const jumped = what => { if (!game || hiding || what === 'back') return; if (what === 'there') { game.V.views.snap = game.V.views.fresh = true; return; } hiding = true; try { hide(); } finally { hiding = false; } game.V.views.snap = true; };

let hudIn = 1; // the game's signs come on softly after the arrival
let flown = 0; // how far the flight is, 0 to 1. way: the same in screens, a little behind the page, through the arrival too
let thick = 0, lags = false; // a run through the cloud: it opens in its own time, not in two pictures
const misty = () => way < AIR ? smooth(AIR - .4, AIR - .05, way) : 1 - smooth(AIR + .05, AIR + .5, way), veiled = dt => cloud.draw(dt, thick = Math.max(misty(), road.trip || lags ? thick - dt / .6 : 0), way - AIR + .4, Math.max(opening?.bright || 0, smooth(AIR - .15, AIR + .22, way)), still);
const sky = dt => { flown = clamp(way / AIR, 0, 1); flown += Math.max(0, .935 - flown) * (1 - Math.exp(-road.pull / 2.2)); opening?.draw(dt, flown, road); veiled(dt); }, land = dt => { film.w = film.s = 1; film.at(HAND); const w = way - AIR; arrival.draw(dt, w < DROP ? Math.max(0, w) / DROP * ROAD : ROAD + (1 - ROAD) * Math.min(1, (w - DROP) / (FLY - AIR - DROP))); veiled(dt); };
function turnTo(next) { // the renderer is one, the port and the game take turns. Between them lies the cloud, or the veil after a jump
  if (mode === next) return; if (mode === 'opening') opening?.leave(); if (mode === 'arrive') arrival.leave(); const ours = mode !== 'opening'; mode = next;
  if (next === 'opening') { opening?.enter(); return; } if (!ours) game.V.resize(); if (next === 'arrive') { sound.ship(.2); arrival.enter(ours && way > FLY - 1); }
}
function onTheWay(dt, s) { // the port, the flight and the arrival: everything before the tape
  const to = game ? s : Math.min(s, AIR - .42); if (Math.abs(to - way) > 1.7) { hide(); way = to; } else { let next = way + (to - way) * (1 - Math.exp(-dt * 9)); if (Math.abs(to - next) < 1e-4) next = to; if ((way - AIR) * (next - AIR) < 0 && Math.abs(way - AIR) > .05) next = AIR + (way < AIR ? -.04 : .04); way = next; } way = Math.min(way, FLY); // it runs into the tape at full speed: waiting for the last bit made a jump of half a second. Never past the cloud without one picture inside it
  turnTo(way < AIR ? 'opening' : 'arrive'); lags = !!road.trip || lags && thick > misty(); hudIn = 0; $('#hud').style.visibility = 'hidden'; close(0); if (mode === 'opening') sky(dt); else land(dt); passing(dt);
  player2(); sound.ship(way < .1 ? .05 : clamp(.35 - Math.abs(way - 1.2) * .1, .05, .35)); speak((way - FLY) / 3.25 * 10); if (road.cover > .98) ripe++;
}
function aim(y, dt) { // where the tape should be: the place in the page, and a little further while you stand still, because the game goes on
  const base = tapeAt(y), moved = base - was; was = base; if (moved > 0) drift = Math.max(0, drift - moved * .55); else if (moved < 0) drift = Math.max(0, drift + moved * .55);
  const q = player.chapter, end = q ? (q.from + q.steps) / 120 - .1 : 1e9; if (Math.abs(moved) < .001 && !still && y / H > FLY) drift += dt * (drift < 6 ? 1 : drift < 9 ? .4 : drift < 12 ? .15 : 0);
  if (q && base < end && base + drift > end) drift = Math.max(0, end - base); drift = Math.min(drift, Math.max(0, base - HAND) * 1.6); /* none left at the hand-over: the tape must not run back a few seconds at once */ return base + drift;
}
let ready9 = 0; const flyOn = s => { if (!ready9) ready9 = performance.now(); return mode === 'opening' && road.waits && !road.trip && s > hold && performance.now() - ready9 < 7000; }; // the town is there, but the visitor is far beyond it: she flies on until the next stretch is there too, or he would go through two clouds
let tempo = null, wasY = -1, moved = 0; // pace.js: the picture gets simpler where it comes late
const words9 = [$('#end .get').lastElementChild, $('#after .get').lastElementChild];
const end9 = () => film.wakeFrom && film.t > roar + .3; // the giant and the free morning are seen whole (low.js)
let before9 = null; // what is prepared unseen, right before the page draws its picture (slices.js)
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; } let y = scrollY, s = spot(); const raw = y / H; if (y !== wasY || mode === 'play') { wasY = y; moved = now; }
  const calm = now - moved > 25000; if ((calm || tempo?.half) && now - last < 26) return; // nobody has scrolled for a while: 30 pictures a second are enough
  const gap = (now - last) / 1000, dt = clamp(gap || .016, 0, .1); last = now; lying.tick(dt, mode === 'play' ? .85 : mode === 'after' || end9() ? .5 : mode === 'tape' ? film.t < 45 ? .8 : .65 : .35, false, mode === 'after' ? words9[1] : end9() && mode === 'tape' ? words9[0] : null); if (tempo && !calm) { if (mode === 'opening') tempo.rest(); else tempo.follow(gap); } before9?.();
  if (mode !== 'play' && mode !== 'after') { if (road.cover < .98) ripe = 0; s = inFlight() ? road.step(raw, WAIT, dt, !!game, () => ripe > 2, raw) : road.step(s, game && !flyOn(s) ? hold : WAIT, dt, !!game, () => ripe > 2, raw, !!game && mode !== 'opening' && !won, game && mode === 'opening' && !story.leapt && s > WAIT ? LAND9 : Infinity); s = story.step(s, dt, !game || !!road.trip || road.cover > 0 || mode === 'opening' && (road.waits || road.live > .01) || inFlight() || won, gap, raw); y = s * H; if (road.waits && mode !== 'opening') there9 = smooth(hold - 1.2, hold, s); } // from here on: the place that is shown
  ring.show(road.waits && (mode === 'opening' || there9 > .9) && !inFlight() && !road.trip && mode !== 'play' && mode !== 'after', road.stay, laidPart(), dt); closing(dt);
  if (mode === 'play') { if (!dip && Math.abs(y - playAt) > (coarse ? 110 : 24) && !after.leaving?.through) giveBack(); if (y !== lastY) { lastY = y; quietY = 0; } else if ((quietY += dt) > .6) playAt = y; play(dt); } // a thumb that slips is not a wish to leave: only one clear swipe
  else if (mode === 'after') free(dt, s);
  else if (!game || (mode === 'tape' ? s < FLY && (s < FLY - 1.7 || player.step <= HAND * 120 + 2) : way < FLY && (s < FLY || s < way + 1.7))) { if (mode === 'tape' && s < FLY - 1.7) hide(); else if (mode === 'tape') way = FLY; onTheWay(dt, s); }
  else {
    if (mode !== 'tape') { const glides = mode === 'arrive' && way >= FLY; if (!glides) hide(); turnTo('tape'); way = FLY; sound.ship(0); $('#hud').style.visibility = ''; $('#player').hidden = true; if (!glides) { game.V.views.fresh = true; game.V.views.snap = true; } drift = 0; was = tapeAt(y); } if (s < FLY) drift = 0;
    const goal = Math.min(aim(y, dt), tapeAt(hold * H)) * 120, from = player.step; let to = goal; if (road.cover > .98) to = player.nearly(goal); else if (Math.abs(goal - from) < 420) { to = from + (goal - from) * (1 - Math.exp(-dt * 11)); if (Math.abs(to - goal) < 1) to = goal; }
    sound.let(to - from, dt); const at = player.seek(to); let gone = Math.abs(at - from) / 120; if (!still && at >= player.total - 2 && goal >= at) { sound.let(1, dt); player.goOn(dt); gone = dt; } else if (!still && road.waits && !road.trip && Math.abs(goal - at) < 2) { stays ||= {part: clock.part, t: clock.t}; player.goOn(dt); Object.assign(clock, stays); p.hp = K.maxHp; gone = dt; } /* the town lives on while the road behind it is still being laid, but its evening waits */ if (!road.waits) stays = null; if (road.cover > .98) ripe = Math.abs(at - Math.round(goal)) < 3 ? ripe + 1 : 0; sound.after();
    stroll(dt);
    glide(1, dt); film.s = Math.min(1, film.s + dt / 1.6); film.at(at / 120); walkHome(dt, () => game.V.draw3(clamp(gone, dt * .25, .1), false)); passing(dt); game.H.drawHud(true); if (hudIn < 1 || road.cover > 0) { hudIn = road.cover > 0 ? 1 - road.cover : Math.min(1, hudIn + dt / .8); $('#hud').style.opacity = hudIn < 1 ? hudIn : ''; } speak(at / 120); close(at / 120); if (won) toMorning(dt, s);
  }
  if (fade > 0) { fade = Math.max(0, fade - dt / (still ? .9 : .55)); veil.style.opacity = fade * fade * (3 - 2 * fade); }
  if (mode !== 'tape' || !won) after.fill = Math.max(0, after.fill - dt / 1.1); motes(dt); speakAfter(); offer();
}
// Waiting in the town: the picture strolls along it with the scroll, there and back, nearer and farther, never still while the finger moves
let stays = null, there9 = 1; /* there9: is the story itself at the place where it has to wait? */ const stroll = dt => { const a = road.turn; film.stroll = {w: road.live * there9, x: 7.5 * Math.sin(a * 1.05), y: .045 * Math.sin(a * .77), near: -.13 + .13 * Math.cos(a * .9), round: .1 * Math.sin(a * .66)}; };
// A long way to catch up goes through a cloud: over whatever is on the canvas
const passing = dt => { const want = mode === 'opening' ? opening?.bright || 0 : mode === 'arrive' ? 1 : 1 - Math.min(1, clock.light); light9 += (want - light9) * (1 - Math.exp(-dt * 3)); if (road.cover > 0) cloud.draw(dt, road.cover, road.go, light9, still); };
// Between the film's camera and the game's own: it glides, there and back
const glide = (to, dt) => { film.w = clamp(film.w + Math.sign(to - film.w) * dt / (still ? .2 : 1.3), Math.min(film.w, to), Math.max(film.w, to)); };
let home = null; // given back: Sella runs from where the visitor left her to her place in the film
function walkHome(dt, draw) { if (!home) return draw(); home.t += dt / home.time; if (home.t >= 1) { home = null; return draw(); } const k = 1 - smooth(0, 1, home.t), {x, y, vx, run, face} = p, c = cam; p.x += home.x * k; p.y = Math.min(p.y, y + home.y * k); p.vx = -home.x * 1.4; p.run += Math.abs(home.x) * (1 - k); if (Math.abs(home.x) > 30) p.face = home.x > 0 ? -1 : 1; cam += home.x * k; draw(); Object.assign(p, {x, y, vx, run, face}); cam = c; }
// Husks, dust and rays around the giant, on a sheet of its own over the picture
const sheet = document.createElement('canvas'), ink = sheet.getContext('2d'); let inked = false; $('#hud').after(sheet);
function motes(dt) { const dust = film.pos > 90.4 && film.w > 0 && game && (mode === 'tape' || mode === 'play') && !after.leaving, soon = mode === 'play' && boss?.mode === 'fallen' && after.waits(), on = dust || soon || after.busy(); if (!on && !inked) return; if (sheet.width !== innerWidth || sheet.height !== canvas.clientHeight) { sheet.width = innerWidth; sheet.height = canvas.clientHeight; } ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, sheet.width, sheet.height); inked = on; if (dust) { ink.globalAlpha = 1; barleyAir(ink, film, game.V.debug, film.pos, sheet.width, sheet.height); if (film.w < 1) { ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalCompositeOperation = 'destination-in'; ink.globalAlpha = film.w; ink.fillStyle = '#000'; ink.fillRect(0, 0, sheet.width, sheet.height); } ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalCompositeOperation = 'source-over'; ink.globalAlpha = 1; } if (soon) after.prepare(ink, sheet.width, sheet.height); if (on) after.paint(ink, sheet.width, sheet.height, dt); }
// His eye follows the pointer
addEventListener('pointermove', e => { const bull = mode === 'tape' && film.pos > 95 && game?.V.debug.golem; if (!bull) return; const v = bull.J.eye.getWorldPosition(new T.Vector3()).project(game.V.debug.camera), n = Math.min(innerWidth, innerHeight) * .37; film.gaze = [Math.tanh((e.clientX - (1 + v.x) * innerWidth / 2) / n), Math.tanh((e.clientY - (1 - v.y) * innerHeight / 2) / n)]; }, {passive: true});
// The offer to take over: small in the corner through the level, away while he wakes, large once he is up
let big = null; function offer() { const again = mode === 'after' && told > .5, up = ended > .5 || again, on = again || mode === 'play' && !after.leaving || mode === 'tape' && !road.trip && (film.t < film.wakeFrom && !early || up && (!early || !road.behind)); take.hidden = !on; if (up !== big && (mode === 'tape' || again)) { big = up; take.classList.toggle('again', again); take.classList.toggle('big', up); $('#takeit b').textContent = again ? 'Play again' : up ? 'Defeat the boss' : 'Take over'; $('#takeit small').textContent = again ? 'Fight him once more' : up ? 'Take over and fight him, in the real game' : 'It is the real game'; } }
// The guitar player at the port: she asks to be asked. A click, and the whole band starts
const her = $('#player'), says = her.firstElementChild; says.textContent = 'Shall I play?'; her.setAttribute('aria-label', 'Ask the guitar player to play: turns the sound on');
function player2() { const q = mode === 'opening' && flown < .12 && !early && opening?.player(); her.hidden = !q; if (q) { const [x, y, free] = clear(q); her.classList.toggle('aside', free); her.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } }
// Her words never lie on the name, the line under it or the buttons: a little to the side, and in a very small window in a free corner
const kept = document.querySelectorAll('#top h1 img, #top .line, #top .get, #sound');
function clear([x, y]) { const w = says.offsetWidth / 2 + 8, h = says.offsetHeight + 8, r = [...kept].map(e => e.getBoundingClientRect()), ok = (x, y) => x - w > 0 && x + w < innerWidth && y - h - 14 > 0 && y < innerHeight - 4 && r.every(q => x + w < q.left || x - w > q.right || y - 6 < q.top || y - h - 14 > q.bottom);
  if (innerHeight < 340 && innerWidth > innerHeight && !ok(x, y)) for (const d of [w + 20, -w - 20]) for (const e of [46, 40, 34]) if (ok(x + d, y + e)) return [x + d, y + e, true]; // a phone held sideways: beside her, not over the statue's face
  for (const d of [[0, 0], [w * .8, 0], [-w * .8, 0], [0, 34], [w * .8, 34], [w * 1.6, 0], [w * 1.6, 34], [0, -34]]) if (ok(x + d[0], y + d[1])) return [x + d[0], y + d[1], false];
  for (const f of [.1, .3, .5, .7, .9]) for (const k of [1, 0, .5]) { const u = w + 4 + (innerWidth - 2 * w - 8) * k, v = h + 18 + (innerHeight - h - 26) * f; if (ok(u, v)) return [u, v, true]; } return [innerWidth - w - 6, h + 70, true]; }
her.onclick = () => { sound.turn(!sound.on); }; addEventListener('sounded', e => { says.textContent = e.detail ? 'Hear that?' : 'Shall I play?'; if (!e.detail) return; if (opening && mode === 'opening') { opening.hop = 1; const q = opening.player(); if (q && !her.hidden) notes(q[0], q[1] + 30); setTimeout(() => { if (sound.on && mode === 'opening') { opening.flash = 1; sound.play('ship-horn', .55); } }, 1700); } });
// What stands behind the portal, and what only somebody who took over can meet, comes when the page is ready (view/parts.js): one model at a time, never two in one picture
let hold = 7, moved9 = 0; addEventListener('scroll', () => { moved9 = performance.now(); }, {passive: true}); // hold: screens from the top; the tape waits there for what the road shows next: the town as it grows, then the portal, the beasts and the giant
const picture = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))), onTheRoad = async () => { await picture(); if (spot() < hold - 1) await picture(); }, atRest = async () => { await picture(); do await picture(); while (mode !== 'play' && performance.now() - moved9 < 900 && !after.busy()); };
async function theRest(V) { laid = got; await V.early(onTheRoad); await V.grows(onTheRoad); await V.early(onTheRoad); await programs.stage[3]; laid = got; hold = FAR9; await V.far(onTheRoad); await V.early(onTheRoad); hold = Infinity; root.dataset.whole = 'yes'; while (mode !== 'tape' && mode !== 'play') await picture(); window.PACKS?.ahead(5); await V.late(atRest); root.dataset.all = 'yes'; }

/* ---------- taking over ---------- */
let lastY = 0, quietY = 0, clockwork = 0, dip = 0, morning = false, fought = false, fallen = 0, idle = 0, stood = 0, aid = 0; const after = createAfter({film, still, beat: () => sound.on && sound.song.running ? sound.song.beat() : null}), touch = createTouch({box: hands, playing: () => mode === 'play'});
function takeOver() {
  if (mode !== 'tape' || dip) return; home = null; player.take(); hudIn = 1; $('#hud').style.opacity = ''; mode = 'play'; morning = film.pos > 78; fought = awake(); fallen = idle = 0; aid = 0; K.maxHp = Math.max(K.maxHp, 8); K.quiver = Math.max(K.quiver, 9); p.arrows = K.quiver; playAt = scrollY; window.PLAYING = true; clockwork = low = 0; touch.start(); take.hidden = false; root.classList.add('playing'); hands.hidden = false; big = null; take.classList.remove('big', 'again'); speak(0); close(0); p.hp = Math.max(p.hp, K.maxHp); canvas.focus?.();
}
// Back to the film. Near by, Sella runs home and the camera glides. After a fight or a long way the evening closes in for a moment first
function giveBack() { if (mode !== 'play' || dip || after.leaving?.through) return; { dip = .001; if (veil.width !== canvas.width || veil.height !== canvas.height) { veil.width = canvas.width; veil.height = canvas.height; } g.fillStyle = '#150d2b'; g.fillRect(0, 0, veil.width, veil.height); } }
function release() { touch.stop(); after.stay(); const q = player.before; home = dip ? null : {x: p.x - q.x, y: p.y - q.y, t: 0, time: clamp(Math.abs(p.x - q.x) / 420, .5, 1.5)}; window.PLAYING = false; mode = 'tape'; root.classList.remove('playing'); hands.hidden = true; road.set(Math.min(spot(), hold)); story.set(Math.min(story.place, road.place)); was = tapeAt(story.place * H); if (!q.after) drift = 0; if (dip) { film.w = film.s = 1; fade = 1; game.V.views.snap = game.V.views.fresh = true; } dip = 0; }
function play(dt) {
  if (dip) { dip = Math.min(1, dip + dt / .35); veil.style.opacity = smooth(0, 1, dip); if (dip === 1) return release(); }
  else if (state === 'dead') { buttons.tell('Sella fell. The page picks her up again.'); giveBack(); }
  else if (state === 'ending') leave(dt);
  else if (boss.mode === 'fallen') hint(dt);
  if (awake() && !dip) { fought = true; if (p.arrows < (touch.on ? 1 : 3) && !arrows.some(a => a.pins) && (aid += dt) > 1.6) { aid = 0; p.arrows++; } }
  touch.frame(dip > 0 || state !== 'play'); clockwork = after.fill > .3 ? 0 : Math.min(clockwork + dt, .1); /* the light still covers him: he waits */ sound.let(1, dt); const hearts = p.hp; while (clockwork >= STEP) { if (state === 'play' || state === 'ending' || boss.mode === 'fallen') TAPE.tick(); clockwork -= STEP; if (K.maxHp < 8) { K.maxHp = 8; p.hp = Math.max(p.hp, Math.min(hearts, 8)); } /* new gear counts the hearts anew: the page's eight stay */ } sound.after();
  glide(0, dt); if (!morning) film.s = Math.max(0, film.s - dt / 5); game.V.draw3(dt, false); game.H.drawHud(true); if (fade > 0 && !dip) { fade = Math.max(0, fade - dt / .5); veil.style.opacity = fade; }
}
// He is beaten: she takes her time. Only when nothing happens for a while, a line says what is left to do
let low = 0; // she runs on the ground beside or under the stairs: their foot is at the left, and jumping does not help there
function hint(dt) {
  const freed = mate && mate.free !== null, on = touch.on ? 'hold the button' : 'hold E'; fallen += dt; if (Math.abs(p.x - stood) > 12 || p.leave > 0) { stood = p.x; idle = 0; }
  low = freed && gate?.open && p.x > gate.foot + 30 && p.y > GROUND_Y - 20 ? low + dt : Math.min(low, 0); if (low > 2.5) { low = -9; idle = -9; return buttons.tell('The stairs begin at the left. Go back a little, then up.'); }
  if ((idle += dt) < 7 || fallen < 5) return; idle = -9; buttons.tell(freed ? `The stairs begin at the left. Go up with him, and ${on} in the light.` : 'Go to Anselm to free him, then take the stairs to the light.');
}

/* ---------- after a win: through the gate, and the morning behind it (after.js) ---------- */
function leave(dt) { // she and Anselm walk into the light: the camera comes along. window.throughPortal() says when they are gone: the light grows over everything
  const q = after.leaving || (after.leave(), after.leaving); q.t += dt; if (q.through) { q.gone += dt; $('#hud').style.opacity = 1 - smooth(0, .5, q.gone); }
  if (q.gone >= 2.1) { won = true; measure(); scrollTo({top: L, behavior: 'instant'}); arriveFree(.31); }
}
const through = () => { if (mode !== 'play' || dip) return; if (!after.leaving) after.leave(); after.leaving.through = true; hands.hidden = true; root.classList.remove('playing'); touch.stop(); sound.play('gate-enter', .8); };
let pace = 1, held2 = 0, pictures = 0, again = false, part = null;
const toEnd = () => { for (let i = 0; i < 60; i++) if (player.seek(player.total - 1) >= player.total - 1) return; }; // the last second of the tape, where he always stands in the same place: the last picture is composed there
/** all is gold: now the world behind it becomes the free morning. rate: how fast it opens */
function arriveFree(rate) { touch.stop(); window.PLAYING = false; if (player.taken) toEnd(); player.take(); TAPE.after(); after.stage(); game.V.intro.look = () => after.look(game.V.debug); part = {part: clock.part, t: clock.t}; mode = 'after'; after.stay(); after.on = true; after.open = 0; after.fill = 0; pace = rate; held2 = pictures = 0; again = false; clockwork = 0; home = null; big = null; close(0); speak(0); hands.hidden = true; root.classList.remove('playing'); $('#hud').style.visibility = 'hidden'; $('#hud').style.opacity = ''; game.V.views.snap = game.V.views.fresh = true; }
const share = s => (s - FLY - END - .1) / MORE; // 0 the roar, 1 the end of the page. In the middle the light rises by itself and opens on the other side, in its own time: the page never stops inside it
function toMorning(dt, s) { const want = share(s) > .5 ? 1 : 0; after.fill += clamp(want - after.fill, -dt / 1.3, dt / 1.3); if (want === 1 && after.fill >= 1) arriveFree(.55); }
function free(dt, s) { // the free morning: the rules run on, Anselm plays, nobody attacks
  const want = again || share(s) < .4 ? 0 : 1; if (held2 < .2 || pictures < 4) { held2 += dt; pictures++; } else after.open += clamp(want - after.open, -dt * 1.1, dt * pace); if (after.open >= 1) pace = .55;
  clockwork = Math.min(clockwork + dt, .1); sound.let(1, dt); while (clockwork >= STEP) { TAPE.tick(); clockwork -= STEP; } Object.assign(clock, part); after.hold(); sound.after(); film.w = film.s = 1; film.at(roar + 2.5); after.sky(); game.V.draw3(dt, false); band();
  if (want === 0 && after.open <= 0 && pictures >= 4) toStory();
}
let joined = false; const band = () => { const on = sound.on && sound.song.running; if (on !== joined) { joined = on; if (on) sound.song.on(1, .95, 1.5); } }; // his accordion joins, also when the sound is turned on only now
function toStory() { // back behind the light: the story, or the fight once more from the giant who is awake
  const more = again; again = false; after.on = false; after.tidy(); game.V.intro.look = () => {}; after.fill = 1; mode = 'tape'; drift = 0; story.set(spot()); was = tapeAt(spot() * H); big = null; $('#hud').style.visibility = ''; game.V.views.snap = game.V.views.fresh = true; if (!more) return;
  toEnd(); film.w = film.s = 1; film.at(player.step / 120); game.V.draw3(0, false); takeOver();
}
$('#takeit').onclick = () => { if (mode === 'after') again = true; else takeOver(); }; $('#give').onclick = giveBack; $('#give').onpointerup = e => { if (e.pointerType === 'touch' && document.elementFromPoint(e.clientX, e.clientY)?.closest('#give')) giveBack(); }; // while the other thumb walks a phone sends no click
const KEYS = new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyE', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
addEventListener('keydown', e => { if (mode !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape') return giveBack(); if (!KEYS.has(e.code)) return; e.preventDefault(); if (!e.repeat) TAPE.act('+' + e.code); });
addEventListener('keyup', e => { if (mode === 'play' && KEYS.has(e.code)) { e.preventDefault(); TAPE.act('-' + e.code); } });
addEventListener('blur', () => { if (mode === 'play') held.clear(); });
async function caps() { const name = {}; try { const m = await navigator.keyboard?.getLayoutMap(); if (m) for (const [k, v] of m) name[k] = v.toUpperCase(); } catch {} const n = k => name[k] || k.slice(3), box = (list, word) => { const d = document.createElement('div'); d.innerHTML = list.map(k => k === null ? '<span></span>' : `<i${k.length > 2 ? ' class="wide"' : ''}>${k}</i>`).join('') + `<em>${word}</em>`; return d; }; $('.keys').replaceChildren(box([null, n('KeyW'), null, n('KeyA'), n('KeyE'), n('KeyD')], 'run, jump, pay'), box([null, '↑', null, '←', '↓', '→'], 'shoot')); }
caps();

/* ---------- loading ---------- */
let wide = innerWidth; const sized = () => { if (coarse && innerWidth === wide && H) return; wide = innerWidth; const at = H ? scrollY / H : 0; measure(); if (at) scrollTo(0, at * H); lying.tick(0, lying.part, true); if (mode === 'opening') opening?.resize(); };
measure(); addEventListener('resize', sized);
let begun = false; { let t = 0; const first = now => { if (begun || root.classList.contains('failed')) return; closing(clamp((now - t) / 1000, 0, .1)); t = now; requestAnimationFrame(first); }; requestAnimationFrame(first); } // before the first live picture
const failed = e => { console.warn(e); root.classList.add('failed'); };
(async () => {
  try { const O = await import('./opening.js'); opening = await O.createOpening({R, canvas, still, coarse, sound}); way = Math.min(scrollY / H, .35); road.set(way); sky(0); await Promise.race([opening.near, new Promise(r => setTimeout(r, 9000))]); root.classList.add('live'); } catch (e) { failed(e); }
  begun = true; requestAnimationFrame(frame);
  try {
    const tape = await loadTape(); const mark = Object.fromEntries(tape.order.map((id, i) => [id, tape.order.slice(0, i).reduce((n, q) => n + tape.chapters[q].steps, 0) / 120])), all = tape.order.reduce((n, q) => n + tape.chapters[q].steps, 0) / 120;
    const at = {}; for (const id of tape.order) for (const [s, name] of tape.chapters[id].marks) at[name] = mark[id] + s / 120; roar = at.wakes;
    // the evening and the morning get the most room; the last knock and the opening eye are nearly held still
    const {sunset: S, night: N, dawn: D, closed: C, road: B, wakes: W} = at; film.marks = at; film.wakeFrom = B + 1; WAY = [[0, HAND], [.35, HAND + 1], [.8, HAND + 3.2], [3, S - 3], [5, N - 12], [7.2, N], [9.2, D - 4], [10.5, C - 5.4], [11.9, C - .5], [14.1, C + 1.8], [14.9, C + 3.5], [17.2, B - .3], [18.6, B + 2.6], [19.7, W - 1.2], [20.2, W - .75], [20.8, W + .02], [21.5, W + .46], [END, W + 2.5]];
    { const place = t => { if (t < 0) return FLY + t * .325; let i = 1; while (i < WAY.length - 1 && WAY[i][1] < t) i++; const [a, u] = WAY[i - 1], [b, v] = WAY[i]; return FLY + a + (b - a) * clamp((t - u) / (v - u), 0, 1); }; story.end = FLY + END; story.stops = [[-8.4, -5.2, 2], [8, S - 3, 1.05], [N - 2, D - 4, 1.8], [C - 5.4, C - 1, 1.6], [C - .5, C + 1.8, 2.7], [B + 1.2, W - 1.2, 2.1], [W - .8, W + 1.6, 1.4]].map(([a, b, sec]) => [place(a), place(b), sec]); }
    words([[-8.4, -5.2, 'The first floor: the Threshing Plain.'], [6.6, S + 13, 'Build by day.'], [N - 6, D - 2, 'Hold by night.'], [C - 6.4, C - .1, 'Close what they come from.'], [B + 1.2, W - 1.2, 'Defeat the boss.']]);
    await opening?.near; await loadRules(); window.throughPortal = through; sound.wire(); player = createPlayer(tape, {jumped}); player.seek(0); film.start(film.marks); film.at(HAND); await opening?.far; await programs.stage[1]; for (const k of [.3, .5, .6, .8, .97]) { await picture(); window.WARMING = true; opening?.draw(0, k); cloud.draw(0, .01, 0, 0, true); window.WARMING = false; sky(0); } /* the flight once, unseen, so that nothing is new when it is scrolled to */ const it = await loadView(); it.V.views.snap = true; await programs.stage[2]; opening?.leave(); it.V.resize(); it.V.lit(); opening?.enter(); sky(0); /* a new size empties the canvas */ const V = it.V;
    arrival = await createArrival({V, R, player, still, coarse}); await arrival.warm(() => { opening?.leave(true); }, soon => { warmed++; opening?.enter(); if (!soon) sky(0); /* else the picture that comes right after it does that */ }, () => V.early(picture, 'now'), f => new Promise((r, no) => { before9 = () => { try { if (f()) { before9 = null; r(); } } catch (e) { before9 = null; no(e); } }; })); await V.early(() => new Promise(r => setTimeout(r, 4)), 'now'); it.V = {...V, draw3: (dt, title) => arrival.lead(() => V.draw3(dt, title))}; { const r = scrollY / H; if (mode === 'opening' && road.waits && r > LAND9 && (!story.leapt || r < FLY + END - 1 && !early) && !still) { more9 = r - LAND9; measure(); } } game = it; tempo = createPace(V.quality, V.PHONE); delete window.R3; root.dataset.ready = 'yes'; theRest(V).catch(e => { console.warn(e); hold = Infinity; });
  } catch (e) { failed(e); }
})();
