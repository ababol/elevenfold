// Fingers in the page: the game's own simple phone controls (core/controls/controls.js, 29 December 2026), without what needs the game's page (menu, controller, turning the picture, full screen, two players).
// One thumb walks, one big button jumps or pays, a swipe dodges or catches, and she shoots by herself. The page stays as it is held. After a change in the game: compare offer(), danger/around, coinIn/payOn/standStill, leap/land and assist with controls.js.
// The lower part of the window (#touch, 45 percent) belongs to the game: nothing that begins there can scroll. Above it the page scrolls as ever, and a long swipe gives it back (page.js).
const ICONS = {KeyW: '<path d="M5 13l7-7 7 7M5 19l7-7 7 7"/>', KeyE: '<path fill="currentColor" d="M12 4l8 8-8 8-8-8z"/>'}, SIGNS = {KeyE: '◆', KeyW: '▲', KeyS: '▼', KeyA: '←', KeyD: '→'};
const WORDS = {jump: 'Jump', pay: 'Hold to pay', take: 'Take', show: 'Hold to see', leave: 'Hold to leave'};
export function createTouch({box, playing}) {
  const root = document.documentElement, pad = document.createElement('div'), glass = matchMedia('(pointer: coarse)').matches; pad.id = 'touch';
  pad.innerHTML = `<div class="swipe"><small>Swipe to dodge</small></div><button type="button" tabindex="-1" class="big" data-does="jump" aria-label="Jump or pay"><svg class="jump" viewBox="0 0 24 24" aria-hidden="true">${ICONS.KeyW}</svg><svg class="use" viewBox="0 0 24 24" aria-hidden="true">${ICONS.KeyE}</svg><small>${WORDS.jump}</small></button><div class="walk"><i class="base"><b></b><small>Walk</small></i></div>`;
  box.append(pad); const left = pad.querySelector('.walk'), base = left.firstChild, knob = base.firstChild, button = pad.querySelector('.big'), word = button.querySelector('small'), zone = pad.querySelector('.swipe'), on = (q, name, f) => q.addEventListener(name, f), over = ['pointerup', 'pointercancel', 'lostpointercapture'];
  let device = glass ? 'touch' : 'keys', wired = false, thumb = null; const mine = () => device === 'touch' && playing(), live = () => playing() && state === 'play';
  // The small words go once the thumbs know
  const known = {}, knows = c => known[c] > 3, used = c => { if (knows(c)) return; known[c] = (known[c] || 0) + 1; if (!knows(c)) return; if (c === 'walk') base.querySelector('small')?.remove(); if (c === 'swipe') zone.firstChild?.remove(); if (c === 'KeyW' && does === 'jump') word.textContent = ''; };

  /* ---------- keys of the game ---------- */
  const send = (type, code) => { if (live()) TAPE.act((type === 'keydown' ? '+' : '-') + code); }, tap = code => { if (live()) TAPE.act('!' + code); }, downs = new Map(); // key -> who holds it down
  function down(code, who) { const s = downs.get(code) || new Set(), first = !s.size; s.add(who); downs.set(code, s); if (first) send('keydown', code); }
  function up(code, who) { const s = downs.get(code); if (!s?.delete(who) || s.size) return; downs.delete(code); send('keyup', code); }
  function drop(who) { for (const code of [...downs.keys()]) up(code, who); }
  const calm = () => { p.tapKey = ''; }; // a thumb that trembles is no double tap
  const walk = (dir, who) => { for (const [code, d] of [['KeyA', -1], ['KeyD', 1]]) if (dir === d) { if (!downs.get(code)?.has(who)) { down(code, who); calm(); } } else up(code, who); };
  function dropDown() { if (!live() || !p.ground || !p.on || p.on.solid) return; p.drop = .18; } // down through a ledge
  function guard() { // a swipe just before a shot hits her catches it
    if (p.catching > 0 || p.missed > 0) return 'Space'; return [...shots.filter(s => !s.ally), ...embers].some(s => { const dx = s.x - p.x, dy = s.y - (p.y - 19), d = Math.hypot(dx, dy) || 1, near = -(dx * (s.vx || 0) + dy * (s.vy || 0)) / d; return d < 30 || near > 0 && (d - 30) / near < .18 && Math.abs(dx * (s.vy || 0) - dy * (s.vx || 0)) / Math.hypot(s.vx || 0, s.vy || 0) < 34; }) ? 'KeyS' : 'Space';
  }
  function dodgeTo(dir) { const to = dir < 0 ? 'KeyA' : 'KeyD', other = dir < 0 ? 'KeyD' : 'KeyA', walks = downs.has(to), back = downs.has(other); calm(); if (back) send('keyup', other); if (!walks) { send('keydown', to); calm(); } tap('Space'); if (!walks) send('keyup', to); if (back) { send('keydown', other); calm(); } }
  function swipe(x) { if (!live()) return; used('swipe'); if (guard() === 'KeyS') tap('KeyS'); else dodgeTo(Math.sign(x)); }

  /* ---------- the left thumb: the middle is wherever it lands, and follows it. A quick flick down drops through a ledge ---------- */
  const hold = (q, e) => { e.preventDefault(); try { q.setPointerCapture(e.pointerId); } catch {} }, spotOf = e => ({x: e.clientX, y: e.clientY});
  on(left, 'pointerdown', e => { hold(left, e); if (thumb) return; const at = spotOf(e), r = left.getBoundingClientRect(); thumb = {id: e.pointerId, ...at, dir: 0, path: []}; base.style.left = `${at.x - r.left}px`; base.style.top = `${at.y - r.top}px`; knob.style.transform = ''; left.classList.add('on'); });
  on(left, 'pointermove', e => {
    if (e.pointerId !== thumb?.id) return; const at = spotOf(e), t = performance.now(), far = 46; let dx = at.x - thumb.x; if (Math.abs(dx) > far) { thumb.x = at.x - Math.sign(dx) * far; dx = Math.sign(dx) * far; base.style.left = `${thumb.x - left.getBoundingClientRect().left}px`; }
    const was = thumb.dir; thumb.dir = Math.abs(dx) > (Math.sign(dx) === thumb.dir ? 7 : 12) ? Math.sign(dx) : 0; if (thumb.dir && !was) used('walk'); walk(stands ? 0 : thumb.dir, 'thumb');
    thumb.path = thumb.path.filter(q => t - q.t < 170); const high = Math.min(at.y, ...thumb.path.map(q => q.y)), side = Math.abs(at.x - (thumb.path[0]?.x ?? at.x)); thumb.path.push({t, ...at}); if (at.y - high > 34 && at.y - high > side) { thumb.path = []; dropDown(); }
    knob.style.transform = `translate(${dx}px, ${Math.max(-far, Math.min(far, at.y - thumb.y))}px)`;
  });
  for (const n of over) on(left, n, e => { if (e.pointerId === thumb?.id) endWalk(); });
  function endWalk() { thumb = null; walk(0, 'thumb'); left.classList.remove('on'); knob.style.transform = base.style.left = base.style.top = ''; }

  /* ---------- the big button ---------- */
  // pay: hold it and one coin after the other goes in. take: once. show: something is missing; hold it and see where to get it. leave: hold it in the light. A monster close by: always jump.
  const WIDE = 30, KEPT = 55, LATE = 300, SPENT = 600; let big = null, wipe = null, does = 'jump', changed = -999, before = 'jump', leaving = 0, coinAt = -9999, spentAt = -9999, paid = 0, stands = false; // buying forgives a finger that comes early or late
  const LOW = () => LEVEL.close || 80, FREE = 500, FAR = [340, 420], AFTER = 1000, YARDS = 60; let foe = false, foeAt = -9999, far = false, farAt = -9999;
  const between = (q, m) => town.walls.some(w => w.hp > 0 && (w.x - q.x) * (w.x - m.x) < 0), flies = m => MOBS[m.kind]?.flies ? 45 : 0, above = o => floorAt(o.x) - o.y;
  const danger = (w, h) => mobs.some(m => !m.dead && m.mode !== 'flee' && Math.abs(m.x - p.x) < w && Math.abs(m.y - p.y) < h + flies(m) && !between(p, m)); // close by
  const around = w => !inTown(p.x, YARDS) && mobs.some(m => !m.dead && m.mode !== 'flee' && !(m.home && !m.awake) && Math.abs(m.x - p.x) < w && Math.abs(above(m) - above(p)) < LOW() + flies(m) && !between(p, m)); // outside the walls: every one on her part of the screen that has noticed her
  function fighting() { const t = performance.now(); if (danger(foe ? 115 : 80, LOW() * (foe ? 1.25 : 1))) { foe = true; foeAt = t; } else if (t - foeAt > FREE) foe = false; if (around(FAR[far ? 1 : 0])) { far = true; farAt = t; } else if (t - farAt > AFTER || inTown(p.x, YARDS)) far = false; return foe || far; }
  function wire() { // by touch the place to buy is wider, and in a fight there is nothing to use
    const all = spots, one = spot, follow = stepCamera; wired = true;
    stepCamera = dt => { const face = p.face; if (mine() && innerWidth < innerHeight) p.face = face * .3; follow(dt); p.face = face; if (mine()) climb(dt); }; // held upright the picture is narrow: it leads her less, so that she runs between the thumb and the button and not under them
    spots = () => { const list = all(); if (!mine()) return list; const now = pay ? pay.x : chosen; for (const s of list) if (s.act && s.cost) { const was = s.reach || 28; s.reach = was + (s.label === 'Travel portal' || s.tree ? 0 : s.x === now ? KEPT : WIDE); if (Math.abs(s.x - p.x) > was && s.x !== now) s.last = (s.last || 0) + 30; } return list; };
    spot = () => mine() && fighting() ? null : one();
  }
  function offer() { if (!p.ground || fighting()) return 'jump'; if (pay) return 'pay'; const s = spot(); if (!s?.act && wayFree()) return 'leave'; if (!s?.act && barred()) return 'show'; if (!s) return 'jump'; if (s.act) return s.cost ? 'pay' : 'take'; return atBuilding(s) && !thumb?.dir && !mobs.some(m => Math.abs(m.x - p.x) < 300) ? 'show' : 'jump'; }
  const show = next => { does = next; button.dataset.does = next; word.textContent = next === 'jump' && knows('KeyW') ? '' : WORDS[next]; };
  function offers(t) {
    const now = pay ? pay.coins.length >= pay.cost ? 2 : 1 : 0; if (paid === 2 && !now) spentAt = t; paid = now; // 1 some coins are in, 2 all of them
    if (big) { if (big.what === 'jump' || big.done || !fighting()) return; big.done = true; drop('finger big'); } const next = offer(); if (next === does) { leaving = 0; return; }
    if (next === 'jump' && p.ground && !fighting()) { leaving ||= t; if (t - leaving < LATE || t - changed < 350 || t - spentAt < SPENT) return; } leaving = 0; before = does; changed = t; show(next);
  }
  on(button, 'pointerdown', e => {
    hold(button, e); if (big || !live()) return; const t = performance.now(), early = t - changed < 180 && !fighting(), what = does === 'jump' ? early && before === 'pay' ? 'pay' : 'jump' : t - spentAt < SPENT && !paid ? 'none' : early && /show|leave/.test(does) ? 'jump' : does; // it changed just under the finger: paying wins. none: one tap too many after buying
    big = {id: e.pointerId, what, at: t, next: t + 260, ...spotOf(e)}; button.classList.add('on'); if (what === 'jump') { used('KeyW'); leap('finger big'); } else if (/show|leave/.test(what)) down('KeyE', 'finger big'); else if (what !== 'none') coinIn(); standStill(t);
  });
  on(button, 'pointermove', e => { if (e.pointerId !== big?.id || big.swiped || performance.now() - big.at >= 260) return; const at = spotOf(e), x = at.x - big.x, y = at.y - big.y, side = Math.abs(x) > 44 && Math.abs(x) > 1.3 * Math.abs(y); if (!side && !(big.what !== 'jump' && y < -44)) return; big.swiped = big.done = true; standStill(performance.now()); if (side) swipe(x); else { drop('finger big'); leap('finger big'); } }); // a quick swipe on it still dodges, and up it still jumps
  for (const n of over) on(button, n, e => { if (e.pointerId === big?.id) endBig(); });
  // Anywhere else on the right: a swipe to the side dodges, up jumps, down drops from a ledge
  on(zone, 'pointerdown', e => { hold(zone, e); if (!wipe) wipe = {id: e.pointerId, path: [{t: performance.now(), ...spotOf(e)}], done: false}; });
  on(zone, 'pointermove', e => { if (e.pointerId !== wipe?.id || wipe.done) return; const at = spotOf(e), t = performance.now(); wipe.path = wipe.path.filter(q => t - q.t < 220); wipe.path.push({t, ...at}); const x = at.x - wipe.path[0].x, y = at.y - wipe.path[0].y; if (Math.hypot(x, y) < 26) return; wipe.done = true; if (Math.abs(x) >= Math.abs(y)) swipe(x); else if (y < 0) leap('wipe'); else dropDown(); });
  for (const n of over) on(zone, n, e => { if (e.pointerId === wipe?.id) endWipe(); });
  function coinIn() { coinAt = performance.now(); tap('KeyE'); if (big.what === 'take') big.done = true; } // one coin is one short press
  function payOn(t) { if (!big || big.what !== 'pay' || big.done || t < big.next) return; big.next = t + 130; if (!pay) big.done = true; else if (pay.coins.length < pay.cost && run.coins) coinIn(); } // it stops when the thing is bought
  function standStill(t) { let still = !!big && /pay|leave/.test(big.what) && !big.done || !!pay && pay.coins.length < pay.cost && t - coinAt < 500 && !big?.swiped || inLight(); if (still && (fighting() || !p.ground)) still = false; if (still !== stands) { stands = still; walk(still ? 0 : thumb?.dir || 0, 'thumb'); } }
  function endBig() { big = null; land('finger big'); button.classList.remove('on'); }
  function endWipe() { wipe = null; land('wipe'); }
  const HIGH = 200; let leapt = {at: 0, who: '', timer: 0}; // in a boss fight, and on the stairs after it, a tap jumps as high as a held button
  function leap(who) { if (leapt.timer) { clearTimeout(leapt.timer); drop(leapt.who); } leapt = {at: performance.now(), who, timer: 0}; down('KeyW', who); }
  function land(who) { const more = HIGH - (performance.now() - leapt.at); if (!live() || !awake() && !gate || leapt.who !== who || more <= 0 || !downs.get('KeyW')?.has(who)) return drop(who); if (!leapt.timer) leapt.timer = setTimeout(() => { leapt.timer = 0; drop(who); }, more); }
  // Not from the game: the stairs after the win. Running, one jump in three misses the steps, and then she stands under the light. So a thumb that walks right takes her up from step to step, by the game's own small jump, and she stops in the light. Called in every step of the rules
  let hop = 0, stride = 150, rising = false; const inLight = () => !!gate?.open && p.ground && p.on === gate.steps.at(-1) && p.x > gate.x - 8 && thumb?.dir === 1;
  function climb(dt) {
    if (hop > 0 && (hop -= dt) <= 0 && !downs.has('KeyW')) held.delete('KeyW'); if (!gate?.open || thumb?.dir !== 1 || state !== 'play' || p.x < gate.foot - 60 || p.x > gate.x + 24) { rising = false; return; } if (inLight()) { p.vx = 0; return; }
    const i = gate.steps.indexOf(p.on), next = gate.steps[i + 1]; if (p.ground && hop <= 0) rising = i >= 0; if (rising) { p.running = 0; p.vx = Math.min(p.vx, stride); } if (hop > 0 || !p.ground || !next || next.x - p.x > 36 || i < 0 && p.x > gate.foot + 4) return;
    press('KeyW'); held.add('KeyW'); rising = true; hop = .075; stride = Math.max(60, Math.min(150, (next.x + 18 - p.x) / .5)); // such a jump takes half a second: it ends on the next step
  }
  function lift() { if (hop > 0) { hop = 0; held.delete('KeyW'); } clearTimeout(leapt.timer); leapt.timer = 0; if (thumb) endWalk(); if (big) endBig(); if (wipe) endWipe(); for (const code of [...downs.keys()]) { downs.delete(code); send('keyup', code); } stands = false; }

  /* ---------- she shoots by herself, and enemies are a little slower ---------- */
  const assist = (() => {
    const PACE = .6, CORE = .5, REACH = 290, HUNT = 210, HOME = 1.5, slower = 1.25, softer = .85, WARNS = ['slamWarn', 'wallWarn', 'callWarn', 'rockWarn', 'fireWarn']; let last = -9, eased = false, was = []; // HOME: seconds a missed arrow lies there in a boss fight
    function ease(want) { // longer warnings, slower shots and waves; put back for keys, and before the tape goes on
      if (want !== eased) { eased = want; if (!want) { for (const [o, k, v] of was) o[k] = v; was = []; } else { const set = (o, k, by) => { if (typeof o?.[k] === 'number') { was.push([o, k, o[k]]); o[k] *= by; } else if (Array.isArray(o?.[k])) { was.push([o, k, o[k]]); o[k] = o[k].map(v => v * by); } }; for (const m of Object.values(MOBS)) set(m, 'warn', slower); for (const k of LEVEL.warns || WARNS) set(TUNE.boss, k, slower); set(TUNE.boss, 'waveSpeed', softer); } }
      if (!want) return; for (const s of shots) if (!s.ally && !s.eased) { s.eased = true; if (!s.g) { s.vx *= softer; s.vy *= softer; } } if (awake()) for (const a of arrows) if (a.mode === 'stuck' && !a.ghost && a.age > HOME && !LEVEL.keeps?.(a)) comeBack(a); // she chose the shot, not the player: one that missed flies back by itself
    }
    const fast = () => TUNE.arrowSpeed * (K.speed || 1), late = () => .25 + (K.flat || 0); // an arrow flies straight for so long, then it falls
    function fly(a, stop, most = 1) { const v = fast(), d = 1 / 120; let x = p.x + Math.cos(a) * 8, y = p.y - 20 + Math.sin(a) * 8, vx = Math.cos(a) * v, vy = Math.sin(a) * v; for (let t = d; t < most; t += d) { if (t > late()) vy += 500 * d; x += vx * d; y += vy * d; const s = stop(x, y, vx, vy, t); if (s) return s; } return null; }
    function angleTo(o, h) { let t = 0, x = o.x, y = o.y - h / 2; for (let i = 0; i < 3; i++) { x = o.x + (o.vx || 0) * t; y = o.y - h / 2 - 250 * Math.max(0, t - late()) ** 2; t = Math.hypot(x - p.x, y - p.y + 20) / fast(); } return Math.atan2(y - p.y + 20, x - p.x); } // meets it where it will be
    const free = (a, o) => { const far = Math.abs(o.x - p.x); return fly(a, (x, y) => Math.abs(x - p.x) >= far - 8 ? 'there' : inside(x, y) ? 'stone' : null) !== 'stone'; };
    function atEnemies(far) { const list = []; for (const m of mobs) { const d = Math.hypot(m.x - p.x, m.y - p.y); if (m.dead || m.mode === 'flee' || d > far) continue; list.push([d - (m.mode === 'warn' ? 60 : 0), m, MOBS[m.kind].h]); } for (const [, m, h] of list.sort((a, b) => a[0] - b[0])) { const a = angleTo(m, h); if (!shielded(m, Math.cos(a), Math.sin(a)) && free(a, m)) return a; } return null; }
    function atAnimals() { if (p.arrows < 3) return null; for (const a of beasts) if (!a.dead && !a.away && Math.abs(a.x - p.x) < HUNT) { const g = angleTo(a, BEASTS[a.kind].h); if (free(g, a)) return g; } return null; }
    function shootNow() { // called again and again: one arrow when it is time and there is something worth it. The rules themselves say where at the giant: LEVEL.aim, his red reins first, then the open eye
      if (now < last) last = -9; if (!p.arrows || p.cooldown > 0 || p.catching > 0 || p.dodge > 0 || p.thrown > 0 || p.aim || now - last < (LEVEL.pace || CORE) || trip || guide || gate) return; const him = awake() && boss.mode !== 'turn' && LEVEL.aim; let a = him ? LEVEL.aim({fly, angleTo, free}) : null;
      if (a === null) { if (now - last < PACE) return; a = atEnemies(him ? 130 : REACH) ?? (him ? atEnemies(REACH) : atAnimals()); } if (a === null) return;
      last = now; const x = Math.cos(a), y = Math.sin(a), look = Math.abs(x) > .05 ? Math.sign(x) : p.face; TAPE.run(() => shoot({x, y})); p.face = look;
    }
    return {ease, shootNow};
  })();

  /* ---------- together with the page ---------- */
  const using = d => { if (d !== device) { lift(); device = d; } root.dataset.hands = d; };
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || glass && e.pointerType === 'pen') using('touch'); }, {capture: true});
  addEventListener('keydown', e => { if (e.isTrusted && playing() && /^(Key[WASDE]|Arrow|Space)/.test(e.code)) using('keys'); }, {capture: true});
  addEventListener('blur', () => lift()); document.addEventListener('visibilitychange', () => { if (document.hidden) lift(); });
  for (const n of ['touchstart', 'touchmove', 'touchend']) pad.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); }, {passive: false}); // no callout, no magnifier, no zoom, no swipe back from the edge
  // Only while somebody plays: a second finger above cannot pull the page away while one is on the pad, and two fingers never zoom. (Listeners that may say no would slow the page's scrolling, so they go again)
  const firm = e => { if (e.cancelable && (e.touches?.length > 1 || e.type !== 'touchmove')) e.preventDefault(); }, HARD = ['touchmove', 'gesturestart', 'gesturechange', 'contextmenu', 'dblclick'];
  using(device); let off = false;
  return {
    get on() { return mine(); }, lift,
    start() { if (!wired) wire(); window.keyName = c => device === 'touch' ? SIGNS[c] || '' : c.replace(/^Key/, ''); window.controls ??= {glass, get edge() { const c = getComputedStyle(pad); return [parseFloat(c.paddingLeft) || 0, parseFloat(c.paddingRight) || 0]; }}; /* the game's signs keep clear of the camera and the round corners */ lift(); foe = far = false; paid = 0; show('jump'); for (const n of HARD) document.addEventListener(n, firm, {passive: false}); },
    stop() { lift(); assist.ease(false); for (const n of HARD) document.removeEventListener(n, firm); },
    /** once for each picture, before the rules go on. going: she is on her way out, or the page takes over again */
    frame(going) { if (going !== off) { off = going; box.classList.toggle('off', going); if (going) lift(); } const yes = mine() && !going; assist.ease(yes); if (!yes || state !== 'play') return; const t = performance.now(); offers(t); payOn(t); standStill(t); assist.shootNow(); },
  };
}
