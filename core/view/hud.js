// Arrows, coins and prices, drawn on a flat canvas over the 3D picture. Units: the screen is always 360 high.
import {X, Y} from './kit.js';
import {views} from './view.js';
import * as OWN from './level.js';
const useKey = (who = p.who) => keyName(who && two.duo.leash && two.on ? 'KeyO' : 'KeyE'); // the second one on the same keyboard has O
const canvas = document.getElementById('hud'), g = canvas.getContext('2d'); let HIGH = 360, W = 640, k = 2;
const UI = {ivory: '#f6efdb', dark: '#13202c'}, FONT = '"Nunito Sans", system-ui, sans-serif';
export function sizeHud() { const b = canvas.parentElement, w = b.clientWidth || innerWidth, h = b.clientHeight || innerHeight, r = Math.min(devicePixelRatio || 1, 2); canvas.width = w * r; canvas.height = h * r; k = Math.min(canvas.height / 360, canvas.width / 380); HIGH = canvas.height / k; W = canvas.width / k; /* never less than 380 wide: a phone held upright */ }
addEventListener('resize', sizeHud); sizeHud();
function text(s, x, y, size, align = 'left', color = '#fff8e0', edge = true, weight = 800) { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; if (edge) { g.lineJoin = 'round'; g.lineWidth = Math.max(2, size * 0.24); g.strokeStyle = 'rgba(12,24,34,.85)'; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y); }
const round = (x, y, w, h, r, fill, line) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1; g.stroke(); } };
const at = (x, y, z = 0) => { const q = views.project(X(x), Y(y), z); return q[2] && q[0] > -0.1 && q[0] < 1.1 && q[1] > -0.2 && q[1] < 1.2 ? [q[0] * W, q[1] * HIGH] : null; };
const coin = (x, y, r, on = true) => { g.beginPath(); g.arc(x, y, r + 0.8, 0, 7); g.fillStyle = '#5a3a14'; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = on ? '#ffc93c' : '#6d7f7c'; g.fill(); g.beginPath(); g.arc(x - r * 0.2, y - r * 0.2, r * 0.5, 0, 7); g.fillStyle = on ? '#fff0a8' : '#8b9b98'; g.fill(); };
// From behind Sella (key C) the whole road lies in the picture, up to the horizon: there a sign gets smaller with the distance and is gone beyond `to`. From the side nothing changes.
const close = () => views.close, mix = (a, b, t) => a + (b - a) * t, heroNear = x => { const all = oneScreen() ? two.kits.map(k => k.p) : [p]; return all.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a); };
const veilAt = (x, from, to) => mix(1, clamp((to - Math.abs(heroNear(x).x - x)) / (to - from), 0, 1), close());
const sizeAt = (x, y, z = 0, least = 0.4) => { if (!close()) return 1; const h = heroNear(x); return mix(1, clamp(views.away(X(h.x), Y(h.y - 24)) / views.away(X(x), Y(y), z), least, 1), close()); };
function arrow(x, y, on) { g.globalAlpha = on ? 1 : 0.35; g.strokeStyle = UI.dark; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, y - 6); g.stroke(); g.strokeStyle = '#fff3d8'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#dff6ff'; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 2.6, y - 4); g.lineTo(x - 2.6, y - 4); g.fill(); g.fillStyle = '#38c4b8'; g.fillRect(x - 2.2, y + 3, 4.4, 4); g.globalAlpha = 1; }
// Arnaud, 2026-12-23: nothing on the screen but arrows and coins, the hearts at the top right, and a life bar above each enemy. Everything else is told by the world itself.
// Only while you stand at something you can use: the key and its price. Gear also says what it does, in one line.
function prompt() {
  if (p.down) return; const s = state === 'play' && spot(); if (!s?.act && wayOut()) return; if (s?.lock && !pay) return missing(s); if (hold?.free && hold.t > 0.1) { const q = at(p.x, p.y - 56, 0); if (q) holdKey(...q); } if (!s || !s.bag && !s.act && !s.ware) return; if (s.ware) return offer(s); if (s.cost) return slotsOf(s); const q = at(s.x, (s.y ?? standAt(s.x)) - 58, 0); if (!q) return;
  const words = s.bag ? LOOT[s.bag.slot][s.bag.i][1] : s.tell || ''; g.font = `800 11px ${FONT}`; const w = 15 + (words ? g.measureText(words).width + 6 : 0), x = clamp(q[0], w / 2 + 10, W - w / 2 - 10) - w / 2, y = q[1];
  round(x, y - 11.5, 15, 15, 3, UI.ivory), text(useKey(), x + 7.5, y, 11, 'center', '#14363a', false);
  if (words) text(words, x + 21, y, 11);
}
// A thing the merchant sells: the coins it costs, and in one line what it does.
function offer(s) {
  const q = at(s.x, 312 - 88, -1.2); if (!q) return; if (s.cost) slotsOf(s); g.font = `800 11px ${FONT}`; const w = g.measureText(s.words).width / 2; text(s.words, clamp(q[0], w + 10, W - w - 10), clamp(q[1], 48, HIGH - 40) + (s.cost ? 19 : 0), 11, 'center');
}
// What is missing, as a small icon with a red cross (Arnaud, 2026-12-23; as in Kingdom Two Crowns): the town hall or a builder's hammer above a wall or tower, the Eye above a portal.
function badge(x, y, what, cross, size = 1) {
  g.save(); g.translate(x, y); g.scale(size, size); g.beginPath(); g.arc(0, 0, 11.5, 0, 7); g.fillStyle = 'rgba(16,30,40,.78)'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#f3d58a'; g.stroke(); g.fillStyle = g.strokeStyle = UI.ivory; g.lineJoin = g.lineCap = 'round';
  if (what === 'hall') { // the main house and an arrow up: raise it (Arnaud, 2026-12-23: a house alone was not clear)
    g.beginPath(); g.moveTo(-9, 0.6); g.lineTo(-3.2, -4.8); g.lineTo(2.6, 0.6); g.closePath(); g.fill(); g.fillRect(-7.2, 1, 8, 5); g.fillStyle = '#22343e'; g.fillRect(-4.3, 2.6, 2.2, 3.4);
    g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(5.6, -7.6); g.lineTo(9.6, -2.6); g.lineTo(7.1, -2.6); g.lineTo(7.1, 5.6); g.lineTo(4.1, 5.6); g.lineTo(4.1, -2.6); g.lineTo(1.6, -2.6); g.closePath(); g.fill(); g.fillStyle = UI.ivory; }
  else if (what === 'eye') { g.lineWidth = 1.7; g.beginPath(); g.moveTo(-8.4, 0); g.quadraticCurveTo(0, -8.4, 8.4, 0); g.quadraticCurveTo(0, 8.4, -8.4, 0); g.closePath(); g.stroke(); g.fillStyle = '#ffc24a'; g.beginPath(); g.arc(0, 0, 3.4, 0, 7); g.fill(); g.fillStyle = '#22343e'; g.beginPath(); g.arc(0, 0, 1.4, 0, 7); g.fill(); g.fillStyle = UI.ivory; }
  else if (what === 'heart') { g.fillStyle = '#ff6b62'; g.beginPath(); g.moveTo(0, 6.4); g.bezierCurveTo(-11, -0.6, -5.4, -8.6, 0, -3.2); g.bezierCurveTo(5.4, -8.6, 11, -0.6, 0, 6.4); g.fill(); }
  else if (what === 'siege') { // a catapult: the frame, the long arm drawn down with its stone, the weight high at the other end
    g.lineWidth = 1.7; g.beginPath(); g.moveTo(-3.6, 6.4); g.lineTo(0.4, -3.2); g.lineTo(4.4, 6.4); g.moveTo(-6.4, 6.4); g.lineTo(7, 6.4); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-7.2, 2); g.lineTo(5.4, -6.8); g.stroke(); g.fillRect(3.2, -7, 5, 4.4); g.beginPath(); g.arc(-7, 2.6, 2.2, 0, 7); g.fill(); }
  else if (what === 'bow') { g.rotate(-0.6); g.lineWidth = 1.8; g.beginPath(); g.arc(-2.6, 0, 7, -1.2, 1.2); g.stroke(); g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -6.5); g.lineTo(-3.4, 0); g.lineTo(0, 6.5); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-5, 0); g.lineTo(6.4, 0); g.stroke(); g.beginPath(); g.moveTo(9, 0); g.lineTo(5.4, -2.3); g.lineTo(5.4, 2.3); g.closePath(); g.fill(); g.rotate(0.6); }
  else if (what === 'mate') { g.lineWidth = 1.7; g.beginPath(); g.moveTo(-3.2, 5); g.lineTo(-3.2, -5.4); g.lineTo(5.4, -7); g.lineTo(5.4, 3.4); g.stroke(); for (const [x, y] of [[-5.3, 5], [3.3, 3.4]]) { g.beginPath(); g.ellipse(x, y, 2.8, 2.2, -0.35, 0, 7); g.fill(); } } // two notes: the musician
  else if (what === 'folk') { g.beginPath(); g.arc(0, -3.6, 3.1, 0, 7); g.fill(); g.beginPath(); g.moveTo(-5.4, 6.6); g.quadraticCurveTo(-5.2, 0.6, 0, 0.6); g.quadraticCurveTo(5.2, 0.6, 5.4, 6.6); g.closePath(); g.fill(); }
  else if (what === 'wall') { g.fillRect(-6.6, -3.4, 13.2, 9); for (const x of [-6.6, -1.8, 3]) g.fillRect(x, -6.6, 3.6, 4); g.fillStyle = '#22343e'; g.beginPath(); g.arc(0, 2, 2, Math.PI, 0); g.fill(); g.fillRect(-2, 2, 4, 3.6); }
  else { g.rotate(0.7); g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, -3); g.lineTo(0, 7); g.stroke(); g.fillRect(-5, -6.2, 10, 4.2); g.rotate(-0.7); }
  if (cross) { g.translate(8, 7.5); g.beginPath(); g.arc(0, 0, 5.6, 0, 7); g.fillStyle = '#d8413f'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(16,30,40,.8)'; g.stroke(); g.lineWidth = 1.9; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(-2.1, -2.1); g.lineTo(2.1, 2.1); g.moveTo(2.1, -2.1); g.lineTo(-2.1, 2.1); g.stroke(); }
  g.restore();
}
const above = (x, up = 12) => { const [high, z] = views.top(x), q = at(x, 312 - high * 20 - up, z) || at(x, 254, 0); return q && [clamp(q[0], 24, W - 24), clamp(q[1], 60, HIGH - 40)]; };
const key = (x, y) => { round(x - 7.5, y - 7.5, 15, 15, 3, UI.ivory); text(useKey(), x, y + 4, 11, 'center', '#14363a', false); };
// Never more than one icon at a place (Arnaud, 2026-12-23: "too complex, too much symbol"). The main house with its arrow has no cross. E below it: press to see where to go.
// Wherever E stands, the coins stand too (Arnaud, 2026-12-28): what the missing thing costs, beside its icon. Not for a missing villager (Arnaud, 2026-12-30: "no need to mention cost here no? Just the pop, cost is a bit confufsing"): the camp shows it.
// The catapult is not missing: no cross, and a small arrow to the side where it stands.
function missing(s) { const q = above(s.x, 36); if (!q) return; const [to, price] = wanted(s.lock), cost = s.lock === 'folk' ? 0 : price, side = cost ? 13 : 0; badge(q[0] - side, q[1], s.lock, !/hall|siege/.test(s.lock), 1.3); if (s.lock === 'siege' && to !== undefined) pointer(q[0], q[1], Math.sign(to - s.x) || 1); if (cost) { coin(q[0] + 13, q[1], 6); text(String(cost), q[0] + 23, q[1] + 5, 14); } if (atBuilding(s) && !window.elfSpeaks) holdKey(q[0], q[1] + 31, true); }
function pointer(x, y, way) { const a = x + way * (21 + Math.sin(now * 5) * 1.5); g.beginPath(); g.moveTo(a + way * 7, y); g.lineTo(a, y - 5.5); g.lineTo(a, y + 5.5); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = UI.dark; g.stroke(); g.fillStyle = '#ffd24a'; g.fill(); }
// "Hold E": the ring round the key fills while you hold. Until then it shows by itself, again and again, how it is done.
function holdKey(x, y, word, on = hold ? clamp(hold.t / TUNE.hold, 0, 1) : 0, after = '') {
  const beat = (now % 2.2) / 1.1, show = on || (word && beat < 1 ? beat : 0), press = show ? 1 : 0, wrong = Math.max(0, 1 - (now - tapped) / 0.45), dx = wrong && word ? Math.sin(now * 50) * 2 * wrong : 0; if (word) { g.font = `800 11px ${FONT}`; x += (g.measureText('Hold').width + 4) / 2; text('Hold', x + dx - 15, y + 4, 11, 'right'); if (after) text(after, x + dx + 15, y + 4, 11); } x += dx;
  g.beginPath(); g.arc(x, y, 11.5, 0, 7); g.fillStyle = 'rgba(16,30,40,.72)'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(255,255,255,.28)'; g.stroke();
  if (show) { g.beginPath(); g.arc(x, y, 11.5, -Math.PI / 2, -Math.PI / 2 + show * Math.PI * 2); g.lineCap = 'round'; g.strokeStyle = '#ffd24a'; const a = g.globalAlpha; g.globalAlpha = on ? a : a * 0.75; g.stroke(); g.globalAlpha = a; }
  g.save(); g.translate(x, y + press * 0.6); g.scale(1 - press * 0.07, 1 - press * 0.07); round(-6.5, -6.5, 13, 13, 3, UI.ivory); text(useKey(), 0, 3.8, 10, 'center', '#14363a', false); g.restore();
}
// The way out (Arnaud, 2026-12-27: "we should hold E to leave"): the sign stands over it as soon as you come near, and its ring fills while you hold E in it.
function wayOut() {
  if (state !== 'play' || !gate?.open) return false; const here = atExit(), far = Math.abs(p.x - gate.x), second = useKey() !== useKey(0); if (!here && (far > 190 || second)) return false;
  const q = at(gate.x, gate.y - (second ? 86 : 60), 0); if (!q) return false; g.globalAlpha = here ? 1 : clamp((190 - far) / 60, 0, 0.8);
  if (shut()) { // it stays shut until the musician is free (Arnaud, 2026-12-28): the same sign as wherever something is missing, and holding E shows the musician
    const x = clamp(q[0], 60, W - 60), y = clamp(q[1], 90, HIGH - 40);
    if (locked()) { badge(x, here ? y - 31 : y - 12, 'mate', true, 1.3); if (here) holdKey(x, y, true); } else text('The musician is on the way', clamp(x, 100, W - 100), y + 4, 12, 'center', '#dfe6ff'); g.globalAlpha = 1; return here;
  }
  holdKey(clamp(q[0], 50, W - 66), clamp(q[1], 60, HIGH - 40), true, here ? clamp(p.leave / TUNE.leave, 0, 1) || 0 : 0, 'to leave'); g.globalAlpha = 1; return here;
}
// While the eye is at the place you were sent to: the same icon above it, moving softly, and what it costs.
function guided() {
  const {t, go, stay, far} = guide, end = go + stay, veil = far ? Math.max(t < go ? t / go : 1 - (t - go) / 0.4, t < end ? 1 - (end - t) / go : 1 - (t - end) / go) : 0;
  if (guide.what === 'mate' && mate) { // the picture darkens round the musician who is still locked up
    const on = clamp(Math.min(t / go, (end + go - t) / go), 0, 1), y0 = standAt(mate.x), q = at(mate.x, y0 - 24, mate.z ?? -1.35), up = at(mate.x, y0 - 74, mate.z ?? -1.35); if (!q || !up) return;
    const r = Math.max(30, (q[1] - up[1]) * 1.15), glow = g.createRadialGradient(...q, r * 0.8, ...q, r * 2.6); glow.addColorStop(0, 'rgba(8,14,30,0)'); glow.addColorStop(1, `rgba(8,14,30,${0.55 * on})`); g.fillStyle = glow; g.fillRect(0, 0, W, HIGH);
    g.globalAlpha = clamp((t - go * 0.6) * 4, 0, 1) * on; const y = Math.max(44, up[1] - 14 + Math.sin(now * 5) * 3); badge(q[0], y, 'mate', false, 1.6); text('Free the musician first', clamp(q[0], 90, W - 90), y - 26, 13, 'center'); g.globalAlpha = 1; return;
  }
  if ((guide.cost || guide.what === 'siege') && t > go * 0.8 && t < end) { const q = above(guide.x, 30); if (q) { const y = q[1] + Math.sin(now * 5) * 3; g.globalAlpha = clamp((t - go * 0.8) * 4, 0, 1); badge(q[0], y - 12, guide.what, false, 2); if (guide.cost) { coin(q[0] - 8, y + 24, 6); text(String(guide.cost), q[0] + 3, y + 29, 14, 'left'); } g.globalAlpha = 1; } }
  if (veil > 0) { g.fillStyle = `rgba(10,22,32,${clamp(veil, 0, 1)})`; g.fillRect(0, 0, W, HIGH); }
}
// Light over the picture while you step through a travel portal.
function travel() { const v = tripVeil(); if (v > 0) { g.fillStyle = `rgba(255,246,218,${v})`; g.fillRect(0, 0, W, HIGH); } }
// A heart above the priest while you are hurt; close to them the price takes its place.
function priest() { if (p.hp >= K.maxHp || state !== 'play' || awake() || Math.abs(p.x - PRIEST.x) > 420 || spot()?.x === PRIEST.x) return; const q = at(PRIEST.x, 312 - 52, -1.2); if (!q) return; g.globalAlpha = veilAt(PRIEST.x, 300, 400); badge(...q, 'heart', false, 1.2 * sizeAt(PRIEST.x, 260, -1.2, 0.55)); g.globalAlpha = 1; }
// Above every house where a farmer or a builder sleeps: "zzzzz", or hearts and a baby if a child comes in the morning (Arnaud, 2026-12-30). Who sleeps where: beds() in rules/folk.js.
const signs = new Map(); let signsAt = 0, signsOf = null; // house -> {love, t: seconds since the sign began, a: how much of it is there, 0 to 1}
function houseSigns() {
  const dt = clamp(now - signsAt, 0, 0.1); signsAt = now; if (signsOf !== run) { signsOf = run; signs.clear(); } if (clock.part === 'day' && !signs.size) return;
  const list = new Map(beds().map(b => [b.x, b.love])); for (const [x, love] of list) if (!signs.has(x)) signs.set(x, {love, t: 0, a: 0});
  for (const [x, s] of signs) {
    const on = list.get(x) === s.love; s.t += dt; s.a = clamp(s.a + (on ? dt : -dt) / 0.6, 0, 1); if (!on && !s.a) { signs.delete(x); continue; }
    const [high, deep] = views.top(x), z = deep || -5.6, y = 312 - high * 20, q = s.a > 0 && at(x, y, z), veil = q && veilAt(x, 420, 560); if (!veil) continue;
    const size = sizeAt(x, y, z, 0.5); g.save(); g.translate(q[0], Math.max(q[1], 84)); g.scale(size, size); g.globalAlpha = veil; (s.love ? babySign : sleepSign)(g, s.t, s.a, (Math.abs(x) * 0.618) % 1); g.restore();
  }
}
/* ---------- the two signs above the houses, drawn and moved by Astra 6.3: (0, 0) is just above the roof, t = seconds, a = how much of it is there, seed = another beat for each house ---------- */
// sleepSign sends a curling trail of sleepy z's up from the roof.
// babySign rocks a laughing baby between two pairs of beating hearts.
const signInk = 'rgba(12,24,34,.85)', signCream = '#f6efdb', signGold = '#f3d58a', signDark = '#422436'
const signZ = new Path2D('M-4-1 Q-4.8-4.2-3-4 L3-4 Q5-4 3.7-2 L-1 2 L2 2 Q3 2 3.6.7 Q4.7.3 4 3 Q4 4 3 4 H-3 Q-5 4-3.6 2 L1-2 H-2 Q-4 .2-4-1Z')
const signHeart = new Path2D('M0 4.7 C-1 4-5 .9-5-1.6 C-5-4.8-1.6-5.3 0-3 C1.6-5.3 5-4.8 5-1.6 C5 .9 1 4 0 4.7Z')
const signShine = new Path2D('M-4-1.4 Q-4-3.4-2.2-3.5 Q-1.3-3.1-2.4-2.5 Q-3-2.1-3.2-1.3 Q-3.7-.5-4-1.4Z')
const signCurl = new Path2D('M-6-10 C-3-10-4-16 2-15 C8-14 6-5 1-5 C-4-5-4-11 0-11 Q2-11 2-9 Q0-10 0-9 C0-6 5-9 2-12 C-1-14-1-7-6-10Z')
const signGlint = new Path2D('M-2-12 Q1-16 4-12 Q1-14-2-12Z')
const signRed = new Path2D('M-3.5 1 C-1 3 2 2 4.7-1 Q4 1.4 0 4.55 Q-2 3-3.5 1Z')
const signLip = new Path2D('M-3.4 0 Q0 1.1 3.4 0 C3 5.8-3 5.8-3.4 0Z')
const signTongue = new Path2D('M-2.1 3 Q0 1.4 2.1 3 Q0 5-2.1 3')
const signLid = new Path2D('M-1.8 .5 Q0-2 1.8 .5 Q0-.4-1.8 .5Z')

