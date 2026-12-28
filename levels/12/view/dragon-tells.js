// One clock per performance. The timer can stop at the key while flight catches up.
export const TELL = {starWarn: 1.1, fallWarn: 1.25, lowWarn: 1.3, come: 1.2};
const {sin, cos, exp, min, max, sqrt} = Math;
function ease(a, b, x) {
  const u = min(1, max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
const bell = x => exp(-x * x);
const pulse = (x, peak, end) => ease(0, peak, x) * (1 - ease(peak, end, x));
const ramp = (a, b, x) => min(1, max(0, (x - a) / (b - a)));
const step = .125, count = 140;

export function createTells() {
  const X = new Float64Array(count), Y = new Float64Array(count), Z = new Float64Array(count);
  for (let i = 1; i < count; i++) X[i] = -step * i;
  const head = {pitch: 0, yaw: 0, roll: 0, back: 0, up: 0};
  const turns = {crest: [0,0,0], eyeL: [0,0,0], eyeR: [0,0,0]};
  const whisk = [], fan = [], limbs = {};
  for (const side of ['L','R']) {
    for (let i = 1; i <= 4; i++) whisk.push(turns['whisker' + side + i] = [0,0,0]);
    for (const id of ['F'+side,'H'+side]) limbs['leg'+id] = ['leg'+id+'2','paw'+id,'claws'+id];
  }
  for (let i = 1; i <= 5; i++) fan.push(turns['tail'+i] = [0,0,0]);

  let kind = '', facing = 1, elapsed = 0, u = 0, shot = 9, thrown = 0;
  let previousShot = 9, lead = 0, stroke = 0;
  let release = 0, duration = 0, power = 0, stride = 0, strideTime = 0;
  let bossY = 160, room = 1, clearance = 0, star = 0, cat = 0, coil = 0, dive = 0, snap = 0, dip = 0;
  const tell = {age: 0, weight: 0, lock: 0, update, line, bend, leg, head, turns, jaw: 0, hold: 0, face: 1, lift: 0, pull: 0, trail: 0};

  function shake(s) {
    const a = elapsed - .61 - (17 - s) * .012;
    return pulse(a, .12, .51) * sin(32 * a) - .95 * pulse(a - .47, .08, .23);
  }

  // Integrate unit tangents, not a graph over screen X. Increasing s walks
  // backwards, positive pitch climbs towards the nose. One metre stays one metre.
  function draw() {
    const gather = ease(.08, .52, u), breath = sin(5 * elapsed);
    const phase = .65 - 1.5 * ease(.12, 1, u) - .12 * sin(3 * elapsed);
    for (let i = 1; i < count; i++) {
      const s = step * (i - .5);
      let pitch = 0, z = 0;
      if (kind === 'starWarn') {
        // Two opposing arcs. The forward thrust straightens the first one.
        const rise = .297 + .037 * gather;
        pitch = .06 + rise * (min(s, 4.35) - min(max(s - 4.35, 0), 5.65))
          + .55 * ramp(10, 15, s) + .032 * sin(breath + s * .4)
          - .093 * ease(4, 7, s) * (1 - ease(12, 16, s))
          - .155 * snap * (1 - ease(0, 9, s))
          - .024 * (pulse(shot - s * .012, .07, .23) + pulse(previousShot - s * .012, .07, .23));
      } else if (kind === 'fallWarn') {
        const reach = 3.05 + 5.15 * room;
        pitch = (.85 + .15 * gather) * (min(1.35, max(0, (s - 5.85 - 2.4*room) * .216)) - .68*(1-room)*ease(13,17,s)
          - min(1.29, max(0, (reach - s) * .244)))
          + .028 * sin(.35 * s - elapsed * 6) + .06 * shake(s);
      } else if (kind === 'lowWarn') {
        // Unwind the tail a beat behind the shoulders.
        const curl = .26 + .098 * gather;
        pitch = (.71 - .03 * dip + .04 * breath - .14 * min(s, 5.0)) * (1 - ease(.82, 1, u))
          - curl * min(6.6, max(0, s - 9 - 3.20*ease(204,72,bossY))) * (1 - .65 * ease(.65, 1, u));
      } else if (kind === 'come') {
        // Elliptical helix with the near shoulder rotating towards camera.
        const a = .49 * s + phase;
        z = -.51 * cos(a);
        pitch = Math.asin(.75 * sin(a) / sqrt(1 - z*z));
      }
      const d = step * sqrt(1 - z*z);
      X[i] = X[i-1] - facing * d * cos(pitch);
      Y[i] = Y[i-1] - d * sin(pitch);
      Z[i] = Z[i-1] + step * z;
    }
  }

  function line(s, out) {
    const x = s / step, i = Math.floor(x), f = x - i;
    out.x = X[i] + f * (X[i+1] - X[i]);
    out.y = Y[i] + f * (Y[i+1] - Y[i]);
    out.z = Z[i] + f * (Z[i+1] - Z[i]);
  }

  function update(b, dt, aim) {
    const mode = b.mode, w = TELL[mode];
    if (mode === 'roam' || mode === 'roar') {
      kind = ''; duration = strideTime = tell.lock = 0;
      shot = previousShot = 9;
    }
    tell.start = !!w && (mode !== kind || duration > 0);
    if (tell.start) {
      kind = mode; facing = aim || b.face || 1; thrown = elapsed = release = duration = 0; shot = previousShot = 9; lead = stroke = 0;
    }
    shot += dt; previousShot += dt;
    if (kind === 'starWarn' && b.thrown > thrown && (w || mode === 'idle')) {
      thrown = b.thrown; previousShot = shot; shot = 0; stroke = lead; lead = 0; // the last throw has already changed to idle
    }
    if (w) {
      elapsed += dt;
      u = thrown ? 1 : min(1, max(0, 1 - b.t / w));
      // lowPass ends at rule y=262. Keep the crouch on a late approach.
      if (mode === 'lowWarn') u = min(u, .80 + .20 * ramp(216, 262, b.y ?? 262));
    } else if (kind) {
      if (mode === 'low' || mode === 'cross') u = 1;
      if (!duration) duration = mode === 'low' ? .19 : mode === 'cross' ? .25 : mode === 'roar' ? .45 : .62;
      release += dt;
      if (mode === 'idle' || mode === 'low' || mode === 'cross') elapsed += dt;
    }
    const charge = ease(0, .43, elapsed);
    bossY = b.y ?? 160;
    room = ease(68, 153, bossY);
    tell.age = elapsed;
    power = charge * (duration ? 1 - ease(kind === 'starWarn' && mode === 'idle' ? .14 : 0, duration, release) : 1);
    tell.hold = power;
    tell.face = facing;
    if (mode === 'low') strideTime = min(.19, strideTime + dt);
    else strideTime = max(0, strideTime - dt);
    stride = ease(0, .19, strideTime);
    clearance = stride * ease(258, 284, b.y ?? 284);
    star = kind === 'starWarn' ? power : 0;
    cat = kind === 'fallWarn' ? power : 0;
    coil = kind === 'lowWarn' ? power : 0;
    dive = kind === 'come' ? power : 0;
    // A held approach has no reliable deadline. Only lead the beat once
    // we have arrived. Otherwise launch the same stroke on the throw.
    if (mode === 'starWarn' && b.t > 0 && b.t < .055 && !b.way?.length) {
      lead = min(.055 - b.t, lead + dt);
    } else lead = max(0, lead - dt);
    snap = max(pulse(shot + stroke, .063, .19), ease(0, .063, lead));
    dip = pulse(u - .64, .19, .36);
    if (power) draw();
    // Discard the old hairpin as new track comes in, starting at the nose.
    if (w) {
      tell.trail = 0;
    } else {
      tell.trail = min(4, tell.trail + dt);
    }

    if (mode === 'low' || mode === 'cross') tell.lock = 1;
    else if (w) tell.lock = 0;
    else tell.lock = max(0, tell.lock - 3 * dt);
    const rattle = shake(0), spread = ease(.45, .95, u);
    tell.lift = star * (.73 - .62 * snap) - cat * 1.36
      + coil * (1.24 - .43 * dip) * (1 - ease(.82, 1, u)) + .78 * max(clearance, .57 * stride) - .97 * dive * ease(165, 88, b.y ?? 165);
    tell.pull = star * (.48 - .86 * snap) + coil * (.26 + .48 * dip) * (1 - ease(.84, 1, u));
    tell.cross = mode === 'cross';
    tell.pass = mode === 'low' || mode === 'cross';
    tell.rush = stride;
    tell.dive = kind === 'come';
    tell.casting = !!w;
    head.pitch = star * (.40 + .07 * snap) - cat * (.22 * room + .08 * rattle + .21*(1-room))
      + coil * (.29 - .48 * ease(.8, 1, u)) + .10 * dive - .54 * max(clearance, .65 * stride);
    head.roll = facing * (.16 * cat * rattle - .14 * dive + .56*cat*(1-room));
    head.yaw = -facing * (.15 * dive + .18 * cat * rattle - .10 * cat * (1-room));
    tell.weight = min(1, power + stride);
    tell.jaw = star * (.22 + .78 * spread - .55 * snap) + cat * (.35 + .21*rattle)
      + coil * (.72 - .58*ease(.83,1,u)) + dive * .18 + .02 * stride;
    turns.crest[0] = .14 * cat + star * (.07 - .12 * snap) - .08 * (dive + stride);
    turns.eyeR[1] = .08 * star - .065 * dive;
    turns.eyeL[1] = -turns.eyeR[1];
    for (let i = 0; i < 8; i++) {
      const j = i % 4, side = i < 4 ? 1 : -1;
      const a = elapsed * 6 - j * .8 + side * .65;
      whisk[i][0] = -.12 * cat + .09 * dive + .12 * stride + star * (.10 * pulse(shot - j*.016, .06, .18) - .06) + .035 * power * sin(a);
      whisk[i][1] = side * (.14 * dive + .1 * coil + .08 * cat + .16 * stride) + .08 * cat * rattle;
      whisk[i][2] = side * (.08 * cat - .07 * dive + .09 * stride);
    }
    fan[0][0] = .29 * coil - .18 * cat + .16 * star * sin(5 * elapsed - 1);
    fan[0][1] = .23 * cat * shake(17) + .2 * dive * sin(4 * elapsed);
    fan[0][2] = .21 * dive;
    for (let i = 1; i < 5; i++) fan[i][0] = (i%2 ? 1 : -1) * (i < 3 ? .18 : .36) * (cat + .95 * coil + .4 * star);
    if (kind && duration && release >= duration) {
      kind = '';
      for (let i = 1; i < count; i++) {
        X[i] = -facing * step * i; Y[i] = Z[i] = 0;
      }
    }
  }

  function bend(s, out) {
    const a = shake(s);
    // The shoulders skim above the deck while the eye stays on its hit path.
    out.up = cat * .10 * a + clearance * 1.28 * ease(0, 4.45, s);
    out.side = cat * .34 * a;
    out.along = 0;
    out.roll = facing * (cat * ((.64-.42*(1-room)*(1-ease(3,8,s))) * a + 1.20*(1-room)*(1-.26*ease(.3,3,s))*(1-ease(5,11,s))) + dive * 1.38 * sin(elapsed * 3.2 - s * .38) * ease(0, 4, s));
    const throat = bell((s - (7 - 6.2 * ease(.23, .95, u))) / 1.65);
    out.size = 1 + star * (.52 * throat * (1 - .9 * snap) + .10 * (bell((s - shot * 41) / 2) * ease(0,.045,shot) + bell((s - previousShot * 41) / 2)));
  }

  function leg(J, name, {front, right, ph}) {
    const weight = tell.weight;
    if (!weight) return;
    const sign = right ? -1 : 1, a = sin(ph), b = sin(ph - 1), names = limbs[name];
    const limb = J[name], elbow = J[names[0]].rotation, paw = J[names[1]].rotation, claw = J[names[2]].rotation;
    // Undo FILES.leg in reverse order, then blend in the reach about local X.
    limb.rotateZ(-sign * .06 * b);
    const reach = min(1, coil + stride);
    const run = stride + coil * ease(.67, .835, u), set = reach - run;
    const shoulder = front ? (-.81 + .16 * sign) * set + (-1.78 + .04 * sign) * run + .44 * star + .34 * dive - .28 * cat :
      .5 * run - .85 * set + .51 * star + .45 * dive + .24 * cat;
    limb.rotateX(shoulder - weight * (front ? .05 + .38 * a : -.1 + .36 * a));
    limb.rotateZ(sign * (.06 * b * (1 - weight) + .12 * (reach + cat) + .04 * star));
    elbow.x = elbow.x * (1 - weight) + (front ? .45 * set + .48 * run + .50 * star : .67 * reach) + .33 * dive;
    paw.x = paw.x * (1 - weight) + (front ? .35 * set + .49 * run + .84 * star : -.48 * reach) + .35 * cat;
    claw.x = claw.x * (1 - weight) - .14 * reach + .32 * star + .1 * dive;
  }
  return tell;
}

// Renderer adapter. The hook supplies Three and fills in the flight samples.
// The animation and its timing can still run independently of the renderer.
export function createSpine(T, N) {
  const V = () => new T.Vector3(), a = V(), b = V(), c = V(), neck = V(), oldBase = V(), delta = V();
  const turn = new T.Quaternion(), rot = new T.Quaternion(), angles = new T.Euler();
  const shape = {}, off = {};
  const line = Array.from({length:N}, () => ({
    p: V(), t: V(), up: V(), start: V(), target: V(), path: V(), pathUp: V(),
    normal: V(), size: 1, roll: 0
  }));
  let active = false, mirror = 1, distance = 0, casting = false, settle = 0;

  // Separate distance and bending energy. Share the correction between both
  // neighbours so a change at the neck never gets multiplied by 33.
  function relax(gap, strength) {
    for (let it = 0; it < 28; it++) {
      for (let i = 1; i < N; i++) {
        const p = line[i-1].p, q = line[i].p;
        a.subVectors(q,p);
        const length = a.length();
        if (length < 1e-6) continue;
        a.multiplyScalar((length-gap)/length * (i===1 ? .9 : .49));
        if (i>1) p.add(a);
        q.sub(a);
      }
      if (it>=23) continue;
      for (let i = 1; i < N-1; i++) {
        const p = line[i-1].p, q = line[i].p, r = line[i+1].p;
        a.addVectors(p,r).addScaledVector(q,-2);
        const d = a.length();
        if (d > .11) {
          a.multiplyScalar(strength*.115*(1-.11/d));
          if(i>1) p.sub(a);
          q.addScaledVector(a,2);
          r.sub(a);
        }
      }
    }
  }

  function solve(tell, base, eye, gap, dt, sleeping) {
    if (sleeping) active = casting = false;
    const {hold, age, trail, head:h} = tell;
    delta.subVectors(base,oldBase);
    if (tell.start) {
      active = true; settle = 0;
      // If the ring lies behind the approach, keep the wave travelling into
      // the turn. The dive will bring the head round first.
      mirror = tell.dive && (line[N-1].p.x - line[0].p.x)*tell.face > 0 ? -1 : 1;
      for (let i=0;i<N;i++) line[i].start.subVectors(line[i].p,oldBase);
    }
    if (casting && !tell.casting) {
      distance = 0;
      for(let i=0;i<N;i++) line[i].start.copy(line[i].p);
    }
    casting = tell.casting;
    if (!casting) distance += Math.hypot(delta.x,delta.y);
    oldBase.copy(base);
    const face = tell.face*mirror;
    rot.setFromEuler(angles.set(h.pitch, mirror*h.yaw, mirror*h.roll, 'YXZ'));
    const entry = ease(0,.485,age);
    const flight = tell.rush;
    const draw = tell.casting ? 1 : hold;
    const influence = max(draw,flight);
    // After fresh track replaces the full body, fade out the spring solver
    // and its eye correction too. Keep contact pinned through the whole pass.
    if (active && !casting && !tell.pass && distance > (N-1)*gap + 2.2) {
      let clear = true;
      for (let i=2;i<N;i++) {
        if (a.addVectors(line[i].path,line[i-2].path).addScaledVector(line[i-1].path,-2).lengthSq() > .06) {
          clear = false;
          break;
        }
      }
      settle = max(0, settle + (clear ? dt : -dt));
    }
    const free = ease(0, 1.25, settle);
    const pin = (.69 + .31*tell.lock)*(1-free);

    const guide = tell.cross && mirror === 1 ? 1 - ease(.52, 1.25, trail) : 0;
    const bank = tell.cross && mirror < 0 ? pulse(trail, .65, 1.8) : 0;

    if (active) {
      tell.line(.125,shape);
      const pitch = Math.atan2(-shape.y, -shape.x*tell.face)*draw - h.pitch;
      neck.set(-face*eye*cos(pitch)-face*tell.pull, -eye*sin(pitch)+tell.lift,0);
    }
    for (let i=0;i<N;i++) {
      const q = line[i], s = gap*i;
      tell.bend(s,off); q.size=off.size; q.roll=off.roll*mirror;
      if (!active) {
        q.p.copy(q.path); q.normal.copy(q.pathUp);
        continue;
      }
      tell.line(s,shape);
      q.target.set(mirror*shape.x,shape.y,shape.z);
      if (flight) q.target.lerp(a.set(-face*s,.04*s,0),flight);
      q.target.add(neck);
      q.target.y += off.up;
      q.target.z -= face*off.side;
      q.target.add(base);
      if (casting) {
        q.target.lerp(a.copy(q.start).add(base),1-entry);
        // Roll the initially reversed neck into depth as it straightens.
        q.target.z -= 1.45*sin(Math.PI*entry)*ease(0,2,s)*(1-ease(2,7,s));
        const cushion = ease(0, .8, s)*(1-ease(3.5, 6, s))*(1-ease(.40,.58,age));
        q.p.lerp(q.target, 1-cushion*exp(-dt*35));
      } else {
        // Lay new track into the released curve, starting at the head.
        const x = max(0, (s-distance)/gap), j = min(N-2,Math.floor(x));
        a.lerpVectors(line[j].start,line[j+1].start,x-j);
        b.copy(q.path).addScaledVector(c.subVectors(base,line[0].path),pin);
        a.lerp(b, ease(-2.2,2.2,distance-s));
        if(tell.pass) a.y += tell.lift;
        if (bank) {
          // A reversing dive rounds the far side of the helix.
          a.z -= bank*6*ease(0,9,s);
          a.x += bank*face*2*ease(0,6,s);
        }
        if (guide) {
          b.set(-face*s*.94,s*.325,0).add(base);
          a.lerp(b,guide);
        }
        const k = ease(0, tell.pass ? .20 : .54, trail);
        if (!i) {
          a.copy(q.path).lerp(base,pin);
          if(tell.pass) a.y += tell.lift;
          q.p.copy(q.target).lerp(a,k*(1-flight));
        } else {
          q.target.lerp(a, 1-influence);
          q.target.z -= 1.6*pulse(trail,.38,.82)*ease(0,2,s)*(1-ease(3,8,s))*(1-flight);
          q.p.addScaledVector(delta,flight + .55*guide);
          const time = .12 + .053*q.p.distanceTo(q.target);
          q.p.lerp(q.target,1-exp(-dt/time) * (1-free*ease(1.0, .08, q.p.distanceTo(q.target))));
        }
      }
    }
    if (active) {
      // Hand off only on an unfolded track, when all stations have arrived.
      if (free === 1) {
        active = false;
        for (let i=1;i<N;i++) {
          const q = line[i];
          if (q.p.distanceToSquared(q.path) > .0001 ||
              Math.abs(q.path.distanceTo(line[i-1].path) - gap) > .08) {
            active = true;
            break;
          }
        }
      }
      if (active) relax(gap, casting ? ease(0, .14, age) : 1);
    }
    for(let i=0;i<N;i++) {
      const q=line[i];
      a.subVectors(line[max(0,i-1)].p,line[min(i+1,N-1)].p).normalize();
      if(active) {
        turn.setFromUnitVectors(q.t,a);
        q.normal.applyQuaternion(turn);
        b.set(-face*a.y,face*a.x,0).normalize().lerp(q.pathUp,1-entry*influence);
        b.addScaledVector(a,-a.dot(b)).normalize();
        const angle=Math.atan2(c.crossVectors(q.normal,b).dot(a),q.normal.dot(b));
        q.normal.applyAxisAngle(a,angle*(1-(1-free)*exp(-dt*13)));
      }
      q.t.copy(a);
      q.normal.addScaledVector(a,-q.normal.dot(a)).normalize();
      q.up.copy(q.normal).applyAxisAngle(a,q.roll);
    }
    return rot;
  }
  return {line, solve, relax};
}
