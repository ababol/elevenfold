// Cloth banners that say who you hire at each place: one tool painted on worn linen, on a tall wooden pole.
//   const b = banner('archer');  b.position.set(x, 0, z);  scene.add(b);  every frame: swayBanners(time, hour)
import * as T from 'three';
import {FINE, PHONE, shared, style, rgb, letGo, spare} from './mat.js';
const INK = '#1f3d45', LINEN = '#eadfc3'; export const DYE = {farmer: '#4b83a6', builder: '#c4702e', archer: '#6d5594', knight: '#a63f3c', siege: '#4a5a78', catapult: '#4a5a78', mender: '#3f7f6c', wall: '#b9822e'};
const WIDE = 1.05, HIGH = 1.8, TOP = 4.65, PX = 512, PY = Math.round(PX * HIGH / WIDE);

/* ---------- the four emblems, in a box 300 wide and 520 high ---------- */
const line = (g, d, w) => { g.lineWidth = w; g.stroke(new Path2D(d)); }, fill = (g, d) => g.fill(new Path2D(d), 'evenodd');
export const EMBLEM = {
  archer(g) { // a longbow, string to the left, with an arrow on it
    fill(g, 'M66 16C120 30 168 74 192 138C204 172 210 214 210 260C210 306 204 348 192 382C168 446 120 490 66 504C58 506 52 496 60 490C106 460 140 420 158 372C170 338 176 300 176 260C176 220 170 182 158 148C140 100 106 60 60 30C52 24 58 14 66 16Z');
    line(g, 'M66 26L66 494', 9); line(g, 'M30 260L250 260', 16); fill(g, 'M298 260L236 228L250 260L236 292Z'); fill(g, 'M4 226L40 226L66 260L40 294L4 294L30 260Z');
  },
  builder(g) { // a heavy hammer, standing on its handle
    fill(g, 'M128 130L172 130L180 500C180 512 170 518 150 518C130 518 120 512 120 500Z');
    fill(g, 'M34 34L104 34L112 48L188 48L196 34C238 34 272 52 292 86C294 92 290 98 284 96C254 88 226 98 206 126L194 150L112 150L104 158L34 158C22 158 14 150 14 138L14 54C14 42 22 34 34 34Z');
  },
  farmer(g) { // a scythe with its two grips
    line(g, 'M226 60C222 170 206 270 170 350C152 392 146 440 146 506', 27); line(g, 'M212 232L262 246', 22); line(g, 'M168 352L104 330', 22);
    fill(g, 'M262 22C262 14 254 8 244 8C130 4 34 66 0 186C-2 196 10 200 16 192C70 124 146 96 246 98C256 98 262 92 262 84Z');
  },
  siege(g) { // a big crossbow seen from above, bolt pointing up
    fill(g, 'M150 0L186 74L160 62L160 500C160 512 140 512 140 500L140 62L114 74Z'); fill(g, 'M132 250L168 250L176 470L124 470Z');
    fill(g, 'M8 236C40 150 92 108 150 104C208 108 260 150 292 236C296 246 284 252 278 244C244 184 204 152 150 150C96 152 56 184 22 244C16 252 4 246 8 236Z'); line(g, 'M16 240L150 330L284 240', 9);
  },
  catapult(g) { // The Tall Swing, loaded: long arm drawn down with the stone in its sling, the planter high at the short end
    line(g, 'M166 170L92 484', 28); line(g, 'M166 170L240 484', 28); line(g, 'M116 380L216 380', 18); fill(g, 'M50 474L282 474C292 474 292 510 282 510L50 510C40 510 40 474 50 474Z');
    line(g, 'M14 306L262 78', 25); g.beginPath(); g.arc(166, 166, 27, 0, 7); g.fill(); line(g, 'M262 78L258 150', 12); fill(g, 'M204 138L312 138L300 246C298 256 218 256 216 246Z');
    line(g, 'M14 306L-10 400', 8); line(g, 'M14 306L42 400', 8); g.beginPath(); g.arc(16, 412, 41, 0, 7); g.fill();
  },
  mender(g) { // a heart with a sprig in the colour of the cloth
    fill(g, 'M150 452C62 376 4 300 4 208C4 132 54 86 100 86C126 86 142 100 150 118C158 100 174 86 200 86C246 86 296 132 296 208C296 300 238 376 150 452ZM142 390L158 390L158 318C204 316 226 286 228 242C190 242 164 260 158 292L158 252C190 244 204 214 196 178C168 188 146 210 144 246L142 306C134 272 108 254 72 254C76 298 102 326 142 330Z');
  },
  wall(g) { // a town wall with its gate: here you can build the next one
    fill(g, 'M4 150L4 66L62 66L62 110L120 110L120 66L180 66L180 110L238 110L238 66L296 66L296 150L280 176L280 452L20 452L20 176ZM104 452L196 452L196 330C196 270 104 270 104 330Z');
  },
  knight(g) { // a shield with a sword left in the colour of the cloth
    fill(g, 'M150 44C190 72 240 84 292 84C300 250 262 398 150 476C38 398 0 250 8 84C60 84 110 72 150 44ZM150 118L132 146L136 300L92 300L92 330L138 330L138 384L162 384L162 330L208 330L208 300L164 300L168 146Z');
  },
};
const noise = (() => { const r = []; let s = 7; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; r.push(s / 2147483647); } let i = 0; return () => r[i++ & 4095]; })();

