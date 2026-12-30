// The pages of the great book turn while E is held to leave (Arnaud, 30 December 2026: "can you turn page of books while holding E to leave"). Drawn and moved by Astra 6.3 high. stage.js says what is held.
//   const pages = createPages(T, book, {still});  each picture: pages.update({open, hold, away, gone, dt, now})   hold: 0 to 1, how long E has been held; gone: she is taken; away: seconds since then
// The griffin keeps the game's own surface (mat.js): only the place of its points is Astra's. Workshop: /mnt/project-files/library-pages/ (kit, brief, films).
// The illuminations. Three quires of three plates, with a gilt swatch in the margin.
function illuminations(T) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d'), tau = Math.PI * 2;
  const ink = '#261525', bronze = '#bc6937', gold = '#ffbd58', ivory = '#ffe49a';
  function path(d, fill = gold, stroke, width = 2) {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
  }
  function disk(x, y, r, color, line = 0) {
    c.beginPath(); c.arc(x, y, r, 0, tau);
    if (line) { c.lineWidth = line; c.strokeStyle = color; c.stroke(); }
    else { c.fillStyle = color; c.fill(); }
  }
  function star(x, y, r, color = ivory) {
    c.save(); c.translate(x, y); c.scale(r, r);
    path('M0 -1.5 Q.12 -.1 1 0 Q.12 .1 0 1.5 Q-.12 .1 -1 0 Q-.12 -.1 0 -1.5', color);
    c.restore();
  }
  function pair(draw) {
    c.save(); draw(); c.scale(-1, 1); draw(); c.restore();
  }
  function rays(n, r, l, w, color) {
    c.save();
    for (let i = 0; i < n; i++) {
      c.rotate(tau / n);
      path(`M0 ${-r} l${w} 0 L0 ${-l + (i % 2) * 9} L${-w} ${-r}Z`, color);
    }
    c.restore();
  }
  function tower(x, y, w, h, light, dark) {
    c.save(); c.translate(x, y); c.scale(w / 30, h / 120);
    path('M-14 120V5H14V120 M-19 6L0 -47L19 6Z M-1 -47V-61Q9 -68 25 -57L1 -52', light, dark, 2);
    path('M4 120V8H13V120 M1 -38L16 4H6Z M-6 34V22Q-3 12 0 22V34Z M-6 59V47Q-3 37 0 47V59Z', dark);
    c.restore();
  }
  function castle() {
    rays(60, 68, 96, 1.8, bronze);
    disk(0, 0, 70, gold); disk(0, 0, 65, ivory, 2);
    path('M-90 47L-53 11L-21 26L0 -23L28 12L55 -6L93 45V62H-90', bronze);
    tower(0, -40, 28, 102, ink, bronze);
    pair(() => {
      tower(34, -9, 21, 73, ink, bronze);
      tower(59, 21, 14, 53, ink, gold);
      tower(17, 15, 23, 58, ink, gold);
    });
    path('M-107 53L-47 41L-32 48L0 28L38 44L51 39L103 64L66 62L34 75L9 73L-4 90L-26 77L-66 72Z', ink, gold);
    path('M-9 62V51Q0 24 9 51V62L34 68H10L21 74L-1 86L8 76L-22 70L10 66Z', ivory);
    pair(() => path('M35 55L71 58L43 59L51 62L23 61Z', bronze));
  }
  function doorway() {
    const arch = 'M-57 96V-12Q-57 -57 0 -90Q57 -57 57 -12V96Z';
    const sun = c.createRadialGradient(0, 39, 3, 0, 20, 107);
    sun.addColorStop(0, '#fffdea'); sun.addColorStop(.52, '#ffdc77'); sun.addColorStop(1, '#e96322');
    rays(66, 64, 115, 2.4, bronze);
    path(arch, ink, gold, 14); path(arch, sun, ink, 7);
    c.save(); c.clip(new Path2D(arch));
    c.translate(0, 34); rays(74, 9, 139, 1.8, ivory); disk(0, 0, 29, ivory, 1.5);
    disk(0, 0, 19, '#fffef3'); c.translate(0, -34);
    pair(() => {
      tower(48, 0, 19, 83, bronze, gold); tower(32, 24, 11, 51, bronze, gold);
      path('M6 48L60 20V100H8Z', '#cb602a');
    });
    c.restore();
    pair(() => {
      path('M6 48L57 34L88 2V96H6Z', ink);
      path('M57 47V-12Q57 -57 0 -90 M66 52V-10Q66 -61 14 -91', null, ivory, 2);
      path('M69 51L88 12L94 -58L99 12L146 55L102 39L125 62L69 72Z', ink, gold);
      star(94, -43, 9);
    });
    for (let i = 0; i < 9; i++) {
      const w = 12 + i * i * .93, y = 44 + i * 3 + i * i * .41;
      path(`M${-w} ${y}h${2*w}l5 8H${-w-5}Z`, i < 3 ? gold : bronze);
      path(`M${-w} ${y}h${2*w}`, null, ivory, 2.5);
    }
    star(0, -43, 12); star(0, 34, 16, '#ffffff');
  }
  function moth() {
    disk(0, -4, 69, bronze, 1.5); disk(0, -4, 61, bronze, 3);
    pair(() => {
      path('M5 -9Q43 -58 120 -67Q110 4 57 8Q98 46 39 85Q47 64 18 42L7 22Z', gold, ink, 3);
      path('M13 -8Q61 -50 107 -56Q84 7 31 -2L80 -34Z M14 13Q68 -3 56 48L38 23L46 52Z', ink);
      disk(72, -28, 13, bronze); disk(72, -28, 9, ink); star(72, -28, 6);
      path('M0 -17Q17 -79 49 -68 M8 4L85 -9', null, ivory);
    });
    path('M0 -27Q17 -14 0 62Q-17 -14 0 -27', ivory, ink, 3); star(0, -65, 12);
  }
  function key() {
    rays(40, 46, 85, 2, bronze);
    c.rotate(.64); disk(0, -44, 32, gold, 9); disk(0, -44, 18, bronze, 3);
    path('M-7 -14H7V46H34V57H24V66H34V76H7V84H-7Z M-16 -10H16V-1H-16Z', gold, ink);
    star(0, -44, 10); path('M-3 -8V78', null, ivory, 2);
  }
  function blade() {
    rays(32, 38, 89, 3, bronze);
    pair(() => path('M5 -35L5 -65L0 -81L-5 -65L-5 -35L-68 -52L-49 -25L-12 -21L-10 48L0 91L12 -21Z', gold, ink));
    path('M0 -13L9 -21L7 46L0 81Z', bronze); disk(0, -29, 13, ink, 4); star(0, -29, 7, ink);
  }
  function moon() {
    disk(0, 0, 84, bronze, 2); disk(0, 0, 75, gold); disk(25, -23, 67, ink);
    for (let i = 0; i < 11; i++) star(26 + 42*Math.cos(i*tau/11), -18 + 42*Math.sin(i*tau/11), 4);
    star(26, -18, 19);
    path('M-123 34Q-98 17 -70 30Q-43 4 -14 32L-55 38Z M0 50L37 39Q68 11 89 33L128 45Z', bronze, ink);
  }
  function eye() {
    rays(48, 43, 89, 3, gold);
    path('M-121 0Q0 -102 121 0Q0 102 -121 0Z', gold, ink, 5);
    disk(0, 0, 45, ink); disk(0, 0, 37, bronze, 3); disk(0, 0, 30, gold); disk(0, 0, 20, ink); star(-7, -9, 10);
  }
  function rose() {
    disk(0, 0, 88, gold, 2);
    for (let i = 0; i < 11; i++) {
      c.rotate(tau/11);
      path('M0 -23Q-32 -54 0 -82Q32 -54 0 -23Z', bronze, gold);
      path('M0 -34L-6 -57L0 -74L6 -57Z', ink); star(0, -55, 4);
    }
    disk(0, 0, 24, ink, 5); disk(0, 0, 21, gold, 3); star(0, 0, 13);
  }
  function lyre() {
    rays(40, 60, 94, 2, bronze);
    for (let x = -24; x <= 24; x += 8) path(`M${x} -48V54`, null, ivory, 2);
    path('M-54 -49H54 M-43 68H43', null, gold, 8);
    pair(() => {
      path('M0 39Q68 23 43 -28Q23 -88 74 -72Q44 -63 66 -21Q90 26 20 64H0', gold, ink);
      path('M27 45Q76 18 59 -18Q70 15 27 45', ink);
      star(52,-49,7,ink);
    });
    star(0,-71,9);
  }
  const plates = [moon, key, rose, blade, eye, moth, lyre, castle, doorway];
  let seed = 49;
  function noise() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
  plates.forEach((draw, i) => {
    c.save(); c.translate(170 + i%3*340, 128 + Math.floor(i/3)*256);
    const wash = c.createRadialGradient(0, 0, 30, 0, 0, 202);
    wash.addColorStop(0, ['#512435','#5c2920','#283047'][i%3]); wash.addColorStop(1, '#220f1c');
    c.fillStyle = wash; c.fillRect(-170,-128,340,256);
    c.save();
    for (let j = 0; j < 46; j++) star(284*noise()-142, 180*noise()-90, 1+noise()*3, bronze);
    draw(); c.restore();
    c.strokeStyle = bronze; c.lineWidth = 3; c.strokeRect(-155,-113,310,226);
    c.strokeStyle = gold; c.lineWidth = 1.5; c.strokeRect(-149,-107,298,214);
    pair(() => {
      pairVertical();
      c.scale(1,-1); pairVertical();
      function pairVertical() {
        path('M149 107H78L113 99Q132 96 138 77L149 48Z', bronze, ink);
        path('M143 101L119 97L134 91L141 78Z', gold);
        star(134, 92, 6, ink); star(0, 106, 8);
      }
    });
    for (let j = 0; j < 4700; j++) {
      c.fillStyle = j%3 ? '#12091730' : '#ffc5711d';
      c.fillRect(noise()*334-167,noise()*250-125,1+noise()*3,1);
    }
    c.restore();
  });
  c.fillStyle = gold; c.fillRect(0,768,1024,256);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Page coordinates are metres from the binding, foot and mid-surface.
