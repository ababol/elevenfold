// STAND-IN: the final one is Astra's (portal-workshop). How the way home in paradise moves, and what shines in it.
//   s: t seconds (stands still with s.still), beat (two a second), near 0 to 1: she stands before it, go: seconds since she set off into it (-1: she hasn't; she is in it at 1.45 and all is white at 1.6), still: reduced motion
export function pose(J, s, rest) { if (J.crown) J.crown.rotation.z = s.still ? 0 : .05 * Math.sin(s.beat * Math.PI / 2); }
// view: the middle (x, y, z) and the size (w, h) of the flat mesh called "view", in metres from the foot of the portal. map: the picture of the evening, already set to its half of the file: use map.offset and map.repeat
export function makeLight(T, {map, view, LIGHTEN}) {
  const group = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(view.w, view.h), new T.MeshBasicMaterial({map, fog: false, toneMapped: false})); m.position.set(view.x, view.y, view.z + .012); group.add(m);
  return {group, update(s) { m.material.color.setScalar(.8 + .25 * s.near); }};
}
