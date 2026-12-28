// The band on the pause screen (Arnaud, 2026-12-27: "can we also have the band progress on the pause menu", "with the music too"): The Shell with the musicians in their seats. Who is free plays in the light, to the song the menu plays with exactly them. Whoever is still locked up is a dark shape, and their candle is out. Behind those who are free there is no shape (Arnaud, 2026-12-28).
// The voice has no shape at all: until she is free there is only her empty microphone, which belongs to the hall, and no word or number says that one more is to come. Who she is stays for the last floor to tell (Arnaud, 2026-12-28: "okok do that").
// bandstand.webp holds photographs of the real hall and the real musicians, 24 for each, spread over 8 beats. How they are made: README.md, "The band".
const HALL = {at: 2434, w: 1210, h: 820}, SHOTS = 24, BEATS = 8, WIDE = 2048; // where the empty hall lies in the picture. All places below are counted from its corner
// n: the musician. [n, x, y, width, height, x and y of their wick], in the order in which their photographs lie in the picture. row: 2 = at the back
const SEATS = [[8, 301, 365, 123, 183, 260, 531], [12, 524, 605, 97, 166, 583, 787], [2, 616, 495, 111, 165, 757, 666], [10, 403, 514, 102, 150, 394, 665], [4, 653, 639, 137, 138, 812, 783], [1, 398, 642, 104, 134, 355, 783], [9, 743, 415, 110, 133, 903, 531], [3, 254, 528, 112, 132, 203, 642], [5, 200, 645, 128, 131, 152, 774], [7, 828, 529, 95, 130, 965, 642], [6, 815, 649, 168, 127, 1014, 774], [11, 490, 435, 115, 120, 472, 560]]
  .map(([n, x, y, w, h, fx, fy]) => ({n, x, y, w, h, fx, fy, row: y + h > 740 ? 0 : y + h > 620 ? 1 : 2, shots: [], lit: 0}));
{ let x = 0, y = 0, tall = 0; for (const s of SEATS) for (let i = 0; i < SHOTS; i++) { if (x + s.w > WIDE) { x = 0; y += tall; tall = 0; } s.shots.push([x, y]); tall = Math.max(tall, s.h); x += s.w; } } // side by side, line after line
const VOICE = 12, BACK_FIRST = [...SEATS].sort((a, b) => b.row - a.row), clamp01 = v => Math.min(1, Math.max(0, v));

/** what is said below the hall. free: the levels whose musicians are free */
function progress(free) {
  const next = window.band?.next(), where = next && (next === 1 ? 'the ' : '') + floorName(next).toLowerCase();
  return !next ? 'The whole band is free.' : !free.length ? `The band is locked up. The first musician is on ${where}.` : free.length === 11 ? 'The band plays again. Only the microphone is empty.' : `${free.length} musician${free.length > 1 ? 's play' : ' plays'} again. The next one is on ${where}.`;
}

