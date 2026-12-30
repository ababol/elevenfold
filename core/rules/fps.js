// Pictures per second (Arnaud, 2026-12-25: "add fps count in dev mode so i can control if there is drop"; 2026-12-26: "enable it per default on top screen while i am playing so i can debug").
// On by default for now, only during play; Pause, Developer, "Frame rate" switches it off and on, also for the next visit. To have it off by default again: BY_DEFAULT = false.
// One small line in the middle of the top: now (the last half second), the lowest half second of the last 10 s, how fine the picture is (the game makes it simpler when it is slow), and the last 60 pictures as bars: a high bar is a hitch. On a phone it stands left of the pause sign, in two short lines so that it leaves the coins free.
const BY_DEFAULT = true, fps = {on: false, box: null, list: [], last: 0, shown: 0, finest: 0};
fps.show = on => {
  fps.on = on; try { localStorage.setItem('elevenfold-fps', on ? '1' : '0'); } catch {}
  if (on && !fps.box) {
    const b = fps.box = document.createElement('div'); b.id = 'fps'; b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<style>#fps{position:absolute;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);z-index:4;pointer-events:none;display:flex;align-items:center;gap:8px;height:26px;padding:0 9px;border-radius:7px;background:rgba(16,18,28,.62);color:#fff;font:600 12px/1 "Nunito Sans",system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}html[data-controls=touch] #fps{left:auto;right:calc(50% + 28px);transform:none;display:grid;grid-template-columns:auto auto;gap:3px 8px;height:auto;padding:5px 8px}html[data-controls=touch] #fps span{grid-row:2;grid-column:1/3;font-size:10px}#fps[hidden]{display:none}#fps b{font-size:15px;min-width:46px}#fps canvas{display:block;width:60px;height:18px}html[data-controls=touch] #fps[hidden]{display:none}</style><b></b><span></span><canvas width="120" height="36"></canvas>'; document.body.append(b);
  }
  if (fps.box) fps.box.hidden = true;
  if (on) { fps.list = []; fps.last = 0; requestAnimationFrame(fps.tick); }
};
fps.tick = t => {
  if (!fps.on) return; requestAnimationFrame(fps.tick); if (window.cap && window.painted === fps.seen) return; fps.seen = window.painted; /* only pictures the game drew */ const d = fps.last && t - fps.last; fps.last = document.hidden ? 0 : t; if (d <= 0) return; // the first one, or you were away
  fps.list.push([t, d]); while (fps.list.length && t - fps.list[0][0] > 10000) fps.list.shift(); if (t - fps.shown < 250) return; fps.shown = t;
  fps.box.hidden = typeof state === 'undefined' || state !== 'play' || !!window.menu?.mode; if (!fps.box.hidden) fps.draw(fps.read());
};
fps.read = () => { // now, lowest: pictures a second over half a second. longest: ms
  const L = fps.list, over = from => { let ms = 0, i = from; while (i >= 0 && ms < 500) ms += L[i--][1]; return ms < 500 ? null : 1000 * (from - i) / ms; };
  const now = over(L.length - 1); let lowest = now, longest = 0; for (let i = L.length - 1; i >= 0; i--) { longest = Math.max(longest, L[i][1]); const v = over(i); if (v !== null && v < lowest) lowest = v; }
  return {now, lowest, longest, level: window.quality?.level, steady: window.quality?.steady};
};
fps.draw = r => {
  const [, big, text, c] = fps.box.children, n = v => v === null ? '…' : Math.round(v), tint = v => v === null || v >= 50 ? '#8df0a8' : v >= 28 ? '#ffd766' : '#ff8a70'; // Arnaud, 26 December 2026: "target 60fps mini 30"
  big.textContent = `${n(r.now)} fps`; big.style.color = tint(r.now); text.textContent = `${window.GPU ? 'WebGPU' : 'WebGL'}, low ${n(r.lowest)}${window.cap && window.work ? `, work ${Math.round(window.work)} ms` : ''}${r.level === undefined ? '' : `, ${r.steady ? 'steady 30' : ['finest', 'fine', 'simple', 'simplest'][r.level]}`}`;
  const g = c.getContext('2d'); g.clearRect(0, 0, 120, 36); fps.list.slice(-60).forEach(([, d], i) => { const h = Math.min(36, d * 0.54); g.fillStyle = tint(1000 / d); g.fillRect(i * 2, 36 - h, 1.5, h); });
};
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { fps.last = 0; }); // time in another tab is no drop
// The other drawing engine, to compare: the page starts again with it, and remembers it for the next visit (core/view/view.js reads it)
const otherEngine = () => { try { localStorage.setItem('elevenfold-engine', window.GPU ? 'webgl' : 'webgpu'); } catch {} location.reload(); };
if (typeof HELPS !== 'undefined') HELPS.unshift({id: 'fps', name: 'Frame rate', act: () => fps.show(!fps.on)}, {id: 'engine', get name() { return `Draw with ${window.GPU ? 'WebGL' : 'WebGPU'}`; }, act: otherEngine});
if (typeof document !== 'undefined' && document.body) { let was = null; try { was = localStorage.getItem('elevenfold-fps'); } catch {} if (was ? was === '1' : BY_DEFAULT) fps.show(true); }
