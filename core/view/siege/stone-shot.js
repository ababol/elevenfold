export const clips = {fly: {time: .5, loop: true}};

export function pose(J, clip, t, s) {
  const a = 2*Math.PI*((t % clips.fly.time)/clips.fly.time);
  J.stone.rotation.z = -a;
  J.stone.rotation.x = .429*Math.sin(a);
  J.stone.rotation.y = .32*Math.sin(2*a);
}
