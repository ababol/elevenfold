// Nuri, the handpan of this level (picked by Arnaud, 27 December 2026; model and motion by Astra). How a musician plays: b counts beats, core/view/band.js calls it for every picture.
// Each hand rebounds immediately, then gathers for the next stroke.
// The forearms rotate about fixed elbows while the torso sways between them.
export function play(J, b, H) {
  const sway = H.wave(b, 8) * 0.144;
  const reply = H.wave(b, 8, .53) * .057;
  J.chest.rotation.z = sway;
  J.head.rotation.z = reply;
  J.dropL.rotation.z = J.dropR.rotation.z = -sway - reply;
  const c = Math.cos(sway), s = Math.sin(sway);
  for (const k of ['R', 'L']) {
    const side = k === 'R' ? -1 : 1;
    const arm = J['arm' + k], fore = J['fore' + k], hand = J['hand' + k];
    // Undo the roll at the shoulder so the strikes stay on their tone fields.
    const {x, y} = arm.position;
    arm.position.x = x*c + y*s;
    arm.position.y = y*c - x*s;
    arm.rotation.z = -sway;
    const t = (b + (side < 0 ? 0 : .5)) % 1;
    // Release on contact, crest after the note, settle, then prepare.
    const lift = t < .24 ? Math.sin(t/.24 * Math.PI/2)
      : t < .67 ? .54 + .46 * Math.cos((t-.24)/.43 * Math.PI)
      : t < .85 ? .21 - .13 * Math.cos((t-.67)/.18 * Math.PI)
      : .34 * Math.sin((1-t)/.15 * Math.PI/2);
    const tap = lift * 0.866 * (1 + side * .048 * H.wave(b, 8));
    fore.rotation.x = -.235 * tap;
    hand.rotation.x = -.22 * tap;
    hand.rotation.z = -side * .14 * tap;
  }
}

// Guard the steel with both hands. Leave the pan on his lap.
export function locked(J, b, H) {
  const breath = H.wave(b, 8);
  const rise = .006 * breath;
  J.chest.position.y += rise - .010;
  J.chest.rotation.x = .36;
  // Bring the chin just past the raised collar.
  J.head.position.z += .042;
  J.head.position.y += .021;
  J.head.rotation.set(.297 - .014 * breath, -.244, -.24);

  // The shell pendants hang vertically as the head bows.
  for (const drop of [J.dropL, J.dropR]) {
    drop.rotation.set(-.02, 0, -.05);
    drop.quaternion.premultiply(J.chest.quaternion.clone().invert())
      .premultiply(J.head.quaternion.clone().invert());
  }

  // Cradle the rim, with the wrists low and the fingers folded over the lip.
  // Counterturn at each wrist so the fingers clear the steel on release.
  J.armL.position.x += .008;
  J.armL.position.y += .0024;
  J.armL.position.z += .010;
  J.armR.position.x -= .006;
  J.armR.position.y += .0016;
  J.armR.position.z += .008;
  J.armL.rotation.set(-.84034, .02939, -.1409);
  J.foreL.rotation.set(1.27063, -.11928, -1.2029);
  J.handL.rotation.set(-.980, -.424, .570);
  J.armR.rotation.set(-.34013, .32616, -.29782);
  J.foreR.rotation.set(.68716, .24015, 1.69257);
  J.handR.rotation.set(-1.04251, .31571, -.54597);

  // Let the shirt breathe without lifting the arms off the pan.
  for (const arm of [J.armL, J.armR]) {
    arm.position.y -= rise * Math.cos(.36);
    arm.position.z += rise * Math.sin(.36);
  }
}

export const STEP = 1.7;

