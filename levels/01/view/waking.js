import * as T from 'three';
import {smooth} from './kit.js';
import {wakeOf} from './wake.js';

// Only the little amber panes and their dark rims fold shut. Keep the line
// slightly bowed and store the exact open positions for every phone LOD.
export function shutters(solids) {
  const panes = [];
  for (const {attributes: {position: p, _kj: kind, color}} of solids) {
    const left = [], right = [];
    for (let i = 0; i < p.count; i++) {
      if (kind.getY(i) !== 4) continue;
      const x = p.getX(i) + 1.2, y = p.getY(i), z = p.getZ(i);
      if (kind.getX(i) !== 13 && !(color.getX(i) < .032 && y > 13.16 && y < 13.61 && z > -2.48 && Math.abs(x) < .8)) continue;
      const shut = 13.3 + .8 * (Math.abs(x) - .51) ** 2 + (y - 13.38) * (kind.getX(i) === 13 ? 0 : .19);
      (x < 0 ? left : right).push({i, y, shut});
    }
    panes.push({p, left, right});
  }
  let a = 1, b = 1;
  function set(p, list, open) {
    for (const v of list) p.setY(v.i, open === 1 ? v.y : v.shut + open * (v.y - v.shut));
    p.needsUpdate = true;
  }
  return (l, r) => {
    if (a === l && b === r) return;
    for (const q of panes) {
      if (a !== l) set(q.p, q.left, l);
      if (b !== r) set(q.p, q.right, r);
    }
    a = l; b = r;
  };
}

export function sleeping(b) {
  if (b.mode !== 'roam' && !(b.mode === 'roar' && b.phase === 1)) return null;
  const w = wakeOf(b);
  // A fading beam lets the house doze off without replaying impacts backwards.
  w.fade = w.asleep && orb.on !== 'boss' && b.lit > 0 ? Math.max(0, (b.lastBeam ?? b.lit) - b.lit) * 4 : 0;
  if (w.fade) {
    w.knocks = 0;
    while (w.knocks < 3 && b.lastBeam >= EYE.knocks[w.knocks]) w.knocks++;
    w.since = w.knocks ? (b.lastBeam - EYE.knocks[w.knocks - 1]) * EYE.wake + w.fade : 99;
  }
  w.remaining = w.fade ? 1 - smooth(0, b.lastBeam, b.lastBeam - b.lit) : 1;
  w.bank = 1 - smooth(.26, 1.24, w.up);
  w.buried = 1.75 * (1 - smooth(.26, .93, w.up));
  return w;
}

function pulse(t, delay, peak, end) {
  return smooth(delay, peak, t) - smooth(peak, end, t);
}

export function settle(f, w, time, to) {
  const L = f.live, u = w.up, t = w.since, n = Math.min(3, w.knocks) * w.remaining;
  const breath = Math.sin((time - Math.max(0, u)) * Math.PI / 2);
  const knock = pulse(t, 0, .055, .38), rattle = Math.sin(42 * t) * (1 - smooth(.03, .44, t));
  const sway = w.asleep * (pulse(t, .04, .14, .49) - .34 * pulse(t, .31, .49, .88));
  const nod = w.asleep * pulse(t, .095, .23, .79);
  const stir = w.knocks >= 3 ? w.remaining : 0;
  const open = smooth(.19,.26,u), lift = smooth(.26,.86,u), look = smooth(.32,.68,u);
  const heave = pulse(u, .35, .91, 1.34), glare = pulse(u, .31, .78, 2.15);
  const land = pulse(u, 1.06, 1.16, 1.45) - pulse(u, 1.2, 1.3, 1.64);
  const rest = smooth(1.28, 2.15, u), idle = Math.sin(time * 2.1);
  L.go = L.shrug = L.throwArm = L.elbow = L.headV = L.swingV = L.lidsV = 0;
  L.rest = 1; L.dir = -1;
  L.dip -= w.buried;
  L.roll = (1 - lift) * (.026 * breath - (.018 + .01 * n * n) * sway + .012 * n * rattle)
    + .048 * land + .014 * Math.sin(time * 1.24) * lift;
  L.pitch = -.018 * breath * (1 - lift) - .024 * n * knock + .055 * glare + .012 * idle * lift;
  L.twist = -.035 * n * knock - .12 * glare;
  L.head = (.57 - .09 * breath - .28 * stir - (.025 * n + .28 * stir) * nod) * (1 - look)
    - .32 * heave + .13 * glare + (.045 + .036 * idle) * look;
  L.yaw = (-.12 - .24 * stir * nod) * (1 - look) - .58 * glare + .34 * to * rest;
  L.tilt = (.16 - .07 * n * sway - .16 * stir) * (1 - look) - .16 * land;
  L.neck = (-.56 + .18 * breath + .09 * n + (.06 * n + .62 * stir) * nod) * (1 - look) + .71 * heave;
  L.reach = .12 * n * sway - .92 * glare; L.thrust = .3 * (1 - look) + .64 * glare;
  L.jaw = (.035 * (1 - breath) + .17 * stir * nod) * (1 - look) + .88 * pulse(u, .41, .96, 1.67) + .02 * look;
  L.swing = (.06 * breath + .16 * n * sway) * (1 - lift) - .47 * land + .04 * idle * lift;
  L.fan = .15 * breath + n * .65 + .72 * knock + .5 * rattle + 9 * smooth(.2, 1.66, u) + .5 * Math.max(0,u);
  L.spin = 9 * heave;
  L.lids = .16 * Math.abs(rattle) + smooth(1.36, 1.94, u);
  w.shrug = w.knocks === 2 ? pulse(t, .075,.21,.76) : 0;
  w.front = 1.75 * pulse(u, .41, .84, 1.66);
  w.turn = .37 * pulse(u, .35, .78, 1.45);
  const wide = open + .51 * pulse(u, .19, .29, 1.12);
  f.shutters(wide + stir * (.62 + .19 * nod) * (1 - open), wide);
  f.root.position.y -= w.buried;
}

