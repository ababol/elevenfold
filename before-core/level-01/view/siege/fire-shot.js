export const clips = {fly: {time: .5, loop: true}};

export function pose(J, clip, t, s) {
  const a = 2 * Math.PI * ((t % clips.fly.time) / clips.fly.time);
  J.stone.rotation.z = -a;
  J.stone.rotation.y = .43 * Math.sin(a);
  J.stone.rotation.x = .27 * Math.sin(2*a);
  for (const [i, f] of [J.crest, J.wake, J.curl].entries()) {
    const b = a - 2.1*i;
    f.rotation.z = (.074 * Math.sin(b) + .025 * Math.sin(2*b)) * (i === 1 ? .7 : 1);
    f.scale.x = 1 + (i === 1 ? .055 : .15) * Math.cos(b);
    f.scale.y = 1 - .09 * Math.cos(b);
    f.position.y += .014 * Math.sin(2*b + .7);
  }
}
