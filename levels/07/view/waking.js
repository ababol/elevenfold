import * as T from 'three';
import {smooth, X} from './kit.js';
import {wakeOf} from './wake.js';
const beat = (t,a,b,c) => smooth(a,b,t)*(1-smooth(b,c,t));
const {sin, cos, PI} = Math;
// Nape to bell. The far bank rolls over into a low fold beside the city.
// Hold the turn at 27.5 between two equal half links, clear of the low mirror.
const bed = [
  [0,9.14,3.37,-.35], [3,11.46,2.8,-2.36], [6,11.1,1.7,-5.14],
  [9,8.64,1.41,-6.79], [13,4.74,1.46,-7.28], [18,-.36,2.1,-7.21],
  [23,-5.73,3.8,-6.72], [26,-8.49,4.14,-4.98],
  [27,-9.22,3.78,-3.83], [28,-9.28,3.22,-2.97],
  [30,-8.1,2,-1.69], [33,-5.3,1.36,-1.06], [38,-.75,1.2,-.54],
  [43,3.76,1.13,-.35], [46,6.48,1.47,-.25]
];

export function makeWaking(f, serpent, crest) {
  const J = f.J, bones = Array.from({length:46}, (_,i) => J['bone'+i]);
  const points = bed.map(p => new T.Vector3().fromArray(p,1));
  const curve = new T.CatmullRomCurve3(points);
  const rest = Array.from({length:47}, (_,i) => {
    const k = bed.findIndex(p => p[0] >= i);
    return curve.getPoint(k ? (k-1+(i-bed[k-1][0])/(bed[k][0]-bed[k-1][0]))/(bed.length-1) : 0);
  });
  // Capture the solver's first guard once, in local space. Interpolate the
  // shared ends of the bones so even the fast tear-off can't expose a seam.
  const guard = serpent.reset({mode:'guard', length:99, t:99, phase:1, ringY:(312-RING_Y)*.05});
  const ready = [guard.head.position.clone()];
  for (const j of guard.bones) ready.push(j.position.clone().multiplyScalar(2).sub(ready.at(-1)));
  const face = guard.head.quaternion.clone(), bell = guard.tail.quaternion.clone();
  const idleCrest = guard.crest, idleJaw = guard.jaw;
  const path = rest.map(p => p.clone());
  const a = new T.Vector3(), up = new T.Vector3(), side = new T.Vector3(), m = new T.Matrix4();
  const tongue = J.tongue.position.z;
  const {pulse,eyes} = sunlight(f), fall = rubble(f.root);
  const last = {mode:'roam',lit:0};
  let active = false;
  function waking(b, now) {
    active = true;
    const w = wakeOf(b), x = X(b.x);
    const rising = !w.asleep, u = rising ? (b.woke == null ? b.len-b.t : w.up) : 0;
    const phase = (now-u)*PI/2;
    // The rules drain a broken beam at .25 per second. Advance only
    // the last struck wave while the persistent tension follows lit down.
    last.lit = b.beamPeak || 0;
    const cut = w.asleep && last.lit>w.lit;
    const hit = cut ? wakeOf(last) : w, n = hit.knocks;
    const t = rising ? u : hit.since+(cut ? 4*(last.lit-w.lit) : 0);
    const step = n<3 ? .022 : n===3 ? .011 : .007;
    const snap = smooth(.18,.235,u), guard = smooth(1.42,2.27,u);
    const tear = beat(u,.205,.69,1.64), thrust = beat(u,.63,1.22,2.23);
    const shout = smooth(.255,.56,u)*(1-guard);
    const strength = n===1 ? .7 : n===2 ? .89 : 1.18;
    const arrive = t-27*step;
    const clack = n===2 ? beat(arrive,0,.115,.245) : 0;
    const stir = n===3 ? beat(arrive,0,.13,.68) : 0;
    const flicker = rising ? (1-EYE.knocks[2])*EYE.wake-27*.011 : arrive;
    const spark = n>=3 ? smooth(.81,.85,w.lit)*smooth(0,.068,flicker)*(.75+.25*cos(21*flicker)) : 0;
    const tense = .08*smooth(.24,.33,w.lit)+.22*smooth(.5,.7,w.lit)+.7*smooth(.76,.91,w.lit);
    pulse.set(t,step,strength,n===1 ? 15 : -3);
    const blaze = snap*(1+7*(1-smooth(.44,1.38,u)));
    eyes.set(spark*2.35*(1-snap)+blaze,blaze);
    fall(x,rising ? u-.23 : n===2 ? arrive+.01 : -1,rising);
    f.root.position.y = 0;
    f.scowl = .42;
    J.skull.scale.setScalar(1);
    J.rattle.scale.setScalar(1);
    // The impact pivots about the face of the struck bone. The delayed
    // knockback has a longer tail than the short flash of travelling light.
    for (let i=0; i<=46; i++) {
      const v = path[i].copy(rest[i]), air = sin(phase+.155*i);
      const dist = Math.abs(i-27.5), free = smooth(.5,3.8,dist);
      const age = t-dist*step;
      const push = strength*(rising ? smooth(2,20,i) : 1)*(i>28 ? .26 : 1)*(n===1 ? smooth(12,18,i) : 1);
      const jump = push*beat(age,0,.066,.38);
      v.x += x + free*jump*.25*sin(24*age);
      v.y += free*((.085+.26*smooth(5,18,i)*(1-smooth(21,27,i)))*air
        + jump*(.66+.23*cos(24*age)) + tense*(.27+.54*smooth(9,24,i)));
      v.y += (1-smooth(1,8,i))*(.86*clack+1.12*stir+.18*tense);
      v.z += free*jump*.38;
      if (rising) {
        const neck = 1-smooth(0,12,i), loop = smooth(17,34,i), tip = smooth(35,46,i);
        const lag = .15*smooth(0,12,i)+.21*loop+.22*tip;
        const rise = smooth(.205+lag,.81+lag+.24*tip,u);
        v.x += (x+ready[i].x-v.x)*rise + neck*(1.22*tear-1.12*thrust);
        v.y += (ready[i].y-v.y)*rise + neck*(4.35*tear+2.12*thrust)
          + loop*beat(u,.6+lag,.96+lag,1.84+lag*.45)*1.12;
        v.z += (ready[i].z-v.z)*rise+neck*(1.25*tear+1.93*thrust)
          - tip*beat(u,.51,1.22,2.21)*3.6;
      }
    }
    const lift = smooth(.32,1.56,u);
    for (let i=0; i<46; i++) {
      const j = bones[i], air = sin(phase+.155*(i+.5));
      j.position.lerpVectors(path[i],path[i+1],.5);
      a.subVectors(path[i],path[i+1]);
      const len = a.length();
      a.normalize();
      up.set(0,0,1).cross(a).normalize();
      side.crossVectors(up,a);
      j.quaternion.setFromRotationMatrix(m.makeBasis(side,up,a));
      const age = t-Math.abs(i-27)*step;
      const shock = strength*beat(age,0,.045,.29)*(n===1 ? smooth(12,18,i) : 1);
      const spines = rising ? 1 : n===3 ? smooth(0,.085,age)*smooth(.76,.815,w.lit) : 0;
      j.rotateZ(PI*smooth(20-3*lift,30-lift,i)+(.77+.18*air)*(1-spines)+.62*shock*sin(age*34));
      j.scale.set(1+.05*air*(1-lift),1+(-.12+.08*air+.21*shock+.17*spines)*(1-lift),len);
    }
    J.skull.position.copy(path[0]);
    const nod = .157-.01*sin(phase)-.29*clack-.32*stir-.092*tense;
    J.skull.rotation.set(nod-.45*tear+.11*thrust,-1.34+.42*tear-.18*thrust,-.16+.2*tear,'YXZ');
    J.skull.quaternion.slerp(face,guard);
    J.rattle.position.copy(path[46]);
    J.rattle.quaternion.copy(bones[45].quaternion).slerp(bell,smooth(1.65,2.27,u));
    const jaw = J.jaw.rotation.x = (-.29+.59*clack+.18*stir)*(1-guard)+1.12*shout+idleJaw*guard;
    J.tongue.position.z = tongue + Math.max(0,sin(now*2.6)-.8)*3.5*Math.min(1,Math.max(0,jaw)*3);
    J.tongue.rotation.x = -.19*Math.min(1,Math.max(0,jaw)*2);
    const lid = (1-snap)+.42*guard, fan = shout+idleCrest*guard;
    J.lidL.rotation.z = -2.12*lid+1.21*spark*(1-snap);
    J.lidR.rotation.z = 2.12*lid;
    J.brow.rotation.x = .085*fan-.04*lid;
    for (let i=0; i<4; i++) {
      const open = smooth(.32+i*.052,.62+i*.052,u)*(1-guard)+idleCrest*guard;
      J['crest'+i].rotation.x = crest[i][0]+(crest[i][1]-crest[i][0])*open;
      J['bead'+i].rotation.set(.23*beat(u,1.21,1.6,2.24)*sin(21*u-i),
        .055*sin(phase-i*.27)*(1-guard),0);
    }
  }
  waking.clear = () => {
    if (!active) return;
    active = false;
    J.tongue.position.z = tongue;
    for (let i=0; i<4; i++) J['bead'+i].rotation.set(0,0,0);
    pulse.set(0,0,0,0);
    eyes.set(1,1);
    fall(0,-1,false);
  };
  return waking;
}

