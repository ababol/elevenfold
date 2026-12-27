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
