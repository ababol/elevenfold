// The Long Comet sleeps in a loop. The spine is measured in metres from
// the neck, so the same coordinate can carry a ripple through the glass.
import * as T from 'three';
import {X, Y, lerp, smooth, clamp01} from './kit.js';
import {wakeOf} from './wake.js';
import {FILES} from './art.js';

const {sin, cos, PI} = Math;
const pulse = (t, peak, end) => smooth(0, peak, t) * (1 - smooth(peak, end, t));
// Arc-length samples made with the rig. The first bend holds the weight
// behind the chin. In the second the chest turns towards the town.
function arc(points, count) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return curve.getSpacedPoints(count - 1);
}
// A single batch of cut four-point stars. Each leaves a sampled station
// of the moving ridge, then follows its own short ballistic arc.
function spray(root, rear, lash) {
  const geo = new T.BufferGeometry(), count = 18;
  const pos = new T.BufferAttribute(new Float32Array(count * 9 * 3), 3);
  const indices = [];
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 8; j++) indices.push(i*9, i*9+j+1, i*9+(j+1)%8+1);
  }
  geo.setAttribute('position', pos.setUsage(T.DynamicDrawUsage));
  geo.setIndex(indices);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({color: new T.Color(2,2.4,3)}));
  mesh.frustumCulled = false;
  root.add(mesh);
  return (b, up) => {
    mesh.visible = up < 2.23; // zero draw range while asleep, to warm the material
    let n = 0;
    for (let i = 0; i < count && up > 0; i++) {
      const along = i / count, start = .36 + along * 1.19;
      const t = up - start, life = .47 + .23 * cos(41*i);
      if (t <= 0 || t >= life) continue;
      const j = Math.floor(along * rear.length), k = smooth(.49,1.08,start - .017*j*.515);
      const x = X(b.x) + lerp(rear[j].x,lash[j].x,k) + t * (8*sin(i*4.1)+3);
      const y = Y(b.perchY ?? b.y) + lerp(rear[j].y,lash[j].y,k) + (6+7*sin(i*13.9))*t - 7*t*t;
      const z = lerp(rear[j].z,lash[j].z,k) + 1.9;
      const r = (.35 + .14*cos(1.7*i)) * pulse(t,.07,life);
      pos.setXYZ(n++,x,y,z);
      for (let a = 0; a < 8; a++) {
        const angle = a * PI/4 + .44*sin(9*t+i), d = a%2 ? .27*r : r;
        pos.setXYZ(n++,x+cos(angle)*d,y+sin(angle)*d*1.35,z);
      }
    }
    geo.setDrawRange(0, n/9*24);
    if (n) pos.needsUpdate = true;
  };
}
export function makeWake(D) {
  const line = D.spine.line, shine = {value: new T.Vector3()}, sleep = {value: new T.Vector4()};
  for (const part of D.parts) {
    const station = {value: part === D.head ? -1 : part === D.tail ? 17 : 0};
    for (const mesh of part.meshes) {
      const m = mesh.material, before = m.onBeforeCompile;
      m.onBeforeCompile = shader => {
        before(shader);
        shader.uniforms.comet = sleep;
        shader.uniforms.wakeLight = shine;
        shader.uniforms.station = station;
        shader.fragmentShader = 'uniform vec4 comet; uniform float station; uniform vec3 wakeLight;\n' +
          shader.fragmentShader.replace('uTime2 * 1.3', 'mix(uTime2 * 1.3, comet.y, comet.x)').replace('if (crack > 0.)', `
          if (comet.x > 0.) {
            float s = station < 0. ? length(vP - vec3(1.15,.42,.58)) : station + .6 - vP.z;
            float wave = comet.w * (1. - smoothstep(.1, 1.35, abs(s - comet.z)));
            float lit = wakeLight.x * max(wakeLight.z, 1. - smoothstep(comet.z, comet.z + 2., s));
            float breath = pow(max(0., cos(.29 * s - comet.y)), 9.);
            gl_FragColor.rgb *= mix(vec3(1.), vec3(.16,.23,.38) + vec3(.12,.43,.58)*breath, comet.x * (1. - lit));
            gl_FragColor.rgb += (.44 * gl_FragColor.rgb) * lit * comet.x
              + wave * (vec3(.04,.77,1.75) + vec3(.52) * wave * wave);
            if (station < 0. && ki == 13 && diffuseColor.r > diffuseColor.b) {
              gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(2.7,.32,.01) + wakeLight.y * vec3(3.,.83,.08), comet.x);
            }
          }
          if (crack > 0.)`);
      };
    }
  }

  const rear = arc([[-1.2,2.1,1],[1.5,1.3,0],[4.3,-1,-1.7],[3.3,-3.7,-1],
    [-1.4,-3.5,.4],[-3.4,-2.1,1.5],[-3,-.6,2]], line.length);
  const lash = arc([[-3.9,.45,1.1],[-1,1.9,.7],[2.5,1.1,0],[6,-1.4,-1.2],
    [9.4,-1.7,-1.5],[11.9,.7,-1.7]], line.length);
  const stars = spray(D.root, rear, lash);
  const v = new T.Vector3(), turn = new T.Quaternion(), rest = new T.Quaternion();
  let breath, stir, twitch, pitch, flick, up, snap, roar, settle;
  function spine(b, sleeping, gap) {
    if (!sleeping) {
      if (!sleep.value.x && up === 99) return;
      up = 99;
      if (sleep.value.x) D.J.eyeL.scale.copy(D.J.eyeR.scale.setScalar(1));
      sleep.value.setScalar(0); stars(b,99);
      return;
    }
    const w = wakeOf(b), burning = orb.on === 'boss' && orb.mode === 'fire';
    up = w.up;
    const age = w.since, hit = w.asleep && !burning ? 0 : w.knocks;
    breath = (b.sweep - Math.max(0, w.up)) * PI / 2;
    stars(b,up);
    const second = smooth(.5, .54, w.lit);
    stir = smooth(.76, .81, w.lit);
    snap = smooth(.19,.254,up);
    roar = smooth(.51,.91,up) * (1 - smooth(1.48,2.29,up));
    settle = smooth(1.65,2.36,up);
    twitch = hit ? w.jolt * (hit === 4 ? -.5 : 1) : 0;
    flick = hit === 2 ? pulse(age - .65, .12, .48) : 0;
    const lifted = .035 * smooth(.24,.28,w.lit) + .11 * second + .37 * stir;
    const front = age * (hit === 1 ? 14 : 22);
    const flash = hit ? 1 - smooth(hit === 1 ? .23 : .87, hit === 1 ? .52 : 1.08, age) : 0;
    sleep.value.set(1 - settle, breath, front, flash);
    shine.value.set(.09 * second + .74 * stir, snap * (1 - smooth(.42,1.68,up)), +(hit === 4));
    // Pivot about the near brow (1.15, .42, .58) in skull space.
    // The Eye samples the target one rules step before the breath advances.
    pitch = .19 - .36 * lifted - .45 * twitch;
    const browY = burning && orb.at ? Y(orb.at[1]) : Y(b.perchY ?? b.y) + .45;
    let x = X(b.x) + .05 + .58*cos(pitch) + .42*sin(pitch);
    let y = browY - .42*cos(pitch) + .58*sin(pitch);
    for (let i = 0; i < line.length; i++) {
      const q = line[i], s = gap * i, d = s - gap / 2;
      if (i) {
        const a = .08 + .64 * clamp01(d) - 3.74 * clamp01((d - 1.1) / 7.25) - 3.3 * clamp01((d - 13) / 3.35);
        x += gap * cos(a); y += gap * sin(a);
      }
      const swell = sin(breath - s * .32);
      q.p.set(x, y + .14 * swell * sin(.22 * s), .5 - 1.75 * smooth(0, 6, s) + 2.7 * smooth(7, 15, s));
      const j = flash * pulse(age - s / (hit === 1 ? 14 : 22), .075, .38);
      q.p.y += (.12 * hit * j + .33 * stir) * smooth(0, 3, s) - (.53 * stir + .43 * flick) * smooth(11, 17, s);
      q.p.x += .13 * j * hit * smooth(0,2,s) + .5 * stir * smooth(0,5,s) - 1.1 * flick * smooth(11,17,s);
      q.size = 1 + .055 * swell + .09 * j * hit + .34 * smooth(8,14,s);
      if (up >= 0) {
        const t = up - .039 * s;
        const release = smooth(.18,.61,t), whip = smooth(.49,1.08,up - .017*s);
        v.copy(rear[i]).lerp(lash[i],whip);
        v.x += X(b.x); v.y += Y(b.perchY ?? b.y);
        q.p.lerp(v, release);
        q.p.y += .36 * pulse(t - .8,.32,.72) - 2.2 * sin(PI * whip) * smooth(10,17,s);
        q.size = lerp(q.size, 1, release);
      }
    }
    // Share longitudinal strain through the reversing bend. Blend out
    // onto the exact idle samples only after the length correction.
    if (up < 2.45) D.spine.relax(gap,.65);
    if (up > 1.44) for (let i = 0; i < line.length; i++) {
      const q = line[i];
      q.p.lerp(q.path, smooth(1.44,2.36,up - .005 * gap * i));
    }
    for (let i = 0; i < line.length; i++) {
      const q = line[i];
      q.t.subVectors(line[Math.max(0,i-1)].p, line[Math.min(line.length-1,i+1)].p).normalize();
      v.set(q.t.y, -q.t.x, 0).normalize();
      q.up.lerp(v, 1 - smooth(1.28,2.19,up));
      q.up.addScaledVector(q.t, -q.t.dot(q.up)).normalize();
    }
  }
  // Fold from the local shoulder frame before the ordinary swimming stroke.
  function fold(bone) { rest.copy(bone.quaternion); }
  function leg(J, n, front) {
    const k = 1 - smooth(front ? .41 : .7,front ? 1.03 : 1.35,up);
    const bone = J[n];
    turn.copy(bone.quaternion);
    bone.quaternion.copy(rest);
    bone.rotateX(front ? .76 : -.92);
    bone.quaternion.slerp(turn, 1-k);
    const elbow = J[n+'2'].rotation, paw = J['paw'+n.slice(3)].rotation;
    elbow.x = lerp(elbow.x, front ? -.85 : .55, k);
    paw.x = lerp(paw.x,.55,k);
  }
  function details() {
    const J = D.head.J, head = D.head.root;
    const rise = pulse(up - .17,.36,.78);
    turn.copy(head.quaternion);
    head.rotation.set(0, -PI/2, 0);
    head.rotateX(pitch - .48 * rise + .37 * roar);
    head.rotateY(.19 * roar);
    head.quaternion.slerp(turn, settle);
    D.light.intensity = 1 + 6 * stir + 15 * rise;
    D.light.position.lerp(head.position, 1-settle);
    D.light.position.z += 1.4 * (1-settle);
    const blaze = snap * (1-smooth(.39,1.03,up));
    J.eyeL.scale.copy(J.eyeR.scale.set(1+.36*blaze,1+.54*blaze,1+.37*blaze));
    FILES.lids(J, D.lids = (1 - .75 * stir) * (1 - snap));
    J.jaw.rotation.x = D.jaw = lerp(.014 + .32 * rise + (.86 + .035 * sin(31*up)) * roar,D.jaw,settle);
    J.crest.rotation.x = lerp(-.35 + .87 * stir + .42 * twitch + .26 * rise,J.crest.rotation.x,settle);
    if (D.tail) {
      for (const k in D.tail.J) if (k.startsWith('tail')) {
        const o = D.tail.J[k].rotation, t = smooth(.89,1.91,up);
        o.set(lerp(.08 * sin(breath - Number(k[4])) - .32 * flick,o.x,t),lerp(.12 * cos(breath),o.y,t),o.z);
      }
    }
    for (const k in J) if (k.startsWith('whisker')) {
      const o = J[k].rotation, a = breath - Number(k[8]) * .7;
      const wind = pulse(up - .21 - Number(k[8]) * .054,.27,1.18);
      o.set(lerp(.15 * sin(a) - .39 * twitch + .42 * wind,o.x,settle), lerp(.13 * cos(a),o.y,settle),0);
    }
  }
  return {spine, details, fold, leg};
}
