// The first time something is drawn into a new kind of picture, the graphics driver builds a program for exactly that (Metal: a pipeline), 40 to 130 ms each for the large materials,
// also when WebGL has long said that the program is ready. The castle's first picture needs about 130 of them: the page stood still for 1.4 s (Arnaud, 31 December 2026). So that picture is drawn in slices, unseen:
// one slice in each picture of the page, right before that is drawn, with new draws only until they have cost about one picture's time; everything else in it is left out.
const SHOWN = new WeakMap; // geometry: how its points lie in memory
const layout = g => { let k = SHOWN.get(g); if (!k) SHOWN.set(g, k = Object.entries(g.attributes).map(([n, a]) => n + a.itemSize + (a.array || a.data?.array)?.constructor.name + (a.normalized ? 'n' : '') + (a.data?.stride ?? '')).sort().join()); return k; };
/** each(f): f() at the start of every picture of the page, until it answers yes. again(target): is this picture drawn anew all the time? Only there may something be left out: what is painted once would keep the hole */
export function createSlices(R, each, again, most = 18) { // most: when a slice has cost this many ms, the next new draw waits for the next picture
  const seen = new Set, gl = R.getContext(), draw = R.renderBufferDirect, S = {spent: 0, waits: 0, log: []};
  const slim = (camera, scene, geometry, material, object, group) => {
    const to = R.getRenderTarget(), p = R.properties.get(material).currentProgram, key = [to ? to.texture.uuid : 0, p ? p.id : material.uuid, material.blending, material.transparent, material.premultipliedAlpha, material.colorWrite, object.isPoints || object.isLine || 0, !!object.instanceColor, layout(geometry)].join();
    if (seen.has(key)) { if (again(to)) return; draw(camera, scene, geometry, material, object, group); return; }
    if (again(to) && S.spent >= most) { S.waits++; return; }
    const t = performance.now(); draw(camera, scene, geometry, material, object, group); gl.getError(); S.spent += performance.now() - t; seen.add(key); // the question waits until the driver has built it: a fence says yes long before in Safari
  };
  /** each of the places: in slices until nothing in it is new, then once whole */
  S.run = places => { let i = 0, whole = false, n = 0; return each(() => {
    if (i >= places.length || gl.isContextLost()) return true;
    S.waits = S.spent = 0; R.slices = true; if (!whole) R.renderBufferDirect = slim; try { places[i](n++ > 0 && !whole); } finally { R.renderBufferDirect = draw; R.slices = false; }
    S.log.push(Math.round(S.spent)); if (whole) { i++; whole = false; } else if (!S.waits) whole = true;
    return false;
  }); };
  return S;
}
