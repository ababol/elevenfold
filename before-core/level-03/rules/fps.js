// Pictures per second, for the developer (Arnaud, 2026-12-25: "add fps count in dev mode so i can control if there is drop"). Pause, Developer, "Frame rate". It stays on until you press it again, also after a reload.
// Shown: now (the last half second), the lowest half second and the longest single picture of the last 10 s, how fine the picture is (the game makes it simpler when it is slow), and the last 120 pictures as bars: a high bar is a hitch.
const fps = {on: false, box: null, list: [], last: 0, shown: 0, finest: 0};
fps.show = on => {
  fps.on = on; try { localStorage.setItem('elevenfold-fps', on ? '1' : ''); } catch {}
  if (on && !fps.box) {
    const b = fps.box = document.createElement('div'); b.id = 'fps'; b.setAttribute('aria-hidden', 'true');
    b.style.cssText = 'position:fixed;left:12px;top:84px;z-index:40;pointer-events:none;padding:8px 10px;border-radius:8px;background:rgba(16,18,28,.72);color:#fff;font:700 12px/1.45 "Nunito Sans",system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:pre';
    b.innerHTML = '<b style="font-size:20px;line-height:1.1"></b><div></div><canvas width="240" height="60" style="display:block;width:120px;height:30px;margin-top:4px"></canvas>'; document.body.append(b);
  }
  if (fps.box) fps.box.hidden = !on, fps.box.style.display = on ? '' : 'none';
  if (on) { fps.list = []; fps.last = 0; requestAnimationFrame(fps.tick); }
};
fps.tick = t => {
  if (!fps.on) return; requestAnimationFrame(fps.tick); const d = fps.last && t - fps.last; fps.last = document.hidden ? 0 : t; if (d <= 0) return; // the first one, or you were away
  fps.list.push([t, d]); while (fps.list.length && t - fps.list[0][0] > 10000) fps.list.shift(); if (t - fps.shown < 250) return; fps.shown = t;
  const r = fps.read(); fps.draw(r);
};
fps.read = () => { // now, lowest: pictures a second over half a second. longest: ms
  const L = fps.list, over = from => { let ms = 0, i = from; while (i >= 0 && ms < 500) ms += L[i--][1]; return ms < 500 ? null : 1000 * (from - i) / ms; };
  const now = over(L.length - 1); let lowest = now, longest = 0; for (let i = L.length - 1; i >= 0; i--) { longest = Math.max(longest, L[i][1]); const v = over(i); if (v !== null && v < lowest) lowest = v; }
  return {now, lowest, longest, level: window.quality?.level};
};
fps.draw = r => {
  const [big, text, c] = fps.box.children, n = v => v === null ? '…' : Math.round(v), tint = v => v === null || v >= 50 ? '#8df0a8' : v >= 30 ? '#ffd766' : '#ff8a70';
  big.textContent = `${n(r.now)} fps`; big.style.color = tint(r.now); text.textContent = `lowest ${n(r.lowest)}, longest ${Math.round(r.longest)} ms\n(last 10 s)${r.level === undefined ? '' : `\npicture: ${['finest', 'fine', 'simple', 'simplest'][r.level]}`}`;
  const g = c.getContext('2d'); g.clearRect(0, 0, 240, 60); fps.list.slice(-120).forEach(([, d], i) => { const h = Math.min(60, d * 0.9); g.fillStyle = tint(1000 / d); g.fillRect(i * 2, 60 - h, 1.5, h); });
};
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { fps.last = 0; }); // time in another tab is no drop
if (typeof HELPS !== 'undefined') HELPS.unshift({id: 'fps', name: 'Frame rate', act: () => fps.show(!fps.on)});
if (typeof document !== 'undefined' && document.body) { let was = ''; try { was = localStorage.getItem('elevenfold-fps'); } catch {} if (was) fps.show(true); }
