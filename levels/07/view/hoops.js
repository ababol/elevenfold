import {smallHoop} from './change.js';
// The twin hoops of level 7 as the player sees them: a brass ring, the rock it stands on, and a thin sheet of water across the opening that ripples where an arrow goes through.
// The rules (rules/hoops.js) say where they are, how full, and where an arrow went in: o.how, o.wave (0.7 to 0 seconds), o.at (px from the middle), h.full.
import * as T from 'three';
import {X, S} from './kit.js';
import {FINE, shared} from './mat.js';
import {still, M} from './models.js';
const TURN = 0.98, Y0 = 312; // turned towards the camera, and a little after it when it is far to the side, so you always see its opening; an arrow along the road still goes straight in
const STAND = {spur: ['spur', 3.55, 3.55, -0.95], tall: ['spur-tall', 5.4, 5.55, -1.1]}; // file, its height, the height the rules ask for, how far behind the road
const water = uTime => new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {uTime, uFine: shared.uFine, wave: {value: 0}, at: {value: 0}, full: {value: 1}, seed: {value: 0}, hot: {value: 0}},
  vertexShader: 'varying vec2 p;void main(){p=position.xy/.95;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 p;uniform float uTime,wave,at,full,seed,hot,uFine;
  void main(){float d=length(p),t=uTime+seed,q=length(p-vec2(0.,at)),k=wave/.7,age=(1.-k)*2.6;
   float ring=k*exp(-pow((q-age)*5.,2.))*1.4+k*.5*sin(q*26.-age*30.)*exp(-q*1.6);
   float w=sin(23.*p.y+3.*p.x+sin(7.*p.x+t))*.046+.019*sin(51.*p.y+4.*sin(12.*p.x-t))+ring*.16;float a=p.x+.47*p.y+w;
   float edge=smoothstep(.86,.97,d+w*.42),glint=edge*.7+.6*smoothstep(.86,.98,cos(7.*a+t*.35))*smoothstep(.15,.83,d);
   vec3 c=mix(vec3(.012,.24,.32),vec3(.16,.66,.80),.45+.4*sin(8.*a));c=mix(c,vec3(.82,1.,1.),clamp(glint,0.,1.))+vec3(.5,1.1,1.2)*max(0.,ring)+(vec3(.55,.42,.12)+vec3(.35,.3,.1)*sin(uTime*7.))*hot;
   ${FINE ? `if(uFine>0.){
     // A deeper centre and a line of sky along the wet brass.
     float shine=smoothstep(.57,.98,d+w*.35);
     vec3 cold=c*vec3(.52,1.04,1.48)+vec3(.08,.72,1.15)*shine*shine;
     c=mix(c,cold,uFine*(1.-hot));
   }` : ''}
   float high=smoothstep(full*2.1-1.1,full*2.1-1.2,p.y+.05*sin(p.x*9.+t*2.));gl_FragColor=vec4(c,(.52+.45*clamp(glint+ring,0.,1.))*high);}`});
export function makeHoops(scene, uTime, rockMaterial) {
  const disc = new T.CircleGeometry(0.95, 40), made = new Map();
  const make = (o, i) => { const g = new T.Group(), ring = still('hoop'), sheet = new T.Mesh(disc, water(uTime)), stand = STAND[o.how], turned = new T.Group(); turned.add(ring, sheet); sheet.position.y = 1.05; sheet.renderOrder = 4; sheet.material.uniforms.seed.value = i * 2.7; const z = stand ? stand[3] : -0.5; turned.position.z = z; g.add(turned);
    if (stand) { const rock = still(stand[0], 0, {solid: FINE && rockMaterial}); rock.scale.y = stand[2] / stand[1]; rock.position.set(0, -stand[2], z); g.add(rock); } scene.add(g); g.position.set(X(o.x), (Y0 - o.y) * S - 1.05, 0); return {g, side: i % 2 ? 1 : -1, u: sheet.material.uniforms, sheet, turned}; };
  // reach: metres to each side in which they are drawn. eye: the camera's place
  // The pair before the open eye of the boss shines (hot).
  return function update(hoops, at, reach, eye) { let i = 0; for (const h of hoops) for (const o of [h.lo, h.hi]) { const near = Math.abs(X(o.x) - at) < reach; let m = made.get(o); i++; if (!near) { if (m) m.g.visible = false; continue; } if (!m) made.set(o, m = make(o, i)); m.g.position.y = (Y0-o.y)*S-1.05-smallHoop(o); m.g.visible = true; m.turned.rotation.y = m.side * TURN - Math.atan2(X(o.x) - eye.x, eye.z + 1) * 0.9; m.u.wave.value = o.wave; m.u.at.value = -o.at * S / 0.95; m.u.full.value = h.full; m.sheet.visible = h.full > 0.01; const lit = h.boss && LEVEL.eyeLit(h) ? 1 : 0; m.u.hot.value += (lit - m.u.hot.value) * 0.12; }
    const kept = new Set(hoops.flatMap(h => [h.lo, h.hi])); for (const [o, m] of made) if (!kept.has(o)) { m.g.removeFromParent(); m.sheet.material.dispose(); made.delete(o); } };
}
