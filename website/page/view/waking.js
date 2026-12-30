import { Vector3, BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
import { smooth, lerp } from './kit.js';
import { wakeOf } from './eye.js';
import { lid } from './lid.js';
const spot = new Vector3();
export function resetDoze(f) {
    const J = f.J;
    f.dozing = false;
    f.chaff.visible = false;
    foldEar(f, 0);
    lids(f, 1);
    J.eye.position.z = f.rest.eye[2];
    J.eye.scale.setScalar(1);
    J.guard.scale.setScalar(1);
    for (let i = 0; i < 3; i++) {
        const m = J['mane' + i];
        m.scale.setScalar(1);
        m.rotation.z = 0;
    }
    f.P.fill(0);
    J.hornL.rotation.set(0, 0, 0);
    J.hornR.rotation.set(0, 0, 0);
    f.quiet.value.set(0, 99, 99);
}
export function doze(f, b, time, take, kneel) {
    const w = wakeOf(b), t = Math.max(0, w.up), clock = time - t;
    const q = barleySleep(clock, w.lit), J = f.J, P = f.P;
    const lift = barleyLift(t), stand = smooth(.34, 1.35, t);
    const close = FILM.near * FILM.w, flinch = smooth(0, .067 + .06 * close, t) * (1 - smooth(.195, .32, t)) * (1 - .6 * close), snap = lerp(smooth(.195, .265, t), smooth(.17, .41, t), close);
    const brace = barleyPulse(t - .23, .16, .51), shake = barleyPulse(t - .68, .39, .78);
    const toss = barleyPulse(t - 1.08, .38, 1.18), bellow = barleyPulse(t - 1.18, .27, 1.02);
    f.root.position.x = b.x * .05;
    if (!f.dozing) {
        for (let i = 0; i < f.joints.length; i++) {
            const joint = f.joints[i], bone = J[joint.name];
            bone.rotation.set(0, 0, 0);
            bone.scale.setScalar(1);
            bone.position.fromArray(joint.at);
        }
        f.tell = null;
    }
    f.dozing = true;
    f.shown.turn = -1;
    f.shown.was = b.step;
    f.shown.phase = 0;
    f.shown.gone.fill(0);
    for (let i = 0; i < P.length; i++)
        P[i] = kneel[i];
    P[0] = q.drop * (1 - lift) - .055 * brace + .049 * barleyPulse(t - 1.12, .22, .53);
    P[1] = q.pitch * (1 - lift) - .087 * toss;
    P[2] = q.neck * (1 - stand) + .09 * flinch - .24 * brace + .1 * shake - .22 * toss;
    P[3] = (q.nod - q.pitch - q.neck) * (1 - stand) + .14 * flinch - .24 * brace - .24 * toss;
    P[4] = .28 * q.toss + .08 * q.jerk + .12 * brace + 1.03 * bellow;
    P[5] = P[5] * (1 - smooth(.56, .91, t)) + .24 * barleyPulse(t - .56, .21, .35);
    P[6] = .37 * barleyPulse(t - .56, .17, .35);
    P[7] *= 1 - smooth(.24, .56, t);
    P[8] = .32 * barleyPulse(t - .24, .14, .32);
    P[9] *= 1 - lift;
    P[11] *= 1 - lift;
    const idle = b.idle || 0, snort = b.snort || 0, paw = b.paw || 0;
    const breath = idle * Math.sin(time * 1.68);
    const lookX = idle * (b.watchX || 0), lookY = idle * (b.watchY || 0);
    P[0] += .027 * breath;
    P[2] -= .033 * breath + .12 * snort;
    P[3] += .13 * lookY - .045 * idle - .16 * snort;
    P[4] += .38 * snort;
    P[5] += .38 * paw;
    P[6] += .16 * paw;
    take(f, P, 3.6, .15);
    J.head.rotation.set(P[3], .28 * shake * Math.sin(t * 18), q.roll * (1 - stand) + .32 * shake * Math.cos(t * 18));
    J.head.rotation.y += .23 * idle + .14 * lookX + .16 * bellow;
    const glance = smooth(.4, .96, t);
    f.iris.value.set(.31 * lookX - .13 * (glance - idle), -.31 * lookY - .18 * (glance - idle), snap);
    const flick = q.live * (barleyPulse(w.since - .035, .095, .34) - .42 * barleyPulse(w.since - .32, .07, .45));
    const horns = .11 * q.toss + .35 * q.third + .19 * q.jerk;
    const down = 1 - smooth(.32, 1.36, t), kick = .14 * toss + .1 * brace;
    J.hornL.rotation.set(0, .22 * down, (-.87 - q.roll + horns + .16 * flick) * down + kick);
    J.hornR.rotation.set(0, .46 * down, (.88 - q.roll - horns) * down - kick);
    J.ringL.rotation.z = -.42 - .68 * stand + .25 * shake + .58 * bellow;
    J.ringR.rotation.z = -J.ringL.rotation.z;
    const crack = .22 * smooth(.095, .22, q.stir) + .21 * barleyPulse(q.stir - .12, .12, .43) * q.live, ajar = crack * (1 - close);
    const wide = barleyPulse(t - .19, .092, .52);
    lids(f, lerp(ajar * (1 - flinch), 1, snap));
    J.head.rotation.y += .17 * wide;
    J.guard.scale.setScalar(1 + .2 * wide);
    J.eye.scale.set(1 + .7 * wide, .01 + .99 * f.aperture + .7 * wide, .24 + .76 * f.aperture + .8 * wide);
    foldEar(f, (-.42 + 1.65 * flick + .44 * q.third) * down + .66 * brace);
    // the film is very near his face (close): there the eye stays shut and the face warm until he wakes, then the blue light grows slowly
    const glow = 9 * smooth(.2, .46, t);
    f.eye.intensity = lerp(lerp(ajar * 48, 8, snap) + 34 * wide, glow, close) + 8 * bellow;
    J.plate2.rotation.z = .32 * q.shoulder + .14 * brace;
    J.plate3.rotation.z = .1 * q.shoulder + .14 * barleyPulse(t - .31, .17, .42);
    for (let i = 0; i < 3; i++) {
        const m = J['mane' + i];
        const lag = q.stir - .08 - i * .1, bristle = .58 * smooth(0, .19, lag) + .65 * q.live * barleyPulse(lag, .14, .7);
        const ripple = q.live * barleyPulse(w.since - .085 * i - .075, .095, .49);
        const r = t - .068 * i, fan = barleyPulse(r - .22, .21, .65) + barleyPulse(r - 1.25, .25, .59);
        const flat = -.35 + .045 * Math.sin(clock * 1.57 - i * .4) + .51 * bristle + .18 * ripple;
        m.rotation.x = lerp(flat, .036 * Math.sin(time * 1.3 - i), smooth(.21, 1.43, r)) + .23 * fan + .13 * snort + idle * .036 * Math.sin(time * 2.7 - i);
        const spread = barleyPulse(r - 1.10, .36, .95);
        m.rotation.z = .34 * shake * Math.sin(18 * r) + .16 * (1 - i) * spread;
        const height = .57 + .05 * q.breath + .48 * bristle + .13 * ripple;
        m.scale.set(.93 + .07 * stand + .35 * spread, lerp(height, 1, stand) + .17 * fan + .26 * spread, 1 + .17 * spread);
    }
    J.tailA.rotation.set(-.2 + .38 * stand + .45 * toss, lerp(.15 * Math.sin(clock * 1.57 - .8), .3 * Math.sin(time * 1.4), stand), 0);
    f.rig.scale.setScalar(.8);
    f.rig.rotation.set(0, lerp(q.turn, .36 - Math.PI / 2, stand), 0);
    f.rig.position.set(0, 0, -.9);
    straw(f, q, time, t);
    lid(f, w);
    f.root.updateMatrixWorld(true);
    J.eye.getWorldPosition(spot);
    FILM.eyeHigh = spot.y;
    f.root.worldToLocal(spot);
    f.eye.position.set(spot.x - .8, spot.y, spot.z + 1);
    for (let i = 0; i < 2; i++) {
        const r = f.straps[i];
        J[i ? 'reinR' : 'reinL'].getWorldPosition(spot);
        f.root.worldToLocal(spot);
        r.visible = true;
        const cloth = r.geometry.attributes.color;
        const length = (TUNE.boss.rein + i * 30 - BARLEY.ring[i]) * .05 + Math.abs(spot.x);
        for (let j = 0; j <= r.segments; j++) {
            const t = j / r.segments;
            const d = t * (.55 + .45 * t) * length, k = smooth(.29 + t * .66, 1.36 + t * .8, w.up);
            const h = spot.y * Math.max(0, 1 - d * 2 / length) ** 1.6;
            const loose = Math.min(1, d * .85), phase = d * 1.67 - i * 2 - (FILM.calm ? 0 : time * 1.6);
            const wind = Math.sin(phase) * loose * (.135 + .55 * bellow);
            const trail = lerp(spot.z, i ? -1.75 : 1.35, Math.min(1, t * 2));
            const slack = lerp(spot.z, i ? -.55 : 1.6, Math.min(1, t * 2)) + .58 * Math.sin(13 * t);
            const sweep = bellow * Math.sin(t * Math.PI) * (1 - t) ** 3;
            const fold = Math.sin(phase * 1.11 + 1.4) * loose;
            r.row(j, spot.x + lerp(t * (10 + 2 * i), d, k) + 4.8 * sweep, lerp(.045 + spot.y * Math.max(0, 1 - t * 5) ** 2, Math.max(.045, h + wind), k) + 2.4 * sweep - .19 * stand, lerp(slack, trail + .33 * fold, k), lerp(-.65 * t, .09 + (.97 + .35 * bellow) * fold, k));
            const dye = (1 + .4 * Math.cos(phase) + .2 * fold) * (i ? .65 : 1);
            for (let edge = 0; edge < 4; edge++) {
                const hem = edge === 0 || edge === 3, light = dye * (.5 + edge * .29);
                cloth.setXYZ(j * 4 + edge, light * (hem ? .83 : .51), light * (hem ? .31 : .011), light * (hem ? .081 : .029));
            }
        }
        cloth.needsUpdate = true;
        r.geometry.computeVertexNormals();
    }
}
export function prepareDoze(f) {
    const head = f.joints.findIndex(j => j.name === 'head'), origin = f.joints[head].world;
    f.guardIndex = f.joints.findIndex(j => j.name === 'guard');
    const { position, _kj } = f.mesh.geometry.attributes, ear = f.ear = [];
    for (let i = 0; i < position.count; i++) {
        if (_kj.getY(i) !== head)
            continue;
        const x = position.getX(i) - origin[0], z = position.getZ(i) - origin[2];
        if (x > 1.8 && z < .9)
            ear.push({ i, y: position.getY(i), reach: x - 1.8 });
    }
    const centre = f.joints[f.guardIndex].world;
    f.lip = [];
    for (let i = 0; i < position.count; i++) {
        if (_kj.getY(i) !== f.guardIndex)
            continue;
        const dy = position.getY(i) - centre[1];
        if (Math.hypot(position.getX(i) - centre[0], dy) < .6 && position.getZ(i) - centre[2] > .45)
            f.lip.push({ i, y: position.getY(i), dy });
    }
    for (const list of [ear, f.lip]) {
        if (list.length)
            list.range = { start: 3 * list[0].i, count: 3 * (list[list.length - 1].i - list[0].i + 1) };
    }
    const geo = new BufferGeometry(), indices = [], colours = [], normals = [];
    for (let i = 0; i < 14; i++) {
        const k = i * 4;
        indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
        for (let j = 0; j < 4; j++) {
            normals.push(0, .6, .8);
            colours.push(1, .46 + .15 * (i % 3), j === 0 ? .045 : .18);
        }
    }
    geo.setIndex(indices);
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(normals.length), 3));
    geo.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
    const chaff = f.chaff = new Mesh(geo, f.straps[0].material.clone());
    chaff.frustumCulled = chaff.visible = false;
    chaff.material.emissive.setHex(0xffbf39);
    chaff.material.emissiveIntensity = .84;
    f.root.add(chaff);
    for (const r of f.straps) {
        r.receiveShadow = true;
        r.material.emissiveIntensity = 0;
        r.material.roughness = .96;
        r.material.onBeforeCompile = s => {
            s.uniforms.uBehind = f.behind;
            s.vertexShader = 'uniform vec2 uBehind;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = gl_Position.z*uBehind.x + uBehind.y*gl_Position.w;');
        };
    }
    f.iris = { value: new Vector3() };
    const eye = f.joints.findIndex(j => j.name === 'eye');
    for (const o of f.meshes)
        morningLight(o.material, f.iris, eye, f.joints[eye].world);
}
function morningLight(material, iris, eye, centre) {
    const before = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + ' barley';
    material.envMapIntensity = .48;
    material.onBeforeCompile = (s, renderer) => {
        before.call(material, s, renderer);
        s.uniforms.uIris = iris;
        s.vertexShader = 'attribute vec3 _sn; varying vec3 vBevel, vLens;\n' + s.vertexShader.replace('#include <skinnormal_vertex>', `
      #include <skinnormal_vertex>
      vBevel = normalize(normalMatrix * mat3(skinMatrix) * _sn);
      vLens = vec3(0.);
      if(_kj.y==${eye}.){
        // Project from the centre of the moving glass. The lid can squash
        // the lens vertically without stretching the pupil along the brow.
        mat3 basis=mat3(modelViewMatrix)*mat3(skinMatrix);
        vec3 delta=basis*(position-vec3(${centre.join(',')})+vec3(0.,0.,.04));
        vLens=vec3(delta.xy/(.49*length(basis[0])),1.);
      }`);
        s.fragmentShader = 'uniform vec3 uIris; varying vec3 vBevel, vLens;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', `
      vec3 bevel = normalize(vBevel);
      float side = max(0.,dot(bevel,vec3(-.57,.82,0.)));
      float rim = 1.-min(1.,abs(dot(bevel,normalize(vViewPosition))));
      float edge = smoothstep(.33,.99,rim)*side;
      gl_FragColor.rgb *= vec3(.87,.83,.97);
      gl_FragColor.rgb += vec3(2.6,.96,.175)*edge*(.45+.55*side);
      if(vLens.z>.5 && uIris.z>0.){
        vec2 uv=vLens.xy, p=uv-uIris.xy;
        float r=length(p), d=length(uv);
        float angle=atan(p.y,p.x+.00001);
        float fibre=sin(43.*angle+sin(19.*angle)*4.+r*3.)+sin(81.*angle-r*9.);
        float blue=(1.-smoothstep(.43,.86,r))*(.72-.56*p.y);
        vec3 glass=mix(vec3(.006,.014,.132),vec3(.008,.44,1.44),blue*(1.+.175*fibre));
        glass+=vec3(.09,.48,.68)*smoothstep(.15,.64,-p.y)*(1.-smoothstep(.67,.89,r));
        glass=mix(glass,vec3(.003,.009,.047),smoothstep(.76,.985,d));
        float pupil=.415+.06*(1.-uIris.z);
        glass+=vec3(.115,.36,.48)*exp(-29.*abs(r-pupil-.043))*(.86+.25*fibre);
        glass=mix(vec3(.003,.005,.033)+vec3(.012,.036,.085)*max(p.y,0.),glass,smoothstep(pupil-.045,pupil+.018,r));
        // A broad sky reflection, one sharp catchlight and its smaller echo.
        glass+=vec3(.055,.122,.29)*smoothstep(.19,.62,uv.y)*(1.-smoothstep(.58,.93,d));
        float arc=length((uv-vec2(.068,-.035))*vec2(.91,1.1));
        glass+=vec3(.13,.25,.32)*smoothstep(.31,.77,uv.y)*(1.-smoothstep(.01,.085,abs(arc-.77)));
        float shine=length((uv-vec2(-.245,.315)-uIris.xy*.35)*vec2(.92,1.13));
        glass+=vec3(3.2,3.55,3.5)*(1.-smoothstep(.085,.132,shine));
        glass+=vec3(1.,1.4,1.8)*(1.-smoothstep(.036,.073,length(uv-vec2(-.03,.47))));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,glass,uIris.z);
      }
      #include <tonemapping_fragment>`);
    };
}
function straw(f, q, time, t) {
    const p = f.chaff.geometry.attributes.position;
    f.chaff.visible = t < 2;
    if (!f.chaff.visible)
        return;
    const count = t > .8 ? 14 : 8;
    f.chaff.geometry.setDrawRange(0, 6 * count);
    for (let i = 0; i < count; i++) {
        const a = i * 2.39, puff = Math.max(0, -Math.cos(time * 1.57 - .16 * i)) ** 4;
        const flight = q.live * smooth(.06 + .014 * i, .84 + .028 * i, q.snort);
        const snort = 4 * flight * (1 - flight);
        let x = -4.55 - i * .29 - puff * .74 - flight * (3.25 + 1.6 * Math.sin(a));
        let y = .17 + .05 * (i % 2) + puff * (.26 + .23 * (i % 3)) + snort * (1.8 + 1.3 * (i % 3));
        let z = 1.8 + Math.sin(a) * .56, tilt = flight * (i % 2 ? -6.28 : 6.28) + .2 * Math.sin(a) + puff * Math.cos(a) * 1.8;
        let size = (.38 + .24 * snort) * (1 - smooth(.4, 1.2, t));
        if (i >= 8) {
            const u = smooth(.8 + (i - 8) * .04, 2, t);
            x = -2 + .75 * (i - 8) + u * (i % 2 ? 5 : -5);
            y = (6 + 1.3 * Math.cos(a)) * (1 - u) + 22 * u * (1 - u);
            z = 2 + .7 * Math.sin(a);
            tilt = a + u * 7;
            size = .55 * barleyPulse(u, .1, 1);
        }
        size *= 1 - .62 * FILM.w;
        const dx = Math.cos(tilt) * size, dy = Math.sin(tilt) * size;
        p.setXYZ(4 * i, x - dx, y - dy, z);
        p.setXYZ(4 * i + 1, x - dy * .29, y + dx * .29, z);
        p.setXYZ(4 * i + 2, x + dx, y + dy, z);
        p.setXYZ(4 * i + 3, x + dx * .42 + dy * .27, y + dy * .42 - dx * .27, z);
    }
    p.needsUpdate = true;
}
function upload(p, list) {
    if (!list.range)
        return;
    if (!p.updateRanges.includes(list.range))
        p.updateRanges.push(list.range);
    p.needsUpdate = true;
}
function foldEar(f, bend) {
    if (f.earBend === bend)
        return;
    f.earBend = bend;
    const p = f.mesh.geometry.attributes.position;
    for (let i = 0; i < f.ear.length; i++) {
        const v = f.ear[i];
        p.setY(v.i, v.y + bend * v.reach);
    }
    upload(p, f.ear);
}
function lids(f, open) {
    if (f.aperture === open)
        return;
    f.aperture = open;
    const p = f.mesh.geometry.attributes.position;
    for (let i = 0; i < f.lip.length; i++) {
        const v = f.lip[i];
        p.setY(v.i, v.y - .94 * v.dy * (1 - open));
    }
    upload(p, f.lip);
    f.J.eye.position.z = f.rest.eye[2] - .12 * (1 - open);
    f.quiet.value.set(1 - smooth(0, .45 + .55 * FILM.near * FILM.w, open), f.guardIndex - 1.5, f.guardIndex + .5);
}