// Colour the actual struck vertebrae, including their far faces. The crown
// transition wraps this same material later. Zero restores the original paint.
function sunlight(f) {
  const pulse = {value:new T.Vector4()}, eyes = {value:new T.Vector2(1,1)};
  const id = name => f.joints.findIndex(j => j.name === name).toFixed(1);
  const mat = f.mesh.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key+'SunBones';
  mat.onBeforeCompile = (s, renderer) => {
    compile.call(mat,s,renderer);
    s.uniforms.sunPulse = pulse;
    s.uniforms.sockets = eyes;
    s.vertexShader = 'uniform vec4 sunPulse; uniform vec2 sockets; flat varying float warmth;\n'+s.vertexShader.replace(
      '#include <skinning_vertex>', `#include <skinning_vertex>
      float link = floor((_kj.y-${id('bone0')})/(${id('bone1')}-${id('bone0')}));
      warmth = 0.;
      if(link>=0. && link<=27.) {
        float age = sunPulse.x-(27.-link)*sunPulse.y;
        warmth = smoothstep(0.,.024,age)*(1.-smoothstep(.026,.079+sunPulse.y*3.,age))*sunPulse.z
          *smoothstep(sunPulse.w-3.,sunPulse.w+2.,link);
      }
      // Only the two irises use glow paint. Pick the near side in bind space.
      if(vK==13.) vColor.rgb *= position.x>0. ? sockets.x : sockets.y;
      if(_kj.y<${id('bone0')} && sockets.y>1.) {
        float d = length(vec3(abs(position.x),position.yz)-vec3(1.1,.95,1.6));
        warmth = (sockets.y-1.)*.22*(1.-smoothstep(.6,1.65,d));
      }`);
    s.fragmentShader = 'flat varying float warmth;\n'+s.fragmentShader.replace(
      '#include <opaque_fragment>', `#include <opaque_fragment>
      gl_FragColor.rgb += warmth*(vec3(.39,.18,.035)+diffuseColor.rgb*vec3(3.1,2.1,1.3));`);
  };
  return {pulse:pulse.value, eyes:eyes.value};
}

