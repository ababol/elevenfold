// Shooting stars: one crosses the clear sky every now and then, at most two at a time.
//   const s = shootingStars(T, group);  s.update(dt, on, (x, y, far) => Vector3)   the last argument turns a place in the picture (0..1 from the top left) into the world
const FAR = 745, REST = [5, 11]; // behind the moon and the castle; seconds between two of them
const between = ([a, b]) => a + Math.random() * (b - a);
export function shootingStars(T, group) {
  const V = new T.Vector3(), W = new T.Vector3(), all = [0, 1].map(() => {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, uniforms: {a: {value: 0}, thin: {value: .02}},
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float a,thin;void main(){float y=abs(u.y-.5)*2.,x=u.x;float tail=pow(max(0.,x/.94),2.6)*step(x,.94)*(1.-smoothstep(.12*x,.42*x+.02,y));
        vec2 d=vec2((x-.94)/thin,y);float head=exp(-dot(d,d)*7.);gl_FragColor=vec4((mix(vec3(.38,.58,1.),vec3(1.,.95,.84),x*x)*tail*1.5+vec3(1.5,1.42,1.25)*head)*a,1.);}`}));
    m.visible = false; m.frustumCulled = false; group.add(m); return {m, t: 9, wait: 1e9};
  });
  let next = 2.2, side = 0;
  // where they may start: the clear parts of the sky, never behind the name or the menu
  const paths = tall => tall ? [[.93, .215, -.30, .085], [.52, .248, .30, .07], [.97, .47, -.25, .07]] : [[.98, .03, -.33, .16], [.68, .385, -.245, .075], [.63, .045, .33, .10]];
  const start = (s, tall) => { const [x, y, dx, dy] = paths(tall)[side++ % 3]; s.x = x + (Math.random() - .5) * .04; s.y = y + (Math.random() - .5) * .03; s.dx = dx; s.dy = dy; s.t = 0; s.life = .85 + Math.random() * .35; };
  return {
    all, now(tall) { start(all[0], tall); },
    update(dt, on, tall, place) {
      if (on && (next -= dt) < 0) { start(all[0], tall); next = between(REST); if (Math.random() < .25) all[1].wait = .45; } if ((all[1].wait -= dt) < 0) { all[1].wait = 1e9; if (on) start(all[1], tall); }
      for (const s of all) {
        s.t += dt; const k = s.t / (s.life || 1); if (!(s.m.visible = k < 1)) continue;
        const go = 1 - (1 - k) * (1 - k) * .55 - .45 * (1 - k), long = Math.min(go, .72) * (1 - .35 * k); place(s.x + s.dx * go, s.y + s.dy * go, FAR, V); place(s.x + s.dx * (go - long), s.y + s.dy * (go - long), FAR, W);
        const len = V.distanceTo(W) + .01, wide = place.high * .0125; s.m.position.copy(V).lerp(W, .45); s.m.rotation.z = Math.atan2(V.y - W.y, V.x - W.x); s.m.scale.set(len / .94, wide, 1); s.m.material.uniforms.thin.value = wide / len * .5; s.m.material.uniforms.a.value = Math.min(1, k * 7) * (1 - k * k * k) * (on ? 1 : .4);
      }
    },
    end() { for (const s of all) { s.m.geometry.dispose(); s.m.material.dispose(); } },
  };
}
