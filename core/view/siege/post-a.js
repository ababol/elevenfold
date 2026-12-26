export const clips = {
  free: {time: 6, loop: true, next: 'buy'},
  buy: {time: 1.4, next: 'taken', look: .65},
  taken: {time: 6, loop: true, next: 'back'},
  back: {time: 1.4, next: 'free', look: .78}
};

function ease(t, a, b) {
  const x = Math.min(1, Math.max(0, (t-a)/(b-a)));
  return x*x*(3-2*x);
}
const show = x => Math.max(.001,x);

// Catch time, sideways drift, rise and fade time of each facet, from hooves to pennon.
const light = [
  [.03,-.21,1.32,1.23], [.05,.07,1.15,.99], [.11,.18,1.09,1.16], [.16,-.16,.84,.94],
  [.18,-.07,1.12,1.36], [.26,.17,.91,1.21], [.31,-.23,.65,.97], [.39,.09,.58,1.14],
  [.43,.18,.38,1.07], [.48,-.21,.23,.92]
];

export function pose(J, clip, t, s) {
  const buying = clip === 'buy', back = clip === 'back';
  const away = clip === 'taken' || buying && t >= .65 || back && t < .55;
  const leaves = buying ? ease(t,.65,1.11) : back ? 1-ease(t,.25,.55) : +away;
  J.wreath.scale.setScalar(show(leaves));

  // Switch the whole casting at the peak of the flash. Keep all four
  // sections rigid and let the weight settle about the planted hooves.
  const settle = back ? .055*(1-ease(t,.55,.81)) +
                        .018*(ease(t,.81,.97)-ease(t,.97,1.28)) : 0;
  J.feet.scale.setScalar(away ? .001 : 1-settle);
  if (clip === 'free' && t < 6) {
    const phase = t*Math.PI/3;
    J.pennon.rotation.y = .16*Math.sin(phase*3)+.07*Math.sin(phase*5);
    J.pennon.rotation.z = .061*Math.sin(phase*2)+.023*Math.sin(phase*5);
  }

  if (back) {
    const pulse = ease(t,.27,.55)-ease(t,.55,.81);
    J.gleam.scale.setScalar(show(ease(t,.41,.55)-ease(t,.55,.71)));
    for (let i=0; i<light.length; i++) {
      const j = J['ray'+i];
      j.scale.setScalar(show(pulse));
      j.position.z += (.22-j.position.z)*pulse;
    }
    return;
  }

  const flash = buying ? ease(t,.43,.65)-ease(t,.65,.78) : 0;
  J.gleam.scale.setScalar(buying ? show(ease(t,.57,.65)-ease(t,.65,.76)) : .001);
  for (let i=0; i<light.length; i++) {
    const j = J['ray'+i], [start,dx,dy,end] = light[i];
    const catchLight = ease(t,start,start+.16);
    if (!buying || t <= start || t >= end) {
      j.scale.setScalar(.001);
      continue;
    }
    const fly = ease(t,.65,end);
    const k = catchLight*(1-fly);
    j.scale.set(show(k*(1-.79*ease(fly,0,.32))),show(k),show(k*(1.14+.06*flash)));
    j.position.x += dx*fly;
    j.position.y += dy*fly - (i < 2 ? .23 : .12)*(1-catchLight);
    // Bring the facets in front of the darker bronze at the flash.
    j.position.z += ((i === 4 ? .22 : .27)-j.position.z)*flash;
    j.rotation.z = -dx*fly*1.6;
  }
}
