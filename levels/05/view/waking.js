// The pot rocks around the place the lighthouse touches. Its arms stay on the bed.
import * as T from 'three';
import {X, Y, lerp, smooth} from './kit.js';
import {wakeOf} from './wake.js';
const {sin, cos, PI} = Math;
const pivot = new T.Vector3(), seam = new T.Vector3();

const pulse = (t, a, peak, end) => smooth(a, peak, t) * (1 - smooth(peak, end, t));

export function prepareWake(root, head) {
  // Warm this with the head itself. Sweep its existing gold in bind space,
  // so the wave follows the net through the squash without streaming colours.
  const ring = {value: -1}, mat = head.mesh.material, flat = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'kraken-net';
  mat.onBeforeCompile = shader => {
    flat(shader);
    shader.uniforms.uRing = ring;
    shader.vertexShader = 'uniform float uRing;\n' + shader.vertexShader.replace('#include <color_vertex>', `
      #include <color_vertex>
      if (uRing > 0. && color.g > color.b && color.r > color.g) {
        float d = distance(position, vec3(0.,2.58,2.93));
        vColor.rgb += vec3(6.,3.2,.46) * (1. - smoothstep(.16,.84,abs(d-uRing)));
      }`);
  };
  // A transparent shell with a hard crescent of reflected sky, all in one draw.
  const g = new T.RingGeometry(0, 1, 32, 8), p = g.attributes.position;
  const rgba = new T.BufferAttribute(new Float32Array(p.count * 4), 4);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y);
    const glint = Math.hypot(x + .42, y - .48) < .22 || Math.hypot(x + .08, y - .71) < .1;
    const edge = r > .84;
    rgba.setXYZW(i, glint ? 2 : edge ? .42 : .025, glint ? 2 : edge ? 1 : .45, glint ? 2 : 1,
      glint ? 1 : edge ? .93 : .31);
  }
  g.setAttribute('color', rgba);
  const bubble = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors:true, transparent:true, depthWrite:false}));
  root.add(bubble);
  return {bubble, ring, active:false, last:{mode:'roam', lit:0}, at:{x:0, y:0, z:0},
    rest:0, up:0, push:0, pat:0, touch:0, twitch:0, glint:0, sweep:0};
}

