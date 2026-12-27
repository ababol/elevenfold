// Red on the road where a blow of the hydra lands (rules/hydra.js, dangers()). A red field with a bright edge that fills from its middle while the blow comes and is full when it hits. Stripes that run show which way the blow goes. A thin line leads from a mouth to the place it aims at.
import * as T from 'three';
import {X, Y, S} from './kit.js';
const DEEP = 3.4, V = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', HEAD = 'varying vec2 u;uniform float uTime,k,run,faint,w;const vec3 RED=vec3(1.5,.035,.045);';
const FLOOR = `void main(){vec2 m=vec2(min(u.x,1.-u.x)*w,min(u.y,1.-u.y)*${DEEP.toFixed(1)});float side=min(m.x,m.y),edge=1.-smoothstep(.05,.13,side),along=run>0.?u.x:1.-u.x,full=1.-smoothstep(k*.5-.02,k*.5+.02,abs(u.x-.5)),a=mix(.24,.6,full);
  if(run!=0.){float q=fract((along*w-abs(u.y-.5)*1.6)/1.5-uTime*1.6);a=mix(.16,.5,smoothstep(.5,.56,q)*smoothstep(1.,.94,q))*(.5+.5*k);if(faint>.5){a*=.6*(1.-smoothstep(.35,1.,along));edge*=.4*(1.-smoothstep(.2,.8,along));}}
  gl_FragColor=vec4(RED,max(a,edge*.95));}`;
const LINE = 'void main(){float d=abs(u.y-.5)*2.;gl_FragColor=vec4(RED,(exp(-d*d*18.)*.85+exp(-d*d*3.)*.18)*(.3+.6*k)*smoothstep(0.,.12,u.x));}';
export function makeDangers(scene, crowd, {uTime}) {
  const uniforms = () => ({uTime, k: {value: 0}, run: {value: 0}, faint: {value: 0}, w: {value: 1}}), paint = (u, body) => new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: V, fragmentShader: HEAD + body});
  const piece = (shape, body, order) => () => { const u = uniforms(), m = new T.Mesh(shape, paint(u, body)); m.renderOrder = order; m.userData.u = u; return m; };
  const fields = crowd(piece(new T.PlaneGeometry(1, DEEP).rotateX(-Math.PI / 2), FLOOR, 3), 6), lines = crowd(piece(new T.PlaneGeometry(1, 0.4).translate(0.5, 0, 0), LINE, 5), 1);
  return list => {
    fields(list, (m, d) => { const w = Math.max(0.1, (d.b - d.a) * S), u = m.userData.u; m.position.set(X((d.a + d.b) / 2), 0.07, 0); m.scale.x = w; u.w.value = w; u.k.value = d.k; u.run.value = d.run || 0; u.faint.value = d.faint ? 1 : 0; });
    lines(list.filter(d => d.line), (m, d) => { const [a, b] = d.line, x = X(a[0]), y = Y(a[1]), dx = X(b[0]) - x, dy = Y(b[1]) - y; m.position.set(x, y, 0.2); m.rotation.z = Math.atan2(dy, dx); m.scale.x = Math.hypot(dx, dy); m.userData.u.k.value = d.k; });
  };
}
