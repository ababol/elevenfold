// The sky of Aurora Works, in place of the shared view/sky.js: sun, moon and curtains of northern lights. Also the light that things mirror.
import * as T from 'three';
import {MOODS, KEYS, LOOK} from './areas.js';
import {FINE, PHONE} from './mat.js';
import {smooth, lerp} from './kit.js';
import {softLight} from './lean.js';
import {keepBackdrop, redMoon} from './sky.js';
const C = h => new T.Color(h);
export const HOURS = LOOK.hours;
export const SUN = {day: [-0.4, 0.5, 0.6], dusk: [-0.7, 0.35, 0.5], night: [0.42, 0.6, 0.55]};
const NOISE = `float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,w=.5;for(int i=0;i<6;i++){s+=w*n3(p);p=p.yzx*2.03+7.1;w*=.5;}return s;}`;
export const SKY_GLSL = `uniform sampler2D puff;
float sh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float dots(vec2 p,float odds,float r){vec2 i=floor(p),v=fract(p)-.5+.62*(vec2(sh(i+1.7),sh(i+4.3))-.5);float a=sh(i);return step(odds,a)*(1.-smoothstep(.0,r,length(v)))*(.25+.75*sh(i+8.1))*(.8+.2*sin(t*1.7+a*90.));}
// A curtain of northern lights: a sharp lower edge that waves, fine folds, fading upwards.
uniform vec2 pull;
uniform float clearDay,solar,uSunset;
uniform vec3 uEvening;
${FINE ? 'uniform float uFine,uBlood;' : ''}
float curtain(vec2 a,float h,float p,float big){float px=a.x-pull.x,tug=pull.y*exp(-px*px*14.);a.y+=tug*(h+.10);float w=a.x+.05*sin(t*.07+p),n=texture(puff,vec2(w*.21+p,t*.0022+p)).r;float b=a.y-h-big*(.055*sin(2.9*w+p+t*.05)+.026*sin(7.3*w-t*.08+p*2.))-(n-.5)*.10;
 float fold=.70+.30*texture(puff,vec2(w*4.1+p-t*.004,.31+p)).g+.12*sin(w*173.+3.*sin(w*31.+t*.2))*smoothstep(.2,.0,b);${FINE ? `
 // Reuse the broad noise and the existing striations. The hem is the
 // brightest part, with longer, sheared rays above it.
 if(uFine>0.){
   b+=.012*sin(w*18.+p*7.+t*.09)*uFine;
   fold*=1.+uFine*(.32*sin(63.*w+16.*b+7.*n)+.15*sin(w*225.+b*42.+p));
   fold*=1.+uFine*(.64*(1.-smoothstep(.0,.034,abs(b-.012)))-.37*smoothstep(.018,.13,b));
 }` : ''}return smoothstep(-.010,.014,b)*exp(-max(b,0.)*mix(8.5,3.6,tug))*fold*(.35+.95*n)*(1.-pull.y*.72+tug*1.2);}
vec3 skyAt(vec3 q,float detail){float y=q.y;vec3 c=mix(low,mid,smoothstep(-.10,.15,y));c=mix(c,top,smoothstep(.06,.52,y));
 vec2 a=vec2(atan(q.x,-q.z),asin(clamp(y,-1.,1.)));float s=max(dot(q,sunD),0.);
 ${FINE ? `
 // Restore the red horizon behind the mills, fading to wine above.
 // Only colour the visible sky. The brass keeps its existing probe.
 if(detail>.5 && uBlood>0.){
   float high=smoothstep(.04,.17,y);
   c*=mix(vec3(1.),mix(vec3(2.42,.83,.44),vec3(1.63,.46,.87),high),uBlood);
 }` : ''}
 if(detail>.5 && clearDay<1.)c+=(1.-clearDay)*stars*vec3(.62,.86,1.)*(dots(a*vec2(cos(a.y),1.)*46.,.962,.10)*1.5+dots(a*vec2(cos(a.y),1.)*128.,.92,.17)*.55)*smoothstep(.0,.16,y);
 // The lower folds hang into the gaps between the Works by day.
 vec2 curtains=a+vec2(0.,.046*clearDay*detail);
 float k1=curtain(curtains,.150,.2,1.),k2=curtain(curtains+vec2(.6,0.),.245,2.4,1.25),k3=curtain(curtains+vec2(2.1,0.),.075,4.1,.6);
 vec3 green=cloud,cyan=mix(cloud,vec3(.10,.55,.95),.45);${FINE ? `
 if(uFine>0.){
   float k=uFine*stars;
   c*=mix(vec3(1.),mix(vec3(.58,.68,.91),vec3(.69,.94,1.10),smoothstep(.01,.20,y)),k);
   green*=mix(vec3(1.),vec3(.92,1.36,1.03),k);
   green=mix(green,vec3(.34,.026,.046),k*red*.76);
   cyan=mix(cyan,mix(vec3(.22,.09,.78),vec3(.54,.045,.095),red),k*.84);
   if(detail>.5){
     green*=1.-1.08*uBlood;
     cyan*=1.-1.14*uBlood;
   }
 }` : ''}
 // The curtain and stars have separate schedules. Only thin the folds
 // close to the visible sun, leaving a luminous gold hem behind it.
 float hem=smoothstep(-.03,.08,y);
 vec3 rays=(green*k1*.62+cyan*k2*.42+green*k3*.26)*hem;
 if(clearDay>0. && detail>.5){
   float east=smoothstep(-.44,.37,a.x);
   vec3 emerald=mix(vec3(.016,.86,.54),vec3(.09,.55,.88),east);
   // The violet fold sits above the low turquoise curtain.
   float violet=smoothstep(-.05,.42,a.x)*smoothstep(.09,.24,y);
   vec3 silk=mix(mix(emerald,vec3(.026,.80,.62),east),vec3(.245,.105,.95),violet);
   // The low hem is turquoise even when the high rays turn violet.
   vec3 dawn=(silk*.68*k1+mix(emerald,vec3(.28,.155,.98),east)*.55*k2+
              mix(emerald,vec3(.015,.62,.56),.48)*.35*k3)*hem;
   float gap=smoothstep(.9986,1.,s);
   // At sunset the hem of the curtain turns rose, and violet above it.
   vec3 rose=mix(vec3(.93,.25,.30),vec3(.40,.14,.72),smoothstep(.03,.17,y));
   dawn=mix(dawn,(rose*(.70*k1+.42*k3)+mix(vec3(.10,.42,.52),vec3(.36,.13,.80),east)*.50*k2)*hem,.86*uSunset);
   // Amber at the horizon, warmest below the sun, into plum and blue.
   float low1=1.-smoothstep(.0,.19,y), under=exp(-1.9*max(0.,a.x+.36));
   c=mix(c,mix(vec3(.052,.034,.135),mix(vec3(.38,.10,.17),vec3(1.05,.40,.07),under),low1),.80*uSunset);
   rays=mix(rays,dawn*(1.-.24*gap),clearDay);
   c+=clearDay*(1.-uSunset)*vec3(.017,.062,.133)*(1.-.75*smoothstep(.01,.21,y));
 }
 if(detail>.5){
   // Cooler folds at twilight. Let the high violet band stand out
   // over the turquoise lower hem as the moon rises.
   vec3 west=vec3(.026,.38,.59), east=vec3(.225,.084,.71);
   vec3 high=mix(west,east,smoothstep(-.13,.25,a.x));
   vec3 dusk=(high*k1*.62+east*k2*.39+green*k3*.27)*hem;
   rays=mix(rays,dusk,uEvening.x);
   rays+=uEvening.y*hem*(vec3(.055,-.032,.078)*k2+vec3(.018,-.026,-.036)*k1);
   ${PHONE ? `rays*=1.-.78*uEvening.z;
   c*=1.-uEvening.z*vec3(.19,.28,.05);
   c+=vec3(.018,.0,.0)*uEvening.y;` : ''}
   c+=vec3(.007,.003,.006)*uEvening.y;
   c+=vec3(.003,.004,.024)*uEvening.x;
 }
 c+=stars*rays;
 c+=sunC*(pow(s,40.)*.05+pow(s,220.)*.14)*glow*(1.-.96*detail*clearDay);return c;}`;
