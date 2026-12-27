// The picture on its way to the screen: soft contact shadows, bloom around lights, and the final colours.
import {Temporal, savePose} from './temporal.js';
import {paintBlades} from './blades.js';
import * as T from 'three';
import {joints} from './models.js';
import {PHONE} from './mat.js';
// Bones go to the graphics chip before the picture, all at once. three.js sends each person's bones when it comes to draw them, and again for the mirror and the picture: each time Apple's graphics chips have to put the half-made picture aside
// (45 MB on an iPhone) and fetch it back, up to 25 times in one pass. That kept the phone so busy that it slowed itself down (recordings of 26 December 2026).
let picture = 0; const sent = new WeakMap(), updateBones = T.Skeleton.prototype.update; T.Skeleton.prototype.update = function () { if (picture && sent.get(this) === picture) return; updateBones.call(this); };
let pictures = 0; function sendBones(r, scene) { picture = 0; const now = ++pictures; scene.traverseVisible(o => { const s = o.isSkinnedMesh && o.skeleton; if (!s || sent.get(s) === now) return; sent.set(s, now); if(!PHONE) savePose(s); s.update(); if (!s.boneTexture) s.computeBoneTexture(); r.initTexture(s.boneTexture); }); picture = now; }
// What is hidden isn't worked out (two thirds of all things, mostly bones). It is marked instead, and catches up when it shows again.
let skip = false; T.Object3D.prototype.updateMatrixWorld = function (force) {
  if (this.matrixAutoUpdate) this.updateMatrix(); if (this.matrixWorldNeedsUpdate || force) { if (this.matrixWorldAutoUpdate) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); } this.matrixWorldNeedsUpdate = false; force = true; }
  for (const c of this.children) if (c.visible || !skip) c.updateMatrixWorld(force); else if (force) c.matrixWorldNeedsUpdate = true;
};
// A surface used on single things, on crowds and on people in turn made three.js look up its drawing program again each time, about 30 times a picture. So each of these uses has its own copy, which reads everything from the surface itself.
let ids = 1e8; const uses = new WeakMap(), useOf = o => (o.isInstancedMesh ? o.instanceColor ? 2 : 1 : 0) + (o.isSkinnedMesh ? 3 : 0);
function apart(r) { const draw = r.renderBufferDirect; r.renderBufferDirect = (camera, scene, geometry, m, o, group) => { let l = uses.get(m), k = useOf(o); if (!l) uses.set(m, l = {[k]: m}); draw.call(r, camera, scene, geometry, l[k] ||= Object.create(m, {id: {value: ids++}}), o, group); }; }
// Phones: what the graphics chip knows already isn't said again. In Safari each call goes to another program, which slows down with the phone: of 1566 calls in a picture about 500 only repeated something (upload settings, shadow matrices, colours that moved by less than anyone can see).
// Everything compares with what was really sent last, so small steps never add up to a visible one.
function quiet(gl) {
  const same = (a, b, n, e) => { for (let i = 0; i < n; i++) if (!(Math.abs(a[i] - b[i]) <= e)) return false; return true; }, own = name => gl[name].bind(gl);
  const pixel = own('pixelStorei'), stored = new Map(); gl.pixelStorei = (k, v) => { if (stored.get(k) !== v) { stored.set(k, v); pixel(k, v); } };
  const unit = own('activeTexture'), bind = own('bindTexture'), set = own('texParameteri'), bound = new Map(), known = new WeakMap(); let at = gl.TEXTURE0; // WebGL begins there
  gl.activeTexture = u => { at = u; unit(u); }; gl.bindTexture = (kind, t) => { bound.set(at * 1e5 + kind, t); bind(kind, t); };
  gl.texParameteri = (kind, k, v) => { const t = bound.get(at * 1e5 + kind); if (t) { let l = known.get(t); if (!l) known.set(t, l = new Map()); if (l.get(k) === v) return; l.set(k, v); } set(kind, k, v); };
  gl.canvas.addEventListener('webglcontextlost', () => { stored.clear(); bound.clear(); at = gl.TEXTURE0; }); // a chip that starts anew knows nothing
  const three = own('uniform3f'), v3 = new WeakMap(), now = [0, 0, 0]; gl.uniform3f = (p, x, y, z) => { if (p) { now[0] = x; now[1] = y; now[2] = z; const l = v3.get(p); if (!l) v3.set(p, [x, y, z]); else { if (same(l, now, 3, 2e-4)) return; l[0] = x; l[1] = y; l[2] = z; } } three(p, x, y, z); };
  const m4 = own('uniformMatrix4fv'), mats = new WeakMap(); gl.uniformMatrix4fv = (p, turn, a, ...more) => { if (p && !more.length) { const l = mats.get(p); if (!l || l.length !== a.length) mats.set(p, Float32Array.from(a)); else { if (same(l, a, a.length, 0)) return; l.set(a); } } m4(p, turn, a, ...more); };
}
// Phones: smooth edges for a few looks at the finished picture, after Timothy Lottes' FXAA: where the brightness jumps, the colours along the edge are mixed. Four samples for each point (as on a computer) cost a phone about a quarter of a picture.
const EDGES = `float li(vec3 c){float l=dot(c,vec3(.3,.59,.11));return sqrt(l/(1.+l));}
      vec3 smoother(vec3 m){float a=li(texture2D(t,v+px*vec2(-1.,-1.)).rgb),b=li(texture2D(t,v+px*vec2(1.,-1.)).rgb),c=li(texture2D(t,v+px*vec2(-1.,1.)).rgb),d=li(texture2D(t,v+px).rgb),e=li(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.03,hi*.10))return m;
       vec2 w=vec2(-((a+b)-(c+d)),(a+c)-(b+d));w=clamp(w/(min(abs(w.x),abs(w.y))+max((a+b+c+d)*.03125,.0078125)),-6.,6.)*px;vec3 A=.5*(texture2D(t,v-w/6.).rgb+texture2D(t,v+w/6.).rgb),B=A*.5+.25*(texture2D(t,v-w*.5).rgb+texture2D(t,v+w*.5).rgb);float k=li(B);return k<lo||k>hi?A:B;}`;
