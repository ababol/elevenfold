import {heavens,raiseGlobe} from './change.js';
// The two great changes of the last fight. fold: the world folds flat along the water and opens again as its other side (noon, the planet, home). curl: the road rolls up into a tiny round planet (warp.js), and the eye looks straight ahead at its middle.
//   const P = makePlanet({scene, camera, renderer, screen, W, focus});   P.set(dt) before anything is placed; it returns true when the road is straight again and the land has to come back
import * as T from 'three';
import {S, X, clamp01, lerp} from './kit.js';
import {morning} from './areas.js';
import {warp} from './warp.js';
import {views} from './view.js';
const RADIUS = 3 * 270 * S / (2 * Math.PI), soft = t => t * t * (3 - 2 * t), V = new T.Vector3(), O = {x: 0, y: 0};
const LINE = {noon: new T.Color(1, 0.86, 0.5), night: new T.Color(0.45, 0.75, 1)}, BEHIND = {noon: new T.Color(0.98, 0.62, 0.25), night: new T.Color(0.05, 0.07, 0.3)};
export function makePlanet({scene, camera, renderer, screen, W, focus}) {
  /* ---------- the last pass over the picture learns to fold. fold: [height of the water on the screen, 1 = open .. 0 = flat] ---------- */
  const last = screen.last, swap = (from, to, all) => { if (!last.fragmentShader.includes(from)) throw Error(`planet.js: core/view/screen.js has changed: ${from}`); last.fragmentShader = all ? last.fragmentShader.replaceAll(from, to) : last.fragmentShader.replace(from, to); };
  Object.assign(last.uniforms, {fold: {value: new T.Vector2(0.3, 1)}, lineC: {value: new T.Color(1, 0.9, 0.6)}, skyC: {value: new T.Color(0.1, 0.5, 0.65)}});
  const HEAD = 'void main(){vec3 c=texture2D(t,v).rgb', END = 'gl_FragColor=vec4(c,1.);}', at = last.fragmentShader.indexOf(HEAD); if (at < 0) throw Error('planet.js: core/view/screen.js has changed');
  last.fragmentShader = last.fragmentShader.slice(0, at) + last.fragmentShader.slice(at).replace(/,v([)+])/g, ',w_$1').replace('vec2 q=v-.5', 'vec2 q=w_-.5'); // everything is read at the folded place
  swap('void main(){vec3 c=', `uniform vec2 fold;uniform vec3 lineC,skyC;vec2 w_;void main(){w_=v;float f_=fold.y,o_=0.;if(f_<.999){float y=(v.y-fold.x)/max(f_,.004);o_=step(1.-fold.x,y)+step(y,-fold.x);w_.y=clamp(y+fold.x,0.,1.);w_.x=mix(v.x,.5+(v.x-.5)*(1.-.10*(1.-f_)*abs(y)),1.);}vec3 c=`);
  swap(END, `if(f_<.999){float d=abs(v.y-fold.x),e=max(0.,d-f_*mix(1.-fold.x,fold.x,step(v.y,fold.x)));float r=.5+.5*sin(v.x*90.+sin(v.x*37.)*4.);vec3 l=mix(lineC,skyC,smoothstep(0.,.55,e+.12*r*e));c=mix(c,l,o_);c+=lineC*(exp(-d*mix(60.,9.,f_*f_))*(1.-f_)*1.3+exp(-e*70.)*o_*.7);}${END}`); last.needsUpdate = true;
  /* ---------- the picture itself is bent; its shadows are drawn from the straight road ---------- */
  const draw = renderer.render; renderer.render = function (s, c) {
    if (!warp.k || s !== scene || c !== camera || renderer.getRenderTarget() !== screen.main) return draw.call(renderer, s, c);
    const sm = renderer.shadowMap, shade = sm.render; sm.render = (...a) => { warp.turn(false); shade.apply(sm, a); warp.turn(true); }; warp.turn(true); try { draw.call(renderer, s, c); } finally { sm.render = shade; warp.turn(false); } };
  function fold() {
    const L = last.uniforms, open = folding(), side = window.NOON ?? other.noon, dark = other.dark > 0.5 || window.CURLK > 0.5 ? 1 : 0, to = (window.NEXT ?? other.to ?? side) ? 'noon' : 'night'; if (!heavens()) { if (morning.eclipse !== dark) { morning.eclipse = dark; views.fresh = true; } if (morning.noon !== side) { morning.noon = side; views.fresh = true; } }
    V.set(focus.x, -0.5, 2.7).project(camera); L.fold.value.set(clamp01((V.y + 1) / 2), window.FOLD ?? soft(open)); L.lineC.value.copy(LINE[to]); L.skyC.value.copy(BEHIND[to]);
  }
  let shine = null; // the round canal hardly mirrors: it shows its own light
  return {
    set() {
      const k = window.CURLK ?? (other.globe ? Math.max((boss?.mode==='change'||boss?.mode==='fallen') ? .0005 : .03, soft(other.curl)) : 0), turned = !!W.round !== k > 0; if (turned) { W.globe(k > 0); const s = W.canal.uniforms.style.value; shine ??= s.x; s.x = k > 0 ? shine * 0.06 : shine; }
      if (k) { W.wetAt(X(p.x)); const R = RADIUS / k, tan = Math.tan(17 * Math.PI / 180), high = 7, far = Math.max(high, (RADIUS + 5.8) / camera.aspect) / tan, px = X(p.x), from = camera.position, z = lerp(from.z, far, k), y = lerp(from.y, 6.5 - far * tan, k), x = lerp(from.x, px, k);
        camera.fov = 34; camera.position.set(x, y, z); camera.rotation.set(0, 0, 0); camera.updateProjectionMatrix(); const see = [tan * camera.aspect, tan], P = camera.projectionMatrix.elements; // what one sees; the camera itself looks wider, so that nothing is left out that bends into the picture
        P[0] = 1 / 1.6 / Math.max(1, camera.aspect); P[5] = 1 / 1.6; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld(); warp.k = 1 / R; warp.set(camera, px, 0, see); focus.set(px, 0, 0); warp.at = {x: px, see}; } else warp.k = 0;
      if(k) raiseGlobe(W,shine);
      fold(); return turned && !k;
    },
    // Where a point of the straight road stands in the picture of the planet: [across, down, is it in front], 0 to 1. Nothing while the road is straight.
    project(x, y, z = 0) { if (!warp.k || !warp.at) return null; const o = warp.to(x, y, z, warp.at.x, 0, O); return [(o.x - camera.position.x) / camera.position.z * warp.b[2] / 2 + 0.5, 0.5 - (o.y - camera.position.y) / camera.position.z * warp.b[3] / 2, true]; },
  };
}
