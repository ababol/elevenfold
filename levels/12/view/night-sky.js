import {installSky,skyPath} from './change.js';
// The sky of Night Meridian: stars, the milky way, a crescent moon, and a sea of cloud far below the bridge. Also the light that things mirror.
import * as T from 'three';
import {MOODS, KEYS, LOOK, morning} from './areas.js';
import {PHONE} from './mat.js';
import {softLight} from './lean.js';
import {keepBackdrop, redMoon} from './sky.js';
const C = h => new T.Color(h);
export const HOURS = LOOK.hours;
const DUEL = 0.66; // how far the sun is on its way while the dragon is awake
export const SUN = {day: [-0.4, 0.5, 0.6], dusk: [-0.7, 0.35, 0.5], night: [0.42, 0.6, 0.55]};
const NOISE = `float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,w=.5;for(int i=0;i<6;i++){s+=w*n3(p);p=p.yzx*2.03+7.1;w*=.5;}return s;}`;
export const SKY_GLSL = `uniform sampler2D neb,puff;
float sh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float dots(vec2 p,float odds,float r){vec2 i=floor(p),v=fract(p)-.5+.62*(vec2(sh(i+1.7),sh(i+4.3))-.5);float a=sh(i);return step(odds,a)*(1.-smoothstep(.0,r,length(v)))*(.25+.75*sh(i+8.1))*(.8+.2*sin(t*1.7+a*90.));}
vec3 skyAt(vec3 q,float detail){float y=q.y;vec3 c=mix(low,mid,smoothstep(-.06,.17,y));c=mix(c,top,smoothstep(.08,.62,y));
 vec2 a=vec2(atan(q.x,-q.z),asin(clamp(y,-1.,1.)));vec4 n=textureLod(neb,vec2(a.x/6.28318+.5,a.y/3.14159+.5),0.);
 float s=max(dot(q,sunD),0.);c+=stars*(vec3(.10,.05,.26)*n.r*n.r+vec3(.05,.30,.46)*n.g*n.g*1.5+vec3(.20,.20,.28)*n.b*n.g)*smoothstep(-.1,.12,y);
 if(detail>.5)c+=stars*vec3(.62,.82,1.)*(dots(a*vec2(cos(a.y),1.)*46.,.955,.10)*1.9+dots(a*vec2(cos(a.y),1.)*128.,.90,.17)*.75+dots(a*vec2(cos(a.y),1.)*250.,.88,.2)*(.12+n.g))*smoothstep(-.03,.14,y);
 c+=sunC*(pow(s,40.)*.10+pow(s,220.)*.22)*glow;
 float f=texture(puff,vec2(a.x*.32+t*.0011,a.y*1.6)).r,g=texture(puff,vec2(a.x*.8-t*.0017,a.y*3.1+.3)).g;float deck=smoothstep(.05,-.13,y+(.5-f)*.24);vec3 cl=mix(cloud*.55+mid*.25,cloud*1.15+low*.1,clamp(.5+(g-.42)*1.5+(f-.5)*.9,0.,1.));c=mix(c,cl,deck*.96);
 float wisp=smoothstep(.56,.80,f*.6+g*.4)*smoothstep(-.02,.06,y)*smoothstep(.34,.10,y);c=mix(c,cl,wisp*.32);
 return c;}`;
