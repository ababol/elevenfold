import * as T from 'three';
import {smooth} from './kit.js';
import {wakeOf} from './eye.js';

export function shutters(solids, f) {
  // One extra pass with the same program and its own sleep uniform.
  // Sort once. Keep the face in the snowy group with the windows until
  // the third knock, then move the boundary without touching the indices.
  const wall = f.mesh.material, glass = wall.clone(), lamps = {value: new T.Vector2()};
  glass.customProgramCacheKey = wall.customProgramCacheKey;
  glass.onBeforeCompile = (s,r) => { wall.onBeforeCompile(s,r); s.uniforms.uSleep = lamps; };
  const pair = [wall, glass], panes = [];
  for (const g of solids) {
    const {position: p, _kj: kind, color} = g.attributes;
    const index = g.index.array, head = [], lights = [];
    let end = 0;
    for (let i = 0; i < index.length; i += 3) {
      const j = kind.getY(index[i]);
      if (j === 4 || j === 5) head.push(index[i],index[i+1],index[i+2]);
      else if (kind.getX(index[i]) === 13) lights.push(index[i],index[i+1],index[i+2]);
      else { index[end++] = index[i]; index[end++] = index[i+1]; index[end++] = index[i+2]; }
    }
    index.set(head,end); index.set(lights,end + head.length); g.index.needsUpdate = true;
    g.clearGroups(); g.addGroup(0,end,0); g.addGroup(end,index.length - end,1);
    const left = [], right = [], crown = [];
    for (let i = 0; i < p.count; i++) {
      if (kind.getY(i) !== 4) continue;
      const x = p.getX(i) + 1.2, y = p.getY(i), z = p.getZ(i);
      if (y > 14 && color.getX(i) > .32) crown.push({i,x,y,k:smooth(14,15.3,y)});
      if (kind.getX(i) !== 13 && !(color.getX(i) < .032 && y > 13.16 && y < 13.61 && z > -2.48 && Math.abs(x) < .8)) continue;
      const shut = 13.3 + .8 * (Math.abs(x) - .51) ** 2 + (y - 13.38) * (kind.getX(i) === 13 ? 0 : .19);
      (x < 0 ? left : right).push({i, x:p.getX(i), y, z, shut, lamp:kind.getX(i) === 13});
    }
    panes.push({g, end, bare:end + head.length, p, left, right, crown});
  }
  let a = 1, b = 1, bud = 0, bare = false;
  function set(p, list, open) {
    const peek = Math.max(0, open - 1.51);
    for (const v of list) {
      // The pane is oblique. Swing its inside edge forward into the opening.
      const x = v.x + peek * (v.lamp ? (v.x + .57) * 1.65 - .1 : (v.x + .64) * .32);
      const y = open === 1 ? v.y : v.shut + open * (v.y - v.shut) - .08 * peek;
      p.setXYZ(v.i, x, y, v.z + (v.lamp ? .095 * peek : 0));
    }
    p.needsUpdate = true;
  }
  return (l, r, fold = 0, lit = 1, clear = true, peek = 0) => {
    f.mesh.material = lit === 1 ? wall : pair;
    f.J.head.scale.setScalar(1 + .18 * peek);
    lamps.value.set(1,lit);
    if (a === l && b === r && fold === bud && clear === bare) return;
    for (const q of panes) {
      if (clear !== bare) {
        const split = clear ? q.bare : q.end;
        q.g.groups[0].count = q.g.groups[1].start = split;
        q.g.groups[1].count = q.g.index.count - split;
      }
      if (fold !== bud) {
        for (const v of q.crown) q.p.setXY(v.i, v.x * (1 - .34 * fold * v.k) - 1.2, v.y - .54 * fold * v.k);
        q.p.needsUpdate = true;
      }
      if (a !== l) set(q.p, q.left, l);
      if (b !== r) set(q.p, q.right, r);
    }
    a = l; b = r; bud = fold; bare = clear;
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
  w.coat = w.knocks < 2 ? 1 : 1 - w.remaining * smooth(0,.19,w.knocks === 2 ? w.since : 1);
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
  const stir = w.knocks >= 3 ? w.remaining * (w.asleep ? smooth(0,.16,t) : 1) : 0;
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
  L.head = (.57 - .09 * breath - .43 * stir - (.025 * n + .28 * stir) * nod) * (1 - look)
    - .32 * heave + .13 * glare + (.045 + .036 * idle) * look;
  L.yaw = (-.12 - .16 * stir) * (1 - look) - .58 * glare + .34 * to * rest;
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
  const fold = 1 - stir - .47 * stir * nod;
  const pane = w.asleep ? w.knocks * .21 * w.remaining : 1;
  f.shutters(wide, wide + 2.38 * stir * (1 - open), fold, pane, w.knocks >= 3,
    stir * (1 - smooth(.28,.92,u)));
  f.root.position.y -= w.buried;
}

// Place the hinge so the bridge above the eyes follows the rules, even
// when both the eaves and the face are turning beneath the beam.
const brow = new T.Vector3(), bridge = new T.Vector3();
export function pinBrow(f, w, time, inverse) {
  const k = smooth(.5,.66,w.lit) * (1 - smooth(.2,.62,w.up));
  if (!k) return;
  const {body,head} = f.J;
  const lit = w.fade && w.knocks === 3 ? .76 + w.since / EYE.wake : w.lit;
  houseBrow(lit, time - Math.max(0,w.up), brow);
  brow.y -= f.live.dip;
  brow.sub(body.position).applyQuaternion(inverse);
  head.position.lerp(brow.sub(bridge.set(0,1.56,1.32).multiply(head.scale).applyQuaternion(head.quaternion)), k);
}

// One batch for the three caps. Follow the joints right up to release.
export function snowCaps(scene, snow) {
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), snow, 44);
  mesh.frustumCulled = mesh.visible = false;
  scene.add(mesh);
  const piece = new T.Object3D();
  // x, height, depth, width, thickness, horizontal and vertical speeds, slope
  const caps = [
    [[-5.74,11,1.9,1.65,.83,-6,4],[-4.2,11.05,1.91,1.34,.66,-3,6],[-6.43,11.24,1.8,.74,.36,-9,5],
     [-5.7,9.25,.84,1.8,.87,-8,3],[-6.85,8.94,.39,.83,.49,-8,6],[-5.71,6.83,.93,1.55,.44,-5,2],[-4.6,7.95,.87,.49,.39,-2,3],
     [-6.6,8.05,.73,.52,.78,-8,4],[-5.44,10.36,2,1.34,.59,-5,2],[-4.22,9.12,1.7,.58,1.18,-4,4,-.54]],
    [[6.2,9.34,.4,1.64,.85,6,4],[5.3,9.31,.53,.9,.5,3,2],[6.88,9.08,.14,.7,.52,9,6],[5.8,6.94,.95,1.57,.47,7,3],
     [5.65,11,1.93,1.6,.75,9,6],[3.95,11,1.9,1.35,.61,5,4],[2.52,11,1.9,1.32,.56,7,3],
     [.97,11,1.92,1.45,.64,4,7],[-.65,11,1.98,1.26,.57,-4,4],[-2.56,11,1.92,1.56,.64,-7,4],
     [-3.53,8.17,1.62,1.12,.53,5,1],[-2.39,8.98,1.72,.56,1.52,6,3,-.74],
     [2.4,8.98,1.72,.56,1.52,8,2,.74],[3.53,8.17,1.62,1.13,.59,7,2],
     [4.23,9.19,1.75,.6,1.2,6,3,.54],[5.29,10.28,1.94,1.08,.65,6,3],[6.62,8.03,.86,.54,.87,8,4],[-1.08,4.23,1.65,1.33,.46,-5,3],[1.08,4.23,1.65,1.39,.4,6,2]],
    [[-2.67,15.14,-3.3,1.29,.87,-9,5],[-1.93,15.44,-3.1,1.2,.7,-6,6],[-1.2,15.86,-2.86,1.16,.97,-6,8],
     [-.4,15.38,-3.2,1.2,.68,5,7],[.3,15.14,-3.4,1.19,.87,9,4],[-2.2,14.12,-2.21,1,.42,-8,2],[-.36,14.17,-2.21,1,.39,8,2]]
  ];
  mesh.draw = (f, w) => {
    const {at, J} = f;
    mesh.position.copy(f.root.position);
    mesh.count = 0;
    for (let k = 0; k < caps.length; k++) {
      if (w.knocks > k + 1 && !w.fade) continue;
      const back = w.fade && w.knocks > k ? smooth(.42, 1, 1 - w.remaining) : 0;
      for (const [x,y,z,r,h,v,u,tilt=0] of caps[k]) {
        const delay = k === 2 ? .05 : .011 * Math.hypot(x + 5.6, y - 7.86);
        const t = w.knocks <= k || back ? 0 : Math.max(0,w.since - delay);
        const span = k === 1 ? .57 : .9;
        if (t >= span) continue;
        const pos = piece.position.set(x,y,z);
        if (k === 2) pos.sub(at.head).multiply(J.head.scale).applyQuaternion(J.head.quaternion).add(J.head.position);
        else pos.sub(at.body);
        pos.applyQuaternion(J.body.quaternion).add(J.body.position);
        pos.x += t * v * (k === 1 ? 1.6 : 1); pos.y += t * (u - 20 * t); pos.z += t * 5;
        if (k === 1 && x > 4 && y < 10) pos.y += w.shrug * .98;
        if (pos.y + f.root.position.y < -.35) continue;
        piece.rotation.set(t * u, .15 * t * v, tilt + t * v * .75);
        piece.quaternion.premultiply(J.body.quaternion);
        piece.scale.set(r,h,.64).multiplyScalar(back || 1 - smooth(.56, 1, t / span));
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
