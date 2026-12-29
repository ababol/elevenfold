import * as T from 'three';
import * as AREAS from './areas.js';
import { FINE, NEW_LIGHT, probes, PHONE, style, rgb, scalar } from './mat.js';
import { softLight } from './lean.js';
const C = h => new T.Color(h);
const cameraPortrait = () => innerWidth / innerHeight < .88;
export const HOURS = {
    day: ['#2f63a8', '#5dbbe6', '#ffeed2', '#fff3e4', '#ffe0b0', 4.4, '#c9e2ff', '#a9b08c', 0.95, '#b5d3de', 1.0],
    dusk: ['#3c4684', '#c77f96', '#ffb877', '#ffc6a0', '#ff9a55', 3.4, '#c4b4e6', '#a98d84', 0.85, '#dba79a', 1.0],
    night: ['#0b1638', '#1c3a6c', '#4b7296', '#4a6690', '#a9c8ff', 1.25, '#5f86c8', '#2f4256', 0.9, '#2d4a6c', 1.12]
};
const { MOODS, KEYS } = AREAS;
Object.assign(HOURS, AREAS.HOURS);
export function keepBackdrop(renderer, target) { const to = renderer.getRenderTarget(), tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(target); renderer.compile(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, depthTest: false })), new T.PerspectiveCamera()); renderer.setRenderTarget(to); renderer.toneMapping = tm; }
export const SUN = { day: [-0.62, 0.52, 0.55], dusk: [-0.86, 0.2, 0.42], night: [0.42, 0.66, 0.5] };
export const SKY_GLSL = `float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;w*=.5;}return s;}
vec3 skyAt(vec3 q,float detail){
 float y=max(q.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.7,y));float s=max(dot(q,sunD),0.);
 c+=sunC*(pow(s,6.)*.10+pow(s,40.)*.12)*(1.-night*.6);
 if(q.y>0.){vec2 p=q.xz/(q.y+.16)*.95+vec2(t*.004,0.);float f=fb(p+fb(p*1.7)*.45),k=smoothstep(.50,.80,f);float l=detail>.5?fb(p+sunD.xz*.16):f-.05;vec3 cc=mix(cloud*.62+mid*.2,cloud*1.12,clamp(.5+(f-l)*3.4,0.,1.));cc+=sunC*pow(s,9.)*.25;
  c=mix(c,cc,k*smoothstep(.015,.2,q.y)*.94);
  if(detail>.5&&night>.01){vec3 g=q*150.;float r=h2(floor(g.xy)+floor(g.z)*17.3);vec3 o=fract(g)-.5;c+=vec3(.85,.93,1.)*step(.9955,r)*smoothstep(.35,.05,length(o))*night*(1.-k)*1.6;}}
 return c;}`;
