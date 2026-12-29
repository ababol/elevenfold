// The zeppelin's own places, in its metres (nose to +z, y up, origin under the middle of the keel): where it docks, the sill of the door (local -x side), and where Sella stands on the prow [x, y, z, yaw].
export const DOCK = {x: 2.15, y: 2.64, z: -8.4, yaw: Math.PI / 2, pitch: 0, roll: 0}, DOOR = [-3, 3.36, -0.65], RAIL = [0, 3.95, 8.6, 0];

const PI = Math.PI, sin = Math.sin;
function ease(lo, hi, x) {
  const u = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return u * u * (3 - 2 * u);
}

export function pose(J, {t, power = 0, speed = 0, rudder = 0, climb = 0, door = 0, ropes = 0, spin, still}) {
  // The host gives the air effect the film sample alone, without the motion preference.
  J.base.userData.still = still;
  const idle = still ? 0 : 1, wind = idle * (0.45 + speed * 0.55);
  const blur = ease(.4, .75, power);
  const lift = (1 - speed) * (.25 + .75 * power) * (1 - .84 * door);
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'L' : 'R';
    for (const tag of ['F', 'A']) {
      const n = side + tag, aft = tag === 'A';
      const correction = idle * (.019 * sin(1.7 * t + sign + (aft ? .8 : 0)) + .011 * sin(t * 2.4));
      J['pod' + n].rotation.x = -.52 * lift - .13 * climb - correction;
      J['fan' + n].rotation.z = sign * 2 * PI * (still ? .035 * t : spin ?? .39 * t);
      J['fan' + n].scale.setScalar(1 - .84 * ease(.78, 1, blur));
      J['disc' + n].scale.setScalar(.06 + .94 * blur);
      J['petals' + n].scale.z = .5 + .85 * power + idle * .035 * sin(3 * t + sign);
    }
    const breath = idle * .035 * sin(t * 1.33 + sign * .32);
    J['rudder' + side].rotation.y = .22 * rudder + sign * breath;
    J['elevator' + side].rotation.x = -.21 * climb + .065 * speed + breath;
    J['wing' + side].rotation.z = -sign * (.36 * ease(.12, .95, speed) + breath);
    J['flag' + side].rotation.y = wind * (.14 * sin(3.1 * t + sign) + .065 * sin(t * 5));
    J['flag' + side].rotation.x = .085 * speed + wind * .05 * sin(t * 3.6 + sign);
    J['cap' + side].rotation.x = -.25 - power * .81 + breath;
    J['hook' + side].rotation.z = 1.35 * (1 - Math.max(ropes, ease(.05, .6, door)));
  }
  J.pennant.rotation.y = wind * .16 * sin(3.9 * t);
  J.door.position.z -= 1.19 * ease(.05, .77, door);
  // Two equal leaves travel together. The second hinge is below the treads.
  const down = ease(0, .87, door);
  J.bridge.rotation.z = -PI * .5 * (1 - down);
  J.outer.rotation.z = PI * (1 - down);
  J.rail0.scale.y = J.rail1.scale.y = .04 + .96 * ease(.6, 1, door);
  // Sill to quay is 3.20 m at DOCK. Slide the last 10 cm out of the outer tread.
  const tucked = 1 - ease(.87, 1, door);
  J.threshold.position.x += .107 * tucked;
  J.threshold.position.y -= .042 * tucked;
  J.bell.rotation.x = idle * .59 * sin(26 * (door - .8)) * ease(.71, .84, door) * (1 - ease(.87, 1, door));
}