function signEase(x) {
  x = Math.max(0, Math.min(1, x))
  return x*x*(3-2*x)
}
function signPaint(g, path, color, width = 0, edge = signInk) {
  if (width) {
    g.strokeStyle = edge
    g.lineWidth = width
    g.stroke(path)
  }
  g.fillStyle = color
  g.fill(path)
}
function signOval(g, x, y, w, h, color, edge) {
  const p = new Path2D()
  p.ellipse(x, y, w, h, 0, 0, 7)
  signPaint(g, p, color, edge)
}

function sleepSign(g, t, a, seed) {
  const phase = seed*19, breath = (1.32 + .16*seed)*t + phase
  const clock = t*(.74 + .1*seed) + 7*seed + .1*Math.sin(breath)
  const lean = seed < .5 ? 1 : -1, spread = .55+.45*signEase(a)
  for (let i = Math.floor(clock); i > clock-5.6; i--) {
    const u = (clock-i)/5.6, drift = Math.sin(i*37.4+phase)
    const wave = 6.7*u + .12*Math.sin(breath) + .075*drift
    const reveal = signEase((a-.32*u)/.63)
    const s = (.39 + .91*u + .03*drift)*spread
    const x = (6+6*u)*Math.sin(wave) + 2*u*Math.sin(phase)
    const y = 41.5*u*(.74+.26*u) - 1.1*Math.sin(13.4*u)
    g.save()
    g.globalAlpha *= .89*reveal*signEase(u/.105)*signEase((1-u)/.19)
    g.translate(lean*x*spread, -3 - y*spread)
    g.rotate(lean*.24*Math.cos(wave) + .11*drift - .075)
    g.scale(s,.86*s)
    g.lineJoin = 'round'
    signPaint(g, signZ, signCream, 2/s)
    g.restore()
  }
}

