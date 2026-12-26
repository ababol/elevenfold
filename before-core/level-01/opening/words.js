// The words of the opening, in the letters of the game's own "Day" title: Cinzel, ivory, thin gold lines with a small diamond.
// draw(g, w, h, t) paints them on any 2D canvas of w x h at the time t of the opening. The times fit the spoken lines in voice.mp3.
export const lines = [
  {from: 0.2, to: 2.8, said: 1.95, say: 'Reach the castle in the sky'},
  {from: 2.9, to: 5.4, said: 2.1, say: 'Its guardian sleeps in the snow'},
  {from: 5.55, to: 9.9, said: 3.1, say: 'Build your way there, wall by wall'},
];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v); return v * v * (3 - 2 * v); };
export function draw(g, w, h, t) {
  const small = Math.min(1, w / h / 1.45), z = h * 0.056 * small, y = h * 0.865;
  // a little shade below, so that ivory letters stand out on snow
  const shade = soft(t / 0.6) * soft((10.1 - t) / 0.8); if (shade > 0) { const l = g.createLinearGradient(0, h * 0.62, 0, h); l.addColorStop(0, 'rgba(12,24,34,0)'); l.addColorStop(1, `rgba(12,24,34,${0.62 * shade})`); g.fillStyle = l; g.fillRect(0, h * 0.62, w, h * 0.38); }
  const s = lines.find(o => t >= o.from && t < o.to); if (!s) return;
  const at = t - s.from, out = soft((s.to - t) / 0.45);
  g.save(); g.font = `600 ${z}px Cinzel, Georgia, serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; if ('letterSpacing' in g) g.letterSpacing = `${(z * 0.035).toFixed(2)}px`;
  const wide = g.measureText(s.say).width, left = (w - wide) / 2, n = s.say.length;
  for (let i = 0; i < n; i++) { // every letter fades in when the voice gets there
    const a = soft((at - s.said * 0.86 * i / n) / 0.5) * out; if (a <= 0 || s.say[i] === ' ') continue;
    const x = left + g.measureText(s.say.slice(0, i + 1)).width - g.measureText(s.say[i]).width, up = (1 - soft((at - s.said * 0.86 * i / n) / 0.5)) * z * 0.12;
    g.globalAlpha = a; g.lineWidth = z * 0.13; g.strokeStyle = 'rgba(12,24,34,.5)'; g.strokeText(s.say[i], x, y + up); g.fillStyle = '#fff6dc'; g.fillText(s.say[i], x, y + up);
  }
  const far = z * 2.3 * soft(at / 1.5), gap = wide / 2 + z * 0.75, m = y - z * 0.33; g.globalAlpha = soft(at / 0.6) * out;
  for (const d of [-1, 1]) {
    const x = w / 2 + d * gap; g.beginPath(); g.moveTo(x, m); g.lineTo(x + d * far, m); g.strokeStyle = 'rgba(12,24,34,.45)'; g.lineWidth = z * 0.09; g.stroke(); g.strokeStyle = '#f3d58a'; g.lineWidth = z * 0.04; g.stroke();
    g.save(); g.translate(x, m); g.rotate(Math.PI / 4); g.fillStyle = '#f3d58a'; g.fillRect(-z * 0.075, -z * 0.075, z * 0.15, z * 0.15); g.restore();
  }
  g.restore();
}