export function cloth(job, dyed = false) { // the painted linen, as a canvas
  const c = document.createElement('canvas'); c.width = PX; c.height = PY; const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  // outline: straight sides, a worn foot, small loops at the top
  const edge = new Path2D(); edge.moveTo(8, 34); for (let i = 0; i < 5; i++) { const x = 8 + i * 116; edge.lineTo(x, 0); edge.lineTo(x + 32, 0); edge.lineTo(x + 32, 34); if (i < 4) edge.lineTo(x + 116, 34); }
  edge.lineTo(PX - 8, 34); for (let y = 90; y < PY - 40; y += 60) edge.lineTo(PX - 6 - noise() * 7, y); for (let i = 0; i <= 26; i++) edge.lineTo(PX - 8 - i * (PX - 16) / 26, PY - 6 - noise() * 20 - (i % 7 === 3 ? 16 : 0)); for (let y = PY - 60; y > 60; y -= 60) edge.lineTo(6 + noise() * 7, y); edge.closePath();
  g.fillStyle = dyed ? DYE[job] : LINEN; g.fill(edge); g.save(); g.clip(edge);
  for (let i = 0; i < 26; i++) { const x = noise() * PX, y = noise() * PY, r = 60 + noise() * 150, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, noise() > 0.5 ? 'rgba(120,88,48,.09)' : 'rgba(255,250,232,.10)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const foot = g.createLinearGradient(0, PY * 0.72, 0, PY); foot.addColorStop(0, 'rgba(96,70,40,0)'); foot.addColorStop(1, 'rgba(96,70,40,.30)'); g.fillStyle = foot; g.fillRect(0, 0, PX, PY);
  // the emblem, on its own sheet so that wear eats into the paint only
  const e = document.createElement('canvas'); e.width = PX; e.height = PY; const q = e.getContext('2d'); q.lineCap = 'round'; q.lineJoin = 'round'; q.fillStyle = q.strokeStyle = dyed ? '#f7edd2' : INK; q.translate(PX / 2, PY / 2 + 8); q.scale(1.22, 1.22); q.translate(-150, -262); EMBLEM[job](q); q.setTransform(1, 0, 0, 1, 0, 0);
  q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 240; i++) { q.fillStyle = `rgba(0,0,0,${0.12 + noise() * 0.3})`; q.fillRect(noise() * PX, noise() * PY, 3 + noise() * 14, 1.5 + noise() * 1.5); }
  g.globalAlpha = FINE ? 1 : 0.95; g.drawImage(e, 0, 0); spare(e); g.globalAlpha = 1;
  g.fillStyle = 'rgba(70,50,28,.07)'; for (let y = 0; y < PY; y += 4) g.fillRect(0, y, PX, 1.4); for (let x = 0; x < PX; x += 4) g.fillRect(x, 0, 1.4, PY); // weave
  g.strokeStyle = dyed ? 'rgba(255,240,210,.45)' : 'rgba(110,82,48,.5)'; g.lineWidth = FINE ? 6 : 3; g.setLineDash(FINE ? [16,8] : [12, 9]); g.strokeRect(24, 52, PX - 48, PY - 108); g.restore(); return c;
}
const wood = new T.MeshStandardMaterial({color: '#6b5038', roughness: 0.85}), brass = new T.MeshStandardMaterial({color: '#c99a4a', roughness: 0.4, metalness: 0.7}), all = [];
const rod = (r, l, m) => { const o = new T.Mesh(new T.CylinderGeometry(r * 0.88, r, l, 10), m); o.castShadow = o.receiveShadow = true; return o; };
const ribbon = new T.ShapeGeometry(new T.Shape([[-0.105, 0], [0.105, 0], [0.105, -0.58], [0, -0.45], [-0.105, -0.58]].map(q => new T.Vector2(...q))));
// The visible cloth and its shadow use the same positions. A roll rocks in
// place between the loops. Its depth is a sine and its slope shades the linen.
function hangLinen(s, seed) {
  s.uniforms.uTime = shared.uTime;
  s.uniforms.uWind = shared.uWind;
  s.uniforms.uLinenSeed = {value: seed};
  s.vertexShader = `uniform float uTime, uWind, uLinenSeed;
    varying float vRoll;\n` + s.vertexShader
    .replace('#include <uv_vertex>', `#include <uv_vertex>
      float drop = 1. - uv.y;
      float bend = position.x * 7. + uLinenSeed;
      float rhythm = .94 + .075 * sin(uLinenSeed);
      float breeze = uWind * smoothstep(0.,2.,uTime) * drop;
      float sway = breeze * sin(uTime * rhythm + uLinenSeed);
      float roll = uv.x * 26. + uv.y * 1.6 + sway * (2.12 + .22 * sin(bend));
      vRoll = cos(roll);`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      objectNormal.x -= .154 * (.5 + drop) * cos(bend);
      objectNormal.y += .012 * sin(bend);`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.z += .022 * (.5 + drop) * sin(bend) + .010 * sin(roll);
      transformed.z += .016 * drop * sway;
      transformed.x += .018 * drop * sway;
      // Tuck just the fixed row of loops behind the crossbar.
      if (drop == 0.) transformed.z = .004;`);
}