// Above the garden mist the ship is still visible from the castle. Compress
// only its far fog depth, leaving the garden's light, finish and near haze intact.
function highAir(rig) {
  for (const mesh of rig.children) {
    if (!mesh.isSkinnedMesh) continue;
    const m = mesh.material, compile = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + '-zeppelinMist';
    m.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>', `
        #include <fog_vertex>
        #ifdef USE_FOG
          float aboveMist = max(0., vFogDepth - 56.);
          vFogDepth -= aboveMist * aboveMist / (aboveMist + 96.);
        #endif
      `);
    };
    m.needsUpdate = true;
  }
}

// One batch of soft quads. Each has a centre and a half-axis in ship space.
// Project the axis before expanding the width so the vapour can be seen end-on.
export function makeAir(T) {
  const group = new T.Group(), geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3));
  geo.setIndex([0,1,2, 0,2,3]);
  function buffer(name, size) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(size * 32), size);
    attr.setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, attr);
    return attr;
  }
  const center = buffer('center', 3), axis = buffer('axis', 4), tint = buffer('tint', 4);
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 center;
      attribute vec4 axis, tint;
      varying vec2 uv0;
      varying vec4 color0;
      void main() {
        vec4 c = modelViewMatrix * vec4(center, 1.);
        vec3 a = mat3(modelViewMatrix) * axis.xyz;
        vec2 v = a.xy + c.xy * a.z / max(.1,-c.z);
        vec2 d = length(v) > .0001 ? normalize(v) : vec2(1.,0.);
        uv0 = position.xy;
        c.xy += a.xy * uv0.x + (d * uv0.x + vec2(-d.y,d.x) * uv0.y) * axis.w;
        c.z += uv0.x * a.z;
        gl_Position = projectionMatrix * c;
        float grazing = axis.w < .1 ? smoothstep(.08,.72,length(v) / max(.001,length(a))) : 1.;
        color0 = tint * vec4(1.,1.,1.,grazing * (1. - smoothstep(48.,185.,-c.z)));
      }`,
    fragmentShader: `
      varying vec2 uv0;
      varying vec4 color0;
      void main() {
        float a = max(0., 1. - dot(uv0, uv0));
        gl_FragColor = vec4(color0.rgb, color0.a * a*a*a);
      }`
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  group.add(mesh);
  const p = new T.Vector3(), d = new T.Vector3(), origin = new T.Vector3();
  let base, count;
  function wisp(x,y,z, dx,dy,dz, width, r,g,b, alpha) {
    center.setXYZ(count, x,y,z);
    axis.setXYZW(count, dx,dy,dz,width);
    tint.setXYZW(count++, r,g,b,alpha);
  }
  function update(now, {speed = 0, power = 0}) {
    if (!base) {
      base = group.parent?.getObjectByName('base');
      if (!base) return;
      highAir(base.parent);
    }
    count = 0;
    const still = base.userData.still;
    const wake = still ? 0 : ease(.6, 1, speed);
    for (const sign of [-1,1]) {
      const side = sign < 0 ? 'L' : 'R';
      for (const tag of ['F','A']) {
        const joint = base.getObjectByName('petals' + side + tag), pod = joint.parent;
        const radius = tag === 'F' ? 1.53 : 1.22;
        origin.copy(joint.position).applyQuaternion(pod.quaternion).add(pod.position);
        d.set(0,0,-1).applyQuaternion(pod.quaternion);
        p.copy(origin).addScaledVector(d, radius * .24);
        wisp(p.x,p.y,p.z, 0,0,0, radius*.86, 1,.42,.11, .13 + power*.53);
        if (wake) {
          p.addScaledVector(d, 1.18);
          wisp(p.x,p.y,p.z, d.x*2,d.y*2,d.z*2, radius*.53, 1,.64,.27, .16*wake);
        }
      }
      if (still) continue;
      for (let i=0; i<10; i++) {
        const u = (now*.51 + i*.1 + sign*.17 + 1) % 1;
        const wave = sin(6*u - now*2.35 + sign);
        wisp(sign*(.71 + u*.23*wave), 7.89 + (2.31-speed)*u + .12*u*wave,
          -6.08 - u*u*(1.15 + 5.2*speed), 0,.15,-speed*.64*u,
          .24 + .88*u, .92,1,.91, (.062+.088*power)*sin(PI*u)*(1-u*.72));
      }
      if (!wake) continue;
      for (const high of [true,false]) {
        const joint = base.getObjectByName((high ? 'rudder' : 'elevator') + side);
        p.set(3.63*sign, high ? 6.54 : 1.06, -11.44).sub(joint.position).applyQuaternion(joint.quaternion).add(joint.position);
        const length = (high ? 4.9 : 3.8)*wake;
        wisp(p.x+.14*sign,p.y,p.z-length, .14*sign,0,-length,.081, .73,.98,1,.21*wake);
      }
    }
    geo.instanceCount = count;
    center.needsUpdate = axis.needsUpdate = tint.needsUpdate = true;
  }
  return {group, update};
}
