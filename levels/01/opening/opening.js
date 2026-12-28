// The opening shot (Arnaud, 26 December 2026): from the castle back to its sleeping guardian, along the road to Sella, 10.5 seconds with three spoken lines. Each time the player starts a new game from the title screen (Arnaud, 26 December 2026: "i would like to play the intro again when you manually start a new game"), not on Continue and not on another try after dying; any key, click or button skips it.
// It goes on in the real level, which keeps running, but the day doesn't. The camera ends exactly where the game's own camera is, on any screen.
//   const intro = createOpening({camera, W, focus, still, loaded});   move(dt, white) after the game's camera has been set, look() right before the picture is drawn, draw(pen) on the flat canvas
import {camera as shot, time as TIME} from './shot.js';
import {draw as words} from './words.js';
import {X, clamp01, smooth} from '../view/kit.js';
import {PHONE} from '../view/mat.js';
const OFF = 'elevenfold-no-opening', WAIT = 8, OUT = 0.25, IN = 0.5; // WAIT: seconds it waits for the far models to load; OUT, IN: the short dark moment when it is skipped; OFF: tests set this in localStorage, or the shot takes their first key
export function createOpening({camera, W, focus, still, loaded}) {
  let on = false, t = 0, wait = 0, ready = false, veil = 0, leaving = false, castle = null, day = null, view = null, said = false; loaded.finally(() => { ready = true; });
  const off = () => { try { return !!localStorage.getItem(OFF); } catch { return false; } };
  const it = {
    calm: 0, // since when the castle floats: it stands still during the shot, and then starts softly from there
    voice: null, // {play(from), stop()}, given by main.js
    get on() { return on; }, get time() { return t; },
    wanted: () => !still && !off(),
    start() { on = true; t = wait = veil = 0; leaving = said = false; castle = view = null; day = {part: clock.part, t: clock.t, time: stats.time}; it.calm = performance.now(); document.documentElement.dataset.film = '1'; },
    stop() { if (!on) return; on = false; it.voice?.stop(); it.calm = performance.now(); delete document.documentElement.dataset.film; },
    skip() { if (on && !leaving && t + wait > 0.4) { leaving = true; it.voice?.stop(); } },
    // The game's camera has just been set for Sella. For the land, light and lines it now stands beside the place we fly over.
    move(dt, white) {
      if (!on) { if (!leaving) veil = Math.max(0, veil - dt / IN); return; } if (state !== 'play') return it.stop();
      dt = Math.min(dt, 0.1); clock.part = day.part; clock.t = day.t; stats.time = day.time; it.calm = performance.now();
      if (leaving) { veil = Math.min(1, veil + dt / OUT); if (veil === 1) { leaving = false; return it.stop(); } } else if (veil) veil = Math.max(0, veil - dt / IN);
      if (!ready && !t) { wait += dt; if (wait > WAIT) leaving = true; } // the guardian isn't here yet; if it doesn't come, the game begins without the shot
      else if (white < 0.6 && !leaving) { if (!t && wait) veil = 1; t += dt; if (!said && t > 0.12) { said = true; it.voice?.play(t); } }
      if (t >= TIME) return it.stop(); const c = W.castle, end = {from: camera.position.clone(), at: focus.clone(), fov: camera.fov}; castle ||= {at: c.position.clone(), turn: c.rotation.y, haze: c.userData.hazeAmount.value}; const own = {at: c.position.clone(), turn: c.rotation.y};
      const P = {sella: [end.at.x - 5, 1.1, 0], boss: [X(boss.x), 6.5, 0], castle: {at: castle.at.toArray(), low: castle.at.y - 53, top: castle.at.y + 87, haze: castle.haze}}, a = shot(t, P), z = shot(TIME, P), k = smooth(4.6, 9.7, t), lens = Math.min(Math.max(1, 1.6 / camera.aspect), 1.7), wide = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * lens) * 180 / Math.PI;
      const to = (p, last, own) => p.map((v, i) => v + (own.getComponent(i) - last[i]) * k); view = {from: to(a.from, z.from, end.from), at: to(a.at, z.at, end.at), fov: wide(a.fov) + (end.fov - wide(z.fov)) * k, haze: a.haze, castle: castle.at.clone().lerp(own.at, k), turn: castle.turn + (own.turn - castle.turn) * k};
      camera.position.x += a.base - focus.x; focus.x = a.base; camera.updateMatrixWorld();
    },
    look() {
      if (!on || !view) return; const c = W.castle; camera.fov = view.fov; camera.position.set(...view.from); camera.lookAt(...view.at); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      c.visible = true; c.position.copy(view.castle); c.rotation.y = view.turn; c.userData.hazeAmount.value = view.haze; c.userData.relod(PHONE && t > 2 ? 1 : 0); W.graze(focus.x, 99, 99);
    },
    draw({g}) {
      const w = g.canvas.width, h = g.canvas.height, dark = Math.max(veil, on && !t && wait ? clamp01(wait * 2) : 0); if (!on && !dark) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      if (on && t) { g.globalAlpha = 1 - veil; words(g, w, h, t); g.globalAlpha = 1; } if (dark) { g.fillStyle = `rgba(12,24,34,${dark})`; g.fillRect(0, 0, w, h); }
      if (on && !t && wait && !leaving) { g.globalAlpha = dark; g.fillStyle = '#fff6dc'; g.textAlign = 'center'; g.font = `600 ${Math.min(h * 0.05, w * 0.045)}px Cinzel, Georgia, serif`; g.fillText('Growing the garden', w / 2, h * 0.52); } g.restore();
    },
  };
  return it;
}