// The local night light can be fixed even while the clock moves.
const uLinenHour = {value: 0}, flags = style.flags ?? {};
function linenLight(s) {
  const {uFine, uPale, uNight, uCool, uBlood} = shared;
  Object.assign(s.uniforms, {uFine, uPale, uNight, uCool, uBlood, uLinenHour});
  // Alpha says how much of the ordinary lamp and sky response to replace.
  const fill = c => c ? `vec4(${rgb(c)},1.)` : 'vec4(0.)';
  const sky = flags.localNight
    ? `mix(${fill(flags.dusk)}, ${fill(flags.night)}, smoothstep(.45,1.,uNight))`
    : `mix(mix(${fill(flags.day)}, ${fill(flags.dusk)}, smoothstep(0.,1.,uLinenHour)),
           ${fill(flags.night)}, smoothstep(1.,2.,uLinenHour))`;
  s.fragmentShader = ('uniform float uFine, uPale, uNight, uCool, uBlood, uLinenHour;\n' + s.fragmentShader)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec4 fill = ${sky};
      fill = mix(fill, vec4(.125,.316,.428,1.), uCool);
      fill = mix(fill, ${fill(flags.red)}, uBlood);
      // Bring up the sky fill as the cached reflection fades out.
      fill.rgb *= 1. + 5. * (1. - uFine) * (1. - uFine);
      totalEmissiveRadiance = (1.-fill.a)*totalEmissiveRadiance +
        uFine * mix(diffuseColor.rgb * fill.rgb, totalEmissiveRadiance, uPale);`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      float probeWeight = 1. - smoothstep(0., .6, uFine) * (1. - uPale) * fill.a;
      iblIrradiance *= probeWeight;
      radiance *= probeWeight;`);
}

