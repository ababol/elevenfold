// The sky over the garden: colours for the hour, clouds, sun, moon, stars, and the light that things mirror.
import * as T from 'three';
import * as AREAS from './areas.js';
import {PHONE, probes} from './mat.js';
import {softLight} from './lean.js';
const C = h => new T.Color(h);
// top, middle, horizon, cloud, sun colour, sun strength, light from above, light from below, strength of both, mist, exposure
export const HOURS = {
  day: ['#2f63a8', '#5dbbe6', '#ffeed2', '#fff3e4', '#ffe0b0', 4.4, '#c9e2ff', '#a9b08c', 0.95, '#93c9ef', 1.0],
  dusk: ['#3c4684', '#c77f96', '#ffb877', '#ffc6a0', '#ff9a55', 3.4, '#c4b4e6', '#a98d84', 0.85, '#dba79a', 1.0],
  night: ['#0b1638', '#1c3a6c', '#4b7296', '#4a6690', '#a9c8ff', 1.25, '#5f86c8', '#2f4256', 0.9, '#2d4a6c', 1.12]};
const {MOODS, KEYS} = AREAS; Object.assign(HOURS, AREAS.HOURS); // a level can have its own colours for an hour: export const HOURS = {dusk: [...]}, and its own sun or moon: export const DISC = GLSL that adds it to the colour c (q: where you look, sunD: where it stands, s: how near they are)
// three.js makes a black box for every new light and throws it away with its drawing program, so each new light stood still until that program was made again. This one is never thrown away, so the program stays.
export function keepBackdrop(renderer, target) { const to = renderer.getRenderTarget(), tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(target); renderer.compile(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({side: T.BackSide, depthWrite: false, depthTest: false})), new T.PerspectiveCamera()); renderer.setRenderTarget(to); renderer.toneMapping = tm; }
export const SUN = {day: [-0.62, 0.52, 0.55], dusk: [-0.86, 0.2, 0.42], night: [0.42, 0.66, 0.5]};
export const SKY_GLSL = `float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<5;i++){s+=w*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;w*=.5;}return s;}
vec3 skyAt(vec3 q,float detail){float y=max(q.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.7,y));float s=max(dot(q,sunD),0.);
 c+=sunC*(pow(s,6.)*.10+pow(s,40.)*.28+pow(s,240.)*.41)*(1.-night*.6);
 if(q.y>0.){vec2 p=q.xz/(q.y+.16)*.95+vec2(t*.004,0.);float f=fb(p+fb(p*1.7)*.45),k=smoothstep(.45,.70,f);float l=detail>.5?fb(p+sunD.xz*.16):f-.05;vec3 cc=mix(cloud*.38+mid*.32,cloud*1.47,clamp(.5+(f-l)*3.4,0.,1.));cc+=sunC*pow(s,9.)*.25;c=mix(c,cc,k*smoothstep(.015,.2,q.y)*.94);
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
    c=mix(c,afterglow,uEmber*.94);
  }
  if(detail>.5&&night>.01){vec3 g=q*150.;float r=h2(floor(g.xy)+floor(g.z)*17.3);vec3 o=fract(g)-.5;c+=vec3(.85,.93,1.)*step(.989,r)*smoothstep(.35,.05,length(o))*night*(1.-k)*1.6;}}
 return c;}`;