// Phones: whole surfaces first, then what is cut out of a picture (leaves), as Apple asks for: its chips leave out what is covered, but only by whole surfaces. Whole ones go by their surface, so that it changes less often, cut out ones from near to far.
const order = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.material.alphaTest > 0) - (b.material.alphaTest > 0) || (a.material.alphaTest > 0 ? a.z - b.z : a.material.id - b.material.id || a.z - b.z) || a.id - b.id;
export class Screen {
  constructor(renderer) {
    this.r = renderer; this.samples = PHONE ? 0 : 4; apart(renderer); if (PHONE) { renderer.setOpaqueSort(order); quiet(renderer.getContext()); } const half = {type: T.HalfFloatType, depthBuffer: false};
    this.main = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: this.samples}); this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    this.a = new T.WebGLRenderTarget(4, 4, half); this.b = new T.WebGLRenderTarget(4, 4, half); this.c = new T.WebGLRenderTarget(4, 4, half); this.d = new T.WebGLRenderTarget(4, 4, half);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.BufferGeometry()); this.quad.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.quad.geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.quad.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.quad);
    const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + fragmentShader});
    this.tier=0; if(!PHONE) this.temporal=new Temporal(pass);
    this.bright = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;vec3 a=texture2D(t,v+o).rgb;if(dot(a,vec3(1.))<1e6)c+=min(a,vec3(4.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.60,1.27,l),1.);}', {t: {value: null}, px: {value: new T.Vector2()}});
    this.blur = pass('uniform sampler2D t;uniform vec2 dir;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+dir*1.385).rgb+texture2D(t,v-dir*1.385).rgb)*.316;c+=(texture2D(t,v+dir*3.231).rgb+texture2D(t,v-dir*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', {t: {value: null}, dir: {value: new T.Vector2()}});
    const canopy={value:new T.Vector4()}, sunUV = {value:new T.Vector3()}, scatter = {value:new T.Color()}, altitude = {value:new T.Vector3()};
    this.ao = pass(`uniform vec3 sunUV;uniform sampler2D depth;uniform vec2 px,cam;uniform float near,far;
      float lin(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      // Snap both the depth lookup and its view ray to the same full-size texel.
      vec3 at(vec2 p){ivec2 cell=clamp(ivec2(p/px),ivec2(0),textureSize(depth,0)-1);
        p=(vec2(cell)+.5)*px;float d=lin(texelFetch(depth,cell,0).r);return vec3((p*2.-1.)*cam*d,-d);}
      void main(){vec2 centre=(floor(v/px+.25)+.5)*px;vec3 c=at(centre);if(-c.z>140.){gl_FragColor=vec4(1.,0.,0.,1.);return;}vec3 dx=at(centre+vec2(px.x,0.))-c,dx2=c-at(centre-vec2(px.x,0.)),dy=at(centre+vec2(0.,px.y))-c,dy2=c-at(centre-vec2(0.,px.y));vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
        float R=.64-c.z*.009,rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,sum=0.;for(int i=0;i<${PHONE?6:8};i++){float k=(float(i)+.5)/${PHONE?6:8}.,a=rot+float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*(.09+k*k)*R/(-c.z)/cam*.5;vec3 q=at(centre+o)-c;float l=length(q);sum+=max(0.,dot(q,n)/(l+.0001)-.085)*(1.-smoothstep(R*.14,R*1.65,l));}
        float ray=0.;
        ${PHONE?'':`if(sunUV.z>0. && -c.z>12.) {
          vec2 dir=sunUV.xy-v;
          for(int i=0;i<7;i++){
            vec2 s=v+dir*(float(i)+rot*.159)*.079;
            ray+=smoothstep(70.,210.,lin(texture2D(depth,s).x));
          }
          ray*=.143*sunUV.z*exp(-dot(dir,dir)*3.7);
        }`}
        gl_FragColor=vec4(clamp(1.-sum*${PHONE?'.43':'.36'},0.,1.),ray,0.,1.);}`, {sunUV, depth: {value: null}, px: {value: new T.Vector2()}, cam: {value: new T.Vector2()}, near: {value: 1}, far: {value: 1}});
    this.last = pass(`uniform sampler2D t,depth,b1,b2,ao;uniform vec2 px,apx;uniform float daylight,spring,edges;uniform float near,far,white,sat,exposure,shade,rest;uniform vec3 tint,air,scatter,altitude;uniform vec4 canopy;uniform vec2 apart_;
      float lin(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      vec3 film(vec3 c){
        // Compress peak luminance as a unit so the shoulder preserves flower colours.
        c=max(c,vec3(0.)); c*= (c+.007)/(c+.062);
        float p=max(.00001,max(c.r,max(c.g,c.b)));
        float h=max(p-.55,0.), roll=.55+.45*h/(h+.57);
        return mix(c*min(1.,roll/p),vec3(roll),.10*h/(h+3.));
      }
      ${EDGES}
      void main(){vec3 c=texture2D(t,v).rgb;if(edges>0.)c=smoother(c);if(!(dot(c,vec3(1.))<1e6))c=texture2D(t,v+px*vec2(0.,2.)).rgb; // a pixel without a number (NaN) would be a black dot with a glow around it
        ${PHONE?'':`vec3 crossMean=.25*(texture2D(t,v+vec2(px.x,0)).rgb+texture2D(t,v-vec2(px.x,0)).rgb+texture2D(t,v+vec2(0,px.y)).rgb+texture2D(t,v-vec2(0,px.y)).rgb);
        c+=clamp((c-crossMean)*.23,-c*.18,c*.22);`}
        float sceneZ=texture2D(depth,v).r;float d=lin(sceneZ);
        if(shade>0.){float s=0.,w=0.;for(int i=0;i<${PHONE?2:4};i++){vec2 o=${PHONE?'vec2(0.,float(i)-.5)*apx':'(vec2(i%2,i/2)-.5)*apx*1.32'};float e=lin(texture2D(depth,v+o).r),k=1./(1.+abs(e-d)*8.);s+=texture2D(ao,v+o).r*k;w+=k;}s/=w;c*=mix(vec3(1.),mix(vec3(.055,.078,.15),vec3(1.),s),shade);}
        if(apart_.y>0.&&(rest<.5||sceneZ<.99999)){float k=smoothstep(apart_.x+4.2,apart_.x+7.5,d-3.*canopy.w)*smoothstep(500.,120.,d)*apart_.y;float elevation=altitude.x+d*(altitude.y+altitude.z*(v.y-.5));
          float pool=1.-smoothstep(1.,18.,elevation);
          float mass=smoothstep(apart_.x+5.,apart_.x+54.,d)*(1.-smoothstep(135.,420.,d));
          float extinction=k*.13+mass*(.22+pool*.45);
          vec3 original=mix(mix(c,vec3(dot(c,vec3(.25,.65,.1))),k*.30),air,k*.40);
          c=mix(mix(c,air,extinction),original,daylight);
          ${PHONE?'':'if(shade>0.)c+=scatter*texture2D(ao,v).g*smoothstep(apart_.x+4.,apart_.x+14.,d)*smoothstep(.2,2.6,elevation)*(1.-.92*daylight);'}}
        // The phone backdrop has no depth. Evaluate the beam on a plane
        // just beyond the path so cached and live foliage share the light.
        if(canopy.w>.01 && apart_.y>0. && d>apart_.x+2.){
          float plane=apart_.x+4.;
          float y=altitude.x+plane*(altitude.y+altitude.z*(v.y-.5));
          float x=canopy.x+(v.x-.5)*canopy.y*plane-y*canopy.z;
          float gap=sin(x*.89)+.53*sin(x*2.15+.3)+.23*sin(x*4.85+.22*y);
          float ray=smoothstep(.12,1.75,gap)*canopy.w*smoothstep(1.2,3.8,y)
                   *smoothstep(apart_.x+5.,apart_.x+9.,d);
          c+=scatter*vec3(.19,.132,.052)*ray;
        }
        // Keep glow off the playing plane, including dark outlines.
        float bloom=apart_.x>0.?smoothstep(apart_.x+4.,apart_.x+8.,d):.65;
        c+=bloom*(texture2D(b1,v).rgb*${PHONE?'.055':'.144'}+texture2D(b2,v).rgb*${PHONE?'.19':'.16'});c*=tint*exposure;c=film(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat+.06*daylight),0.);
        // The cached landscape has no live depth. Its whole plane is
        // beyond the spring lawn, while the dome and fighters are near.
        if(spring>0. && apart_.x>0.){
          float distant=rest>.5 ? step(.99999,sceneZ) : smoothstep(apart_.x+12.,apart_.x+18.,d);
          vec3 soft=c*.845+vec3(.025,.028,.031)-.043*l;
          soft+=vec3(.090,.091,.087)*smoothstep(.46,.69,l);
          c=mix(c,soft,spring*distant*smoothstep(.035,.16,l));
        }
        // Preserve dark chroma and lift the centre of the playing lane.
        c*=.93+.16*smoothstep(.04,.44,l);
        vec2 q=v-vec2(.5,.46);c*=1.048-dot(q,q)*.49;c=mix(c,vec3(1.,.97,.88),white);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        gl_FragColor=vec4(c,1.);}`,
      {edges:{value:PHONE ? 1 : 0},spring:{value:0},daylight:{value:0},canopy,sunUV,scatter,altitude,t: {value: null}, depth: {value: null}, b1: {value: null}, b2: {value: null}, ao: {value: null}, px: {value: new T.Vector2()}, apx: {value: new T.Vector2()}, near: {value: 1}, far: {value: 1}, white: {value: 0}, rest: {value: 0} /* 1: the far land comes from view/backdrop.js, which has done this already */, sat: {value: 1.06}, exposure: {value: 1}, shade: {value: 1}, tint: {value: new T.Color(1, 1, 1)}, air: {value: new T.Color(1, 1, 1)}, apart_: {value: new T.Vector2()}});
    this.occ = new T.WebGLRenderTarget(4, 4, {depthBuffer: false}); this.exposure = 1; this.shade = 0.8; this.turns = PHONE ? 6 : 4; this.turn = 0; this.fresh = true; // Desktop staggers shadows only. Phone alternates shadows with the mirror.neither. backdrop: view/backdrop.js. fresh: both in the next one
  }
  // Seen from the side, everything behind the road steps back a little, so that people and enemies stand out. from = distance of the road, 0 = off
  apart(camera, from, now, much = 1) { const L = this.last.uniforms; L.apart_.value.set(from, from ? 0.55 * much * (1 - .61 * (now.clearing || 0)) : 0); L.daylight.value=now.day||0; L.spring.value=now.spring||0; L.air.value.copy(now.fog).lerp(now.hemi[0],.48*(1.-L.daylight.value)).multiplyScalar(.53+.09*L.daylight.value);
    const e=camera.matrixWorld.elements;
    L.canopy.value.set(camera.position.x,2/camera.projectionMatrix.elements[0],now.light.x/Math.max(.4,now.light.y),now.forest||0);
    L.altitude.value.set(camera.position.y,-e[9],2*e[5]/camera.projectionMatrix.elements[5]);
    const d=L.sunUV.value.copy(now.dir).transformDirection(camera.matrixWorldInverse);
    const facing=-d.z;
    d.applyMatrix4(camera.projectionMatrix).multiplyScalar(.5).addScalar(.5);
    d.z=from && facing>.5 ? 1 : 0;
    L.scatter.value.copy(now.sun).multiplyScalar(.081*now.strength); }
  size(w, h) {
    // At Retina densities resolve a smaller HDR image. Sharpen and grade at display resolution.
    const scale=PHONE ? 1 : Math.min(1, Math.sqrt(1.56e6/(w*h)));
    w=Math.round(w*scale); h=Math.round(h*scale);
    this.temporal?.size(w,h); this.w = w; this.h = h; this.main.setSize(w, h); this.occ.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); for (const [t, k] of [[this.a, 4], [this.b, 4], [this.c, 16], [this.d, 16]]) t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); }
  antialias(n) { if (n !== this.samples) { this.samples = this.main.samples = n; this.main.dispose(); } }
  // Orders the programs of the passes, so that the first picture finds them ready. Answers true once they are.
  ready() { const r = this.r, was = r.getRenderTarget(), all = [...(this.temporal ? [[this.temporal.material,this.temporal.write]] : []),[this.bright, this.a], [this.blur, this.a], [this.ao, this.occ], [this.last, null]], has = m => r.properties.get(m).currentProgram; for (const [m, to] of all) if (!has(m)) { this.quad.material = m; r.setRenderTarget(to); r.compile(this.scene, this.cam); } r.setRenderTarget(was); return all.every(([m]) => has(m).isReady()); }
  bones = scene => sendBones(this.r, scene);
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r, B = this.blur.uniforms, L = this.last.uniforms; const S = r.shadowMap, all = this.fresh || this.turns < 2 || !this.sun?.shadow.map, turn = this.turn++ % this.turns, due = !!this.before && (!PHONE || all || turn === 0), shadows = all || turn === (this.turns >> 1), back = this.backdrop; skip = true; scene.updateMatrixWorld(); skip = false; scene.matrixWorldAutoUpdate = false; if (!this.late) sendBones(r, scene); /* late: as three.js does it, for tests/cost.js */ S.autoUpdate = false; S.needsUpdate = !this.sun?.shadow.map; paintBlades(r, camera); back?.begin(camera); const cut=this.fresh; this.fresh = false; if (due) this.before(camera); // the mirror in the water, with the shadows of the picture before
    // The render clears by itself, after the shadows: cleared before, a graphics card like Apple's puts the empty picture aside and fetches it back.
    this.temporal?.begin(camera,cut);
    S.needsUpdate = shadows && !this.keepShadows; r.autoClear = true; r.setRenderTarget(this.main); back?.cut(camera, S.needsUpdate); joints.on = true; r.render(scene, camera); joints.on = false; back?.uncut(); r.autoClear = false; scene.matrixWorldAutoUpdate = true; picture = 0;
    const source=this.temporal?.end(this,camera) || this.main.texture;
    if (all || !PHONE || this.turn & 1) {
      this.bright.uniforms.t.value = source; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.a);
      const soften = (from, to) => { B.t.value = from.texture; B.dir.value.set(1 / from.width, 0); this.pass(this.blur, to); B.t.value = to.texture; B.dir.value.set(0, 1 / from.height); this.pass(this.blur, from); };
      if(PHONE){
        // Two wide tent filters replace five blur draws. Keep both radii for the grade.
        B.t.value=this.a.texture; B.dir.value.set(.55/this.c.width,0); this.pass(this.blur,this.d);
        B.t.value=this.d.texture; B.dir.value.set(0,.63/this.c.height); this.pass(this.blur,this.c);
      }else{
        soften(this.a, this.b); B.t.value = this.a.texture; B.dir.value.set(1 / this.c.width, 0); this.pass(this.blur, this.c); soften(this.c, this.d);
      }
    }
    L.t.value = source; L.depth.value = this.main.depthTexture; L.b1.value = this.a.texture; L.b2.value = this.c.texture; L.px.value.set(1 / this.w, 1 / this.h); L.near.value = camera.near; L.far.value = camera.far; L.exposure.value = this.exposure; L.shade.value = this.shade;
    if (this.shade > 0) { const A = this.ao.uniforms; A.depth.value = this.main.depthTexture; A.px.value.set(1 / this.w, 1 / this.h); A.near.value = camera.near; A.far.value = camera.far; const h = Math.tan(camera.fov * Math.PI / 360); A.cam.value.set(h * camera.aspect, h); this.pass(this.ao, this.occ); L.ao.value = this.occ.texture; L.apx.value.set(1 / this.occ.width, 1 / this.occ.height); } L.rest.value = back?.on ? 1 : 0; this.pass(this.last, null); back?.end();
  }
}
