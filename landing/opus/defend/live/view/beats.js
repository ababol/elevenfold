// What play() and locked() are written with: J the joints of the figure, b the beats since they are free, H these.
const TAU = Math.PI * 2, part = (b, n, late) => { const q = (b - late) / n; return q - Math.floor(q); };
export const H = {
  /** soft swing, -1 to 1, once in n beats */
  wave: (b, n = 4, late = 0) => Math.sin((b - late) / n * TAU),
  /** a pluck, stroke or tap that lands on the beat, every n beats: rises before it, falls fast, 0 to 1, 0 = the moment of touching the string */
  pluck: (b, n = 1, late = 0) => { const q = part(b, n, late), k = Math.min(1, q * n / 0.55); return k < 0.22 ? k / 0.22 : q > 0.7 ? Math.sin((1 - q) / 0.3 * Math.PI) * 0.55 : Math.max(0, 1 - (k - 0.22) / 0.78) ** 2 * 0.8; },
  /** there and back with short turns (a bow, a bellows), -1 to 1, one whole way there and back in n beats */
  bow: (b, n = 4, late = 0) => { const q = part(b, n, late), t = q < 0.5 ? q * 2 : 2 - q * 2, s = t * t * (3 - 2 * t); return (s * 0.7 + t * 0.3) * 2 - 1; },
  /** 1 on the beat, falling off: a nod, a shake */
  hit: (b, n = 1, late = 0, fall = 5) => Math.exp(-part(b, n, late) * n * fall),
  /** a calm choice that changes every n beats and is always the same for the same beat: 0 to 1 */
  pick: (b, n = 4, seed = 0) => { const at = i => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); }, i = Math.floor(b / n), k = b / n - i, s = Math.min(1, k * n / 0.6), e = s * s * (3 - 2 * s); return at(i - 1) + (at(i) - at(i - 1)) * e; },
};
