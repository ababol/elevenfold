// After the win Sella sings along: her lips say the sung words, with the sound on. Words, times and mouth shapes are the title screen's (sung.js, from core/title/song.js; the drawing is mouthOf() in core/title/alive.js).
import * as T from 'three';
import {lips} from './sung.js';
const FROM = 112, LOOP = 64; // the page's bed-menu-song.mp3 is beats 112 to 176 of the menu song: compared second by second, the same recording from 74.67 s on
/** face: her material of that name. Answers sing(beat): call it after her own update, which blinks. beat null = nobody hears the song */
export function singer(root) {
  let face = null; root.traverse(o => { if (o.isMesh && o.material.name === 'face') face = o.material; }); const open = face?.map; if (!open?.image) return () => {};
  const page = Object.assign(document.createElement('canvas'), {width: 768, height: 768}), pen = page.getContext('2d', {willReadFrequently: false}), sheet = new T.CanvasTexture(page), m = [0, 0]; let drawn = '', skin = null;
  Object.assign(sheet, {colorSpace: T.SRGBColorSpace, flipY: false, anisotropy: 8, wrapS: open.wrapS, wrapT: open.wrapT});
  const shape = (colour, ...at) => { pen.fillStyle = colour; pen.beginPath(); for (let i = 0; i < at.length; i += 2) pen.lineTo(at[i], at[i + 1]); pen.fill(); };
  function draw(gap, wide) {
    pen.drawImage(open.image, 0, 0, 768, 768); skin ||= (d => `rgb(${d[0]},${d[1]},${d[2]})`)(pen.getImageData(384, 700, 1, 1).data);
    const h = 9 + gap * 50, w = wide < 0 ? 58 + wide * 27 : 58 + wide * 14, n = w * .62, low = w * .7; pen.fillStyle = skin; pen.fillRect(300, 622, 168, 54); pen.save(); pen.translate(384, 634 - gap * 7);
    shape('#964232', -w - 5, 1, -n, -7, n, -7, w + 5, 1, low + 5, h + 3, -low - 5, h + 3); shape('#e0906e', -low, h, low, h, low * .62, h + 11, -low * .62, h + 11); shape('#4a1c22', -w, 2, -n, -1, n, -1, w, 2, low, h - 1, -low, h - 1);
    if (h > 30) shape('#c4605a', -low * .6, h - 1, -low * .42, h - 10, low * .42, h - 10, low * .6, h - 1); if (wide > -.5) { const t = Math.min(9, h * .32); shape('#f1e6d8', -w + 5, 1, -n, -1, n, -1, w - 5, 1, w - 9, t, -w + 9, t); } pen.restore(); sheet.needsUpdate = true;
  }
  const sing = beat => {
    lips(beat == null ? null : FROM + (beat % LOOP + LOOP) % LOOP, m); const gap = Math.round(Math.min(1, m[0] * 1.2) * 16), wide = Math.round(m[1] * 5); sing.gap = gap / 16; if (!gap) return; // her own picture is on already
    const key = gap + ' ' + wide; if (key !== drawn) { drawn = key; draw(gap / 16, wide / 5); } face.map = sheet;
  };
  sing.stop = () => { if (face.map === sheet) face.map = open; }; return sing;
}