function signBeat(x) { return Math.exp(-x*x) }
function signPop(g, a, x, y, size, angle) {
  const p = signEase(a)
  const bounce = Math.sin(Math.PI*p), s = size*(.36 + .64*p + .325*bounce)
  g.globalAlpha *= signEase(1.6*p)
  g.translate(x, y + 3*(1-p) - 1.9*bounce)
  g.rotate(angle)
  g.scale(s,s)
}
function signLove(g) {
  signPaint(g, signHeart, '#ff5d5d', 2)
  signPaint(g, signRed, '#e63750')
  signPaint(g, signShine, '#ffd0c4')
}
function babySign(g, t, a, seed) {
  const time = t*(.94+.12*seed) + 23*seed, rock = Math.sin(2.4*time)
  const laugh = signBeat(Math.sin(.57*time)*4)
  const giggle = laugh*(.5+.5*Math.cos(time*21))
  const blink = signBeat(16*Math.sin(.94*time+.7*Math.sin(.43*time)))
  const open = (1-blink)*(1-laugh)
  g.save()
  g.lineJoin = 'round'
  const flight = time/5.3, n = Math.floor(flight), u = (flight-n)*2.6
  if (u < 1) {
    g.save()
    g.globalAlpha *= signEase((a-.7)/.3)*signEase(u*6)*signEase(2-2*u)
    const side = n%2 ? 1 : -1
    signPop(g, 1, side*(20+6*u+2*Math.sin(7*u)), -19-17*u, .47-.19*u, .32*Math.sin(8*u))
    signLove(g)
    g.restore()
  }
  for (const side of [-1,1]) for (let j = 0; j < 2; j++) {
    const beat = (time-.13*j+.34)*Math.PI/1.3, start = .24+.22*j+.05*side
    const pulse = .12*signBeat(4.4*Math.sin(beat)) + .08*signBeat(5*Math.sin(beat-.64))
    g.save()
    signPop(g, (a-start)/.49, side*(20.4+10.6*j), -17+j + .45*rock*side-pulse*5, (.94-.18*j)*(1+pulse), side*(.1+.08*j+.04*rock))
    signLove(g)
    g.restore()
  }
  signPop(g, a/.65, 0, -17.9+.45*rock-.85*giggle, 1, .105*rock+.045*giggle)
  for (const side of [-1,1]) {
    signOval(g, 11.4*side, 1, 2.6, 3.2, signGold, 2)
    signOval(g, 12.4*side, 1, .95, 1.65, '#ed9869')
  }
  signOval(g, 0, 0, 11.8, 11.7, signGold, 2.3)
  signOval(g, 0, -.75, 11.55, 10.85, signCream)
  signPaint(g, signCurl, '#ffd24a', 1.9)
  signPaint(g, signGlint, '#fff3aa')
  for (const side of [-1,1]) {
    g.save()
    g.translate(4.6*side, .6)
    signOval(g, 2.4*side, 2.9, 2.65, 1.62, '#ff9183')
    signOval(g, 2.4*side-.65, 2.55, .72, .43, '#ffcdc0')
    g.globalAlpha *= 1-open
    signPaint(g, signLid, signDark, .65, signDark)
    g.restore()
    signOval(g, 4.6*side, .6, 1.37, 2*open, signDark)
    signOval(g, 4.6*side-.35, .6-.72*open, .49, .57*open, '#fff')
  }
  signOval(g, 0, 2.35, .81, .48, '#db8e59')
  g.translate(0, 4)
  g.scale(1+.12*laugh, .84+.36*giggle)
  signPaint(g, signLip, signDark, 1.15, signDark)
  signPaint(g, signTongue, '#ff7772')
  g.restore()
}
/* ---------- */
// The musician (rules/band.js): once they are free, one line above them, and then what they have to say while somebody is near.
function musician() {
  if (!mate || mate.free === null || !/^(play|ending)$/.test(state)) return; const free = mate.free, tells = window.band.tells, fade = (from, to) => clamp(Math.min((free - from) * 3, (to - free) * 1.5), 0, 1), first = free < 4.6 && !(LEVEL.guest && tells); // level 1: she soon runs to the ship, so she speaks at once
  const words = first ? [`${window.band.says(LEVEL.traitor ? 'sing' : 'play')} again`] : tells.match(/[^.?!]+[.?!]/g) || [], a = first ? fade(0.3, 4.4) : Math.abs(p.x - mate.x) < 420 ? LEVEL.guest ? fade(0.4, 7) : fade(4.7, 11.5) : 0, q = a > 0 && words.length && at(mate.x, (mate.y ?? standAt(mate.x)) - 86, mate.z ?? -1.35); if (!q) return;
  const size = first ? 12 : 13.5; g.globalAlpha = a; g.font = `800 ${size}px ${FONT}`; const w = Math.max(...words.map(s => g.measureText(s.trim()).width)) / 2, x = clamp(q[0], w + 10, W - w - 10), y = clamp(q[1], 60, HIGH - 40); words.forEach((s, i) => text(s.trim(), x, y - (words.length - 1 - i) * 17, size, 'center', first ? '#ffe9b0' : '#fff6dc')); g.globalAlpha = 1;
}
// Above an open portal: the Eye breaks it (Arnaud, 2026-12-25). The cross goes once the Eye is near enough, on a wall that stands. Below the icon, the life of the portal once it is hurt: one part for each beam.
function portals() {
  for (const r of rifts) { if (!r.open || Math.abs(r.x - p.x) > 460) continue; const q = at(r.x, floorAt(r.x) - 176, -1); if (!q) continue; const x = q[0], y = clamp(q[1], 62, HIGH - 60), v = veilAt(r.x, 360, 460), s = sizeAt(r.x, floorAt(r.x) - 176, -1, 0.55); g.globalAlpha = v; badge(x, y, 'eye', !orbSees(r.x), 1.35 * s); g.globalAlpha = 1; if (r.hp < r.max) lifeBar(x, y + 22 * s, 56 * s, 4.5 * s, r.max, r.hp / r.max, r.hp / r.max, v); }
}
// Each morning: the day in Roman numerals, as in Kingdom Two Crowns (Arnaud, 2026-12-23).
const roman = n => [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, c]) => { while (n >= v) { s += c; n -= v; } return s; }, ''), TITLE = 'Cinzel, Georgia, "Times New Roman", serif'; let told = null, since = 0, toldAt = 0; document.fonts?.load(`600 40px Cinzel`);
function newDay() {
  if (state !== 'play') return; const key = clock.day; if (told?.run !== run || told.day !== key) { told = {run, day: key}; since = 0; toldAt = now; }
  since += clamp(now - toldAt, 0, 0.1); toldAt = now; const a = Math.min(clamp(since / 0.9, 0, 1), clamp((4.4 - since) / 1.1, 0, 1)); window.dayTitle = a > 0; if (a <= 0) return; // the elf waits until the title of the day is gone
  const x = W / 2, y = 104, big = roman(key), draw = (s, size, dy) => { g.font = `600 ${size}px ${TITLE}`; g.lineJoin = 'round'; g.lineWidth = size * 0.13; g.strokeStyle = 'rgba(12,24,34,.5)'; g.strokeText(s, x, y + dy); g.fillStyle = '#fff6dc'; g.fillText(s, x, y + dy); return g.measureText(s).width; };
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; draw(came && clock.day === came.day && dayHere() === 1 ? `${floorName().replace(/^./, c => c.toUpperCase())}, day` : 'Day', 17, -30); const w = draw(big, 46, 14) / 2 + 13, far = 54 * clamp(since / 1.4, 0, 1);
  for (const s of [-1, 1]) { g.strokeStyle = 'rgba(12,24,34,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + s * w, y - 2); g.lineTo(x + s * (w + far), y - 2); g.stroke(); g.strokeStyle = '#f3d58a'; g.lineWidth = 1.3; g.stroke(); g.save(); g.translate(x + s * w, y - 2); g.rotate(Math.PI / 4); g.fillStyle = '#f3d58a'; g.fillRect(-2.2, -2.2, 4.4, 4.4); g.restore(); }
  g.restore();
}
// The price: empty slots above the thing you buy. Every press of the key sends one coin from your hand into the next slot.
// Not enough coins (Arnaud, 2026-12-23: "it should squeeze and make sound"): the slots and your purse are pressed together and spring back. no: 1 at the press, 0 when it is over.
const squeeze = no => 1 - 0.34 * no * Math.sin((1 - no) * Math.PI * 3);
// The price of the next wall is always there, even from far away (Arnaud, 2026-12-25), and the key with it (2026-12-28), pale until you are close enough to use it.
function nextWall() { const x = nextLine(); if (x === null || pay || jobAt('line' + town.walls.length) || spot()?.x === x || spot()?.act /* one price at a time */ || !at(x, 250, 0)) return; const veil = veilAt(x, 240, 340); if (veil > 0) slotsOf({x, cost: TUNE.extend[town.walls.length], far: true, veil, size: sizeAt(x, 250, 0, 0.55)}); } // from behind Sella only near its place
export const priceSigns = [], pen = {g, get W() { return W; }, get HIGH() { return HIGH; }, get k() { return k; }}; // where a price stands in this picture [left, top, right, bottom]: the elf keeps its words off it
function slotsOf(s) {
  const n = s.cost, inside = pay ? pay.coins : [], per = n > 10 ? Math.ceil(n / Math.ceil(n / 10)) : n, rows = Math.ceil(n / per), gap = 14, r = 5.6, [high, z] = s.ware ? [3.8, -1.2] : s.top ? views.eyeTop() : views.top(s.x), q = at(s.top || s.x, 312 - high * 20 - 12, z) || at(s.x, 254, 0); if (!q) return;
  const half = per * gap / 2, beside = s.top && q[1] < 48 + rows * gap ? half + 46 : 0 /* no room above the Eye: the price stands beside it, not on it */, cx = clamp(q[0] - beside, half + 34, W - half - 12), cy = clamp(q[1], 48 + rows * gap, HIGH - 40), no = Math.max(0, 1 - (now - short) / 0.5), tight = squeeze(no), dx = 0; priceSigns.push([cx - half - 28, cy - (rows - 1) * gap - 10, cx + half + 2, cy + 10]); const veil = s.veil ?? 1, size = s.size ?? 1; g.save(); g.translate(cx, cy); g.scale(tight * size, (2 - tight) * size); g.translate(-cx, -cy);
  const place = i => { const row = Math.floor(i / per), wide = row < rows - 1 ? per : n - row * per; return [cx + dx + (i % per - (wide - 1) / 2) * gap, cy - (rows - 1 - row) * gap]; };
  const first = place((rows - 1) * per); g.globalAlpha = (s.far ? 0.5 : 1) * veil; round(first[0] - r - 24, first[1] - 7.5, 15, 15, 3, UI.ivory); text(useKey(), first[0] - r - 17, first[1] + 4, 11, 'center', '#14363a', false); g.globalAlpha = veil;
  for (let i = 0; i < n; i++) { const [x, y] = place(i); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = 'rgba(16,30,40,.62)'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = no > 0 ? '#ff8a7a' : '#f3d58a'; g.stroke(); }
  const hand = at(p.x, p.y - 24, 0) || [cx, cy + 60];
  for (let i = 0; i < inside.length; i++) { const [x, y] = place(i), t = Math.min(1, inside[i] / TUNE.coinFly), e = t * t * (3 - 2 * t), pop = t < 1 ? 0 : Math.max(0, 1 - (inside[i] - TUNE.coinFly) / 0.16); coin(hand[0] + (x - hand[0]) * e, hand[1] + (y - hand[1]) * e - Math.sin(t * Math.PI) * 16, r - 0.9 + pop * 2); }
  g.restore();
}
// Life bars (Arnaud, 2026-12-23): a small one above every enemy, one part for each hit it can take, and a wide one above the boss.
const lives = new Map(); let livesAt = 0; // enemy -> what its bar shows: `was` runs down slowly behind the real life, `up` lifts it off a neighbour's bar
function lifeBar(x, y, w, h, parts, life, was, fade = 1) {
  g.globalAlpha = fade; round(x - w / 2 - 1.3, y - 1.3, w + 2.6, h + 2.6, h / 2 + 1.3, 'rgba(16,26,36,.86)');
  g.save(); g.beginPath(); g.roundRect(x - w / 2, y, w, h, h / 2); g.clip(); g.fillStyle = '#ffe9c2'; g.fillRect(x - w / 2, y, w * was, h); g.fillStyle = '#ef4b4b'; g.fillRect(x - w / 2, y, w * life, h); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x - w / 2, y, w * life, h * 0.35);
  g.fillStyle = 'rgba(16,26,36,.86)'; for (let i = 1; i < parts; i++) g.fillRect(x - w / 2 + w * i / parts - 0.5, y, 1, h); g.restore(); g.globalAlpha = 1;
}
function enemyLives() {
  const dt = clamp(now - livesAt, 0, 0.1), bars = []; livesAt = now;
  for (const m of mobs) { if (m.hang) continue; /* asleep under a branch */ const b = lives.get(m); if (b) b.gone = 0; else lives.set(m, {was: 1, up: 0, gone: 0}); }
  for (const [m, b] of lives) {
    if (!mobs.includes(m) && (b.gone += dt || 0.001) > 0.3 || m.hp > 0 && !mobs.includes(m)) { lives.delete(m); continue; } // a beaten enemy's bar empties before it goes
    const life = clamp(m.hp / m.max, 0, 1), q = at(m.x, m.y - MOBS[m.kind].h * (m.tough ? 1.1 : 1) - 9, m.lane || 0); b.was = Math.max(life, b.was - dt * 2.2); if (life < b.life) b.hit = 1.5; b.life = life; b.hit = Math.max(0, (b.hit || 0) - dt); if (q) bars.push({b, m, life, x: q[0], y: q[1], w: m.elite ? 84 : 13 + m.max * 2.8});
  }
  if (close() > 0.5) return livesBehind(bars, dt); for (const o of bars) o.b.show = 1;
  bars.sort((a, b) => a.x - b.x); // side by side enemies: the next bar moves up instead of covering its neighbour
  bars.forEach((o, i) => {
    let row = 0; while (row < 4 && bars.slice(Math.max(0, i - 8), i).some(n => n.x + n.w / 2 + 3 > o.x - o.w / 2 && Math.abs(n.goal - (o.y - row * 7)) < 6)) row++;
    o.goal = o.y - row * 7; o.b.up += (row * 7 - o.b.up) * (1 - Math.exp(-dt * 12)); lifeBar(o.x, o.y - o.b.up, o.w, o.m.elite ? 5.5 : 3.4, o.m.elite ? 10 : o.m.max, o.life, o.b.was, 1 - o.b.gone / 0.3);
  });
}
// From behind Sella the enemies stand one behind the other: right above its head, only who is near and in sight, or was just hit. A nearer bar hides one behind it.
function livesBehind(bars, dt) {
  for (const o of bars) { const {m, b} = o, high = m.y - MOBS[m.kind].h * (m.tough ? 1.1 : 1), reach = b.hit > 0 ? 1.8 : m.elite ? 1.4 : 1, far = Math.abs(heroNear(m.x).x - m.x); o.s = sizeAt(m.x, high, m.lane || 0, 0.5); o.far = views.away(X(m.x), Y(high), m.lane || 0); o.on = clamp((430 * reach - far) / 80, 0, 1) * (b.hit > 0 || !views.hidden(X(m.x), Y(high), m.lane || 0)); }
  bars.sort((a, b) => a.far - b.far); const shown = [];
  for (const o of bars) { const w = o.w * o.s; if (o.on && o.b.hit <= 0 && shown.some(n => Math.abs(n.y - o.y) < 5 * n.s && Math.min(n.x + n.w * n.s / 2, o.x + w / 2) - Math.max(n.x - n.w * n.s / 2, o.x - w / 2) > w * 0.5)) o.on = 0; if (o.on) shown.push(o); }
  for (const o of bars.reverse()) { const {b, m, s} = o; b.show ??= 0; b.show += (o.on - b.show) * (1 - Math.exp(-dt * 9)); b.up = 0; const a = b.show * (1 - b.gone / 0.3); if (a > 0.02) lifeBar(o.x, o.y, o.w * s, (m.elite ? 5.5 : 3.4) * mix(1, s, 0.7), m.elite ? 10 : m.max, o.life, b.was, a); }
}
let bossWas = 1;
function bossLife() {
  if (LEVEL.noBar?.() || boss.mode === 'roam' || boss.mode === 'fallen' && !(boss.crumble > 0) || Math.abs(boss.x - p.x) > 900) return; const life = 1 - bossHurt(), q = LEVEL.barTop?.() ? [0.5, 22 / HIGH, true] : views.project(X(boss.x), Y(boss.y - GOLEM.top - (LEVEL.barUp?.() ?? 92)), 0); bossWas = life === 1 ? 1 : Math.max(life, bossWas - 0.008);
  if (!q[2] || q[0] < -0.15 || q[0] > 1.15) return; const y = Math.max(16, q[1] * HIGH), side = Math.min(W / 2, y < 40 ? 200 : 90); lifeBar(clamp(q[0] * W, side, W - side), y, 150, 6, LEVEL.hits.reduce((n, k) => n + k, 0), life, bossWas, LEVEL.barTop?.() ? 1 : veilAt(boss.x, 480, 620)); // above its face, never over her or the hearts
}
// A coin rises above someone who has just earned one.
function earned() { for (const f of [...folk, ...units]) if (f.earned > 0) { const q = at(f.x, (f.y ?? 312) - 50, f.job === 'farmer' ? -4.9 : f.lift > 0 ? -3.3 : -1); if (!q) continue; const s = sizeAt(f.x, 262); g.save(); g.globalAlpha = clamp(f.earned / 0.4, 0, 1) * veilAt(f.x, 420, 560); coin(q[0], q[1] - (1.1 - f.earned) * 12 * s, 4.6 * s); g.restore(); } }
function counts() {
  const n = Math.max(K.quiver, p.arrows), cx = 26 + n * 8.5; for (let i = 0; i < n; i++) arrow(17 + i * 8.5, 20, i < p.arrows); purse(cx);
}
function purse(cx) {
  const no = Math.max(0, 1 - (now - short) / 0.5), tight = squeeze(no); g.save(); g.translate(cx + 8, 20); g.scale(tight, 2 - tight); g.translate(-cx - 8, -20); coin(cx, 19.5, 5); text(`${run.coins}`, cx + 9, 24, 13, 'left', no > 0 ? '#ff8a7a' : undefined); g.restore();
}
// Her hearts, at the top right. A lost one stays as an empty shape; it swells for a moment when it goes.
let hpWas = 0, hpAt = 0;
function heart(x, y, r, on, grow = 0) {
  r *= 1 + grow * 0.5; g.beginPath(); g.moveTo(x, y + r * 0.95); g.bezierCurveTo(x - r * 1.75, y - r * 0.2, x - r * 0.85, y - r * 1.35, x, y - r * 0.42); g.bezierCurveTo(x + r * 0.85, y - r * 1.35, x + r * 1.75, y - r * 0.2, x, y + r * 0.95); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = UI.dark; g.stroke(); g.fillStyle = on ? '#ff5d5d' : grow > 0 ? '#fff' : 'rgba(40,58,70,.72)'; g.fill();
  if (on) { g.beginPath(); g.ellipse(x - r * 0.52, y - r * 0.42, r * 0.26, r * 0.17, -0.7, 0, 7); g.fillStyle = '#ffd0c4'; g.fill(); }
}
// Clear of the camera and the round corners of a phone (controls.js says how far).
const corners = () => { const [l, r] = window.controls?.edge || [0, 0], u = canvas.width / (canvas.clientWidth || 1) / k; g.save(); g.translate(l * u, 0); counts(); g.translate(-(l + r) * u, 0); hearts(); g.restore(); };
function hearts() {
  if (p.hp < hpWas) hpAt = performance.now(); hpWas = p.hp; const grow = Math.max(0, 1 - (performance.now() - hpAt) / 450), gap = 17, low = p.hp === 1 && K.maxHp > 1 ? 0.12 + 0.12 * Math.sin(performance.now() / 160) : 0;
  for (let i = 0; i < K.maxHp; i++) heart(W - 18 - (K.maxHp - 1 - i) * gap, 19.5, 6.4, i < p.hp, i === p.hp ? grow : i === 0 ? low : 0);
  if (p.shield) { g.beginPath(); g.arc(W - 18 - K.maxHp * gap, 19.5, 6, 0, 7); g.strokeStyle = UI.dark; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#ffd766'; g.lineWidth = 2; g.stroke(); }
}
// When she is hit, the edges of the picture turn red when she is hit, and stay a little red at the last heart.
function wounds() {
  const a = Math.max(p.hurt > 0 ? Math.min(1, p.hurt) * 0.55 : 0, p.hp <= 1 && K.maxHp > 1 ? 0.32 : 0); if (!a) return;
  const v = g.createRadialGradient(W / 2, HIGH / 2, HIGH * 0.42, W / 2, HIGH / 2, W * 0.62); v.addColorStop(0, 'rgba(190,20,40,0)'); v.addColorStop(1, `rgba(190,20,40,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, HIGH);
}
/* ---------- two players (coop/) ---------- */
const TINT = ['#ff7a5c', '#4db4ff'], oneScreen = () => two.on && !!two.duo.leash, disc = (x, y, i, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = TINT[i]; g.fill(); g.lineWidth = 1.6; g.strokeStyle = UI.dark; g.stroke(); };
function friend() {
  const i = 1 - two.local, q = two.kits[i].p, k = two.kits[i].K; for (const b of two.kits) if (b.p.down) fallen(b.p);
  if (oneScreen()) { // both on this screen: the second one's hearts, arrows and coins in a row below. Each on their own screen, everyone sees just their own (Arnaud, 2026-12-24)
    const n = k.maxHp, m = Math.max(k.quiver, q.arrows); for (let h = 0; h < n; h++) heart(W - 18 - (n - 1 - h) * 13, 41, 4.8, h < q.hp, 0); g.save(); g.translate(0, 23); for (let a = 0; a < m; a++) arrow(17 + a * 8.5, 20, a < q.arrows); two.show(1); purse(26 + m * 8.5); two.show(0); g.restore();
    disc(W - 20 - n * 13, 41, 1, 4); disc(W - 24 - K.maxHp * 17, 19.5, 0, 4.6); disc(6, 20, 0, 3.4); disc(6, 43, 1, 3.4); return;
  }
  // Out of the picture: a mark at the edge says where they are.
  const s = views.project(X(q.x), Y(q.y - 20), 0); if (q.inTrip || s[2] && s[0] > 0.02 && s[0] < 0.98) return; const right = q.x > p.x, x = right ? W - 20 : 20, beat = q.down ? 1 + 0.16 * Math.sin(now * 7) : 1;
  g.save(); g.translate(x, 150); g.scale(beat, beat); g.fillStyle = UI.dark; g.beginPath(); g.arc(0, 0, 11.5, 0, 7); g.fill(); g.fillStyle = TINT[i]; g.beginPath(); g.moveTo(right ? 17 : -17, 0); g.lineTo(right ? 9 : -9, -6.5); g.lineTo(right ? 9 : -9, 6.5); g.fill(); g.beginPath(); g.arc(0, 0, 9.3, 0, 7); g.fill(); if (q.down) heart(0, 0, 4.6, true); g.restore();
}
// Above who has fallen: a heart in a ring that fills while the friend holds E.
function fallen(o) {
  const q = at(o.x, o.y - 40, 0); if (!q) return; const x = clamp(q[0], 24, W - 24), y = clamp(q[1], 70, HIGH - 40), h = two.kits[1 - o.who].p, close = !h.down && Math.abs(h.x - o.x) < two.HELP.reach && Math.abs(h.y - o.y) < two.HELP.high;
  g.beginPath(); g.arc(x, y, 14, 0, 7); g.fillStyle = 'rgba(16,30,40,.8)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.28)'; g.stroke(); heart(x, y, 6.2 * (1 + 0.12 * Math.sin(now * 6)), true);
  if (o.help > 0) { g.beginPath(); g.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + o.help * Math.PI * 2); g.lineCap = 'round'; g.strokeStyle = '#ffd24a'; g.stroke(); }
  if (o === p && !oneScreen()) text(close ? 'Your friend is lifting you up' : 'Your friend can lift you up', x, y - 22, 12, 'center');
  else if (close) { g.font = `800 12px ${FONT}`; text('Hold', x - 4, y - 23, 12, 'right'); round(x + 1, y - 34.5, 15, 15, 3, UI.ivory); text(useKey(h.who), x + 8.5, y - 23, 11, 'center', '#14363a', false); }
}
// What the elf says, drawn after all the rest.
export function drawElf(elf) { if (!elf) return; g.setTransform(k, 0, 0, k, 0, 0); elf.draw(pen, (x, y, z) => { const q = views.project(x, y, z); return [q[0] * W, q[1] * HIGH]; }, priceSigns); g.setTransform(1, 0, 0, 1, 0, 0); }
export function drawHud(show) {
  priceSigns.length = 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); if (!show) return; g.setTransform(k, 0, 0, k, 0, 0);
  if (OWN.hud?.(pen, {round, text, UI, FONT, clamp})) return; if (state === 'ending') { if (LEVEL.leaving && ending > 2.6 && ending < 7) { g.globalAlpha = Math.min(1, (ending - 2.6) * 1.5); text(LEVEL.leaving[0], 44, 160, 24); text(LEVEL.leaving[1], 44, 184, 15); g.globalAlpha = 1; } return; }
  if (state === 'won') return; if (!oneScreen()) wounds(); if (state !== 'loading') { earned(); if (trip || guide) { trip ? travel() : guided(); corners(); return; } houseSigns(); portals(); nextWall(); priest(); musician(); enemyLives(); bossLife(); } if (oneScreen()) { two.show(1); prompt(); two.show(0); } prompt(); corners(); if (two.on) friend(); newDay();
}