export function makeSky(renderer, shared) {
  // The slow part, soft noise, is worked out once and kept as pictures.
  const bake = (w, h, body) => { const rt = new T.WebGLRenderTarget(w, h, {depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.MirroredRepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter}), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${NOISE}void main(){${body}}`})), sc = new T.Scene(), to = renderer.getRenderTarget(); m.frustumCulled = false; sc.add(m); renderer.setRenderTarget(rt); renderer.render(sc, new T.Camera()); renderer.setRenderTarget(to); m.geometry.dispose(); m.material.dispose(); return rt.texture; };
  const puff = bake(512, 512, `vec2 a=u*6.28318;vec3 q=vec3(cos(a.x),sin(a.x),0.)*1.1+vec3(0.,0.,u.y*3.);float f=fb(q*1.7+fb(q*2.6)*.9),g=fb(q*4.3+20.);gl_FragColor=vec4(smoothstep(.2,.75,f),smoothstep(.2,.8,g),0.,1.);`);
  const u = {clearDay: {value: 0}, solar: {value: 0}, puff: {value: puff}, stars: {value: 1}, glow: {value: 1}, top: {value: C('#fff')}, mid: {value: C('#fff')}, low: {value: C('#fff')}, cloud: {value: C('#fff')}, sunC: {value: C('#fff')}, sunD: {value: new T.Vector3(0, 1, 0)}, night: {value: 0}, t: {value: 0}, flat_: {value: 0}, red: {value: 0}, ground: {value: C('#fff')}, pull: {value: new T.Vector2()}};
  shared.uWorksDay = u.uWorksDay = {value: 0};
  // 1 while the sun goes down in the west, before the violet dusk.
  shared.uSunset = u.uSunset = {value: 0};
  shared.uEvening = u.uEvening = {value: new T.Vector3()};
  if (FINE) Object.assign(u, {uFine: shared.uFine, uBlood: shared.uBlood});
  const mat = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,cloud,sunC,sunD,ground;uniform float night,t,flat_,red,stars,glow;${SKY_GLSL}
    void main(){vec3 q=normalize(d);vec3 c=skyAt(q,1.-flat_);if(flat_<.5){
    // Project on the plane of the road camera to keep the disc round at the edges.
    if(solar>0. && q.z<0. && sunD.z<0.){
      vec2 delta=q.xy/q.z-sunD.xy/sunD.z;
      float rr=dot(delta,delta);
      float halo=1./(1.+1120.*rr);
      c+=solar*glow*halo*halo*mix(vec3(2.94,1.8,.46),vec3(3.1,1.15,.20),uSunset);
      float face=solar*glow*(1.-smoothstep(.00077,.00087,rr));
      c=mix(c,vec3(6.,5.3,4.),face);
      #ifdef SKY_DISC
        discCover=face;
      #endif
    }
    if(solar<1.){
    vec3 r=normalize(cross(vec3(0.,1.,0.),sunD)),up=cross(sunD,r);vec2 m=vec2(dot(q,r),dot(q,up))/.026;float l=length(m)+(dot(q,sunD)<0.?9.:0.);float bite=smoothstep(.86,.90,length(m-mix(vec2(.40,.24),vec2(2.4,1.),night)));vec3 face=sunC*(1.-red)*(1.-.16*night*texture(puff,m*.2+.4).g);c+=(1.-solar)*(face*(1.-smoothstep(.97,1.01,l))*bite*mix(1.5,1.6,night)*glow+sunC*exp(-l*1.3)*.16*glow); ${redMoon(FINE ? 'smoothstep(.35,.7-.09*uBlood,texture(puff,m*.2+.4).g)' : 'smoothstep(.35,.7,texture(puff,m*.2+.4).g)')}${FINE ? `
      // Keep the seas dark. Only the hot highlands get an orange lift.
      if(uBlood>0. && l<2.65){
        float land=smoothstep(.86,1.48,c.r);
        c+=uBlood*(1.-smoothstep(2.54,2.65,l))*mix(-c*vec3(.45,.46,.54),vec3(.23,.23,.09),land);
      }` : ''}
      // Keep scarlet in the moon, including the shadowed seas.
      c*=1.+uEvening.z*(1.-smoothstep(2.54,2.65,l))*vec3(.08,-.20,.52);
    }
    }else c=mix(c,ground,smoothstep(.02,-.3,q.y)*.7);gl_FragColor=vec4(c,1.);}`});
  const mesh = new T.Mesh(new T.SphereGeometry(1, 48, 32), mat); mesh.renderOrder = 10; /* last of the solid things: only where nothing covers it, its stars are worked out */ mesh.frustumCulled = false;
  const pm = new T.PMREMGenerator(renderer), es = new T.Scene(), em = new T.Mesh(mesh.geometry, mat); em.frustumCulled = false; es.add(em); let env = null, made = ''; const soft = PHONE ? softLight(renderer) : null;
  // now.dir: where the sun or moon stands in the picture. now.light: where its light comes from; the same side and height, but always a little from the front, or everything you see would lie in its own shadow.
  const now = {light: new T.Vector3(0, 1, 0), hemi: [C('#fff'), C('#fff')], power: 1, sun: C('#fff'), strength: 1, fog: C('#fff'), exposure: 1, dir: u.sunD.value, night: 0}, q = C('#fff');
  // k: {dusk, night} from 0 to 1. path: {sun, moon, wide}: how far each is on its way from the east (0, right) to the west (1, left); without it both stand still, as on the title screen.
  const sky = {mesh, u, now, hour, mirror, title: false};
  let late = 0, was = 0; // in the fight with the hand the moon stands where its land is lit best
  function hour({dusk = 0, night = 0, mood = {}, path = null}) {
    const part = KEYS.map(k => [MOODS[k], (mood[k] || 0) * (k === 'dawn' ? 1 : (1 - night * 0.7) * (1 - dusk * 0.6))]).filter(p => p[1] > 0.002), day = mood.dawn || 0; u.stars.value = 1 - day * 0.92; u.glow.value = 1 - day * 0.45;
    // The clock eases from .5 to zero in the east and up to .65 in
    // the west. Colour the sky before the stars and gears rise.
    sky.outside = path && !sky.title ? 1 - Math.min(1, (mood.approach || mood.far || 0) + day + (mood.tide || 0) + (mood.bloom || 0)) : 0;
    const outside = sky.outside * (1 - (mood.steps || 0));
    const clear = u.clearDay.value = outside * (1 - smooth(.65, 1.15, dusk + night));
    // The short eastern arc starts in cold blue. Save the longer
    // change through violet for the setting sun on the western side.
    const east = path ? (1 - smooth(.14, .30, path.sun)) * (1 - smooth(.5, .9, dusk)) : 0;
    u.uWorksDay.value = clear * (1 - smooth(0, .9, dusk) * (1 - .54 * east));
    u.uSunset.value = path ? outside * smooth(.70, .86, path.sun) * (1 - smooth(.72, 1.2, dusk + night)) : 0;
    u.solar.value = outside * (1 - smooth(1.16, 1.35, dusk + night));

    const mix = (i, to) => { to.set(HOURS.day[i]).lerp(q.set(HOURS.dusk[i]), dusk).lerp(q.set(HOURS.night[i]), night); for (const [m, w] of part) to.lerp(q.set(m[i]), w); return to; }, num = i => part.reduce((v, [m, w]) => T.MathUtils.lerp(v, m[i], w), T.MathUtils.lerp(T.MathUtils.lerp(HOURS.day[i], HOURS.dusk[i], dusk), HOURS.night[i], night));
    mix(0, u.top.value); mix(1, u.mid.value); mix(2, u.low.value); mix(3, u.cloud.value); mix(4, now.sun); u.sunC.value.copy(now.sun); now.strength = num(5); mix(6, now.hemi[0]); mix(7, now.hemi[1]); now.power = num(8); mix(9, now.fog); now.exposure = num(10); u.night.value = now.night = night; u.ground.value.copy(now.hemi[1]).multiplyScalar(0.4 * now.power);
    const a = night < 0.5 ? new T.Vector3(...SUN.day).lerp(new T.Vector3(...SUN.dusk), Math.max(dusk, night * 2)) : new T.Vector3(...SUN.night); if (path?.high == null && night > 0.35 && night < 0.65) now.strength *= 0.35 + 0.65 * Math.abs(night - 0.5) / 0.15; u.sunD.value.copy(a).normalize(); now.light.copy(u.sunD.value);
    if (path) { // east and west lie at the edges of the picture, so it crosses the whole sky you see. Before it rises and after it sets it hides in the clouds.
      const fight = awake() || gate ? 1 : 0; late = Math.abs(path.sun - was) > 0.1 ? fight : late + (fight - late) * 0.015; was = path.sun;
      const moon = night >= 0.5, k = moon ? path.moon : T.MathUtils.lerp(path.sun, 0.66, late), up = Math.sin(Math.PI * T.MathUtils.clamp(k, 0, 1)), side = Math.cos(Math.PI * T.MathUtils.clamp(k, 0, 1)), sink = moon ? (1 - night) * 2 : night * 2, turn = side * path.wide, high = path.high ?? 0.05 + 0.15 * up - sink * 0.14;
      // Keep the entire radius below the upper edge even on a wide screen.
      // The day starts in the open gap left of the eastern wheel and ends between the spokes of the western one.
      const across = 1 - 2 * T.MathUtils.clamp(k, 0, 1), x = moon ? across : across * .834 - .057;
      const arc = u.solar.value * (path.travel ?? 1) * (1 - (path.turnFade ?? 0));
      const bearing = lerp(turn, Math.atan(x * (path.span ?? Math.tan(path.wide))), arc);
      // Low enough to shine through the spokes of the great wheels, lower still at sunset.
      const peak = .148 - .010 * x * x - .012 * u.uSunset.value;
      const altitude = path.high ?? lerp(high, Math.atan(peak * Math.cos(bearing)) - .27 * smooth(.67, 1.2, dusk + night), arc);
      u.sunD.value.set(Math.sin(bearing) * Math.cos(altitude), Math.sin(altitude), -Math.cos(bearing) * Math.cos(altitude)); now.light.set(side * 0.75, 0.42 + 0.34 * up, 0.55).normalize(); }
    if (u.uSunset.value > 0) {
      // The key turns orange on brass and teeth, under a violet sky.
      const k = u.uSunset.value;
      now.sun.lerp(q.set('#ff8f45'), .72 * k); now.strength *= 1 + .22 * k; now.hemi[0].lerp(q.set('#a78fe0'), .5 * k); now.fog.lerp(q.set('#4a3560'), .6 * k);
    }
    const fine = shared.uFine.value;
    if (fine) {
      // Let the sky give colour to the shadows. Keep the low sun for
      // the brass. At the handover the two directions meet overhead.
      const k = fine * (1 - day);
      now.power *= 1 - .22 * k;
      now.fog.r *= 1 - .24 * k;
      now.fog.g *= 1 - .08 * k;
      now.fog.b *= 1 + .14 * k;
      if (path && path.high == null) {
        const crossing = T.MathUtils.smoothstep(Math.abs(night - .5), 0, .15);
        now.light.x *= 1 - fine * (1 - crossing);
        now.light.normalize();
        u.glow.value *= 1 - fine * (1 - crossing);
      }
    }
    return now;
  }
  let madeAt = 0; function mirror(scene, own, first) { const c16 = c => { const h = c.getHexString(); return h[0] + h[2] + h[4]; }, key = own ?? [now.night.toFixed(1), c16(u.low.value), c16(u.mid.value)].join(), t = performance.now(); if (key === made || !own && !first && made && t - madeAt < 1500) return; made = key; madeAt = t; /* at most every 1.5 s, like the shared sky */ u.flat_.value = 1; const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; const made3 = pm.fromScene(es, 0.015, 0.1, 10, {size: PHONE ? 128 : 256}); renderer.toneMapping = tm; u.flat_.value = 0; if (env) { refill(made3.texture); made3.dispose(); } else { env = made3; keepBackdrop(renderer, env); ready(); } soft?.(env); scene.environment = env.texture; }
  // The new light is copied into the picture everything already uses. A new picture made every surface in the game look up its shader again: a stop of about 50 ms, many times in every dawn, dusk and change of land.
  const paste = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, uniforms: {from: {value: null}}, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D from;void main(){gl_FragColor=texelFetch(from,ivec2(gl_FragCoord.xy),0);}'})), flatEye = new T.Camera(), ps = new T.Scene(); paste.frustumCulled = false; ps.add(paste);
  function ready() { const to = renderer.getRenderTarget(); renderer.setRenderTarget(env); renderer.compile(ps, flatEye); if (window.GPU) { const small = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType}); renderer.setRenderTarget(small); renderer.render(ps, flatEye); small.dispose(); } /* WebGPU makes the rest of it at the first drawing: a stop at the first nightfall */ renderer.setRenderTarget(to); } // the copying program is ordered with the first light, not in the middle of play
  function refill(texture) { const to = renderer.getRenderTarget(); paste.material.uniforms.from.value = texture; renderer.setRenderTarget(env); renderer.render(ps, flatEye); renderer.setRenderTarget(to); }
  return sky;
}