export function banner(job, dyed = false) {
  const g = new T.Group(), pole = rod(0.05, TOP + 0.24, wood), bar = rod(0.032, WIDE + 0.3, wood), tip = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), brass); pole.position.y = (TOP + 0.24) / 2; bar.rotation.z = Math.PI / 2; bar.position.set(WIDE / 2 + 0.02, TOP + 0.02, 0.06); tip.position.y = TOP + 0.28;
  const map = letGo(new T.CanvasTexture(cloth(job, dyed))); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  // More samples across the folds, the same triangle count.
  const seed = all.length * 1.7;
  const q = new T.PlaneGeometry(WIDE, HIGH, FINE ? 28 : 14, FINE ? 11 : 22); q.translate(WIDE / 2 + 0.09, TOP - HIGH / 2 + 0.04, 0.07); const m = new T.Mesh(q, new T.MeshStandardMaterial({map, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.95, emissive: '#ffd9a0', emissiveMap: map, emissiveIntensity: 0})); m.castShadow = m.receiveShadow = true;
  if (FINE) {
    m.customDepthMaterial = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking});
    m.customDepthMaterial.onBeforeCompile = s => hangLinen(s, seed);
    m.material.onBeforeCompile = s => {
      hangLinen(s, seed);
      linenLight(s);
      s.uniforms.linen=shared.uFinish;
      s.fragmentShader=s.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray;uniform sampler2DArray linen;varying float vRoll;`)
        .replace('#include <normal_fragment_maps>',`
        vec4 weave=texture(linen,vec3(vMapUv*vec2(.6,1.),8.));
        normal=normalize(normal+vec3(weave.rg-.5,0.));
        // Roll in the loose linen between its five suspension loops.
        float fold=vRoll;
        diffuseColor.rgb*=1.+.105*fold+1.18*(weave.b-.5);
        roughnessFactor=weave.a;`)
        .replace('#include <opaque_fragment>',`
        // Modulate the light that reaches the cloth, so cast shadows keep their depth.
        vec3 daylight=${rgb(flags.plain ?? [1.02,1.02,1.045])}*(1.+.018*fold);
        vec3 evening=mix(vec3(1.),vec3(1.11,1.08,1.02),fill.a)*(.97+.059*fold);
        outgoingLight*=mix(daylight,evening,uFine);
        // A street lamp can hit the cloth directly. Keep the weave in the highlights.
        vec3 direct = reflectedLight.directDiffuse;
        float lamp = smoothstep(.08,.38,direct.r-direct.b) * uFine * (1.-uPale);
        vec3 lampTint = mix(${rgb(flags.lampDay ?? [.805,.87,.55])}, ${rgb(flags.lampNight ?? [.805,.87,.55])}, smoothstep(.45,1.,uNight)*(1.-uBlood));
        outgoingLight *= mix(vec3(1.), lampTint*(1.+.136*fold),lamp);
        #include <opaque_fragment>`);
    };
  }
  g.add(pole, bar, tip, m); const b = {m, q, rest: FINE ? null : q.attributes.position.array.slice(), seed}; all.push(b); g.userData.banner = b; if (!FINE) move(b, 0);
  // One small flag in the colour of the job for everyone who is paid for and still has to come: paid(n, seconds). It swings in when you pay and stays at least 1.5 s; one alone is the biggest
  const cord = rod(0.014, WIDE, wood), low = TOP - HIGH - 0.2, dye = new T.MeshStandardMaterial({color: DYE[job], side: T.DoubleSide, roughness: 0.9, emissive: DYE[job], emissiveIntensity: 0.12}); cord.rotation.z = Math.PI / 2; cord.position.set(WIDE / 2 + 0.05, low, 0.07); g.add(cord);
  b.ribbons = [0, 1, 2, 3].map(i => { const r = new T.Mesh(ribbon, dye); r.position.set(0.24 + i * 0.25, low, 0.08); r.castShadow = true; g.add(r); return r; }); let shown = 0, came = -9; g.userData.paid = (n, t = 0) => {
    n = Math.min(4, n); if (t < came) came = -9; if (n > shown) came = t; if (n >= shown || t - came > 1.5) shown = n; // t starts again with a new game
    cord.visible = shown > 0; const size = [1, 1.75, 1.4, 1.15, 1][shown], gap = WIDE / Math.max(1, shown), age = Math.max(0, t - came), still = FINE && !shared.uWind.value, pop = !still && age < 0.9 ? 1 + 0.55 * Math.exp(-age * 5) * Math.cos(age * 14) : 1;
    b.ribbons.forEach((r, i) => { r.visible = i < shown; const last = i === shown - 1; r.position.x = 0.05 + gap * (i + 0.5); r.scale.setScalar(size * (last ? pop : 1)); r.rotation.y = still ? 0 : 0.18 * Math.sin(t * 1.6 + i * 1.3 + b.seed); r.rotation.z = !still && last && age < 1.6 ? 0.35 * Math.exp(-age * 2.4) * Math.sin(age * 11) : 0; });
  }; g.userData.paid(0); return g;
}
// Other levels keep their original cloth.
function move(b, t) {
  const p = b.q.attributes.position; for (let i = 0; i < p.count; i++) { const x = b.rest[i * 3], y = b.rest[i * 3 + 1], d = (TOP - y) / HIGH; p.setZ(i, b.rest[i * 3 + 2] + Math.sin(x * 7 + b.seed) * 0.022 * (0.5 + d) + d * d * 0.09 * Math.sin(t * 0.8 + b.seed + x * 0.6)); } p.needsUpdate = true; if (!PHONE || (b.turn = (b.turn || 0) + 1) % 3 === 1) b.q.computeVertexNormals();
}
let turn = 0; // Legacy phone path alternates between two groups of banners.
export function swayBanners(t, hour = 0) {
  const night = Math.max(0, Math.min(1, hour - 1));
  if (FINE) uLinenHour.value = hour;
  if (!FINE) turn++;
  for (const b of all) {
    if (!b.m.parent?.visible) continue;
    if (!FINE && (!PHONE || (turn + all.indexOf(b)) % 2 === 0)) move(b, t);
    b.ribbons.forEach((r, i) => { if (r.visible) r.rotation.x = 0.1 * Math.sin(t * 1.3 + b.seed + i * 0.8); });
    b.m.material.emissiveIntensity = flags.localNight ? .48 + .11 * night : .34 * night;
  }
}
