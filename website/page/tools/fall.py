"""The last fall of Old Barley at the end of his FIRST part (makeFall in view/change.js), and the cage that stays open in the last picture (mate.stays in view/band.js). After assemble.py, before film.py and min.mjs.
python3 -I tools/fall.py"""
import os
N=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/view/'
t=open(N+'change.js').read()
def rep(t,a,b):
    assert t.count(a)==1,(a,t.count(a)); return t.replace(a,b)
t=rep(t,"function wind(k, x, dir) {","function wind(k, x, dir, back = 14) {")
t=rep(t,"depth = -2 - 14 * ease(k, .295, .695)","depth = -2 - back * ease(k, .295, .695)")
t=rep(t,"export function makeEnding(scene, halo) {","""function makeFall(old, straps, light) {
  const J = old.J, start = pose(old), wind = sheaves(old.root.parent, straps[0].material), cut = ranges(old, n => /^(leg|shin|hoof)/.test(n) ? 3 : /^(mane|plate|tail)/.test(n) ? 2 : 0), cold = light.color.clone(), warm = new Color('#ffbe50'), spot = new Vector3();
  let active = null, yaw = 0, z = 0, from = 0, hurt = 0;
  return (b, bull, t, x, gone) => {
    if (!b.short || t < 0 || t >= 4.39) { if (active) { active = null; cut(9); wind(0, 0, 1); old.root.visible = false; old.root.position.set(0, 0, 0); old.root.rotation.set(0, 0, 0); old.root.scale.setScalar(1); resetRoller(old); light.intensity = 0; light.color.copy(cold); } return !!b.short; }
    if (active !== b) { active = b; const f = bull && bull.rest ? bull : null; if (f) { yaw = f.rig.rotation.y; z = f.rig.position.z; start.save(f.J); hurt = f.hurt.value; } else { yaw = b.face * .62; z = 0; kneel(J, 1.1, 2, b.face, true); start.save(J); hurt = 1; } from = b.x * .05; }
    const dir = b.face, g = .4 * ease(t, 0, 1.7) + .31 * ease(t, 1.5, 3.3), up = ease(t, 1.35, 3.25), leap = arc(t, .5, 1.5, 2.6);
    for (const r of straps) r.visible = false;
    start.put(); old.root.visible = g < .7; old.root.scale.setScalar(1 - .35 * up); old.root.position.set(mix(from, x, ease(t, .5, 2.9)), 0, z); old.flash.w = b.flash > 0 ? .5 : 0; old.hurt.value = hurt * (1 - ease(t, .25, 1.6));
    gather(old, g, dir, yaw, z, true); size(J.head, 1 - .9 * ease(g, .42, .69)); old.root.position.y = 8.6 * up + .9 * leap; old.root.position.z = mix(old.root.position.z, -.9, up); old.root.rotation.z = -dir * 6.283 * ease(t, .9, 3.3);
    if (old.root.rotation.z) { const h = 3 * old.root.scale.x, a = old.root.rotation.z, k = ease(t, .9, 1.5) * (1 - 0); old.root.position.x += Math.sin(a) * h * k; old.root.position.y += (1 - Math.cos(a)) * h * k; }
    cut(g > .66 ? 0 : g > .6 ? 2 : 3); wind(.225 + .455 * ease(t, .35, 3.5), mix(from, x, ease(t, .5, 2.4)), dir, 3);
    old.root.updateMatrixWorld(true); world(J.eye, spot); spot.lerp(v.set(x, 12, .6), ease(t, 2.6, 3.4)); light.position.copy(spot); light.position.z += 1.3; light.color.copy(cold).lerp(warm, ease(t, 1.6, 3.4)); light.intensity = (10 + 14 * ease(t, 2.4, 3.6)) * (1 - ease(t, 3.95, 4.39)); return true;
  };
}
export function makeEnding(scene, halo) {""")
t=rep(t,"return (b, giant, straps, light) => {\n        if (!gatePose","let fall;\n    return (b, giant, straps, light, old, bull) => {\n        if (!gatePose")
t=rep(t,"        if (fold)\n            fold(b, t, x, last === b && giant.root.visible);","        if (!fall && old && b.short)\n            fall = makeFall(old, straps, light);\n        const mine = fall?.(b, bull, t, x);\n        if (fold)\n            fold(b, mine ? -1 : t, x, last === b && giant.root.visible);")
open(N+'change.js','w').write(t)
t=open(N+'threshing.js').read()
t=rep(t,"exit = ending(b, giant, straps, eyeLight);","exit = ending(b, giant, straps, eyeLight, old, bull);")
import re
m=re.search(r'if \(exit\) \{\s*if \(roller\)\s*roller\.root\.visible = old\.root\.visible = false;',t); assert m
t=t.replace(m.group(0),'if (exit) { if (roller) { roller.root.visible = false; if (!b.short) old.root.visible = false; else behind(old.behind.value); }')
open(N+'threshing.js','w').write(t)
t=open(N+'band.js').read()
t=rep(t,"cage.root.visible = free < 1.6 && !LEVEL.odd;","cage.root.visible = (free < 1.6 || !!m.stays) && !LEVEL.odd;")
t=rep(t,"open: free, now","open: m.stays ? Math.min(free, .307) : free, now")
open(N+'band.js','w').write(t)
