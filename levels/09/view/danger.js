// Red on the road where a blow of the boss lands (rules/tide.js, dangers()). A red field with a bright edge; it fills from its middle while the blow comes, and is full when it hits. A field that runs shows the way the thing takes.
import * as T from 'three';
import {X, S} from './kit.js';
import {storm} from './areas.js';
const DEEP = 4.4, HIGH = 1.15, V = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const HEAD = 'varying vec2 u;uniform float uTime,k,run,faint,w;const vec3 RED=vec3(1.5,.035,.045);';
const make = (uTime, body, u) => new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime, ...u}, vertexShader: V, fragmentShader: HEAD + body});
const FLOOR = `void main(){vec2 m=vec2(min(u.x,1.-u.x)*w,min(u.y,1.-u.y)*${DEEP.toFixed(1)});float side=min(m.x,m.y),edge=1.-smoothstep(.05,.13,side),along=run>0.?u.x:1.-u.x;
  float full=1.-smoothstep(k*.5-.02,k*.5+.02,abs(u.x-.5));float a=mix(.26,.62,full);
  if(run!=0.){float z=abs(u.y-.5)*1.6,q=fract((along*w-z)/1.5-uTime*1.6);a=mix(.2,.62,smoothstep(.5,.56,q)*smoothstep(1.,.94,q))*(1.-smoothstep(.35,1.,along));edge*=1.-smoothstep(.2,.8,along);if(faint>.5){a*=.45+.55*k;edge*=.6;}}
  gl_FragColor=vec4(RED,max(a,edge*.95));}`;
const GLOW = `void main(){float e=smoothstep(0.,.35/max(w,.5),min(u.x,1.-u.x)),along=run>0.?u.x:1.-u.x;float a=pow(1.-u.y,2.2)*(.16+.44*k)*e;if(run!=0.)a*=(1.-smoothstep(.3,.95,along))*(faint>.5?.55:1.);gl_FragColor=vec4(RED,a);}`;
const LINE = `void main(){float d=abs(u.y-.5)*2.;gl_FragColor=vec4(RED,(exp(-d*d*18.)*.85+exp(-d*d*3.)*.18)*(.35+.65*k)*smoothstep(0.,.12,u.x));}`;
export function makeDangers(scene, crowd, {uTime}) {
  const flat = new T.PlaneGeometry(1, DEEP).rotateX(-Math.PI / 2), up = new T.PlaneGeometry(1, HIGH).translate(0, HIGH / 2, 0), one = new T.PlaneGeometry(1, 0.5).translate(0.5, 0, 0);
  const fields = crowd(() => { const u = {k: {value: 0}, run: {value: 0}, faint: {value: 0}, w: {value: 1}}, g = new T.Group(), a = new T.Mesh(flat, make(uTime, FLOOR, u)), b = new T.Mesh(up, make(uTime, GLOW, u)); a.position.set(0, 0.06, 0); b.position.set(0, 0.06, -0.35); a.renderOrder = 3; b.renderOrder = 4; g.add(a, b); g.userData.u = u; return g; }, 24);
  const lines = crowd(() => { const u = {k: {value: 0}, run: {value: 0}, faint: {value: 0}, w: {value: 1}}, m = new T.Mesh(one, make(uTime, LINE, u)); m.renderOrder = 5; m.userData.u = u; return m; }, 2);
  return {update(list) {
    fields(list, (g, d) => { const w = Math.max(0.1, (d.b - d.a) * S), u = g.userData.u; g.position.x = X((d.a + d.b) / 2); g.scale.x = w; u.w.value = w; u.k.value = d.k; u.run.value = d.run || 0; u.faint.value = d.faint ? 1 : 0; });
    lines(list.filter(d => d.from), (m, d) => { const at = storm.from, x = at ? at.x : X(d.from[0]), y = at ? at.y : (GROUND_Y - d.from[1]) * S, /* the line starts at the needle, wherever the flower has flown */ dx = X(d.to[0]) - x, dy = (GROUND_Y - d.to[1]) * S - y; m.position.set(x, y, 0.1); m.rotation.z = Math.atan2(dy, dx); m.scale.x = Math.hypot(dx, dy); m.userData.u.k.value = d.k; });
  }};
}