export function makeSky(renderer, shared) {
  // The slow parts, nebula and clouds, are worked out once and kept as pictures.
  const bake = (w, h, body) => { const rt = new T.WebGLRenderTarget(w, h, {depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.MirroredRepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter}), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${NOISE}void main(){${body}}`})), sc = new T.Scene(), to = renderer.getRenderTarget(); m.frustumCulled = false; sc.add(m); renderer.setRenderTarget(rt); renderer.render(sc, new T.Camera()); renderer.setRenderTarget(to); m.geometry.dispose(); m.material.dispose(); return rt.texture; };
  const neb = bake(1024, 512, `float a=(u.x-.5)*6.28318,b=(u.y-.5)*3.14159;vec3 q=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));float f=fb(q*3.1+3.),l=fb(q*7.+11.);float lane=exp(-abs(dot(q,normalize(vec3(-.55,.62,.30)))-.02+.30*(f-.5))*7.5);gl_FragColor=vec4(smoothstep(.25,.8,f),lane*smoothstep(.25,.72,l*.5+f*.5),smoothstep(.45,.75,l),1.);`);
  const puff = bake(512, 512, `vec2 a=u*6.28318;vec3 q=vec3(cos(a.x),sin(a.x),0.)*1.1+vec3(0.,0.,u.y*3.);float f=fb(q*1.7+fb(q*2.6)*.9),g=fb(q*4.3+20.);gl_FragColor=vec4(smoothstep(.2,.75,f),smoothstep(.2,.8,g),0.,1.);`);
  const u = {neb: {value: neb}, puff: {value: puff}, stars: {value: 1}, glow: {value: 1}, top: {value: C('#fff')}, mid: {value: C('#fff')}, low: {value: C('#fff')}, cloud: {value: C('#fff')}, sunC: {value: C('#fff')}, sunD: {value: new T.Vector3(0, 1, 0)}, night: {value: 0}, noon: {value: 0}, dark: {value: 0}, t: {value: 0}, flat_: {value: 0}, red: {value: 0}, ground: {value: C('#fff')}};
  const mat = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,cloud,sunC,sunD,ground;uniform float night,noon,dark,t,flat_,red,stars,glow;${SKY_GLSL}
    void main(){vec3 q=normalize(d);vec3 c=skyAt(q,1.-flat_);if(dark>.01){vec4 n=textureLod(neb,vec2(atan(q.x,-q.z)/6.28318+.5,asin(clamp(q.y,-1.,1.))/3.14159+.5),0.);float y=abs(q.y);vec3 k=mix(low*.55,mid,smoothstep(0.,.16,y));k=mix(k,top,smoothstep(.1,.6,y))+vec3(.05,.07,.16)*n.r*n.r;vec2 a=vec2(atan(q.x,-q.z),asin(clamp(q.y,-1.,1.)));k+=vec3(1.,.82,.8)*(dots(a*vec2(cos(a.y),1.)*46.,.955,.10)*1.9+dots(a*vec2(cos(a.y),1.)*128.,.90,.17)*.75);c=mix(c,k,dark);}if(flat_<.5){vec3 r=normalize(cross(vec3(0.,1.,0.),sunD)),up=cross(sunD,r);vec2 m=vec2(dot(q,r),dot(q,up))/mix(mix(.040,.085,noon),.60,dark);float l=length(m)+(dot(q,sunD)<0.?9.:0.);float bite=smoothstep(.86,.90,length(m-mix(vec2(.40,.24),vec2(2.4,1.),max(night,noon))));vec3 face=sunC*(1.-red)*(1.-.16*night*texture(puff,m*.2+.4).g);c+=face*(1.-smoothstep(.97,1.01,l))*bite*mix(2.3,1.7,night)*glow*(1.-dark);c*=1.-dark*(1.-smoothstep(.97,1.01,l))+sunC*exp(-l*1.15)*.30*glow;if(noon>.01){float an=atan(m.y,m.x),ray=(pow(.5+.5*sin(an*12.+.25*sin(t*.4)*3.),5.)+.6*pow(.5+.5*sin(an*7.-t*.12),9.))*(1.-.985*dark);c+=noon*sunC*(ray*exp(-l*.42)*.55*smoothstep(1.,1.5,l)+vec3(.9,.45,.12)*exp(-abs(l-1.32)*22.)*.8*(1.-dark))+dark*smoothstep(.98,1.02,l)*(vec3(2.4,1.5,.8)*exp(-(l-1.)*11.)+vec3(.30,.34,.5)*exp(-(l-1.)*4.6)*(.22+ray));} ${redMoon('smoothstep(.35,.7,texture(puff,m*.2+.4).g)')}}else c=mix(c,ground,smoothstep(.02,-.3,q.y)*.7);gl_FragColor=vec4(c,1.);}`});
  installSky(mat);
  const mesh = new T.Mesh(new T.SphereGeometry(1, 48, 32), mat); mesh.renderOrder = 10; /* last of the solid things: only where nothing covers it, its stars are worked out */ mesh.frustumCulled = false;
  const pm = new T.PMREMGenerator(renderer), es = new T.Scene(), em = new T.Mesh(mesh.geometry, mat); em.frustumCulled = false; es.add(em); let env = null, made = ''; const soft = PHONE ? softLight(renderer) : null;
  // now.dir: where the moon stands in the picture. now.light: where its light comes from; the same side and height, but always a little from the front, or everything you see would lie in its own shadow.
  const now = {light: new T.Vector3(0, 1, 0), hemi: [C('#fff'), C('#fff')], power: 1, sun: C('#fff'), strength: 1, fog: C('#fff'), exposure: 1, dir: u.sunD.value, night: 0}, q = C('#fff');
  // k: {dusk, night} from 0 to 1. path: {sun, moon, wide}: how far each is on its way from the east (0, right) to the west (1, left); without it both stand still, as on the title screen.
  function hour({dusk = 0, night = 0, mood = {}, path = null}) {
    // Here the dragon's sun stands higher than the shared code puts it, and dusk is violet, comes late, and never in the morning. (still: the title screen and the party say themselves how late it is)
    if (path && !path.still) { path = {...path, sun: T.MathUtils.lerp(path.sun, DUEL, morning.duel)}; if (path.high == null) dusk = Math.min(1, Math.max(clock.light, clock.part === 'night' ? 0 : 0.6 * (1 - morning.duel) * T.MathUtils.smoothstep(path.sun, 0.76, 0.92))); }
    const part = KEYS.filter(k => MOODS[k]).map(k => [MOODS[k], (mood[k] || 0) * (k === 'dawn' || k === 'heaven' || k === 'noon' || k === 'eclipse' ? 1 : (1 - night * 0.7) * (1 - dusk * 0.6))]).filter(p => p[1] > 0.002), day = Math.max(mood.dawn || 0, mood.heaven || 0); u.noon.value = Math.max(mood.noon || 0, mood.eclipse || 0); u.dark.value = mood.eclipse || 0; u.stars.value = 1 - Math.max(mood.dawn || 0, (mood.noon || 0) * 1.08) * 0.92 - (mood.heaven || 0) * 0.55; u.glow.value = 1 - day * 0.45;
    const mix = (i, to) => { to.set(HOURS.day[i]).lerp(q.set(HOURS.dusk[i]), dusk).lerp(q.set(HOURS.night[i]), night); for (const [m, w] of part) to.lerp(q.set(m[i]), w); return to; }, num = i => part.reduce((v, [m, w]) => T.MathUtils.lerp(v, m[i], w), T.MathUtils.lerp(T.MathUtils.lerp(HOURS.day[i], HOURS.dusk[i], dusk), HOURS.night[i], night));
    mix(0, u.top.value); mix(1, u.mid.value); mix(2, u.low.value); mix(3, u.cloud.value); mix(4, now.sun); u.sunC.value.copy(now.sun); now.strength = num(5); mix(6, now.hemi[0]); mix(7, now.hemi[1]); now.power = num(8); mix(9, now.fog); now.exposure = num(10); u.night.value = now.night = night; u.ground.value.copy(now.hemi[1]).multiplyScalar(0.4 * now.power);
    const a = night < 0.5 ? new T.Vector3(...SUN.day).lerp(new T.Vector3(...SUN.dusk), Math.max(dusk, night * 2)) : new T.Vector3(...SUN.night); if (path?.high == null && night > 0.35 && night < 0.65) now.strength *= 0.35 + 0.65 * Math.abs(night - 0.5) / 0.15; u.sunD.value.copy(a).normalize(); now.light.copy(u.sunD.value);
    if (path) { // east and west lie at the edges of the picture, so it crosses the whole sky you see. Before it rises and after it sets it hides in the clouds.
      const moon = night >= 0.5, k = moon ? path.moon : path.sun, up = Math.sin(Math.PI * T.MathUtils.clamp(k, 0, 1)), side = Math.cos(Math.PI * T.MathUtils.clamp(k, 0, 1)), sink = moon ? (1 - night) * 2 : night * 2, turn = side * path.wide, high = path.high ?? 0.05 + 0.15 * up - sink * 0.14;
      u.sunD.value.set(Math.sin(turn) * Math.cos(high), Math.sin(high), -Math.cos(turn) * Math.cos(high)); now.light.set(side * 0.75, 0.42 + 0.34 * up, 0.55).normalize(); }
    if (!skyPath(u,now.light) && mood.eclipse > 0.5) { u.sunD.value.set(0, -0.21, -1).normalize(); now.light.set(0.45, 0.62, 0.65).normalize(); } // the planet stands right before the sun
    return now;
  }
  let madeAt = 0; function mirror(scene, own, first) { const key = own ?? [now.night.toFixed(1), u.low.value.getHexString().slice(0, 3)].join(), t = performance.now(); if (key === made || !own && !first && made && t - madeAt < 1500) return; made = key; madeAt = t; /* at most every 1.5 s: each new light stops the picture for a moment */ u.flat_.value = 1; const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; const made3 = pm.fromScene(es, 0.015, 0.1, 10, {size: PHONE ? 128 : 256}); renderer.toneMapping = tm; u.flat_.value = 0; if (env) { refill(made3.texture); made3.dispose(); } else { env = made3; keepBackdrop(renderer, env); } soft?.(env); scene.environment = env.texture; }
  // The new light is copied into the picture everything already uses. A new picture made every surface in the game look up its shader again: a stop of about 50 ms, many times in every dawn, dusk and change of land.
  const paste = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, uniforms: {from: {value: null}}, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D from;void main(){gl_FragColor=texelFetch(from,ivec2(gl_FragCoord.xy),0);}'})), flatEye = new T.Camera(), ps = new T.Scene(); paste.frustumCulled = false; ps.add(paste);
  function refill(texture) { const to = renderer.getRenderTarget(); paste.material.uniforms.from.value = texture; renderer.setRenderTarget(env); renderer.render(ps, flatEye); renderer.setRenderTarget(to); }
  return {mesh, u, now, hour, mirror};
}