export const redMoon = sea => `if(red>.001){
 vec3 a=normalize(cross(vec3(0.,1.,0.),sunD)),b=cross(sunD,a);
 vec2 m=vec2(dot(q,a),dot(q,b))/${AREAS.RED_RADIUS ?? 0.069};float l=length(m)+(dot(q,sunD)<0.?9.:0.);
 float glow=red*smoothstep(-.15,.01,sunD.y);
 c+=vec3(1.,.075,.022)*glow*(exp(-l*.92)*.72+pow(max(dot(q,sunD),0.),26.)*.24);
 if(l<1.){
  float sea=${sea},edge=smoothstep(.86,1.,l);
  vec3 face=mix(vec3(1.75,.24,.085),vec3(.85,.055,.028),sea)*(1.-.32*l*l+.16*m.y);
  float cover=red*(1.-smoothstep(.975,1.,l))*smoothstep(-.09,-.025,q.y);
  #ifdef SKY_DISC
    discCover+=cover;
  #endif
  vec3 surface=face+vec3(.92,.24,.08)*edge;
  c=mix(c,surface,cover);
 }
}`;
const { low = .15, high: noon = .185 } = AREAS.SUN_WAY ?? {};
const gold = new T.Vector3(3.15, 2.12, .47), orange = new T.Vector3(2.62, 1.05, .035);
export function daySunColor(k, target) {
    return target.set(3.2, 2.98, 2.53)
        .lerp(gold, T.MathUtils.smoothstep(k, .80, .89))
        .lerp(orange, T.MathUtils.smoothstep(k, .88, .945));
}
const plainDisc = 'if(red<1.)c+=(1.-red)*sunC*mix(smoothstep(.99935,.9996,s)*9.,smoothstep(.99965,.9998,s)*2.2+pow(s,600.)*.5,night);';
const daylightDisc = `
    float sunFace;
    if(daySun.z>0.){
      vec2 delta=q.xy/max(.01,-q.z)-daySun.xy;
      float r2=dot(delta,delta);
      float face=1.-smoothstep(.00109,.00123,r2);
      float halo=max(0.,1.-r2/.018);
      halo*=halo*halo;
      vec3 sky=mix(c*(1.-daySunGlow.a*halo)+daySunGlow.rgb*halo,daySunColor,face);
      if(dawn>0.){
        // A bank of high blue sky above the early light, picked out in peach.
        float blue=smoothstep(.054,.39,q.y-.27*q.x);
        vec3 mist=mix(vec3(1.36,.40,.12),vec3(.031,.054,.157),blue);
        mist*=.54+.83*c;
        float wisp=n2(q.xy*vec2(12.,61.)+q.x*.9);
        mist+=vec3(.18,.044,.024)*(wisp-.35)*(1.-blue);
        float haze=exp(-r2*16.);
        mist+=vec3(.94,.32,.048)*haze+vec3(1.64,.61,.094)*exp(-r2*133.);
        float core=1.-smoothstep(.00093,.00138,r2);
        vec3 disc=vec3(5.1,3.8,.85)+vec3(1.,.54,.34)*smoothstep(-.032,.03,delta.y);
        sky=mix(sky,mix(mist,disc,core),dawn);
      }
      if(daySun.z<1.){
        float old=smoothstep(.99935,.9996,dot(q,normalize(vec3(daySun.xy,-1.))));
        face=mix(old,face,daySun.z);
        sky=mix(c+sunC*old*9.,sky,daySun.z);
      }
      sunFace=face;
      c=sky;
    }else{
      sunFace=mix(smoothstep(.99935,.9996,s),smoothstep(.99965,.9998,s),night);
      if(red<1.)c+=(1.-red)*sunC*mix(smoothstep(.99935,.9996,s)*9.,smoothstep(.99965,.9998,s)*2.2+pow(s,600.)*.5,night);
    }`;
