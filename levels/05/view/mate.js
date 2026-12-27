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