const bend = `
uniform mat4 toPage;
uniform float unfold;
varying vec3 paperLight;

vec3 foldPage(vec3 q, vec4 sweep, vec4 stock) {
  float u = q.x / 6.05;
  float v = q.y / 4.5;
  float angle = sweep.x + sweep.y * (0.66 - u*u)
              + sweep.z * (v - 0.53) * (0.45 + u);
  float a = cos(angle);
  float b = sin(angle);
  float arc = u*(1.44-0.29*smoothstep(1.1,1.75,sweep.x));
  float arch = sweep.w * arc*(2.0-arc);
  float pivot = mix(1.0,smoothstep(0.0,2.4,q.x),unfold);
  float r = q.x * (1.0 - sweep.w * (0.22 - 0.08*v)) - 0.34*b*pivot;
  float h = q.y + arch * (2.06 - 1.84*v);
  float curl = stock.y*u*u*(0.77 + 0.36*v);
  float d = stock.x + q.z + curl;
  r -= curl*curl*0.65;
  h -= curl*curl*0.21*v;
  return vec3(-3.0 + r*a - d*b, 0.19 + h, 0.34 + r*b + d*a);
}
`;
function bindPaper(material, leaves, matrix, depth, relief, unfold) {
  const own = relief && !depth ? relief.material : null, skin = relief?.skeleton, eyeAt = skin ? skin.bones.findIndex(b => b.name === 'eye') : -1;
  const uniforms = {unfold, toPage: {value: matrix}};
  let header = relief ? '' : 'attribute float folio;\n';
  let select = 'vec4 sweep = turn0; vec4 stock = layer0;\n';
  const size = relief ? 1 : leaves.length;
  for (let i = 0; i < size; i++) {
    uniforms['turn'+i] = {value: leaves[i].sweep};
    uniforms['layer'+i] = {value: leaves[i].stock};
    header += `uniform vec4 turn${i}; uniform vec4 layer${i};\n`;
    if (i) select += `if (folio > ${i-.5}) { sweep = turn${i}; stock = layer${i}; }\n`;
  }
  const prepare = relief ? '' : `
    p.z *= mix(0.002,1.0,unfold);
    p.x += (1.0-unfold)*(0.38-0.16*p.x);
  `;
  if (eyeAt >= 0) { uniforms.eyeTurn = {value: relief.userData.eyeTurn}; header += `${depth ? 'attribute vec4 _kj; ' : ''}uniform mat4 eyeTurn;
`; }
  const point = eyeAt >= 0 ? `(toPage * (abs(_kj.y-${eyeAt}.0) < 0.5 ? eyeTurn : mat4(1.0)) * vec4(position,1.0)).xyz` : '(toPage * vec4(position,1.0)).xyz', unmoved = eyeAt >= 0 ? `((abs(_kj.y-${eyeAt}.0) < 0.5 ? eyeTurn : mat4(1.0)) * vec4(position,1.0)).xyz` : 'position';
  const key = (depth ? 'folioDepth' : 'folio') + size + (own ? own.customProgramCacheKey() : '');
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = shader => {
    own?.onBeforeCompile(shader);
    Object.assign(shader.uniforms, uniforms);
    let s = header + bend + shader.vertexShader.replace('void main() {', 'void main() {\n'+select);
    s = s.replace('#include <begin_vertex>', `
      ${depth ? `vec3 p = ${point};
      ${prepare}
      vec3 base = foldPage(p,sweep,stock);` : ''}
      vec3 transformed = base;
      ${relief ? `if (unfold == 0.0) transformed = ${unmoved};` : ''}
    `);
    if (!depth) {
      s = s.replace('#include <beginnormal_vertex>', `
        vec3 p = ${point};
        ${prepare}
        vec3 base = foldPage(p,sweep,stock);
        vec3 du = normalize(foldPage(p+vec3(0.01,0.0,0.0),sweep,stock)-base);
        vec3 dv = normalize(foldPage(p+vec3(0.0,0.01,0.0),sweep,stock)-base);
        vec3 dn = normalize(cross(du,dv));
        vec3 n = normalize(mat3(toPage)*normal);
        vec3 objectNormal = mat3(du,normalize(cross(dn,du)),dn)*n;
        ${relief ? 'if (unfold == 0.0) objectNormal = normal;' : ''}
        float edge = smoothstep(4.5,6.1,p.x);
        float pool = max(0.0,1.0-length((p.xy-vec2(3.1,1.8))*vec2(0.27,0.37)));
        paperLight = vec3(stock.z,stock.w,pool);
        paperLight.x += stock.z*edge*1.35 + max(0.0,-n.z)*stock.z*(0.2+pool*0.95);
      `);
      shader.fragmentShader = 'varying vec3 paperLight;\n' + shader.fragmentShader.replace('#include <lights_physical_fragment>', `
        #include <lights_physical_fragment>
        vec3 warmth = vec3(1.0,0.58,0.23);
        totalEmissiveRadiance += (diffuseColor.rgb + vec3(0.115,0.058,0.024)) * warmth * paperLight.x;
        totalEmissiveRadiance += paperLight.y * (0.06+paperLight.z*paperLight.z*2.35) * diffuseColor.rgb * vec3(1.,0.78,0.52);
      `);
    }
    shader.vertexShader = s;
  };
  return material;
}