export function makeSky(renderer, shared) {
    const u = { top: { value: C('#fff') }, mid: { value: C('#fff') }, low: { value: C('#fff') }, cloud: { value: C('#fff') }, sunC: { value: C('#fff') }, sunD: { value: new T.Vector3(0, 1, 0) }, night: { value: 0 }, t: { value: 0 }, flat_: { value: 0 }, warm: { value: 0 }, red: { value: 0 }, ground: { value: C('#fff') } };
    u.twilight = { value: new T.Vector4() };
    u.dawn = { value: 0 };
    u.daySun = { value: new T.Vector3() };
    u.daySunColor = { value: new T.Vector3() };
    u.daySunGlow = { value: new T.Vector4() };
    const mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
        fragmentShader: `uniform float dawn;uniform vec4 twilight;uniform vec3 daySun,daySunColor;uniform vec4 daySunGlow;varying vec3 d;uniform vec3 top,mid,low,cloud,sunC,sunD,ground;uniform float night,t,flat_,red,warm;${SKY_GLSL}
    void main(){vec3 q=normalize(d);vec3 c=skyAt(q,1.-flat_);float s=max(dot(q,sunD),0.);if(flat_<.5){
    // Keep the colour below the first stars. The narrow band at dawn
    // follows the hills, behind the glass ribs, trees and windmills.
    if(twilight.x+twilight.z>0.){
      float y=q.y+.009*q.x;
      float band=1.-smoothstep(.102,.244,y);
      vec3 gold=mix(vec3(.29,.12,.32),vec3(2.15,.66,.095),band);
      vec3 rose=mix(vec3(.065,.027,.21),vec3(1.48,.21,.115),band*band);
      vec3 west=mix(gold,rose,twilight.y);
      float streak=n2(q.xy*vec2(8.,65.)+vec2(t*.012,0.));
      west*=1.+.22*(streak-.5);
      c=mix(c,west*(.83+.34*c.r),twilight.x*.72);
      float rim=1.-smoothstep(.103,.153+.013*twilight.w,y);
      vec3 east=mix(vec3(.053,.07,.29),vec3(1.14,.185,.21),rim);
      east+=vec3(1.06,.53,.015)*rim*rim*rim;
      c=mix(c,east*(.82+.36*c.r),twilight.z*.85);
    }
    if(warm>0.)c+=warm*sunC*(.32*smoothstep(.94,1.,s)+.48*smoothstep(.987,1.,s));
    ${AREAS.DISC || (NEW_LIGHT ? daylightDisc : plainDisc)} ${redMoon('smoothstep(.4,.65,fb(m*1.8+3.))')}}else c=mix(c,ground,smoothstep(.02,-.12,q.y));gl_FragColor=vec4(c,1.);}` });
    if (FINE) {
        const photo = style.image;
        const sources = { park: 'park,q,.184', sky: 'sky,q,.846', sunset: 'sunset,q,.061', night: 'nightMap,q,.1' };
        Object.assign(u, { park: probes.park, sunset: probes.sunset, sky: probes.sky, nightMap: probes.night,
            weights: { value: new T.Vector3() }, uFine: shared.uFine, uEmber: shared.uEmber, uBlood: shared.uBlood });
        mat.fragmentShader = '#define FINE_SKY\nuniform float uFine,uEmber,uBlood;\n' + mat.fragmentShader
            .replace('if(detail>.5&&night>.01)', `
  // The warm band stays above the silhouette as the sun drops below the hills.
  if(uEmber>.001){
    float horizon=pow(smoothstep(.063,.213,y+.13*(f-.5)+.058*q.x),.71);
    vec3 afterglow=mix(vec3(2.36,.71,.135),vec3(.12,.046,.265),horizon);
    afterglow+=vec3(.94,.16,.048)*(1.-horizon)*(.2+.8*s)*(.45+.8*k);
    // The last rays catch the lower edges of long, thin clouds.
    float strata=fb(vec2(p.x*3.2,p.y*6.4)+f*.8);
    float cirrus=smoothstep(.43,.67,strata);
    afterglow=mix(afterglow,vec3(.48,.096,.244),cirrus*.72);
    afterglow+=vec3(.86,.194,.11)*cirrus*(1.-cirrus)*2.;
    afterglow+=vec3(.39,.056,.11)*smoothstep(.2,.8,f);
    c=mix(c,afterglow,uEmber*.94*uFine);
  }
      if(detail>.5&&night>.01)`)
            .replace('step(.9955,r)', 'step(mix(.9955,.989,uFine),r)')
            .replace('void main()', `
    uniform sampler2D park,sunset,nightMap,sky;
    uniform vec3 weights;
    vec3 hdr(sampler2D image, vec3 ray, float elevation){
      // Rotate the photograph's bright lobe onto the visible disc in both axes.
      vec3 right=normalize(cross(sunD,vec3(0,1,0)));
      float x=dot(ray,sunD), y=dot(ray,cross(right,sunD)), z=dot(ray,right);
      vec2 uv=vec2(.6+atan(z,x*cos(elevation)-y*sin(elevation))*.159155,
        .5-asin(clamp(x*sin(elevation)+y*cos(elevation),-1.,1.))*.31831);
      vec4 e=texture2D(image,uv);
      return e.rgb*(255./256.)*exp2(e.a*255.-128.);
    }
    void main()`)
            .replace('float s=max(dot(q,sunD),0.);if(flat_', `
      if(uFine>0. && flat_<.5){
        float lunar=max(0.,dot(q,sunD));
        c*=1.-night*.21*uFine;
        c+=uFine*(weights.z*vec3(2.6,.89,.16)*pow(lunar,30.)*(1.-night)
           +night*(1.-red)*vec3(.11,.23,.48)*(pow(lunar,55.)+.9*pow(lunar,290.)));
      }
      if(uBlood>0.)c*=mix(vec3(1.),${rgb(style.red?.sky ?? [1.07, .57, .72])},uBlood);
      float s=max(dot(q,sunD),0.);if(flat_`)
            .replace('gl_FragColor=vec4(c,1.);', `
      ${photo ? `if(flat_>.5 && uFine>0. && uBlood<1.){
        ${photo === 'blend' ? `
      vec3 photo=mix(hdr(park,q,.184)*vec3(1.43,1.38,1.53),hdr(sky,q,.846)*1.35,weights.z);
      photo=mix(photo,hdr(sunset,q,.061)*vec3(.44,.25,.36),weights.x);
      photo=mix(photo,hdr(nightMap,q,.1)*vec3(.38,.75,1.55),weights.y);
        ` : `vec3 photo=hdr(${sources[photo]});`}
        photo*=${rgb(style.imageTint ?? [1, 1, 1])}*${scalar(style.imagePower ?? 1)};
      vec3 tint=mix(ground,mix(low,mid,smoothstep(.0,.45,q.y)),smoothstep(-.25,.04,q.y));
        c=mix(c,photo*(.65+.55*sqrt(tint))+tint*.15,uFine*(1.-uBlood));
      }` : ''}
      gl_FragColor=vec4(c,1.);`);
    }
    const mesh = new T.Mesh(new T.SphereGeometry(1, 48, 32), mat);
    mesh.renderOrder = 10;
    mesh.frustumCulled = false;
    const pm = new T.PMREMGenerator(renderer), es = new T.Scene(), em = new T.Mesh(mesh.geometry, mat);
    em.frustumCulled = false;
    es.add(em);
    let env = null, made = '';
    const soft = PHONE ? softLight(renderer) : null;
    const now = { light: new T.Vector3(0, 1, 0), hemi: [C('#fff'), C('#fff')], power: 1, sun: C('#fff'), strength: 1, fog: C('#fff'), exposure: 1, dir: u.sunD.value, night: 0 }, q = C('#fff');
    const palette = new T.Color(), keyLight = new T.Vector3();
    function hour({ dusk = 0, night = 0, mood = {}, path = null }) {
        const at = (a, b) => T.MathUtils.smoothstep(FILM.pos, a, b);
        const FW = FILM.s, watch = FW * (at(48, 54) - at(75.65, 77));
        const fine = Math.max((FILM.dawn || 0) * FW, PHONE ? FW * (at(48, 54) - at(78.4, 80)) : shared.uFine.value);
        const part = KEYS.map(k => [MOODS[k], (mood[k] || 0) *
                (AREAS.BASE?.weight?.(k, dusk, night) ?? ((1 - night * .9) * (1 - dusk * .45))), fine && AREAS.FINE.moods?.[k]]).filter(p => p[1] > .002);
        const alt = fine && AREAS.FINE.hours;
        const colour = (to, k, i) => {
            to.set(HOURS[k][i]);
            if (alt?.[k])
                to.lerp(palette.set(alt[k][i]), fine);
            return to;
        };
        const number = (k, i) => alt?.[k] ? T.MathUtils.lerp(HOURS[k][i], alt[k][i], fine) : HOURS[k][i];
        const mix = (i, to) => {
            colour(to, 'day', i).lerp(colour(q, 'dusk', i), dusk).lerp(colour(q, 'night', i), night);
            for (const [m, w, evening] of part) {
                q.set(m[i]);
                if (evening)
                    q.lerp(palette.set(evening[i]), fine);
                to.lerp(q, w);
            }
            return to;
        }, num = i => part.reduce((v, [m, w, evening]) => T.MathUtils.lerp(v, evening ? T.MathUtils.lerp(m[i], evening[i], fine) : m[i], w), T.MathUtils.lerp(T.MathUtils.lerp(number('day', i), number('dusk', i), dusk), number('night', i), night));
        mix(0, u.top.value);
        mix(1, u.mid.value);
        mix(2, u.low.value);
        mix(3, u.cloud.value);
        mix(4, now.sun);
        u.sunC.value.copy(now.sun);
        now.strength = num(5);
        mix(6, now.hemi[0]);
        mix(7, now.hemi[1]);
        now.power = num(8);
        mix(9, now.fog);
        now.exposure = num(10);
        u.night.value = now.night = night;
        u.ground.value.copy(now.hemi[1]).multiplyScalar(0.55 * now.power * (1 - night * 0.6));
        const a = night < 0.5 ? new T.Vector3(...SUN.day).lerp(new T.Vector3(...SUN.dusk), Math.max(dusk, night * 2)) : new T.Vector3(...SUN.night);
        if (path?.high == null && night > 0.35 && night < 0.65)
            now.strength *= Math.abs(night - 0.5) / 0.15;
        u.sunD.value.copy(a).normalize();
        now.light.copy(u.sunD.value);
        u.daySun.value.z = 0;
        if (path) {
            const moon = night >= 0.5, k = moon ? path.moon : path.sun, up = Math.sin(Math.PI * T.MathUtils.clamp(k, 0, 1)), side = Math.cos(Math.PI * T.MathUtils.clamp(k, 0, 1)), sink = moon ? (1 - night) * 2 : night * 2, turn = side * path.wide, high = path.high ?? 0.04 + 0.16 * up - sink * 0.12;
            u.sunD.value.set(Math.sin(turn) * Math.cos(high), Math.sin(high), -Math.cos(turn) * Math.cos(high));
            now.light.set(side * (moon ? 0.6 : 0.88), (moon ? 0.5 : 0.24) + (moon ? 0.2 : 0.42) * up, 0.5).normalize();
            if (NEW_LIGHT && !moon && path.high == null && path.travel > 0) {
                const dir = u.sunD.value, span = path.span;
                const across = span * (1 - 2 * k) * (1 + (innerHeight <= 650 && !cameraPortrait() ? .12 : 0) * FILM.feast);
                const setting = T.MathUtils.smoothstep(k, .91, 1);
                const height = Math.tan(low + (noon - low) * up + (cameraPortrait() ? -.038 : .195) * FILM.feast) - .30 * Math.max(setting * setting, T.MathUtils.smoothstep(night, 0, .5));
                daySunColor(k, u.daySunColor.value);
                const warmth = T.MathUtils.smoothstep(k, .80, .92);
                u.daySunGlow.value.set(.14 + 1.05 * warmth, .13 + .15 * warmth, .11 - .07 * warmth, .72 * warmth);
                u.daySun.value.set(T.MathUtils.lerp(dir.x / -dir.z, across, path.travel), T.MathUtils.lerp(dir.y / -dir.z, height, path.travel), path.travel);
            }
        }
        if (FINE && fine) {
            if (style.light)
                style.light({ now, shared, u, path, mood, fine, dusk, night, q, keyLight });
            else {
                shared.uEmber.value = (style.sunset ?? 0) * fine * T.MathUtils.smoothstep(dusk, .64, 1) *
                    (1 - T.MathUtils.smoothstep(night, .5, .92)) * (1 - (path?.turnFade || 0));
                u.weights.value.set(dusk, night, 0);
            }
        }
        else if (FINE)
            shared.uEmber.value = shared.uCool.value = shared.uPale.value = 0;
        const morning = FW * (at(66.7, 69.8) - at(75.65, 77));
        u.twilight.value.set(FW * (at(50, 54) - at(56.7, 59.45)), at(54, 57), morning, at(70, 75));
        if (path && watch > 0) {
            const rise = at(57.7, 60.9), set = at(65, 68.6);
            const east = at(57.1, 58.4) - set + at(68, 69.55);
            const across = path.span * (-(cameraPortrait() ? .72 : .55) * (1 - east) + .72 * east - .44 * at(60, 65) * (1 - set));
            const height = .168 - .118 * at(52.4, 57.4) - .152 * at(56, 57.8) + .282 * (rise - set) + .19 * at(74.6, 77);
            const dir = u.sunD.value;
            dir.lerp(keyLight.set(across, height, -1).normalize(), watch).normalize();
            if (night < .5) {
                const sunset = u.twilight.value.x;
                u.daySunColor.value.addScaledVector(keyLight.set(.85, .55, .04), sunset);
                u.daySunGlow.value.y += .16 * sunset;
                u.daySun.value.x = T.MathUtils.lerp(u.daySun.value.x, across, watch);
                u.daySun.value.y = T.MathUtils.lerp(u.daySun.value.y, height, watch);
            }
            const moon = rise - set;
            now.light.lerp(keyLight.set(across / path.span, .17 + .56 * moon, .41).normalize(), watch).normalize();
            now.hemi[0].lerp(palette.set('#849ff6'), .23 * watch);
            now.hemi[1].lerp(palette.set('#995878'), .35 * morning);
            now.fog.lerp(palette.set('#cb7894'), .54 * morning);
            if (FINE)
                shared.uEmber.value *= 1 - at(66, 69);
            now.strength += .84 * morning * (1 - T.MathUtils.smoothstep(Math.abs(night - .5), 0, .19));
        }
        const dawn = u.dawn.value = path ? FW * at(77, 81) : 0;
        if (dawn) {
            now.light.lerp(keyLight.set(.54, .32, -.78).normalize(), dawn).normalize();
            now.sun.lerp(palette.set('#ffbf72'), dawn);
            now.strength = T.MathUtils.lerp(now.strength, 5.2, dawn);
            now.hemi[0].lerp(palette.set('#aac4ff'), dawn);
            now.hemi[1].lerp(palette.set('#cb765a'), dawn);
            now.fog.lerp(palette.set('#ff9862'), dawn * .68);
        }
        return now;
    }
    let madeAt = 0;
    function mirror(scene, own, first, probe = mat) { const c16 = c => { const h = c.getHexString(); return h[0] + h[2] + h[4]; }, key = own ?? (shared.uFine.value ? shared.uFine.value.toFixed(1) + '/' : '') + [now.night.toFixed(1), c16(u.low.value), c16(u.mid.value)].join(), t = performance.now(); if (key === made || !own && !first && made && t - madeAt < 1500)
        return; made = key; madeAt = t; u.flat_.value = 1; const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; em.material = probe; const made3 = pm.fromScene(es, 0.015, 0.1, 10, { size: PHONE ? 128 : 256 }); em.material = mat; renderer.toneMapping = tm; u.flat_.value = 0; if (env) {
        refill(made3.texture);
        made3.dispose();
    }
    else {
        env = made3;
        keepBackdrop(renderer, env);
        ready();
    } soft?.(env); scene.environment = env.texture; }
    const paste = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, uniforms: { from: { value: null } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D from;void main(){gl_FragColor=texelFetch(from,ivec2(gl_FragCoord.xy),0);}' })), flatEye = new T.Camera(), ps = new T.Scene();
    paste.frustumCulled = false;
    ps.add(paste);
    function ready() { const to = renderer.getRenderTarget(); renderer.setRenderTarget(env); renderer.compile(ps, flatEye); renderer.setRenderTarget(to); }
    function refill(texture) { const to = renderer.getRenderTarget(); paste.material.uniforms.from.value = texture; renderer.setRenderTarget(env); renderer.render(ps, flatEye); renderer.setRenderTarget(to); }
    return { mesh, u, now, hour, mirror };
}