// A single batch of angular stone chips and broader flakes of pale dust.
// Each flight is sampled directly, including when a frame is skipped.
function rubble(root) {
  const grit = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 28);
  const piece = new T.Object3D(), tint = new T.Color();
  grit.frustumCulled = grit.visible = false;
  for (let i=0; i<28; i++) grit.setColorAt(i,tint.set([0xffdb94,0x8e5545,0xe29d63,0xffefbf][i%4]));
  root.add(grit);
  return function fall(x, t, big) {
    const n = big ? 28 : 8;
    grit.visible = false;
    if (t<0 || t>1.75) return;
    let count = 0;
    for (let i=0; i<n; i++) {
      const loose = i>=10, delay = loose ? .39+(i%9)*.043 : i*.012;
      const age = t-delay;
      if (age<=0 || age>.88) continue;
      const fan = sin(i*14.1), flake = i%2===0;
      const y = (loose ? 3.8+(i%9)*.4 : (big ? 5.06 : 5.44)+delay*6) + age*((big?3:.5)+2*fan-17*age);
      if (y<.08) continue;
      const start = loose ? -9+(i%9)*1.41+(i>=19?.6:0) : 7.65;
      piece.position.set(x+start+age*(fan*(big?4.6:3.1)-2.6), y, loose ? -.55+cos(i*3.2) : 2.15+age);
      piece.rotation.set(fan+age*7,i,age*9);
      const size = (flake?.26:.17)*(big?1.48:1.03)*smooth(0,.045,age)*(1-smooth(.3,.86,age));
      piece.scale.set(size*(flake?1.7:1),size,size*.63);
      piece.updateMatrix();
      grit.setMatrixAt(count++,piece.matrix);
    }
    grit.visible = count>0;
    grit.count = count;
    if (count) grit.instanceMatrix.needsUpdate = true;
  };
}