// The red moon (rules/redmoon.js), large, over the small white one. red: 0 to 1. sea: GLSL for its spots, from m, the place on the moon; a level with a sky of its own (9, 12) puts this in its shader
export const redMoon = sea => 'if(red>.01){vec3 a=normalize(cross(vec3(0.,1.,0.),sunD)),b=cross(sunD,a);vec2 m=vec2(dot(q,a),dot(q,b))/.058;float l=length(m)+(dot(q,sunD)<0.?9.:0.),sea=' + sea + ';c=mix(c,vec3(1.,.17,.09)*mix(1.5,.95,sea)*(1.-.25*l*l),red*(1.-smoothstep(.96,1.,l)));c+=red*vec3(1.,.13,.06)*(exp(-l*.8)*.35+pow(max(dot(q,sunD),0.),30.)*.2);}';
export function makeSky(renderer, shared) {
  const u = {...probes, uEmber:shared.uEmber, weights: {value:new T.Vector3()}, top: {value: C('#fff')}, mid: {value: C('#fff')}, low: {value: C('#fff')}, cloud: {value: C('#fff')}, sunC: {value: C('#fff')}, sunD: {value: new T.Vector3(0, 1, 0)}, night: {value: 0}, t: {value: 0}, flat_: {value: 0}, red: {value: 0}, ground: {value: C('#fff')}};
  u.nightMap = probes.night;
  const mat = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,cloud,sunC,sunD,ground;uniform float night,t,flat_,red,uEmber;${SKY_GLSL}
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
    void main(){vec3 q=normalize(d);
    if(flat_>.5){
      vec3 photo=mix(hdr(park,q,.184)*vec3(1.43,1.38,1.53),hdr(sky,q,.846)*1.35,weights.z);
      photo=mix(photo,hdr(sunset,q,.061)*vec3(.44,.25,.36),weights.x);
      photo=mix(photo,hdr(nightMap,q,.1)*vec3(.38,.75,1.55),weights.y);
      vec3 tint=mix(ground,mix(low,mid,smoothstep(.0,.45,q.y)),smoothstep(-.25,.04,q.y));
      gl_FragColor=vec4(photo*(.65+.55*sqrt(tint))+tint*.15,1.);return;
    }
    vec3 c=skyAt(q,1.-flat_);
    // Thin silver haze around the moon, darker sky away from the disc.
    float lunar=max(0.,dot(q,sunD));
    c*=1.-night*.21;
    c+=weights.z*vec3(2.6,.89,.16)*pow(lunar,30.)*(1.-night);
    c+=night*vec3(.11,.23,.48)*(pow(lunar,55.)+.9*pow(lunar,290.));float s=max(dot(q,sunD),0.);if(flat_<.5){${AREAS.DISC || 'c+=sunC*mix(smoothstep(.99935,.9996,s)*9.,smoothstep(.99965,.9998,s)*1.58+pow(s,600.)*.4,night);'} ${AREAS.DISC ? '' : redMoon('smoothstep(.4,.65,fb(m*1.8+3.))')}}else c=mix(c,ground,smoothstep(.02,-.12,q.y));gl_FragColor=vec4(c,1.);}`});
  const mesh = new T.Mesh(new T.SphereGeometry(1, 48, 32), mat); mesh.renderOrder = 10; /* last of the solid things: only where nothing covers it, its clouds are worked out */ mesh.frustumCulled = false;
  const pm = new T.PMREMGenerator(renderer), es = new T.Scene(), em = new T.Mesh(mesh.geometry, mat); em.frustumCulled = false; es.add(em); let env = null, made = ''; const soft = PHONE ? softLight(renderer) : null;
  // now.dir: where the sun or moon stands in the picture. now.light: where its light comes from; the same side and height, with a steeper elevation for short readable shadows.
  const qDir=new T.Vector3(), now = {light: new T.Vector3(0, 1, 0), hemi: [C('#fff'), C('#fff')], power: 1, sun: C('#fff'), strength: 1, fog: C('#fff'), exposure: 1, dir: u.sunD.value, night: 0}, q = C('#fff');
  // k: {dusk, night} from 0 to 1. path: {sun, moon, wide}: how far each is on its way from the east (0, right) to the west (1, left); without it both stand still, as on the title screen.
  function hour({dusk = 0, night = 0, mood = {}, path = null}) {
    if (!path) shared.uLocal.value.set(0, 1e4, 0, 0);
    const part = KEYS.map(k => [MOODS[k], (mood[k] || 0) * (1 - night * (k === 'winter' ? 0.7 : 0.9)) * (1 - dusk * (k === 'night' ? 0 : 0.45))]).filter(p => p[1] > 0.002);
    const mix = (i, to) => { to.set(HOURS.day[i]).lerp(q.set(HOURS.dusk[i]), dusk).lerp(q.set(HOURS.night[i]), night); for (const [m, w] of part) to.lerp(q.set(m[i]), w); return to; }, num = i => part.reduce((v, [m, w]) => T.MathUtils.lerp(v, m[i], w), T.MathUtils.lerp(T.MathUtils.lerp(HOURS.day[i], HOURS.dusk[i], dusk), HOURS.night[i], night));
    mix(0, u.top.value); mix(1, u.mid.value); mix(2, u.low.value); mix(3, u.cloud.value); mix(4, now.sun); u.sunC.value.copy(now.sun); now.strength = num(5); mix(6, now.hemi[0]); mix(7, now.hemi[1]); now.power = num(8); mix(9, now.fog); now.exposure = num(10); u.night.value = now.night = night; u.ground.value.copy(now.hemi[1]).multiplyScalar(0.55 * now.power * (1 - night * 0.6));
    // the sun sinks, then the moon takes over while the light is low
    const a = night < 0.5 ? new T.Vector3(...SUN.day).lerp(new T.Vector3(...SUN.dusk), Math.max(dusk, night * 2)) : new T.Vector3(...SUN.night); if (night > 0.35 && night < 0.65) now.strength *= Math.abs(night - 0.5) / 0.15; u.sunD.value.copy(a).normalize(); now.light.copy(u.sunD.value);
    // Ordinary daylight uses the original front fill and short cast shadows.
    // Blend it away under the canopy and in the strongly coloured gardens.
    const day=shared.uDay.value=now.day=path?(1-T.MathUtils.smoothstep(dusk,.48,.96))*(1-night)*
      (1-Math.max(mood.night||0,mood.winter||0,mood.forest||0,mood.spring||0,mood.autumn||0)):0;
    if (path) { // east and west lie at the edges of the picture, so it crosses the whole sky you see. Before it rises and after it sets it hides behind the hills.
      const moon = night >= 0.5, k = moon ? path.moon : path.sun, up = Math.sin(Math.PI * T.MathUtils.clamp(k, 0, 1)), side = Math.cos(Math.PI * T.MathUtils.clamp(k, 0, 1)), sink = moon ? (1 - night) * 2 : night * 2, turn = side * path.wide, high = 0.04 + 0.16 * up - sink * 0.12;
      u.sunD.value.set(Math.sin(turn) * Math.cos(high), Math.sin(high), -Math.cos(turn) * Math.cos(high)); // Keep the disc's bearing. Lift the shadow caster to clear the distant hills.
      now.light.copy(u.sunD.value); now.light.y=.39+.56*up; now.light.normalize();
      // Spring light comes through the front of the dome. Its ribs and
      // the overlapping petals then cast shadows across the flower.
      const spring=mood.spring||0;
      now.light.lerp(qDir.set(.88*side,.24+.42*up,.5).normalize(),day+spring).normalize();
      now.strength*=1.38-.36*(mood.winter||0)-.59*day-.46*spring;
      now.exposure*=1.-.14*(mood.winter||0); }
    // The valley receives sky bounce from above and the colour of the canopy below.
    now.spring=shared.uSpring.value=mood.spring||0;
    const forest=mood.forest||0;
    shared.uGarden.value=mood.night || 0;
    shared.uClearing.value=now.clearing=day*(mood.clearing || 0);
    // Light through the gaps between the trees on the far bank.
    u.mid.value.multiplyScalar(1+.045*now.clearing);
    u.low.value.multiplyScalar(1+.052*now.clearing);
    shared.uGrove.value=day*(mood.flood||0)+forest*(1-dusk)*(1-night);
    const frost=shared.uFrost.value=mood.winter||0;
    now.sun.lerp(q.set('#ffca88'),frost*(1-night)*.93);
    now.hemi[0].lerp(q.set('#80baff'),frost*.86);
    now.hemi[1].lerp(q.set('#6c99de'),frost*.8);
    now.fog.lerp(q.set('#9ebce6'),frost*(1-night)*.82);
    now.strength*=1+.34*frost*(1-night);
    const ember=shared.uEmber.value=T.MathUtils.smoothstep(dusk,.64,1)*(1-T.MathUtils.smoothstep(night,.5,.92))*
      (1-Math.max(mood.night||0,mood.winter||0,mood.spring||0,mood.autumn||0));
    now.hemi[0].lerp(q.set('#879eee'),ember);
    now.hemi[1].lerp(q.set('#554366'),ember);
    now.fog.lerp(q.set('#ab7299'),ember*.85);
    now.sun.lerp(q.set('#ff9351'),ember*.92);
    now.power*=1.-.24*ember; now.exposure*=1.-.12*ember;
    u.sunC.value.copy(now.sun);
    now.hemi[0].lerp(q.set('#acd9ff'),forest*.55);
    now.hemi[1].lerp(q.set('#386756'),forest*.65);
    now.fog.lerp(q.set('#6bb6ab'),forest*.67);
    now.strength*=1.+.12*forest;
    u.weights.value.set(dusk,Math.max(night,(mood.night || 0)*.49),mood.winter || 0);
    now.forest=mood.forest||0; now.exposure *= 1.14 - .22*day + night*.17-.16*dusk*(1.-night);
    return now;
  }
  // A probe may change by several stops at the garden boundary. Blend in
  // linear light for 1.5 seconds, then commit with the usual single copy.
  let pending = null, age = 0;
  function advance(dt) {
    if (!pending) return;
    age = Math.min(1, age + dt / 1.5);
    shared.skyMix.value = age;
    if (age === 1) finish(true);
  }
  function finish(commit) {
    if (commit) refill(pending.texture);
    pending.dispose();
    pending = shared.nextSky.value = null;
    shared.skyMix.value = 0;
  }
  function mirror(scene, own, first) {
    const c16 = c => { const h = c.getHexString(); return h[0] + h[2] + h[4]; };
    const key = own ?? [now.dir.x.toFixed(1),now.night.toFixed(1),c16(u.low.value),c16(u.mid.value)].join();
    if (pending) {
      if (!own && !first) return;
      finish(false);
      made = '';
    }
    if (key === made) return;
    made = key;
    u.flat_.value = 1;
    const tm = renderer.toneMapping;
    renderer.toneMapping = T.NoToneMapping;
    const next = pm.fromScene(es, 0.015, 0.1, 10, {size: 128});
    renderer.toneMapping = tm;
    u.flat_.value = 0;
    if (!env) {
      env = next;
      soft?.(env);
      keepBackdrop(renderer, env);
    } else if (own || first) {
      refill(next.texture);
      next.dispose();
    } else {
      age = 0;
      soft?.(next);
      pending = next;
      shared.nextSky.value = next.texture;
    }
    scene.environment = env.texture;
  }
  // The new light is copied into the picture everything already uses. A new picture made every surface in the game look up its shader again: a stop of about 50 ms, many times in every dawn, dusk and change of land.
  const paste = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, uniforms: {from: {value: null}}, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D from;void main(){gl_FragColor=texelFetch(from,ivec2(gl_FragCoord.xy),0);}'})), flatEye = new T.Camera(), ps = new T.Scene(); paste.frustumCulled = false; ps.add(paste);
  function refill(texture) { const to = renderer.getRenderTarget(); paste.material.uniforms.from.value = texture; renderer.setRenderTarget(env); renderer.render(ps, flatEye); renderer.setRenderTarget(to); soft?.(env); }
  return {mesh, u, now, hour, mirror, advance};
}