function sheets(T, count) {
  const points = [], uv = [], indices = [], ids = [];
  const cols = 25, rows = 8, stride = cols + 1, face = stride * (rows + 1);
  let page;
  function vertex(x, y, z, tile, u, v) {
    ids.push(page);
    points.push(x,y,z);
    uv.push((tile%3*340 + 4 + 332*u)/1024, 1-(Math.floor(tile/3)*256 + 4 + 248*(1-v))/1024);
  }
  function quad(a,b,c,d) { indices.push(a,b,c,c,d,a); }
  function append(plate) {
    const first = points.length/3;
    for (let side = 0; side < 2; side++) {
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
        const u = i/cols, v = j/rows, k = points.length/3;
        vertex(.13 + 5.92*u, 4.5*v, side ? -.016 : .016, plate + side, side ? 1-u : u, v);
        if (i && j) {
          if (side) quad(k-stride-1,k-1,k,k-stride);
          else quad(k-stride-1,k-stride,k,k-1);
        }
      }
    }
    function rim(start, step, count) {
      for (let i = 0; i <= count; i++) {
        const k = points.length/3, a = first + start + i*step;
        for (const n of [a, a+face]) vertex(points[n*3],points[n*3+1],points[n*3+2],9,.5,.5);
        if (i) quad(k-2,k-1,k+1,k);
      }
    }
    rim(0,1,cols); rim(cols,stride,rows); rim(face-1,-1,cols); rim(face-stride,-stride,rows);
  }
  for (page = 1; page <= count; page++) append(page === count ? 8 : count === 2 ? 6 : 2*page-2);
  const g = new T.BufferGeometry();
  g.setAttribute('folio',new T.Float32BufferAttribute(ids,1));
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