export function walk(J, b, H) {
  const phase = b - Math.floor(b), a = phase * 2 * Math.PI;
  const {sin, cos, PI} = Math;
  const swing = cos(a - .12), trail = sin(a - .65);
  const rise = .76 - .014*cos(2*a - 2.03);
  J.pot.scale.setScalar(.001);
  J.pot.position.z -= .45;
  J.hips.position.set(0, rise, 0);
  J.head.rotation.set(.05 + .009*trail, -.205, -.077);
  J.head.position.y += .018;
  J.dropL.rotation.x = J.dropR.rotation.x = .18 + .035*trail;

  // Return the foot to the ground with the same speed as the planted sole.
  function arc(t, dt, start, end, v, w) {
    const u = t/dt;
    return start+(end-start)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*v-u*w);
  }
  for (const k of ['L','R']) {
    const left=k==='L', d=left?1:-1, t=left?phase:(phase+.5)%1;
    const z=t<.36 ? .273-STEP*t
      : t<.49 ? arc(t-.36,.13,.273-STEP*.36,-.448,-STEP,0)
      : t<.86 ? arc(t-.49,.37,-.448,.375,0,0)
      : t<.96 ? arc(t-.86,.10,.375,.341,0,-STEP)
      : .273+(1-t)*STEP;
    const flight=Math.max(0,(t-.32)/.68);
    const pitch=t<.36?0:t<.535?arc(t-.36,.175,0,.91,0,0)
      : t<.87? arc(t-.535,.335,.91,0,0,0):0;
    const height=.18*sin(PI*flight)**2*(1+.86*cos(PI*flight)**2);
    const y=.07*cos(pitch)+.159*sin(pitch)+height;
    const foot=J['foot'+k];
    foot.position.set(.097*d,y-rise,z);
    foot.rotation.set(pitch,-d*.419,0);

    const hz=d*.015*swing, dy=rise-y, dz=z-hz;
    const reach=Math.hypot(dy,dz), thigh=Math.atan2(dz,dy)+Math.acos(Math.min(.998,(reach*reach+.39**2-.38**2)/(.78*reach)));
    const ky=-.39*cos(thigh), kz=hz+.39*sin(thigh);
    const calf=Math.atan2(kz-z,dy+ky);
    const leg=J['leg'+k], knee=J['knee'+k], shin=J['shin'+k];
    leg.position.set(d*.094,0,hz);
    leg.rotation.set((left?1.75:1.558)-thigh,left?-.623:.241,0);
    leg.scale.set(.91,.92,left?1.11:1);
    knee.position.set(d*.099,ky,kz);
    knee.rotation.set((left?.69:.83)+(calf-thigh)*.5,left?-.38:.14,left?-.12:.06);
    shin.position.copy(knee.position);
    shin.rotation.set(calf+(left?-.356:.097),0,left?-.121:.085);
    shin.scale.set(.98,left?1.32:.95,left?1.19:1);
  }

  // The hem follows the shoulder with a single travelling ripple.
  function sail(i, y, z, width, depth) {
    for (const parent of ['base','chest']) {
      const j=J['sail'+parent+i];
      j.position.set(.022*trail*i/4, y+(parent==='base'?rise:-.124), z);
      j.scale.set(width,.92,depth);
      j.rotation.x=.26*i;
    }
  }
  J.mantle.position.z -= .128;
  sail(1,.21,-.243,.88,.70);
  sail(2,.048+.039*sin(a-.55),-.453,.64,.54);
  sail(3,-.070+.074*sin(a-1.42),-.636,.56,.47);
  sail(4,-.103+.093*sin(a-2.22),-.802,.55,.42);

  // Carry on the right, with the cuff above the lip and fingertips hooked
  // over the forward edge. The skinned wrist follows the lengthened reach.
  J.armR.position.set(-0.183, 0.216, 0.058);
  J.armR.rotation.set(-0.40688, 0.07781, -0.65318);
  J.foreR.position.set(-0.19366, -0.13056, 0.13423);
  J.foreR.rotation.set(1.60504, 0.29763, -0.12163);
  J.handR.position.set(0.07547, 0.06597, 0.20546);
  J.wristR.position.copy(J.handR.position);
  J.handR.rotation.set(-0.45663, 0.02908, 0.95429);

  // The left shoulder leads the free arm. Keep the lamp at the back hip.
  J.armL.position.set(0.22, 0.186, 0.074);
  J.armL.rotation.set(0.814, 0.09827, -0.65049);
  J.foreL.position.set(0.14668, -0.09809, 0.132);
  J.foreL.rotation.set(-0.01648, 0.19632, 0.76509);
  J.handL.position.set(-0.0464, 0.0422, 0.16665);
  J.handL.rotation.set(0.37353, 0.06789, -1.24045);
  J.armL.rotation.x += .77*swing-.13;
  J.foreL.rotation.x -= .13*swing;
  J.lamp.position.set(-.135,rise+.082,-.060);
  J.lamp.rotation.set(.63+.11*trail,0,-.85);

  // The bowl tips up as one rigid piece, with the hammered side out.
  J.pan.position.set(-.327,rise+.010,.148);
  J.pan.rotation.z=PI/2;
  J.pan.rotateX(-PI/18);

  // Offset a pivot and undo its turn in the child. Only the blend arcs.
  function lift(parent, joint, x, y, z, dx, dy, dz) {
    parent.rotation.set(x,y,z);
    parent.position.copy(joint.position);
    joint.position.set(dx,dy,dz);
    parent.position.sub(joint.position.clone().applyQuaternion(parent.quaternion));
    joint.quaternion.premultiply(parent.quaternion.clone().invert());
  }
  lift(J.liftPan,J.pan,2.19132, -.15931, 2.42978, -.17169, .22688, .33241);
  lift(J.liftarmR, J.armR, -0.00396, -2.39935, -1.30849, -0.07601, 0.07126, 0.00967);
  lift(J.liftforeR, J.foreR, -0.04122, 0.1245, 2.72853, -0.22907, 0.12174, -1.13552);
  lift(J.liftarmL, J.armL, 1.97342, -3.14222, 1.33862, 0.11448, 0.36062, 0.16255);
  lift(J.liftforeL, J.foreL, 0.21617, 2.59454, -0.46876, -0.10059, 0.29944, 0.17258);
}