// One batch for the three caps. Follow the joints right up to release.
export function snowCaps(scene, snow) {
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), snow, 32);
  mesh.frustumCulled = mesh.visible = false;
  scene.add(mesh);
  const piece = new T.Object3D();
  // x, height, depth, width, thickness, horizontal and vertical speeds
  const caps = [
    [[-5.45,11,1.88,1.56,.36,-4,2],[-6.43,11.1,1.8,.65,.31,-7,4],[-4.45,11,2,.56,.27,-2,3],[-5,11.2,2,.35,.23,-5,6]],
    [[6.2,9.34,.4,1.23,.56,6,4],[5.3,9.31,.53,.73,.4,3,2],[6.88,9.08,.14,.56,.32,9,6],[6.5,9.33,.5,.34,.28,5,8],[5.7,9.4,.51,.4,.24,7,1]],
    [[-3,15.58,-3.3,.96,.38,-8,4],[-2,15.74,-3.1,.65,.31,-4,6],[-1.2,16.3,-2.8,.72,.36,-5,8],[-.4,15.75,-3.2,.64,.27,4,7],[.7,15.56,-3.4,.88,.39,8,4],[.16,15.45,-3,.43,.31,7,1]]
  ];
  mesh.draw = (f, w) => {
    const {at, J} = f;
    mesh.position.copy(f.root.position);
    mesh.count = 0;
    for (let k = 0; k < caps.length; k++) {
      if (w.knocks > k + 1 && !w.fade) continue;
      const back = w.fade && w.knocks > k ? smooth(.42, 1, 1 - w.remaining) : 0;
      const t = w.knocks <= k || back ? 0 : Math.max(0, w.since - .045 * (k + 1));
      if (t >= .93) continue;
      for (const [x,y,z,r,h,v,u] of caps[k]) {
        const pos = piece.position.set(x,y,z);
        if (k === 2) pos.sub(at.head).applyQuaternion(J.head.quaternion).add(J.head.position);
        else pos.sub(at.body);
        pos.applyQuaternion(J.body.quaternion).add(J.body.position);
        pos.x += t * v; pos.y += t * (u - 20 * t); pos.z += t * 5;
        if (k === 1) pos.y += w.shrug * .98;
        if (pos.y + f.root.position.y < -.35) continue;
        piece.rotation.set(t * u, .15 * t * v, t * v * .75);
        piece.scale.set(r,h,.64).multiplyScalar(back || 1 - smooth(.58, .93, t));
        piece.updateMatrix();
        mesh.setMatrixAt(mesh.count++, piece.matrix);
      }
    }
    // Buried banks first, then a short, low spray at each planting.
    for (let i = 0; i < 22 && w.up >= .26; i++) {
      const side = i % 2 ? 1 : -1, fist = i >= 14;
      const t = w.up - (fist ? (side < 0 ? 1.13 : 1.27) : .27 + .018 * i);
      if (t <= 0 || t >= .87) continue;
      const r = (fist ? .29 : .51) + (i * 3 % 5) * .096;
      const y = .57 + t * (6 + i * 7 % 6 - 16 * t);
      if (y < -.22) continue;
      piece.position.set(side * ((fist ? 7 : 1 + i * .47) + t * (4 + i * 5 % 7)), y + w.buried, 2.1 + t);
      piece.rotation.set(t * i, 0, side * t * 7);
      piece.scale.set(1.2,.72,1).multiplyScalar(r * (1 - smooth(.31,.82,t)));
      piece.updateMatrix();
      mesh.setMatrixAt(mesh.count++, piece.matrix);
    }
    mesh.visible = mesh.count > 0;
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}