const clamp = t => Math.max(0,Math.min(1,t));
function smooth(a,b,t) {
  const f = clamp((t-a)/(b-a));
  return f*f*(3-2*f);
}

export function createPages(T, book, {still}) {
  const {root, right, leaf, halo, door} = book;
  const unfold = {value: 0};
  const atlas = illuminations(T), parts = [], leaves = [];
  const initial = leaf.root.visible, haloZ = halo.position.z;
  const starts = [0,.125,.23,.322,.4], ends = [.56,.66,.749,.831,.9], bows = [.35,.51,.44,.53,.49];
  const count = still ? 2 : 5;
  for (let i = 0; i <= count; i++) leaves.push({sweep: new T.Vector4(), stock: new T.Vector4()});
  function add(geometry, material, matrix, source) {
    const m = new T.Mesh(geometry, bindPaper(material,leaves,matrix,false,source,unfold));
    m.matrixAutoUpdate = false;
    m.frustumCulled = m.visible = false;
    m.receiveShadow = m.castShadow = true;
    const depth = new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking, side:T.DoubleSide});
    m.customDepthMaterial = bindPaper(depth,leaves,matrix,true,source,unfold);
    parts.push({m,source,matrix}); root.add(m);
  }
  leaf.root.traverse(o => {
    if (o.isSkinnedMesh) o.userData.eyeTurn = new T.Matrix4();
    if (o.isMesh) add(o.geometry,o.material.clone(),new T.Matrix4(),o);
  });
  add(sheets(T,count),new T.MeshStandardMaterial({map:atlas,roughness:.8}),new T.Matrix4());
  const offset = new T.Matrix4().makeTranslation(3.05,0,.043);
  let progress = 0, hinge = 0, fall = 0, retreat = 0, returnTime = 0, waiting = 0, active = false;
  function show(value) {
    active = value;
    leaf.root.visible = value ? false : initial;
    for (let k = 0; k < parts.length; k++) parts[k].m.visible = value;
  }
  function update({open,hold,away,gone,dt,now}) {
    if (!open) {
      if (active) {
        show(false);
        halo.position.z = haloZ;
      }
      progress = hinge = fall = retreat = returnTime = waiting = 0;
      return;
    }
    if (!active) show(true);
    // Re-grip takes up the remaining arc over the new hold.
    if (hold > 0) {
      fall = retreat = returnTime = 0;
      if (dt > 0) progress += (1-progress)*dt/(dt+.9*(1-hold));
      hinge = Math.min(.9,Math.max(progress*.9,hinge+dt));
    } else {
      // Ease into reverse. Short lifts return more slowly than a full sweep.
      const speed = Math.min(1.245,.42+1.68*progress);
      fall = Math.max(fall,Math.min(speed,fall+dt*24));
      progress = Math.max(0,progress - dt*fall*(1+.48*smooth(.86,.97,progress)));
      // Start closing once the griffin is almost home.
      if (progress < .158 && hinge > 0) {
        if (!retreat) retreat = hinge;
        returnTime += dt;
        hinge = Math.max(0,retreat-(retreat-.19)*returnTime/.164);
        if (returnTime >= .164 || retreat <= .19) hinge = 0;
      }
    }
    const time = progress*.9, exit = smooth(0,1.2,away);
    const spread = unfold.value = smooth(0,.092,time);
    const start = .86 - .65*smooth(.19,.89,hinge) - .07*exit;
    right.rotation.y = -start;
    waiting = gone ? waiting+dt : 0;
    const wake = smooth(0,.56,waiting);
    const tide = .5+.5*Math.sin(3.35*now+.63*Math.sin(1.47*now));
    const breath = wake*(.7*tide+.3*(.5+.5*Math.sin(4.63*now)));
    const wind = still ? 0 : wake*tide*(1.37+.13*Math.cos(1.19*now));
    door.material.uniforms.a.value = 1 + .6*progress + exit;
    // Keep the billboard behind the print as the cover opens out.
    halo.position.z = haloZ - 1.05*smooth(.16,.71,hinge);
    halo.scale.setScalar(6 + 1.8*progress + 1.6*exit + .72*breath);
    for (let i = 0; i <= count; i++) {
      const {sweep,stock} = leaves[i], last = i === count;
      // In reduced motion the castle is pasted to the griffin's verso.
      if (still && i === 1) {
        sweep.copy(leaves[0].sweep);
        stock.copy(leaves[0].stock);
        stock.x -= .131+.046*spread;
        continue;
      }
      const t = last ? 0 : still ? progress : clamp((time-starts[i])/(ends[i]-starts[i]));
      const f = smooth(0,1,t+.053*smooth(.21,.49,t)*(1-smooth(.49,.95,t))), arc = 4*f*(1-f);
      const rise = clamp(f/.26);
      const lift = rise*(2-rise)*(1-smooth(i ? .455 : .38,i ? .95 : .88,f));
      const angle = start + (Math.PI-.14-start)*f;
      const bow = arc * bows[i%5] * (1.54*smooth(.025,.56,f)-.66);
      const twist = arc * (.145 + .025*(i%3));
      // Pivot just ahead of the rod to fan even the inner edges apart.
      const packed = i ? -.0748+(count-i)*.0001 : .057;
      const loose = i ? -.05+(count-i)*.038 : .251;
      const layer = packed+(loose-packed)*spread - .34*Math.cos(start);
      const rest = 0.34*Math.cos(.14) - .27 - (i ? .13 + .042*i : 0);
      const give = still ? 0 : .085*smooth(.83,.94,t)*(1-smooth(.94,1,t));
      const breeze = i === count-1 ? wind : 0;
      const reflected = i === count-2 ? wind*1.65 : 0;
      sweep.set(angle,bow,twist,lift);
      stock.set(layer+(rest-layer)*f,-give-breeze,
        progress*(last ? .12 : .08+1.12*arc) + .12*breath + reflected, last ? .38*progress + 1.45*breath + 1.46*exit : 0);
    }
    // Preserve the animated eye and the model's quantisation transforms.
    leaf.root.updateMatrixWorld(true);
    if (!spread) right.updateMatrix();
    for (let i = 0; i < parts.length; i++) {
      const {source,matrix,m} = parts[i];
      if (!source) continue;
      matrix.identity();
      for (let o = source; o !== leaf.root; o = o.parent) matrix.premultiply(o.matrix);
      // Match the source model-view transform exactly before the first lift.
      m.matrix.identity();
      if (!spread) m.matrix.copy(matrix).premultiply(leaf.root.matrix).premultiply(right.matrix);
      m.matrixWorldNeedsUpdate = true;
      matrix.premultiply(offset);
      const k = source.skeleton?.bones.indexOf(leaf.J.eye) ?? -1; if (k >= 0) source.userData.eyeTurn.copy(leaf.root.matrixWorld).invert().multiply(leaf.J.eye.matrixWorld).multiply(source.skeleton.boneInverses[k]); // the game bends it by its joints
    }
  }
  function probe() {
    if (!active) return [];
    const result = [];
    for (let i = 0; i <= count; i++) {
      const {sweep:s,stock} = leaves[i];
      for (const depth of (i ? [0] : [0,.14])) {
        const pts = [], cols = 16, rows = 8;
        for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) {
          let x = i ? .13 + 5.92*k/(cols-1) : .05 + 6*k/(cols-1);
          if (i) x += (1-unfold.value)*(.38-.16*x);
          const u = x/6.05, v = j/(rows-1);
          const angle = s.x+s.y*(.66-u*u)+s.z*(v-.53)*(.45+u);
          const arc = u*(1.44-.29*smooth(1.1,1.75,s.x));
          const arch = s.w*arc*(2-arc);
          const pivot = 1-unfold.value*(1-smooth(0,2.4,x));
          let r = x*(1-s.w*(.22-.08*v))-0.34*Math.sin(angle)*pivot;
          let h = 4.5*v + arch*(2.06-1.84*v);
          const curl = stock.y*u*u*(.77+.36*v);
          const d = stock.x+depth+curl;
          r -= curl*curl*.65;
          h -= curl*curl*.21*v;
          const a = Math.cos(angle), b = Math.sin(angle);
          pts.push([-3+r*a-d*b,.19+h,0.34+r*b+d*a]);
        }
        result.push({name:depth ? 'relief' : i ? 'folio'+i : 'griffin',cols,rows,pts});
      }
    }
    return result;
  }
  return {update,probe};
}
