// Bends the whole picture, whatever draws it: the road curls up into a small round planet with Sella on top (last form of the dragon, Arnaud, 2026-12-24: "final level mechanic should be crazy").
// The rules know nothing of it: they still walk on a straight road that is as long as the planet's girth. Every vertex shader of the game gets a few lines at its end that roll the picture up round Sella.
// Shadows, light and the mirror in the canal are worked out on the straight road, so they stay right.
//   install(gl) before the renderer is made.   warp.k: 1 / radius in metres, 0 = straight.   warp.set(camera, x, y) before the picture is drawn.   warp.on: only while the picture itself is drawn, not its shadows or mirror.
export const warp = {k: 0, on: false, a: new Float32Array(4), b: new Float32Array(4), c: new Float32Array(4),
  // eye: the camera, looking straight ahead. x, y: Sella's place on the road, metres. zoom: [wide, high], half of what one sees at 1 m.
  set(camera, x, y, zoom) { const P = camera.projectionMatrix.elements; this.a.set([this.k, 1 / P[0], 1 / P[5], y - camera.position.y]); this.b.set([x - camera.position.x, camera.position.z, 1 / zoom[0], 1 / zoom[1]]); },
  // Where a point of the road's world lands on the planet (metres). For the dragon, which flies round it, and for signs on the screen.
  to(x, y, z, cx, cy, out) { if (!this.k) { out.x = x; out.y = y; return out; } const R = 1 / this.k, a = Math.max(-Math.PI, Math.min(Math.PI, (x - cx) * this.k)), h = R + y - cy - Math.max(0, z - EDGE) * SLOPE; out.x = cx + Math.sin(a) * h; out.y = cy - R + Math.cos(a) * h; return out; }};
export const EDGE = 2.5, SLOPE = 0.9; // in front of the road the ground falls away, so one looks at the planet's round face: the canal
const TAIL = `
uniform highp vec4 uWarpA,uWarpB;
void main(){ unbent(); if(uWarpA.x>0.){ float w=gl_Position.w; vec2 q=gl_Position.xy*uWarpA.yz;
#ifndef STRAIGHT
 float R=1./uWarpA.x,a=clamp((q.x-uWarpB.x)*uWarpA.x,-3.14159265,3.14159265),h=max(0.,R+q.y-uWarpA.w-max(0.,uWarpB.y-w-${EDGE.toFixed(2)})*${SLOPE.toFixed(2)}*smoothstep(0.,.042,uWarpA.x));
 q=vec2(uWarpB.x+sin(a)*h,uWarpA.w-R+cos(a)*h);
#endif
 gl_Position.xy=q*uWarpB.zw; } }`;
export function install(gl) {
  const places = new WeakMap(), source = gl.shaderSource.bind(gl), use = gl.useProgram.bind(gl), VERTEX = gl.VERTEX_SHADER;
  gl.shaderSource = (s, text) => source(s, gl.getShaderParameter(s, gl.SHADER_TYPE) === VERTEX && /projectionMatrix\s*\*/.test(text) && !/xyww/.test(text) ? text.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void unbent()') + TAIL : text);
  let used = null; const zero = new Float32Array(4), tell = p => { let at = places.get(p); if (at === undefined) { at = gl.getUniformLocation(p, 'uWarpA'); at = at ? {a: at, b: gl.getUniformLocation(p, 'uWarpB'), k: NaN} : null; places.set(p, at); } if (!at) return; const k = warp.on ? warp.k : 0; if (k === 0 && at.k === 0) return; at.k = k; gl.uniform4fv(at.a, k ? warp.a : zero); if (k) gl.uniform4fv(at.b, warp.b); };
  gl.useProgram = p => { use(p); used = p; if (p) tell(p); };
  warp.turn = on => { warp.on = on; if (used) tell(used); };
  return gl;
}