export function createBandstand(box) {
  const canvas = box.querySelector('canvas'), words = box.querySelector('figcaption'), g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let picture = null, coming = null, dark = null, free = [], on = false, last = 0, beat = 0, known = null; // dark: the empty hall; the shapes are in the seats (s.shape). known: who was free when it was last seen
  const fetchPicture = () => coming ||= (async () => { const i = new Image(); i.src = 'bandstand/bandstand.webp'; await i.decode(); picture = i; shapes(); })().catch(e => { coming = null; console.warn('The band can not be seen', e); });
  function shapes() {
    const make = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h}); dark = make(HALL.w, HALL.h); const d = dark.getContext('2d'); d.drawImage(picture, 0, HALL.at, HALL.w, HALL.h, 0, 0, HALL.w, HALL.h);
    for (const s of BACK_FIRST) { const c = make(s.w, s.h), q = c.getContext('2d'); q.drawImage(picture, ...s.shots[0], s.w, s.h, 0, 0, s.w, s.h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1d1424'; q.fillRect(0, 0, s.w, s.h); s.shape = c; }
  }
  function flame(s, k, t) {
    const w = still ? 0 : Math.sin(t * 9 + s.n * 2) * 0.5 + Math.sin(t * 23 + s.n) * 0.3, x = s.fx, y = s.fy - 7; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * (0.9 + w * 0.1);
    const r = 62, glow = g.createRadialGradient(x, y - 8, 0, x, y - 8, r); glow.addColorStop(0, '#ffc45caa'); glow.addColorStop(0.35, '#ff9a3a3d'); glow.addColorStop(1, '#ff8a2a00'); g.fillStyle = glow; g.fillRect(x - r, y - 8 - r, r * 2, r * 2); g.restore();
    g.save(); g.globalAlpha = k; g.translate(x, y); g.scale(1, 1 + w * 0.12); g.beginPath(); g.moveTo(w * 1.5, -25); g.bezierCurveTo(4, -15, 7.5, -10, 7, -5); g.bezierCurveTo(6.5, 1, -6.5, 1, -7, -5); g.bezierCurveTo(-7.5, -10, -4, -15, w * 1.5, -25); g.fillStyle = '#ffe58c'; g.fill(); g.restore();
  }
  function draw(now) {
    if (!on) return; requestAnimationFrame(draw); if (!picture || now - last < 45) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; // 20 pictures a second
    const wide = box.clientWidth, tall = wide * HALL.h / HALL.w, k = Math.min(devicePixelRatio || 1, 2), w = Math.round(wide * k), h = Math.round(tall * k); if (!w) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const heard = window.menuBeat?.(); beat = still ? 0 : heard ?? beat + dt * 1.5; const at = beat / BEATS % 1 * SHOTS, a = Math.floor(at) % SHOTS, b = (a + 1) % SHOTS, part = at - Math.floor(at);
    let light = 0; for (const s of SEATS) { s.lit = clamp01(s.lit + (free.includes(s.n) ? dt / 1.2 : -1)); light += s.lit / SEATS.length; }
    g.setTransform(w / HALL.w, 0, 0, h / HALL.h, 0, 0); g.clearRect(0, 0, HALL.w, HALL.h); g.imageSmoothingQuality = 'high'; g.drawImage(dark, 0, 0); for (const s of BACK_FIRST) if (s.lit < 1 && s.n !== VOICE) { g.globalAlpha = 0.72 * (1 - s.lit); g.drawImage(s.shape, s.x, s.y); } g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(10,20,58,${0.5 * (1 - light)})`; g.fillRect(0, 0, HALL.w, HALL.h); g.globalCompositeOperation = 'source-over'; // the more of them play, the brighter the hall
    for (const s of BACK_FIRST) { if (!s.lit) continue;
      const foot = s.y + s.h - 5, shade = g.createRadialGradient(0, 0, 0, 0, 0, 1); shade.addColorStop(0, '#1a0d1c80'); shade.addColorStop(1, '#1a0d1c00'); g.save(); g.globalAlpha = s.lit; g.translate(s.x + s.w / 2, foot); g.scale(s.w * 0.56, 11); g.fillStyle = shade; g.fillRect(-1, -1, 2, 2); g.restore();
      for (const [i, much] of [[a, 1], [b, part]]) { g.globalAlpha = s.lit * much; g.drawImage(picture, ...s.shots[i], s.w, s.h, s.x, s.y, s.w, s.h); } g.globalAlpha = 1; flame(s, s.lit, now / 1000); }
  }
  return {
    show(yes) {
      if (yes) { free = window.band?.joined() || []; words.textContent = progress(free); known ||= free; for (const s of SEATS) s.lit = known.includes(s.n) && free.includes(s.n) ? 1 : 0; known = free; } // whoever became free since the last time lights up now
      if (yes === on) return; on = yes; box.hidden = !yes; if (yes) { fetchPicture(); last = performance.now(); requestAnimationFrame(draw); }
    },
  };
}