export function doze(k, b, now, dx, dy, size) {
  const w = k.wake, h = k.head, J = h.J;
  w.rest = 0;
  w.bubble.visible = false;
  w.ring.value = -1;
  w.glint = 0;
  if (J.pupil) J.pupil.scale.setScalar(1);
  if (!w.active) return;
  const lit = b.mode === 'roam' ? b.lit || 0 : 1;
  const drain = Math.max(0, (b.beamEnd || 0) - lit) * 4;
  w.last.lit = b.beamEnd;
  const {asleep, knocks, since, jolt, up} = wakeOf(drain ? w.last : b);
  w.rest = 1 - smooth(1.38, 2.64, up);
  w.push = smooth(.21, .53, up);
  w.up = up;
  const wave = now * PI / 2, air = .5 + .5 * sin(wave);
  const at = LEVEL.wakeAt(w.at);
  seam.set(X(at.x), Y(at.y), at.z);

  // Persistent changes track the remaining charge. Don't play impacts
  // backwards when a wall breaks and the beam drains away.
  const K = EYE.knocks;
  const first = smooth(K[0], K[0] + .04, lit), second = smooth(K[1], K[1] + .05, lit), third = smooth(K[2], K[2] + .06, lit);
  const t = asleep ? since + drain : 99;
  const shock = jolt * Math.exp(-5.5 * drain);
  const kick = knocks * pulse(t, .035, .14, .6) + 2.7 * pulse(up, 0, .11, .33);
  w.pat = knocks === 2 ? pulse(t, .12, .51, 1.07) : 0;
  w.touch = knocks === 2 ? pulse(t, .38, .56, .78) : 0;
  w.twitch = knocks * pulse(t, .12, .26, .72);
  if (knocks === 3 && t < .63) {
    w.ring.value = t * 10;
    w.glint = pulse(t, .09, .25, .63);
    w.sweep = smooth(.09, .63, t);
  }
  const peek = knocks === 3 ? pulse(t, .07, .23, .79) : 0;
  const stir = .06 * first + .19 * second + .55 * third;
  h.root.scale.set(1.59 - .08 * air + .051 * kick - .1 * stir,
    1.13 + .15 * air - .085 * kick + .21 * stir, 1.49);
  k.yaw = -.38 + .043 * kick - .08 * stir;
  h.root.rotation.set(0, k.yaw, .3 - .065 * air - .22 * stir - .092 * kick + .13 * w.touch, 'ZXY');
  pivot.fromArray(k.eye);
  pivot.z += 1.39;
  h.root.position.copy(seam).sub(pivot.multiply(h.root.scale).applyQuaternion(h.root.quaternion));
  // Both brass rims start at 1.02 rad from the equator.
  k.lid = Math.min(1, (.994 - .042 * air + .26 * shock + .09 * w.touch - .115 * third - .18 * peek) / 1.04);
  if (J.lidTop) {
    J.lidTop.rotation.x = k.lid * 1.04;
    J.lidBottom.rotation.x = -k.lid * 1.04;
    J.browR.rotation.z = -(J.browL.rotation.z = -.59 + .09 * air + .38 * stir - .39 * shock + .38 * peek);
    J.finsR.rotation.y = -(J.finsL.rotation.y = 1.18 - .14 * air - .43 * stir - .28 * w.twitch);
  }
  if (J.pupil) J.pupil.rotation.set(0, lerp(1.55, -.34, third), 0);
  if (!asleep) {
    // All the weight stays behind the seam until the lids let go. The
    // mantle clears the bed first, then the tips catch up with it.
    const blink = smooth(.18, .295, up), lift = smooth(.225, .63, up);
    const crest = pulse(up, .24, .61, 1.17);
    const settle = smooth(1.35, 2.72, up);
    const stretch = 1 + .014 * sin(now * 1.7) + .17 * crest;
    const width = 1 / Math.sqrt(stretch);
    const aim = lerp(-.35 - .19 * smooth(.35, .9, up), -.55 + .06 * sin(now * .7), settle);
    k.yaw = lerp(k.yaw, aim, lift);
    h.root.rotation.set(-.085 * crest, k.yaw, lerp(h.root.rotation.z,
      .03 * sin(now * .9) - .24 * crest + .14 * (1 - settle), lift), 'ZXY');
    h.root.scale.lerp(pivot.set(size * width, size * stretch, size / (width * stretch)), lift);
    pivot.fromArray(k.eye).multiply(h.root.scale).applyQuaternion(h.root.quaternion);
    const ex = X(b.x + KRAKEN.eyeX) + .32 - .98 * (1 - settle);
    const ey = Y(SEA) + .05 * (KRAKEN.eyeLow + (KRAKEN.eyeHigh - KRAKEN.eyeLow) * .34)
      + .09 * sin(now * 1.4) + 1.74 * crest + .48 * (1 - settle);
    h.root.position.lerp(pivot.set(ex - pivot.x, ey - pivot.y, -2.4), lift);
    k.lid = lerp(lerp(k.lid, 1, smooth(0, .05, up)), .68 * smooth(1.85, 2.72, up), blink);
    if (J.lidTop) {
      J.lidTop.rotation.x = k.lid * 1.04;
      J.lidBottom.rotation.x = -k.lid * 1.04;
      J.browR.rotation.z = -(J.browL.rotation.z = lerp(J.browL.rotation.z - .28 * (1-blink),
        lerp(.35 + .21 * crest, .018, settle), smooth(.17, .39, up)));
      J.finsR.rotation.y = -(J.finsL.rotation.y = lerp(J.finsL.rotation.y,
        lerp(-.43, .09 * sin(now * 1.7), settle), smooth(.34, .78, up)));
    }
    if (J.pupil) {
      J.pupil.rotation.set(lerp(.04, Math.max(-.14, Math.min(.14, -dy * .05)), settle),
        lerp(-.12 - .085 * smooth(.3, .56, up), Math.max(-.2, Math.min(.32, dx * .05)), settle), 0);
      J.pupil.scale.x = 1 - .36 * smooth(.3, .48, up) * (1 - settle);
    }
    return;
  }
  const pop = knocks === 1 ? smooth(0, .16, t) : 0;
  const bubble = w.bubble;
  const reform = drain ? 1 - smooth(.09, K[0], lit) : 0;
  const show = knocks === 0 ? 1 : knocks === 1 ? 1 - pop : 0;
  bubble.visible = show > 0 || reform > 0;
  const r = .54 + .49 * air + .46 * smooth(.11, K[0], lit);
  bubble.position.copy(seam);
  bubble.position.x += .46 + .8 * r;
  bubble.position.y += .84 * r;
  bubble.position.z += .14;
  bubble.scale.setScalar(r * (knocks && reform ? reform : 1 + .83 * pop));
  bubble.material.opacity = Math.max(reform, show);
}

const tip = new T.Vector3(), path = new T.Vector3();
export function rope(w, pts, i, x, y, low, now) {
  const sign = i < 3 ? 1 : -1, pair = Math.abs(i - 3);
  const span = 3.3 + pair * 1.37;
  for (let j = 0; j < pts.length; j++) {
    const t = j / (pts.length - 1), v = sin(now * PI / 2 - t * 1.8);
    const curl = smooth(.54, 1, t) * (3.4 + .25 * v);
    const reach = 1 + (span - 1) * Math.min(1, t / .7) + .89 * sin(curl) + .19 * v;
    const flick = w.twitch * t * t * (.24 + .18 * pair);
    tip.set(x + sign * reach, low + .18 + (.55 + .17 * v) * (1 - t) + .12 * sin(11 * t + i)
      + (.33 + .14 * v) * (1 - cos(curl)) + flick,
      -2 + (3.4 - 1.65 * pair) * sin(t * 2.4) + .63 * (1 - cos(curl)));
    if (i === 4 && w.pat) {
      // The tip scoops up, folds back and pats the lower lip of the seam.
      const u = 1 - t;
      path.set(x - 1 - 4.7 * sin(PI * t) - t * (x - seam.x - 1.3 + 1.06 * w.touch),
        low + .5 + 2.5 * smooth(.13, .85, t) + t * (.46 * sin(PI * t) - .22 * w.touch),
        -1 + 3.4 * (1 - u * u));
      tip.lerp(path, w.pat);
    }
    if (w.push) {
      // The roots support the pot. Let the tips breathe outwards last.
      const delay = .045 * (i % 3);
      const fan = smooth(.27 + .17 * t, .69 + .29 * t, w.up - delay);
      const high = pair === 3 || !pair;
      const hook = smooth(.64, 1, t) * (2.1 + .47 * sin(w.up * 4 - t + i));
      const sweep = fan * sin(t * PI) * (high ? 1.55 : .5);
      const raised = high ? 8.3 + .45 * sin(w.up * 4 - i) : pair === 2 ? 3.2 : .14;
      const h = Math.max(.6, y + .9 - low);
      const foot = 1 - t;
      path.set(x + sign * (1 + t * (span + 1.3 - .48 * (i % 2)) + 1.4 * sin(t * PI) + sweep
        - fan * (high ? 1.48 : .56) * (1 - cos(hook))),
        low + .22 + h * foot * foot + .39 * (i % 3) * sin(t * PI) + fan * raised * t * t + .5 * (1 - cos(curl))
          + fan * sin(hook) - sweep * .45, -2.4 + (2 - pair) * t);
      tip.lerp(path, w.push);
    }
    pts[j].lerp(tip, w.rest);
  }
}
